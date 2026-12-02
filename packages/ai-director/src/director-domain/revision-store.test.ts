import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync,readFileSync,rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { RevisionStore } from "./revision-store.js";
import { AuthorizedStore } from "./authorized-store.js";
import { DomainStore } from "./store.js";
import type { TaskSpec, AttemptIdentity, Receipt } from "./task-store.js";
import type { RoleBinding } from "./authorized-store.js";
const p="story",c="canvas",scene="SC-RIVER",user={},reviewer={},resource={},fake={};
const config={python:process.env.WAR35_PYTHON||"python3",script:join(process.cwd(),"director-contract/gate_adapter.py")};
const bindings:RoleBinding[]=[
    {role:"frame",executor:"frame1",policy:"local",targetKind:"shot"},
    {role:"frame",executor:"frame2",policy:"local",targetKind:"shot"},
    {role:"manifest",executor:"compiler",policy:"local",targetKind:"segment"},
    {role:"h3",executor:"h3",policy:"gpu",targetKind:"segment",resource:"gpu:0"},
];
const raw=readFileSync("director-contract/war35/cross-shot-once.example.v0.1.0.json");
function fixture(){
    const root=mkdtempSync(join(tmpdir(),"war158-revision-"));
    const open=()=>new RevisionStore(root,{user,reviewer,resource},config,{bindings,simulation:true,clock:()=>1000});
    const s=open();s.createProject(p,c);s.createObject(p,c,scene,"scene");
    s.createObject(p,c,"location","entity");
    s.createObject(p,c,"g12","segment",scene);s.createObject(p,c,"g1","segment",scene);
    const l=s.reviseEntity(user,{projectId:p,canvasId:c,objectId:"location",expectedParent:null,commandId:"loc1",content:Buffer.from("room")});
    const loc={projectId:p,objectId:"location",versionId:l.versionId};
    const plan=s.savePlan(user,{projectId:p,canvasId:c,objectId:scene,expectedParent:null,commandId:"plan1",content:raw});
    const s1=s.shotRef(p,scene,"S01")!,s2=s.shotRef(p,scene,"S02")!;
    const spec=(key:string,overrides:Partial<TaskSpec>={}):TaskSpec=>({key,role:"frame",executor:"frame1",targetId:s1.objectId,
        expectedParent:s1.versionId,policy:"local",parameters:"{}",inputs:[s1,loc],dependencies:[],dependencyMode:"exact",...overrides});
    const specs=[
        spec("k1"),
        spec("k2",{executor:"frame2",targetId:s2.objectId,expectedParent:s2.versionId,inputs:[s2,loc]}),
        spec("m12",{role:"manifest",executor:"compiler",targetId:"g12",expectedParent:null,inputs:[s1,s2,loc],dependencies:["k1","k2"]}),
        spec("m1",{role:"manifest",executor:"compiler",targetId:"g1",expectedParent:null,inputs:[s1,loc],dependencies:["k1"]}),
        spec("gpu12",{role:"h3",executor:"h3",targetId:"g12",expectedParent:null,inputs:[s1,s2,loc],dependencies:["m12"],policy:"gpu",gateSceneId:scene}),
        spec("gpu1",{role:"h3",executor:"h3",targetId:"g1",expectedParent:null,inputs:[s1,loc],dependencies:["m1"],policy:"gpu",gateSceneId:scene})
    ];
    const command={projectId:p,canvasId:c,commandId:"workflow",tasks:specs};
    const r=s.startProcess(command);
    const digest=String(s.snapshot(p).processes.find(x=>x.id===r.processId)?.digest);
    s.approveWorkflow(user,p,c,r.processId,digest,r.tasks.map(t=>String(t.id)),"owner");
    const task=(key:string)=>String(r.tasks.find(t=>t.task_key===key)?.id);
    const result=(a:AttemptIdentity,extra:Partial<Receipt>={}):Receipt=>({...a,outcome:"success",externalId:"external-"+a.attemptId,evidence:"test",content:Buffer.from("result:"+a.attemptId),...extra});
    const start=(key:string)=>{const a=s.claim(p,task(key));assert.ok(a,key);assert.ok(s.beginSend(a));return a;};
    const finish=(key:string)=>{const a=start(key);assert.equal(s.recordAdapterReceipt(resource,result(a)),"recorded");return a;};
    const edit=(choice:"pending"|"cancel"|"queue"|"hold"="pending",mutate:(pkg:any)=>void=(pkg)=>{pkg.plan.shots[1].visualDesign.description="不同机位观察落地";},commandId="edit1")=>{
        const pkg=JSON.parse(raw.toString());pkg.plan.revisionId="R3";mutate(pkg);
        return s.revisePlan(user,{projectId:p,canvasId:c,objectId:scene,expectedParent:plan.versionId,commandId,content:Buffer.from(JSON.stringify(pkg))},choice);
    };
    const gate=(versionId=plan.versionId)=>{
        const ref={projectId:p,objectId:scene,versionId};
        s.recordReview(reviewer,ref,"director",[
            {id:"C-A",gate:"intentA",member:"intent:I-CROSS",result:"pass"},
            {id:"C-B1",gate:"shotB",member:"shot:S01",result:"pass"},
            {id:"C-B2",gate:"shotB",member:"shot:S02",result:"pass"}],[]);
        s.recordDecision(user,ref,"owner",{id:"D-A",gate:"intentA",verdict:"approved",checkIds:["C-A"]});
        s.recordDecision(user,ref,"owner",{id:"D-B",gate:"shotB",verdict:"approved",checkIds:["C-B1","C-B2"]});
    };
    const next=(key:string,editId="edit1")=>{const row=s.revisionState(p,editId)?.revisions.find(r=>r.old_task_id===task(key));return row?.new_task_id?String(row.new_task_id):null;};
    return {root,s,open,s1,s2,loc,plan,r,spec,command,task,start,finish,result,edit,next,gate,clean:()=>{s.close();rmSync(root,{recursive:true,force:true});}};
}
function withFixture(fn:(f:ReturnType<typeof fixture>)=>void){const f=fixture();try{fn(f);}finally{f.clean();}}
test("B4 single shot edit keeps S01 bytes/results, creates exactly k2/m12/gpu12, new GPU never inherits batch",()=>withFixture(f=>{
    const a1=f.finish("k1");f.finish("k2");f.finish("m12");f.finish("m1");f.gate();
    const t=f.task("gpu12"),m=f.s.previewManifest(p,t).manifestSha;
    f.s.approveBatch(user,p,c,t,"owner",{batchId:"batch1",manifestSha:m,maxAttempts:1,retryAllowed:false,releaseNotAccepted:false});
    f.s.grantSimulatedLease(resource,p,t,{id:"lease1",manifestSha:m,resource:"gpu:0",owner:"test",expiresAt:1100});
    const oldGpu=f.s.claim(p,t)!;assert.ok(oldGpu);f.s.beginSend(oldGpu);f.s.recordAdapterReceipt(resource,f.result(oldGpu));
    const prior=f.s.publications(p).length;
    const v=f.edit();assert.equal(v.changed,true);
    assert.deepEqual(f.s.shotRef(p,scene,"S01"),f.s1);
    assert.notEqual(f.s.shotRef(p,scene,"S02")?.versionId,f.s2.versionId);
    assert.equal(f.s.publications(p).length,prior+2);
    assert.equal(f.s.revisionState(p,"edit1")?.revisions.length,3);
    assert.equal(f.next("k1"),null);assert.equal(f.next("m1"),null);assert.equal(f.next("gpu1"),null);
    assert.equal(f.s.readAttemptResult(p,a1.attemptId).toString(),"result:"+a1.attemptId);
    assert.equal(f.s.snapshot(p).attempts.find(a=>a.id===a1.attemptId)?.applicable,1);
    assert.equal(f.s.snapshot(p).attempts.find(a=>a.id===oldGpu.attemptId)?.applicable,0);
    assert.equal(f.s.budget(p,"batch1").used,1);
    const k2=f.next("k2")!,m12=f.next("m12")!,gpu12=f.next("gpu12")!;
    assert.equal(f.s.claim(p,m12),null);
    const a=f.s.claim(p,k2)!;assert.ok(a);
    const req=JSON.parse(f.s.beginSend(a)!);
    assert.equal(req.inputs.find((r:any)=>r.objectId===f.s2.objectId).versionId,f.s.shotRef(p,scene,"S02")?.versionId);
    f.s.recordAdapterReceipt(resource,f.result(a));
    const b=f.s.claim(p,m12)!;assert.ok(b);
    const req2=JSON.parse(f.s.beginSend(b)!);
    assert.deepEqual(new Set(req2.dependencies.map((d:any)=>d.attemptId)),new Set([a1.attemptId,a.attemptId]));
    f.s.recordAdapterReceipt(resource,f.result(b));
    assert.equal(f.s.claim(p,gpu12),null);
    f.gate(v.versionId);assert.equal(f.s.claim(p,gpu12),null);
    assert.equal(f.s.snapshot(p).tasks.find(t=>t.id===gpu12)?.reason,"authorization");
    assert.deepEqual(f.edit(),v);assert.deepEqual(f.s.startProcess(f.command),f.r);
    assert.equal(f.s.revisionState(p,"edit1")?.revisions.length,3);
}));
test("shared action and external location changes reach every actual consumer",()=>withFixture(f=>{
    f.edit("pending",pkg=>{pkg.plan.actions[0].description+="，共享动作改变";});
    assert.notEqual(f.s.shotRef(p,scene,"S01")?.versionId,f.s1.versionId);
    assert.notEqual(f.s.shotRef(p,scene,"S02")?.versionId,f.s2.versionId);
    assert.equal(f.s.revisionState(p,"edit1")?.revisions.length,6);
    f.s.reviseEntity(user,{projectId:p,canvasId:c,objectId:"location",expectedParent:f.loc.versionId,commandId:"loc2",content:Buffer.from("changed room")});
    assert.equal(f.s.revisionState(p,"loc2")?.revisions.length,6);
}));
for(const choice of ["pending","cancel","queue","hold"] as const){
    test("running old task conflict "+choice+" persists across restart; late success historical",()=>withFixture(f=>{
        const a=f.start("k2");const v=f.edit(choice);assert.equal(v.changed,true);
        const n=f.next("k2")!;
        const s=f.open();
        try{
            s.recover(p);assert.equal(s.revisionState(p,"edit1")?.edit.choice,choice);
            assert.equal(s.claim(p,n),null);
            assert.equal(s.snapshot(p).attempts.find(x=>x.id===a.attemptId)?.cancel_requested,choice==="cancel"?1:0);
            const other=s.claim(p,f.task("k1"));assert.ok(other,"unrelated k1 continues");
            assert.equal(s.recordAdapterReceipt(resource,f.result(a)),"recorded");
            assert.equal(s.snapshot(p).attempts.find(x=>x.id===a.attemptId)?.applicable,0);
            if(choice==="pending"||choice==="hold"){
                assert.equal(s.claim(p,n),null);assert.throws(()=>s.chooseRevision(fake,p,c,"edit1","queue"),/untrusted user/);
                s.chooseRevision(user,p,c,"edit1","queue");
            }
            assert.ok(s.claim(p,n));
        }finally{s.close();}
    }));
}
test("same semantic content, reads and invalid draft create zero versions or task dispatch",()=>withFixture(f=>{
    const before=f.s.publications(p).length, tasks=f.s.snapshot(p).tasks.length;
    const v=f.edit("pending",()=>{});
    assert.equal(v.changed,false);assert.equal(v.versionId,f.plan.versionId);
    assert.equal(f.s.revisionState(p,"edit1"),null);
    assert.equal(f.s.publications(p).length,before);
    assert.equal(f.s.snapshot(p).tasks.length,tasks);assert.equal(f.s.snapshot(p).attempts.length,0);
    const x=f.s.reviseEntity(user,{projectId:p,canvasId:c,objectId:"location",expectedParent:f.loc.versionId,commandId:"same",content:Buffer.from("room")});
    assert.equal(x.changed,false);
    assert.throws(()=>f.edit("pending",pkg=>{pkg.plan.shots[1].id=null;},"bad"),/WAR-35/);
    assert.equal(f.s.publications(p).length,before);
}));
test("unknown dependency stops rather than guessing; no legacy write bypass",()=>withFixture(f=>{
    const r=f.s.startProcess({projectId:p,canvasId:c,commandId:"uncertain",tasks:[f.spec("unknown",{dependencyMode:"unknown",inputs:[]})]});
    const unknown=String(r.tasks[0].id);
    assert.equal(f.s.claim(p,unknown),null);
    assert.equal(f.s.snapshot(p).tasks.find(t=>t.id===unknown)?.reason,"dependency_unknown");
    f.edit();
    const row=f.s.revisionState(p,"edit1")?.revisions.find(r=>r.old_task_id===unknown);
    assert.equal(row?.new_task_id,null);assert.equal(row?.reason,"dependency_unknown");
    assert.equal(f.s.claim(p,unknown),null);
    const legacy=new DomainStore(f.root);
    try{assert.throws(()=>legacy.saveEntity({projectId:p,canvasId:c,objectId:"location",expectedParent:f.loc.versionId,commandId:"raw",content:Buffer.from("x")}),/revision-aware/);}finally{legacy.close();}
}));
test("formal commit and revision scheduling rollback together on actual SQLite fault",()=>withFixture(f=>{
    const db=new DatabaseSync(join(f.root,"domain.sqlite"));
    try{
        db.exec("CREATE TRIGGER fail_revision BEFORE INSERT ON task_revisions BEGIN SELECT RAISE(ABORT,'revision fault'); END;");
        const before=f.s.publications(p).length;
        assert.throws(()=>f.edit(),/revision fault/);
        assert.equal(f.s.current(p,scene)?.versionId,f.plan.versionId);assert.deepEqual(f.s.shotRef(p,scene,"S02"),f.s2);
        assert.equal(f.s.revisionState(p,"edit1"),null);assert.equal(f.s.snapshot(p).tasks.length,6);assert.equal(f.s.publications(p).length,before);
        db.exec("DROP TRIGGER fail_revision;");
        assert.equal(f.edit().changed,true);assert.equal(f.s.revisionState(p,"edit1")?.revisions.length,3);
    }finally{db.close();}
}));

test("uncovered baseline change is not guessed local: all affected scope stops for review",()=>withFixture(f=>{
    const v=f.edit("pending",pkg=>{pkg.plan.state.baseline[0].value.value=true;});
    assert.equal(v.changed,true);
    const rev=f.s.revisionState(p,"edit1")!;
    assert.equal(rev.revisions.length,6);
    assert.ok(rev.revisions.every(r=>r.new_task_id===null&&r.reason==="dependency_unknown"));
    for(const t of f.r.tasks) assert.equal(f.s.claim(p,String(t.id)),null);
}));
test("successive edits preserve held policy until explicit resume",()=>withFixture(f=>{
    const v=f.edit("hold"),first=f.next("k2")!;
    assert.equal(f.s.claim(p,first),null);
    const pkg=JSON.parse(raw.toString());pkg.plan.revisionId="R4";pkg.plan.shots[1].visualDesign.description="第三个机位";
    f.s.revisePlan(user,{projectId:p,canvasId:c,objectId:scene,expectedParent:v.versionId,commandId:"edit2",content:Buffer.from(JSON.stringify(pkg))});
    const rev=f.s.revisionState(p,"edit2")!;
    assert.equal(rev.edit.choice,"hold");
    const next=String(rev.revisions.find(r=>r.old_task_id===first)?.new_task_id);
    assert.equal(f.s.claim(p,next),null);
    f.s.chooseRevision(user,p,c,"edit2","queue");assert.ok(f.s.claim(p,next));
}));
test("unchanged single-shot generation keeps media deps but old Gate-bound permit cannot dispatch",()=>withFixture(f=>{
    f.finish("k1");f.finish("m1");f.gate();
    const t=f.task("gpu1"),old=f.s.previewManifest(p,t);
    f.s.approveBatch(user,p,c,t,"owner",{batchId:"b-old",manifestSha:old.manifestSha,maxAttempts:1,retryAllowed:false,releaseNotAccepted:false});
    f.s.grantSimulatedLease(resource,p,t,{id:"l-old",manifestSha:old.manifestSha,resource:"gpu:0",owner:"test",expiresAt:1100});
    const v=f.edit();
    const next=f.s.previewManifest(p,t);
    assert.equal(f.next("gpu1"),null);
    assert.deepEqual(next.manifest.inputs,old.manifest.inputs);
    assert.deepEqual(next.manifest.dependencies,old.manifest.dependencies);
    assert.notEqual(next.manifestSha,old.manifestSha);
    assert.equal(f.s.claim(p,t),null);
    f.gate(v.versionId);
    assert.equal(f.s.claim(p,t),null);assert.equal(f.s.budget(p,"b-old").used,0);
    assert.equal(f.s.snapshot(p).tasks.find(x=>x.id===t)?.reason,"authorization");
}));
test("repeat edits carry unresolved old in-flight blocker until true terminal",()=>withFixture(f=>{
    const a=f.start("k2"),v=f.edit("queue"),first=f.next("k2")!;
    const pkg=JSON.parse(raw.toString());pkg.plan.revisionId="R4";pkg.plan.shots[1].visualDesign.description="再改机位";
    f.s.revisePlan(user,{projectId:p,canvasId:c,objectId:scene,expectedParent:v.versionId,commandId:"edit2",content:Buffer.from(JSON.stringify(pkg))},"queue");
    const state=f.s.revisionState(p,"edit2")!;
    const next=String(state.revisions.find(r=>r.old_task_id===first)?.new_task_id);
    assert.ok(state.blockers.some(b=>b.task_id===f.task("k2")));
    assert.equal(f.s.claim(p,next),null);
    f.s.recordAdapterReceipt(resource,f.result(a));
    assert.ok(f.s.claim(p,next));
}));

test("business aliases preserve Plan target and task supersession without changing authority",()=>{
    const f=fixture();
    try{
        const scope={projectId:p,canvasId:c,sceneId:scene};
        const original=f.s.resolveBusiness(scope,"R2");
        assert.equal(original.versionId,f.plan.versionId);
        assert.equal(original.revisionId,"R2");
        const shot=f.s.resolveBusiness(scope,"S02");
        assert.equal(shot.objectId,f.s2.objectId);
        const oldTask=f.s.resolveBusiness(scope,"T02");
        assert.equal(oldTask.taskId,f.task("k2"));
        const revised=f.edit("pending",pkg=>{pkg.plan.revisionId="R-legacy-test";pkg.plan.shots[1].visualDesign.description="独立别名修订测试";});
        const alias=f.s.resolveBusiness(scope,"R3");
        assert.equal(alias.versionId,revised.versionId);
        assert.equal(alias.revisionId,"R-legacy-test");
        assert.deepEqual(f.s.resolveBusiness(scope,"R2"),original);
        assert.equal(f.s.resolveBusiness(scope,"S02").objectId,shot.objectId);
        assert.equal(f.s.resolveBusiness(scope,"T02").taskId,oldTask.taskId);
        const db=new DatabaseSync(join(f.root,"domain.sqlite"),{readOnly:true});
        try{
            const row=db.prepare("SELECT revision_id,plan_sha FROM plan_revisions WHERE project_id=? AND object_id=? AND version_id=?").get(p,scene,revised.versionId);
            assert.equal(row?.revision_id,"R-legacy-test");assert.equal(row?.plan_sha,alias.sha256);
            const next=f.next("k2");assert.ok(next);
            const mapped=db.prepare("SELECT ordinal FROM business_ids WHERE project_id=? AND kind='task' AND target_id=?").get(p,next);
            assert.ok(mapped);assert.ok(Number(mapped.ordinal)>6);
            assert.equal(f.s.resolveBusiness(scope,"T"+String(mapped.ordinal).padStart(2,"0")).taskId,next);
        }finally{db.close()}
    }finally{f.clean()}
});

test("precise version references retain history and cannot bypass owner or CAS",()=>withFixture(f=>{
    const scope={projectId:p,canvasId:c,sceneId:scene};
    const r2=f.s.resolveBusiness(scope,"R2"),a=f.s.resolveBusiness(scope,"S01.V1"),b=f.s.resolveBusiness(scope,"S02.V1");
    const pkg=JSON.parse(raw.toString());pkg.plan.revisionId="R-vtest";pkg.plan.shots[1].visualDesign.description="精确历史版本测试";
    const cmd={...scope,objectId:scene,expectedParent:r2.versionId!,commandId:"version-edit",content:Buffer.from(JSON.stringify(pkg))};
    assert.throws(()=>f.s.revisePlan(fake,cmd),/untrusted user/);
    const changed=f.s.revisePlan(user,cmd);
    assert.equal(f.s.resolveBusiness(scope,"R3").versionId,changed.versionId);
    assert.equal(f.s.resolveBusiness(scope,"S01.V1").versionId,a.versionId);
    assert.equal(f.s.resolveBusiness(scope,"S02.V1").versionId,b.versionId);
    assert.equal(f.s.resolveBusiness(scope,"S02.V1").current,false);
    assert.equal(f.s.resolveBusiness(scope,"S02").versionShortId,"S02.V2");
    assert.notEqual(f.s.resolveBusiness(scope,"S02.V2").versionId,b.versionId);
    assert.deepEqual(f.s.revisePlan(user,cmd),changed);
    assert.throws(()=>f.s.revisePlan(user,{...cmd,commandId:"stale"}),/stale parent/);
    assert.throws(()=>f.s.resolveBusiness(scope,"S02.V3"),/not found/);
    const db=new DatabaseSync(join(f.root,"domain.sqlite"));
    try{
        assert.throws(()=>db.exec("DELETE FROM publications"),/immutable/);
        assert.throws(()=>db.exec("UPDATE publications SET seq=seq+100"),/immutable/);
    }finally{db.close();}
}));
