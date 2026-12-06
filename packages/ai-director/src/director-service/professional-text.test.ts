import {test} from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";
import {randomUUID} from "node:crypto";
import {createHash} from "node:crypto";
import {nativeTextExecutor,roleThreadId,validateScriptDelivery,NativeTextTerminalError,type TextJob} from "./professional-text.js";

test("formal Script delivery requires the exact staged tool binding, independent of assistant prose",()=>{
    const job:TextJob={role:"script",projectId:"story",canvasId:"canvas",taskId:"task",attemptId:"attempt",requestSha:"a".repeat(64),groupId:"fixture",model:"gpt-6-luna",prompt:"natural language",sourceSha:"b".repeat(64),expectedKnowledge:"N@2",scriptSource:{ref:"S@1",sha256:"b".repeat(64),text:"fixture"}};
    const candidate={role:"script",sourceSha:job.sourceSha};
    const execution={projectId:job.projectId,canvasId:job.canvasId,taskId:job.taskId,attemptId:job.attemptId,requestSha:job.requestSha,sourceSha:job.sourceSha!,expectedParent:job.expectedKnowledge!};
    const staged={candidate,sha256:createHash("sha256").update(JSON.stringify(candidate)).digest("hex"),execution};
    assert.equal(validateScriptDelivery(job,roleThreadId(job.canvasId,"script"),job.attemptId,staged).candidate,candidate);
    assert.throws(()=>validateScriptDelivery(job,roleThreadId(job.canvasId,"script"),job.attemptId,undefined),NativeTextTerminalError);
    assert.throws(()=>validateScriptDelivery(job,roleThreadId(job.canvasId,"script"),job.attemptId,{...staged,execution:{...execution,taskId:"old-task"}}),NativeTextTerminalError);
    assert.throws(()=>validateScriptDelivery(job,roleThreadId(job.canvasId,"script"),job.attemptId,{...staged,execution:{...execution,expectedParent:"N@1"}}),NativeTextTerminalError);
});

test("E0c native HTTP adapter binds role, task, attempt, archive and rejects mismatched receipt",async()=>{
    const states=new Map<string,any>();let submissions=0;let wrongArchive=false;let missingSource=false;
    const server=createServer(async(req,res)=>{
        const reply=(status:number,data:unknown)=>{res.writeHead(status,{"content-type":"application/json"});res.end(JSON.stringify(data));};
        if(req.method==="POST"){
            const chunks=[];for await(const chunk of req)chunks.push(chunk);
            const input=JSON.parse(Buffer.concat(chunks).toString());
            const prior=states.get(input.threadId);
            assert.equal(input.expectedRunId,prior?.runId);
            assert.equal(input.threadId,roleThreadId(input.projectId,input.role));
            ++submissions;
            const knowledge=[{file:"SKILL.md",sha256:"b".repeat(64)},...(input.scriptSource&&!missingSource?[{file:"S@1",sha256:input.scriptSource.sha256}]:[]),...(input.execution?[{file:"script_candidate_stage",sha256:createHash("sha256").update("{}").digest("hex")}]:[])];
            const state={...input,status:"completed",skillSha:"b".repeat(64),toolCalls:prior?knowledge.filter(x=>x.file==="script_candidate_stage"):knowledge,reusedInputs:prior?knowledge.filter(x=>x.file!=="script_candidate_stage"):[],usage:{inputTokens:7},...(input.execution?{stagedScript:{candidate:{},sha256:createHash("sha256").update("{}").digest("hex"),execution:input.execution}}:{})};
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
        assert.equal(r.toolCalls.length,0);
        assert.deepEqual(r.reusedInputs,[{file:"SKILL.md",sha256:"b".repeat(64)}]);
        const scriptJob={...job("script"),expectedKnowledge:null,scriptSource:{ref:"S@1" as const,sha256:"a".repeat(64),text:"fixture"}};
        const continued=await run(scriptJob);
        assert.equal(continued.toolCalls.length,1);
        assert.equal(continued.scriptDelivery?.sha256,createHash("sha256").update("{}").digest("hex"));
        assert.deepEqual(continued.reusedInputs,[{file:"SKILL.md",sha256:"b".repeat(64)},{file:"S@1",sha256:"a".repeat(64)}]);
        const retry={...scriptJob,taskId:randomUUID(),attemptId:randomUUID(),requestSha:"d".repeat(64),recoverDeliveries:[{taskId:scriptJob.taskId,attemptId:scriptJob.attemptId,requestSha:scriptJob.requestSha}]};
        const recovered=await run(retry);
        assert.equal(recovered.recoveryOrigin?.attemptId,scriptJob.attemptId);
        assert.equal(recovered.scriptDelivery?.attemptId,retry.attemptId);
        assert.equal(recovered.scriptDelivery?.sha256,continued.scriptDelivery?.sha256);
        assert.equal((recovered.usage as any).inputTokens,0);
        assert.equal(submissions,5);
        await assert.rejects(run({...retry,recoverDeliveries:[{...retry.recoverDeliveries[0],requestSha:"e".repeat(64)}]}),NativeTextTerminalError);
        assert.equal(submissions,5);
        missingSource=true;
        await assert.rejects(run({...scriptJob,taskId:randomUUID(),attemptId:randomUUID()}),/script source not available/);
        wrongArchive=true;await assert.rejects(run(job("entity")),/native archive mismatch/);
        assert.equal(submissions,7);
    }finally{server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));}
});
