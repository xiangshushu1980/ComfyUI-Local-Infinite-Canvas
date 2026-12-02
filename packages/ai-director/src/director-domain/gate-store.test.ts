import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GateStore } from "./gate-store.js";
import type { VersionRef } from "./store.js";
const user={},reviewer={},foreign={};
const p="story",c="canvas",o="SC-RIVER";
const config={python:process.env.WAR35_PYTHON||"python3",script:join(process.cwd(),"director-contract/gate_adapter.py")};
const source=()=>JSON.parse(readFileSync("director-contract/war35/cross-shot-once.example.v0.1.0.json","utf8"));
const assessments=[
    {id:"C-A",gate:"intentA" as const,member:"intent:I-CROSS",result:"pass"},
    {id:"C-B1",gate:"shotB" as const,member:"shot:S01",result:"pass"},
    {id:"C-B2",gate:"shotB" as const,member:"shot:S02",result:"pass"}
];
const a={id:"D-A",gate:"intentA" as const,verdict:"approved",checkIds:["C-A"]};
const b={id:"D-B",gate:"shotB" as const,verdict:"approved",checkIds:["C-B1","C-B2"]};
function fixture(){
    const root=mkdtempSync(join(tmpdir(),"war158-i1c-")),s=new GateStore(root,{user,reviewer},config);
    s.createProject(p,c);s.createObject(p,c,o,"scene");
    const save=(pkg=source(),parent:string|null=null,commandId="plan1",cap=user)=>s.savePlan(cap,{projectId:p,canvasId:c,objectId:o,commandId,expectedParent:parent,content:Buffer.from(JSON.stringify(pkg))});
    const v=save(),ref={projectId:p,objectId:o,versionId:v.versionId};
    const review=(checks=assessments,risks:unknown[]=[])=>s.recordReview(reviewer,ref,"director-review",checks,risks);
    const approve=(decision:Parameters<GateStore["recordDecision"]>[3]=a)=>s.recordDecision(user,ref,"owner",decision);
    return {root,s,ref,save,review,approve,clean:()=>{s.close();rmSync(root,{recursive:true,force:true});}};
}
function withFixture(fn:(f:ReturnType<typeof fixture>)=>void){const f=fixture();try{fn(f);}finally{f.clean();}}
test("frozen schema and raw parser reject malformed or embedded approval, wrong identity, stale parent",()=>withFixture(f=>{
    const invalid=source();invalid.contractVersion="old";assert.throws(()=>f.save(invalid,f.ref.versionId,"bad"),/WAR-35/);
    const fake=source();fake.reviewLedger={checks:[],decisions:[]};assert.throws(()=>f.save(fake,f.ref.versionId,"fake"),/embedded review/);
    const wrong=source();wrong.plan.sceneId="wrong";assert.throws(()=>f.save(wrong,f.ref.versionId,"wrong"),/scene mismatch/);
    assert.throws(()=>f.s.savePlan(user,{projectId:p,canvasId:c,objectId:o,commandId:"raw",expectedParent:f.ref.versionId,content:Buffer.from('{"contractVersion":"a","contractVersion":"b"}')}),/WAR-35/);
    assert.throws(()=>f.s.saveEntity({projectId:p,canvasId:c,objectId:o,commandId:"bypass",expectedParent:f.ref.versionId,content:Buffer.from("x")}),/domain-specific/);
    const duplicate=source();duplicate.plan.revisionId="R3";
    assert.throws(()=>f.save(duplicate,null,"stale"),/stale parent/);
    assert.equal(f.s.publications(p).length,1);
}));
test("no approval by metadata or untrusted authority; actual frozen Gate passes only independent review + user decisions",()=>withFixture(f=>{
    assert.equal(f.s.gate(f.ref).wholePlan,false);
    assert.throws(()=>f.s.recordReview(user,f.ref,"owner",assessments,[]),/untrusted reviewer/);
    assert.throws(()=>f.s.recordDecision(reviewer,f.ref,"director",a),/untrusted user/);
    assert.throws(()=>f.s.recordDecision(foreign,f.ref,"fake",a),/untrusted user/);
    assert.throws(()=>f.approve(),/review missing/);
    const r=f.review();assert.equal(r.target.planContentSha256,"8b163c5db47ef392da2181b3801fef051eb63a0012f773021d434c036df261ac");
    assert.equal(f.s.gate(f.ref).wholePlan,false);
    f.approve();assert.equal(f.s.gate(f.ref).wholePlan,false);
    f.approve(b);assert.deepEqual(f.s.gate(f.ref),{intentA:true,shotB:true,wholePlan:true});
    const s=new GateStore(f.root,{user,reviewer},config);
    try{assert.equal(s.gate(f.ref).wholePlan,true);}finally{s.close();}
}));
test("missing member, failed review, duplicate member and invented check cannot approve",()=>withFixture(f=>{
    assert.throws(()=>f.review([...assessments,{...assessments[0],id:"C-duplicate"}]),/duplicate member/);
    f.review([assessments[0],{...assessments[1],result:"fail"}]);
    f.approve();f.approve(b);
    const gate=f.s.gate(f.ref);assert.equal(gate.wholePlan,false);
}));
test("conflicting decisions persist; caller seals, carry-forward and execution-scope spoof rejected",()=>withFixture(f=>{
    f.review();
    assert.throws(()=>f.s.recordDecision(user,f.ref,"owner",{...a,decisionBasis:"verified_carry_forward"} as typeof a),/untrusted decision fields/);
    assert.throws(()=>f.s.recordDecision(user,f.ref,"owner",{...a,sealedDecisions:{}} as typeof a),/untrusted decision fields/);
    f.approve();f.approve(b);assert.equal(f.s.gate(f.ref).wholePlan,true);
    f.s.recordDecision(user,f.ref,"owner",{...a,id:"D-reject",verdict:"rejected"});
    assert.equal(f.s.gate(f.ref).wholePlan,false);
}));
test("open hard conflict cannot be accepted, even with conditional user approval",()=>withFixture(f=>{
    const target={planId:"P-FOX",revisionId:"R2",planContentSha256:"8b163c5db47ef392da2181b3801fef051eb63a0012f773021d434c036df261ac",hashRule:"war35-plan-jcs8785-sha256/1"};
    f.review(assessments,[{id:"R1",riskVersionId:"V1",target,targetRefs:["intent:I-CROSS"],kind:"hard_conflict",description:"conflict",status:"open"}]);
    f.s.recordDecision(user,f.ref,"owner",{...a,verdict:"conditionally_approved",acceptedRisks:[{riskId:"R1",riskVersionId:"V1"}],rationale:"accept"});
    f.approve(b);assert.equal(f.s.gate(f.ref).wholePlan,false);
}));
test("new version has no inherited approval; old version and cross-project refs fail closed",()=>withFixture(f=>{
    f.review();f.approve();f.approve(b);assert.equal(f.s.gate(f.ref).wholePlan,true);
    const pkg=source();pkg.plan.revisionId="R3";const v=f.save(pkg,f.ref.versionId,"plan2");
    const ref:VersionRef={...f.ref,versionId:v.versionId};
    assert.equal(f.s.gate(ref).wholePlan,false);assert.equal(f.s.gate(f.ref).wholePlan,false);
    assert.throws(()=>f.s.recordDecision(user,f.ref,"owner",a),/stale plan/);
    assert.equal(f.s.gate({...ref,projectId:"other"}).wholePlan,false);
    assert.equal(f.s.publications(p).length,2);
}));
test("unavailable validator fails closed, not cached pass",()=>withFixture(f=>{
    f.review();f.approve();f.approve(b);assert.equal(f.s.gate(f.ref).wholePlan,true);
    const s=new GateStore(f.root,{user,reviewer},{...config,python:"/nonexistent/war35-python"});
    try{assert.equal(s.gate(f.ref).wholePlan,false);}finally{s.close();}
}));

// I3d-1a: real story first saved Intent A before Shot B was reviewed.
const openRisk=(target:ReturnType<GateStore["recordReview"]>["target"],id="R-B",targetRefs=["shot:S01"],kind="media_failure")=>({id,riskVersionId:"V1",target,targetRefs,kind,description:"unresolved visibility",status:"open"});
test("cumulative review preserves prior records, rejects omissions and conflicting IDs; restart and replay",()=>withFixture(f=>{
    const first=f.review(assessments.slice(0,1));
    const risk=openRisk(first.target);
    assert.throws(()=>f.review(assessments.slice(1),[risk]),/history missing or changed/);
    assert.throws(()=>f.review([{...assessments[0],result:"fail"},...assessments.slice(1)]),/history missing or changed/);
    assert.throws(()=>f.review([{...assessments[0],id:"different"},...assessments.slice(1)]),/history missing or changed/);
    assert.throws(()=>f.s.recordReview(reviewer,f.ref,"other-reviewer",assessments,[risk]),/reviewer identity conflict/);
    const full=f.review(assessments,[risk]);
    assert.deepEqual(full.checks[0],first.checks[0]);
    assert.equal(full.checks.length,3);assert.deepEqual(full.risks,[risk]);
    assert.deepEqual(f.review([...assessments].reverse(),[risk]),full);
    assert.throws(()=>f.review(assessments,[]),/history missing or changed/);
    assert.throws(()=>f.review(assessments,[{...risk,status:"closed"}]),/history missing or changed/);
    const reopened=new GateStore(f.root,{user,reviewer},config);
    try{assert.deepEqual(reopened.recordReview(reviewer,f.ref,"director-review",assessments,[risk]),full);
        assert.equal(reopened.gate(f.ref).wholePlan,false);}finally{reopened.close();}
}));
test("approved Intent A may be followed by Shot B review, but decided scope and unknown scope are locked",()=>withFixture(f=>{
    const first=f.review(assessments.slice(0,1));f.approve();
    const risk=openRisk(first.target);
    for(const refs of [["intent:I-CROSS"],["intent:I-CROSS","shot:S01"],["shot:unknown"]]){
        assert.throws(()=>f.review(assessments,[openRisk(first.target,"R-X",refs)]),/scope already decided/);
    }
    const full=f.review(assessments,[risk]);assert.deepEqual(full.checks[0],first.checks[0]);
    assert.equal(f.s.gate(f.ref).wholePlan,false);
    f.approve({...b,verdict:"conditionally_approved",acceptedRisks:[{riskId:"R-B",riskVersionId:"V1"}],rationale:"known risk accepted"});
    assert.deepEqual(f.s.gate(f.ref),{intentA:true,shotB:true,wholePlan:true});
    assert.deepEqual(f.review(assessments,[risk]),full);
    assert.throws(()=>f.review(assessments,[risk,openRisk(first.target,"R-LATE",["shot:S02"])]),/scope already decided/);
    assert.equal(f.s.gate(f.ref).wholePlan,true);
}));
test("missing checks cannot be backfilled after a decision; a decision cannot activate via a future check ID",()=>withFixture(f=>{
    f.review(assessments.slice(0,1));
    f.approve(b);
    assert.equal(f.s.gate(f.ref).wholePlan,false);
    assert.throws(()=>f.review(assessments),/scope already decided/);
}));
test("cross-gate future check ID cannot be backfilled after decision",()=>withFixture(f=>{
    f.review(assessments.slice(0,1));
    f.approve({...a,checkIds:["C-A","C-B1"]});
    assert.throws(()=>f.review(assessments),/scope already decided/);
}));
test("unaccepted added risk blocks unconditional approval; partial inventory is not a complete Gate",()=>withFixture(f=>{
    const first=f.review(assessments.slice(0,1));
    f.review(assessments,[openRisk(first.target)]);
    f.approve();f.approve(b);
    assert.equal(f.s.gate(f.ref).wholePlan,false);
    assert.match(f.s.gate(f.ref).reason??"",/unaccepted applicable risk/);
}));
test("added hard conflict remains blocking even with exact risk acceptance",()=>withFixture(f=>{
    const first=f.review(assessments.slice(0,1));
    f.review(assessments,[openRisk(first.target,"R-B",["shot:S01"],"hard_conflict")]);
    f.approve();f.approve({...b,verdict:"conditionally_approved",acceptedRisks:[{riskId:"R-B",riskVersionId:"V1"}],rationale:"attempted"});
    assert.equal(f.s.gate(f.ref).wholePlan,false);
    assert.match(f.s.gate(f.ref).reason??"",/open hard conflict/);
}));
