import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { AuthorizedStore } from "./authorized-store.js";
import {DatabaseSync} from "node:sqlite";
import type { RealResource, RoleBinding } from "./authorized-store.js";
import { TaskStore } from "./task-store.js";
import type { TaskSpec, AttemptIdentity, Receipt } from "./task-store.js";
import { hash } from "./store.js";
const p="story",c="canvas",o="SC-RIVER",user={},reviewer={},resource={},fake={};
const config={python:process.env.WAR35_PYTHON||"python3",script:join(process.cwd(),"director-contract/gate_adapter.py")};
const bindings:RoleBinding[]=[
    {role:"director",executor:"codex",policy:"local",targetKind:"scene"},
    {role:"director",executor:"codex",policy:"gate",targetKind:"scene"},
    {role:"h3",executor:"h3-a",policy:"gpu",targetKind:"scene",resource:"gpu:0"},
    {role:"h3",executor:"h3-b",policy:"gpu",targetKind:"scene",resource:"gpu:0"}
];
const assessments=[
    {id:"C-A",gate:"intentA" as const,member:"intent:I-CROSS",result:"pass"},
    {id:"C-B1",gate:"shotB" as const,member:"shot:S01",result:"pass"},
    {id:"C-B2",gate:"shotB" as const,member:"shot:S02",result:"pass"}
];
function fixture(simulation=true,realResource?:RealResource){
    const root=mkdtempSync(join(tmpdir(),"war158-auth-"));let now=1000;
    const open=(mode=simulation)=>new AuthorizedStore(root,{user,reviewer,resource},config,{bindings,simulation:mode,realResource,clock:()=>now});
    const s=open();s.createProject(p,c);s.createObject(p,c,o,"scene");
    const content=readFileSync("director-contract/war35/cross-shot-once.example.v0.1.0.json");
    const plan=s.savePlan(user,{projectId:p,canvasId:c,objectId:o,commandId:"plan1",expectedParent:null,content});
    const ref={projectId:p,objectId:o,versionId:plan.versionId};
    const spec=(key:string,overrides:Partial<TaskSpec>={}):TaskSpec=>({key,role:"h3",executor:"h3-a",targetId:o,
        expectedParent:plan.versionId,policy:"gpu",parameters:'{"seed":42}',inputs:[ref],dependencies:[],...overrides});
    const start=(specs:TaskSpec[],commandId="workflow")=>s.startProcess({projectId:p,canvasId:c,commandId,tasks:specs});
    const scope=(r:ReturnType<typeof start>,tasks=r.tasks.map(t=>String(t.id)))=>{
        const digest=String(s.snapshot(p).processes.find(x=>x.id===r.processId)?.digest);
        s.approveWorkflow(user,p,c,r.processId,digest,tasks,"owner");
    };
    const gate=()=>{s.recordReview(reviewer,ref,"director",assessments,[]);
        s.recordDecision(user,ref,"owner",{id:"D-A",gate:"intentA",verdict:"approved",checkIds:["C-A"]});
        s.recordDecision(user,ref,"owner",{id:"D-B",gate:"shotB",verdict:"approved",checkIds:["C-B1","C-B2"]});};
    const batch=(taskId:string,batchId="batch1",maxAttempts=1,retryAllowed=false,releaseNotAccepted=false)=>{
        const manifestSha=s.previewManifest(p,taskId).manifestSha;
        return s.approveBatch(user,p,c,taskId,"owner",{batchId,manifestSha,maxAttempts,retryAllowed,releaseNotAccepted});};
    const lease=(taskId:string,leaseId="lease1",expiresAt=now+100)=>s.grantSimulatedLease(resource,p,taskId,{
        id:leaseId,manifestSha:s.previewManifest(p,taskId).manifestSha,resource:"gpu:0",owner:"simulator",expiresAt});
    const revise=()=>{const pkg=JSON.parse(content.toString());pkg.plan.revisionId="R3";return s.savePlan(user,{projectId:p,canvasId:c,
        objectId:o,commandId:"plan2",expectedParent:plan.versionId,content:Buffer.from(JSON.stringify(pkg))});};
    return {root,s,open,ref,spec,start,scope,gate,batch,lease,revise,advance:(t:number)=>{now=t;},clean:()=>{s.close();rmSync(root,{recursive:true,force:true});}};
}
function withFixture(fn:(f:ReturnType<typeof fixture>)=>void,mode=true){const f=fixture(mode);try{fn(f);}finally{f.clean();}}
const tid=(r:ReturnType<AuthorizedStore["startProcess"]>,key:string)=>String(r.tasks.find(t=>t.task_key===key)?.id);
const receipt=(a:AttemptIdentity,overrides:Partial<Receipt>={}):Receipt=>({...a,outcome:"success",externalId:"external-"+a.attemptId,evidence:"simulated-verified",content:Buffer.from("result"),...overrides});
const reason=(s:AuthorizedStore,task:string)=>s.snapshot(p).tasks.find(t=>t.id===task)?.reason;

test("explicit workflow scope and registry; raw TaskStore cannot bypass managed process",()=>withFixture(f=>{
    const r=f.start([f.spec("one",{role:"director",executor:"codex",policy:"local"}),f.spec("bad",{role:"h3",executor:"h3-a",policy:"local"})]);
    const one=tid(r,"one"),bad=tid(r,"bad");
    assert.equal(f.s.claim(p,one),null);assert.equal(reason(f.s,one),"workflow_authorization");
    assert.throws(()=>f.scope(r),/outside trusted role/);
    assert.equal(f.s.claim(p,one),null);
    const digest=String(f.s.snapshot(p).processes[0].digest);
    assert.throws(()=>f.s.approveWorkflow(fake,p,c,r.processId,digest,[one],"owner"),/untrusted user/);
    assert.throws(()=>f.s.approveWorkflow(user,p,c,r.processId,"wrong",[one],"owner"),/digest mismatch/);
    f.scope(r,[one]);assert.equal(f.s.claim(p,bad),null);
    const raw=new TaskStore(f.root);
    try{
        assert.throws(()=>raw.claim(p,one),/wrong process authority/);
        assert.throws(()=>raw.setPaused(p,c,r.processId,true),/wrong process authority/);
        const a=f.s.claim(p,one)!;assert.ok(a);assert.throws(()=>raw.beginSend(a),/wrong process authority/);
        assert.ok(f.s.beginSend(a));
        raw.recover(p);assert.equal(f.s.snapshot(p).attempts[0].state,"intent");
    }finally{raw.close();}
}));
test("actual Gate is required for gate policy before claim and rechecked before send",()=>withFixture(f=>{
    const r=f.start([f.spec("one",{role:"director",executor:"codex",policy:"gate"})]),t=tid(r,"one");
    f.scope(r);assert.equal(f.s.claim(p,t),null);assert.equal(reason(f.s,t),"gate");
    f.gate();const a=f.s.claim(p,t)!;assert.ok(a);
    f.s.recordDecision(user,f.ref,"owner",{id:"D-reject",gate:"intentA",verdict:"rejected",checkIds:["C-A"]});
    assert.equal(f.s.beginSend(a),null);assert.equal(reason(f.s,t),"gate");
}));
test("all three permits exact manifest; duplicate batch does not add budget; trusted result only",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),t=tid(r,"one");
    f.scope(r);f.gate();
    assert.equal(f.s.claim(p,t),null);assert.equal(reason(f.s,t),"authorization");
    const m=f.s.previewManifest(p,t).manifestSha;
    const input={batchId:"batch1",manifestSha:m,maxAttempts:1,retryAllowed:false,releaseNotAccepted:false};
    assert.throws(()=>f.s.approveBatch(fake,p,c,t,"owner",input),/untrusted user/);
    assert.throws(()=>f.s.approveBatch(user,p,c,t,"owner",{...input,manifestSha:"bad"}),/manifest mismatch/);
    const batch=f.batch(t);assert.equal(f.batch(t),batch);
    assert.throws(()=>f.s.approveBatch(user,p,c,t,"owner",{...input,maxAttempts:2}),/batch approval conflict/);
    assert.deepEqual(f.s.budget(p,batch),{max:1,used:0});
    assert.equal(f.s.claim(p,t),null);assert.equal(reason(f.s,t),"resource");
    assert.throws(()=>f.s.grantSimulatedLease(fake,p,t,{id:"fake",manifestSha:m,resource:"gpu:0",owner:"fake",expiresAt:1100}),/untrusted resource/);
    f.lease(t);const a=f.s.claim(p,t)!;assert.ok(a);
    assert.deepEqual(f.s.budget(p,batch),{max:1,used:1});
    const request=JSON.parse(f.s.beginSend(a)!);assert.equal(request.executionMode,"simulated");
    const {attemptId,requestId,...manifest}=request;assert.equal(hash(JSON.stringify(manifest)),m);
    assert.equal(f.s.beginSend(a),null);
    assert.throws(()=>f.s.recordReceipt(receipt(a)),/trusted adapter/);
    assert.throws(()=>f.s.recordAdapterReceipt(fake,receipt(a)),/untrusted resource/);
    assert.equal(f.s.recordAdapterReceipt(resource,receipt(a)),"recorded");
    assert.equal(f.s.recordAdapterReceipt(resource,receipt(a)),"duplicate");
    assert.deepEqual(f.s.budget(p,batch),{max:1,used:1});
}));
test("expired unknown lease retains slot across executors and restart, explicit reconciliation only",()=>withFixture(f=>{
    const r=f.start([f.spec("one"),f.spec("two",{executor:"h3-b"})]),aId=tid(r,"one"),bId=tid(r,"two");
    f.scope(r);f.gate();const batch=f.batch(aId);f.batch(bId,"batch2");f.lease(aId);
    const a=f.s.claim(p,aId)!;assert.ok(f.s.beginSend(a));
    f.advance(2000);f.lease(bId,"lease2");
    const s=f.open();
    try{
        s.recover(p);assert.equal(s.snapshot(p).attempts[0].state,"unknown");
        assert.equal(s.beginSend(a),null);assert.equal(s.claim(p,bId),null);
        assert.equal(reason(s,bId),"resource");assert.equal(s.budget(p,batch).used,1);
        assert.throws(()=>s.reconcileUnknown(fake,receipt(a),"operator","verified"),/untrusted resource/);
        assert.equal(s.reconcileUnknown(resource,receipt(a),"operator","verified matched history"),"recorded");
        assert.equal(s.budget(p,batch).used,1);assert.ok(s.claim(p,bId));
    }finally{s.close();}
}));
test("expired before send holds reservation; renewed exact simulated lease resumes once",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),t=tid(r,"one");f.scope(r);f.gate();const batch=f.batch(t);f.lease(t);
    const a=f.s.claim(p,t)!;f.advance(2000);assert.equal(f.s.beginSend(a),null);
    assert.equal(reason(f.s,t),"resource");assert.equal(f.s.budget(p,batch).used,1);
    f.lease(t,"lease1");assert.ok(f.s.beginSend(a));assert.equal(f.s.beginSend(a),null);
}));
test("explicit retry only, new lease, release according to approved policy; disputed release counts again",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),t=tid(r,"one");f.scope(r);f.gate();const batch=f.batch(t,"batch1",1,true,true);f.lease(t);
    const a=f.s.claim(p,t)!;f.s.beginSend(a);f.s.recover(p);
    assert.throws(()=>f.s.retryByUser(user,p,c,t,a.attemptId),/not permitted/);
    const rejected=receipt(a,{outcome:"notAccepted",externalId:null,content:undefined});
    assert.equal(f.s.reconcileUnknown(resource,rejected,"operator","proved not accepted"),"recorded");
    assert.equal(f.s.budget(p,batch).used,0);
    f.s.retryByUser(user,p,c,t,a.attemptId);assert.equal(f.s.claim(p,t),null);f.lease(t,"lease2");
    const b=f.s.claim(p,t)!;assert.ok(b);assert.equal(f.s.budget(p,batch).used,1);
    assert.equal(f.s.recordAdapterReceipt(resource,receipt(a)),"conflict");
    assert.equal(f.s.budget(p,batch).used,2);assert.equal(f.s.beginSend(b),null);
    const original=String(f.s.snapshot(p).attempts.find(x=>x.id===a.attemptId)?.receipt_json);
    assert.throws(()=>f.s.confirmRecordedReceipt(user,resource,a,"wrong","operator","verified"),/not confirmable/);
    f.s.confirmRecordedReceipt(user,resource,a,hash(original),"operator","verified original history");
    assert.equal(f.s.budget(p,batch).used,1);assert.ok(f.s.beginSend(b));
}));
test("no approved retry or release: consumed budget remains after notAccepted",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),t=tid(r,"one");f.scope(r);f.gate();const batch=f.batch(t);f.lease(t);
    const a=f.s.claim(p,t)!;f.s.beginSend(a);
    f.s.recordAdapterReceipt(resource,receipt(a,{outcome:"notAccepted",externalId:null,content:undefined}));
    assert.equal(f.s.budget(p,batch).used,1);assert.throws(()=>f.s.retryByUser(user,p,c,t,a.attemptId),/not permitted/);
}));
test("new formal version before send retires old attempt; no inherited authorization",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),t=tid(r,"one");f.scope(r);f.gate();const batch=f.batch(t,"batch1",1,true,true);f.lease(t);
    const a=f.s.claim(p,t)!;f.revise();assert.equal(f.s.beginSend(a),null);
    assert.equal(f.s.snapshot(p).attempts[0].state,"cancelled");assert.equal(f.s.budget(p,batch).used,0);
    assert.equal(f.s.claim(p,t),null);assert.equal(f.s.gate(f.ref).wholePlan,false);
}));
test("default real mode cannot use simulated leases or dispatch GPU",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),t=tid(r,"one");f.scope(r);f.gate();f.batch(t);
    assert.throws(()=>f.lease(t),/real resource adapter unavailable/);
    assert.equal(f.s.claim(p,t),null);assert.equal(reason(f.s,t),"real_resource_unavailable");
},false));

test("managed pause/cancel/retry require trusted user capability; cancellation before intent releases only if permitted",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),t=tid(r,"one");f.scope(r);f.gate();const batch=f.batch(t,"batch1",1,true,true);f.lease(t);
    assert.throws(()=>f.s.setPaused(p,c,r.processId,true),/trusted user/);
    assert.throws(()=>f.s.pauseByUser(fake,p,c,r.processId,true),/untrusted user/);
    f.s.pauseByUser(user,p,c,r.processId,true);assert.equal(f.s.claim(p,t),null);
    f.s.pauseByUser(user,p,c,r.processId,false);const a=f.s.claim(p,t)!;
    assert.throws(()=>f.s.cancel(p,c,t),/trusted user/);
    assert.throws(()=>f.s.cancelByUser(fake,p,c,t),/untrusted user/);
    assert.throws(()=>f.s.retryNotAccepted(p,c,t,a.attemptId),/trusted user/);
    assert.throws(()=>f.s.retryByUser(fake,p,c,t,a.attemptId),/untrusted user/);
    f.s.cancelByUser(user,p,c,t);assert.equal(f.s.beginSend(a),null);
    assert.equal(f.s.snapshot(p).attempts[0].state,"cancelled");assert.equal(f.s.budget(p,batch).used,0);
}));
test("two OS processes claim different executors on same simulated resource: only one reservation",async()=>{
    const f=fixture();
    try{
        const r=f.start([f.spec("one"),f.spec("two",{executor:"h3-b"})]),t1=tid(r,"one"),t2=tid(r,"two");
        f.scope(r);f.gate();const b1=f.batch(t1),b2=f.batch(t2,"batch2");
        f.lease(t1);f.lease(t2,"lease2");
        const worker=join(dirname(fileURLToPath(import.meta.url)),"auth-worker.test.ts");
        const tsx=join(process.cwd(),"node_modules/.bin/tsx");
        const run=(t:string)=>new Promise<string>((resolve,reject)=>{
            const child=spawn(tsx,[worker,f.root,t,JSON.stringify(bindings),JSON.stringify(config)],{stdio:"pipe"});
            let out="",err="";child.stdout.on("data",b=>out+=b);child.stderr.on("data",b=>err+=b);
            child.on("error",reject);child.on("exit",code=>code===0?resolve(out.trim()):reject(new Error(err)));
        });
        const results=await Promise.all([run(t1),run(t2)]);
        assert.equal(results.filter(x=>x==="null").length,1);
        assert.equal(f.s.snapshot(p).attempts.length,1);
        assert.equal(f.s.budget(p,b1).used+f.s.budget(p,b2).used,1);
    }finally{f.clean();}
});

test("controlled real permit: current lease checked before claim/send, no simulation mixing or budget stacking, no generic receipt",()=>{
    let live=true;const f=fixture(false,{verify:l=>live&&l.id==="test-live-lease"&&l.owner==="test-owner"&&l.resource==="gpu:0"});
    try{
        const r=f.start([f.spec("one")]),t=tid(r,"one");
        f.scope(r);const sha=f.s.previewManifest(p,t).manifestSha;
        const l={id:"test-live-lease",manifestSha:sha,resource:"gpu:0",owner:"test-owner",expiresAt:1100};
        assert.throws(()=>f.batch(t),/current Gate/);
        f.gate();
        assert.throws(()=>f.s.grantRealLease(resource,p,t,l),/approved batch/);
        const b=f.batch(t);
        assert.throws(()=>f.batch(t,"another"),/already exists/);
        assert.throws(()=>f.s.grantSimulatedLease(resource,p,t,l),/real resource adapter unavailable/);
        assert.throws(()=>f.s.grantRealLease(fake,p,t,l),/untrusted resource/);
        assert.throws(()=>f.s.grantRealLease(resource,p,t,{...l,owner:"wrong"}),/not verified/);
        f.s.grantRealLease(resource,p,t,l);
        live=false;assert.equal(f.s.claim(p,t),null);assert.equal(reason(f.s,t),"resource");
        live=true;const a=f.s.claim(p,t)!;assert.ok(a);assert.deepEqual(f.s.budget(p,b),{max:1,used:1});
        live=false;assert.equal(f.s.beginSend(a),null);assert.equal(reason(f.s,t),"resource");
        live=true;const request=f.s.beginSend(a)!;assert.equal(JSON.parse(request).executionMode,"real");assert.equal(f.s.beginSend(a),null);
        assert.throws(()=>f.s.recordAdapterReceipt(resource,receipt(a)),/native adapter/);
        f.s.recover(p);assert.equal(f.s.snapshot(p).attempts[0].state,"unknown");
        assert.equal(f.s.claim(p,t),null);
        assert.throws(()=>f.s.reconcileUnknown(resource,receipt(a),"test","test"),/native adapter/);
        assert.throws(()=>f.s.recordRealAdapterReceipt(resource,receipt(a)),/permit missing/);
        // Controlled receipt only, not actual backend. Terminal can be reconciled after lease expiry.
        live=false;f.advance(1200);
        const terminal=receipt(a,{externalId:null,externalIds:{comfyPromptId:"test-prompt"},evidence:"controlled native transport test only"});
        assert.equal(f.s.recordRealAdapterReceipt(resource,terminal),"recorded");
        assert.equal(f.s.recordRealAdapterReceipt(resource,terminal),"duplicate");
        assert.deepEqual(f.s.budget(p,b),{max:1,used:1});
    }finally{f.clean();}
});
test("v8 to v9 migration preserves nonempty simulated grants and reserved permits",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),t=tid(r,"one");f.scope(r);f.gate();const batch=f.batch(t);f.lease(t);
    const a=f.s.claim(p,t)!;assert.ok(a);
    const db=new DatabaseSync(join(f.root,"domain.sqlite"));
    const before=db.prepare("SELECT * FROM resource_grants").all(),permits=db.prepare("SELECT * FROM attempt_permits").all();
    try{for(const r of db.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND name LIKE 'bid_%'").all())db.exec("DROP TRIGGER "+r.name);db.exec("DROP TABLE batch_manifests; DROP TABLE blocking_ids; DROP TABLE business_ids; PRAGMA user_version=8");}finally{db.close();}
    const reopened=f.open();
    try{
        assert.deepEqual(reopened.budget(p,batch),{max:1,used:1});
        const d=new DatabaseSync(join(f.root,"domain.sqlite"),{readOnly:true});
        try{assert.equal(d.prepare("PRAGMA user_version").get()?.user_version,14);assert.deepEqual(d.prepare("SELECT * FROM resource_grants").all(),before);assert.deepEqual(d.prepare("SELECT * FROM attempt_permits").all(),permits);assert.deepEqual(d.prepare("PRAGMA foreign_key_check").all(),[]);}finally{d.close();}
        assert.equal(JSON.parse(reopened.beginSend(a)!).executionMode,"simulated");
    }finally{reopened.close();}
}));

test("new approval preserves exact manifest before any Attempt; lookup grants no authority",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),t=tid(r,"one");f.scope(r);f.gate();
    const preview=f.s.previewManifest(p,t),batch=f.batch(t);
    const scope={projectId:p,canvasId:c};
    const ref=f.s.resolveBusiness(scope,"B01");
    assert.equal(ref.batchId,batch);
    assert.equal(ref.sha256,preview.manifestSha);
    assert.equal(f.s.inspectBusinessEvidence(scope,"B01/manifest").sha256,preview.manifestSha);
    assert.throws(()=>f.s.inspectBusinessEvidence(scope,"B01/../manifest"));
    assert.throws(()=>f.s.inspectBusinessEvidence({...scope,canvasId:"foreign"},"B01/manifest"),/mismatch/);
    assert.equal(f.s.claim(p,t),null); // no resource grant, despite approved batch and successful inspection
    const db=new DatabaseSync(join(f.root,"domain.sqlite"));
    try{assert.throws(()=>db.exec("UPDATE batch_manifests SET manifest_json='{}'"),/immutable/);}finally{db.close();}
}));
