import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, writeFile, rm, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { h3PromptSections, telaWorkflowId, nativeWorkflowOptions } from "@infinite-canvas/shared/local-workflow";
import { FsStorage } from "../storage/fs-storage.js";
import { startLocalServer } from "../index.js";
import { telaCatalog, telaNativeRequest, telaRevision } from "./tela-catalog.js";
import type { TelaDriver } from "./tela-tasks.js";
const prompt=h3PromptSections.map((s,i)=>s+": "+(i===0?"<Picture 1> <Picture 2>":"test")).join("\n");
const request={entryPoint:"native" as const,workflowId:telaWorkflowId,revision:telaRevision,parameters:{prompt,frames:124,mode:"direct",text:"int8",seed:1},inputs:["b","a"].map(key=>({role:"reference",kind:"image" as const,collection:"images" as const,key}))};
const target={page:"canvas" as const,projectId:"project",nodeId:"video"};
test("Tela native model directory and strict ordered request conversion",()=>{
    const catalog=telaCatalog();
    assert.equal(nativeWorkflowOptions(catalog,"video")[0].id,telaWorkflowId);
    assert.equal(nativeWorkflowOptions(catalog,"image").length,0);
    assert.deepEqual(telaNativeRequest(request).refs,["b","a"]);
    const vertical=telaNativeRequest({...request,parameters:{...request.parameters,size:"736x1344",frames:141}});
    assert.equal(vertical.size,"736x1344");
    assert.equal(vertical.frames,141);
    assert.equal(telaNativeRequest({...request,parameters:{...request.parameters,size:"1280x736",frames:141}}).size,"1280x736");
    assert.throws(()=>telaNativeRequest({...request,parameters:{...request.parameters,size:"1280x720",frames:141}}));
    assert.throws(()=>telaNativeRequest({...request,parameters:{...request.parameters,size:"736x1344",frames:362}}));
    assert.throws(()=>telaNativeRequest({...request,parameters:{...request.parameters,size:"1536x1536"}}));
    assert.throws(()=>telaNativeRequest({...request,revision:"stale"}));
    assert.throws(()=>telaNativeRequest({...request,parameters:{...request.parameters,mode:"window"}}));
    assert.equal(telaNativeRequest({...request,parameters:{...request.parameters,prompt:"Natural language prompt"}}).prompt,"Natural language prompt");
    assert.throws(()=>telaNativeRequest({...request,parameters:{...request.parameters,prompt:" "}}));
    assert.throws(()=>telaNativeRequest({...request,parameters:{...request.parameters,output:"/tmp/other"}}));
});
test("native HTTP catalog, task submission, asset and real cancellation contract with mock driver",async t=>{
    const dir=await mkdtemp(join(tmpdir(),"tela-native-http-"));
    const workspace=join(dir,"workspace"),web=join(dir,"web"),fixture=join(dir,"fixture.mp4");
    await mkdir(web);await writeFile(join(web,"index.html"),"<html></html>");
    await promisify(execFile)("ffmpeg",["-v","error","-f","lavfi","-i","color=size=1024x576:rate=24","-f","lavfi","-i","anullsrc=r=32000:cl=stereo","-frames:v","124","-t","5.1667","-c:v","libx264","-threads","2","-pix_fmt","yuv420p","-c:a","aac",fixture]);
    const storage=await FsStorage.open(workspace);
    for(const key of ["a","b"])await storage.saveAsset("images",key,Readable.from(Buffer.from(key)),"image/png","models");
    await storage.close();
    let calls=0;
    let started=Promise.withResolvers<void>();
    const driver:TelaDriver=async (_profile,input,signal,report)=>{
        calls++;
        assert.equal(input.frames,124);
        report({phase:"sampling"});
        if(calls===2){
            started.resolve();
            await new Promise<void>((resolve)=>{if(signal.aborted)resolve();else signal.addEventListener("abort",()=>resolve(),{once:true});});
            throw new (await import("@infinite-canvas/shared/model-http")).ModelExecutionError("MODEL_TASK_CANCELLED");
        }
        await copyFile(fixture,input.out);return {out:input.out,width:1024,height:576,frames:124};
    };
    const host=await startLocalServer({dataDirectory:workspace,web:{directory:web},port:0,skipThirdPartyPlugins:true,tela:{driver,canCancel:true}});
    t.after(async()=>{await host.close();await rm(dir,{recursive:true,force:true});});
    const get=(path:string)=>fetch(host.url+path,{signal:AbortSignal.timeout(5000)});
    const post=(path:string,body?:unknown)=>fetch(host.url+path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body??{}),signal:AbortSignal.timeout(5000)});
    const catalog=await (await get("/api/models/local-workflow/catalog")).json();
    assert.equal(catalog.catalog[0].id,telaWorkflowId);
    const invalid=await post("/api/models/local-workflow/task",{taskId:"bad",request:{...request,revision:"wrong"},target});
    assert.equal(invalid.status,400);assert.equal((await invalid.json()).admitted,false);
    assert.equal(calls,0);
    const submit=(taskId:string)=>post("/api/models/local-workflow/task",{taskId,request,target});
    const res=await submit("ok");assert.equal(res.status,202);
    let snapshot:any;
    for(let i=0;i<250;i++){
        snapshot=await (await get("/api/models/task/ok")).json();
        if(snapshot.status!=="running")break;
        await new Promise(r=>setTimeout(r,20));
    }
    assert.equal(snapshot.status,"completed");assert.equal(snapshot.model,telaWorkflowId);
    assert.match(snapshot.result.key,/^tela-[0-9a-f]{48}$/);
    const media=await get("/api/assets/media/"+snapshot.result.key);
    assert.equal(media.status,200);assert.equal(media.headers.get("content-type"),"video/mp4");
    assert.ok((await media.arrayBuffer()).byteLength>0);
    assert.equal((await submit("ok")).status,202);assert.equal(calls,1);
    assert.equal((await submit("cancel")).status,202);await started.promise;
    const busy=await submit("busy");assert.equal(busy.status,409);assert.equal((await busy.json()).admitted,false);assert.equal(calls,2);
    const cancel=await post("/api/models/task/cancel/cancel");
    assert.equal(cancel.status,204);
    assert.equal((await (await get("/api/models/task/cancel")).json()).status,"cancelled");
});

test("both native catalogs remain visible and share one admission slot across backends",async t=>{
    const dir=await mkdtemp(join(tmpdir(),"dual-native-http-")),workspace=join(dir,"workspace"),web=join(dir,"web");
    await mkdir(web);await writeFile(join(web,"index.html"),"<html></html>");
    const entered=Promise.withResolvers<void>(),finish=Promise.withResolvers<void>();
    let activation=0;
    const descriptors=[
        {...telaCatalog().catalog[0],id:"h3-fast-v1",nativeGeneration:{enabled:true,kind:"video",label:"H3 PDD8"},resourceState:"unknown",startable:true},
        {...telaCatalog().catalog[0],id:"image-qwen21:t2i",nativeGeneration:{enabled:true,kind:"image",label:"Qwen Image 2.1"},output:{kind:"image",nodeId:"1",field:"images"},resourceState:"unknown",startable:true}
    ];
    const host=await startLocalServer({dataDirectory:workspace,web:{directory:web},port:0,skipThirdPartyPlugins:true,tela:{driver:async()=>{throw Error("must not dispatch")},canCancel:true},localWorkflows:{
        baseUrl:"http://127.0.0.1:1",journalDirectory:join(dir,"journal"),
        provider:{submissionContractFor:async()=>null} as any,
        catalog:async()=>descriptors,activate:async()=>{activation++;entered.resolve();await finish.promise;throw Error("mock admission stop")},
        resolve:async()=>{throw Error("must not resolve")}
    }});
    t.after(async()=>{finish.resolve();await host.close();await rm(dir,{recursive:true,force:true});});
    const catalog=await (await fetch(host.url+"/api/models/local-workflow/catalog")).json();
    assert.deepEqual(nativeWorkflowOptions(catalog,"video").map(d=>d.id),["h3-fast-v1",telaWorkflowId]);
    assert.deepEqual(nativeWorkflowOptions(catalog,"image").map(d=>d.id),["image-qwen21:t2i"]);
    assert.equal(activation,0);
    const post=(taskId:string,req:unknown)=>fetch(host.url+"/api/models/local-workflow/task",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({taskId,request:req,target})});
    const comfy=post("comfy",{...request,workflowId:"h3-fast-v1"});
    await entered.promise;
    try{
        const rejected=await post("tela-busy",request);
        assert.equal(rejected.status,409);assert.equal((await rejected.json()).admitted,false);
        assert.equal(activation,1);
    }finally{finish.resolve();}
    assert.equal((await comfy).status,400);
});

test("Tela v4 supports zero refs, independent video/audio ordinals and rejects mismatches",()=>{
    const v={role:"video",kind:"video" as const,collection:"media" as const,key:"clip"};
    const a={role:"audio",kind:"audio" as const,collection:"media" as const,key:"voice"};
    const plain=prompt.replace("<Picture 1> <Picture 2>","a garden");
    const mixed={...request,parameters:{...request.parameters,prompt:prompt+" <Video 1> <Audio 1>"},inputs:[...request.inputs,v,a]};
    const parsed=telaNativeRequest(mixed);
    assert.deepEqual(parsed.refs,["b","a"]);assert.equal(parsed.video,"clip");assert.equal(parsed.audioRef,"voice");assert.equal(parsed.audio,"auto");
    assert.deepEqual(telaNativeRequest({...request,parameters:{...request.parameters,prompt:plain},inputs:[]}).refs,[]);
    assert.throws(()=>telaNativeRequest({...mixed,inputs:[...mixed.inputs,v]}));
    assert.throws(()=>telaNativeRequest({...mixed,inputs:[...mixed.inputs,a]}));
    assert.throws(()=>telaNativeRequest({...mixed,inputs:[...request.inputs,v]})); // explicit missing audio ordinal
    assert.equal(telaNativeRequest({...mixed,parameters:{...mixed.parameters,prompt:"Use the supplied visual and audio references"}}).video,"clip");
    assert.throws(()=>telaNativeRequest({...mixed,parameters:{...mixed.parameters,audio:"generate"}}));
    assert.throws(()=>telaNativeRequest({...request,parameters:{...request.parameters,audio:"forced"}}));
    assert.throws(()=>telaNativeRequest({...mixed,inputs:[...request.inputs,{...v,collection:"images"},a]}));
});
