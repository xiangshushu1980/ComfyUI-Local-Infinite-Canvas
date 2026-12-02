import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from "node:fs";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {hash} from "../director-domain/store.js";
import {TakeManagerStore} from "../director-domain/take-manager.js";
import {compileProfessional} from "./professional-compiler.js";
import {expectedOwner,terminalReceipt} from "./native-h3.js";
import {preflightDirector} from "./runtime.js";
import type {TaskSpec} from "../director-domain/task-store.js";
import type {RoleBinding} from "../director-domain/authorized-store.js";

const python=process.env.WAR35_PYTHON||"python3";
const p="controlled-story",c="controlled-canvas",scene="SC-RIVER",u={},rv={},res={};
const bindings:RoleBinding[]=[
    {role:"compiler",executor:"h3-compiler-offline",policy:"local",targetKind:"segment",resultKind:"segment"},
    {role:"h3",executor:"h3-native",policy:"gpu",targetKind:"take",resultKind:"take",resource:"gpu:0"}
];
const raw=readFileSync("director-contract/war35/cross-shot-once.example.v0.1.0.json");
const fixtures=process.env.DIRECTOR_TEST_FIXTURES!;
const evidence=join(fixtures,"docs/validation/WAR-44/I3b3a-evidence");
const runner=process.env.DIRECTOR_TEST_RUNNER!;
test("controlled end-to-end native permit, real compiler, lost ACK via loopback HTTP, verified historical bytes and Take publication",()=>{
    const root=mkdtempSync("/tmp/war44-native-integration-"),leaseId="12345678-1234-4123-8123-123456789abc";
    let expected="",live=true;
    const store=new TakeManagerStore(root,{user:u,reviewer:rv,resource:res},preflightDirector(python),{bindings,realResource:{verify:l=>live&&l.id===leaseId&&l.owner===expected&&l.resource==="gpu:0"}});
    try{
        store.createProject(p,c);store.createObject(p,c,scene,"scene");store.createObject(p,c,"segment-main","segment",scene);store.createObject(p,c,"take-controlled","take","segment-main");
        const plan=store.savePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"controlled-plan",expectedParent:null,content:raw});
        const pr={projectId:p,objectId:scene,versionId:plan.versionId};
        const shots=["S01","S02"].map(s=>store.shotRef(p,scene,s)!);
        store.recordReview(rv,pr,"controlled-review",[{id:"C-A",gate:"intentA",member:"intent:I-CROSS",result:"pass"},{id:"C-B1",gate:"shotB",member:"shot:S01",result:"pass"},{id:"C-B2",gate:"shotB",member:"shot:S02",result:"pass"}],[]);
        store.recordDecision(u,pr,"controlled-owner",{id:"D-A",gate:"intentA",verdict:"approved",checkIds:["C-A"]});
        store.recordDecision(u,pr,"controlled-owner",{id:"D-B",gate:"shotB",verdict:"approved",checkIds:["C-B1","C-B2"]});
        const handoff=readFileSync(join(evidence,"historical-handoff.json")),handoffSha=hash(handoff),dir=join(root,"handoffs",handoffSha);
        mkdirSync(dir,{recursive:true});writeFileSync(join(dir,"handoff.json"),handoff);writeFileSync(join(dir,"package.json"),raw);
        writeFileSync(join(dir,"prompt.txt"),readFileSync(join(evidence,"historical-prompt.txt")));
        writeFileSync(join(dir,"reference.png"),readFileSync(join(fixtures,"docs/validation/WAR-122/cases/creek-reference.png")));
        const task=(commandId:string,spec:TaskSpec)=>{
            const r=store.startProcess({projectId:p,canvasId:c,commandId,tasks:[spec]});
            const id=String(r.tasks[0].id),digest=String(store.snapshot(p).processes.find(v=>v.id===r.processId)!.digest);
            store.approveWorkflow(u,p,c,r.processId,digest,[id],"controlled-owner");return id;
        };
        const ct=task("compile",{key:"Compile",role:"compiler",executor:"h3-compiler-offline",targetId:"segment-main",expectedParent:null,policy:"local",parameters:JSON.stringify({handoffSha256:handoffSha}),inputs:[pr,...shots],dependencies:[],dependencyMode:"exact",resultKind:"segment"});
        const ca=store.claim(p,ct)!;assert.ok(ca);assert.ok(store.beginSend(ca));
        const bytes=compileProfessional(root,python,{script:runner,sha256:hash(readFileSync(runner))},handoffSha,raw,ca.requestSha);
        assert.equal(store.recordAdapterReceipt(res,{...ca,outcome:"success",externalId:"controlled-compile",evidence:"actual offline compiler, controlled test",content:bytes}),"recorded");
        const segment=store.current(p,"segment-main")!,sha=hash(bytes);
        const taskId=task("generate",{key:"Generate",role:"h3",executor:"h3-native",targetId:"take-controlled",expectedParent:null,policy:"gpu",parameters:JSON.stringify({kind:"native-h3/1",segmentSha256:sha}),inputs:[pr,segment],dependencies:[],dependencyMode:"exact",gateSceneId:scene,resultKind:"take"});
        expected=expectedOwner(taskId);
        const manifestSha=store.previewManifest(p,taskId).manifestSha;
        store.approveBatch(u,p,c,taskId,"controlled-owner",{batchId:"controlled-batch",manifestSha,maxAttempts:1,retryAllowed:false,releaseNotAccepted:false});
        store.grantRealLease(res,p,taskId,{id:leaseId,owner:expected,resource:"gpu:0",expiresAt:Date.now()+600000,manifestSha});
        const a=store.claim(p,taskId)!;assert.ok(a);const request=store.beginSend(a)!;assert.ok(request);
        const run=join(root,"run");mkdirSync(run);
        writeFileSync(join(run,"context.json"),JSON.stringify({attemptId:a.attemptId,requestSha:a.requestSha,request,segmentSha:sha,segment:bytes.toString(),leaseId,owner:expected}));
        const py=spawnSync(python,["-B","director-contract/test_native_h3.py","--controlled-integration",run],{encoding:"utf8",timeout:30000});
        assert.equal(py.status,0,py.stderr);const proof=JSON.parse(py.stdout.trim());assert.equal(proof.actualGpu,0);assert.equal(proof.loopbackPosts,1);
        store.recover(p);live=false;
        assert.equal(store.snapshot(p).attempts.find(x=>x.id===a.attemptId)?.state,"unknown");
        assert.equal(store.beginSend(a),null);
        const receipt=terminalReceipt(run,a,request,sha,leaseId);
        assert.equal(receipt.outcome,"success");assert.equal(hash(receipt.content!),proof.mediaSha256);
        const terminalFile=join(run,"terminal.json"),terminal=readFileSync(terminalFile);
        const wrong=JSON.parse(terminal.toString());wrong.promptId="foreign";
        writeFileSync(terminalFile,JSON.stringify(wrong));assert.throws(()=>terminalReceipt(run,a,request,sha,leaseId),/lineage/);
        writeFileSync(terminalFile,terminal);
        assert.equal(store.recordRealAdapterReceipt(res,receipt),"recorded");assert.equal(store.recordRealAdapterReceipt(res,receipt),"duplicate");
        assert.deepEqual(store.budget(p,"controlled-batch"),{max:1,used:1});
        const take=store.takeViews(p).find(x=>x.attemptId===a.attemptId)!;
        // Real-mode contract in a temporary controlled DB only; bytes are HISTORICAL, not a generated Take.
        assert.equal(take.simulated,false);assert.equal(take.applicable,true);assert.equal(take.selectable,false);
        const mediaSha=proof.mediaSha256;
        assert.equal(store.technicalReview(u,p,c,a.attemptId,mediaSha).verdict,"pass");
        assert.equal(store.directorReview(rv,p,c,a.attemptId,mediaSha,"controlled-review-take","pass","controlled test only, no real director judgment").verdict,"pass");
        assert.equal(store.takeViews(p).find(x=>x.attemptId===a.attemptId)?.selectable,true);
        store.chooseReviewedTake(u,p,c,a.attemptId,mediaSha,"controlled-choice",null,"selected");
        assert.equal(store.takeViews(p).find(x=>x.attemptId===a.attemptId)?.currentChoice?.applicable,true);
        console.log("I3B3B_CONTROLLED_INTEGRATION",JSON.stringify({...proof,actualCompiler:true,receiptTamperRejected:true,realModeContractOnly:true,takePublishedInTemporaryDb:true,technicalPass:true,choiceTestOnly:true,actualGpu:0}));
    }finally{store.close();rmSync(root,{recursive:true,force:true});}
});
