import assert from "node:assert/strict";
import {test} from "node:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {randomUUID,createHash} from "node:crypto";
import {createExecutionJournal,createHiveExecutionGate} from "../src/hive-execution-gate.js";
import {lockStandaloneHiveJournal,recoverStandaloneHive} from "../src/standalone-hive.js";
import {fakeHiveProvider} from "./fixtures/fake-hive-provider.mjs";

const graph={1:{class_type:"Test",inputs:{}}};
const hash=createHash("sha256").update(JSON.stringify(graph)).digest("hex");
const idle={queue_running:[],queue_pending:[]};
const err=code=>e=>e.code===code;
async function fixture(t){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"war169-recover-"));
 t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const journal=createExecutionJournal(dir),base="http://127.0.0.1:18001";
 let q=idle,h={};
 const provider=fakeHiveProvider({baseUrl:base,queue:async()=>q});
 provider.historyAll=async()=>h;
 const id=randomUUID(),owner="canvas-lab-gateway-"+id,lease=await provider.acquire({owner,resource:"gpu:0"});
 const attempt={ordinal:1,state:"unknown",clientId:"gateway-client",workflowSha256:hash,graphHashVersion:2};
 const record={id,owner,baseUrl:base,instance:"fake-instance",leaseId:lease.id,state:"reconcile",maxPrompts:1,attempts:[attempt]};
 journal.write(record);
 const tuple=[1,"p1",graph,{client_id:attempt.clientId},[]];
 const history={prompt:tuple,status:{status_str:"success",completed:true}};
 const gate=createHiveExecutionGate({provider,journal,baseUrl:base,idleGapMs:1});
 return {journal,provider,gate,base,record,lease,tuple,history,setQueue:v=>{q=v;},setHistory:v=>{h=v;}};
}
test("recover unknown accepted prompt across running, missing observation and exact terminal; no replay",async t=>{
 const f=await fixture(t);f.setQueue({queue_running:[f.tuple],queue_pending:[]});
 const states=[];let seen;
 const entered=new Promise(r=>{seen=r;});
 const recovery=f.gate.recoverInFlight({pollMs:2,onStatus:s=>{states.push(s.state);if(s.state==="original_execution_in_flight")seen();}});
 await entered;
 assert.equal(f.journal.unresolved()[0].attempts[0].promptId,"p1");
 assert.equal(f.gate.canShutdown(),false);
 await assert.rejects(f.gate.run({},()=>f.gate.submit(f.base,graph,()=>{throw Error("unexpected submit");},{clientId:"new"})),err("hive_unresolved_or_busy"));
 f.setQueue(idle);
 await new Promise(r=>setTimeout(r,15));
 assert.ok(states.includes("awaiting_exact_evidence"));assert.ok(f.provider.live());
 f.setHistory({p1:f.history});
 assert.equal((await recovery).state,"released");
 assert.equal(f.provider.calls.filter(x=>x==="acquire").length,1);
 assert.ok(f.provider.calls.filter(x=>x==="heartbeat").length>=2);
 assert.equal(f.provider.calls.filter(x=>x==="release").length,1);
 assert.equal(f.journal.unresolved().length,0);
});
for(const fault of ["expired","wrongOwner","wrongInstance","missingLease"]){
 test("recovery refuses "+fault+" without renewing or acquiring replacement",async t=>{
  const f=await fixture(t);
  if(fault==="expired")f.provider.state.expired=true;
  if(fault==="wrongOwner")f.provider.state.ownerOverride="foreign";
  if(fault==="wrongInstance")f.provider.state.instance="replacement";
  if(fault==="missingLease")await f.provider.release(f.lease.id);
  const before=f.provider.calls.slice();
  await assert.rejects(f.gate.recoverInFlight({pollMs:1}),err(fault==="wrongInstance"?"hive_wrong_instance":"hive_invalid_lease"));
  assert.deepEqual(f.provider.calls.slice(before.length),[]);
  assert.equal(f.journal.unresolved().length,1);
 });
}
test("duplicate or wrong graph, foreign queue, and missing history never release; interruption preserves original journal",async t=>{
 const f=await fixture(t),controller=new AbortController();
 const wrong=[1,"p1",{1:{class_type:"Wrong",inputs:{}}},f.tuple[3],[]];
 f.setQueue({queue_running:[wrong],queue_pending:[[2,"foreign",graph,{client_id:"other"},[]]]});
 const states=[];
 await assert.rejects(f.gate.recoverInFlight({pollMs:1,signal:controller.signal,onStatus:s=>{
  states.push(s.state);controller.abort();
 }}),err("hive_recovery_interrupted"));
 assert.deepEqual(states,["awaiting_exact_evidence"]);
 assert.equal(f.journal.unresolved()[0].attempts[0].promptId,undefined);
 assert.equal(f.provider.calls.includes("release"),false);
 assert.equal(f.provider.live().id,f.lease.id);
});
test("heartbeat renewed but ACK lost: retry original lease, never issue new lease",async t=>{
 const f=await fixture(t);const heartbeat=f.provider.heartbeat;let first=true;
 f.provider.heartbeat=async id=>{await heartbeat(id);if(first){first=false;throw Error("lost heartbeat ACK");}};
 f.setHistory({p1:f.history});
 const states=[];
 assert.equal((await f.gate.recoverInFlight({pollMs:1,onStatus:s=>states.push(s.state)})).state,"released");
 assert.deepEqual(states,["custody_unverified_retry"]);
 assert.equal(f.provider.calls.filter(x=>x==="acquire").length,1);
 assert.ok(f.provider.calls.filter(x=>x==="heartbeat").length>=2);
 assert.equal(f.provider.calls.filter(x=>x==="release").length,1);
});
test("transient lookup and instance errors retain admission lock then recover",async t=>{
 const f=await fixture(t);const lookup=f.provider.lookup,instance=f.provider.instance;let lookupFails=true,instanceFails=true;
 f.provider.lookup=async id=>{if(lookupFails){lookupFails=false;throw Error("lookup timed out");}return lookup(id);};
 f.provider.instance=async()=>{if(instanceFails){instanceFails=false;throw Error("probe timed out");}return instance();};
 f.setHistory({p1:f.history});
 const states=[];
 assert.equal((await f.gate.recoverInFlight({pollMs:1,onStatus:s=>states.push(s.state)})).state,"released");
 assert.deepEqual(states,["custody_unverified_retry"]);
 assert.equal(f.provider.calls.filter(x=>x==="acquire").length,1);
});
test("unrecoverable heartbeat failure ends only after confirmed lease expiry",async t=>{
 const f=await fixture(t);f.provider.state.heartbeatFailure=true;
 await assert.rejects(f.gate.recoverInFlight({pollMs:1,onStatus:s=>{assert.equal(s.state,"custody_unverified_retry");f.provider.state.expired=true;}}),err("hive_invalid_lease"));
 assert.equal(f.journal.unresolved().length,1);assert.equal(f.provider.calls.includes("release"),false);
});
test("pre-acquire intent crash clears only exact durable state; no Hive call",async t=>{
 const f=await fixture(t);const {instance,leaseId,...rest}=f.record;
 await f.provider.release(f.lease.id); // fixture has no lease at this pre-intent checkpoint
 f.journal.write({...rest,state:"acquiring",attempts:[]});
 const before=f.provider.calls.slice();
 assert.equal((await f.gate.recoverInFlight()).state,"released");
 assert.deepEqual(f.provider.calls,before);
});
test("lost acquire ACK on startup: resolve unique original lease without submitting",async t=>{
 const f=await fixture(t);const {leaseId,...rest}=f.record;
 f.journal.write({...rest,state:"acquire_intent",attempts:[]});
 let observations=0;
 f.provider.findOwned=async owner=>{observations++;return observations===1?[]:[f.provider.live()].filter(x=>x?.owner===owner);};
 const states=[];
 assert.equal((await f.gate.recoverInFlight({pollMs:1,onStatus:s=>states.push(s.state)})).state,"released");
 assert.deepEqual(states,["awaiting_owned_lease_evidence"]);
 assert.equal(f.provider.calls.filter(x=>x==="acquire").length,1);
 assert.ok(f.provider.calls.includes("heartbeat"));
 assert.equal(f.provider.calls.filter(x=>x==="release").length,1);
});
test("terminal reread loses history or sees queue busy, continues heartbeat until exact evidence",async t=>{
 const f=await fixture(t);let reads=0;
 f.provider.historyAll=async()=>{reads++;return reads===2?{}:{p1:f.history};};
 const states=[];
 assert.equal((await f.gate.recoverInFlight({pollMs:1,onStatus:s=>states.push(s.state)})).state,"released");
 assert.deepEqual(states,["reconciliation_retry"]);
 assert.ok(f.provider.calls.filter(x=>x==="heartbeat").length>=2);
 assert.equal(f.provider.calls.filter(x=>x==="release").length,1);
});
test("terminal reread sees foreign queue: release waits for fresh idle proof",async t=>{
 const f=await fixture(t);f.setHistory({p1:f.history});let reads=0;
 const original=f.provider.queue;
 f.provider.queue=async()=>{reads++;if(reads===2)return {queue_running:[[2,"foreign",graph,{client_id:"other"},[]]],queue_pending:[]};return original();};
 const states=[];
 assert.equal((await f.gate.recoverInFlight({pollMs:1,onStatus:s=>states.push(s.state)})).state,"released");
 assert.deepEqual(states,["reconciliation_retry"]);
 assert.ok(f.provider.calls.filter(x=>x==="heartbeat").length>=2);
 assert.equal(f.provider.calls.filter(x=>x==="release").length,1);
});
for(const lostAfterDelete of [true,false]){
 test("ambiguous DELETE "+(lostAfterDelete?"after":"before")+" mutation is reconciled without blind repeat",async t=>{
  const f=await fixture(t);f.setHistory({p1:f.history});
  const release=f.provider.release;let first=true,calls=0;
  f.provider.release=async id=>{calls++;if(first){first=false;if(lostAfterDelete)await release(id);throw Error("lost release ACK");}return release(id);};
  const states=[];
  assert.equal((await f.gate.recoverInFlight({pollMs:1,onStatus:s=>states.push(s.state)})).state,"released");
  assert.deepEqual(states,["reconciliation_retry"]);
  assert.equal(calls,lostAfterDelete?1:2);
  assert.equal(f.provider.calls.filter(x=>x==="release").length,1);
 });
}
test("transient unavailable queue/history is not terminal; keeps original lease",async t=>{
 const f=await fixture(t);let first=true;const queue=f.provider.queue;
 f.provider.queue=async()=>{if(first){first=false;throw Error("loopback unavailable");}return queue();};
 f.setHistory({p1:f.history});
 const states=[];
 assert.equal((await f.gate.recoverInFlight({pollMs:1,onStatus:s=>states.push(s.state)})).state,"released");
 assert.deepEqual(states,["observation_unavailable"]);
 assert.ok(f.provider.calls.filter(x=>x==="heartbeat").length>=2);
});
test("clean journal on startup does not query or mutate resource provider",async t=>{
 const f=await fixture(t);
 const record={...f.record,state:"released"};f.journal.write(record);
 const before=f.provider.calls.slice();
 assert.deepEqual(await f.gate.recoverInFlight(),{state:"clean"});
 assert.deepEqual(f.provider.calls,before);
});
test("actual SIGKILL of isolated gateway process: same live mock lease recovered under flock",async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"war169-crash-"));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 let lease=null,prompt=null,done=false;const calls=[];
 const server=http.createServer(async(req,res)=>{
  const url=req.url;calls.push(url);
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const data=chunks.length?JSON.parse(Buffer.concat(chunks).toString()):{};
  let result;
  if(url==="/instance")result="loopback-instance";
  else if(url==="/lookup")result=lease?.id===data.id?lease:null;
  else if(url==="/eligible")result=true;
  else if(url==="/acquire"){assert.equal(lease,null);lease={id:randomUUID(),owner:data.owner,resources:["gpu:0"],expiresAt:new Date(Date.now()+120000).toISOString()};result=lease;}
  else if(url==="/heartbeat"){assert.equal(data.id,lease.id);lease.expiresAt=new Date(Date.now()+120000).toISOString();result=lease;}
  else if(url==="/release"){assert.equal(data.id,lease.id);lease=null;result={ok:true};}
  else if(url==="/queue")result=prompt&&!done?{queue_running:[prompt],queue_pending:[]}:idle;
  else if(url==="/history")result=prompt&&done?{[prompt[1]]:{prompt,status:{status_str:"success",completed:true}}}:{};
  else if(url==="/prompt"){assert.equal(prompt,null);prompt=[1,"mock-prompt",data.graph,{client_id:data.clientId},[]];result={promptId:prompt[1]};}
  else {res.writeHead(404).end();return;}
  res.setHeader("content-type","application/json");res.end(JSON.stringify(result));
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));});
 const base="http://127.0.0.1:"+server.address().port;
 function makeProvider(base){
  const call=async(name,data={})=>await(await fetch(base+"/"+name,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)})).json();
  return {instance:()=>call("instance"),eligible:()=>call("eligible"),lookup:id=>call("lookup",{id}),acquire:o=>call("acquire",o),heartbeat:id=>call("heartbeat",{id}),release:id=>call("release",{id}),queue:()=>call("queue"),historyAll:()=>call("history"),submit:o=>call("prompt",o)};
 }
 const script='import {createHiveExecutionGate,createExecutionJournal} from '+JSON.stringify(new URL("../src/hive-execution-gate.js",import.meta.url).href)+';import {lockStandaloneHiveJournal} from '+JSON.stringify(new URL("../src/standalone-hive.js",import.meta.url).href)+';const [base,dir]=process.argv.slice(1);const makeProvider='+makeProvider.toString()+';const provider=makeProvider(base);lockStandaloneHiveJournal(dir);const gate=createHiveExecutionGate({provider,journal:createExecutionJournal(dir),baseUrl:base,idleGapMs:1});await gate.run({},async()=>{await gate.submit(base,{1:{class_type:"Test",inputs:{}}},()=>provider.submit({graph:{1:{class_type:"Test",inputs:{}}},clientId:"crash-client"}),{clientId:"crash-client"});console.log("ACCEPTED");await new Promise(()=>setInterval(()=>{},1000));});';
 const child=spawn(process.execPath,["--input-type=module","-e",script,base,dir],{stdio:["ignore","pipe","pipe"]});
 t.after(()=>{if(child.exitCode===null&&child.signalCode===null)child.kill("SIGKILL");});
 let out="",stderr="";child.stderr.on("data",b=>stderr+=b);
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error("child not ready "+stderr)),5000);
  child.stdout.on("data",b=>{out+=b;if(out.includes("ACCEPTED")){clearTimeout(timer);resolve();}});
  child.once("exit",code=>{clearTimeout(timer);reject(Error("early child exit "+code+" "+stderr));});
 });
 const oldLease=lease.id;
 assert.throws(()=>lockStandaloneHiveJournal(dir),/already locked/);
 const ended=once(child,"exit");child.kill("SIGKILL");assert.equal((await ended)[1],"SIGKILL");
 const unlock=lockStandaloneHiveJournal(dir);
 try{
  const journal=createExecutionJournal(dir);
  assert.equal(journal.unresolved()[0].leaseId,oldLease);
  const provider=makeProvider(base);
  const result=await recoverStandaloneHive({hiveProvider:provider,hiveJournalDir:dir,comfyUrl:base},{pollMs:2,onStatus:s=>{assert.equal(s.state,"original_execution_in_flight");assert.equal(lease.id,oldLease);done=true;}});
  assert.equal(result.state,"released");assert.equal(lease,null);
  assert.equal(calls.filter(x=>x==="/prompt").length,1);
  assert.equal(calls.filter(x=>x==="/acquire").length,1);
  assert.ok(calls.filter(x=>x==="/heartbeat").length>=2);
  assert.equal(calls.filter(x=>x==="/release").length,1);
 }finally{unlock();}
});
