import assert from "node:assert/strict";
import {test} from "node:test";
import {join,resolve as resolvePath} from "node:path";
import {readFileSync,writeFileSync,mkdtempSync,cpSync,rmSync,mkdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {randomBytes} from "node:crypto";
import {once} from "node:events";
import {pathToFileURL} from "node:url";
import {StoryRegistry} from "../../ai-director/src/director-domain/story-registry";
import {StoryReadView} from "../../ai-director/src/director-service/story-read-view";
import {createDirectorReadServer} from "../../ai-director/src/director-service/read-http";
import {hash,DomainStore} from "../../ai-director/src/director-domain/store";
import {createMemoryCollection,createMemoryStorage} from "./helpers/storage";
import {initializeStorage} from "../src/services/storage/runtime";
import type {PluginPackage} from "@infinite-canvas/shared/plugins";
initializeStorage(createMemoryStorage());
const {CanvasSession}=await import("../src/lib/canvas/canvas-session");
const {createCanvasStore}=await import("../src/stores/canvas/use-canvas-store");
const {activatePlugin,deactivatePlugin,getPluginContext,setPluginCanvas}=await import("../src/lib/plugins/runtime");
const {createCanvasTools}=await import("../src/lib/agent/canvas-tools");
const scope={projectId:"WAR44-WAIT",canvasId:"38Xg2QcxZcShSqoexOD2O",sceneId:"SC-WAIT-COURTYARD"};
const pluginId="canvas-lab-director";
const prefix="plugin_read_canvas-lab-director_";
const ev=process.env.DIRECTOR_RESUME_FIXTURE!;
const opts={scope,storyRoot:join(ev,"story"),registryRoot:join(ev,"registry"),resumeRoot:join(ev,"resume"),manifestSha:"a53b809f7b6bb1cb6f212417be6c8fedb7c0fbfab5bb98543d4bd517c947e481",python:"python3"};
test("actual prior Story copy and native Agent tools: scoped Director Skill, Resume, exact version, Gate and Take",async(t)=>{
    assert.ok(ev);
    const registry=new StoryRegistry(opts.registryRoot);registry.initialize();registry.register(scope.projectId,scope.canvasId);registry.bindAuthority(scope.projectId,scope.canvasId,opts.storyRoot);
    const before=hash(readFileSync(join(opts.storyRoot,"domain.sqlite")));
    const ro=new DomainStore(opts.storyRoot,{readOnly:true});
    assert.throws(()=>ro.createProject("foreign","other"),/readonly|read.only/i);
    assert.throws(()=>ro.blobs.put(Buffer.from("no write")),/read-only/);
    ro.close();
    const reader=new StoryReadView(opts);
    const token=randomBytes(32).toString("hex"),origin="http://canvas.localhost:17379";
    const server=createDirectorReadServer({token,origin,lookup:id=>id===scope.canvasId?reader:undefined,contextReader:(id,input)=>reader.context(id,input)});
    server.listen(0,"127.0.0.1");await once(server,"listening");
    const endpoint="http://127.0.0.1:"+(server.address() as {port:number}).port;
    const store=createCanvasStore(createMemoryCollection(),createMemoryCollection());
    await store.getState().load();
    const temp=store.getState().importProject({title:"等一下（只读测试）",nodes:[],connections:[]});
    await store.getState().flush(temp);
    const canvas={...store.getState().openProject(temp)!,id:scope.canvasId};
    store.setState({projects:[canvas]});
    const session=new CanvasSession({project:canvas,store:store.getState()});
    setPluginCanvas(session);
    t.after(async()=>{setPluginCanvas(null);await deactivatePlugin(pluginId);await session.close();server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));reader.close();assert.equal(hash(readFileSync(join(opts.storyRoot,"domain.sqlite"))),before);});
    const pkg:PluginPackage={name:"canvas-plugin-"+pluginId,version:"0.1.0",infiniteCanvas:{id:pluginId,name:"AI Director",client:"dist/client.js"}};
    const bundle=resolvePath("../../plugins/canvas-lab-director/dist/client.js");
    const old=URL.createObjectURL;URL.createObjectURL=()=>pathToFileURL(bundle).href+"?test="+randomBytes(8).toString("hex");
    try{await activatePlugin(pkg,readFileSync(bundle,"utf8"));}finally{URL.createObjectURL=old;}
    await getPluginContext(pluginId)!.storage.set("directorReadConnection",{endpoint,token});
    const tools=await createCanvasTools(scope.canvasId);
    const invoke=async(name:string,input:object)=>{
        const result=await tools[prefix+name].execute!(input,{toolCallId:"offline",messages:[]}) as any;
        return result;
    };
    const skillFiles=JSON.parse(readFileSync("../../plugins/canvas-lab-director/src/skills.json","utf8"));
    for(const [file,entry] of Object.entries(skillFiles) as [string,{sha256:string;markdown:string}][]){
        const v=await invoke("skill",{file});assert.equal(v.ok,true,JSON.stringify(v));
        assert.equal(v.result.sha256,entry.sha256);assert.equal(hash(v.result.markdown),entry.sha256);
    }
    assert.equal((await invoke("skill",{file:"../../outside"})).ok,false);
    console.log("SKILL_8_HASH_PASS");
    const inventory=await invoke("list",{history:true});
    assert.equal(inventory.ok,true,JSON.stringify(inventory));
    assert.equal(inventory.result.binding.storyShortId,"ST01");assert.equal(inventory.result.binding.sceneShortId,"SC01");
    assert.ok(inventory.result.items.some((x:any)=>x.ref.endsWith("TAKE02")));
    const resume=await invoke("context",{kind:"resume"});assert.equal(resume.ok,true,JSON.stringify(resume));
    console.log("RESUME_CHECKS",JSON.stringify(resume.result.result.checks));
    assert.equal(resume.result.result.stale,false);assert.equal(resume.result.result.status,"available");
    assert.equal(resume.result.result.checks.find((c:any)=>c.ref==="TAKE01").current,false);
    assert.equal(resume.result.result.request.activeRequest.status,"expected-next-task-not-confirmed-as-user-issued");
    assert.equal(resume.result.result.checks.length,7);
    const version=await invoke("context",{kind:"version",ref:"R2"});assert.equal(version.ok,true,JSON.stringify(version));assert.equal(version.result.result.sha256,"d8b8159b212f39d7bbcbe7c37cb18492923f625202eecb81f3923051eb134698");
    const gate=await invoke("context",{kind:"gate",ref:"R2"});assert.equal(gate.ok,true,JSON.stringify(gate));console.log("GATE",gate.result.result.gate);assert.equal(gate.result.result.gate.wholePlan,true);
    const a=await invoke("context",{kind:"take",ref:"TAKE01"}),b=await invoke("context",{kind:"take",ref:"TAKE02"});
    assert.equal(a.ok,true,JSON.stringify(a));assert.equal(b.ok,true,JSON.stringify(b));const x=a.result.result.take,y=b.result.result.take;
    console.log("TAKE_STATUS",JSON.stringify([x,y].map(t=>({available:t.available,applicable:t.applicable,selectable:t.selectable,choice:t.currentChoice,technical:t.technical?.verdict,director:t.director?.verdict}))));
    assert.equal(x.applicable,false);assert.equal(x.selectable,false);assert.equal(y.applicable,true);assert.equal(y.selectable,true);
    assert.equal(y.technical.verdict,"pass");assert.equal(y.director.verdict,"pass");
    assert.equal(a.result.result.choiceForThisTake,true);assert.equal(b.result.result.choiceForThisTake,false);
    const source=await invoke("context",{kind:"source",ref:"sources/I4e1-real-story-entry-20261201.md"});assert.equal(source.ok,true);assert.equal(hash(source.result.result.content),source.result.result.sha256);
    assert.equal((await invoke("context",{kind:"source",ref:"../../outside"})).ok,false);
    assert.equal((await invoke("context",{kind:"version",ref:"S02"})).ok,false);
    const request=(input:object)=>fetch(endpoint+"/director/read/context",{method:"POST",headers:{"content-type":"application/json","x-director-read-token":token},body:JSON.stringify(input)});
    assert.equal((await request({canvasId:"foreign",kind:"resume"})).status,404);
    assert.equal((await request({canvasId:scope.canvasId,kind:"resume",projectId:"foreign"})).status,409);
    console.log("ACTUAL_STORY_RESUME_PASS");
});


test("missing and stale Resume do not silently become current or authorized",()=>{
    const root=mkdtempSync(join(tmpdir(),"director-resume-negative-"));
    try{
        const missing=join(root,"missing");mkdirSync(missing);
        const a=new StoryReadView({...opts,resumeRoot:missing});
        try{assert.deepEqual(a.context(scope.canvasId,{kind:"resume"}),{status:"missing",provenance:"no Resume manifest; current work request is unknown; query Story only"});}finally{a.close();}
        const stale=join(root,"stale");cpSync(opts.resumeRoot,stale,{recursive:true});
        const rfile=join(stale,"request.json"),mfile=join(stale,"manifest.json");
        const r=JSON.parse(readFileSync(rfile,"utf8")),m=JSON.parse(readFileSync(mfile,"utf8"));
        r.basisRefs["R2"].versionId="obsolete";const body=JSON.stringify(r);
        writeFileSync(rfile,body);m.files["request.json"]={sha256:hash(body),bytes:Buffer.byteLength(body)};
        const manifest=JSON.stringify(m);writeFileSync(mfile,manifest);
        const b=new StoryReadView({...opts,resumeRoot:stale,manifestSha:hash(manifest)});
        try{const result=b.context(scope.canvasId,{kind:"resume"}) as any;
            assert.equal(result.status,"stale");assert.equal(result.checks.find((c:any)=>c.ref==="R2").stale,true);
            assert.throws(()=>b.context("foreign",{kind:"resume"}),/scope/);
            writeFileSync(rfile,body+" ");assert.throws(()=>b.context(scope.canvasId,{kind:"resume"}),/integrity/);
        }finally{b.close();}
        console.log("MISSING_STALE_TAMPER_SCOPE_PASS");
    }finally{rmSync(root,{recursive:true,force:true});}
});
