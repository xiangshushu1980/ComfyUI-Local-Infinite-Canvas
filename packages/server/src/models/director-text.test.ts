import assert from "node:assert/strict";
import {test} from "node:test";
import {createHash, randomUUID} from "node:crypto";
import {mkdtemp, rm, mkdir, writeFile} from "node:fs/promises";
import {tool} from "ai";
import {z} from "zod";
import {professionalSkillFiles,readScriptMethod,scriptMethodNames} from "./professional-skill-files.js";
import {tmpdir} from "node:os";
import {join} from "node:path";
import type {ArchiveThread} from "@infinite-canvas/shared/chat";
import {storedChatSyncRecord} from "@infinite-canvas/shared/storage-data";
import {FsStorage} from "../storage/fs-storage.js";
import {completeTextContext, inheritedProfessionalInputs, DirectorTextRuns, professionalMainThreadId, siwcSessionHeaders, professionalBaseConfigHash} from "./director-text.js";

test("SIWC affinity groups are stable across independent threads but separate projects, roles, models and channels",()=>{
    const origin="http://127.0.0.1:17390/v1";
    const run={projectId:"project-a",threadId:"thread-a",groupId:"group-a",model:"gpt-6-luna",role:"script"};
    const a=siwcSessionHeaders(origin,run),b=siwcSessionHeaders(origin,{...run,threadId:"thread-b"});
    assert.match(a["x-canvas-siwc-affinity"],/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.equal(a["x-canvas-siwc-affinity"],b["x-canvas-siwc-affinity"]);
    assert.notEqual(a["x-canvas-siwc-session"],b["x-canvas-siwc-session"]);
    assert.deepEqual(a,siwcSessionHeaders(origin,run));
    for(const change of [{projectId:"project-b"},{role:"entity"},{model:"gpt-6.2-sol"},{groupId:"group-b"}]){
        assert.notEqual(a["x-canvas-siwc-affinity"],siwcSessionHeaders(origin,{...run,...change})["x-canvas-siwc-affinity"]);
    }
    assert.deepEqual(siwcSessionHeaders("https://api.openai.com/v1",run),{});
    assert.deepEqual(siwcSessionHeaders("http://127.0.0.1:17391/v1",run),{});
});

test("versioned affinity shares across projects and threads only for the same effective base profile and channel/model",()=>{
    const origin="http://127.0.0.1:17390/v1";
    const run={projectId:"p1",threadId:"t1",groupId:"g1",model:"gpt-6-luna",role:"script",baseConfigHash:"a".repeat(64)};
    const a=siwcSessionHeaders(origin,run);
    for(const change of [{projectId:"p2"},{threadId:"t2"}]){
        const b=siwcSessionHeaders(origin,{...run,...change});
        assert.equal(a["x-canvas-siwc-affinity"],b["x-canvas-siwc-affinity"]);
        assert.notEqual(a["x-canvas-siwc-session"],b["x-canvas-siwc-session"]);
    }
    for(const change of [{baseConfigHash:"b".repeat(64)},{role:"entity"},{model:"gpt-6.1-terra"},{groupId:"g2"}]){
        assert.notEqual(a["x-canvas-siwc-affinity"],siwcSessionHeaders(origin,{...run,...change})["x-canvas-siwc-affinity"]);
    }
    assert.deepEqual(siwcSessionHeaders(origin,run),a);
});
test("effective manifest fingerprints real tool schemas, order, descriptions, namespaces and instruction bytes",async()=>{
    const make=(description="read",schema=z.object({ref:z.string()}),namespace="canvas_1")=>tool({description,inputSchema:schema,providerOptions:{openai:{namespace:{name:namespace,description:"tools"}}}});
    const tools={read:make(),mcp_example:make()};
    const h=await professionalBaseConfigHash("script","system\\nAGENTS\\nSKILL",tools);
    assert.match(h,/^[a-f0-9]{64}$/);
    assert.equal(h,await professionalBaseConfigHash("script","system\\nAGENTS\\nSKILL",{read:make(),mcp_example:make()}));
    for(const instructions of ["system2\\nAGENTS\\nSKILL","system\\nAGENTS2\\nSKILL","system\\nAGENTS\\nSKILL2"]){
        assert.notEqual(h,await professionalBaseConfigHash("script",instructions,tools));
    }
    for(const changed of [{read:make("read revised"),mcp_example:make()},
        {read:tool({description:"read",inputSchema:z.object({ref:z.number()})}),mcp_example:make()},
        {read:make("read",undefined,"canvas_2"),mcp_example:make()},
        {mcp_example:make(),read:make()},
        {read:make()}]){
        assert.notEqual(h,await professionalBaseConfigHash("script","system\\nAGENTS\\nSKILL",changed));
    }
    assert.notEqual(h,await professionalBaseConfigHash("entity","system\\nAGENTS\\nSKILL",tools));
});
test("professional skill files reload selected role AGENTS and Skill without restart",async()=>{
    const dir=await mkdtemp(join(tmpdir(),"professional-config-files-"));
    try{
        for(const role of ["script","entity","director"]){
            const sub=join(dir,"skills",role+"-skill");
            await mkdir(sub,{recursive:true});
            await writeFile(join(sub,"AGENTS.md"),"agents "+role);
            if(role!=="director")await writeFile(join(sub,"SKILL.md"),"skill "+role);
        }
        await mkdir(join(dir,"src"));
        await writeFile(join(dir,"src","skills.json"),JSON.stringify({"SKILL.md":{markdown:"skill director"}}));
        const load=professionalSkillFiles(dir);
        const a=await load("script"),b=await load("entity"),c=await load("director");
        assert.equal(c?.agentsMarkdown,"agents director");
        assert.equal(c?.markdown,"skill director");
        assert.equal(a?.agentsMarkdown,"agents script");
        await writeFile(join(dir,"skills/script-skill/AGENTS.md"),"agents changed");
        const a2=await load("script");
        assert.equal(a2?.agentsMarkdown,"agents changed");
        assert.equal(a2?.sha256,a?.sha256);
        await writeFile(join(dir,"skills/script-skill/SKILL.md"),"skill changed");
        const a3=await load("script");
        assert.notEqual(a3?.sha256,a?.sha256);
        assert.deepEqual(await load("entity"),b);
        assert.deepEqual(await load("director"),c);
    }finally{await rm(dir,{recursive:true,force:true});}
});

test("D7 stage skill selects contracts and only required methods; legacy path and hashes remain stable",async()=>{
    const dir=await mkdtemp(join(tmpdir(),"script-stage-skill-"));
    try{
        const sub=join(dir,"skills","script-skill");
        await mkdir(join(sub,"contracts"),{recursive:true});
        await mkdir(join(sub,"methods"),{recursive:true});
        await writeFile(join(sub,"AGENTS.md"),"agents");
        await writeFile(join(sub,"SKILL.md"),"core");
        await writeFile(join(sub,"contracts","d6-legacy.md"),"legacy");
        for(const stage of ["T0","T1","T2","T4"])await writeFile(join(sub,"contracts",stage+".md"),"contract "+stage);
        for(const name of scriptMethodNames)await writeFile(join(sub,"methods",name+".md"),"method "+name);
        const load=professionalSkillFiles(dir);
        const legacy=await load("script"),t0=await load("script","T0"),t1=await load("script","T1"),t4=await load("script","T4");
        assert.equal(legacy?.markdown,"legacy");
        assert.equal(t0?.markdown,"core\n\ncontract T0");
        assert.match(t1!.markdown,/method fact-analysis/);
        assert.match(t1!.markdown,/method temporal-analysis/);
        assert.doesNotMatch(t1!.markdown,/method motif-theme/);
        assert.match(t4!.markdown,/method motif-theme/);
        assert.notEqual(t1!.sha256,t4!.sha256);
        assert.equal(t1!.sha256,createHash("sha256").update(t1!.markdown).digest("hex"));
        await writeFile(join(sub,"methods","motif-theme.md"),"changed");
        assert.deepEqual(await load("script","T1"),t1);
        assert.notEqual((await load("script","T4"))!.sha256,t4!.sha256);
        assert.equal((await readScriptMethod(dir,"motif-theme")).markdown,"changed");
        await assert.rejects(readScriptMethod(dir,"../SKILL" as never),/SCRIPT_METHOD_UNKNOWN/);
        await assert.rejects(load("entity","T1"),/SCRIPT_STAGE_INVALID/);
        await rm(join(sub,"methods","fact-analysis.md"));
        await assert.rejects(load("script","T1"),/ENOENT/);
        assert.deepEqual(await load("script"),legacy);
    }finally{await rm(dir,{recursive:true,force:true});}
});

const call = {role:"assistant" as const,content:[{type:"tool-call",toolCallId:"c1",toolName:"director_skill",input:{file:"SKILL.md"}}]};
const result = {role:"tool" as const,content:[{type:"tool-result",toolCallId:"c1",toolName:"director_skill",output:{type:"text",value:"skill"}}]};
const full: ArchiveThread["messages"] = [{role:"user",content:"Read skill"},call,result,{role:"assistant",content:"Done"}];
test("Director background context accepts complete tool pairs, rejects incomplete or unsupported input",()=>{
    assert.equal(completeTextContext(full),true);
    assert.equal(completeTextContext(full.slice(0,2)),false);
    assert.equal(completeTextContext([result]),false);
    assert.equal(completeTextContext([call,{role:"user",content:"new turn"},result]),false);
    assert.equal(completeTextContext([call,{role:"tool",content:[{...result.content[0],toolCallId:"wrong"}]}]),false);
    assert.equal(completeTextContext([{role:"user",content:[{type:"file",data:"image:example"}]}]),false);
});

test("Director text host recovers interrupted status without retry; project, fork and duplicate boundaries",async()=>{
    const dir=await mkdtemp(join(tmpdir(),"canvas-director-text-test-"));
    const storage=await FsStorage.open(dir);
    let runs: DirectorTextRuns|undefined;
    try{
        const markdown="Fixture skill",sha256=createHash("sha256").update(markdown).digest("hex");
        const projectId="e0-text-fixture",otherProject="other-fixture",groupId="fixture-group";
        const now=new Date().toISOString();
        for(const id of [projectId,otherProject])await storage.save("projects",id,{id,schemaVersion:1,title:id,createdAt:now,updatedAt:now,nodes:[],connections:[]},"test");
        await storage.save("privateChannels","channels",[{id:"fixture-channel",name:"fixture",baseUrl:"http://127.0.0.1:1",groups:[{id:groupId,name:"fixture",apiKey:"fixture-only-not-a-real-key",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]}],"test");
        const parent={projectId,threadId:randomUUID(),runId:randomUUID(),groupId,model:"gpt-6-luna" as const,prompt:"seed"};
        const fingerprint=createHash("sha256").update(JSON.stringify(parent)).digest("hex");
        const {prompt:_,...base}=parent;
        await storage.save("privateConfig","director-text-"+parent.threadId,{...base,role:"director",skillSha:sha256,fingerprint,status:"running",startedAt:Date.now()},"test");
        assert.throws(()=>new DirectorTextRuns(storage,{markdown,sha256:"wrong"}),/SHA_MISMATCH/);
        runs=new DirectorTextRuns(storage,{markdown,sha256}); await runs.ready;
        const restored=await runs.read(projectId,parent.threadId);
        assert.equal(restored.status,"interrupted");assert.equal(restored.error,"HOST_RESTARTED");
        await assert.rejects(runs.read(otherProject,parent.threadId),/RUN_NOT_FOUND/);
        assert.equal((await runs.submit(parent)).status,"interrupted");
        await assert.rejects(runs.submit({...parent,prompt:"different"}),/RUN_CONFLICT/);
        await assert.rejects(runs.submit({...parent,projectId:otherProject}),/PROJECT_MISMATCH/);
        await assert.rejects(runs.submit({...parent,projectId:"nonexistent"}),/PROJECT_NOT_FOUND/);
        await assert.rejects(runs.submit({...parent,runId:randomUUID(),expectedRunId:parent.runId}),/STALE_OR_INCOMPATIBLE_THREAD/);
        const fork={...parent,threadId:randomUUID(),runId:randomUUID(),parentThreadId:parent.threadId,prompt:"fork"};
        await assert.rejects(runs.submit(fork),/FORK_NO_COMPLETE_CONTEXT/);
        await assert.rejects(runs.submit({...fork,projectId:otherProject}),/RUN_NOT_FOUND/);
        await storage.writeManagedChat(parent.threadId,storedChatSyncRecord({key:parent.threadId,value:{id:parent.threadId,projectId,title:"incomplete",updatedAt:now,items:[],messages:full.slice(0,2)}}),null);
        await assert.rejects(runs.submit(fork),/INCOMPLETE_TEXT_CONTEXT/);
        assert.equal(await storage.read("privateConfig","director-text-"+fork.threadId),null);
        await assert.rejects(storage.save("chats",parent.threadId,{id:parent.threadId,projectId,title:"ordinary writer",updatedAt:now,items:[],messages:full},"director-text"),{code:"STORAGE_INVALID"});
    }finally{await runs?.close();await storage.close();await rm(dir,{recursive:true,force:true})}
});

test("Professional role snapshots reject wrong Skill, role and fork task; all roles retain native archive",async()=>{
    const dir=await mkdtemp(join(tmpdir(),"canvas-professional-role-test-"));
    const storage=await FsStorage.open(dir);
    let runs:DirectorTextRuns|undefined;
    try{
        const roles=["script","entity","director"] as const;
        const skills=Object.fromEntries(roles.map(role=>[role,{markdown:role,sha256:createHash("sha256").update(role).digest("hex")}]));
        assert.throws(()=>new DirectorTextRuns(storage,{script:{markdown:"script",sha256:"wrong"}}),/SCRIPT_SKILL_SHA_MISMATCH/);
        const projectId="professional-test",groupId="fixture",now=new Date().toISOString();
        await storage.save("projects",projectId,{id:projectId,schemaVersion:1,title:projectId,createdAt:now,updatedAt:now,nodes:[],connections:[]},"test");
        await storage.save("privateChannels","channels",[{id:"fixture",name:"fixture",baseUrl:"http://127.0.0.1:1",groups:[{id:groupId,name:"fixture",apiKey:"fixture",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]}],"test");
        runs=new DirectorTextRuns(storage,skills);await runs.ready;
        for(const role of roles){
            const input={projectId,groupId,model:"gpt-6-luna" as const,role,taskId:"task-"+role,threadId:randomUUID(),runId:randomUUID(),prompt:"probe"};
            const {prompt:_,...base}=input;
            const sha256=skills[role].sha256;
            await storage.save("privateConfig","director-text-"+input.threadId,{...base,status:"completed",fingerprint:createHash("sha256").update(JSON.stringify(input)).digest("hex"),skillSha:sha256,startedAt:Date.now()},"test");
            await storage.writeManagedChat(input.threadId,storedChatSyncRecord({key:input.threadId,value:{id:input.threadId,projectId,title:role,updatedAt:now,managedRole:role,items:[],messages:full}}),null);
            assert.equal((await runs.read(projectId,input.threadId)).role,role);
            const fork={...input,threadId:randomUUID(),runId:randomUUID(),parentThreadId:input.threadId};
            await assert.rejects(runs.submit({...fork,role:role==="script"?"entity":"script"}),/FORK_CONFIG_MISMATCH/);
            await assert.rejects(runs.submit({...fork,taskId:"wrong"}),/FORK_CONFIG_MISMATCH/);
            await assert.rejects(runs.submit({...input,runId:randomUUID(),expectedRunId:input.runId,role:role==="script"?"entity":"script"}),/STALE_OR_INCOMPATIBLE_THREAD/);
        }
    }finally{await runs?.close();await storage.close();await rm(dir,{recursive:true,force:true})}
});

test("failed first script run can explicitly start a new task; both tools share native namespace",async()=>{
    const {createServer}=await import("node:http");
    const {once}=await import("node:events");
    const dir=await mkdtemp(join(tmpdir(),"canvas-script-recovery-"));
    const storage=await FsStorage.open(dir);
    const payloads:any[]=[];
    const server=createServer(async(req,res)=>{
        const chunks=[];for await(const c of req)chunks.push(c);
        payloads.push(JSON.parse(Buffer.concat(chunks).toString()));
        res.writeHead(payloads.length===1?400:401,{"content-type":"application/json"});res.end(JSON.stringify({error:{message:"fixture failure",type:"invalid_request_error"}}));
    });
    server.listen(0,"127.0.0.1");await once(server,"listening");
    let runs:DirectorTextRuns|undefined;
    try{
        const projectId="script-recovery",groupId="fixture",now=new Date().toISOString();
        const markdown="Fixture script skill",sha256=createHash("sha256").update(markdown).digest("hex");
        const text="fixture source";
        const scriptSource={ref:"S@1" as const,sha256:createHash("sha256").update(text).digest("hex"),text};
        await storage.save("projects",projectId,{id:projectId,schemaVersion:1,title:projectId,createdAt:now,updatedAt:now,nodes:[],connections:[]},"test");
        await storage.save("privateChannels","channels",[{id:"fixture",name:"fixture",baseUrl:"http://127.0.0.1:"+(server.address() as {port:number}).port,groups:[{id:groupId,name:"fixture",apiKey:"fixture",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]}],"test");
        runs=new DirectorTextRuns(storage,{script:{markdown,sha256}});await runs.ready;
        const runId=randomUUID();
        const input={projectId,groupId,model:"gpt-6-luna" as const,role:"script" as const,taskId:"first",threadId:professionalMainThreadId(projectId,"script"),runId,prompt:"probe",scriptSource,execution:{projectId:"business-fixture",canvasId:projectId,taskId:"first",attemptId:runId,requestSha:"0".repeat(64),sourceSha:scriptSource.sha256,expectedParent:null}};
        await runs.submit(input);
        const terminal=async()=>{for(let i=0;i<100;i++){const state=await runs!.read(projectId,input.threadId);if(state.status!=="running")return state;await new Promise(r=>setTimeout(r,20));}throw Error("timeout");};
        const first=await terminal();assert.equal(first.status,"failed");assert.equal(first.error,"MODEL_HTTP_400");
        assert.equal(payloads.length,1);
        const ns=payloads[0].tools.find((x:any)=>x.type==="namespace"&&x.name==="canvas_1");
        assert.deepEqual(ns.tools.map((x:any)=>x.name).sort(),["creative_decision_read","knowledge_catalog","knowledge_read","script_candidate_stage","script_skill","script_source"]);
        const nextRunId=randomUUID();
        const next={...input,runId:nextRunId,taskId:"second",execution:{...input.execution,taskId:"second",attemptId:nextRunId},expectedRunId:input.runId};
        await assert.rejects(runs.submit({...next,taskId:input.taskId,execution:{...next.execution,taskId:input.taskId}}),/STALE_OR_INCOMPATIBLE_THREAD/);
        await runs.submit(next);const second=await terminal();assert.equal(second.runId,next.runId);assert.equal(second.error,"CHATGPT_SUBSCRIPTION_RELOGIN_REQUIRED");
        assert.equal(payloads.length,2);
        const history=await storage.read<any>("privateConfig","director-text-history-"+input.runId);
        assert.equal(history?.value.runId,input.runId);assert.equal(history?.value.status,"failed");
        assert.equal(await storage.read("chats",input.threadId),null);
    }finally{await runs?.close();await storage.close();server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await rm(dir,{recursive:true,force:true});}
});

test("native continuation reuses exact Skill and script tool results, not prose or stale/partial context",()=>{
    const markdown="Fixture Skill",skill={markdown,sha256:createHash("sha256").update(markdown).digest("hex")};
    const text="甲说你好。\n乙回答。",scriptSource={ref:"S@1" as const,text,sha256:createHash("sha256").update(text).digest("hex")};
    const lines=[{quote:"甲说你好。",start:0,end:5},{quote:"乙回答。",start:6,end:10}];
    const pair=(toolName:string,id:string,input:object,value:object):ArchiveThread["messages"]=>[
        {role:"assistant",content:[{type:"tool-call",toolName,toolCallId:id,input}]},
        {role:"tool",content:[{type:"tool-result",toolName,toolCallId:id,output:{type:"json",value}}]}
    ] as ArchiveThread["messages"];
    const context:ArchiveThread["messages"]=[
        {role:"user",content:"first"},
        ...pair("script_skill","a",{file:"SKILL.md"},{file:"SKILL.md",...skill}),
        ...pair("script_source","b",{ref:"S@1"},{...scriptSource,lines}),
        {role:"assistant",content:"completed"}
    ];
    const expected=[{file:"SKILL.md",sha256:skill.sha256},{file:"S@1",sha256:scriptSource.sha256}];
    assert.deepEqual(inheritedProfessionalInputs(context,"script",skill,scriptSource),expected);
    assert.deepEqual(inheritedProfessionalInputs([...context,...pair("script_skill","c",{file:"SKILL.md"},{file:"SKILL.md",...skill})],"script",skill,scriptSource),expected);
    assert.deepEqual(inheritedProfessionalInputs([], "script",skill,scriptSource),[]);
    assert.deepEqual(inheritedProfessionalInputs(context.slice(0,4),"script",skill,scriptSource),[]);
    assert.deepEqual(inheritedProfessionalInputs(context,"script",{...skill,markdown:"changed",sha256:"0".repeat(64)},scriptSource),expected.slice(1));
    assert.deepEqual(inheritedProfessionalInputs(context,"script",skill,{...scriptSource,text:"changed",sha256:"1".repeat(64)}),expected.slice(0,1));
    assert.deepEqual(inheritedProfessionalInputs([{role:"assistant",content:JSON.stringify(expected)}],"script",skill,scriptSource),[]);
    const wrongLines=structuredClone(context);
    (wrongLines[4] as any).content[0].output.value.lines[0].end=4;
    assert.deepEqual(inheritedProfessionalInputs(wrongLines,"script",skill,scriptSource),expected.slice(0,1));
    assert.deepEqual(inheritedProfessionalInputs(context,"entity",skill),[]);
});

test("Spawn creates one main conversation per role; native chat and unlimited Side Talk snapshots use the same host",async()=>{
    const {createServer}=await import("node:http");
    const {once}=await import("node:events");
    const dir=await mkdtemp(join(tmpdir(),"canvas-npc-interactive-"));
    const storage=await FsStorage.open(dir);
    const payloads:any[]=[];
    const writes:{projectId:string;name:string;input:unknown}[]=[];
    const server=createServer(async(req,res)=>{
        const chunks=[];for await(const c of req)chunks.push(c);
        const payload=JSON.parse(Buffer.concat(chunks).toString());payloads.push(payload);
        const seq=payloads.length;
        const input=JSON.stringify(payload.input);
        const toolOutput=payload.input.some((x:any)=>x.type==="function_call_output");
        const hasCanvasTool=payload.tools.some((x:any)=>x.type==="namespace"&&x.tools?.some((t:any)=>t.name==="canvas_create_text_nodes"));
        const didDraft=payload.input.some((x:any)=>x.type==="function_call"&&x.name==="canvas_create_text_nodes");
        const needsSkill=!toolOutput;
        const name=needsSkill?"script_skill":hasCanvasTool&&!didDraft&&JSON.stringify(payload.input).includes("create independent draft")?"canvas_create_text_nodes":undefined;
        const text="fixture reply "+seq;
        const response={id:"resp_"+seq,created_at:Math.floor(Date.now()/1000),model:"gpt-6-luna"};
        res.writeHead(200,{"content-type":"text/event-stream","cache-control":"no-cache"});
        const send=(event:object)=>res.write("data: "+JSON.stringify(event)+"\n\n");
        send({type:"response.created",response});
        await new Promise(r=>setTimeout(r,35));
        if(name){
            const args=JSON.stringify(name==="script_skill"?{file:"SKILL.md"}:{items:[{title:"Fixture draft",text:"test"}]});
            const item={type:"function_call",id:"fc_"+seq,call_id:"call_"+seq,name,namespace:"canvas_1",arguments:""};
            send({type:"response.output_item.added",output_index:0,item});
            send({type:"response.function_call_arguments.delta",item_id:item.id,output_index:0,delta:args});
            send({type:"response.function_call_arguments.done",item_id:item.id,output_index:0,arguments:args});
            send({type:"response.output_item.done",output_index:0,item:{...item,arguments:args,status:"completed"}});
        }else{
            const item={type:"message",id:"msg_"+seq};
            send({type:"response.output_item.added",output_index:0,item});
            send({type:"response.output_text.delta",item_id:item.id,output_index:0,delta:text});
            send({type:"response.output_item.done",output_index:0,item});
        }
        send({type:"response.completed",response:{usage:{input_tokens:17,output_tokens:4,total_tokens:21,input_tokens_details:{cached_tokens:0},output_tokens_details:{reasoning_tokens:0}}}});
        res.end();
    });
    server.listen(0,"127.0.0.1");await once(server,"listening");
    let runs:DirectorTextRuns|undefined;
    try{
        const projectId="npc-fixture",groupId="fixture",now=new Date().toISOString();
        const roles=["script","entity","director"] as const;
        const skills=Object.fromEntries(roles.map(role=>[role,{markdown:"skill "+role,sha256:createHash("sha256").update("skill "+role).digest("hex"),agentsMarkdown:"AGENTS.md "+role}]));
        await storage.save("projects",projectId,{id:projectId,schemaVersion:1,title:"Fixture script project",createdAt:now,updatedAt:now,nodes:[{id:"source-node",type:"text",title:"Script source",position:{x:0,y:0},width:300,height:200,metadata:{content:"Fixture original",war170ScriptRole:"source"}}],connections:[]},"test");
        await storage.save("privateChannels","channels",[{id:"fixture",name:"fixture",baseUrl:"http://127.0.0.1:"+(server.address() as {port:number}).port,groups:[{id:groupId,name:"fixture",apiKey:"fixture",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]}],"test");
        const session={hasProject:(id:string)=>id===projectId,callProjectTool:async(id:string,name:string,input:unknown)=>{writes.push({projectId:id,name,input});return {projectId:id,createdNodeIds:["fixture-draft"]};}};
        runs=new DirectorTextRuns(storage,skills,{session:session as any});await runs.ready;
        const mains=await Promise.all(roles.map(role=>runs!.spawn({projectId,role})));
        assert.equal(new Set(mains.map(r=>r.threadId)).size,3);
        assert.equal(new Set(mains.map(r=>r.baseConfigHash)).size,3);
        assert.ok(mains.every(r=>/^[a-f0-9]{64}$/.test(r.baseConfigHash??"")));
        const main=mains[0];
        assert.equal(main.status,"idle");assert.equal((await runs.spawn({projectId,role:"script"})).threadId,main.threadId);
        assert.equal(payloads.length,0);
        assert.equal((await runs.listAgents(projectId)).length,3);
        const initial=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
        assert.equal(initial.managedRole,"script");
        assert.match(JSON.stringify(initial.contextMessages),/Fixture script project/);
        assert.doesNotMatch(JSON.stringify(initial.contextMessages),/source-node/);
        const wait=async(id:string)=>{
            for(let i=0;i<200;i++){const r=await runs!.read(projectId,id);if(r.status!=="running")return r;await new Promise(r=>setTimeout(r,15));}
            throw Error("fixture run timeout");
        };
        const first=await runs.chat({projectId,threadId:main.threadId,prompt:"first question"});
        assert.equal(first.status,"running");
        assert.equal((await runs.read(projectId,main.threadId)).liveItems?.[0].text,"first question");
        const terminal=await wait(main.threadId);
        assert.equal(terminal.status,"completed",terminal.error);
        assert.equal(terminal.baseConfigHash,main.baseConfigHash);
        assert.equal(terminal.toolCalls?.[0].file,"SKILL.md");
        assert.match(JSON.stringify(payloads[0].input),/AGENTS.md script/);
        assert.match(JSON.stringify(payloads[0].input),/Fixture script project/);
        const saved=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
        assert.equal(saved.items.at(-1)?.role,"assistant");
        assert.equal(saved.items.some(i=>i.role==="tool"&&i.toolName==="script_skill"),true);
        const branches=await Promise.all(Array.from({length:4},()=>runs!.spawn({projectId,role:"script",parentThreadId:main.threadId})));
        assert.equal(new Set(branches.map(r=>r.threadId)).size,4);
        const branch=branches[0];
        assert.equal(branch.baseConfigHash,main.baseConfigHash);
        const branchArchive=(await storage.read<ArchiveThread>("chats",branch.threadId))!.value!;
        assert.deepEqual(branchArchive.contextMessages,saved.contextMessages);
        assert.equal((await runs.listAgents(projectId)).length,7);
        const b=await runs.chat({projectId,threadId:branch.threadId,prompt:"create independent draft"});
        assert.equal(b.parentThreadId,main.threadId);
        const done=await wait(branch.threadId);
        assert.equal(done.status,"completed",done.error);
        assert.equal(done.reusedInputs?.some(x=>x.file==="SKILL.md"),true);
        assert.equal(done.toolCalls?.length,0);
        assert.equal(writes.length,1);
        assert.equal(writes[0].name,"canvas_create_text_nodes");
        assert.deepEqual((await storage.read<ArchiveThread>("chats",main.threadId))!.value,saved);
        const newBranch=(await storage.read<ArchiveThread>("chats",branch.threadId))!.value!;
        assert.equal(newBranch.items.some(i=>i.toolName==="canvas_create_text_nodes"),true);
        assert.match(JSON.stringify(newBranch.contextMessages),/create independent draft/);
        assert.doesNotMatch(JSON.stringify(saved.contextMessages),/create independent draft/);
        const follow=await runs.chat({projectId,threadId:main.threadId,prompt:"follow-up question"});
        assert.equal(follow.threadId,main.threadId);
        assert.equal((await wait(main.threadId)).status,"completed");
        assert.equal((await runs.read(projectId,main.threadId)).reusedInputs?.[0].file,"SKILL.md");
        const stopRun=await runs.chat({projectId,threadId:main.threadId,prompt:"stop this fixture"});
        await assert.rejects(runs.stop({projectId,threadId:main.threadId,expectedRunId:randomUUID()}),/STALE/);
        assert.equal((await runs.stop({projectId,threadId:main.threadId,expectedRunId:stopRun.runId})).status,"stop_requested");
        const stopped=await wait(main.threadId);
        assert.equal(stopped.status,"interrupted");assert.equal(stopped.error,"USER_STOPPED");
        await runs.chat({projectId,threadId:main.threadId,prompt:"explicit restart"});
        assert.equal((await wait(main.threadId)).status,"completed");
        await runs.close();runs=new DirectorTextRuns(storage,skills,{session:session as any});await runs.ready;
        assert.equal((await runs.listAgents(projectId)).length,7);
        assert.equal((await runs.spawn({projectId,role:"script"})).threadId,main.threadId);
        assert.equal((await runs.read(projectId,branch.threadId)).status,"completed");
        // History edit preserves the stable slot, complete tool exchanges and original path.
        const original=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
        const followItem=original.items.find(i=>i.role==="user"&&i.text==="follow-up question")!;
        assert.ok(followItem.modelBoundary);
        const originalRun=await runs.read(projectId,main.threadId);
        const editPayloadStart=payloads.length;
        const changed=await runs.chat({projectId,threadId:main.threadId,prompt:"edited follow-up",expectedRunId:originalRun.runId,edit:{itemId:followItem.id,updatedAt:original.updatedAt}});
        assert.equal(changed.threadId,main.threadId);
        assert.equal(changed.baseConfigHash,originalRun.baseConfigHash);
        assert.equal((await wait(main.threadId)).status,"completed");
        const edited=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
        assert.deepEqual(edited.contextMessages!.slice(0,followItem.modelBoundary.context),original.contextMessages!.slice(0,followItem.modelBoundary.context));
        assert.doesNotMatch(JSON.stringify(edited.contextMessages),/follow-up question|explicit restart/);
        assert.match(JSON.stringify(payloads[editPayloadStart].input),/edited follow-up/);
        assert.doesNotMatch(JSON.stringify(payloads[editPayloadStart].input),/follow-up question|explicit restart/);
        assert.deepEqual(edited.branches![0].contextMessages,original.contextMessages);
        assert.deepEqual(edited.branches![0].items,original.items);
        assert.equal(writes.length,1);
        const editedFork=await runs.spawn({projectId,role:"script",parentThreadId:main.threadId});
        const editedForkArchive=(await storage.read<ArchiveThread>("chats",editedFork.threadId))!.value!;
        assert.deepEqual(editedForkArchive.contextMessages,edited.contextMessages);
        assert.equal(editedForkArchive.branches,undefined);
        await runs.manage({projectId,threadId:editedFork.threadId,expectedRunId:editedFork.runId,action:"delete"});
        await assert.rejects(runs.switchBranch({projectId,threadId:main.threadId,expectedRunId:originalRun.runId,updatedAt:edited.updatedAt,branchId:edited.branches![0].id}),/STALE/);
        const editedRun=await runs.read(projectId,main.threadId);
        await assert.rejects(runs.switchBranch({projectId,threadId:main.threadId,expectedRunId:editedRun.runId,updatedAt:original.updatedAt,branchId:edited.branches![0].id}),/CHAT_CHANGED/);
        await runs.close();runs=new DirectorTextRuns(storage,skills,{session:session as any});await runs.ready;
        const restored=await runs.switchBranch({projectId,threadId:main.threadId,expectedRunId:editedRun.runId,updatedAt:edited.updatedAt,branchId:edited.branches![0].id});
        assert.equal(restored.threadId,main.threadId);
        const restoredArchive=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
        assert.deepEqual(restoredArchive.contextMessages,original.contextMessages);
        assert.deepEqual(restoredArchive.items,original.items);
        assert.equal(restoredArchive.branches![0].id,edited.activeBranch!.id);
        const restoredRun=await runs.read(projectId,main.threadId);
        const oldest=restoredArchive.items.find(i=>i.role==="user")!;
        await runs.chat({projectId,threadId:main.threadId,prompt:"edited oldest",expectedRunId:restoredRun.runId,edit:{itemId:oldest.id,updatedAt:restoredArchive.updatedAt}});
        assert.equal((await wait(main.threadId)).status,"completed");
        const oldestEdit=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
        assert.deepEqual(oldestEdit.contextMessages!.slice(0,oldest.modelBoundary!.context),original.contextMessages!.slice(0,oldest.modelBoundary!.context));
        assert.equal(oldestEdit.branches!.length,2);
        assert.equal(writes.length,1);
        await runs.switchBranch({projectId,threadId:main.threadId,expectedRunId:(await runs.read(projectId,main.threadId)).runId,updatedAt:oldestEdit.updatedAt,branchId:restoredArchive.activeBranch!.id});
        assert.deepEqual((await storage.read<ArchiveThread>("chats",main.threadId))!.value!.contextMessages,original.contextMessages);
        // One active role slot; management changes only native chat archives, never model calls.
        const current=await runs.read(projectId,main.threadId);
        const count=payloads.length;
        await assert.rejects(runs.spawn({projectId,role:"script",parentThreadId:branch.threadId}),/MAIN_THREAD_REQUIRED/);
        await assert.rejects(runs.manage({projectId:"other-project",threadId:main.threadId,expectedRunId:current.runId,action:"replace"}),/RUN_NOT_FOUND/);
        await assert.rejects(runs.manage({projectId,threadId:main.threadId,expectedRunId:main.runId,action:"replace"}),/STALE_OR_INCOMPATIBLE_THREAD/);
        const replacement=await runs.manage({projectId,threadId:main.threadId,expectedRunId:current.runId,action:"replace"});
        assert.equal(replacement?.threadId,main.threadId);
        assert.equal(replacement?.status,"idle");
        assert.equal(replacement?.baseConfigHash,main.baseConfigHash);
        const clean=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
        assert.doesNotMatch(JSON.stringify(clean.contextMessages),/first question|follow-up question/);
        assert.match(JSON.stringify(clean.contextMessages),/Fixture script project/);
        const listing=await runs.listAgents(projectId);
        const oldMain=listing.find(r=>r.role==="script"&&r.archived&&!r.parentThreadId)!;
        assert.ok(oldMain);
        const history=(await storage.read<ArchiveThread>("chats",oldMain.threadId))!.value!;
        assert.match(JSON.stringify(history.contextMessages),/first question|follow-up question/);
        const oldBranches=listing.filter(r=>r.parentThreadId===oldMain.threadId);
        assert.equal(oldBranches.length,4);
        assert.ok(oldBranches.every(r=>r.archived));
        await assert.rejects(runs.chat({projectId,threadId:oldMain.threadId,prompt:"should not run"}),/ARCHIVED_THREAD/);
        await assert.rejects(runs.spawn({projectId,role:"script",parentThreadId:oldMain.threadId}),/MAIN_THREAD_REQUIRED/);
        const newFork=await runs.spawn({projectId,role:"script",parentThreadId:main.threadId});
        const newForkArchive=(await storage.read<ArchiveThread>("chats",newFork.threadId))!.value!;
        assert.deepEqual(newForkArchive.contextMessages,clean.contextMessages);
        assert.doesNotMatch(JSON.stringify(newForkArchive.contextMessages),/first question|follow-up question/);
        await runs.manage({projectId,threadId:newFork.threadId,expectedRunId:newFork.runId,action:"delete"});
        assert.equal((await storage.read<ArchiveThread>("chats",newFork.threadId))!.value,null);
        await assert.rejects(runs.read(projectId,newFork.threadId),/RUN_NOT_FOUND/);
        await runs.manage({projectId,threadId:oldMain.threadId,expectedRunId:oldMain.runId,action:"delete"});
        assert.equal((await storage.read<ArchiveThread>("chats",oldMain.threadId))!.value,null);
        // Deleting a parent does not delete its independently saved branch.
        assert.ok((await storage.read<ArchiveThread>("chats",branch.threadId))!.value);
        await runs.manage({projectId,threadId:main.threadId,expectedRunId:replacement!.runId,action:"delete"});
        assert.equal((await storage.read<ArchiveThread>("chats",main.threadId))!.value,null);
        const respawn=await runs.spawn({projectId,role:"script"});
        assert.equal(respawn.threadId,main.threadId);
        assert.equal(respawn.status,"idle");
        assert.equal(payloads.length,count);
        await runs.close();runs=new DirectorTextRuns(storage,skills,{session:session as any});await runs.ready;
        assert.equal((await runs.listAgents(projectId)).filter(r=>r.role==="script"&&!r.archived).length,1);
        assert.equal((await runs.read(projectId,branch.threadId)).archived,true);
        assert.equal((await runs.read(projectId,main.threadId)).runId,respawn.runId);
        // A second work shares only the model-facing base; its initialization/history is independent.
        const second="npc-fixture-other";
        await storage.save("projects",second,{id:second,schemaVersion:1,title:"Other work",createdAt:now,updatedAt:now,nodes:[],connections:[]},"test");
        const other=await runs.spawn({projectId:second,role:"script"});
        assert.equal(other.baseConfigHash,respawn.baseConfigHash);
        const otherArchive=(await storage.read<ArchiveThread>("chats",other.threadId))!.value!;
        assert.match(JSON.stringify(otherArchive.contextMessages),/Other work/);
        assert.doesNotMatch(JSON.stringify(otherArchive.contextMessages),/Fixture script project/);
        // Simulate the live loader updating AGENTS while leaving role Skill unchanged.
        await runs.close();
        runs=new DirectorTextRuns(storage,skills,{session:session as any,loadSkill:async role=>skills[role]});
        await runs.ready;
        skills.script.agentsMarkdown="AGENTS.md script changed";
        const migrated=await runs.chat({projectId,threadId:main.threadId,prompt:"config migration fixture"});
        assert.notEqual(migrated.baseConfigHash,respawn.baseConfigHash);
        assert.equal(migrated.previousBaseConfigHash,respawn.baseConfigHash);
        const migratedDone=await wait(main.threadId);
        assert.equal(migratedDone.status,"completed",migratedDone.error);
        const migrationArchive=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
        assert.ok(migrationArchive.items.some(i=>i.role==="notice"&&i.text.includes("基础配置已更新")));
        assert.match(JSON.stringify(payloads.at(-1).input),/AGENTS.md script changed/);
        const migratedSide=await runs.spawn({projectId,role:"script",parentThreadId:main.threadId});
        assert.equal(migratedSide.baseConfigHash,migrated.baseConfigHash);
        assert.deepEqual((await storage.read<ArchiveThread>("chats",migratedSide.threadId))!.value!.contextMessages,migrationArchive.contextMessages);
        const otherFresh=await runs.manage({projectId:second,threadId:other.threadId,expectedRunId:other.runId,action:"replace"});
        assert.equal(otherFresh?.baseConfigHash,migrated.baseConfigHash);


    }finally{await runs?.close();await storage.close();server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await rm(dir,{recursive:true,force:true});}
});

test("subscription recovery records one durable notice after the original 401 without changing model context or run outcome",async(t)=>{
    const dir=await mkdtemp(join(tmpdir(),"canvas-subscription-recovery-"));
    const storage=await FsStorage.open(dir);
    let runs:DirectorTextRuns|undefined;
    try{
        const markdown="Fixture script skill",sha256=createHash("sha256").update(markdown).digest("hex");
        const projectId="subscription-recovery-fixture",threadId=professionalMainThreadId(projectId,"script"),runId=randomUUID(),groupId="fixture-group",now=new Date().toISOString();
        await storage.save("projects",projectId,{id:projectId,schemaVersion:1,title:projectId,createdAt:now,updatedAt:now,nodes:[],connections:[]},"test");
        const error={id:randomUUID(),role:"error" as const,text:"本轮未完成：MODEL_HTTP_401"};
        const source={id:threadId,projectId,title:"fixture",managedRole:"script" as const,updatedAt:now,items:[{id:randomUUID(),role:"user" as const,text:"probe"},error],messages:full,contextMessages:full};
        await storage.save("privateConfig","director-text-"+threadId,{projectId,threadId,runId,groupId,model:"gpt-6-luna",role:"script",skillSha:sha256,fingerprint:"fixture",startedAt:Date.now(),status:"failed",error:"MODEL_HTTP_401"},"test");
        await storage.save("privateChannels","channels",[{id:"fixture",name:"fixture",baseUrl:"http://127.0.0.1:17390",groups:[{id:groupId,name:"fixture",apiKey:"fixture-only",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]}],"test");
        await storage.writeManagedChat(threadId,storedChatSyncRecord({key:threadId,value:source}),null);
        runs=new DirectorTextRuns(storage,{script:{markdown,sha256}});await runs.ready;
        let ready=false;
        t.mock.method(globalThis,"fetch",async(url:unknown,init?:RequestInit)=>{
            assert.equal(url,"http://127.0.0.1:17390/v1/session-status");
            assert.equal((init?.headers as Record<string,string>).authorization,"Bearer fixture-only");
            return new Response(JSON.stringify({ready}),{status:200,headers:{"content-type":"application/json"}});
        });
        const input={projectId,threadId,expectedRunId:runId};
        assert.deepEqual(await runs.recoverSubscription(input),{ready:false});
        assert.deepEqual((await storage.read<ArchiveThread>("chats",threadId))?.value,source);
        ready=true;
        assert.deepEqual(await runs.recoverSubscription({...input,expectedRunId:randomUUID()}),{ready:false});
        await assert.rejects(runs.recoverSubscription({...input,projectId:"other"}),/RUN_NOT_FOUND/);
        const results=await Promise.all([runs.recoverSubscription(input),runs.recoverSubscription(input)]);
        assert.deepEqual(results[0],results[1]);assert.equal(results[0].ready,true);
        const after=(await storage.read<ArchiveThread>("chats",threadId))!.value!;
        assert.deepEqual(after.items.slice(0,2),source.items);
        assert.equal(after.items.length,3);assert.equal(after.items[2].role,"notice");
        assert.equal(after.items[2].text,"ChatGPT 订阅登录已恢复，可以继续当前对话。");
        assert.deepEqual(after.messages,source.messages);assert.deepEqual(after.contextMessages,source.contextMessages);
        assert.equal((await runs.read(projectId,threadId)).error,"MODEL_HTTP_401");
        ready=false;
        assert.deepEqual(await runs.recoverSubscription(input),{ready:false});
        assert.deepEqual((await storage.read<ArchiveThread>("chats",threadId))?.value,after);
        await runs.close();runs=new DirectorTextRuns(storage,{script:{markdown,sha256}});await runs.ready;
        ready=true;assert.deepEqual(await runs.recoverSubscription(input),results[0]);
        assert.deepEqual((await storage.read<ArchiveThread>("chats",threadId))?.value,after);
    }finally{await runs?.close();await storage.close();await rm(dir,{recursive:true,force:true});}
});
