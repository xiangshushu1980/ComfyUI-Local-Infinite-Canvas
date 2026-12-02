import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, unlinkSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { TaskStore } from "./task-store.js";
import type { TaskSpec, AttemptIdentity, ProcessCommand, Receipt } from "./task-store.js";
import { hash } from "./store.js";

const rootDir=()=>mkdtempSync(join(tmpdir(),"war158-i1b-"));
const p="story",c="canvas";
function fixture(){
    const root=rootDir(),s=new TaskStore(root);
    s.createProject(p,c);
    s.createObject(p,c,"entity","entity");
    s.createObject(p,c,"scene","scene");
    const v=s.saveEntity({projectId:p,canvasId:c,objectId:"entity",commandId:"entity1",expectedParent:null,content:Buffer.from("original")});
    const spec=(key:string,overrides:Partial<TaskSpec>={}):TaskSpec=>({key,role:"director",executor:"codex",targetId:"scene",expectedParent:null,
        policy:"local",parameters:"{}",inputs:[{projectId:p,objectId:"entity",versionId:v.versionId}],dependencies:[],...overrides});
    const start=(tasks:TaskSpec[],commandId="workflow")=>s.startProcess({projectId:p,canvasId:c,commandId,tasks});
    const advance=()=>s.saveEntity({projectId:p,canvasId:c,objectId:"entity",commandId:"entity2",expectedParent:v.versionId,content:Buffer.from("new")});
    return {root,s,v,spec,start,advance,clean:()=>{s.close();rmSync(root,{recursive:true,force:true});}};
}
function withFixture(fn:(f:ReturnType<typeof fixture>)=>void){const f=fixture();try{fn(f);}finally{f.clean();}}
const taskId=(r:ReturnType<TaskStore["startProcess"]>,key:string)=>String(r.tasks.find(t=>t.task_key===key)!.id);
const receipt=(a:AttemptIdentity,overrides:Partial<Receipt>={}):Receipt=>({...a,outcome:"success",externalId:"external-"+a.attemptId,evidence:"adapter-verified",content:Buffer.from("result"),...overrides});
const worker=join(dirname(fileURLToPath(import.meta.url)),"task-worker.test.ts");
const tsx=join(process.cwd(),"node_modules",".bin","tsx");
function race(root:string,task:string,mode="claim"):Promise<string>{
    return new Promise((resolve,reject)=>{
        const child=spawn(tsx,[worker,root,mode,task],{stdio:"pipe"});let out="",err="";
        child.stdout.on("data",b=>out+=b);child.stderr.on("data",b=>err+=b);
        child.on("error",reject);child.on("exit",code=>code===0?resolve(out.trim()):reject(new Error(err)));
    });
}
test("v1 to v2 migration preserves existing data and does not reopen destructively",()=>withFixture(f=>{
    const db=new DatabaseSync(join(f.root,"domain.sqlite"));
    for(const r of db.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND name LIKE 'bid_%'").all())db.exec("DROP TRIGGER "+r.name);
    db.exec("DROP TABLE batch_manifests; DROP TABLE blocking_ids; DROP TABLE business_ids");
    db.exec("DROP TABLE take_assessments; DROP TABLE revision_task_blockers; DROP TABLE revision_task_scope; DROP TABLE attempt_external_ids; DROP TABLE plan_candidate_acceptances; DROP TABLE current_take_choices; DROP TABLE take_choices; DROP TABLE output_invalidations; DROP TABLE task_artifacts; ALTER TABLE tasks DROP COLUMN result_kind; DROP TABLE shot_projections; DROP TABLE revision_blockers; DROP TABLE task_revisions; DROP TABLE revision_edits; DROP TABLE revision_projects; ALTER TABLE tasks DROP COLUMN gate_scene_id; ALTER TABLE tasks DROP COLUMN dependency_mode; DROP TABLE reconciliation_notes; DROP TABLE attempt_permits; DROP TABLE resource_grants; DROP TABLE generation_batches; DROP TABLE workflow_grants; ALTER TABLE processes DROP COLUMN managed; DROP TABLE plan_decisions; DROP TABLE plan_reviews; DROP TABLE plan_revisions; DROP TABLE receipt_conflicts; DROP TABLE attempts; DROP TABLE task_deps; DROP TABLE task_inputs; DROP TABLE tasks; DROP TABLE processes; PRAGMA user_version=1;");
    db.close();
    const s=new TaskStore(f.root);
    try{
        assert.equal(s.current(p,"entity")?.versionId,f.v.versionId);
        assert.equal(s.readVersion(s.current(p,"entity")!).toString(),"original");
        assert.equal(s.publications(p).length,1);
        assert.equal(s.startProcess({projectId:p,canvasId:c,commandId:"new",tasks:[f.spec("one")]}).tasks.length,1);
    }finally{s.close();}
}));
test("process idempotency, command namespace, project and DAG constraints",()=>withFixture(f=>{
    const a=f.start([f.spec("one"),f.spec("two",{dependencies:["one"]})]);
    assert.deepEqual(f.start([f.spec("one"),f.spec("two",{dependencies:["one"]})]),a);
    assert.throws(()=>f.start([f.spec("one")]),/payload conflict/);
    assert.throws(()=>f.start([f.spec("one")],"entity1"),/payload conflict/);
    assert.throws(()=>f.s.saveEntity({projectId:p,canvasId:c,objectId:"entity",commandId:"workflow",expectedParent:f.v.versionId,content:Buffer.from("x")}),/payload conflict/);
    assert.throws(()=>f.start([f.spec("one",{dependencies:["two"]}),f.spec("two")],"bad"),/forward/);
    assert.throws(()=>f.start([f.spec("one",{inputs:[{projectId:"other",objectId:"entity",versionId:f.v.versionId}]})],"bad2"),/cross-project/);
    assert.throws(()=>f.s.startProcess({projectId:p,canvasId:"wrong",commandId:"x",tasks:[f.spec("one")]}),/mismatch/);
    assert.equal(f.s.snapshot(p).processes.length,1);
    assert.equal(f.s.snapshot(p).tasks.length,2);
}));
test("local dependency chain freezes real bytes and results; Gate/GPU never claim",()=>withFixture(f=>{
    const r=f.start([f.spec("one"),f.spec("two",{dependencies:["one"]}),f.spec("three",{policy:"gpu",dependencies:["two"]}),f.spec("four",{policy:"gate"})]);
    const one=taskId(r,"one"),two=taskId(r,"two");
    assert.equal(f.s.claim(p,two),null);
    const a=f.s.claim(p,one)!;
    assert.ok(a);assert.equal(f.s.claim(p,one),null);
    assert.throws(()=>f.s.recordReceipt(receipt(a)),/no send intent/);
    const req=f.s.beginSend(a)!;
    assert.equal(hash(req),a.requestSha);
    assert.equal(JSON.parse(req).inputs[0].sha256,hash("original"));
    assert.equal(f.s.beginSend(a),null);
    assert.equal(f.s.recordReceipt(receipt(a)),"recorded");
    assert.equal(f.s.recordReceipt(receipt(a)),"duplicate");
    const b=f.s.claim(p,two)!;assert.ok(b);
    const req2=JSON.parse(f.s.beginSend(b)!);
    assert.equal(req2.dependencies[0].attemptId,a.attemptId);
    assert.equal(req2.dependencies[0].result.sha256,hash("result"));
    assert.equal(f.s.recordReceipt(receipt(b)),"recorded");
    assert.equal(f.s.claim(p,taskId(r,"three")),null);assert.equal(f.s.claim(p,taskId(r,"four")),null);
    assert.equal(f.s.snapshot(p).attempts.length,2);
    assert.equal(f.s.snapshot(p).tasks.find(t=>t.task_key==="three")?.reason,"authorization");
    assert.equal(f.s.snapshot(p).tasks.find(t=>t.task_key==="four")?.reason,"gate");
}));
test("real competing processes claim only one attempt and one executor slot",async()=>{
    const f=fixture();
    try{
        const r=f.start([f.spec("one"),f.spec("two")]);
        const results=await Promise.all([race(f.root,taskId(r,"one")),race(f.root,taskId(r,"two"))]);
        assert.equal(results.filter(x=>x==="null").length,1);
        assert.equal(f.s.snapshot(p).attempts.length,1);
    }finally{f.clean();}
});
test("actual process exits after intent; recovery never grants another send",()=>withFixture(f=>{
    const r=f.start([f.spec("one"),f.spec("two")]),t=taskId(r,"one");
    const a=f.s.claim(p,t)!;
    const proc=spawnSync(tsx,[worker,f.root,"intent",JSON.stringify(a)],{encoding:"utf8"});
    assert.equal(proc.status,73,proc.stderr);
    const s=new TaskStore(f.root);
    try{
        s.recover(p);
        assert.equal(s.snapshot(p).attempts[0].state,"unknown");
        assert.equal(s.beginSend(a),null);
        assert.equal(s.claim(p,taskId(r,"two")),null);
        assert.equal(s.bindExternal(a,"real-id"),"bound");
        assert.equal(s.recordReceipt(receipt(a,{externalId:"real-id"})),"recorded");
        assert.equal(s.snapshot(p).attempts[0].state,"success");
        assert.ok(s.claim(p,taskId(r,"two")));
    }finally{s.close();}
}));
test("claimed before intent survives restart; pause blocks sending",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),a=f.s.claim(p,taskId(r,"one"))!;
    const s=new TaskStore(f.root);
    try{
        s.recover(p);s.setPaused(p,c,r.processId,true);
        assert.equal(s.snapshot(p).attempts[0].state,"claimed");
        assert.equal(s.beginSend(a),null);
        s.setPaused(p,c,r.processId,false);
        assert.ok(s.beginSend(a));assert.equal(s.beginSend(a),null);
    }finally{s.close();}
}));
test("cancel without external ID is a request; late success is recorded",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),t=taskId(r,"one"),a=f.s.claim(p,t)!;
    f.s.beginSend(a);f.s.cancel(p,c,t);f.s.recover(p);
    assert.equal(f.s.snapshot(p).attempts[0].state,"unknown");
    assert.equal(f.s.snapshot(p).attempts[0].cancel_requested,1);
    assert.equal(f.s.recordReceipt(receipt(a)),"recorded");
    assert.equal(f.s.snapshot(p).attempts[0].state,"success");
    assert.equal(f.s.snapshot(p).attempts[0].cancel_requested,1);
}));
test("retry requires reliable notAccepted receipt and exact old attempt; contradictions block send",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),t=taskId(r,"one"),a=f.s.claim(p,t)!;
    f.s.beginSend(a);f.s.recover(p);
    assert.throws(()=>f.s.retryNotAccepted(p,c,t,a.attemptId),/not permitted/);
    const rejected=receipt(a,{outcome:"notAccepted",externalId:null,content:undefined});
    assert.equal(f.s.recordReceipt(rejected),"recorded");
    f.s.retryNotAccepted(p,c,t,a.attemptId);
    const b=f.s.claim(p,t)!;assert.notEqual(b.attemptId,a.attemptId);
    assert.notEqual(b.requestId,a.requestId);
    assert.throws(()=>f.s.retryNotAccepted(p,c,t,a.attemptId),/not permitted/);
    assert.equal(f.s.recordReceipt(receipt(a)),"conflict");
    assert.equal(f.s.beginSend(b),null);
    assert.equal(f.s.snapshot(p).tasks[0].reason,"receipt_conflict");
    assert.equal(f.s.snapshot(p).conflicts.length,1);
}));
test("stale input before send retires attempt; after send records historical result only",()=>withFixture(f=>{
    const r=f.start([f.spec("one"),f.spec("two",{executor:"other",dependencies:[]}),f.spec("three",{dependencies:["one"]})]);
    const a=f.s.claim(p,taskId(r,"one"))!,b=f.s.claim(p,taskId(r,"two"))!;
    assert.ok(f.s.beginSend(a));f.advance();
    assert.equal(f.s.beginSend(b),null);
    assert.equal(f.s.recordReceipt(receipt(a)),"recorded");
    const snap=f.s.snapshot(p);
    assert.equal(snap.attempts.find(x=>x.id===a.attemptId)?.applicable,0);
    assert.equal(snap.attempts.find(x=>x.id===a.attemptId)?.state,"success");
    assert.equal(snap.attempts.find(x=>x.id===b.attemptId)?.state,"cancelled");
    assert.equal(f.s.claim(p,taskId(r,"three")),null);
    assert.equal(f.s.publications(p).length,2);
}));
test("missing bytes block dependency and replay does not repair",()=>withFixture(f=>{
    const r=f.start([f.spec("one"),f.spec("two",{dependencies:["one"]})]),a=f.s.claim(p,taskId(r,"one"))!;
    f.s.beginSend(a);const result=receipt(a);f.s.recordReceipt(result);
    unlinkSync(join(f.root,"blobs",hash("result")));
    assert.equal(f.s.recordReceipt(result),"duplicate");
    assert.equal(f.s.claim(p,taskId(r,"two")),null);
    assert.equal(f.s.snapshot(p).tasks.find(t=>t.task_key==="two")?.reason,"missing_dependency");
}));
test("wrong identity rejects; duplicate conflicting receipt freezes executor and dependents",()=>withFixture(f=>{
    const r=f.start([f.spec("one"),f.spec("two",{dependencies:["one"],executor:"other"})]),a=f.s.claim(p,taskId(r,"one"))!;
    assert.throws(()=>f.s.beginSend({...a,requestSha:"wrong"}),/identity mismatch/);
    assert.throws(()=>f.s.beginSend({...a,executor:"other"}),/identity mismatch/);
    f.s.beginSend(a);const result=receipt(a);
    f.s.recordReceipt(result);
    const changed=receipt(a,{content:Buffer.from("different")});
    assert.equal(f.s.recordReceipt(changed),"conflict");
    assert.equal(f.s.recordReceipt(changed),"conflict");
    assert.equal(f.s.snapshot(p).conflicts.length,1);
    assert.equal(f.s.snapshot(p).attempts[0].result_sha,hash("result"));
    assert.equal(f.s.claim(p,taskId(r,"two")),null);
    assert.equal(f.s.snapshot(p).tasks.find(t=>t.task_key==="two")?.reason,"dependency_receipt_conflict");
}));

test("two independent send callers and one durable intent yield one external fixture call",async()=>{
    const f=fixture();
    try{
        const r=f.start([f.spec("one")]),a=f.s.claim(p,taskId(r,"one"))!;
        const results=await Promise.all([race(f.root,JSON.stringify(a),"send"),race(f.root,JSON.stringify(a),"send")]);
        assert.deepEqual(results.sort(),["allowed","denied"]);
        assert.equal(readFileSync(join(f.root,"external-calls"),"utf8"),"call\n");
        f.s.recover(p);
        assert.equal(f.s.beginSend(a),null);
        assert.equal(readFileSync(join(f.root,"external-calls"),"utf8"),"call\n");
    }finally{f.clean();}
});
test("external fixture accepted then process exits without response; unknown holds slot",()=>withFixture(f=>{
    const r=f.start([f.spec("one"),f.spec("two")]),a=f.s.claim(p,taskId(r,"one"))!;
    const proc=spawnSync(tsx,[worker,f.root,"external",JSON.stringify(a)],{encoding:"utf8"});
    assert.equal(proc.status,73,proc.stderr);
    const s=new TaskStore(f.root);
    try{
        s.recover(p);assert.equal(s.beginSend(a),null);assert.equal(s.claim(p,taskId(r,"two")),null);
        assert.equal(readFileSync(join(f.root,"external-calls"),"utf8"),"call\n");
        assert.equal(s.recordReceipt(receipt(a)),"recorded");
        assert.equal(s.readAttemptResult(p,a.attemptId).toString(),"result");
        assert.equal(s.recordReceipt(receipt(a)),"duplicate");
        assert.equal(readFileSync(join(f.root,"external-calls"),"utf8"),"call\n");
    }finally{s.close();}
}));
test("external identity collision disputes both attempts and blocks follow-on",()=>withFixture(f=>{
    const r=f.start([f.spec("one"),f.spec("two"),f.spec("three")]);
    const a=f.s.claim(p,taskId(r,"one"))!;
    f.s.beginSend(a);f.s.bindExternal(a,"same-id");f.s.recordReceipt(receipt(a,{externalId:"same-id"}));
    const b=f.s.claim(p,taskId(r,"two"))!;f.s.beginSend(b);
    assert.equal(f.s.bindExternal(b,"same-id"),"conflict");
    assert.deepEqual(f.s.snapshot(p).attempts.map(x=>x.disputed),[1,1]);
    assert.equal(f.s.claim(p,taskId(r,"three")),null);
    assert.equal(f.s.snapshot(p).conflicts.length,2);
}));
test("actual receipt transaction rollback does not create success before durable accept",()=>withFixture(f=>{
    const r=f.start([f.spec("one")]),a=f.s.claim(p,taskId(r,"one"))!;f.s.beginSend(a);
    const db=new DatabaseSync(join(f.root,"domain.sqlite"));
    try{
        db.exec("CREATE TRIGGER fault_receipt BEFORE UPDATE OF receipt_json ON attempts BEGIN SELECT RAISE(ABORT,'receipt fault'); END;");
        assert.throws(()=>f.s.recordReceipt(receipt(a)),/receipt fault/);
        assert.equal(f.s.snapshot(p).attempts[0].state,"intent");
        assert.equal(f.s.snapshot(p).attempts[0].receipt_json,null);
        assert.throws(()=>f.s.readAttemptResult(p,a.attemptId),/no accepted/);
        db.exec("DROP TRIGGER fault_receipt;");
        f.s.recover(p);assert.equal(f.s.beginSend(a),null);
        assert.equal(f.s.recordReceipt(receipt(a)),"recorded");
        assert.equal(f.s.readAttemptResult(p,a.attemptId).toString(),"result");
    }finally{db.close();}
}));

test("invalid external ID is rejected; conflicting terminal receipt disputes other owner",()=>withFixture(f=>{
    const r=f.start([f.spec("one"),f.spec("two")]),a=f.s.claim(p,taskId(r,"one"))!;
    f.s.beginSend(a);
    assert.throws(()=>f.s.bindExternal(a," "),/invalid external id/);
    assert.throws(()=>f.s.recordReceipt(receipt(a,{externalId:""})),/invalid external id/);
    f.s.recordReceipt(receipt(a,{externalId:"first"}));
    const b=f.s.claim(p,taskId(r,"two"))!;f.s.beginSend(b);f.s.bindExternal(b,"second");
    assert.equal(f.s.recordReceipt(receipt(a,{externalId:"second"})),"conflict");
    assert.deepEqual(f.s.snapshot(p).attempts.map(x=>x.disputed),[1,1]);
    assert.equal(f.s.snapshot(p).attempts.find(x=>x.id===b.attemptId)?.external_id,"second");
}));
