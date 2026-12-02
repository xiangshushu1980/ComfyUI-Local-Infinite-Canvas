import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,rmSync,unlinkSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {spawnSync} from "node:child_process";
import {RevisionStore} from "./revision-store.js";
import {AuthorizedStore} from "./authorized-store.js";
import {hash} from "./store.js";
import type {TaskSpec,AttemptIdentity,Receipt} from "./task-store.js";
import type {RoleBinding} from "./authorized-store.js";
const p="story",c="canvas",scene="SC-RIVER",u={},rv={},res={},fake={};
const adapter={python:process.env.WAR35_PYTHON||"python3",script:join(process.cwd(),"director-contract/gate_adapter.py")};
const bindings:RoleBinding[]=[
    {role:"compiler",executor:"compiler-a",policy:"local",targetKind:"segment",resultKind:"segment"},
    {role:"compiler",executor:"compiler-b",policy:"local",targetKind:"segment",resultKind:"segment"},
    {role:"director",executor:"director",policy:"local",targetKind:"scene",resultKind:"plan-candidate"},
    {role:"frame",executor:"frame",policy:"local",targetKind:"shot",resultKind:"shot-evidence"},
    {role:"frame",executor:"frame-b",policy:"local",targetKind:"shot",resultKind:"shot-evidence"},
    {role:"h3",executor:"h3",policy:"gpu",targetKind:"take",resultKind:"take",resource:"gpu:0"},
];
const raw=readFileSync("director-contract/war35/cross-shot-once.example.v0.1.0.json");
const manifest=(prompt="sample")=>Buffer.from(JSON.stringify({kind:"segment-manifest/1",prompt}));
function fixture(){
    const root=mkdtempSync(join(tmpdir(),"war158-artifact-"));
    const open=()=>new RevisionStore(root,{user:u,reviewer:rv,resource:res},adapter,{bindings,simulation:true,clock:()=>1000});
    const s=open();s.createProject(p,c);s.createObject(p,c,scene,"scene");s.createObject(p,c,"g","segment",scene);s.createObject(p,c,"take1","take","g");s.createObject(p,c,"take2","take","g");
    const plan=s.savePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"plan1",expectedParent:null,content:raw});
    const ref={projectId:p,objectId:scene,versionId:plan.versionId},shot=s.shotRef(p,scene,"S02")!;
    const spec=(key:string,overrides:Partial<TaskSpec>={}):TaskSpec=>({key,role:"compiler",executor:"compiler-a",targetId:"g",expectedParent:s.current(p,"g")?.versionId??null,
        policy:"local",parameters:"{}",inputs:[shot],dependencies:[],dependencyMode:"exact",resultKind:"segment",...overrides});
    const workflow=(commandId:string,specs:TaskSpec[])=>{
        const r=s.startProcess({projectId:p,canvasId:c,commandId,tasks:specs});
        const digest=String(s.snapshot(p).processes.find(x=>x.id===r.processId)?.digest);
        s.approveWorkflow(u,p,c,r.processId,digest,r.tasks.map(t=>String(t.id)),"owner");
        return r.tasks.map(t=>String(t.id));
    };
    const start=(t:string)=>{const a=s.claim(p,t);assert.ok(a);assert.ok(s.beginSend(a));return a;};
    const receipt=(a:AttemptIdentity,content:Buffer):Receipt=>({...a,outcome:"success",externalId:"ext-"+a.attemptId,evidence:"test-local-fixture",content});
    const publish=(a:AttemptIdentity,content=manifest())=>s.recordAdapterReceipt(res,receipt(a,content));
    const segment=()=>{const [t]=workflow("compile",[spec("compile")]);const a=start(t);publish(a);return {a,t,ref:s.current(p,"g")!};};
    const gate=(versionId=plan.versionId)=>{
        const ref={projectId:p,objectId:scene,versionId};
        s.recordReview(rv,ref,"director",[{id:"C-A",gate:"intentA",member:"intent:I-CROSS",result:"pass"},{id:"C-B1",gate:"shotB",member:"shot:S01",result:"pass"},{id:"C-B2",gate:"shotB",member:"shot:S02",result:"pass"}],[]);
        s.recordDecision(u,ref,"owner",{id:"D-A",gate:"intentA",verdict:"approved",checkIds:["C-A"]});
        s.recordDecision(u,ref,"owner",{id:"D-B",gate:"shotB",verdict:"approved",checkIds:["C-B1","C-B2"]});
    };
    const gen=(objectId:string,seg= s.current(p,"g")!)=>{
        const [t]=workflow("gen-"+objectId,[spec("gen",{role:"h3",executor:"h3",targetId:objectId,expectedParent:null,policy:"gpu",inputs:[seg],gateSceneId:scene,resultKind:"take"})]);
        const sha=s.previewManifest(p,t).manifestSha;
        s.approveBatch(u,p,c,t,"owner",{batchId:"batch-"+objectId,manifestSha:sha,maxAttempts:1,retryAllowed:false,releaseNotAccepted:false});
        s.grantSimulatedLease(res,p,t,{id:"lease-"+objectId,manifestSha:sha,resource:"gpu:0",owner:"fixture",expiresAt:1100});
        return {t,a:start(t)};
    };
    const changed=()=>{const pkg=JSON.parse(raw.toString());pkg.plan.revisionId="R3";pkg.plan.shots[1].visualDesign.description="换机位";return Buffer.from(JSON.stringify(pkg));};
    return {root,open,s,ref,shot,spec,workflow,start,receipt,publish,segment,gate,gen,changed,clean:()=>{s.close();rmSync(root,{recursive:true,force:true});}};
}
function run(fn:(f:ReturnType<typeof fixture>)=>void){const f=fixture();try{fn(f);}finally{f.clean();}}
test("B2 competing formal segment writers: one CAS winner, old result candidate only; replay and restart",()=>run(f=>{
    const [t1,t2]=f.workflow("two",[f.spec("a"),f.spec("b",{executor:"compiler-b"})]);
    const a=f.start(t1),b=f.start(t2),before=f.s.publications(p).length;
    assert.equal(f.publish(a),"recorded");
    const v=f.s.current(p,"g")!;assert.ok(v);
    assert.equal(f.publish(b,manifest("other")),"recorded");
    assert.equal(f.publish(a),"duplicate");
    assert.deepEqual(f.s.current(p,"g"),v);
    assert.equal(f.s.publications(p).length,before+1);
    assert.equal(f.s.artifacts(p).find(x=>x.attempt_id===b.attemptId)?.version_id,null);
    assert.equal(f.s.artifacts(p).find(x=>x.attempt_id===b.attemptId)?.applicable,false);
    const s=f.open();try{assert.deepEqual(s.current(p,"g"),v);assert.equal(s.artifacts(p).length,2);}finally{s.close();}
}));
test("B2 artifact publication transaction fault: no pointer/result/publish; recover same attempt once",()=>run(f=>{
    const [t]=f.workflow("compile",[f.spec("a")]),a=f.start(t),before=f.s.publications(p).length;
    const db=new DatabaseSync(join(f.root,"domain.sqlite"));
    try{
        db.exec("CREATE TRIGGER fail_art BEFORE INSERT ON task_artifacts BEGIN SELECT RAISE(ABORT,'artifact fault'); END;");
        assert.throws(()=>f.publish(a),/artifact fault/);
        assert.equal(f.s.current(p,"g"),null);assert.equal(f.s.artifacts(p).length,0);
        assert.equal(f.s.publications(p).length,before);
        assert.equal(f.s.snapshot(p).attempts.find(x=>x.id===a.attemptId)?.state,"intent");
        db.exec("DROP TRIGGER fail_art;");
        const s=f.open();try{s.recover(p);assert.equal(s.beginSend(a),null);assert.equal(s.recordAdapterReceipt(res,f.receipt(a,manifest())),"recorded");
            assert.ok(s.current(p,"g"));assert.equal(s.publications(p).length,before+1);}finally{s.close();}
    }finally{db.close();}
}));
test("validated plan candidate cannot overwrite canonical until explicit user CAS; derived shot revision follows",()=>run(f=>{
    const [t]=f.workflow("director",[f.spec("candidate",{role:"director",executor:"director",targetId:scene,expectedParent:f.ref.versionId,inputs:[f.ref],resultKind:"plan-candidate"})]);
    const a=f.start(t),before=f.s.publications(p).length;
    assert.equal(f.publish(a,f.changed()),"recorded");
    assert.deepEqual(f.s.current(p,scene),f.ref);
    assert.equal(f.s.publications(p).length,before);
    assert.throws(()=>f.s.acceptPlanCandidate(fake,a,c,"accept"),/untrusted user/);
    const v=f.s.acceptPlanCandidate(u,a,c,"accept");
    assert.equal(v.changed,true);assert.notEqual(v.versionId,f.ref.versionId);
    assert.notEqual(f.s.shotRef(p,scene,"S02")?.versionId,f.shot.versionId);
    assert.deepEqual(f.s.acceptPlanCandidate(u,a,c,"accept"),v);
    assert.throws(()=>f.s.acceptPlanCandidate(u,a,c,"accept-again"),/stale parent|candidate not applicable/);
}));
test("shot evidence does not rewrite shot; wrong artifact role and raw managed bypass denied",()=>run(f=>{
    const r=f.s.startProcess({projectId:p,canvasId:c,commandId:"wrong",tasks:[f.spec("wrong",{resultKind:"plan-candidate"})]});
    const t=String(r.tasks[0].id),digest=String(f.s.snapshot(p).processes.find(x=>x.id===r.processId)?.digest);
    assert.throws(()=>f.s.approveWorkflow(u,p,c,r.processId,digest,[t],"owner"),/outside trusted role/);
    const [e]=f.workflow("frame",[f.spec("frame",{role:"frame",executor:"frame",targetId:f.shot.objectId,expectedParent:f.shot.versionId,resultKind:"shot-evidence"})]);
    const legacy=new AuthorizedStore(f.root,{user:u,reviewer:rv,resource:res},adapter,{bindings});
    try{assert.throws(()=>legacy.claim(p,e),/revision-aware/);}finally{legacy.close();}
    const a=f.start(e);f.publish(a,Buffer.from("frame fixture"));assert.deepEqual(f.s.current(p,f.shot.objectId),f.shot);
    assert.equal(f.s.artifacts(p)[0].kind,"shot-evidence");
}));
test("formal segment -> simulated take -> explicit selection/rejection; stale input invalidates effective choice",()=>run(f=>{
    const seg=f.segment().ref;f.gate();
    const {a}=f.gen("take1",seg);assert.equal(f.publish(a,Buffer.from("simulated-media-fixture")),"recorded");
    const take=f.s.current(p,"take1")!;assert.ok(take);
    const ar=f.s.artifacts(p).find(x=>x.attempt_id===a.attemptId)!;assert.equal(ar.simulated,1);
    assert.equal(f.s.takeChoice(p,"g"),null);
    assert.throws(()=>f.s.chooseTake(fake,p,c,"select",seg,take,null,"selected","owner"),/untrusted user/);
    const first=f.s.chooseTake(u,p,c,"select",seg,take,null,"selected","owner");
    assert.deepEqual(f.s.chooseTake(u,p,c,"select",seg,take,null,"selected","owner"),first);
    assert.equal(f.s.takeChoice(p,"g")?.applicable,true);
    assert.throws(()=>f.s.chooseTake(u,p,c,"reject",seg,take,null,"rejected","owner"),/stale take choice/);
    f.s.chooseTake(u,p,c,"reject",seg,take,"select","rejected","owner");
    assert.equal(f.s.takeChoice(p,"g")?.applicable,false);
    f.s.chooseTake(u,p,c,"reselect",seg,take,"reject","selected","owner");
    f.s.revisePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"edit",expectedParent:f.ref.versionId,content:f.changed()});
    assert.equal(f.s.takeChoice(p,"g")?.applicable,false);
    assert.equal(f.s.artifacts(p).find(x=>x.attempt_id===a.attemptId)?.applicable,false);
    assert.throws(()=>f.s.chooseTake(u,p,c,"late-select",seg,take,"reselect","selected","owner"),/no longer applicable/);
    assert.equal(f.s.budget(p,"batch-take1").used,1);
}));
test("missing formal artifact bytes block dependent new claim; no silent regeneration",()=>run(f=>{
    const seg=f.segment().ref;
    unlinkSync(join(f.root,"blobs",hash(manifest())));
    assert.throws(()=>f.s.startProcess({projectId:p,canvasId:c,commandId:"missing",tasks:[f.spec("x",{targetId:"take1",expectedParent:null,inputs:[seg],role:"h3",executor:"h3",policy:"gpu",gateSceneId:scene,resultKind:"take"})]}));
    assert.equal(f.s.artifacts(p)[0].applicable,false);
    assert.deepEqual(f.s.current(p,"g"),seg);
}));

test("B2 real process exits after durable blob, before SQLite; committed process exit preserves one publication",()=>run(f=>{
    const [t]=f.workflow("compile",[f.spec("a")]),a=f.start(t),before=f.s.publications(p).length;
    const worker=join(process.cwd(),"src/director-domain/artifact-worker.test.ts"),tsx=join(process.cwd(),"node_modules/.bin/tsx");
    const invoke=(cut:string)=>spawnSync(tsx,[worker,f.root,JSON.stringify(a),JSON.stringify(bindings),JSON.stringify(adapter),cut],{encoding:"utf8"});
    const first=invoke("blob");assert.equal(first.status,91,first.stderr);
    assert.equal(f.s.current(p,"g"),null);assert.equal(f.s.publications(p).length,before);
    assert.deepEqual(readFileSync(join(f.root,"blobs",hash(manifest()))),manifest());
    f.s.recover(p);assert.equal(f.s.beginSend(a),null);
    const second=invoke("commit");assert.equal(second.status,92,second.stderr);
    const v=f.s.current(p,"g");assert.ok(v);assert.equal(f.s.publications(p).length,before+1);
    assert.equal(f.publish(a),"duplicate");assert.deepEqual(f.s.current(p,"g"),v);
}));
test("B2 independent director candidates: stale loser cannot advance formal Plan",()=>run(f=>{
    const spec=f.spec("one",{role:"director",executor:"director",targetId:scene,expectedParent:f.ref.versionId,inputs:[f.ref],resultKind:"plan-candidate"});
    const [t1,t2]=f.workflow("candidates",[spec,{...spec,key:"two"}]);
    const a=f.start(t1);f.publish(a,f.changed());const b=f.start(t2);f.publish(b,f.changed());
    const v=f.s.acceptPlanCandidate(u,a,c,"winner");
    assert.throws(()=>f.s.acceptPlanCandidate(u,b,c,"loser"),/stale parent|candidate not applicable/);
    assert.equal(f.s.current(p,scene)?.versionId,v.versionId);
}));
test("B3 Gateway and Comfy IDs stay distinct; unknown recovery preserves IDs, exact receipt idempotent",()=>run(f=>{
    const seg=f.segment().ref;f.gate();const {a}=f.gen("take1",seg);
    assert.throws(()=>f.s.bindAdapterExternalIds(fake,a,{gatewayTaskId:"same"}),/untrusted resource/);
    assert.equal(f.s.bindAdapterExternalIds(res,a,{gatewayTaskId:"same"}),"bound");
    assert.equal(f.s.bindAdapterExternalIds(res,a,{comfyPromptId:"same"}),"bound");
    f.s.recover(p);assert.equal(f.s.beginSend(a),null);
    assert.deepEqual(f.s.externalIds(p,a.attemptId),{gatewayTaskId:"same",comfyPromptId:"same"});
    const receipt={...f.receipt(a,Buffer.from("take")),externalId:null,externalIds:{gatewayTaskId:"same",comfyPromptId:"same"}};
    assert.equal(f.s.recordAdapterReceipt(res,receipt),"recorded");assert.equal(f.s.recordAdapterReceipt(res,receipt),"duplicate");
    assert.equal(f.s.budget(p,"batch-take1").used,1);
    assert.equal(f.s.bindAdapterExternalIds(res,a,{comfyPromptId:"other"}),"conflict");
    assert.equal(f.s.artifacts(p).find(x=>x.attempt_id===a.attemptId)?.applicable,false);
}));
test("B4 formal segment/take chain revision produces fresh Take identity, no inherited GPU batch",()=>run(f=>{
    const [compile,generate]=f.workflow("chain",[
        f.spec("a-compile"),
        f.spec("b-generate",{role:"h3",executor:"h3",targetId:"take1",expectedParent:null,policy:"gpu",inputs:[],dependencies:["a-compile"],gateSceneId:scene,resultKind:"take"})
    ]);
    const a=f.start(compile);f.publish(a);const oldSeg=f.s.current(p,"g")!;f.gate();
    const sha=f.s.previewManifest(p,generate).manifestSha;
    f.s.approveBatch(u,p,c,generate,"owner",{batchId:"batch-old",manifestSha:sha,maxAttempts:1,retryAllowed:false,releaseNotAccepted:false});
    f.s.grantSimulatedLease(res,p,generate,{id:"lease-old",manifestSha:sha,resource:"gpu:0",owner:"fixture",expiresAt:1100});
    const b=f.start(generate);f.publish(b,Buffer.from("old-media"));
    const oldTake=f.s.current(p,"take1")!;
    f.s.chooseTake(u,p,c,"select-old",oldSeg,oldTake,null,"selected","owner");
    const rev=f.s.revisePlan(u,{projectId:p,canvasId:c,objectId:scene,expectedParent:f.ref.versionId,commandId:"edit",content:f.changed()});
    const rs=f.s.revisionState(p,"edit")!;
    const nc=String(rs.revisions.find(r=>r.old_task_id===compile)?.new_task_id),ng=String(rs.revisions.find(r=>r.old_task_id===generate)?.new_task_id);
    assert.notEqual(nc,"null");assert.notEqual(ng,"null");
    assert.equal(f.s.claim(p,ng),null);
    const ca=f.start(nc);f.publish(ca,manifest("new"));const newSeg=f.s.current(p,"g")!;
    assert.notEqual(newSeg.versionId,oldSeg.versionId);assert.deepEqual(f.s.current(p,"take1"),oldTake);
    assert.equal(f.s.takeChoice(p,"g")?.applicable,false);
    assert.equal(f.s.claim(p,ng),null);
    const req=f.s.previewManifest(p,ng);
    assert.notEqual(req.manifestSha,sha);
    assert.equal(req.manifest.dependencies[0].version?.versionId,newSeg.versionId);
    assert.notEqual(req.manifest.targetId,"take1");
    assert.equal(f.s.budget(p,"batch-old").used,1);
    assert.equal(f.s.snapshot(p).attempts.filter(x=>x.task_id===ng).length,0);
    assert.notEqual(rev.versionId,f.ref.versionId);
    f.gate(rev.versionId);
    assert.equal(f.s.claim(p,ng),null);
    f.s.approveBatch(u,p,c,ng,"owner",{batchId:"batch-new",manifestSha:req.manifestSha,maxAttempts:1,retryAllowed:false,releaseNotAccepted:false});
    f.s.grantSimulatedLease(res,p,ng,{id:"lease-new",manifestSha:req.manifestSha,resource:"gpu:0",owner:"fixture",expiresAt:1100});
    const na=f.start(ng);assert.equal(f.publish(na,Buffer.from("new-media")),"recorded");
    const newTake=f.s.current(p,String(req.manifest.targetId))!;
    assert.ok(newTake);
    f.s.chooseTake(u,p,c,"select-new",newSeg,newTake,"select-old","selected","owner");
    assert.equal(f.s.takeChoice(p,"g")?.applicable,true);
    assert.equal(f.s.budget(p,"batch-new").used,1);
    assert.deepEqual(f.s.current(p,"take1"),oldTake);
}));
test("rejecting a different alternative keeps current selected Take",()=>run(f=>{
    const seg=f.segment().ref;f.gate();
    const a=f.gen("take1",seg);f.publish(a.a,Buffer.from("one"));
    const b=f.gen("take2",seg);f.publish(b.a,Buffer.from("two"));
    const first=f.s.current(p,"take1")!,second=f.s.current(p,"take2")!;
    f.s.chooseTake(u,p,c,"select-one",seg,first,null,"selected","owner");
    f.s.chooseTake(u,p,c,"reject-two",seg,second,"select-one","rejected","owner");
    assert.equal(f.s.takeChoice(p,"g")?.applicable,true);
    assert.equal(f.s.takeChoice(p,"g")?.command_id,"select-one");
}));

test("Gate approval cannot be borrowed from a different scene in the same project",()=>run(f=>{
    f.gate();
    f.s.createObject(p,c,"other-scene","scene");f.s.createObject(p,c,"other-segment","segment","other-scene");
    const pkg=JSON.parse(raw.toString());pkg.plan.sceneId="other-scene";pkg.plan.planId="other-plan";
    f.s.savePlan(u,{projectId:p,canvasId:c,objectId:"other-scene",commandId:"other-plan",expectedParent:null,content:Buffer.from(JSON.stringify(pkg))});
    const other=f.s.shotRef(p,"other-scene","S02")!;
    // Registered local compiler cannot be promoted to gate by a payload; even a trusted gate binding
    // must check the gate scene belongs to its target.
    const extra:RoleBinding={role:"gate-compiler",executor:"gate-compiler",policy:"gate",targetKind:"segment",resultKind:"segment"};
    const s=new RevisionStore(f.root,{user:u,reviewer:rv,resource:res},adapter,{bindings:[...bindings,extra],simulation:true});
    try{
        const cmd=s.startProcess({projectId:p,canvasId:c,commandId:"wrong-scene",tasks:[f.spec("x",{role:extra.role,executor:extra.executor,policy:"gate",targetId:"other-segment",expectedParent:null,inputs:[other,f.ref]})]});
        const t=String(cmd.tasks[0].id),digest=String(s.snapshot(p).processes.find(x=>x.id===cmd.processId)?.digest);
        s.approveWorkflow(u,p,c,cmd.processId,digest,[t],"owner");
        assert.equal(s.claim(p,t),null);
        assert.equal(s.snapshot(p).tasks.find(x=>x.id===t)?.reason,"gate");
    }finally{s.close();}
}));

test("R1 B2: removed Shot has no dispatchable evidence or formal downstream Segment",()=>run(f=>{
    const pkg=JSON.parse(raw.toString());pkg.plan.revisionId="R3";pkg.plan.shots.pop();
    f.s.revisePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"remove",expectedParent:f.ref.versionId,content:Buffer.from(JSON.stringify(pkg))});
    assert.equal(f.s.current(p,f.shot.objectId),null);
    const shot1=f.s.shotRef(p,scene,"S01")!;
    const [frame,compile]=f.workflow("phantom",[
        f.spec("a",{role:"frame",executor:"frame",targetId:f.shot.objectId,expectedParent:null,inputs:[],resultKind:"shot-evidence"}),
        f.spec("b",{inputs:[shot1],dependencies:["a"]})
    ]);
    assert.equal(f.s.claim(p,frame),null);assert.equal(f.s.claim(p,compile),null);
    assert.equal(f.s.current(p,"g"),null);assert.equal(f.s.snapshot(p).attempts.length,0);
}));
test("R1 B2: explicit historical input provenance is checked even when the producer replaced its own parent",()=>run(f=>{
    const first=f.segment();
    const [rewrite]=f.workflow("rewrite",[f.spec("rewrite",{inputs:[first.ref,f.shot]})]);
    const a=f.start(rewrite);f.publish(a,manifest("derived"));
    const next=f.s.current(p,"g")!;
    assert.equal(f.s.artifacts(p).find(x=>x.attempt_id===a.attemptId)?.applicable,true);
    f.s.createObject(p,c,"follow","segment",scene);
    const [t]=f.workflow("follow",[f.spec("follow",{targetId:"follow",executor:"compiler-b",expectedParent:null,inputs:[f.shot,next]})]);
    const pending=f.s.claim(p,t)!;assert.ok(pending);
    assert.equal(f.publish(first.a,manifest("conflicting source")),"conflict");
    assert.equal(f.s.artifacts(p).find(x=>x.attempt_id===a.attemptId)?.applicable,false);
    assert.equal(f.s.beginSend(pending),null);
    assert.equal(f.s.current(p,"follow"),null);
}));
test("R1: accepted director candidate dispute blocks changed Shot lineage after restart; no unrelated Shot invalidation",()=>run(f=>{
    const shot1=f.s.shotRef(p,scene,"S01")!;
    const [t]=f.workflow("director",[f.spec("candidate",{role:"director",executor:"director",targetId:scene,expectedParent:f.ref.versionId,inputs:[f.ref],resultKind:"plan-candidate"})]);
    const a=f.start(t);f.publish(a,f.changed());const accepted=f.s.acceptPlanCandidate(u,a,c,"accept");
    const shot2=f.s.shotRef(p,scene,"S02")!;
    const [x,y]=f.workflow("frames",[
        f.spec("a",{role:"frame",executor:"frame",targetId:shot1.objectId,expectedParent:shot1.versionId,inputs:[shot1],resultKind:"shot-evidence"}),
        f.spec("b",{role:"frame",executor:"frame-b",targetId:shot2.objectId,expectedParent:shot2.versionId,inputs:[shot2],resultKind:"shot-evidence"})
    ]);
    assert.equal(f.publish(a,raw),"conflict");
    const s=f.open();try{
        s.recover(p);assert.equal(s.gate({projectId:p,objectId:scene,versionId:accepted.versionId}).wholePlan,false);
        assert.equal(s.claim(p,y),null);assert.ok(s.claim(p,x));
        assert.deepEqual(s.shotRef(p,scene,"S01"),shot1);
    }finally{s.close();}
}));
test("R1 B2: unchanged historical media remains usable but not selectable until new Gate; choice history reads all decisions",()=>run(f=>{
    const shot1=f.s.shotRef(p,scene,"S01")!;
    const [t]=f.workflow("s1",[f.spec("s1",{inputs:[shot1]})]);f.publish(f.start(t));
    const seg=f.s.current(p,"g")!;f.gate();const a=f.gen("take1",seg);f.publish(a.a,Buffer.from("media1"));
    const b=f.gen("take2",seg);f.publish(b.a,Buffer.from("media2"));
    const one=f.s.current(p,"take1")!,two=f.s.current(p,"take2")!;
    f.s.chooseTake(u,p,c,"select1",seg,one,null,"selected","owner");f.s.chooseTake(u,p,c,"reject2",seg,two,"select1","rejected","owner");
    const edit=f.s.revisePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"edit",expectedParent:f.ref.versionId,content:f.changed()});
    const ar=()=>f.s.artifacts(p).find(x=>x.attempt_id===a.a.attemptId)!;
    assert.equal(ar().applicable,true);assert.equal(ar().selectable,false);assert.equal(f.s.takeChoice(p,"g")?.applicable,false);
    assert.equal(f.s.takeChoiceHistory(p,"g").length,2);
    f.gate(edit.versionId);
    assert.equal(ar().applicable,true);assert.equal(ar().selectable,true);assert.equal(f.s.takeChoice(p,"g")?.applicable,true);
}));
test("R1 B3: recover retires never-sent claim when only Gate version changes; fresh approval not treated as retry",()=>run(f=>{
    const shot1=f.s.shotRef(p,scene,"S01")!;
    const [compiler]=f.workflow("s1",[f.spec("s1",{inputs:[shot1]})]);f.publish(f.start(compiler));
    const seg=f.s.current(p,"g")!;f.gate();
    const [t]=f.workflow("gen",[f.spec("gen",{role:"h3",executor:"h3",targetId:"take1",expectedParent:null,policy:"gpu",inputs:[seg],gateSceneId:scene,resultKind:"take"})]);
    const old=f.s.previewManifest(p,t).manifestSha;
    f.s.approveBatch(u,p,c,t,"owner",{batchId:"old",manifestSha:old,maxAttempts:1,retryAllowed:false,releaseNotAccepted:true});
    f.s.grantSimulatedLease(res,p,t,{id:"old-lease",manifestSha:old,resource:"gpu:0",owner:"fixture",expiresAt:1100});
    const a=f.s.claim(p,t)!;assert.ok(a);
    const edit=f.s.revisePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"edit",expectedParent:f.ref.versionId,content:f.changed()});
    const s=f.open();try{s.recover(p);assert.equal(s.snapshot(p).attempts.find(x=>x.id===a.attemptId)?.state,"cancelled");assert.equal(s.budget(p,"old").used,0);assert.equal(s.beginSend(a),null);}finally{s.close();}
    f.gate(edit.versionId);const sha=f.s.previewManifest(p,t).manifestSha;assert.notEqual(sha,old);
    f.s.approveBatch(u,p,c,t,"owner",{batchId:"fresh",manifestSha:sha,maxAttempts:1,retryAllowed:false,releaseNotAccepted:false});
    f.s.grantSimulatedLease(res,p,t,{id:"fresh-lease",manifestSha:sha,resource:"gpu:0",owner:"fixture",expiresAt:1100});
    const b=f.start(t);assert.notEqual(a.attemptId,b.attemptId);assert.equal(f.s.budget(p,"fresh").used,1);
}));
test("R1 B3: terminal supplementary external ID idempotent; cross-attempt namespace collision freezes both participants",()=>run(f=>{
    const seg=f.segment().ref;f.gate();
    const a=f.gen("take1",seg),r={...f.receipt(a.a,Buffer.from("first")),externalIds:{gatewayTaskId:"gw-a"}};
    assert.equal(f.s.recordAdapterReceipt(res,r),"recorded");
    assert.equal(f.s.bindAdapterExternalIds(res,a.a,{comfyPromptId:"prompt-a"}),"bound");
    assert.equal(f.s.recordAdapterReceipt(res,r),"duplicate");
    assert.equal(f.s.recordAdapterReceipt(res,{...r,externalIds:{gatewayTaskId:"gw-a",comfyPromptId:"prompt-a"}}),"duplicate");
    const b=f.gen("take2",seg),r2={...f.receipt(b.a,Buffer.from("second")),externalIds:{comfyPromptId:"prompt-b"}};
    assert.equal(f.s.recordAdapterReceipt(res,r2),"recorded");
    assert.equal(f.s.recordAdapterReceipt(res,{...r,externalIds:{gatewayTaskId:"gw-a",comfyPromptId:"prompt-b"}}),"conflict");
    for(const x of [a.a,b.a]){
        const row=f.s.snapshot(p).attempts.find(y=>y.id===x.attemptId)!;assert.equal(row.disputed,1);
        assert.throws(()=>f.s.confirmRecordedReceipt(u,res,x,hash(String(row.receipt_json)),"owner","operator evidence"),/external identity dispute/);
    }
    assert.throws(()=>f.s.chooseTake(u,p,c,"select",seg,f.s.current(p,"take1")!,null,"selected","owner"),/no longer applicable/);
}));
test("R1 B3: late dispute of a released reservation blocks the successful retry Take and its fixed consumer",()=>run(f=>{
    const seg=f.segment().ref;f.gate();
    const [t]=f.workflow("gen",[f.spec("gen",{role:"h3",executor:"h3",targetId:"take1",expectedParent:null,policy:"gpu",inputs:[seg],gateSceneId:scene,resultKind:"take"})]);
    const sha=f.s.previewManifest(p,t).manifestSha;
    f.s.approveBatch(u,p,c,t,"owner",{batchId:"one",manifestSha:sha,maxAttempts:1,retryAllowed:true,releaseNotAccepted:true});
    f.s.grantSimulatedLease(res,p,t,{id:"l1",manifestSha:sha,resource:"gpu:0",owner:"fixture",expiresAt:1100});
    const a=f.start(t);const rejection:Receipt={...a,outcome:"notAccepted",externalId:null,evidence:"verified rejection"};
    assert.equal(f.s.recordAdapterReceipt(res,rejection),"recorded");f.s.retryByUser(u,p,c,t,a.attemptId);
    f.s.grantSimulatedLease(res,p,t,{id:"l2",manifestSha:sha,resource:"gpu:0",owner:"fixture",expiresAt:1100});
    const b=f.start(t);f.publish(b,Buffer.from("take"));const take=f.s.current(p,"take1")!;
    f.s.createObject(p,c,"follow","segment",scene);
    const [next]=f.workflow("next",[f.spec("next",{targetId:"follow",expectedParent:null,inputs:[f.shot,take]})]);
    assert.equal(f.s.recordAdapterReceipt(res,f.receipt(a,Buffer.from("contradiction"))),"conflict");
    assert.equal(f.s.budget(p,"one").used,2);assert.equal(f.s.claim(p,next),null);
    assert.throws(()=>f.s.chooseTake(u,p,c,"select",seg,take,null,"selected","owner"),/no longer applicable/);
}));
test("R1 B4: successive disjoint edits retain scoped blockers, not an edit-wide barrier",()=>run(f=>{
    const shot1=f.s.shotRef(p,scene,"S01")!;
    const [k1,k2]=f.workflow("frames",[
        f.spec("a",{role:"frame",executor:"frame-b",targetId:shot1.objectId,expectedParent:shot1.versionId,inputs:[shot1],resultKind:"shot-evidence"}),
        f.spec("b",{role:"frame",executor:"frame",targetId:f.shot.objectId,expectedParent:f.shot.versionId,inputs:[f.shot],resultKind:"shot-evidence"})
    ]);
    const a=f.start(k2);
    const e1=f.s.revisePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"e1",expectedParent:f.ref.versionId,content:f.changed()},"queue");
    const pkg=JSON.parse(f.changed().toString());pkg.plan.revisionId="R4";pkg.plan.shots[0].visualDesign.description="change first";
    f.s.revisePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"e2",expectedParent:e1.versionId,content:Buffer.from(JSON.stringify(pkg))});
    const n1=String(f.s.revisionState(p,"e2")!.revisions.find(x=>x.old_task_id===k1)?.new_task_id);
    const n2=String(f.s.revisionState(p,"e1")!.revisions.find(x=>x.old_task_id===k2)?.new_task_id);
    const s=f.open();try{
        s.recover(p);const na=s.claim(p,n1)!;assert.ok(na);assert.ok(s.beginSend(na));
        assert.equal(s.claim(p,n2),null);s.recordAdapterReceipt(res,f.receipt(a,Buffer.from("late")));
        assert.ok(s.claim(p,n2));
    }finally{s.close();}
}));
test("R1 B4: superseded competing output still blocks revised writer until proven terminal",()=>run(f=>{
    const [x,y]=f.workflow("race",[f.spec("a"),f.spec("b",{executor:"compiler-b"})]);
    const a=f.start(x),b=f.start(y);f.publish(a);f.s.recover(p);
    f.s.revisePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"edit",expectedParent:f.ref.versionId,content:f.changed()},"cancel");
    const rev=f.s.revisionState(p,"edit")!,next=String(rev.revisions.find(r=>r.old_task_id===x)?.new_task_id);
    assert.ok(rev.blockers.some(z=>z.task_id===y));assert.equal(f.s.snapshot(p).attempts.find(z=>z.id===b.attemptId)?.cancel_requested,1);
    assert.equal(f.s.claim(p,next),null);f.publish(b,manifest("late"));
    const na=f.s.claim(p,next)!;assert.ok(na);assert.ok(f.s.beginSend(na));
}));

for(const timing of ["before-claim","after-claim","second-edit"] as const){
    test("R3 B4: late terminal competitor dispute "+timing+"; independent branch and confirmed recovery",()=>run(f=>{
        const [x,y]=f.workflow("race",[f.spec("a"),f.spec("b",{executor:"compiler-b"})]);
        const a=f.start(x),b=f.start(y);f.publish(a);
        assert.equal(f.s.recordAdapterReceipt(res,{...b,outcome:"notAccepted",externalId:null,evidence:"verified rejection"}),"recorded");
        const e=f.s.revisePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"edit",expectedParent:f.ref.versionId,content:f.changed()},"cancel");
        let rev=f.s.revisionState(p,"edit")!,next=String(rev.revisions.find(r=>r.old_task_id===x)?.new_task_id);
        assert.equal(rev.edit.choice,"auto");assert.equal(rev.blockers.length,0);
        assert.ok(rev.scopes.find(z=>z.task_id===next)?.tracked.some(z=>z.blocker_id===y));
        if(timing==="second-edit"){
            const pkg=JSON.parse(f.changed().toString());pkg.plan.revisionId="R4";pkg.plan.shots[1].visualDesign.description="再换机位";
            f.s.revisePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"edit2",expectedParent:e.versionId,content:Buffer.from(JSON.stringify(pkg))});
            rev=f.s.revisionState(p,"edit2")!;next=String(rev.revisions.find(r=>r.old_task_id===next)?.new_task_id);
            assert.equal(rev.edit.choice,"auto");
            assert.ok(rev.scopes.find(z=>z.task_id===next)?.tracked.some(z=>z.blocker_id===y));
        }
        const claim=timing==="after-claim"?f.s.claim(p,next):null;
        if(timing==="after-claim") assert.ok(claim);
        assert.equal(f.publish(b,manifest("contradiction")),"conflict");
        const s=f.open();try{
            if(claim){assert.equal(s.beginSend(claim),null);assert.equal(s.snapshot(p).attempts.find(z=>z.id===claim.attemptId)?.state,"cancelled");}
            assert.equal(s.claim(p,next),null);
            const scope=s.revisionState(p,timing==="second-edit"?"edit2":"edit")!.scopes.find(z=>z.task_id===next)!;
            assert.ok(scope.blockers.some(z=>z.blocker_id===y));
            const shot1=s.shotRef(p,scene,"S01")!;
            const [other]=f.workflow("independent",[f.spec("frame",{role:"frame",executor:"frame",targetId:shot1.objectId,expectedParent:shot1.versionId,inputs:[shot1],resultKind:"shot-evidence"})]);
            const independent=s.claim(p,other)!;assert.ok(independent);assert.ok(s.beginSend(independent));
            const original=s.snapshot(p).attempts.find(z=>z.id===b.attemptId)!;
            s.confirmRecordedReceipt(u,res,b,hash(String(original.receipt_json)),"owner","verified original rejection");
            const fresh=s.claim(p,next)!;assert.ok(fresh);assert.ok(s.beginSend(fresh));
            if(claim) assert.notEqual(fresh.attemptId,claim.attemptId);
        }finally{s.close();}
    }));
}

for(const mode of ["recover-release","send-no-release","unknown"] as const){
    test("R3 B3: source dispute "+mode+"; reservation policy and unrelated generation",()=>run(f=>{
        const first=f.segment();f.gate();
        const [t]=f.workflow("gen",[f.spec("gen",{role:"h3",executor:"h3",targetId:"take1",expectedParent:null,policy:"gpu",inputs:[first.ref],gateSceneId:scene,resultKind:"take"})]);
        const sha=f.s.previewManifest(p,t).manifestSha;
        f.s.approveBatch(u,p,c,t,"owner",{batchId:"old",manifestSha:sha,maxAttempts:1,retryAllowed:false,releaseNotAccepted:mode!=="send-no-release"});
        f.s.grantSimulatedLease(res,p,t,{id:"old-lease",manifestSha:sha,resource:"gpu:0",owner:"fixture",expiresAt:1100});
        const a=f.s.claim(p,t)!;assert.ok(a);
        if(mode==="unknown") assert.ok(f.s.beginSend(a));
        f.s.createObject(p,c,"other","segment",scene);f.s.createObject(p,c,"other-take","take","other");
        const [compile]=f.workflow("other-compile",[f.spec("compile",{targetId:"other",executor:"compiler-b",expectedParent:null,inputs:[f.s.shotRef(p,scene,"S01")!]})]);
        f.publish(f.start(compile));const seg=f.s.current(p,"other")!;
        const [b]=f.workflow("other-gen",[f.spec("gen",{role:"h3",executor:"h3",targetId:"other-take",expectedParent:null,policy:"gpu",inputs:[seg],gateSceneId:scene,resultKind:"take"})]);
        const bs=f.s.previewManifest(p,b).manifestSha;
        f.s.approveBatch(u,p,c,b,"owner",{batchId:"new",manifestSha:bs,maxAttempts:1,retryAllowed:false,releaseNotAccepted:true});
        f.s.grantSimulatedLease(res,p,b,{id:"new-lease",manifestSha:bs,resource:"gpu:0",owner:"fixture",expiresAt:1100});
        assert.equal(f.publish(first.a,manifest("conflict")),"conflict");
        const s=f.open();try{
            if(mode!=="send-no-release") s.recover(p);
            assert.equal(s.beginSend(a),null);
            const old=s.snapshot(p).attempts.find(z=>z.id===a.attemptId)!;
            assert.equal(old.state,mode==="unknown"?"unknown":"cancelled");
            assert.equal(s.budget(p,"old").used,mode==="recover-release"?0:1);
            if(mode==="unknown"){
                assert.equal(s.claim(p,b),null);
                s.reconcileUnknown(res,{...a,outcome:"notAccepted",externalId:null,evidence:"confirmed never accepted"},"operator","verified adapter");
                assert.equal(s.budget(p,"old").used,0);
            }else{
                assert.equal(s.snapshot(p).tasks.find(z=>z.id===t)?.status,"waiting");
                assert.equal(s.claim(p,t),null);
            }
            const other=s.claim(p,b)!;assert.ok(other);assert.ok(s.beginSend(other));
            s.recordAdapterReceipt(res,f.receipt(other,Buffer.from("independent media")));
            if(mode!=="unknown"){
                const original=s.snapshot(p).attempts.find(z=>z.id===first.a.attemptId)!;
                s.confirmRecordedReceipt(u,res,first.a,hash(String(original.receipt_json)),"owner","verified original source");
                // Consumed lease is never silently reused, even when budget was released.
                assert.equal(s.claim(p,t),null);
                if(mode==="send-no-release"){
                    s.grantSimulatedLease(res,p,t,{id:"fresh-lease",manifestSha:sha,resource:"gpu:0",owner:"fixture",expiresAt:1100});
                    assert.equal(s.claim(p,t),null);assert.equal(s.budget(p,"old").used,1);
                    s.approveBatch(u,p,c,t,"owner",{batchId:"fresh",manifestSha:sha,maxAttempts:1,retryAllowed:false,releaseNotAccepted:false});
                }else s.grantSimulatedLease(res,p,t,{id:"fresh-lease",manifestSha:sha,resource:"gpu:0",owner:"fixture",expiresAt:1100});
                const fresh=s.claim(p,t)!;assert.ok(fresh);assert.notEqual(fresh.attemptId,a.attemptId);assert.ok(s.beginSend(fresh));
            }
        }finally{s.close();}
    }));
}

test("R3 B2: CAS-only parent is not implicit content provenance",()=>run(f=>{
    const first=f.segment();
    const [rewrite]=f.workflow("rewrite",[f.spec("rewrite",{inputs:[f.shot]})]);
    const a=f.start(rewrite);f.publish(a,manifest("independent replacement"));
    const request=JSON.parse(String(f.s.snapshot(p).attempts.find(x=>x.id===a.attemptId)!.request_json));
    assert.equal(request.expectedParent,first.ref.versionId);assert.ok(request.parentBlob.sha256);
    assert.ok(!request.inputs.some((x:{versionId:string})=>x.versionId===first.ref.versionId));
    const next=f.s.current(p,"g")!;f.s.createObject(p,c,"follow","segment",scene);
    const [t]=f.workflow("follow",[f.spec("follow",{targetId:"follow",executor:"compiler-b",expectedParent:null,inputs:[f.shot,next]})]);
    const pending=f.s.claim(p,t)!;assert.ok(pending);
    assert.equal(f.publish(first.a,manifest("conflict")),"conflict");
    assert.equal(f.s.artifacts(p).find(x=>x.attempt_id===a.attemptId)?.applicable,true);assert.ok(f.s.beginSend(pending));
}));
