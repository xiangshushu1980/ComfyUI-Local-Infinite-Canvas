import assert from "node:assert/strict";
import {test} from "node:test";
import {createHash, randomUUID} from "node:crypto";
import {mkdtemp, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import type {ArchiveThread} from "@infinite-canvas/shared/chat";
import {FsStorage} from "../storage/fs-storage.js";
import {completeTextContext, DirectorTextRuns} from "./director-text.js";

const call = {role:"assistant" as const,content:[{type:"tool-call",toolCallId:"c1",toolName:"director_skill",input:{file:"SKILL.md"}}]};
const result = {role:"tool" as const,content:[{type:"tool-result",toolCallId:"c1",toolName:"director_skill",output:{type:"text",value:"skill"}}]};
const full: ArchiveThread["messages"] = [{role:"user",content:"Read skill"},call,result,{role:"assistant",content:"Done"}];
test("Director background context accepts complete tool pairs, rejects incomplete or unsupported input",()=>{
    assert.equal(completeTextContext(full),true);
    assert.equal(completeTextContext(full.slice(0,2)),false);
    assert.equal(completeTextContext([result]),false);
    assert.equal(completeTextContext([call,{role:"user",content:"new turn"},result]),false);
    assert.equal(completeTextContext([call,{role:"tool",content:[{...result.content[0],toolCallId:"wrong"}]}]),false);
    assert.equal(completeTextContext([{role:"user",content:[{type:"file",data:"image:example"}]}]),false);
});

test("Director text host recovers interrupted status without retry; project, fork and duplicate boundaries",async()=>{
    const dir=await mkdtemp(join(tmpdir(),"canvas-director-text-test-"));
    const storage=await FsStorage.open(dir);
    let runs: DirectorTextRuns|undefined;
    try{
        const markdown="Fixture skill",sha256=createHash("sha256").update(markdown).digest("hex");
        const projectId="e0-text-fixture",otherProject="other-fixture",groupId="fixture-group";
        const now=new Date().toISOString();
        for(const id of [projectId,otherProject])await storage.save("projects",id,{id,schemaVersion:1,title:id,createdAt:now,updatedAt:now,nodes:[],connections:[]},"test");
        await storage.save("privateChannels","channels",[{id:"fixture-channel",name:"fixture",baseUrl:"http://127.0.0.1:1",groups:[{id:groupId,name:"fixture",apiKey:"fixture-only-not-a-real-key",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]}],"test");
        const parent={projectId,threadId:randomUUID(),runId:randomUUID(),groupId,model:"gpt-6-luna" as const,prompt:"seed"};
        const fingerprint=createHash("sha256").update(JSON.stringify(parent)).digest("hex");
        const {prompt:_,...base}=parent;
        await storage.save("privateConfig","director-text-"+parent.threadId,{...base,role:"director",skillSha:sha256,fingerprint,status:"running",startedAt:Date.now()},"test");
        assert.throws(()=>new DirectorTextRuns(storage,{markdown,sha256:"wrong"}),/SHA_MISMATCH/);
        runs=new DirectorTextRuns(storage,{markdown,sha256}); await runs.ready;
        const restored=await runs.read(projectId,parent.threadId);
        assert.equal(restored.status,"interrupted");assert.equal(restored.error,"HOST_RESTARTED");
        await assert.rejects(runs.read(otherProject,parent.threadId),/RUN_NOT_FOUND/);
        assert.equal((await runs.submit(parent)).status,"interrupted");
        await assert.rejects(runs.submit({...parent,prompt:"different"}),/RUN_CONFLICT/);
        await assert.rejects(runs.submit({...parent,projectId:otherProject}),/PROJECT_MISMATCH/);
        await assert.rejects(runs.submit({...parent,projectId:"nonexistent"}),/PROJECT_NOT_FOUND/);
        await assert.rejects(runs.submit({...parent,runId:randomUUID(),expectedRunId:parent.runId}),/STALE_OR_INCOMPATIBLE_THREAD/);
        const fork={...parent,threadId:randomUUID(),runId:randomUUID(),parentThreadId:parent.threadId,prompt:"fork"};
        await assert.rejects(runs.submit(fork),/FORK_NO_COMPLETE_CONTEXT/);
        await assert.rejects(runs.submit({...fork,projectId:otherProject}),/RUN_NOT_FOUND/);
        await storage.save("chats",parent.threadId,{id:parent.threadId,projectId,title:"incomplete",updatedAt:now,items:[],messages:full.slice(0,2)},"test");
        await assert.rejects(runs.submit(fork),/INCOMPLETE_TEXT_CONTEXT/);
        assert.equal(await storage.read("privateConfig","director-text-"+fork.threadId),null);
    }finally{await runs?.close();await storage.close();await rm(dir,{recursive:true,force:true})}
});
