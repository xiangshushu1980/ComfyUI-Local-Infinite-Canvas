import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import {test} from "node:test";
import {createHiveExecutionGate,createExecutionJournal} from "../src/hive-execution-gate.js";
import {createComfyClient} from "../src/comfy-client.js";
import {runWorkflow} from "../src/runner.js";
import {createPromptOptimizer} from "../src/prompt-optimizer.js";
import {createVideoInterpolator} from "../src/video-interpolation.js";
import {fakeHiveProvider} from "./fixtures/fake-hive-provider.mjs";
const G={1:{class_type:"Test",inputs:{}}};
const err=code=>e=>e.code===code;
async function fixture(t,{withoutProvider=false,queue,heartbeatMs=30000}={}){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),"war169-hive-"));
 let mode="success", count=0;
 const writes=[];
 const server=http.createServer(async(req,res)=>{
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const body=Buffer.concat(chunks).toString();
  if(req.method==="POST")writes.push({path:req.url,body:req.url==="/upload/image"?"multipart":JSON.parse(body||"{}")});
  res.setHeader("content-type","application/json");
  if(req.url==="/prompt"){
   count++;
   if(mode==="lost"){req.socket.destroy();return;}
   res.end(JSON.stringify({prompt_id:"p"+count,number:count,node_errors:{}}));return;
  }
  if(req.url==="/upload/image"){res.end(JSON.stringify({name:"fixture.mp4",subfolder:"",type:"input"}));return;}
  if(req.url.startsWith("/view?")){res.setHeader("content-type","video/mp4");res.end("fake-video");return;}
  if(req.url.startsWith("/history/")){
   const id=req.url.split("/").at(-1);
   let item={status:{status_str:"success",completed:true}};
   if(mode==="oom")item={status:{status_str:"error",completed:false,messages:[["execution_error","CUDA out of memory"]]},outputs:{}};
   if(mode==="optimizer")item.outputs={"4":{text:["subject_definitions: subject\nsummary: summary\nretention_analysis: retained\ndetailed_description: description\noverall_soundscape: ambience\nnon_diegetic_music: none"]}};
   if(mode==="video")item.outputs={"3":{videos:[{filename:"fixture.mp4",type:"output"}]}};
   res.end(JSON.stringify(mode==="running"?{}:{[id]:item}));return;
  }
  res.end("{}");
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const base="http://127.0.0.1:"+server.address().port;
 const provider=fakeHiveProvider({baseUrl:base,queue});
 const journal=createExecutionJournal(root);
 const make=()=>createHiveExecutionGate({baseUrl:base,provider:withoutProvider?null:provider,journal,idleGapMs:1,cancelConfirmMs:40,heartbeatMs});
 const gate=make(),client=createComfyClient({baseUrl:base,executionGate:gate,retryAttempts:3,retryDelayMs:1,timeoutMs:200});
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true});});
 return {gate,client,provider,journal,writes,make,base,mode:m=>{mode=m;},count:()=>count};
}
test("missing provider, scope and raw write fail before any POST",async t=>{
 const f=await fixture(t,{withoutProvider:true});
 await assert.rejects(f.client.submit(G),err("hive_missing_run"));
 await assert.rejects(f.gate.run({},()=>f.client.submit(G)),err("hive_gate_unavailable"));
 await assert.rejects(f.client.request("/prompt",{method:"POST"}),err("hive_raw_write_denied"));
 await assert.rejects(f.client.interrupt(),err("hive_foreign_prompt"));
 await assert.rejects(f.client.freeMemory(),err("hive_free_not_authorized"));
 assert.equal(f.writes.length,0);
});
test("one run can authorize two sequential prompts, rejects a third, releases only after terminal",async t=>{
 const f=await fixture(t);
 await f.gate.run({maxPrompts:2},async()=>{
  const a=await f.client.submit(G);assert.ok(f.provider.live());
  await assert.rejects(f.client.submit(G),err("hive_unresolved_submit"));
  await f.client.history(a.promptId);
  const b=await f.client.submit(G);await f.client.history(b.promptId);
  await assert.rejects(f.client.submit(G),err("hive_prompt_budget"));
 });
 assert.equal(f.count(),2);assert.equal(f.provider.calls.filter(x=>x==="acquire").length,1);
 assert.equal(f.provider.calls.filter(x=>x==="release").length,1);assert.equal(f.journal.unresolved().length,0);
});
for(const fault of ["expired","wrongOwner","wrongInstance"]){
 test(fault+" denies next prompt and release",async t=>{
  const f=await fixture(t);
  await assert.rejects(f.gate.run({maxPrompts:2},async()=>{
   const a=await f.client.submit(G);await f.client.history(a.promptId);
   if(fault==="expired")f.provider.state.expired=true;
   if(fault==="wrongOwner")f.provider.state.ownerOverride="other";
   if(fault==="wrongInstance")f.provider.state.instance="new-instance";
   await assert.rejects(f.client.submit(G),err(fault==="wrongInstance"?"hive_wrong_instance":"hive_invalid_lease"));
  }),err(fault==="wrongInstance"?"hive_wrong_instance":"hive_invalid_lease"));
  assert.equal(f.count(),1);assert.ok(f.provider.live());assert.equal(f.journal.unresolved().length,1);
 });
}
test("accepted but lost POST response locks retry even across new gate",async t=>{
 const f=await fixture(t);f.mode("lost");
 await assert.rejects(f.gate.run({},()=>f.client.submit(G)),err("comfy_unreachable"));
 assert.equal(f.count(),1);assert.equal(f.journal.unresolved()[0].attempts[0].state,"unknown");
 assert.equal(f.journal.unresolved()[0].attempts[0].clientId,f.writes[0].body.client_id);
 assert.match(f.journal.unresolved()[0].attempts[0].workflowSha256,/^[0-9a-f]{64}$/);
 await assert.rejects(f.gate.run({},()=>f.client.submit(G)),err("hive_unresolved_or_busy"));
 const another=f.make(), c=createComfyClient({baseUrl:f.base,executionGate:another});
 await assert.rejects(another.run({},()=>c.submit(G)),err("hive_unresolved_or_busy"));
 assert.equal(f.count(),1);assert.ok(f.provider.live());
});
test("cancel uses only bound prompt, rejects foreign id and unverified scoped cancel",async t=>{
 const f=await fixture(t);
 await f.gate.run({},async()=>{
  const a=await f.client.submit(G);
  await assert.rejects(f.client.cancel("other"),err("hive_foreign_prompt"));
  await assert.rejects(f.client.cancel(""),err("hive_foreign_prompt"));
  await Promise.all([f.client.cancel(a.promptId),f.client.cancel(a.promptId)]);
  await f.client.history(a.promptId);
 });
 assert.deepEqual(f.writes.filter(x=>x.path!=="/prompt"),[{path:"/queue",body:{delete:["p1"]}},{path:"/interrupt",body:{prompt_id:"p1"}}]);
});
test("unverified cancel and missing terminal never release",async t=>{
 const f=await fixture(t);f.mode("running");f.provider.state.scopedCancel=false;
 await assert.rejects(f.gate.run({},async()=>{
  const a=await f.client.submit(G);
  await assert.rejects(f.client.cancel(a.promptId),err("hive_scoped_cancel_unverified"));
 }),err("hive_terminal_unconfirmed"));
 assert.equal(f.writes.length,1);assert.ok(f.provider.live());assert.equal(f.journal.unresolved()[0].state,"reconcile");
});
test("free requires separate explicit permission and idle checks",async t=>{
 const f=await fixture(t);
 await assert.rejects(f.gate.run({},()=>f.client.freeMemory()),err("hive_free_not_authorized"));
 await f.gate.run({maxPrompts:0,allowFree:true},()=>f.client.freeMemory());
 assert.deepEqual(f.writes,[{path:"/free",body:{unload_models:true,free_memory:true}}]);
 assert.equal(f.provider.calls.filter(x=>x==="queue").length,5);
 assert.equal(f.journal.unresolved().length,0);
});
test("busy queue denies free and submit, no lease acquired",async t=>{
 const f=await fixture(t,{queue:async()=>({queue_running:[[0,"other"]],queue_pending:[]})});
 await assert.rejects(f.gate.run({},()=>f.client.submit(G)),err("hive_queue_busy"));
 await assert.rejects(f.gate.run({maxPrompts:0,allowFree:true},()=>f.client.freeMemory()),err("hive_queue_busy"));
 assert.equal(f.writes.length,0);assert.equal(f.provider.calls.includes("acquire"),false);
});

test("cancel ACK without history confirmation stays unresolved",async t=>{
 const f=await fixture(t);f.mode("running");
 await assert.rejects(f.gate.run({},async()=>{
  const a=await f.client.submit(G);await f.client.cancel(a.promptId);
 }),err("hive_cancel_unconfirmed"));
 assert.equal(f.writes.length,3);assert.ok(f.provider.live());assert.equal(f.journal.unresolved()[0].state,"reconcile");
});
test("heartbeat failure blocks further submits and release",async t=>{
 const f=await fixture(t,{heartbeatMs:5});
 await assert.rejects(f.gate.run({maxPrompts:2},async()=>{
  const a=await f.client.submit(G);f.provider.state.heartbeatFailure=true;
  await new Promise(r=>setTimeout(r,30));await f.client.history(a.promptId);
  await assert.rejects(f.client.submit(G),err("hive_unresolved_submit"));
 }),err("hive_terminal_unconfirmed"));
 assert.equal(f.count(),1);assert.ok(f.provider.calls.includes("heartbeat"));assert.ok(f.provider.live());
});
test("parallel runs cannot share one lease",async t=>{
 const f=await fixture(t);let unblock,entered;
 const hold=new Promise(r=>unblock=r), started=new Promise(r=>entered=r);
 const first=f.gate.run({},async()=>{const a=await f.client.submit(G);entered();await hold;await f.client.history(a.promptId);});
 await started;
 await assert.rejects(f.gate.run({},()=>f.client.submit(G)),err("hive_unresolved_or_busy"));
 unblock();await first;assert.equal(f.count(),1);
});

test("guarded runner OOM cannot free or retry without separate intent",async t=>{
 const f=await fixture(t);f.mode("oom");
 await assert.rejects(runWorkflow({entry:{name:"test",workflow:G},context:{params:{}},comfy:f.client,pollIntervalMs:1}),err("comfy_execution_failed"));
 assert.equal(f.count(),1);assert.equal(f.writes.some(x=>x.path==="/free"),false);assert.equal(f.provider.live(),null);
});
test("local optimizer uses one real gate scope and no automatic free",async t=>{
 const f=await fixture(t);f.mode("optimizer");
 const opt=createPromptOptimizer({config:{rootDir:path.resolve(import.meta.dirname,"..")},comfy:f.client});
 const r=await opt.optimize({prompt:"synthetic",mode:"全参考模式(Reference to Video)",duration:5,uploadedImages:[{name:"ref.png"}],engine:"local"});
 assert.match(r.prompt,/subject_definitions/);
 assert.equal(f.count(),1);assert.equal(f.writes.some(x=>x.path==="/free"),false);assert.equal(f.provider.live(),null);
});
test("interpolation submit is gated; output and lease release are confirmed",async t=>{
 const f=await fixture(t);f.mode("video");
 const interp=createVideoInterpolator({config:{workflowDir:path.resolve(import.meta.dirname,"../workflows")}});
 const result=await interp.interpolate({comfy:f.client,buffer:Buffer.from("fixture"),multiplier:2,sourceFps:30,requestId:"test"});
 assert.equal(result.mimeType,"video/mp4");assert.equal(f.count(),1);assert.equal(f.provider.live(),null);
 assert.deepEqual(f.writes.map(x=>x.path),["/upload/image","/prompt"]);
});
