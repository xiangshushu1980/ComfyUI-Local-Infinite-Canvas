import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {createServer,type Server} from "node:http";
import {once} from "node:events";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import express from "express";
import {FsStorage} from "../storage/fs-storage.js";
import {DirectorTextRuns,professionalMainThreadId} from "./director-text.js";
import {professionalSkillFiles} from "./professional-skill-files.js";
import {mountDirectorText} from "../server/director-text.js";
import {DirectorRuntime} from "../../../ai-director/src/director-service/runtime.js";
import {ProjectBlobStore} from "../../../ai-director/src/director-domain/store.js";
import {nativeScriptStageExecutor,nativeStageProfiles} from "../../../ai-director/src/director-service/professional-text.js";
const sha=(s:string)=>createHash("sha256").update(s).digest("hex");
async function listen(s:Server){s.listen(0,"127.0.0.1");await once(s,"listening");return "http://127.0.0.1:"+(s.address() as {port:number}).port;}
async function close(s:Server){s.closeAllConnections();await new Promise<void>(r=>s.close(()=>r()));}
for(const failure of ["lost-response","atomic-publish","source-cas","parent-cas"] as const)test("WAR174 I3d/I3e native host retry and restart: "+failure,async()=>{
    const root=await mkdtemp(join(tmpdir(),"war174-stage-host-"));
    let storage=await FsStorage.open(join(root,"host"));
    const canvasId="stage-host",projectId="stage-story",groupId="fixture",text="甲开门。",tail="秘密尾部。";
    const chapter={ref:"NewC1.Ch",title:"一",scenes:["NewC1.Sc"]};
    const scene={ref:"NewC1.Sc",chapter:chapter.ref,title:"场",location:"未知",details:{mentions:[],perspectives:[]},evidence:[{quote:text}]};
    const overall={story:"story",theme:"theme",arc:"arc",structure:"structure",reveal:"reveal"};
    const doc=(ref:string,target:string)=>({ref,kind:"inference",text:"功能",evidence:[{quote:text}],document:{status:"draft",title:"功能",method:"scene_function",scope:[{object:target}],dependencies:[],markdown:"# 功能\n依据与限制。"}});
    const actions:Record<string,({name:string,args:unknown}|null)[]>={
        T0:[{name:"stage_submit",args:{summary:"scope",finalize:true}},null],
        T1:[{name:"stage_read_range",args:{chapterKey:"C2",start:text.length,end:text.length+tail.length}},
            {name:"stage_read_range",args:{chapterKey:"C1",start:0,end:text.length}},
            {name:"stage_submit",args:{candidate:{chapters:[chapter]}}},null, // omitted finalize stages only
            {name:"stage_read_draft",args:{}},
            {name:"stage_submit",args:{candidate:{scenes:[scene]},summary:"chapter",dispositions:[{start:0,end:text.length,status:"analyzed"}],finalize:true}},null],
        T2:[{name:"stage_read_checkpoint",args:{taskKey:"T1-1",collection:"chapters"}},
            {name:"stage_submit",args:{candidate:{overall},summary:"integrated",impacts:[],finalize:true}},null],
        T4:[{name:"stage_read_draft",args:{}},{name:"stage_submit",args:{candidate:{chapters:[{...chapter,functionRef:"NewC1.A1"}],scenes:[{...scene,functionRef:"NewC1.A2"}],analysis:[doc("NewC1.A1",chapter.ref),doc("NewC1.A2",scene.ref)]},summary:"deepened",finalize:true}},null]
    };
    let seq=0,modelError:unknown;const counts:Record<string,number>={},initialRequests:Record<string,any>={};
    let runs:DirectorTextRuns|undefined,service:DirectorRuntime|undefined;
    const model=createServer(async(req,res)=>{
        try{
            const chunks=[];for await(const c of req)chunks.push(c);
            const payload=JSON.parse(Buffer.concat(chunks).toString());
            const stage=String(payload.instructions??payload.input?.find((x:any)=>x.role==="developer")?.content).match(/冻结的 (T[0124]) 阶段/)?.[1];
            assert.ok(stage,JSON.stringify(payload).slice(0,500));assert.ok(actions[stage]);
            const index=counts[stage]??0;counts[stage]=index+1;
            if(index===0)initialRequests[stage]=payload;
            if(stage==="T2"&&actions.T2.length===4&&index===2)assert.match(String(payload.input?.filter((x:any)=>x.type==="function_call_output").at(-1)?.output),/undeclared prior object impact/);
            assert.ok(index<actions[stage].length,stage+" unexpected call");
            const a=actions[stage][index],id=++seq;
            res.writeHead(200,{"content-type":"text/event-stream","cache-control":"no-cache"});
            const send=(e:object)=>res.write("data: "+JSON.stringify(e)+"\n\n");
            send({type:"response.created",response:{id:"resp_"+id,created_at:Math.floor(Date.now()/1000),model:"gpt-6-luna"}});
            if(a){
                const encoded=JSON.stringify(a.args),item={type:"function_call",id:"fc_"+id,call_id:"call_"+id,name:a.name,namespace:"canvas_1",arguments:""};
                send({type:"response.output_item.added",output_index:0,item});
                send({type:"response.function_call_arguments.delta",item_id:item.id,output_index:0,delta:encoded});
                send({type:"response.function_call_arguments.done",item_id:item.id,output_index:0,arguments:encoded});
                send({type:"response.output_item.done",output_index:0,item:{...item,arguments:encoded,status:"completed"}});
            }else{
                const item={type:"message",id:"msg_"+id};
                send({type:"response.output_item.added",output_index:0,item});
                send({type:"response.output_text.delta",item_id:item.id,output_index:0,delta:"完成 "+stage});
                send({type:"response.output_item.done",output_index:0,item});
            }
            send({type:"response.completed",response:{usage:{input_tokens:17,output_tokens:4,total_tokens:21,input_tokens_details:{cached_tokens:0},output_tokens_details:{reasoning_tokens:0}}}});
            res.end();
        }catch(e){modelError=e;res.writeHead(500);res.end();}
    });
    const app=express();app.use(express.json({limit:"4mb"}));let host=createServer(app);
    try{
        const modelUrl=await listen(model),hostUrl=await listen(host),now=new Date().toISOString();
        await storage.save("projects",canvasId,{id:canvasId,schemaVersion:1,title:"fixture",createdAt:now,updatedAt:now,nodes:[],connections:[]},"test");
        await storage.save("privateChannels","channels",[{id:"fixture",name:"fixture",baseUrl:modelUrl,groups:[{id:groupId,name:"fixture",apiKey:"fixture",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]}],"test");
        runs=new DirectorTextRuns(storage,{}, {loadSkill:professionalSkillFiles(resolve("../../plugins/canvas-lab-director"))});
        await runs.ready;mountDirectorText(app,runs);
        app.get("/api/storage/chats/:id",async(req,res)=>{res.json(await storage.read("chats",req.params.id));});
        const profiles=await nativeStageProfiles(hostUrl);
        assert.equal(new Set(Object.values(profiles.skills)).size,4);
        assert.equal(new Set(Object.values(profiles.baseConfigs)).size,4);
        let cut=false;
        const adapter=nativeScriptStageExecutor(hostUrl);
        service=new DirectorRuntime(join(root,"story"),{projectId,canvasId,sceneId:"scope"},"python3",undefined,{scriptStage:async job=>{const result=await adapter(job);if(cut&&job.step.stage==="T4"&&!job.recoveryOnly){cut=false;throw Error("injected lost response");}return result;}});
        service.initialize();const source=service.importScriptSource(text+tail);
        service.freezeScriptDirectory(source.ref,source.sha256,[{key:"C1",kind:"analytical",title:"一",start:0,end:text.length},{key:"C2",kind:"analytical",title:"二",start:text.length,end:source.text.length}]);
        service.startScriptStages({commandId:"stage-first",groupId,model:"gpt-6-luna",sourceSha:source.sha256,expectedKnowledge:null,targetThrough:1,contractSha:sha("fixture"),...profiles,maxAttemptsPerStage:2});
        let n;
        for(let i=0;i<400;i++){
            const snap=service.snapshot();
            if(modelError)throw modelError;
            if(snap.fault||snap.tasks.some(t=>t.status==="failed"))throw Error(JSON.stringify({fault:snap.fault,tasks:snap.tasks,host:await runs.read(canvasId,professionalMainThreadId(canvasId,"script")).catch(()=>null)}));
            n=service.readScriptCandidate("N@1");if(n)break;
            await new Promise(r=>setTimeout(r,50));
        }
        assert.ok(n);assert.equal(n.candidate.coverage?.chapters.length,1);
        assert.equal(n.candidate.coverage?.sourceLength,source.text.length);
        assert.equal(n.candidate.analysis.length,2);
        assert.equal(service.snapshot().tasks.filter(t=>t.status==="succeeded").length,4);
        assert.deepEqual(counts,{T0:2,T1:7,T2:3,T4:3});
        const retryTask=service.snapshot().tasks.find(t=>t.key==="T1-1")!;
        assert.deepEqual(retryTask.stageBudget,{maxAttempts:2,usedAttempts:2,remainingAttempts:0,maxStepsPerAttempt:24});
        const [failed,resumed]=service.snapshot().attempts.filter(a=>a.taskId===retryTask.id);
        assert.equal(failed.state,"failed");assert.equal(resumed.state,"success");
        const previous=(await storage.read<any>("privateConfig","director-text-history-"+failed.id))!.value;
        const continuation=(await storage.read<any>("privateConfig","director-text-history-"+resumed.id))!.value;
        assert.equal(continuation.stageResume.attemptId,failed.id);
        assert.equal(continuation.stageResume.draftSha,previous.stageDraftSha);
        assert.equal(previous.stageBudget.started,4);assert.equal(previous.stageBudget.completed,4);
        assert.equal(continuation.stageBudget.started,3);assert.equal(continuation.stageBudget.completed,3);
        assert.equal(previous.stageBudget.knownInputTokens,68);
        assert.equal(continuation.stageBudget.knownOutputTokens,12);
        for(const [stage,p] of Object.entries(initialRequests)){
            assert.ok(!JSON.stringify(p.input).includes(tail),stage);
            assert.ok(!JSON.stringify(p.input).includes(text),stage);
            assert.ok(!JSON.stringify(p.tools).includes("script_candidate_stage"),stage);
        }
        const last=await runs.read(canvasId,professionalMainThreadId(canvasId,"script"));
        assert.equal(last.loadedSkillSha,profiles.skills.T4);assert.equal(last.baseConfigHash,profiles.baseConfigs.T4);
        const archive=await storage.read<any>("chats",last.threadId);
        assert.equal(archive?.value?.items.filter((i:any)=>i.role==="assistant").length,4);
        assert.ok(!JSON.stringify(archive?.value?.contextMessages).includes("完成 T0"));
        // A second cumulative release must use the exact old parent and retain its
        // published objects and bound Markdown, rather than re-emitting them.
        const third="未分析第三章。",next=service.appendScriptSource(source.ref,source.sha256,source.text+third,
            [{key:"C3",kind:"analytical",title:"三",start:source.text.length,end:source.text.length+third.length}]);
        const ch2={ref:"NewC2.Ch",title:"二",scenes:["NewC2.Sc"]};
        const sc2={ref:"NewC2.Sc",chapter:ch2.ref,title:"二场",location:"未知",details:{mentions:[],perspectives:[]},evidence:[{quote:tail}]};
        const priorScene=n.candidate.scenes[0];
        const revisedScene={...priorScene,title:"前章场次经后章复核",evidence:[{quote:text}]};
        const updatedOverall={...n.candidate.overall,theme:"跨章修订"};
        const impact=[{object:"N",action:"changed",reason:"global revised",evidence:[{start:text.length,end:source.text.length}]},
            {object:priorScene.ref,action:"changed",reason:"later chapter evidence",evidence:[{start:text.length,end:source.text.length}]}];
        const doc2=(ref:string,target:string)=>({...doc(ref,target),evidence:[{quote:tail}]});
        actions.T1=[{name:"stage_read_range",args:{chapterKey:"C3",start:source.text.length,end:next.text.length}},
            {name:"stage_read_range",args:{chapterKey:"C2",start:text.length,end:source.text.length}},
            {name:"stage_submit",args:{candidate:{chapters:[ch2]},finalize:false}},
            {name:"stage_submit",args:{candidate:{scenes:[sc2]},summary:"chapter two",dispositions:[{start:text.length,end:source.text.length,status:"analyzed"}],finalize:true}},null];
        actions.T2=[{name:"stage_read_parent",args:{collection:"chapters"}},
            {name:"stage_submit",args:{candidate:{overall:updatedOverall,scenes:[revisedScene]},summary:"missing impact rejected",impacts:impact.slice(0,1),finalize:true}},
            {name:"stage_submit",args:{summary:"integrated two",impacts:impact,finalize:true}},null];
        actions.T4=[{name:"stage_read_draft",args:{}},{name:"stage_submit",args:{candidate:{chapters:[{...ch2,functionRef:"NewC2.A1"}],scenes:[{...sc2,functionRef:"NewC2.A2"}],analysis:[doc2("NewC2.A1",ch2.ref),doc2("NewC2.A2",sc2.ref)]},summary:"deepened two",finalize:true}},null];
        for(const k of Object.keys(counts))delete counts[k];
        const second={commandId:"stage-second",groupId,model:"gpt-6-luna" as const,sourceSha:next.sha256,expectedKnowledge:"N@1",targetThrough:2,contractSha:sha("fixture"),...profiles,maxAttemptsPerStage:2};
        assert.throws(()=>service!.startScriptStages({...second,sourceSha:source.sha256}),/stale stage source or parent/);
        assert.throws(()=>service!.startScriptStages({...second,expectedKnowledge:null}),/stale stage source or parent/);
        const dbPath=join(root,"story","domain.sqlite");
        const tables=["script_sources","script_source_directories","script_candidates","script_object_revisions","knowledge_document_versions","knowledge_document_commands","professional_identity_counters"];
        const rows=()=>{const db=new DatabaseSync(dbPath,{readOnly:true});try{return tables.map(t=>db.prepare("SELECT * FROM "+t+" ORDER BY rowid").all());}finally{db.close();}};
        const before=rows();
        if(failure==="atomic-publish"){
            const db=new DatabaseSync(dbPath);try{db.exec("CREATE TRIGGER test_fail_revision BEFORE INSERT ON script_object_revisions WHEN NEW.snapshot_ordinal=2 BEGIN SELECT RAISE(ABORT,'injected final object revision failure'); END");}finally{db.close();}
        }else if(failure==="lost-response")cut=true;
        else{
            // Inject a competing head change *inside* the receipt transaction after
            // applicable was computed. The final dual CAS must still abort it.
            const db=new DatabaseSync(dbPath);
            const when="WHEN NEW.applicable=1 AND NEW.state='success' AND EXISTS (SELECT 1 FROM tasks t WHERE t.id=NEW.task_id AND t.task_key='T4')";
            try{
                if(failure==="source-cas"){
                    const blob=new ProjectBlobStore(join(root,"story")).put(Buffer.from(next.text+"第四章。"));
                    db.exec("CREATE TRIGGER test_fail_revision AFTER UPDATE ON attempts "+when+" BEGIN INSERT INTO blobs VALUES ('"+blob.sha256+"',"+blob.bytes+"); INSERT INTO script_sources(project_id,ordinal,sha256,parent_ordinal,append_start) VALUES (NEW.project_id,3,'"+blob.sha256+"',2,"+next.text.length+"); END");
                }else{
                    // Synthetic competing N pointer; no valid N/MD is invented by
                    // production code. Trigger and pointer must be rolled back.
                    db.exec("CREATE TRIGGER test_fail_revision AFTER UPDATE ON attempts "+when+" BEGIN INSERT INTO script_candidates(project_id,ordinal,source_sha,attempt_id,sha256) SELECT project_id,2,source_sha,(SELECT a.id FROM attempts a JOIN tasks t ON a.task_id=t.id WHERE a.project_id=NEW.project_id AND t.process_id=(SELECT process_id FROM tasks WHERE id=NEW.task_id) AND t.task_key='T2' AND a.state='success'),sha256 FROM script_candidates WHERE project_id=NEW.project_id AND ordinal=1; END");
                }
            }finally{db.close();}
        }
        const secondProcess=service.startScriptStages(second);
        for(let i=0;i<400&&!service.snapshot().fault;i++){
            if(modelError)throw modelError;
            await new Promise(r=>setTimeout(r,50));
        }
        assert.ok(service.snapshot().fault);
        const task=service.snapshot().tasks.find(t=>t.key==="T4"&&t.processId===secondProcess.processId)!;
        const pending=service.snapshot().attempts.find(a=>a.taskId===task.id)!;
        assert.equal(pending.state,"unknown");assert.equal(pending.receiptRecorded,false);
        assert.notEqual(task.status,"succeeded");
        assert.equal(service.readScriptCandidate("N@2"),null);
        assert.deepEqual(rows(),before);
        if(failure!=="lost-response"){
            assert.match(service.snapshot().fault!,failure==="source-cas"?/task source mismatch/:failure==="parent-cas"?/stale knowledge parent/:/injected final object revision failure/);
            const db=new DatabaseSync(dbPath);try{db.exec("DROP TRIGGER test_fail_revision");}finally{db.close();}
        }
        assert.deepEqual(service.readScriptCandidate("N@1"),n);
        const lost=await runs.read(canvasId,professionalMainThreadId(canvasId,"script"));
        const oldSeq=seq;
        await service.stop();await runs.close();await close(host);
        await storage.save("privateConfig","director-text-"+lost.threadId,{...lost,status:"running",loadedSkillSha:undefined,finishedAt:undefined},"test");
        await storage.close();storage=await FsStorage.open(join(root,"host"));
        const app2=express();app2.use(express.json({limit:"4mb"}));let posts=0;
        app2.use((req,_res,next)=>{if(req.method==="POST")posts++;next();});
        runs=new DirectorTextRuns(storage,{}, {loadSkill:professionalSkillFiles(resolve("../../plugins/canvas-lab-director"))});
        await runs.ready;mountDirectorText(app2,runs);
        app2.get("/api/storage/chats/:id",async(req,res)=>{res.json(await storage.read("chats",req.params.id));});
        host=createServer(app2);const host2=await listen(host);
        const recovered=await runs.read(canvasId,lost.threadId);
        assert.equal(recovered.status,"completed");assert.deepEqual(recovered.stageResult,lost.stageResult);
        assert.deepEqual(recovered.stageBudget,lost.stageBudget);
        service=new DirectorRuntime(join(root,"story"),{projectId,canvasId,sceneId:"scope"},"python3",undefined,{scriptStage:nativeScriptStageExecutor(host2)});
        let n2;
        for(let i=0;i<400;i++){
            const snap=service.snapshot();
            if(modelError)throw modelError;
            if(snap.fault||snap.tasks.some(t=>t.status==="failed"))throw Error(JSON.stringify({fault:snap.fault,tasks:snap.tasks,host:await runs.read(canvasId,professionalMainThreadId(canvasId,"script")).catch(()=>null)}));
            n2=service.readScriptCandidate("N@2");if(n2)break;
            await new Promise(r=>setTimeout(r,50));
        }
        assert.ok(n2);assert.equal(n2.candidate.sourceRef,"S@2");assert.equal(seq,oldSeq);assert.equal(posts,0);
        assert.equal(n2.candidate.coverage?.chapters.length,2);
        assert.equal(n2.candidate.coverage?.sourceLength,next.text.length);
        assert.deepEqual(n2.candidate.chapters[0],n.candidate.chapters[0]);
        assert.equal(n2.candidate.scenes[0].title,revisedScene.title);
        assert.equal(n2.candidate.overall.theme,updatedOverall.theme);
        assert.equal(n2.candidate.scenes[0].ref,priorScene.ref);
        assert.deepEqual(service.readScriptObjectRevision(priorScene.ref+".v1")?.body,{kind:"scene",object:priorScene});
        assert.deepEqual(service.readScriptObjectRevision(priorScene.ref+".v2")?.body,{kind:"scene",object:n2.candidate.scenes[0]});
        assert.equal(service.listScriptObjectRevisions().find(x=>x.objectRef===n.candidate.chapters[0].ref)?.version,1);
        const settled=service.snapshot().attempts.find(a=>a.id===pending.id)!;
        assert.equal(settled.state,"success");assert.equal(settled.receiptRecorded,true);
        assert.deepEqual(n2.candidate.analysis[0],n.candidate.analysis[0]);
        assert.deepEqual(service.readScriptCandidate("N@1"),n);
        const oldDoc=n.candidate.analysis[0].document!;
        assert.equal(oldDoc.status,"bound");
        if(oldDoc.status==="bound")assert.equal(service.readKnowledge(oldDoc.ref)?.sha256,oldDoc.sha256);
        assert.equal(service.snapshot().tasks.filter(t=>t.status==="succeeded").length,8);
        assert.deepEqual(counts,{T0:2,T1:5,T2:4,T4:3});

    }finally{await service?.stop();await runs?.close();await storage.close();await close(host);await close(model);await rm(root,{recursive:true,force:true});}
});
