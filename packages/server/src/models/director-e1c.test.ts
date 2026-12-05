import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash,randomUUID} from "node:crypto";
import {createServer,type Server} from "node:http";
import {once} from "node:events";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import express from "express";
import {FsStorage} from "../storage/fs-storage.js";
import {DirectorTextRuns,professionalMainThreadId} from "./director-text.js";
import {mountDirectorText} from "../server/director-text.js";
import {DirectorRuntime} from "../../../ai-director/src/director-service/runtime.js";
import {nativeTextExecutor} from "../../../ai-director/src/director-service/professional-text.js";
import {createDirectorReadServer} from "../../../ai-director/src/director-service/read-http.js";
import type {ArchiveThread} from "@infinite-canvas/shared/chat";
const sha=(s:string)=>createHash("sha256").update(s).digest("hex");
async function listen(s:Server){s.listen(0,"127.0.0.1");await once(s,"listening");return "http://127.0.0.1:"+(s.address() as {port:number}).port;}
async function close(s:Server){s.closeAllConnections();await new Promise<void>(r=>s.close(()=>r()));}
async function until<T>(read:()=>Promise<T|undefined>){for(let i=0;i<300;i++){const r=await read();if(r!==undefined)return r;await new Promise(r=>setTimeout(r,25));}throw Error("fixture timeout");}
test("E1c real ToolLoop → native archive → HTTP adapter → SQLite Coordinator; local interactive revision and deferred projection",async()=>{
    const root=await mkdtemp(join(tmpdir(),"war170-e1c-"));
    const storage=await FsStorage.open(join(root,"host"));
    const canvasId="fixture-canvas",projectId="fixture-story",groupId="fixture",text="甲说你好。";
    const scope={projectId,canvasId,sceneId:"fixture-scene"};
    const candidate={role:"script",domain:"N",sourceRef:"S@1",sourceSha:sha(text),approved:false,
        overall:{story:"fixture",theme:"fixture",arc:"fixture",structure:"fixture",reveal:"fixture"},
        chapters:[{ref:"NewC1",title:"fixture",function:"fixture",scenes:["NewS1"]}],
        scenes:[{ref:"NewS1",chapter:"NewC1",title:"fixture",location:"fixture",seconds:10,goal:"fixture",conflict:"fixture",turn:"fixture",inState:"fixture",outState:"fixture",continuity:"fixture",evidence:[{quote:text,start:0,end:text.length}]}],
        events:[{ref:"NewE1",kind:"fact",text:"fixture",scene:"NewS1",causes:[],evidence:[{quote:text,start:0,end:text.length}]}],reveal:[],gaps:[],analysis:[]};
    let phase:"formal"|"missing"|"revision"|"noop"|"markdown"|"side"|"stop"|"resume"="formal",step=0,requests=0,connected=false;
    let runs:DirectorTextRuns|undefined,service:DirectorRuntime|undefined;
    const presentCalls:unknown[]=[];
    const payloads:any[]=[];
    const model=createServer(async(req,res)=>{
        const chunks=[];for await(const c of req)chunks.push(c);
        const payload=JSON.parse(Buffer.concat(chunks).toString());payloads.push(payload);
        const seq=++requests,index=step++;
        let name:string|undefined,args:unknown;
        if(phase==="formal"){
            if(index===0){name="script_skill";args={file:"SKILL.md"};}
            if(index===1){name="script_source";args={ref:"S@1"};}
            if(index===2||index===3){name="script_candidate_stage";args={candidate:(({role,domain,sourceRef,sourceSha,approved,...body})=>body)(candidate)};}
        }else if((phase==="revision"||phase==="noop")&&index===0){
            name="script_candidate_revise";args={expectedKnowledge:phase==="noop"?"N@2":"N@1",patches:[{kind:"overall",changes:{theme:"revised"}}]};
        }
        if(phase==="markdown"){
            if(index===0){name="knowledge_catalog";args={};}
            if(index===1){name="knowledge_read";args={ref:"N@2"};}
            if(index===2||index===3){name="knowledge_document_save";args={documentId:"MD-New",expectedParent:null,title:"note",markdown:"# Revision note",sources:[{ref:"S@1"}],status:"working"};}
            if(index===4){name="knowledge_read";args={ref:"MD-1@1"};}
        }
        if(phase==="stop")await new Promise(r=>setTimeout(r,600));
        if(phase==="resume"&&index===0){name="script_candidate_stage";args={candidate:(({role,domain,sourceRef,sourceSha,approved,...body})=>body)(candidate)};}
        res.writeHead(200,{"content-type":"text/event-stream","cache-control":"no-cache"});
        const send=(event:object)=>res.write("data: "+JSON.stringify(event)+"\n\n");
        send({type:"response.created",response:{id:"resp_"+seq,created_at:Math.floor(Date.now()/1000),model:"gpt-6-luna"}});
        if(name){
            const encoded=JSON.stringify(args),item={type:"function_call",id:"fc_"+seq,call_id:"call_"+seq,name,namespace:"canvas_1",arguments:""};
            send({type:"response.output_item.added",output_index:0,item});
            send({type:"response.function_call_arguments.delta",item_id:item.id,output_index:0,delta:encoded});
            send({type:"response.function_call_arguments.done",item_id:item.id,output_index:0,arguments:encoded});
            send({type:"response.output_item.done",output_index:0,item:{...item,arguments:encoded,status:"completed"}});
        }else{
            const item={type:"message",id:"msg_"+seq};
            send({type:"response.output_item.added",output_index:0,item});
            send({type:"response.output_text.delta",item_id:item.id,output_index:0,delta:phase==="missing"?JSON.stringify(candidate):"已完成本轮工作，请核对工具回执。"});
            send({type:"response.output_item.done",output_index:0,item});
        }
        send({type:"response.completed",response:{usage:{input_tokens:17,output_tokens:4,total_tokens:21,input_tokens_details:{cached_tokens:0},output_tokens_details:{reasoning_tokens:0}}}});
        res.end();
    });
    const app=express();app.use(express.json({limit:"4mb"}));
    const host=createServer(app);
    const domain=createDirectorReadServer({token:"",localPersonal:true,origin:"http://canvas.localhost",lookup:id=>id===canvasId?service:undefined,operator:{owner:"",reviewer:"",lookup:id=>id===canvasId?service:undefined}});
    try{
        const modelUrl=await listen(model),hostUrl=await listen(host),domainUrl=await listen(domain);
        const now=new Date().toISOString();
        await storage.save("projects",canvasId,{id:canvasId,schemaVersion:1,title:"fixture",createdAt:now,updatedAt:now,nodes:[],connections:[]},"test");
        await storage.save("privateChannels","channels",[{id:"fixture",name:"fixture",baseUrl:modelUrl,groups:[{id:groupId,name:"fixture",apiKey:"fixture",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]}],"test");
        const markdown="fixture script skill";
        runs=new DirectorTextRuns(storage,{script:{markdown,sha256:sha(markdown)}},{directorEndpoint:domainUrl,session:{hasProject:()=>connected,callProjectPluginTool:async(id:string,name:string,input:unknown)=>{assert.equal(id,canvasId);assert.equal(name,"plugin_call_canvas-lab-director_script_present");presentCalls.push(input);return {status:"presented",ref:(input as any).ref,ops:1};}} as any});
        await runs.ready;mountDirectorText(app,runs);
        app.get("/api/storage/chats/:id",async(req,res)=>{res.json(await storage.read("chats",req.params.id));});
        service=new DirectorRuntime(join(root,"story"),scope,"python3",undefined,{professionalText:nativeTextExecutor(hostUrl)});
        service.initialize();const source=service.importScriptSource(text);
        const cmd={commandId:"formal",groupId,model:"gpt-6-luna" as const,sourceSha:source.sha256,expectedKnowledge:null};
        const job=service.startScriptAnalysis(cmd);
        const committed=await until(async()=>{const snap=service!.snapshot();if(snap.fault)throw Error(snap.fault);const r=service!.scriptReceipt(String(job.tasks[0].id));if(r.status==="failed")throw Error(JSON.stringify(await runs!.read(canvasId,professionalMainThreadId(canvasId,"script"))));return r.status==="committed"?r:undefined;});
        assert.equal(committed.ref,"N@1");
        assert.equal(service.readScriptCandidate("N@1")?.candidate.chapters[0].ref,"CH1");
        assert.equal(service.readScriptCandidate("N@1")?.candidate.scenes[0].ref,"SC1");
        assert.equal(service.readScriptCandidate("N@1")?.candidate.events[0].ref,"EV1");
        assert.equal(service.readScriptCandidate("N@2"),null);
        assert.equal(service.startScriptAnalysis(cmd).tasks[0].id,job.tasks[0].id);
        const threadId=professionalMainThreadId(canvasId,"script");
        const archived=(await storage.read<ArchiveThread>("chats",threadId))!.value!;
        assert.match(archived.items.at(-1)!.text,/核对工具回执/);
        assert.equal(archived.items.filter(i=>i.toolName==="script_candidate_stage").length,2);
        assert.match((await runs.listAgents(canvasId))[0].activity!,/已保存 N@1.*待呈现/);
        assert.equal(presentCalls.length,0);
        connected=true;
        await runs.listAgents(canvasId);
        await until(async()=>/已呈现/.test((await runs!.listAgents(canvasId))[0].activity!)?true:undefined);
        assert.equal(presentCalls.length,1);
        const countAfterFormal=requests;
        await runs.listAgents(canvasId);assert.equal(requests,countAfterFormal);assert.equal(presentCalls.length,1);
        phase="revision";step=0;
        await runs.chat({projectId:canvasId,threadId,prompt:"请修改主题并保存新的 N 版本。"});
        await until(async()=>{const r=await runs!.read(canvasId,threadId);if(r.status==="failed")throw Error(r.error);return r.status==="completed"?r:undefined;});
        assert.equal(service.readScriptCandidate("N@2")?.candidate.overall.theme,"revised");
        assert.equal(requests-countAfterFormal,2);
        assert.match((await runs.listAgents(canvasId))[0].activity!,/已保存 N@2/);
        await until(async()=>{await runs!.listAgents(canvasId);return presentCalls.some(x=>(x as any).ref==="N@2")?true:undefined;});
        phase="noop";step=0;
        const countBeforeNoop=requests;
        await assert.rejects(runs.chat({projectId:canvasId,threadId,prompt:"@N@2:SC999 核对"}),/REFERENCE_UNAVAILABLE/);
        assert.equal(requests,countBeforeNoop);
        await runs.chat({projectId:canvasId,threadId,prompt:"@N@1:SC1 主题无需变化，核对后保存。"});
        await until(async()=>{const r=await runs!.read(canvasId,threadId);if(r.status==="failed")throw Error(r.error);return r.status==="completed"?r:undefined;});
        assert.equal(service.readScriptCandidate("N@3"),null);
        assert.match(JSON.stringify((await storage.read<ArchiveThread>("chats",threadId))!.value!.items.at(-2)),/unchanged/);
        phase="markdown";step=0;
        await runs.chat({projectId:canvasId,threadId,prompt:"请读目录及 N@2，保存专业 Markdown 笔记。"});
        await until(async()=>{const r=await runs!.read(canvasId,threadId);if(r.status==="failed")throw Error(r.error);return r.status==="completed"?r:undefined;});
        assert.equal(service.readKnowledge("MD-1@1")?.body,"# Revision note");
        assert.equal(service.readKnowledge("MD-1@2"),null);
        await until(async()=>{await runs!.listAgents(canvasId);return presentCalls.some(x=>(x as any).ref==="MD-1@1")?true:undefined;});
        assert.deepEqual(presentCalls.map(x=>(x as any).ref),["N@1","N@2","MD-1@1"]);
        phase="side";step=0;
        const branch=await runs.spawn({projectId:canvasId,role:"script",parentThreadId:threadId});
        await runs.chat({projectId:canvasId,threadId:branch.threadId,prompt:"讨论，不保存"});
        await until(async()=>{const r=await runs!.read(canvasId,branch.threadId);return r.status!=="running"?r:undefined;});
        const names=payloads.at(-1).tools.flatMap((x:any)=>x.tools??[]).map((x:any)=>x.name);
        assert.ok(!names.includes("script_candidate_revise")&&!names.includes("knowledge_document_save")&&!names.includes("script_candidate_stage"));
        assert.ok(names.includes("script_present")&&names.includes("canvas_create_text_nodes"));
        phase="stop";step=0;
        const stopping=service.startScriptAnalysis({...cmd,commandId:"stop-formal",expectedKnowledge:"N@2"});
        const active=await until(async()=>{const r=await runs!.read(canvasId,threadId);return r.status==="running"&&r.taskId===stopping.tasks[0].id?r:undefined;});
        assert.equal((await runs.stop({projectId:canvasId,threadId,expectedRunId:active.runId})).status,"stop_requested");
        await until(async()=>service!.snapshot().tasks.find(t=>t.id===stopping.tasks[0].id&&t.status==="failed"));
        assert.equal(service.readScriptCandidate("N@3"),null);
        assert.equal((await runs.read(canvasId,threadId)).error,"USER_STOPPED");
        // Retry as a fresh formal task, preserving the old source/knowledge; no silent replay.
        phase="resume";step=0;
        const retry=service.startScriptAnalysis({...cmd,commandId:"resume-formal",expectedKnowledge:"N@2"});
        await until(async()=>{const r=service!.scriptReceipt(String(retry.tasks[0].id));if(r.status==="failed")throw Error(JSON.stringify(await runs!.read(canvasId,threadId)));return r.status==="committed"?r:undefined;});
        assert.equal(service.readScriptCandidate("N@3")?.candidate.scenes.length,1);
        const oldKnowledge=service.readKnowledge("N@1")!;
        const oldReceipt=service.scriptReceipt(String(job.tasks[0].id));
        assert.throws(()=>service!.recycleKnowledgeVersion("N@3","recycle"),/最新版本/);
        service.recycleKnowledgeVersion("N@1","recycle");
        assert.equal(service.knowledgeCatalog().entries.some(e=>e.ref==="N@1"),false);
        assert.equal(service.listRecycleItems()[0].ref,"N@1");
        assert.equal(service.readKnowledge("N@1")?.sha256,oldKnowledge.sha256);
        assert.ok("recycledAt" in service.readKnowledge("N@1")!);
        assert.deepEqual(service.scriptReceipt(String(job.tasks[0].id)),oldReceipt);
        assert.equal(service.latestScriptCandidate()?.ref,"N@3");
        service.recycleKnowledgeVersion("N@1","restore");
        assert.deepEqual(service.readKnowledge("N@1"),oldKnowledge);
        assert.equal(service.listRecycleItems().length,0);

        phase="missing";step=0;
        const bad=service.startScriptAnalysis({...cmd,commandId:"missing",expectedKnowledge:"N@3"});
        await until(async()=>service!.snapshot().tasks.find(t=>t.id===bad.tasks[0].id&&t.status==="failed"));
        assert.equal(service.readScriptCandidate("N@4"),null);
        const beforeCatalog=service.knowledgeCatalog();
        const beforeManage=requests;
        const current=await runs.read(canvasId,threadId);
        const result=await fetch(hostUrl+"/api/models/director-agents/manage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({projectId:canvasId,threadId,expectedRunId:current.runId,action:"replace"})});
        assert.equal(result.status,200,await result.clone().text());
        assert.equal((await result.json()).status,"idle");
        assert.deepEqual(service.knowledgeCatalog(),beforeCatalog);
        assert.equal(service.readScriptCandidate("N@2")?.candidate.overall.theme,"revised");
        assert.equal(service.readKnowledge("MD-1@1")?.body,"# Revision note");
        const newMain=(await storage.read<ArchiveThread>("chats",threadId))!.value!;
        assert.doesNotMatch(JSON.stringify(newMain.items),/讨论，不保存|请修改主题|请读目录/);
        assert.match(JSON.stringify(newMain.contextMessages),/N@3/);
        assert.equal(requests,beforeManage);

    }finally{await service?.stop();await runs?.close();await Promise.all([close(model),close(host),close(domain)]);await storage.close();await rm(root,{recursive:true,force:true});}
});
