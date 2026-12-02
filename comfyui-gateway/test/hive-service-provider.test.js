import assert from "node:assert/strict";
import {test} from "node:test";
import {createHiveServiceProvider} from "../src/hive-service-provider.js";
const base="http://127.0.0.1:8188",id="11111111-1111-4111-8111-111111111111",owner="canvas-lab-gateway-22222222-2222-4222-8222-222222222222";
function fixture(verifiers={}){
 const state={invocation:"a".repeat(32),pid:"44",group:"/user.slice/comfyui.service",listenerGroup:"/user.slice/comfyui.service",lease:null,conflict:false,eligible:true,endpoint:base};
 const calls=[];
 const request=async(url,init)=>{
  calls.push({url,method:init.method,body:init.body?JSON.parse(init.body):undefined});
  const pathname=new URL(url).pathname;
  const ok=(body,status=200)=>new Response(JSON.stringify(body),{status});
  if(pathname==="/__hive/services/comfy")return ok({service:{port:8188,runtime:{status:"running",source:"systemd-user:comfyui.service"}}});
  if(pathname==="/queue")return ok({queue_running:[],queue_pending:[]});
  if(pathname==="/api/resources/occupancy")return ok({leases:state.lease?{[id]:state.lease}:{}});
  if(pathname==="/api/leases"){
   if(state.conflict)return ok({code:"RESOURCE_BUSY"},409);
   state.lease={id,owner,resources:["gpu:0"],expiresAt:"2099-01-01T00:00:00Z"};return ok(state.lease,201);
  }
  if(pathname.endsWith("/heartbeat"))return ok(state.lease);
  if(pathname==="/api/leases/"+id&&init.method==="DELETE"){state.lease=null;return ok({id});}
  throw Error("unexpected URL "+url);
 };
 const execute=async(file,args)=>{
  calls.push({file,args});
  if(file==="/usr/bin/systemctl")return {stdout:"ActiveState=active\nMainPID=40\nInvocationID="+state.invocation+"\nControlGroup="+state.group};
  if(file==="/usr/bin/ss")return {stdout:'LISTEN 0 128 127.0.0.1:8188 0.0.0.0:* users:(("python",pid='+state.pid+',fd=7))'};
  if(file==="/fake/hive-resource")return {stdout:JSON.stringify({serviceId:"comfyui",execution:{status:state.eligible?"eligible":"blocked"},runtime:{status:"running"},workload:{status:"idle"},health:{status:"healthy"},requirements:{resources:["gpu:0"]}})};
  throw Error("unexpected executable");
 };
 const readText=async(file)=>file==="/fake/config.json"?JSON.stringify({schemaVersion:1,services:{comfyui:{endpoint:state.endpoint,lifecycle:{provider:"hive0",key:"comfy"},resources:["gpu:0"]}}}):"0::"+state.listenerGroup+"\n";
 const provider=createHiveServiceProvider({baseUrl:base,readinessConfig:"/fake/config.json",cliPath:"/fake/hive-resource",request,execute,readText,...verifiers});
 return {provider,state,calls};
}
test("existing Hive protocol acquires real-service owner, verifies occupancy and releases",async()=>{
 const {provider,calls}=fixture();
 assert.match(await provider.instance(),/\|44$/);assert.equal(await provider.eligible(),true);assert.equal(await provider.canCancelScoped(await provider.instance()),false);
 const lease=await provider.acquire({owner,resource:"gpu:0"});assert.equal(lease.id,id);assert.equal((await provider.lookup(id)).owner,owner);
 await provider.heartbeat(id);await provider.release(id);assert.equal(await provider.lookup(id),null);
 const post=calls.find(x=>x.url?.endsWith("/api/leases"));assert.equal(post.body.owner,owner);assert.deepEqual(post.body.resources,["gpu:0"]);
 assert.equal(post.body.metadata.serviceId,"comfyui");assert.equal("conversationId" in post.body.metadata,false);assert.equal("threadId" in post.body.metadata,false);
 assert.ok(calls.some(x=>x.args?.[0]==="inspect"));assert.equal(calls.filter(x=>x.method==="POST").length,2);
});
test("different backend, non-owned listener, changed invocation fail or change identity",async()=>{
 const {provider,state}=fixture();const initial=await provider.instance();state.invocation="b".repeat(32);assert.notEqual(await provider.instance(),initial);
 state.listenerGroup="/other.service";await assert.rejects(provider.instance(),/not owned/);
 state.endpoint="http://127.0.0.1:8199";await assert.rejects(provider.eligible(),/does not match/);
});
test("definite Hive resource conflict, denied owner, unavailable readiness",async()=>{
 const {provider,state,calls}=fixture();state.conflict=true;
 await assert.rejects(provider.acquire({owner,resource:"gpu:0"}),e=>e.definitelyNotAcquired===true);
 await assert.rejects(provider.acquire({owner:"fake-agent-thread",resource:"gpu:0"}),/Invalid Gateway run identity/);
 state.eligible=false;assert.equal(await provider.eligible(),false);
 assert.equal(calls.filter(x=>x.method==="POST").length,1);
});

test("real adapter never advertises receipt or cancel contract by default",async()=>{
 const {provider,calls}=fixture(),instance=await provider.instance();
 assert.equal(await provider.submissionContractFor(instance),null);
 assert.equal(await provider.canCancelScoped(instance),false);
 assert.equal(await provider.canConfirmFree(),false);
 assert.equal(calls.filter(x=>x.method==="POST").length,0);
});
test("verified receipt contract and cancel require exact instance plus explicit non-reuse proof",async()=>{
 const f=fixture({verifyReceiptContract:async()=>true,verifyScopedCancel:async()=>true});
 const initial=await f.provider.instance();
 assert.equal(await f.provider.submissionContractFor(initial),"comfy-receipt-v1");
 assert.equal(await f.provider.canCancelScoped(initial),false);
 const g=fixture({verifyReceiptContract:async()=>true,verifyScopedCancel:async()=>true,verifyExclusivePromptIds:async()=>true});
 const instance=await g.provider.instance();
 assert.equal(await g.provider.canCancelScoped(instance),true);
 g.state.invocation="c".repeat(32);
 assert.equal(await g.provider.submissionContractFor(instance),null);
 assert.equal(await g.provider.canCancelScoped(instance),false);
});
