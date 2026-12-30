import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash,randomUUID} from "node:crypto";
import {createServer,type Server} from "node:http";
import {once} from "node:events";
import {mkdtemp,rm,readFile,stat} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import express from "express";
import {FsStorage} from "../storage/fs-storage.js";
import {DirectorTextRuns,professionalMainThreadId,explicitCreativeAuthorization} from "./director-text.js";
import {mountDirectorText} from "../server/director-text.js";
import {DirectorRuntime} from "../../../ai-director/src/director-service/runtime.js";
import {nativeTextExecutor} from "../../../ai-director/src/director-service/professional-text.js";
import {createDirectorReadServer} from "../../../ai-director/src/director-service/read-http.js";
import type {ArchiveThread} from "@infinite-canvas/shared/chat";
import {chatSyncBaseline,storedChatSyncRecord,nextRecordUpdatedAt} from "@infinite-canvas/shared/storage-data";
import {professionalRecordDigest,type ProfessionalReplacementPlan,type ProfessionalReplacementJournal} from "../storage/professional-replacement.js";
import {workContextPrefix,nodeContextPrefix} from "./professional-work-context.js";
import {sideMode} from "./professional-chat-fork.js";
const sha=(s:string)=>createHash("sha256").update(s).digest("hex");
async function listen(s:Server){s.listen(0,"127.0.0.1");await once(s,"listening");return "http://127.0.0.1:"+(s.address() as {port:number}).port;}
async function close(s:Server){s.closeAllConnections();await new Promise<void>(r=>s.close(()=>r()));}
async function until<T>(read:()=>Promise<T|undefined>){for(let i=0;i<300;i++){const r=await read();if(r!==undefined)return r;await new Promise(r=>setTimeout(r,25));}throw Error("fixture timeout");}
test("E1c real ToolLoop → native archive → HTTP adapter → SQLite Coordinator; local interactive revision and deferred projection",async()=>{
    const root=await mkdtemp(join(tmpdir(),"war170-e1c-"));
    let storage=await FsStorage.open(join(root,"host"));
    const canvasId="fixture-canvas",projectId="fixture-story",groupId="fixture",text="甲说你好。";
    const scope={projectId,canvasId,sceneId:"fixture-scene"};
    const candidate={role:"script",domain:"N",sourceRef:"S@1",sourceSha:sha(text),approved:false,
        overall:{story:"fixture",theme:"fixture",arc:"fixture",structure:"fixture",reveal:"fixture"},
        chapters:[{ref:"NewC1",title:"fixture",function:"fixture",scenes:["NewS1"]}],
        scenes:[{ref:"NewS1",chapter:"NewC1",title:"fixture",location:"fixture",seconds:10,goal:"fixture",conflict:"fixture",turn:"fixture",inState:"fixture",outState:"fixture",continuity:"fixture",evidence:[{quote:text,start:0,end:text.length}]}],
        events:[{ref:"NewE1",kind:"fact",text:"fixture",scene:"NewS1",causes:[],evidence:[{quote:text,start:0,end:text.length}]}],reveal:[],gaps:[],analysis:[]};
    const initialCandidate=JSON.parse(JSON.stringify(candidate).replaceAll("NewC1","C1").replaceAll("NewS1","S1").replaceAll("NewE1","E1")) as typeof candidate;
    let phase:"partial"|"formal"|"missing"|"revision"|"noop"|"markdown"|"side"|"stop"|"resume"|"work"|"preference"|"adopt"|"adopt-patch"|"node"="partial",step=0,requests=0,connected=false;
    let runs:DirectorTextRuns|undefined,service:DirectorRuntime|undefined;
    const presentCalls:unknown[]=[];
    const payloads:any[]=[];
    const model=createServer(async(req,res)=>{
        const chunks=[];for await(const c of req)chunks.push(c);
        const payload=JSON.parse(Buffer.concat(chunks).toString());payloads.push(payload);
        const seq=++requests,index=step++;
        let name:string|undefined,args:unknown;
        if(phase==="partial"||phase==="formal"){
            if(index===0){name="script_source";args={ref:"S@1"};}
            if(phase==="partial"&&index===1){name="script_candidate_stage";args={candidate:{overall:initialCandidate.overall,chapters:initialCandidate.chapters},finalize:false};}
            if(phase==="formal"&&index===1){name="script_candidate_stage";args={readDraft:true};}
            if(phase==="formal"&&index===2){name="script_candidate_stage";args={candidate:{scenes:[{...initialCandidate.scenes[0],evidence:[{quote:"不存在"}]}]},finalize:false};}
            if(phase==="formal"&&index===3){name="script_candidate_stage";args={candidate:{scenes:initialCandidate.scenes,events:initialCandidate.events},finalize:false};}
            if(phase==="formal"&&index===4){name="script_candidate_stage";args={candidate:{reveal:[],gaps:[],analysis:[]},finalize:true};}
        }else if((phase==="revision"||phase==="noop")&&index===0){
            name="script_candidate_revise";args={expectedKnowledge:phase==="noop"?"N@2":"N@1",patches:[{kind:"overall",changes:{theme:"revised"}}]};
        }
        if(phase==="markdown"){
            if(index===0){name="knowledge_catalog";args={};}
            if(index===1){name="knowledge_read";args={ref:"N.v2"};}
            if(index===2||index===3){name="knowledge_document_save";args={documentId:"MDNew",expectedParent:null,title:"note",markdown:"# Revision note",sources:[{ref:"S.v1"}],status:"working"};}
            if(index===4){name="knowledge_read";args={ref:"MD1.v1"};}
        }
        if(phase==="work"&&index<2){
            name="professional_work_save";args={documentId:index?"CPNewB":"CPNewA",expectedParent:null,title:index?"候选 B":"候选 A",markdown:index?"强化情绪释放":"保持开放结尾",sources:[{ref:"N.v3",relation:"target"}],status:"candidate"};
        }
        if((phase==="preference"||phase==="adopt"||phase==="adopt-patch")&&index===0){
            name="candidate_apply";args={candidateRef:phase==="adopt-patch"?"CP2.v1":"CP1.v1",expectedKnowledge:"N@3",target:"overall",direction:"保持开放，情绪更充分",rationale:"核对当前场次和来源；不改原文",authorization:phase==="preference"?"B不错":phase==="adopt"?"采用 @CP1.v1":"采用 @CP2.v1",patches:phase==="adopt-patch"?[{kind:"overall",changes:{theme:"direction applied"}}]:[]};
        }
        if(phase==="side"){
            if(index===0){name="knowledge_document_save";args={documentId:"MD-NewDenied",expectedParent:null,title:"denied",markdown:"# denied",sources:[{ref:"S@1"}],status:"working"};}
            if(index===1){name="script_candidate_revise";args={expectedKnowledge:"N@2",patches:[{kind:"overall",changes:{theme:"denied"}}]};}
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
        await storage.save("privateChannels","channels",[{id:"fixture",name:"fixture",baseUrl:modelUrl,groups:[{id:groupId,name:"fixture",apiKey:"fixture",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"},{name:"gpt-6.1-terra",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]}],"test");
        const markdown="fixture script skill";
        runs=new DirectorTextRuns(storage,{script:{markdown,sha256:sha(markdown)}},{directorEndpoint:domainUrl,session:{hasProject:()=>connected,callProjectPluginTool:async(id:string,name:string,input:unknown)=>{assert.equal(id,canvasId);assert.equal(name,"plugin_call_canvas-lab-director_script_present");presentCalls.push(input);return {status:"presented",ref:(input as any).ref,ops:1};}} as any});
        await runs.ready;mountDirectorText(app,runs);
        app.get("/api/storage/chats/:id",async(req,res)=>{res.json(await storage.read("chats",req.params.id));});
        service=new DirectorRuntime(join(root,"story"),scope,"python3",undefined,{professionalText:nativeTextExecutor(hostUrl)});
        service.initialize();const source=service.importScriptSource(text);
        const cmd={commandId:"formal",groupId,model:"gpt-6-luna" as const,sourceSha:source.sha256,expectedKnowledge:null};
        const partial=service.startScriptAnalysis({...cmd,commandId:"partial"});
        await until(async()=>service!.snapshot().tasks.find(t=>t.id===partial.tasks[0].id&&t.status==="failed"));
        const failed=await runs.read(canvasId,professionalMainThreadId(canvasId,"script"));
        assert.equal(failed.error,"SCRIPT_DELIVERY_MISSING");assert.ok(failed.scriptDraft?.candidate.overall);
        assert.equal(failed.scriptDraft?.candidate.scenes,undefined);assert.ok(failed.diagnostics?.text);
        assert.equal(failed.usage?.steps.length,3);
        assert.equal(service.latestScriptCandidate(),null);
        assert.equal((await storage.read<ArchiveThread>("chats",professionalMainThreadId(canvasId,"script"))),null);
        phase="formal";step=0;requests=0;payloads.length=0;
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
        assert.ok(archived.items.some(i=>i.toolName==="script_candidate_stage"&&i.status==="failed"));
        assert.equal(service.readScriptCandidate("N@1")?.candidate.scenes[0].seconds,undefined);
        assert.equal(archived.items.filter(i=>i.toolName==="script_candidate_stage").length,4);
        assert.match((await runs.listAgents(canvasId))[0].activity!,/已保存 N@1.*待呈现/);
        assert.equal(presentCalls.length,0);
        connected=true;
        const drift=(await storage.read<any>("privateChannels","channels"))!.value;
        const changed=structuredClone(drift);changed[0].baseUrl=modelUrl+"/changed";
        await storage.save("privateChannels","channels",changed,"test");
        const list=await fetch(hostUrl+"/api/models/director-agents/"+canvasId);assert.equal(list.status,200);
        await list.json();
        await until(async()=>presentCalls.length===1?true:undefined);
        assert.equal(presentCalls.length,1);console.log("R5b F6 observed preflight list presentation while route drifted");
        await storage.save("privateChannels","channels",drift,"test");
        await runs.listAgents(canvasId);
        await until(async()=>/已呈现/.test((await runs!.listAgents(canvasId))[0].activity!)?true:undefined);
        assert.equal(presentCalls.length,1);
        const countAfterFormal=requests;
        const firstRun=await runs.read(canvasId,threadId);
        assert.equal(firstRun.loadedSkillSha,firstRun.skillSha);
        assert.ok(!firstRun.toolCalls?.some(c=>c.file==="SKILL.md"));
        assert.equal(firstRun.usage?.steps.length,countAfterFormal);
        assert.equal(firstRun.usage?.inputTokens,17*countAfterFormal);
        assert.equal(firstRun.usage?.contextTokens,21);
        assert.equal(archived.contextTokens,21);
        assert.equal((archived.items.at(-1)?.usageSteps as unknown[])?.length,countAfterFormal);
        assert.ok(firstRun.usage?.steps.every(s=>s.request?.toolsSha&&s.request?.inputShas?.length));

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
        await assert.rejects(runs.chat({projectId:canvasId,threadId,prompt:"@SC999.v1 核对"}),/REFERENCE_UNAVAILABLE/);
        assert.equal(requests,countBeforeNoop);
        await runs.chat({projectId:canvasId,threadId,prompt:"@N@1:SC1 主题无需变化，核对后保存。"});
        await until(async()=>{const r=await runs!.read(canvasId,threadId);if(r.status==="failed")throw Error(r.error);return r.status==="completed"?r:undefined;});
        assert.equal(service.readScriptCandidate("N@3"),null);
        assert.match(JSON.stringify((await storage.read<ArchiveThread>("chats",threadId))!.value!.items.at(-2)),/unchanged/);
        phase="markdown";step=0;
        await runs.chat({projectId:canvasId,threadId,prompt:"请读目录及 @N.v2 ，保存专业 Markdown 笔记。"});
        await until(async()=>{const r=await runs!.read(canvasId,threadId);if(r.status==="failed")throw Error(r.error);return r.status==="completed"?r:undefined;});
        const revisedRead=(await storage.read<ArchiveThread>("chats",threadId))!.value!.items.filter(i=>i.toolName==="knowledge_read").at(-2);
        assert.equal(revisedRead?.status,"done");
        assert.match(JSON.stringify(revisedRead),/N\.v2/);
        assert.equal(service.readKnowledge("MD-1@1")?.body,"# Revision note");
        assert.equal(service.readKnowledge("MD-1@2"),null);
        await until(async()=>{await runs!.listAgents(canvasId);return presentCalls.some(x=>(x as any).ref==="MD-1@1")?true:undefined;});
        assert.deepEqual(presentCalls.map(x=>(x as any).ref),["N@1","N@2","MD-1@1"]);
        const mainPayload=payloads.at(-1);
        phase="side";step=0;
        const branch=await runs.spawn({projectId:canvasId,role:"script",parentThreadId:threadId});
        await runs.chat({projectId:canvasId,threadId:branch.threadId,prompt:"讨论，不保存"});
        await until(async()=>{const r=await runs!.read(canvasId,branch.threadId);return r.status!=="running"?r:undefined;});
        const names=payloads.at(-1).tools.flatMap((x:any)=>x.tools??[]).map((x:any)=>x.name);
        assert.ok(names.includes("script_candidate_revise")&&names.includes("knowledge_document_save")&&!names.includes("script_candidate_stage")&&names.includes("candidate_apply"));assert.ok(names.includes("professional_work_save"));
        assert.deepEqual(payloads.at(-1).tools,mainPayload.tools);
        const branchRun=await runs.read(canvasId,branch.threadId);
        assert.equal(branchRun.status,"completed",branchRun.error);
        const branchArchive=(await storage.read<ArchiveThread>("chats",branch.threadId))!.value!;
        assert.match(JSON.stringify(branchArchive.contextMessages),/会话运行模式/);
        assert.equal(branchArchive.items.filter(i=>i.status==="failed"&&["knowledge_document_save","script_candidate_revise"].includes(String(i.toolName))).length,2);
        assert.match(JSON.stringify(branchArchive.contextMessages),/main interactive run required/);
        assert.equal(service.readScriptCandidate("N@3"),null);
        assert.equal(service.readKnowledge("MD-2@1"),null);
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
        // D4: shared work survives main replacement, and Side Talk can save but cannot apply.
        phase="work";step=0;connected=false;
        const side2=await runs.spawn({projectId:canvasId,role:"script",parentThreadId:threadId});
        await runs.chat({projectId:canvasId,threadId:side2.threadId,prompt:"探索两个候选"});
        await until(async()=>{const r=await runs!.read(canvasId,side2.threadId);return r.status!=="running"?r:undefined;});
        assert.equal(service.readKnowledge("CP-1@1")?.body,"保持开放结尾");
        assert.equal(service.readKnowledge("CP-2@1")?.body,"强化情绪释放");
        assert.equal(service.knowledgeCatalog().decisions.length,0);
        assert.equal(service.latestScriptCandidate()?.ref,"N@3");
        phase="preference";step=0;
        await runs.chat({projectId:canvasId,threadId,prompt:"B不错"});
        await until(async()=>{const r=await runs!.read(canvasId,threadId);return r.status!=="running"?r:undefined;});
        assert.equal(service.knowledgeCatalog().decisions.length,0);
        phase="adopt";step=0;
        await runs.chat({projectId:canvasId,threadId,prompt:"采用 @CP1.v1"});
        await until(async()=>{const r=await runs!.read(canvasId,threadId);return r.status!=="running"?r:undefined;});
        assert.equal(service.knowledgeCatalog().decisions.length,1);
        assert.equal(service.knowledgeCatalog().decisions[0].appliedKnowledge,"N@3");
        assert.equal(service.latestScriptCandidate()?.ref,"N@3");
        assert.equal((service.readKnowledge("CP-1@1") as any)?.decisionRef,"CD-1");
        const decision1=service.knowledgeCatalog().decisions[0];
        const {ref,appliedKnowledge,createdAt,...replay}=decision1;
        assert.equal(service.saveCreativeDecision(replay).ref,"CD-1");
        assert.throws(()=>service!.saveCreativeDecision({...replay,direction:"changed"}),/conflict/);
        phase="adopt-patch";step=0;
        await runs.chat({projectId:canvasId,threadId,prompt:"采用 @CP2.v1"});
        await until(async()=>{const r=await runs!.read(canvasId,threadId);return r.status!=="running"?r:undefined;});
        await until(async()=>service!.latestScriptCandidate()?.ref==="N@4"?true:undefined);
        assert.equal(service.knowledgeCatalog().decisions.length,2);
        assert.equal(service.knowledgeCatalog().decisions[1].appliedKnowledge,"N@4");
        assert.equal(service.readScriptCandidate("N@4")?.candidate.overall.theme,"direction applied");
        assert.equal(service.readScriptSource()?.sha256,source.sha256);
        assert.equal(service.readScriptCandidate("N@3")?.candidate.overall.theme,"fixture");
        const cp2=service.readKnowledge("CP-2@1")!;
        const v2=service.saveProfessionalWork("script",{documentId:"CP-2",commandId:"refine-b",owner:"script",originThread:side2.threadId,expectedParent:"CP-2@1",title:"候选 B",markdown:"细化 B",sources:[{ref:"N@4",sha256:service.readKnowledge("N@4")!.sha256,relation:"target",object:"overall"}],status:"candidate"});
        assert.equal(v2.ref,"CP-2@2");assert.equal((v2 as any).decisionRef,undefined);
        assert.equal(service.recycleProfessionalWork("CP-2@2","recycle").status,"recycled");
        assert.ok(!service.knowledgeCatalog().entries.some(e=>e.ref.startsWith("CP-2@")));
        assert.equal(service.knowledgeCatalog().decisions[1].candidateRef,cp2.ref);
        assert.ok("recycledAt" in service.readKnowledge("CP-2@1")!);
        assert.equal(service.recycleProfessionalWork("CP-2@2","restore").status,"restored");
        assert.equal((service.readKnowledge("CP-2@1") as any).decisionRef,"CD-2");
        assert.equal((service.readKnowledge("CP-2@2") as any).decisionRef,undefined);

        // D5 Node Talk is a durable, independent fork keyed by business identity.
        phase="node";step=0;
        const currentObject=service.listScriptObjectRevisions().find(x=>x.objectRef==="N")!;
        const node=await runs.spawn({projectId:canvasId,role:"script",parentThreadId:threadId,nodeRef:currentObject.ref});
        assert.equal(node.nodeTalk?.identity,"N");
        assert.deepEqual(node.modelBinding,(await runs.read(canvasId,threadId)).modelBinding);
        assert.notEqual(node.sessionGeneration,(await runs.read(canvasId,threadId)).sessionGeneration);
        const mainBefore=(await storage.read<ArchiveThread>("chats",threadId))!.value!;
        const childBefore=(await storage.read<ArchiveThread>("chats",node.threadId))!.value!;
        assert.deepEqual(childBefore.contextMessages!.slice(0,mainBefore.contextMessages!.length),mainBefore.contextMessages);
        assert.ok(childBefore.contextMessages!.slice(mainBefore.contextMessages!.length).some(m=>typeof m.content==="string"&&m.content.startsWith(workContextPrefix)&&m.content.includes("N@4")));
        assert.ok(childBefore.contextMessages!.some(m=>typeof m.content==="string"&&m.content.startsWith(nodeContextPrefix)&&m.content.includes(currentObject.ref)));
        assert.equal(node.nodeTalk?.prefixItems,mainBefore.items.length);
        assert.equal((await runs.listAgents(canvasId)).find(a=>a.threadId===node.threadId)?.inheritanceStatus,"same");
        const reused=await runs.spawn({projectId:canvasId,role:"script",parentThreadId:threadId,nodeRef:"N.v1"});
        assert.equal(reused.threadId,node.threadId);
        await runs.chat({projectId:canvasId,threadId:node.threadId,prompt:"@"+currentObject.ref+"\n解释主题"});
        await until(async()=>{const r=await runs!.read(canvasId,node.threadId);return r.status!=="running"?r:undefined;});
        assert.equal((await runs.read(canvasId,node.threadId)).nodeTalk?.identity,"N");
        const nodeSaved=(await storage.read<ArchiveThread>("chats",node.threadId))!.value!;
        assert.deepEqual((await storage.read<ArchiveThread>("chats",threadId))!.value!,mainBefore);
        await runs.chat({projectId:canvasId,threadId,prompt:"继续讨论主线"});
        await until(async()=>{const r=await runs!.read(canvasId,threadId);return r.status!=="running"?r:undefined;});
        assert.equal((await runs.listAgents(canvasId)).find(a=>a.threadId===node.threadId)?.inheritanceStatus,"advanced");
        const currentMain=await runs.read(canvasId,threadId);
        const latestMain=(await storage.read<ArchiveThread>("chats",threadId))!.value!;
        const editItem=latestMain.items.find(i=>i.role==="user"&&i.text==="B不错")!;
        await runs.chat({projectId:canvasId,threadId,prompt:"不采用，继续探索",expectedRunId:currentMain.runId,edit:{itemId:editItem.id,updatedAt:latestMain.updatedAt}});
        await until(async()=>{const r=await runs!.read(canvasId,threadId);return r.status!=="running"?r:undefined;});
        assert.equal((await runs.listAgents(canvasId)).find(a=>a.threadId===node.threadId)?.inheritanceStatus,"edited");
        assert.deepEqual((await storage.read<ArchiveThread>("chats",node.threadId))!.value!,nodeSaved);
        const forked=await runs.spawn({projectId:canvasId,role:"script",parentThreadId:threadId,nodeRef:"SC2.v1"});
        assert.equal((await runs.listAgents(canvasId)).find(a=>a.threadId===forked.threadId)?.inheritanceStatus,"same");
        const unchanged=service.knowledgeCatalog();
        await runs.manage({projectId:canvasId,threadId:node.threadId,expectedRunId:(await runs.read(canvasId,node.threadId)).runId,action:"delete"});
        const recreated=await runs.spawn({projectId:canvasId,role:"script",parentThreadId:threadId,nodeRef:currentObject.ref});
        assert.notEqual(recreated.threadId,node.threadId);
        assert.equal((await runs.listAgents(canvasId)).find(a=>a.threadId===recreated.threadId)?.inheritanceStatus,"same");
        assert.deepEqual(service.knowledgeCatalog(),unchanged);

        {
        // WAR-174: replace main (preserve its old archive) and remove the
        // resulting empty active slot. An independent Node Talk must not
        // spawn a new main, and its formal-write authority stays denied.
        const activeMain=await runs.read(canvasId,threadId);
        const clean=await runs.manage({projectId:canvasId,threadId,expectedRunId:activeMain.runId,action:"replace"});
        assert.ok(clean);
        const cleanArchive=(await storage.read<ArchiveThread>("chats",threadId))!.value!;
        assert.ok(cleanArchive.contextMessages!.some(m=>typeof m.content==="string"&&m.content.startsWith(workContextPrefix)&&m.content.includes("N@4")));
        const emptySide=await runs.spawn({projectId:canvasId,role:"script",parentThreadId:threadId});
        const emptySideArchive=(await storage.read<ArchiveThread>("chats",emptySide.threadId))!.value!;
        assert.deepEqual(emptySideArchive.contextMessages,cleanArchive.contextMessages);
        await runs.manage({projectId:canvasId,threadId,expectedRunId:clean!.runId,action:"delete"});
        const unused=service.listScriptObjectRevisions().find(x=>x.objectRef.startsWith("CH")&&x.status==="present")!;
        const independent=await runs.spawn({projectId:canvasId,role:"script",nodeRef:unused.ref});
        assert.ok(independent.nodeTalk);
        assert.equal(independent.parentThreadId,undefined);
        assert.notEqual(independent.threadId,threadId);
        assert.ok(!(await runs.listAgents(canvasId)).some(x=>x.threadId===threadId));
        const independentArchive=(await storage.read<ArchiveThread>("chats",independent.threadId))!.value!;
        const independentWork=independentArchive.contextMessages!.find(m=>typeof m.content==="string"&&m.content.startsWith(workContextPrefix));
        assert.deepEqual(independentWork,cleanArchive.contextMessages!.find(m=>typeof m.content==="string"&&m.content.startsWith(workContextPrefix)));
        assert.ok(independentArchive.contextMessages!.some(m=>typeof m.content==="string"&&m.content.startsWith(nodeContextPrefix)&&m.content.includes(unused.ref)));
        phase="side";step=0;
        await runs.chat({projectId:canvasId,threadId:independent.threadId,prompt:"仅讨论，不保存"});
        const finished=await until(async()=>{const r=await runs!.read(canvasId,independent.threadId);return r.status!=="running"?r:undefined;});
        assert.equal(finished.status,"completed");
        const afterIndependent=(await storage.read<ArchiveThread>("chats",independent.threadId))!.value!;
        assert.ok(afterIndependent.contextMessages!.some(m=>m.content===sideMode));
        assert.equal(afterIndependent.contextMessages!.filter(m=>typeof m.content==="string"&&m.content.startsWith(workContextPrefix)).length,1);
        assert.equal(afterIndependent.contextMessages!.filter(m=>typeof m.content==="string"&&m.content.startsWith(nodeContextPrefix)).length,1);
        assert.deepEqual(service.knowledgeCatalog(),unchanged);
        // New blank main, then reset a standalone node into the new main's
        // prefix. Old transcript is preserved and no active identity duplicated.
        const newMain=await runs.spawn({projectId:canvasId,role:"script",groupId,model:"gpt-6.1-terra"});
        assert.notEqual(newMain.model,finished.model);
        // A parent archive change after prefix preparation must reject before
        // either the historical or active Node is changed.
        const nodeRequest={projectId:canvasId,threadId:independent.threadId,expectedRunId:finished.runId,action:"replace" as const};
        const beforeNode=(await storage.read("chats",independent.threadId))!;
        const oldReset=storage.replaceProfessionalConversation.bind(storage);
        storage.replaceProfessionalConversation=async(plan:ProfessionalReplacementPlan)=>{
            const raw=(await storage.read<ArchiveThread>("chats",newMain.threadId))!;
            const changed={...raw.value!,updatedAt:nextRecordUpdatedAt(raw.value!.updatedAt),title:"concurrent parent archive"};
            assert.notEqual(await storage.writeManagedChat(newMain.threadId,storedChatSyncRecord({key:newMain.threadId,value:changed}),sha(chatSyncBaseline(storedChatSyncRecord(raw)))),false);
            return oldReset(plan);
        };
        try{await assert.rejects(runs.manage(nodeRequest),/CHAT_CHANGED/);}
        finally{storage.replaceProfessionalConversation=oldReset;}
        assert.deepEqual(await storage.read("chats",independent.threadId),beforeNode);
        assert.equal((await runs.read(canvasId,independent.threadId)).runId,finished.runId);
        assert.equal((await runs.listAgents(canvasId)).filter(a=>a.archived&&a.nodeTalk?.identity===independent.nodeTalk?.identity).length,0);
        const reset=await runs.manage(nodeRequest);
        assert.equal(reset?.threadId,independent.threadId);
        assert.notEqual(reset?.runId,finished.runId);
        assert.equal(reset?.parentThreadId,newMain.threadId);
        assert.deepEqual(reset?.modelBinding,newMain.modelBinding);
        assert.notEqual(reset?.sessionGeneration,finished.sessionGeneration);
        const all=await runs.listAgents(canvasId);
        assert.equal(all.filter(a=>!a.archived&&a.nodeTalk?.identity===independent.nodeTalk?.identity).length,1);
        const archived=all.find(a=>a.archived&&a.nodeTalk?.identity===independent.nodeTalk?.identity)!;
        assert.ok(archived);
        assert.deepEqual(archived.modelBinding,finished.modelBinding);
        assert.equal(archived.model,"gpt-6-luna");
        assert.equal(reset!.model,"gpt-6.1-terra");
        const oldArchive=(await storage.read<ArchiveThread>("chats",archived.threadId))!.value!;
        assert.deepEqual(oldArchive.messages,afterIndependent.messages);
        await assert.rejects(runs.chat({projectId:canvasId,threadId:archived.threadId,prompt:"继续"}),/ARCHIVED_THREAD/);
        const newArchive=(await storage.read<ArchiveThread>("chats",independent.threadId))!.value!;
        const mainArchive=(await storage.read<ArchiveThread>("chats",threadId))!.value!;
        assert.deepEqual(newArchive.contextMessages!.slice(0,mainArchive.contextMessages!.length),mainArchive.contextMessages);
        assert.ok(!newArchive.items.some(i=>i.text==="仅讨论，不保存"));
        assert.deepEqual(service.knowledgeCatalog(),unchanged);
        // Actual Node reset goes through the same durable four-row commit.
        // Fail after both chat records have been replaced, before the Run
        // pair. Only reopen may finish the committed replacement.
        const internal=storage as any,write=internal.persistProfessionalReplacementRow.bind(internal);
        let persisted=0;
        internal.persistProfessionalReplacementRow=async(...args:any[])=>{
            await write(...args);
            if(++persisted===2)throw Error("fixture Node reset IO failure");
        };
        await assert.rejects(runs.manage({...nodeRequest,expectedRunId:reset!.runId}),/PROFESSIONAL_REPLACEMENT_UNCONFIRMED/);
        await assert.rejects(storage.list("chats"),/PROFESSIONAL_REPLACEMENT_UNCONFIRMED/);
        const journalPath=join(root,"host",".professional-replacement-v1.json");
        const journal=JSON.parse(await readFile(journalPath,"utf8")) as ProfessionalReplacementJournal;
        assert.equal(journal.changes.length,4);assert.equal(journal.threadId,independent.threadId);
        await runs.close();await storage.close();
        storage=await FsStorage.open(join(root,"host"));
        runs=new DirectorTextRuns(storage,{script:{markdown,sha256:sha(markdown)}},{directorEndpoint:domainUrl,session:{hasProject:()=>connected} as any});
        await runs.ready;
        const recovered=await runs.read(canvasId,independent.threadId);
        assert.notEqual(recovered.runId,reset!.runId);
        assert.deepEqual(recovered.modelBinding,newMain.modelBinding);
        assert.equal(recovered.parentThreadId,newMain.threadId);
        const agents=await runs.listAgents(canvasId);
        assert.equal(agents.filter(a=>!a.archived&&a.nodeTalk?.identity===independent.nodeTalk?.identity).length,1);
        assert.equal(agents.filter(a=>a.archived&&a.nodeTalk?.identity===independent.nodeTalk?.identity).length,2);
        for(const c of journal.changes)assert.equal(professionalRecordDigest(await storage.read(c.collection,c.after.key)),professionalRecordDigest(c.after as any));
        await assert.rejects(stat(journalPath),{code:"ENOENT"});
        assert.deepEqual((await storage.read<ArchiveThread>("chats",independent.threadId))!.value!.contextMessages!.slice(0,mainArchive.contextMessages!.length),mainArchive.contextMessages);
        assert.deepEqual(service.knowledgeCatalog(),unchanged);
        console.log("C4eR1b Node parent CAS + four-row reset recovery passed");



        }
    }finally{await service?.stop();await runs?.close();await Promise.all([close(model),close(host),close(domain)]);await storage.close();await rm(root,{recursive:true,force:true});}
});

test("D4 explicit creative authority never accepts preference, conditional or fabricated quote",()=>{
 for(const x of ["B不错","是否采用 D","不要采用 D","采用 D 吗？","如果采用 D","采用 D，但先不执行"])assert.equal(explicitCreativeAuthorization(x,x),false,x);
 assert.equal(explicitCreativeAuthorization("B不错","采用 D"),false);
 for(const x of ["采用 D","请采用 @CP-1@2","授权你决定最佳方案"])assert.equal(explicitCreativeAuthorization(x,x),true,x);
});
