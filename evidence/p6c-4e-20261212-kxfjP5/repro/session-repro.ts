import assert from "node:assert/strict";
import test from "node:test";
import {createHash} from "node:crypto";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {DirectorTextRuns} from "./director-text.js";
import {FsStorage} from "../storage/fs-storage.js";
import {selectProfessionalModel} from "@infinite-canvas/shared/professional-model-route";
import {professionalExecutionIdentity} from "./professional-candidates.js";
import type {ArchiveThread} from "@infinite-canvas/shared/chat";
async function fixture(t:any){
 const dir=await mkdtemp(join(tmpdir(),"c4e-audit-"));
 const storage=await FsStorage.open(dir);
 const projectId="c4e-audit",now=new Date().toISOString(),markdown="fixture skill";
 await storage.save("projects",projectId,{id:projectId,schemaVersion:1,title:"Audit fixture",createdAt:now,updatedAt:now,nodes:[],connections:[]},"test");
 const channels=[{id:"channel",name:"Fixture",baseUrl:"http://127.0.0.1:1",groups:[{id:"g",name:"Fixture",apiKey:"fixture",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"},{name:"gpt-6.1-terra",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]}];
 await storage.save("privateChannels","channels",channels,"test");
 const runs=new DirectorTextRuns(storage,{entity:{markdown,sha256:createHash("sha256").update(markdown).digest("hex")}},{session:{hasProject:()=>true} as any});
 await runs.ready;t.after(async()=>{await runs.close();await storage.close();await rm(dir,{recursive:true,force:true});});
 return {storage,runs,projectId,channels};
}
test("C4e audit P1-1 stale unqualified message executes new model; explicit stale CAS rejects",async t=>{
 const {runs,projectId}=await fixture(t);
 const old=await runs.spawn({projectId,role:"entity"});
 const fresh=(await runs.manage({projectId,threadId:old.threadId,expectedRunId:old.runId,action:"replace",selection:{groupId:"g",model:"gpt-6.1-terra"}}))!;
 let calls=0,model="";
 t.mock.method(globalThis,"fetch",async(input:unknown,init?:RequestInit)=>{
  calls++;assert.equal(String(input),"http://127.0.0.1:1/v1/responses");
  model=JSON.parse(String(init?.body)).model;
  return Response.json({error:{message:"fixture",type:"invalid_request_error"}},{status:401});
 });
 await assert.rejects(runs.chat({projectId,threadId:old.threadId,expectedRunId:old.runId,prompt:"stale explicit"}),/STALE_OR_INCOMPATIBLE_THREAD/);
 assert.equal(calls,0);
 const submitted=await runs.chat({projectId,threadId:old.threadId,prompt:"stale unqualified"});
 for(let i=0;i<300&&(await runs.read(projectId,old.threadId)).status==="running";i++)await new Promise(r=>setTimeout(r,10));
 assert.equal(submitted.model,fresh.model);assert.equal(calls,1);assert.equal(model,"gpt-6.1-terra");
 console.log("REPRO P1-1 old="+old.model+" actual="+model+" requests="+calls);
});
test("C4e audit P1-2 rejected main CAS already archives Side and duplicates history",async t=>{
 const {runs,storage,projectId}=await fixture(t);
 const main=await runs.spawn({projectId,role:"entity"});
 const side=await runs.spawn({projectId,role:"entity",parentThreadId:main.threadId});
 const before=(await storage.read<ArchiveThread>("chats",main.threadId))!.value;
 const write=storage.writeManagedChat.bind(storage);
 t.mock.method(storage,"writeManagedChat",async(...args:any[])=>args[0]===main.threadId?false:(write as any)(...args));
 await assert.rejects(runs.manage({projectId,threadId:main.threadId,expectedRunId:main.runId,action:"replace",selection:{groupId:"g",model:"gpt-6.1-terra"}}),/CHAT_CHANGED/);
 assert.equal((await runs.read(projectId,main.threadId)).model,main.model);
 assert.deepEqual((await storage.read<ArchiveThread>("chats",main.threadId))!.value,before);
 assert.equal((await runs.read(projectId,side.threadId)).archived,true);
 assert.equal((await runs.listAgents(projectId)).filter(a=>a.archived&&!a.parentThreadId).length,1);
 console.log("REPRO P1-2 rejected CAS leaves old main, archived Side, historical copy");
});
test("C4e audit P1-6 same target group/model silently binds changed execution identity",async t=>{
 const {runs,storage,projectId,channels}=await fixture(t);
 const main=await runs.spawn({projectId,role:"entity"});
 const choice={groupId:"g",model:"gpt-6.1-terra" as const};
 const oldIdentity=professionalExecutionIdentity(selectProfessionalModel(channels as any,"entity",choice)!);
 channels[0].baseUrl="http://127.0.0.1:2";
 await storage.save("privateChannels","channels",channels,"test");
 const next=await runs.manage({projectId,threadId:main.threadId,expectedRunId:main.runId,action:"replace",selection:choice});
 assert.notEqual(next!.modelBinding!.executionIdentity,oldIdentity);
 assert.equal(next!.model,choice.model);
 console.log("REPRO P1-6 selected identity changed before replacement; binding accepted");
});
