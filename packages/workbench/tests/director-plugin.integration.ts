import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join,resolve as resolvePath } from "node:path";
import {spawnSync} from "node:child_process";
import { once } from "node:events";
import {pathToFileURL} from "node:url";
import { randomBytes } from "node:crypto";
import type { PluginPackage } from "@infinite-canvas/shared/plugins";
import { createMemoryCollection,createMemoryStorage } from "./helpers/storage";
import { initializeStorage } from "../src/services/storage/runtime";
import { DirectorRuntime,preflightDirector } from "../../ai-director/src/director-service/runtime";
import { StoryRegistry } from "../../ai-director/src/director-domain/story-registry";
import { createDirectorReadServer } from "../../ai-director/src/director-service/read-http";

initializeStorage(createMemoryStorage());
const {CanvasSession}=await import("../src/lib/canvas/canvas-session");
const {createCanvasStore}=await import("../src/stores/canvas/use-canvas-store");
const {activatePlugin,deactivatePlugin,getPluginContext,setPluginCanvas}=await import("../src/lib/plugins/runtime");
const {createCanvasTools}=await import("../src/lib/agent/canvas-tools");
const {discoverAgentTools,callDiscoveredAgentTool}=await import("../src/lib/agent/plugin-tools");
import {TakeManagerStore} from "../../ai-director/src/director-domain/take-manager";
import {hash} from "../../ai-director/src/director-domain/store";
import {compileProfessional} from "../../ai-director/src/director-service/professional-compiler";
import {expectedOwner,terminalReceipt} from "../../ai-director/src/director-service/native-h3";
import type {TaskSpec} from "../../ai-director/src/director-domain/task-store";
import type {RoleBinding} from "../../ai-director/src/director-domain/authorized-store";
const pluginId="canvas-lab-director";
const list="plugin_read_canvas-lab-director_list",resolve="plugin_read_canvas-lab-director_resolve",inspect="plugin_read_canvas-lab-director_inspect";
const source=readFileSync("../../plugins/canvas-lab-director/dist/client.js","utf8");
const raw=readFileSync("../../packages/ai-director/director-contract/war35/cross-shot-once.example.v0.1.0.json","utf8");


async function seedHistoricalTake(root:string,p:string,c:string,scene:string){
    const fixtures=process.env.DIRECTOR_TEST_FIXTURES!,runner=process.env.DIRECTOR_TEST_RUNNER!;
    assert.ok(fixtures&&runner);
    const evidence=join(fixtures,"docs/validation/WAR-44/I3b3a-evidence");
    const python=process.env.WAR35_PYTHON||"python3";
    const u={},rv={},res={},leaseId="12345678-1234-4123-8123-123456789abc";
    let expected="",live=true;
    const bindings:RoleBinding[]=[
        {role:"compiler",executor:"h3-compiler-offline",policy:"local",targetKind:"segment",resultKind:"segment"},
        {role:"h3",executor:"h3-native",policy:"gpu",targetKind:"take",resultKind:"take",resource:"gpu:0"}
    ];
    const store=new TakeManagerStore(root,{user:u,reviewer:rv,resource:res},preflightDirector(python),{bindings,realResource:{verify:l=>live&&l.id===leaseId&&l.owner===expected&&l.resource==="gpu:0"}});
    try{
        store.createObject(p,c,"take-controlled","take","segment-main");
        const plan=store.savePlan(u,{projectId:p,canvasId:c,objectId:scene,commandId:"controlled-plan",expectedParent:null,content:Buffer.from(raw)});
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
        const bytes=compileProfessional(root,python,{script:runner,sha256:hash(readFileSync(runner))},handoffSha,Buffer.from(raw),ca.requestSha);
        assert.equal(store.recordAdapterReceipt(res,{...ca,outcome:"success",externalId:"controlled-compile",evidence:"actual offline compiler, controlled test",content:bytes}),"recorded");
        const segment=store.current(p,"segment-main")!,sha=hash(bytes);
        const taskId=task("generate",{key:"Generate",role:"h3",executor:"h3-native",targetId:"take-controlled",expectedParent:null,policy:"gpu",parameters:JSON.stringify({kind:"native-h3/1",segmentSha256:sha}),inputs:[pr,segment],dependencies:[],dependencyMode:"exact",gateSceneId:scene,resultKind:"take"});
        expected=expectedOwner(taskId);
        const manifestSha=store.previewManifest(p,taskId).manifestSha;
        store.approveBatch(u,p,c,taskId,"controlled-owner",{batchId:"controlled-batch",manifestSha,maxAttempts:1,retryAllowed:false,releaseNotAccepted:false});
        store.grantRealLease(res,p,taskId,{id:leaseId,owner:expected,resource:"gpu:0",expiresAt:Date.now()+600000,manifestSha});
        const a=store.claim(p,taskId)!;assert.ok(a);const request=store.beginSend(a)!;assert.ok(request);
        const workerRoot=mkdtempSync("/tmp/war44-native-integration-"); const run=join(workerRoot,"run");mkdirSync(run);
        writeFileSync(join(run,"context.json"),JSON.stringify({attemptId:a.attemptId,requestSha:a.requestSha,request,segmentSha:sha,segment:bytes.toString(),leaseId,owner:expected}));
        const py=spawnSync(python,["-B",resolvePath("../../packages/ai-director/director-contract/test_native_h3.py"),"--controlled-integration",run],{encoding:"utf8",timeout:30000});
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
        assert.equal(store.takeViews(p).find(x=>x.attemptId===a.attemptId)?.currentChoice?.applicable,true);rmSync(workerRoot,{recursive:true,force:true});
    }finally{store.close();}
}

test("actual built SDK plugin and native agent read only the registered SQLite Story",async(t)=>{
    const store=createCanvasStore(createMemoryCollection(),createMemoryCollection());
    await store.getState().load();
    const id=store.getState().importProject({nodes:[],connections:[]});
    const other=store.getState().importProject({nodes:[],connections:[]});
    await Promise.all([store.getState().flush(id),store.getState().flush(other)]);
    const session=new CanvasSession({project:store.getState().openProject(id)!,store:store.getState()});
    const unbound=new CanvasSession({project:store.getState().openProject(other)!,store:store.getState()});
    setPluginCanvas(session);
    const root=mkdtempSync(join(tmpdir(),"war169-sdk-")),story=join(root,"story"),workspace=join(root,"registry");
    mkdirSync(story);mkdirSync(workspace);
    const scope={projectId:"director-isolated-story",canvasId:id,sceneId:"SC-RIVER"};
    const registry=new StoryRegistry(workspace);registry.initialize();registry.register(scope.projectId,id);registry.bindAuthority(scope.projectId,id,story);
    let runtime=new DirectorRuntime(story,scope,process.env.WAR35_PYTHON||"python3",undefined,{storyWorkspace:workspace});
    runtime.initialize();await runtime.stop();
    await seedHistoricalTake(story,scope.projectId,scope.canvasId,scope.sceneId);
    runtime=new DirectorRuntime(story,scope,process.env.WAR35_PYTHON||"python3",undefined,{storyWorkspace:workspace});
    const before=runtime.snapshot(),dbBefore=readFileSync(join(story,"domain.sqlite"));
    const token=randomBytes(32).toString("hex"),origin="http://canvas.localhost:17379";
    let calls=0;
    const owner=randomBytes(32).toString("hex"),reviewer=randomBytes(32).toString("hex");
    const server=createDirectorReadServer({token,origin,lookup:canvasId=>{calls++;return canvasId===id?runtime:undefined;},operator:{owner,reviewer,lookup:canvasId=>canvasId===id?runtime:undefined}});
    server.listen(0,"127.0.0.1");await once(server,"listening");
    const endpoint="http://127.0.0.1:"+(server.address() as {port:number}).port;
    t.after(async()=>{setPluginCanvas(null);await deactivatePlugin(pluginId);await Promise.all([session.close(),unbound.close()]);server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await runtime.stop();rmSync(root,{recursive:true,force:true});});
    const pkg:PluginPackage={name:"canvas-plugin-"+pluginId,version:"0.1.0",infiniteCanvas:{id:pluginId,name:"AI Director",client:"dist/client.js"}};
    const old=URL.createObjectURL;
    URL.createObjectURL=()=>pathToFileURL(resolvePath("../../plugins/canvas-lab-director/dist/client.js")).href+"?test="+randomBytes(8).toString("hex");
    try{await activatePlugin(pkg,source);}finally{URL.createObjectURL=old;}
    const ctx=getPluginContext(pluginId)!;
    await ctx.storage.set("directorReadConnection",{endpoint,token});
    const tools=await createCanvasTools(id);
    assert.ok(tools.canvas_get_state);
    const discovered=await discoverAgentTools(id);
    assert.deepEqual(discovered.filter(x=>x.descriptor.name.includes(pluginId)).map(x=>x.descriptor.name).sort(),[list,resolve,inspect,"plugin_read_canvas-lab-director_skill","plugin_read_canvas-lab-director_context"].sort());
    assert.ok(discovered.filter(x=>x.descriptor.name.includes(pluginId)).every(x=>x.descriptor.readOnly));
    const invoke=async(name:string,input:object,signal?:AbortSignal)=>tools[name].execute!(input,{toolCallId:"offline",messages:[],abortSignal:signal}) as Promise<any>;
    const all=await invoke(list,{});
    assert.equal(all.ok,true,JSON.stringify(all));
    assert.equal(all.result.binding.storyShortId,"ST01");
    assert.equal(all.result.binding.sceneShortId,"SC01");
    assert.ok(all.result.items.some((x:any)=>x.ref==="ST01/SC01/S01"));
    assert.ok(all.result.items.some((x:any)=>x.ref==="ST01/SC01/S02"));
    const shots=await invoke(list,{kind:"shot",history:true,limit:1});
    assert.equal(shots.ok,true);assert.equal(shots.result.items.length,1);assert.equal(shots.result.nextOffset,1);
    const exact=await invoke(resolve,{ref:"ST01/SC01/S02.V1",expected:"shot"});
    assert.equal(exact.ok,true,JSON.stringify(exact));assert.equal(exact.result.identity.versionShortId,"S02.V1");
    const viewed=await invoke(inspect,{ref:"ST01/SC01/S02.V1"});
    assert.equal(viewed.ok,true,JSON.stringify(viewed));assert.equal(viewed.result.identity.versionId,exact.result.identity.versionId);
    assert.equal(viewed.result.authorityGranted,false);
    assert.ok(viewed.result.details.contentSummary);
    const takes=await invoke(list,{kind:"take"});assert.equal(takes.ok,true);assert.equal(takes.result.total,1);
    const takeRef=takes.result.items[0].ref;assert.match(takeRef,/TAKE01$/);
    const take=await invoke(inspect,{ref:takeRef,expected:"take"});assert.equal(take.ok,true,JSON.stringify(take));
    assert.equal(take.result.identity.kind,"take");assert.equal(take.result.details.assessments.length,2);
    assert.ok(take.result.details.choices.some((x:any)=>x.verdict==="selected"&&x.current_choice===1));
    const d=discovered.find(x=>x.descriptor.name===resolve)!.descriptor;
    const external=await callDiscoveredAgentTool(resolve,{binding:d.binding,input:{ref:"ST01"}},id) as any;
    assert.equal(external.identity.kind,"story");
    const count=calls;
    assert.equal((await invoke(list,{canvasId:other})).ok,false);
    assert.equal(calls,count);
    const controller=new AbortController();controller.abort();
    assert.equal((await invoke(list,{},controller.signal)).ok,false);assert.equal(calls,count);
    const request=(path:string,body:object,headers:Record<string,string>={})=>fetch(endpoint+path,{method:"POST",headers:{"content-type":"application/json","x-director-read-token":token,...headers},body:JSON.stringify(body)});
    assert.equal((await request("/director/read/list",{canvasId:id},{"x-director-read-token":"bad"})).status,401);
    assert.equal((await request("/director/read/list",{canvasId:id},{origin:"http://other.invalid"})).status,403);
    assert.equal((await request("/director/read/list",{canvasId:id,projectId:"foreign"})).status,409);
    assert.equal((await request("/director/read/list",{canvasId:other})).status,404);
    assert.equal((await request("/director/initialize",{canvasId:id})).status,404);
    const cors=await fetch(endpoint+"/director/read/list",{method:"OPTIONS",headers:{origin}});
    assert.equal(cors.status,204);assert.equal(cors.headers.get("access-control-allow-origin"),origin);
    // Hold the real HTTP response to exercise stale in-flight delivery after switching projects.
    const originalFetch=globalThis.fetch;
    let arrived=Promise.withResolvers<void>(),release=Promise.withResolvers<void>();
    let observed:AbortSignal|undefined;
    globalThis.fetch=async (input,init)=>{
        const response=await originalFetch(input,init);
        if(String(input).startsWith(endpoint+"/director/read/")){
            observed=init?.signal??undefined;arrived.resolve();await release.promise;
        }
        return response;
    };
    try{
        const pending=invoke(list,{});
        await arrived.promise;
        setPluginCanvas(unbound);
        assert.equal(observed?.aborted,true);
        release.resolve();
        assert.equal((await pending).ok,false);
    }finally{release.resolve();globalThis.fetch=originalFetch;}
    assert.equal((await invoke(list,{})).ok,false);
    const next=await createCanvasTools(other);
    const notBound=await next[list].execute!({},{toolCallId:"offline",messages:[]}) as any;
    assert.equal(notBound.ok,false);
    assert.throws(()=>callDiscoveredAgentTool(resolve,{binding:d.binding,input:{ref:"ST01"}},other));
    assert.deepEqual(runtime.snapshot().objects,before.objects);
    assert.deepEqual(runtime.snapshot().attempts,before.attempts);
    assert.deepEqual(runtime.snapshot().publications,before.publications);
    assert.deepEqual(readFileSync(join(story,"domain.sqlite")),dbBefore);
    // Existing business operations only, in the isolated fixture after all read-only assertions.
    const attemptId=take.result.identity.attemptId,sha256=take.result.identity.sha256;
    const takeMedia={canvasId:id,attemptId,sha256};
    const mediaResponse=await request("/director/operator/take/media",takeMedia);
    assert.equal(mediaResponse.status,200);assert.equal(mediaResponse.headers.get("content-type"),"video/mp4");
    assert.equal(hash(Buffer.from(await mediaResponse.arrayBuffer())),sha256);
    assert.equal((await request("/director/operator/take/media",{...takeMedia,sha256:"0".repeat(64)})).status,409);
    const reviewBody={...takeMedia,commandId:"controlled-review-take",verdict:"pass",notes:"controlled test only, no real director judgment"};
    assert.equal((await request("/director/operator/take/director",reviewBody,{"x-director-authority":owner})).status,403);
    assert.equal((await request("/director/operator/take/director",reviewBody,{"x-director-authority":reviewer})).status,200);
    assert.equal((await request("/director/operator/take/technical",takeMedia,{"x-director-authority":owner})).status,200);
    const select={...takeMedia,commandId:"reselect",expectedChoice:"controlled-choice",verdict:"selected"};
    assert.equal((await request("/director/operator/take/choice",select)).status,403);
    assert.equal((await request("/director/operator/take/choice",{...select,expectedChoice:null},{"x-director-authority":owner})).status,409);
    const chosen=await request("/director/operator/take/choice",select,{"x-director-authority":owner});
    assert.equal(chosen.status,200,await chosen.text());
    assert.equal(runtime.snapshot().takes.find(x=>x.attemptId===attemptId)?.currentChoice?.commandId,"reselect");
});
