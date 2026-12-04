import {test} from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";
import {randomUUID} from "node:crypto";
import {nativeTextExecutor,roleThreadId,type TextJob} from "./professional-text.js";

test("E0c native HTTP adapter binds role, task, attempt, archive and rejects mismatched receipt",async()=>{
    const states=new Map<string,any>();let submissions=0;let wrongArchive=false;
    const server=createServer(async(req,res)=>{
        const reply=(status:number,data:unknown)=>{res.writeHead(status,{"content-type":"application/json"});res.end(JSON.stringify(data));};
        if(req.method==="POST"){
            const chunks=[];for await(const chunk of req)chunks.push(chunk);
            const input=JSON.parse(Buffer.concat(chunks).toString());
            const prior=states.get(input.threadId);
            assert.equal(input.expectedRunId,prior?.runId);
            assert.equal(input.threadId,roleThreadId(input.projectId,input.role));
            ++submissions;
            const state={...input,status:"completed",skillSha:"b".repeat(64),toolCalls:[{file:"SKILL.md",sha256:"b".repeat(64)}],usage:{inputTokens:7}};
            states.set(input.threadId,state);reply(202,state);return;
        }
        const id=req.url!.split("/").at(-1)!;const s=states.get(id);
        if(!s){reply(404,{});return;}
        if(req.url!.startsWith("/api/storage/chats/")){
            reply(200,{value:{id,projectId:s.projectId,managedRole:s.role,items:[{role:"assistant",text:"fixture result",managedRunId:wrongArchive?randomUUID():s.runId,managedTaskId:s.taskId}]}});return;
        }
        reply(200,s);
    });
    server.listen(0,"127.0.0.1");await once(server,"listening");
    const run=nativeTextExecutor("http://127.0.0.1:"+(server.address() as {port:number}).port);
    try{
        const base={projectId:"story",canvasId:"canvas",groupId:"fixture",model:"gpt-6-luna" as const,prompt:"fixture",requestSha:"a".repeat(64)};
        const job=(role:TextJob["role"]):TextJob=>({...base,role,taskId:randomUUID(),attemptId:randomUUID()});
        const threads=new Set<string>();
        for(const role of ["script","entity","director"] as const){
            const j=job(role),r=await run(j);assert.equal(r.runId,j.attemptId);assert.equal(r.taskId,j.taskId);assert.equal(r.projectId,j.projectId);threads.add(r.threadId);
        }
        assert.equal(threads.size,3);
        const followup=job("script"),r=await run(followup);assert.equal(r.threadId,roleThreadId(base.canvasId,"script"));
        wrongArchive=true;await assert.rejects(run(job("entity")),/native archive mismatch/);
        assert.equal(submissions,5);
    }finally{server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));}
});
