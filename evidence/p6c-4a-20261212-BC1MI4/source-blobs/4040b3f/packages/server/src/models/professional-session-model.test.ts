import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import type { ArchiveThread } from "@infinite-canvas/shared/chat";
import { chatSyncBaseline, nextRecordUpdatedAt, storedChatSyncRecord } from "@infinite-canvas/shared/storage-data";
import { strataProfessionalModel } from "@infinite-canvas/shared/professional-model-route";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import type { ModelChannel } from "@infinite-canvas/shared/channels";
import { FsStorage } from "../storage/fs-storage.js";
import { DirectorTextRuns, siwcSessionHeaders, type ProfessionalModelExecution } from "./director-text.js";

const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
const chatChoice={groupId:"chat-group",model:"gpt-6-luna" as const};
const localChoice={groupId:"local-group",model:strataProfessionalModel};
const channels:ModelChannel[]=[
    {id:"chat",name:"ChatGPT",baseUrl:"http://127.0.0.1:17390",groups:[{id:chatChoice.groupId,name:"chat",apiKey:"fixture",models:[{name:chatChoice.model,capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]},
    {id:"local",name:"Strata",baseUrl:"http://127.0.0.1:8083",groups:[{id:localChoice.groupId,name:"512K",apiKey:"",models:[{name:localChoice.model,capability:"text"}]}]},
];
test("model-bound sessions archive rather than transfer history; inherit bindings; gate Strata; persist refresh",async()=>{
    const root=await mkdtemp(join(tmpdir(),"war179-model-session-"));
    const storage=await FsStorage.open(root);
    let runs:DirectorTextRuns|undefined;
    let release=()=>{};
    const held=new Promise<void>(r=>{release=r;});
    const seen:string[]=[];
    const gate:ProfessionalModelExecution=async(input)=>{
        seen.push(input.model);
        await held;
        throw new ModelExecutionError("MODEL_BUSY","fixture gate denies GPU load");
    };
    const markdown="Fixture skill",skill={markdown,sha256:hash(markdown)};
    const skills={script:skill,entity:skill,director:skill};
    const projectId="fixture-war179",now=new Date().toISOString();
    try{
        await storage.save("projects",projectId,{id:projectId,schemaVersion:1,title:projectId,createdAt:now,updatedAt:now,nodes:[],connections:[]},"test");
        await storage.save("privateChannels","channels",channels,"test");
        runs=new DirectorTextRuns(storage,skills);
        await runs.ready;
        await assert.rejects(runs.spawn({projectId,role:"entity",...localChoice}),/CHANNEL_UNSUPPORTED/);
        await runs.close();
        runs=new DirectorTextRuns(storage,skills,{withModelExecution:gate});
        await runs.ready;
        await assert.rejects(runs.spawn({projectId,role:"director",...localChoice}),/CHANNEL_UNSUPPORTED/);
        const main=await runs.spawn({projectId,role:"entity"});
        assert.equal(main.model,chatChoice.model);
        assert.equal(main.modelBinding?.providerId,"chatgpt-siwc");
        const side=await runs.spawn({projectId,role:"entity",parentThreadId:main.threadId});
        assert.equal(side.modelBinding?.executionIdentity,main.modelBinding?.executionIdentity);
        await assert.rejects(runs.spawn({projectId,role:"entity",parentThreadId:main.threadId,...localChoice}),/FORK_CONFIG_MISMATCH/);
        const raw=(await storage.read<ArchiveThread>("chats",main.threadId))!;
        const marker="fixture old provider-only transcript";
        const messages=[...raw.value!.messages,{role:"assistant" as const,content:marker}];
        const changed={...raw.value!,updatedAt:nextRecordUpdatedAt(raw.value!.updatedAt),messages,contextMessages:messages};
        assert.notEqual(await storage.writeManagedChat(main.threadId,storedChatSyncRecord({key:main.threadId,value:changed}),hash(chatSyncBaseline(storedChatSyncRecord(raw)))),false);
        await storage.save("privateChannels","channels",[{...channels[0],baseUrl:"http://127.0.0.1:17391"},channels[1]],"test");
        await assert.rejects(runs.chat({projectId,threadId:main.threadId,prompt:"no drift"}),/MODEL_CONFIG_CHANGED/);
        await storage.save("privateChannels","channels",channels,"test");
        const local=await runs.manage({projectId,threadId:main.threadId,expectedRunId:main.runId,action:"replace",selection:localChoice});
        assert.ok(local);
        assert.equal(local.modelBinding?.providerId,"strata");
        assert.equal(local.modelBinding?.profileId,"qwen4-512k");
        assert.notEqual(local.modelBinding?.executionIdentity,main.modelBinding?.executionIdentity);
        const next=(await storage.read<ArchiveThread>("chats",local.threadId))!.value!;
        assert.ok(!JSON.stringify(next).includes(marker));
        const history=(await runs.listAgents(projectId)).find(a=>a.archived&&a.role==="entity"&&!a.parentThreadId);
        assert.ok(history);
        assert.ok(JSON.stringify((await storage.read("chats",history.threadId))?.value).includes(marker));
        assert.equal((await runs.read(projectId,side.threadId)).archived,true);
        const localSide=await runs.spawn({projectId,role:"entity",parentThreadId:local.threadId});
        assert.equal(localSide.model,localChoice.model);
        assert.equal(localSide.modelBinding?.executionIdentity,local.modelBinding?.executionIdentity);
        await runs.close();
        runs=new DirectorTextRuns(storage,skills,{withModelExecution:gate});
        await runs.ready;
        assert.deepEqual((await runs.read(projectId,local.threadId)).modelBinding,local.modelBinding);
        const active=await runs.chat({projectId,threadId:local.threadId,prompt:"fixture gate only"});
        assert.equal(active.status,"running");
        await assert.rejects(runs.manage({projectId,threadId:local.threadId,expectedRunId:active.runId,action:"replace",selection:chatChoice}),/THREAD_BUSY/);
        release();
        let settled=await runs.read(projectId,local.threadId);
        for(let i=0;i<100&&settled.status==="running";i++){await delay(20);settled=await runs.read(projectId,local.threadId);}
        assert.equal(settled.status,"failed");
        assert.equal(settled.error,"STRATA_MODEL_BUSY");
        assert.deepEqual(seen,[localChoice.model]);
        const back=await runs.manage({projectId,threadId:local.threadId,expectedRunId:settled.runId,action:"replace",selection:chatChoice});
        assert.ok(back);
        assert.equal(back.modelBinding?.providerId,"chatgpt-siwc");
        const oldHeaders=siwcSessionHeaders(channels[0].baseUrl,main),newHeaders=siwcSessionHeaders(channels[0].baseUrl,back);
        assert.notEqual(oldHeaders["x-canvas-siwc-session"],newHeaders["x-canvas-siwc-session"]);
        assert.equal(oldHeaders["x-canvas-siwc-affinity"],newHeaders["x-canvas-siwc-affinity"]);
        assert.deepEqual(siwcSessionHeaders(channels[1].baseUrl,local),{});
    }finally{release();await runs?.close();await storage.close();await rm(root,{recursive:true,force:true});}
});

test("Strata terminal receipt is durable before cleanup but not visible as final until confirmed",async()=>{
    const originalFetch=globalThis.fetch;
    for(const scenario of ["completed","cleanup-failed","truncated","http-401"] as const){
        const root=await mkdtemp(join(tmpdir(),"war179-cleanup-race-"));
        const storage=await FsStorage.open(root);
        let runs:DirectorTextRuns|undefined,release=()=>{},entered=()=>{};
        const held=new Promise<void>(r=>release=r),innerDone=new Promise<void>(r=>entered=r);
        let requestCount=0;
        globalThis.fetch=async(input,init)=>{
            assert.equal(String(input),"http://127.0.0.1:8083/v1/responses");
            requestCount++;
            const payload=JSON.parse(String(init?.body));
            assert.equal(payload.reasoning.effort,"xhigh");
            if(scenario==="http-401")return Response.json({error:{message:"local auth failure"}},{status:401});
            const item={type:"message",id:"msg_fixture"};
            const frames=[
                {type:"response.created",response:{id:"resp_fixture",created_at:1,model:localChoice.model}},
                {type:"response.output_item.added",output_index:0,item},
                {type:"response.output_text.delta",item_id:item.id,output_index:0,delta:"fixture local reply"},
                {type:"response.output_item.done",output_index:0,item},
                ...(scenario==="truncated"?[]:[{type:"response.completed",response:{usage:{input_tokens:17,output_tokens:4,total_tokens:21,input_tokens_details:{cached_tokens:3},output_tokens_details:{reasoning_tokens:0}}}}])
            ];
            return new Response(frames.map(v=>"data: "+JSON.stringify(v)+"\n\n").join(""),{headers:{"content-type":"text/event-stream"}});
        };
        const gate:ProfessionalModelExecution=async(_input,signal,execute)=>{
            const result=await execute(signal);entered();await held;
            if(scenario==="cleanup-failed")throw new ModelExecutionError("MODEL_TASK_PAUSED","fixture unconfirmed cleanup");
            return result;
        };
        const markdown="Fixture skill",skill={markdown,sha256:hash(markdown)},projectId="fixture-cleanup",now=new Date().toISOString();
        try{
            await storage.save("projects",projectId,{id:projectId,schemaVersion:1,title:projectId,createdAt:now,updatedAt:now,nodes:[],connections:[]},"test");
            await storage.save("privateChannels","channels",channels,"test");
            runs=new DirectorTextRuns(storage,{entity:skill},{withModelExecution:gate});await runs.ready;
            const main=await runs.spawn({projectId,role:"entity",...localChoice});
            const active=await runs.chat({projectId,threadId:main.threadId,prompt:"fixture cleanup race"});
            await Promise.race([innerDone,delay(5000).then(()=>{throw Error("fixture inner timeout")})]);
            const durable=(await storage.read<any>("privateConfig","director-text-"+main.threadId))!.value!;
            assert.equal(durable.status,scenario==="truncated"||scenario==="http-401"?"failed":"completed",JSON.stringify(durable));
            assert.equal(durable.resourceCleanupPending,true);
            if(scenario==="truncated")assert.equal(durable.error,"STRATA_PROTOCOL_ERROR");
            if(scenario==="http-401")assert.equal(durable.error,"STRATA_HTTP_401");
            const pending=await runs.read(projectId,main.threadId);
            assert.equal(pending.status,"running");assert.equal(pending.error,undefined);
            const listed=(await runs.listAgents(projectId)).find(r=>r.threadId===main.threadId)!;
            assert.equal(listed.status,"running");assert.equal(listed.canStop,false);
            await assert.rejects(runs.stop({projectId,threadId:main.threadId,expectedRunId:active.runId}),/DELIVERY_PENDING/);
            await assert.rejects(runs.manage({projectId,threadId:main.threadId,expectedRunId:active.runId,action:"replace",selection:chatChoice}),/THREAD_BUSY/);
            release();await runs.close();
            const final=await runs.read(projectId,main.threadId);
            assert.equal(final.status,scenario==="completed"?"completed":"failed");
            assert.equal(final.resourceCleanupPending,undefined);
            if(scenario==="cleanup-failed"){
                assert.equal(final.error,"STRATA_MODEL_TASK_PAUSED");
                assert.equal(final.usage?.inputTokens,17);
            }
            const ar=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
            if(scenario==="completed"||scenario==="cleanup-failed")assert.equal(ar.items.at(-1)?.text,"fixture local reply");
            else assert.equal(ar.items.at(-1)?.role,"error");
            assert.equal(ar.items.filter(i=>i.role==="user"&&i.text==="fixture cleanup race").length,1);
            assert.equal(requestCount,1);
            runs=new DirectorTextRuns(storage,{entity:skill},{withModelExecution:gate});await runs.ready;
            assert.equal((await runs.read(projectId,main.threadId)).status,final.status);
        }finally{release();await runs?.close();await storage.close();await rm(root,{recursive:true,force:true});globalThis.fetch=originalFetch;}
    }
});
