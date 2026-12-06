import { test } from "node:test";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, mkdirSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
import { hash } from "../director-domain/store.js";
import {StoryRegistry} from "../director-domain/story-registry.js";
import { RevisionStore } from "../director-domain/revision-store.js";
import { preflightDirector, DirectorRuntime, ServiceStore } from "./runtime.js";

const scope={projectId:"i2-story",canvasId:"i2-canvas",sceneId:"SC-RIVER"};
const binding={projectId:scope.projectId,canvasId:scope.canvasId};
const raw=readFileSync("director-contract/war35/cross-shot-once.example.v0.1.0.json","utf8");
const python=process.env.WAR35_PYTHON||"python3";
async function port() {
    const server=createServer();server.listen(0,"127.0.0.1");await once(server,"listening");
    const n=(server.address() as {port:number}).port;await new Promise<void>(r=>server.close(()=>r()));return n;
}
async function wait<T>(fn:()=>Promise<T|undefined>,timeout=15000) {
    const deadline=Date.now()+timeout;
    while(Date.now()<deadline){const value=await fn();if(value!==undefined)return value;await new Promise(r=>setTimeout(r,50));}
    throw new Error("condition timed out");
}
function fixtureScriptCandidate(sourceSha:string,evidence:{quote:string;start:number;end:number}){return {role:"script",domain:"N",sourceRef:"S@1",sourceSha,approved:false,
    overall:{story:"fixture",theme:"fixture",arc:"fixture",structure:"fixture",reveal:"fixture"},
    chapters:[{ref:"NewC1",title:"fixture",function:"fixture",scenes:["NewS1"]}],
    scenes:[{ref:"NewS1",chapter:"NewC1",title:"fixture",location:"fixture",seconds:10,goal:"fixture",conflict:"fixture",turn:"fixture",inState:"fixture",outState:"fixture",continuity:"fixture",evidence:[evidence]}],
    events:[{ref:"NewE1",kind:"fact",text:"fixture",scene:"NewS1",causes:[],evidence:[evidence]}],reveal:[],gaps:[],analysis:[]};}
test("I2c controlled adapter success, exact byte input, durable session reuse and unknown no resend",async()=>{
    const root=mkdtempSync(join(tmpdir(),"war42-i2c-controlled-"));
    const cwd=join(root,"compiler");mkdirSync(cwd);
    const scope={projectId:"controlled-story",canvasId:"controlled-canvas",sceneId:"SC-RIVER"};
    let sends=0,fail=false,priorSeen:string|undefined;
    const runTurn:NonNullable<ConstructorParameters<typeof DirectorRuntime>[3]>["runTurn"]=async o=>{
        priorSeen=o.threadId;o.onThread("controlled-thread");
        const prompt=o.beforeSend();if(prompt===null)return null;
        const payload=JSON.parse(prompt.split("Data:\n")[1]);
        for(const x of payload.inputs){assert.equal(hash(Buffer.from(x.content)),x.sha256);assert.equal(Buffer.byteLength(x.content),x.bytes);}
        for(const x of payload.dependencies){assert.equal(hash(Buffer.from(x.content)),x.result.sha256);assert.equal(Buffer.byteLength(x.content),x.result.bytes);}
        const turnId="controlled-turn-"+(++sends);o.onTurn(turnId);
        if(fail)throw Error("controlled ambiguous transport loss");
        return {status:"completed",threadId:"controlled-thread",turnId,output:JSON.stringify({prompt:"test-only prompt",shotSummary:"test-only summary"})};
    };
    const options={model:"test-only",effort:"low" as const,cwd,emit:()=>{},clients:()=>0,acquire:()=>true,release:()=>{},runTurn};
    let service=new DirectorRuntime(join(root,"story"),scope,python,options);
    try{
        service.initialize();service.savePlan("plan1",null,raw);
        const initial=service.snapshot();
        const shot=(s:string)=>String(initial.objects.find(o=>o.id==="shot-"+hash(JSON.stringify([scope.sceneId,s])).slice(0,40))!.versionId);
        const cmd={commandId:"first",shot1Version:shot("S01"),shot2Version:shot("S02"),segmentParent:null,takeParent:null};
        const first=service.start(cmd);
        const completed=await wait(async()=>{const s=service.snapshot();return s.tasks.find(t=>t.key==="T3"&&t.reason==="gate")?s:undefined;});
        assert.equal(sends,1);assert.equal(priorSeen,undefined);
        assert.equal(completed.attempts.length,2);assert.equal(completed.tasks.filter(t=>t.status==="succeeded").length,2);
        const segment=String(completed.objects.find(o=>o.id==="segment-main")!.versionId);
        await service.stop();service=new DirectorRuntime(join(root,"story"),scope,python,options);
        fail=true;
        service.start({...cmd,commandId:"second",segmentParent:segment});
        const unknown=await wait(async()=>{const s=service.snapshot();return s.attempts.some(a=>a.state==="unknown")?s:undefined;});
        assert.equal(sends,2);assert.equal(priorSeen,"controlled-thread");assert.equal(unknown.objects.find(o=>o.id==="segment-main")!.versionId,segment);
        assert.equal(unknown.attempts.filter(a=>a.state==="unknown").length,1);
        await service.stop();service=new DirectorRuntime(join(root,"story"),scope,python,options);
        await new Promise(r=>setTimeout(r,200));
        const restored=service.snapshot();assert.equal(sends,2);assert.equal(restored.attempts.length,4);
        assert.equal(restored.attempts.filter(a=>a.state==="unknown").length,1);
        assert.equal(restored.attempts.filter(a=>restored.tasks.find(t=>t.id===a.taskId)?.key==="T3").length,0);
        console.log("controlled adapter test: successful receipt, persistent thread reference, unknown recovery; no model invoked");
    }finally{await service.stop();}
});


test("I2-R1 controlled fault cuts: recover only exact durable completed receipt once; unknown never resends",async()=>{
    for(const mode of ["before-intent","intent-no-id","bound-no-result","before-receipt","tampered-result","after-receipt"] as const){
        const root=mkdtempSync(join(tmpdir(),"war42-i2r1-"+mode+"-"));
        const cwd=join(root,"compiler");mkdirSync(cwd);
        const scope={projectId:"review-"+mode,canvasId:"canvas-"+mode,sceneId:"SC-RIVER"};
        let sends=0,cut=true;
        const runTurn:NonNullable<ConstructorParameters<typeof DirectorRuntime>[3]>["runTurn"]=async o=>{
            o.onThread("test-thread-"+mode);
            if(cut&&mode==="before-intent")throw Error("controlled preparation interruption");
            const prompt=o.beforeSend();if(prompt===null)return null;
            ++sends;
            if(cut&&mode==="intent-no-id")throw Error("controlled send uncertainty");
            o.onTurn("test-turn-"+mode);
            if(cut&&mode==="bound-no-result")throw Error("controlled bound interruption");
            return {status:"completed",threadId:"test-thread-"+mode,turnId:"test-turn-"+mode,output:JSON.stringify({prompt:"controlled result",shotSummary:"controlled summary"})};
        };
        const options={model:"test-only",effort:"low" as const,cwd,emit:()=>{},clients:()=>0,acquire:()=>true,release:()=>{},runTurn};
        let service=new DirectorRuntime(join(root,"story"),scope,python,options,{receiptCut:phase=>{
            if(cut&&((phase==="before-receipt"&&["before-receipt","tampered-result"].includes(mode))||(phase==="after-receipt"&&mode==="after-receipt")))throw Error("controlled receipt boundary");
        }});
        try{
            service.initialize();service.savePlan("plan",null,raw);
            const objects=service.snapshot().objects;
            const shot=(name:string)=>String(objects.find(o=>o.shotId===name)!.versionId);
            service.start({commandId:"flow",shot1Version:shot("S01"),shot2Version:shot("S02"),segmentParent:null,takeParent:null});
            const stopped=await wait(async()=>{const s=service.snapshot();return s.fault?s:undefined;});
            const compiler=stopped.attempts.find(a=>a.executor==="codex-compiler")!;
            assert.equal(compiler.state,mode==="before-intent"?"claimed":mode==="after-receipt"?"success":"unknown");
            await service.stop();cut=false;
            if(mode==="tampered-result"){
                const file=join(root,"story","codex-evidence",compiler.id+".result.json");
                const data=JSON.parse(readFileSync(file,"utf8"));data.turnId="wrong-turn";writeFileSync(file,JSON.stringify(data));
            }
            const expectedSuccess=["before-intent","before-receipt","after-receipt"].includes(mode);
            service=new DirectorRuntime(join(root,"story"),scope,python,options);
            if(expectedSuccess)await wait(async()=>{const s=service.snapshot();return s.tasks.some(t=>t.key==="T3"&&t.reason==="gate")?s:undefined;});
            else await new Promise(r=>setTimeout(r,200));
            const restored=service.snapshot();
            assert.equal(sends,1);
            assert.equal(restored.attempts.length,2);
            assert.equal(restored.attempts.find(a=>a.id===compiler.id)?.state,expectedSuccess?"success":"unknown");
            assert.equal(restored.attempts.filter(a=>a.executor==="h3-disabled").length,0);
            assert.equal(restored.objects.find(o=>o.kind==="segment")?.available,expectedSuccess);
            if(mode==="before-receipt")assert.equal(restored.recovery[0]?.state,"recorded");
            if(mode==="tampered-result")assert.equal(restored.recovery[0]?.state,"evidence_unverified");
            if(mode==="after-receipt")assert.deepEqual(restored.recovery,[]);
            const published=restored.publications.length;
            await service.stop();service=new DirectorRuntime(join(root,"story"),scope,python,options);
            await new Promise(r=>setTimeout(r,100));
            assert.equal(service.snapshot().publications.length,published);assert.equal(sends,1);
            console.log("R1 cut",JSON.stringify({mode,root,attempt:compiler.id,sends,publications:published,state:restored.attempts.find(a=>a.id===compiler.id)?.state,recovery:restored.recovery}));
        }finally{await service.stop();}
    }
});


test("I2-R1 late completed sidecar is historical after a formal revision; wrong persisted session scope cannot send",async()=>{
    const root=mkdtempSync(join(tmpdir(),"war42-i2r1-late-"));
    const cwd=join(root,"compiler");mkdirSync(cwd);
    const scope={projectId:"late-story",canvasId:"late-canvas",sceneId:"SC-RIVER"};
    let sends=0;
    const runTurn:NonNullable<ConstructorParameters<typeof DirectorRuntime>[3]>["runTurn"]=async o=>{
        o.onThread("test-thread");const prompt=o.beforeSend();if(prompt===null)return null;
        ++sends;o.onTurn("test-turn-"+sends);
        return {status:"completed",threadId:"test-thread",turnId:"test-turn-"+sends,output:JSON.stringify({prompt:"old result",shotSummary:"old summary"})};
    };
    const options={model:"test-only",effort:"low" as const,cwd,emit:()=>{},clients:()=>0,acquire:()=>true,release:()=>{},runTurn};
    let service=new DirectorRuntime(join(root,"story"),scope,python,options,{receiptCut:phase=>{if(phase==="before-receipt")throw Error("controlled cut");}});
    try{
        service.initialize();const plan=service.savePlan("plan",null,raw);
        const before=service.snapshot().objects;
        const shot=(name:string)=>String(before.find(o=>o.shotId===name)!.versionId);
        const cmd={commandId:"flow",shot1Version:shot("S01"),shot2Version:shot("S02"),segmentParent:null,takeParent:null};
        service.start(cmd);
        const cut=await wait(async()=>{const s=service.snapshot();return s.fault?s:undefined;});
        const old=cut.attempts.find(a=>a.executor==="codex-compiler")!;
        const revised=JSON.parse(raw);revised.plan.revisionId="R-LATE";revised.plan.shots.find((x:any)=>x.id==="S02").visualDesign.description="New camera, same action.";
        service.savePlan("revise",plan.versionId,JSON.stringify(revised));
        const revisedSnapshot=service.snapshot();
        assert.notEqual(revisedSnapshot.objects.find(o=>o.shotId==="S02")?.versionId,cmd.shot2Version);
        assert.equal(revisedSnapshot.objects.find(o=>o.shotId==="S01")?.versionId,cmd.shot1Version);
        await service.stop();service=new DirectorRuntime(join(root,"story"),scope,python,options);
        const restored=service.snapshot();
        const late=restored.attempts.find(a=>a.id===old.id)!;
        assert.equal(late.state,"success");assert.equal(late.applicable,false);
        assert.equal(restored.objects.find(o=>o.kind==="segment")?.versionId,null);
        assert.equal(restored.publications.length,revisedSnapshot.publications.length);
        assert.equal(sends,1);assert.equal(restored.recovery[0]?.state,"recorded");
        console.log("R1 late result",JSON.stringify({root,old:old.id,state:late.state,applicable:late.applicable,sends,publications:restored.publications.length}));
    }finally{await service.stop();}
    const otherRoot=mkdtempSync(join(tmpdir(),"war42-i2r1-wrong-session-"));
    const fresh=new DirectorRuntime(join(otherRoot,"story"),scope,python,options);
    try{
        fresh.initialize();fresh.savePlan("plan",null,raw);
        const evidence=join(otherRoot,"story","codex-evidence");mkdirSync(evidence);
        writeFileSync(join(evidence,"compiler-session.json"),JSON.stringify({threadId:"other-thread",role:"compiler",projectId:"wrong-story"}));
        const o=fresh.snapshot().objects;
        fresh.start({commandId:"flow",shot1Version:String(o.find(x=>x.shotId==="S01")!.versionId),shot2Version:String(o.find(x=>x.shotId==="S02")!.versionId),segmentParent:null,takeParent:null});
        const state=await wait(async()=>{const s=fresh.snapshot();return s.fault?s:undefined;});
        assert.match(state.fault!,/session scope mismatch/);assert.equal(sends,1);
        assert.equal(state.instances.find(i=>i.role==="compiler")?.sessionState,"invalid");
        assert.equal(state.attempts.find(a=>a.executor==="codex-compiler")?.state,"claimed");
        console.log("R1 invalid session",JSON.stringify({root:otherRoot,state:state.fault,sends:0}));
    }finally{await fresh.stop();}
});


test("WAR162 same workspace runtime requires explicit canonical root, including after shutdown",async()=>{
    const root=mkdtempSync(join(tmpdir(),"war162-runtime-authority-")),workspace=join(root,"workspace"),a=join(root,"a"),b=join(root,"b");
    mkdirSync(workspace);mkdirSync(a);mkdirSync(b);
    const registry=new StoryRegistry(workspace);registry.initialize();registry.register(scope.projectId,scope.canvasId);
    const opts={storyWorkspace:workspace};
    assert.throws(()=>new DirectorRuntime(a,scope,python,undefined,opts),/not bound/);
    registry.bindAuthority(scope.projectId,scope.canvasId,a);
    let runtime=new DirectorRuntime(a,scope,python,undefined,opts);
    try{
        runtime.initialize();
        assert.throws(()=>new DirectorRuntime(b,scope,python,undefined,opts),/root mismatch/);
        assert.throws(()=>new DirectorRuntime(a,scope,python,undefined,opts),/EEXIST/);
        await runtime.stop();
        assert.throws(()=>new DirectorRuntime(b,scope,python,undefined,opts),/root mismatch/);
        runtime=new DirectorRuntime(a,scope,python,undefined,opts);
        assert.equal(runtime.snapshot().storyShortId,"ST01");
        const isolated=join(root,"isolated");mkdirSync(isolated);
        const reg2=new StoryRegistry(isolated);reg2.initialize();reg2.register(scope.projectId,scope.canvasId);reg2.bindAuthority(scope.projectId,scope.canvasId,b);
        const copy=new DirectorRuntime(b,scope,python,undefined,{storyWorkspace:isolated});await copy.stop();
    }finally{await runtime.stop();}
});


test("I4b2a professional revision choice is current-scoped, held preparation denied, Gate independent",async()=>{
    const root=mkdtempSync(join(tmpdir(),"war159-choice-"));
    // No execution: a pinned inert runner suffices for admission/Gate tests.
    const script=join(root,"runner.py");writeFileSync(script,"raise RuntimeError('runner must not execute')\n");
    const service=new DirectorRuntime(join(root,"story"),scope,python,undefined,{professional:true,workflowRunner:{script,sha256:hash(readFileSync(script))}});
    try{
        service.initialize();
        const first=service.savePlan("first",null,raw);
        const changed=JSON.parse(raw);
        changed.plan.revisionId="R-UI-HOLD";
        changed.plan.shots[1].visualDesign.description+=" isolated revision test";
        const v=service.savePlan("held",first.versionId,JSON.stringify(changed),"hold");
        const snap=service.snapshot();
        assert.equal(snap.revision?.choice,"hold");
        const prepared={planVersion:v.versionId,shot1Version:snap.objects.find(o=>o.shotId==="S01")!.versionId!,shot2Version:snap.objects.find(o=>o.shotId==="S02")!.versionId!,frameAttemptIds:[]};
        const before=service.professionalPreparation(prepared);
        assert.equal(before.authorityGranted,false);assert.equal(before.operatorReviewReady,false);
        assert.deepEqual(before.blockers,["revision_held","gate_pending","camera_disabled","handoff_missing"]);
        assert.throws(()=>service.professionalPreparation({...prepared,planVersion:first.versionId}),/current exact inputs/);
        assert.equal(service.snapshot().attempts.length,0);

        assert.equal(snap.gate?.wholePlan,false);
        assert.equal(snap.attempts.length,0);
        assert.equal(service.savePlan("same",v.versionId,JSON.stringify(changed),"queue").changed,false);
        assert.equal(service.snapshot().revision?.choice,"hold");
        assert.throws(()=>service.chooseCurrentRevision("first",first.versionId,"queue"),/current revision required/);
        const cmd={commandId:"blocked",planVersion:v.versionId,shot1Version:"s1",shot2Version:"s2",segmentParent:null,handoffSha256:"0".repeat(64)};
        assert.throws(()=>service.startProfessionalCompile(cmd),/revision held/);
        assert.equal(service.chooseCurrentRevision("held",v.versionId,"queue")?.choice,"queue");
        assert.equal(service.chooseCurrentRevision("held",v.versionId,"queue")?.choice,"queue");
        assert.throws(()=>service.chooseCurrentRevision("held",v.versionId,"cancel"),/already committed/);
        assert.throws(()=>service.startProfessionalCompile(cmd),/Gate/);
        assert.deepEqual(service.professionalPreparation(prepared).blockers,["gate_pending","camera_disabled","handoff_missing"]);
        assert.equal(service.snapshot().attempts.length,0);
    }finally{await service.stop();}
});


test("I4b2c scoped professional admission and late dispute recheck use actual domain transactions",()=>{
    const root=mkdtempSync(join(tmpdir(),"war159-scoped-blockers-")),user={},reviewer={},resource={};
    const p=scope.projectId,c=scope.canvasId,scene=scope.sceneId;
    const s=new ServiceStore(root,{user,reviewer,resource},{python,script:join(process.cwd(),"director-contract/gate_adapter.py")},{bindings:[
        {role:"frame",executor:"blender-camera-cpu",policy:"local",targetKind:"shot",resultKind:"shot-evidence"},
        {role:"compiler",executor:"h3-compiler-offline",policy:"local",targetKind:"segment",resultKind:"segment"},
    ],simulation:false});
    try{
        s.initialize(scope);
        const edit=(commandId:string,expectedParent:string|null,content:Buffer)=>s.revisePlan(user,{...scope,objectId:scene,commandId,expectedParent,content},"queue");
        const v=edit("initial",null,Buffer.from(raw));
        const plan={projectId:p,objectId:scene,versionId:v.versionId};
        const refs=()=>["S01","S02"].map(k=>s.shotRef(p,scene,k)!);
        const grant=(commandId:string,task:import("../director-domain/task-store.js").TaskSpec)=>{
            const r=s.startProcess({projectId:p,canvasId:c,commandId,tasks:[task]});
            const row=s.snapshot(p).processes.find(x=>x.id===r.processId)!;
            const tid=String(r.tasks[0].id);
            s.approveWorkflow(user,p,c,r.processId,String(row.digest),[tid],"owner");
            return tid;
        };
        const frame=(cmd:string,pr:typeof plan,sh:typeof plan)=>grant(cmd,{key:"Camera",role:"frame",executor:"blender-camera-cpu",targetId:sh.objectId,expectedParent:sh.versionId,policy:"local",parameters:'{"intent":{"motion":"PAN_TILT"}}',inputs:[pr,sh],dependencies:[],dependencyMode:"exact",resultKind:"shot-evidence"});
        const [s1,s2]=refs();
        const old=frame("old-s2",plan,s2),a=s.claim(p,old)!;assert.ok(a);assert.ok(s.beginSend(a));
        s.recordReview(reviewer,plan,"director",[
            {id:"C-A",gate:"intentA",member:"intent:I-CROSS",result:"pass"},
            {id:"C-B1",gate:"shotB",member:"shot:S01",result:"pass"},
            {id:"C-B2",gate:"shotB",member:"shot:S02",result:"pass"}],[]);
        s.recordDecision(user,plan,"owner",{id:"D-A",gate:"intentA",verdict:"approved",checkIds:["C-A"]});
        s.recordDecision(user,plan,"owner",{id:"D-B",gate:"shotB",verdict:"approved",checkIds:["C-B1","C-B2"]});
        const oc=grant("old-compiler",{key:"Compile",role:"compiler",executor:"h3-compiler-offline",targetId:"segment-main",expectedParent:null,policy:"local",parameters:"{}",inputs:[plan,s1,s2],dependencies:[],dependencyMode:"exact",resultKind:"segment"});
        const ca=s.claim(p,oc)!;assert.ok(ca);assert.ok(s.beginSend(ca));
        const pkg=JSON.parse(raw);pkg.plan.revisionId="R-SCOPED";pkg.plan.shots[1].visualDesign.description+=" isolated scoped test";
        const nv=edit("revision",v.versionId,Buffer.from(JSON.stringify(pkg))),np={...plan,versionId:nv.versionId};
        const [n1,n2]=refs();assert.equal(n1.versionId,s1.versionId);
        const rev=s.currentRevision(scope)!;
        assert.deepEqual(rev.scopedBlockers.S01,[]);
        assert.deepEqual(rev.scopedBlockers.S02,[old]);
        assert.deepEqual(rev.scopedBlockers.compile,[old,oc].sort());
        assert.deepEqual(rev.scopedBlockers.generation,[old,oc].sort());
        const f1=frame("new-s1",np,n1),f2=frame("new-s2",np,n2);
        assert.doesNotThrow(()=>s.previewManifest(p,f1));
        assert.throws(()=>s.previewManifest(p,f2),/conflict_wait/);
        // Old S02 still occupies the sole camera executor slot; independence
        // permits preparation, never parallel use of the same executor.
        assert.equal(s.claim(p,f1),null);
        assert.equal(s.snapshot(p).tasks.find(t=>t.id===f1)?.reason,"resource");
        const failed={...a,outcome:"failed" as const,externalId:"old-camera",evidence:"controlled terminal failure"};
        assert.equal(s.recordAdapterReceipt(resource,failed),"recorded");
        const independent=s.claim(p,f1)!;assert.ok(independent);assert.ok(s.beginSend(independent));
        assert.equal(s.recordAdapterReceipt(resource,{...independent,outcome:"failed",externalId:"independent-camera",evidence:"test only, no real worker"}),"recorded");
        const f2a=s.claim(p,f2)!;assert.ok(f2a);
        assert.equal(s.recordAdapterReceipt(resource,{...failed,evidence:"contradictory terminal evidence"}),"conflict");
        assert.equal(s.beginSend(f2a),null);
        const parked=s.snapshot(p);
        assert.equal(parked.attempts.find(x=>x.id===f2a.attemptId)?.state,"cancelled");
        assert.equal(parked.tasks.find(t=>t.id===f2)?.reason,"conflict_wait");
        assert.equal(parked.tasks.find(t=>t.id===f2)?.status,"waiting");
        assert.throws(()=>s.previewManifest(p,f2),/conflict_wait/);
        assert.deepEqual(s.currentRevision(scope)!.scopedBlockers.S01,[]);
        assert.deepEqual(s.currentRevision(scope)!.scopedBlockers.S02,[old]);
        assert.equal(s.recordAdapterReceipt(resource,{...ca,outcome:"failed",externalId:"old-compile",evidence:"test terminal"}),"recorded");
        assert.deepEqual(s.currentRevision(scope)!.scopedBlockers.compile,[old]);
        console.log("I4b2c actual domain scoped admission: independent S01, serialized slot, dynamic S02 conflict, unsent claim retired; no adapters invoked");
    }finally{s.close();}
});

test("explicit runner required before touching storage; missing Python fails closed",()=>{
    const root=mkdtempSync(join(tmpdir(),"war169-runner-"));
    const storage=join(root,"story");
    const incomplete={model:"test-only",effort:"low",cwd:root,emit:()=>{},clients:()=>0,acquire:()=>true,release:()=>{}} as unknown as NonNullable<ConstructorParameters<typeof DirectorRuntime>[3]>;
    assert.throws(()=>new DirectorRuntime(storage,scope,python,incomplete),/explicitly injected/);
    assert.equal(existsSync(storage),false);
    assert.throws(()=>preflightDirector("/nonexistent/war169-python"),/unavailable/);
    const old=join(root,"old");mkdirSync(old);writeFileSync(join(old,"domain.sqlite"),"old");
    assert.throws(()=>new DirectorRuntime(old,scope,python),/unmarked/);
    assert.equal(readFileSync(join(old,"domain.sqlite"),"utf8"),"old");
});

test("unintegrated historical camera adapter refuses initialization before storage",()=>{
    const root=mkdtempSync(join(tmpdir(),"war169-camera-"));
    const storage=join(root,"story");
    const script=join(root,"runner.py");writeFileSync(script,"raise RuntimeError('must not execute')\n");
    assert.throws(()=>new DirectorRuntime(storage,scope,python,undefined,{professional:true,workflowRunner:{script,sha256:hash(readFileSync(script))},cameraCPU:"1".repeat(64)}),/camera adapter not integrated/);
    assert.equal(existsSync(storage),false);
});

test("E0c three professional roles use existing Coordinator attempts and candidate receipts",async()=>{
    const {roleThreadId}=await import("./professional-text.js");
    const root=mkdtempSync(join(tmpdir(),"war170-e0c-"));
    const scope={projectId:"e0c-story",canvasId:"e0c-canvas",sceneId:"SC-RIVER"};
    let sends=0;
    const service=new DirectorRuntime(join(root,"story"),scope,python,undefined,{professionalText:async job=>{
        ++sends;
        assert.equal(job.projectId,scope.projectId);assert.equal(job.canvasId,scope.canvasId);
        return {...job,threadId:roleThreadId(job.canvasId,job.role),runId:job.attemptId,skillSha:"a".repeat(64),usage:{},toolCalls:[],text:"controlled "+job.role};
    }});
    try{
        service.initialize();service.savePlan("plan",null,raw);
        const publications=service.snapshot().publications.length;
        const threads=new Set<string>();
        for(const role of ["script","entity","director"] as const){
            const result=service.startProfessionalText({commandId:"text-"+role,role,groupId:"fixture",model:"gpt-6-luna",prompt:"controlled test"});
            const completed=await wait(async()=>{const s=service.snapshot();if(s.fault)throw Error(s.fault);return s.tasks.filter(t=>t.status==="succeeded").length===sends&&sends===threads.size+1?s:undefined;});
            const attempt=completed.attempts.find(a=>a.taskId===result.tasks[0].id)!;
            assert.equal(attempt.state,"success");
            const receipt=service.readProfessionalText(attempt.id);
            assert.equal(receipt.approved,false);assert.equal(receipt.applicable,true);
            assert.equal(receipt.candidate.role,role);assert.equal(receipt.candidate.taskId,attempt.taskId);
            assert.equal(receipt.candidate.runId,attempt.id);threads.add(receipt.candidate.threadId);
        }
        assert.equal(sends,3);assert.equal(threads.size,3);assert.equal(service.snapshot().publications.length,publications);
    }finally{await service.stop();}
});

test("WAR170 E1 controlled Script Process imports immutable source and persists N candidate without Plan",async()=>{
    const {roleThreadId,NativeTextTerminalError}=await import("./professional-text.js");
    const root=mkdtempSync(join(tmpdir(),"war170-script-"));
    const scope={projectId:"script-story",canvasId:"script-canvas",sceneId:"script-scope"};
    const a={quote:"甲说你好。",start:0,end:5};
    let mode:"valid"|"invalid"|"terminal"|"missing"="valid";
    let calls=0;
    const service=new DirectorRuntime(join(root,"story"),scope,python,undefined,{professionalText:async job=>{
        ++calls;
        assert.equal(job.scriptSource?.text,a.quote);
        assert.equal(job.sourceSha,job.scriptSource?.sha256);
        if(mode==="terminal")throw new NativeTextTerminalError("failed");
        const candidate={...fixtureScriptCandidate(mode==="invalid"?"0".repeat(64):job.sourceSha!,a),
            analysis:mode==="valid"?[{ref:"NewA1",kind:"inference",text:"简短专业结论",evidence:[a],document:{status:"draft",title:"章场功能分析",method:"scene_function",scope:[{object:"NewS1"}],dependencies:[{object:"NewE1"}],markdown:"# 章场功能\n原文依据及限制。"}}]:[]};
        return {role:job.role,projectId:job.projectId,canvasId:job.canvasId,taskId:job.taskId,attemptId:job.attemptId,requestSha:job.requestSha,
            threadId:roleThreadId(job.canvasId,job.role),runId:job.attemptId,skillSha:"a".repeat(64),model:job.model,usage:{},toolCalls:[{file:"script_candidate_stage",sha256:hash(JSON.stringify(candidate))}],text:"已完成分析并提交候选工具。",scriptDelivery:mode==="missing"?undefined:{role:"script",projectId:job.projectId,canvasId:job.canvasId,threadId:roleThreadId(job.canvasId,job.role),runId:job.attemptId,taskId:job.taskId,attemptId:job.attemptId,requestSha:job.requestSha,sourceSha:job.sourceSha!,expectedParent:job.expectedKnowledge??null,candidate,sha256:hash(JSON.stringify(candidate))}};
    }});
    try{
        service.initialize();
        const source=service.importScriptSource(a.quote);
        assert.throws(()=>service.startScriptAnalysis({commandId:"bad",groupId:"fixture",model:"gpt-6-luna",sourceSha:"0".repeat(64),expectedKnowledge:null}),/stale source/);
        const result=service.startScriptAnalysis({commandId:"script1",groupId:"fixture",model:"gpt-6-luna",sourceSha:source.sha256,expectedKnowledge:null});
        const knowledge=await wait(async()=>{const s=service.snapshot();if(s.fault)throw Error(s.fault);return service.readScriptCandidate("N@1")??undefined;});
        assert.equal(knowledge.candidate.sourceSha,source.sha256);assert.equal(knowledge.approved,false);
        const doc=knowledge.candidate.analysis[0].document!;
        assert.equal(doc.status,"bound");
        assert.ok(!("markdown" in doc));
        assert.equal(doc.status==="bound"?doc.ref:null,"MD-1@1");
        assert.deepEqual(doc.scope,[{object:"SC1"}]);
        assert.equal(service.readKnowledge("MD-1@1")?.body,"# 章场功能\n原文依据及限制。");
        assert.equal(doc.status==="bound"?doc.sha256:null,service.readKnowledge("MD-1@1")?.sha256);
        assert.equal(service.readScriptObjectRevision("AN1.v1")?.body?.object.document?.status,"bound");
        assert.equal(service.listScriptObjectRevisions().find(x=>x.objectRef==="N")?.ref,"N.v1");
        assert.deepEqual(service.readScriptObjectRevision("SC1.v1")?.body,{kind:"scene",object:knowledge.candidate.scenes[0]});
        const attempt=service.snapshot().attempts.find(x=>x.id===knowledge.attemptId)!;
        assert.equal(attempt.taskId,result.tasks[0].id);
        assert.equal(attempt.state,"success");
        assert.equal(service.readScriptCandidate("N@2"),null);
        for(const [next,reason] of [["invalid","invalid_script_candidate"],["missing","invalid_script_candidate"],["terminal","native_text_failed"]] as const){
            mode=next;
            const r=service.startScriptAnalysis({commandId:next,groupId:"fixture",model:"gpt-6-luna",sourceSha:source.sha256,expectedKnowledge:"N@1"});
            const task=await wait(async()=>{const snapshot=service.snapshot();if(snapshot.fault)throw Error(snapshot.fault);return snapshot.tasks.find(t=>t.id===r.tasks[0].id&&t.status==="failed");});
            assert.equal(task.reason,reason);
            assert.equal(service.snapshot().attempts.find(t=>t.taskId===task.id)?.state,"failed");
            assert.equal(service.readScriptCandidate("N@2"),null);
        }
        const beforeRevision=calls;
        const revise={groupId:"fixture",model:"gpt-6-luna" as const,sourceSha:source.sha256,expectedKnowledge:"N@1",revision:{threadId:roleThreadId(scope.canvasId,"script"),runId:randomUUID(),skillSha:"a".repeat(64),candidate:{...knowledge.candidate,overall:{...knowledge.candidate.overall,theme:"revised"}}}};
        assert.throws(()=>service.startScriptRevision({...revise,revision:{...revise.revision,threadId:randomUUID()}}),/main thread/);
        const changed=service.startScriptRevision(revise);
        const receipt=await wait(async()=>{const r=service.scriptReceipt(String(changed.tasks[0].id));return r.status==="committed"?r:undefined;});
        assert.equal(receipt.ref,"N@2");assert.equal(receipt.approved,false);
        assert.equal(service.readScriptCandidate("N@2")?.candidate.overall.theme,"revised");
        assert.equal(service.listScriptObjectRevisions().find(x=>x.objectRef==="N")?.ref,"N.v2");
        assert.equal(service.listScriptObjectRevisions().find(x=>x.objectRef==="SC1")?.ref,"SC1.v1");
        assert.deepEqual(service.readScriptObjectRevision("N.v1")?.body,knowledge.candidate.overall);
        assert.equal(service.readScriptObjectRevision("N.v2")?.snapshotRef,"N@2");
        assert.equal(calls,beforeRevision);
        const replay=service.startScriptRevision(revise);
        assert.equal(replay.tasks[0].id,changed.tasks[0].id);
        assert.equal(service.scriptReceipt(String(replay.tasks[0].id)).sha256,receipt.sha256);
        assert.throws(()=>service.startScriptRevision({...revise,revision:{...revise.revision,runId:randomUUID()}}),/stale knowledge parent/);
        assert.equal(service.readScriptCandidate("N@3"),null);
        const n2=service.readScriptCandidate("N@2")!.candidate;
        const previousDocument=n2.analysis[0].document!;
        assert.equal(previousDocument.status,"bound");
        if(previousDocument.status!=="bound")throw Error("expected bound document");
        const {status:previousStatus,ref:previousRef,sha256:previousSha,...draftMeta}=previousDocument;
        const nextDocument={...draftMeta,status:"draft" as const,markdown:"# 修订章场功能"};
        const newCandidate={...n2,analysis:[{...n2.analysis[0],document:nextDocument}]};
        const changedDocument=service.startScriptRevision({...revise,expectedKnowledge:"N@2",revision:{...revise.revision,runId:randomUUID(),candidate:newCandidate}});
        await wait(async()=>service.scriptReceipt(String(changedDocument.tasks[0].id)).status==="committed"?true:undefined);
        assert.equal(service.readKnowledge("MD-1@2")?.body,"# 修订章场功能");
        assert.equal(service.readKnowledge("MD-1@1")?.body,"# 章场功能\n原文依据及限制。");
        const historical=service.readScriptCandidate("N@1")!.candidate.analysis[0].document!;
        const currentDocument=service.readScriptCandidate("N@3")!.candidate.analysis[0].document!;
        assert.equal(historical.status==="bound"?historical.ref:null,"MD-1@1");
        assert.equal(currentDocument.status==="bound"?currentDocument.ref:null,"MD-1@2");
        mode="valid";
        // Simulate a SQLite failure during N insert, after receipt/task updates in the same transaction.
        const db=new DatabaseSync(join(root,"story","domain.sqlite"));
        try{db.exec("CREATE TRIGGER test_fail_n BEFORE INSERT ON script_candidates BEGIN SELECT RAISE(ABORT,'injected N insert failure'); END");}finally{db.close();}
        const r=service.startScriptAnalysis({commandId:"rollback",groupId:"fixture",model:"gpt-6-luna",sourceSha:source.sha256,expectedKnowledge:"N@3"});
        await wait(async()=>service.snapshot().fault||undefined);
        const s=service.snapshot();
        const failed=s.attempts.find(x=>x.taskId===r.tasks[0].id)!;
        assert.equal(failed.state,"unknown");
        assert.equal(failed.receiptRecorded,false);
        assert.notEqual(s.tasks.find(x=>x.id===failed.taskId)?.status,"succeeded");
        assert.equal(service.readScriptCandidate("N@4"),null);
        const checked=new DatabaseSync(join(root,"story","domain.sqlite"),{readOnly:true});
        try{
            assert.equal(checked.prepare("SELECT count(*) AS n FROM knowledge_document_versions").get()?.n,2);
            assert.equal(checked.prepare("SELECT count(*) AS n FROM knowledge_document_commands").get()?.n,2);
            assert.equal(checked.prepare("SELECT last_id FROM professional_identity_counters WHERE kind='document'").get()?.last_id,1);
        }finally{checked.close();}
        assert.equal(service.readKnowledge("MD-1@1")?.body,"# 章场功能\n原文依据及限制。");

    }finally{await service.stop();}
});

test("I3 V18 migration and append retain two legacy N versions and original receipt bytes",async()=>{
    const {roleThreadId,NativeTextTerminalError}=await import("./professional-text.js");
    const root=mkdtempSync(join(tmpdir(),"war170-script-"));
    const scope={projectId:"script-story",canvasId:"script-canvas",sceneId:"script-scope"};
    const a={quote:"甲说你好。",start:0,end:5};
    let mode:"valid"|"invalid"|"terminal"="valid";
    const service=new DirectorRuntime(join(root,"story"),scope,python,undefined,{professionalText:async job=>{
        assert.equal(job.scriptSource?.text,a.quote);
        assert.equal(job.sourceSha,job.scriptSource?.sha256);
        if(mode==="terminal")throw new NativeTextTerminalError("failed");
        const candidate=fixtureScriptCandidate(mode==="invalid"?"0".repeat(64):job.sourceSha!,a);
        return {role:job.role,projectId:job.projectId,canvasId:job.canvasId,taskId:job.taskId,attemptId:job.attemptId,requestSha:job.requestSha,
            threadId:roleThreadId(job.canvasId,job.role),runId:job.attemptId,skillSha:"a".repeat(64),model:job.model,usage:{},toolCalls:[{file:"script_candidate_stage",sha256:hash(JSON.stringify(candidate))}],text:"已完成分析并提交候选工具。",scriptDelivery:{role:"script",projectId:job.projectId,canvasId:job.canvasId,threadId:roleThreadId(job.canvasId,job.role),runId:job.attemptId,taskId:job.taskId,attemptId:job.attemptId,requestSha:job.requestSha,sourceSha:job.sourceSha!,expectedParent:job.expectedKnowledge??null,candidate,sha256:hash(JSON.stringify(candidate))}};
    }});
    try{
        service.initialize();
        const source=service.importScriptSource(a.quote);
        for(let i=1;i<=2;i++){
            service.startScriptAnalysis({commandId:"legacy"+i,groupId:"fixture",model:"gpt-6-luna",sourceSha:source.sha256,expectedKnowledge:i===1?null:"N@1"});
            await wait(async()=>{const snap=service.snapshot();if(snap.fault)throw Error(snap.fault);return service.readScriptCandidate("N@"+i)??undefined;});
        }
        const expected=[service.readScriptCandidate("N@1"),service.readScriptCandidate("N@2")];
        const storePath=join(root,"story");
        await service.stop();
        const db=new DatabaseSync(join(storePath,"domain.sqlite"));
        const before=db.prepare("SELECT * FROM script_candidates ORDER BY ordinal").all();
        const receipts=db.prepare("SELECT id,result_sha FROM attempts ORDER BY id").all();
        const bodies=before.map(r=>readFileSync(join(storePath,"blobs",String(r.sha256))));
        // Recreate the actual V18 single-source table, not merely its version number.
        db.exec("PRAGMA foreign_keys=OFF; BEGIN; DROP TABLE script_source_directories; CREATE TABLE script_sources_v18(project_id TEXT PRIMARY KEY REFERENCES projects(id),sha256 TEXT NOT NULL REFERENCES blobs(sha256),UNIQUE(project_id,sha256)) STRICT; INSERT INTO script_sources_v18 SELECT project_id,sha256 FROM script_sources; DROP TABLE script_sources; ALTER TABLE script_sources_v18 RENAME TO script_sources; PRAGMA user_version=18; COMMIT; PRAGMA foreign_keys=ON");
        assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);
        db.close();
        const {DomainStore}=await import("../director-domain/store.js");
        const migrated=new DomainStore(storePath);
        try{
            assert.deepEqual(migrated.readScriptSource(scope.projectId,scope.canvasId),source);
            assert.deepEqual(["N@1","N@2"].map(ref=>migrated.readScriptCandidate(scope.projectId,scope.canvasId,ref)),expected);
            migrated.freezeScriptDirectory(scope.projectId,scope.canvasId,source.ref,source.sha256,[{key:"C1",kind:"analytical",title:"第一章",start:0,end:source.text.length}]);
            const tail="第二章：乙回答。";
            const added=migrated.appendScriptSource(scope.projectId,scope.canvasId,source.ref,source.sha256,source.text+tail,[{key:"C2",kind:"author",title:"第二章",start:source.text.length,end:source.text.length+tail.length}]);
            assert.equal(added.ref,"S@2");
        }finally{migrated.close();}
        const reader=new DomainStore(storePath,{readOnly:true});
        try{
            assert.deepEqual(reader.readScriptSource(scope.projectId,scope.canvasId,"S@1"),source);
            assert.equal(reader.readScriptSource(scope.projectId,scope.canvasId)?.ref,"S@2");
            assert.deepEqual(["N@1","N@2"].map(ref=>reader.readScriptCandidate(scope.projectId,scope.canvasId,ref)),expected);
            assert.deepEqual(reader.knowledgeCatalog(scope.projectId,scope.canvasId).entries.map(e=>e.ref),["S@1","S@2","N@1","N@2"]);
            assert.deepEqual(reader.readKnowledge(scope.projectId,scope.canvasId,"N@2")?.body,expected[1]?.candidate);
        }finally{reader.close();}
        const checked=new DatabaseSync(join(storePath,"domain.sqlite"),{readOnly:true});
        try{
            assert.deepEqual(checked.prepare("SELECT * FROM script_candidates ORDER BY ordinal").all(),before);
            assert.deepEqual(checked.prepare("SELECT id,result_sha FROM attempts ORDER BY id").all(),receipts);
            assert.deepEqual(before.map(r=>readFileSync(join(storePath,"blobs",String(r.sha256)))),bodies);
            assert.deepEqual(checked.prepare("PRAGMA foreign_key_check").all(),[]);
        }finally{checked.close();}
    }finally{await service.stop();}
});

test("WAR174 I3 controlled stage dispatch, cumulative atomic publication and exact history",async()=>{
    const root=mkdtempSync(join(tmpdir(),"war174-stages-"));
    const scope={projectId:"stage-story",canvasId:"stage-canvas",sceneId:"stage-scope"};
    const skills={T0:"0".repeat(64),T1:"1".repeat(64),T2:"2".repeat(64),T4:"4".repeat(64)};
    const baseConfigs={T0:"a".repeat(64),T1:"b".repeat(64),T2:"c".repeat(64),T4:"d".repeat(64)};
    let service:DirectorRuntime;
    const seen:string[]=[];
    const options={scriptStage:async(job:import("./professional-text.js").ScriptStageJob)=>{
        const {plan,step}=job;
        seen.push(step.key);
        assert.equal(job.baseConfigSha,baseConfigs[step.stage]);
        assert.equal(job.previous.length,seen.length%4===0?3:(seen.length-1)%4);
        assert.equal(service.latestScriptCandidate()?.ref??null,plan.expectedParent);
        const result={skillSha:skills[step.stage],baseConfigSha:baseConfigs[step.stage],text:"stage fixture",usage:{inputTokens:1,outputTokens:1}};
        if(step.stage==="T0")return {...result,payload:{stage:"T0",summary:"scope",directorySha:plan.directorySha,targetKeys:plan.targetKeys}};
        if(step.stage==="T1"){
            const ch=job.directory.chapters.find(c=>c.key===step.chapterKey)!;
            const {text,...read}=job.readRange(ch.key,ch.start,ch.end);
            assert.throws(()=>job.readRange(ch.key,ch.start,ch.end+1),/range/);
            const prefix="New"+ch.key+".",evidence={quote:text,start:ch.start,end:ch.end};
            const draft={chapters:[{ref:prefix+"Ch",title:ch.title,scenes:[prefix+"Sc"]}],scenes:[{ref:prefix+"Sc",chapter:prefix+"Ch",title:"场",location:"未知",details:{mentions:[],perspectives:[]},evidence:[evidence]}],events:[],reveal:[],gaps:[],analysis:[]};
            return {...result,payload:{stage:"T1",chapterKey:ch.key,summary:"read scope",reads:[read],dispositions:[{start:ch.start,end:ch.end,status:"analyzed"}],draft}};
        }
        if(step.stage==="T2"){
            const cp=job.readCheckpoint("T1-1");if(cp.payload.stage!=="T1")throw Error("wrong checkpoint");
            const d=cp.payload.draft,prior=job.readParent() as any;
            const ch=job.directory.chapters.find(x=>x.key===cp.payload.chapterKey)!;
            const candidate={role:"script",domain:"N",sourceRef:plan.sourceRef,sourceSha:plan.sourceSha,approved:false,
                overall:prior?.overall??{story:"story",theme:"theme",arc:"arc",structure:"structure",reveal:"reveal"},
                chapters:[...(prior?.chapters??[]),...d.chapters],scenes:[...(prior?.scenes??[]),...d.scenes],events:prior?.events??[],reveal:prior?.reveal??[],gaps:prior?.gaps??[],analysis:prior?.analysis??[],
                coverage:{sourceLength:job.directory.sourceLength,targetChapters:[d.chapters[0].ref],chapters:[...(prior?.coverage.chapters??[]),{ref:d.chapters[0].ref,kind:ch.kind,range:{start:ch.start,end:ch.end},reads:cp.payload.reads.map(({start,end})=>({start,end})),dispositions:cp.payload.dispositions}]}};
            const impacts=prior?[{object:"N",action:"reviewed",reason:"global review",evidence:[{start:ch.start,end:ch.end}]}]:[];
            return {...result,payload:{stage:"T2",summary:"integrated",candidate,impacts}};
        }
        const cp=job.readCheckpoint("T2");if(cp.payload.stage!=="T2")throw Error("wrong checkpoint");
        const c=structuredClone(cp.payload.candidate),ch=c.chapters.at(-1)!,sc=c.scenes.at(-1)!;
        const prefix="New"+plan.targetKeys[0]+".";
        const doc=(ref:string,target:string)=>({ref,kind:"inference" as const,text:"短结论",evidence:sc.evidence,document:{status:"draft" as const,title:"功能",method:"scene_function" as const,scope:[{object:target}],dependencies:[],markdown:"# 功能\n依据与限制。"}});
        ch.functionRef=prefix+"A1";sc.functionRef=prefix+"A2";c.analysis.push(doc(ch.functionRef,ch.ref),doc(sc.functionRef,sc.ref));
        return {...result,payload:{stage:"T4",summary:"deepened",candidate:c,impacts:cp.payload.impacts}};
    }};
    service=new DirectorRuntime(join(root,"story"),scope,python,undefined,options);
    try{
        service.initialize();
        const s1=service.importScriptSource("第一章。");
        service.freezeScriptDirectory(s1.ref,s1.sha256,[{key:"C1",kind:"analytical",title:"第一章",start:0,end:s1.text.length}]);
        const run=(commandId:string,sourceSha:string,expectedKnowledge:string|null,targetThrough:number)=>service.startScriptStages({commandId,groupId:"fixture",model:"gpt-6-luna",sourceSha,expectedKnowledge,targetThrough,contractSha:"f".repeat(64),skills,baseConfigs,maxAttemptsPerStage:2});
        const r1=run("first",s1.sha256,null,1);
        const n1=await wait(async()=>{const s=service.snapshot();if(s.fault)throw Error(s.fault);return service.readScriptCandidate("N@1")??undefined;});
        assert.deepEqual(seen,["T0","T1-1","T2","T4"]);
        assert.equal(service.snapshot().tasks.filter(t=>t.status==="succeeded").length,4);
        assert.equal(n1.candidate.coverage?.chapters.length,1);
        assert.equal(n1.candidate.analysis.length,2);
        const oldDoc=n1.candidate.analysis[0].document!;assert.equal(oldDoc.status,"bound");
        const s2=service.appendScriptSource(s1.ref,s1.sha256,s1.text+"第二章。第三章。",[{key:"C2",kind:"analytical",title:"第二章",start:s1.text.length,end:s1.text.length+4},{key:"C3",kind:"analytical",title:"第三章",start:s1.text.length+4,end:s1.text.length+8}]);
        await service.stop();service=new DirectorRuntime(join(root,"story"),scope,python,undefined,options);
        assert.deepEqual(service.readScriptCandidate("N@1"),n1);
        assert.throws(()=>run("stale",s1.sha256,"N@1",2),/stale/);
        run("second",s2.sha256,"N@1",2);
        const n2=await wait(async()=>{const s=service.snapshot();if(s.fault)throw Error(s.fault);return service.readScriptCandidate("N@2")??undefined;});
        assert.equal(n2.candidate.sourceRef,"S@2");
        assert.equal(n2.candidate.coverage?.chapters.length,2);
        assert.equal(n2.candidate.coverage?.sourceLength,s2.text.length);
        assert.deepEqual(n2.candidate.chapters[0],n1.candidate.chapters[0]);
        assert.deepEqual(service.readScriptCandidate("N@1"),n1);
        if(oldDoc.status==="bound")assert.equal(service.readKnowledge(oldDoc.ref)?.sha256,oldDoc.sha256);
        assert.equal(service.snapshot().tasks.filter(t=>t.status==="succeeded").length,8);
    }finally{await service.stop();}
});
