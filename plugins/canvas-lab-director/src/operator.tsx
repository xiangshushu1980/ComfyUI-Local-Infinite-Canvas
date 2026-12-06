/** Minimal compatibility UI for existing Director operations, not a new editor.
 * Owner/reviewer credentials stay in this mounted view, not plugin storage or Agent tools. */
import {useEffect,useRef,useState} from "react";
import type {PluginContext,CanvasSessionCapability,CapabilityHandle} from "@infinite-canvas/plugin-sdk";
import {canvasSession,canvasFocusNode} from "@infinite-canvas/plugin-sdk/builtin";
import {projectScript,scriptProjectionId,type ScriptKnowledge,type PresentationScope,type ScriptRange,rangeAfterAction,collapsedScriptIds,layoutVersion,scriptSemanticTerms,type SemanticTerm} from "./script-projection";
import {projectDocument,documentIdOf,type DocumentKnowledge} from "./document-projection";
import {connectionKey,directorConnection,localEndpoint} from "./client";
type Authority="owner"|"reviewer";
type Obj={kind:string;versionId:string|null;versionShortId?:string;shortId?:string;shotId?:string};
type Take={attemptId:string;shortId:string;sha256:string;selectable:boolean;currentChoice?:{commandId:string;verdict:string;applicable:boolean}|null};
type Status={profile:string;objects:Obj[];revision?:{editId:string;versionId:string;choice:string}|null;gate?:{wholePlan:boolean};takes:Take[];processes:{id:string;paused:boolean}[];tasks:{id:string;shortId?:string;status:string;processId:string;role?:string;executor?:string;reason?:string}[];attempts:{id:string;taskId:string;state:string;disputed:boolean;cancelRequested:boolean}[]};
const btn="rounded border border-current/30 px-2 py-1 text-xs disabled:opacity-40";
const field="w-full border rounded p-1";
export async function request(ctx:PluginContext,route:string,body:object,authority?:string,canvasId=ctx.scope.projectId,signal=ctx.signal){
    if(!canvasId)throw Error("未绑定画布");
    ctx.signal.throwIfAborted();
    const c=directorConnection(await ctx.storage.get(connectionKey));
    ctx.signal.throwIfAborted();
    const res=await fetch(localEndpoint(c.endpoint)+"/director/operator/"+route,{method:"POST",headers:{"content-type":"application/json",...(c.token?{"x-director-read-token":c.token}:{}),...(authority?{"x-director-authority":authority}:{})},body:JSON.stringify({...body,canvasId}),signal:AbortSignal.any([ctx.signal,signal]),credentials:"omit",redirect:"error",cache:"no-store"});
    ctx.signal.throwIfAborted();
    if(!res.ok)throw Error(res.status===403?"权限未通过":"操作未确认，请刷新核对");
    if(route==="take/media"){const blob=await res.blob();ctx.signal.throwIfAborted();return blob;}
    const data=await res.json();ctx.signal.throwIfAborted();
    if(data.ok!==true||data.value?.binding?.canvasId!==canvasId)throw Error("画布作用域不匹配");
    return data.value.result;
}
export async function presentScript(ctx:PluginContext,c:CapabilityHandle<CanvasSessionCapability>,input:{ref?:string;sha256?:string;mode:"manual"|"auto";scope?:PresentationScope;branch?:{ref:string;action:"expand"|"collapse"}},signal:AbortSignal=ctx.signal,canvasId=ctx.scope.projectId){
    const read=(route:string,body:object)=>request(ctx,route,body,undefined,canvasId,signal);
    const latest=await read("script/latest",{}),ref=input.ref??latest?.ref;
    if(!ref)return {status:"empty",ref:"",ops:0};
    if(input.mode==="auto"&&latest?.ref!==ref)return {status:"skipped",ref,ops:0};
    const k=await read("knowledge/read",{ref}),s=await read("script/source",{ref:k?.body?.sourceRef??"S@1"}),head=await read("script/source",{});
    const objects=await read("script/objects",{snapshotRef:ref}) as {objectRef:string;ref:string;status:string}[];
    signal.throwIfAborted();ctx.signal.throwIfAborted();
    if(k?.recycledAt)throw Error("该版本已移入回收站，请先恢复");
    if(!s||!k||k.kind!=="script"||k.ref!==ref||(input.sha256&&k.sha256!==input.sha256)||k.sourceSha!==s.sha256)throw Error("知识引用或原文校验失败");
    if(input.mode==="auto"&&k.status!=="candidate")return {status:"skipped",ref,ops:0};
    let snap=c.snapshot(undefined);if(snap.projectId!==canvasId)throw Error("画布作用域不匹配");
    if(!head||!head.text.startsWith(s.text))throw Error("原文历史前缀校验失败");
    const sources=snap.nodes.filter(x=>x.metadata?.war170ScriptRole==="source"&&x.metadata?.war170SourceSha===head.sha256&&x.metadata?.content===head.text&&!x.metadata?.war170Projection);
    if(sources.length>1||(!sources.length&&snap.nodes.some(n=>n.metadata?.war170ScriptRole==="source")))throw Error("原文节点重复或内容已修改");
    const prefix:Parameters<CanvasSessionCapability["transact"]>[0]["ops"]=[];
    if(!sources.length){
        const node={id:"war170-original",type:"multi-format-renderer:document",title:"小说 · "+head.ref,position:{x:Math.min(0,...snap.nodes.map(n=>n.position.x))-520,y:0},width:420,height:350,metadata:{content:head.text,format:"markdown",war170ScriptRole:"source",war170SourceRef:head.ref,war170SourceSha:head.sha256,businessProjection:"source:S",projectionOwner:"script",projectionVersion:head.ref}};
        prefix.push({type:"add_node",node});snap={...snap,nodes:[...snap.nodes,node]};sources.push(node);
    }
    const src=sources[0],summary=snap.nodes.find(n=>n.id===scriptProjectionId("overall"));
    // The summary, not the source or model run, is the durable presentation cursor.
    if(input.mode==="auto"&&!prefix.length&&summary?.metadata?.projectionAppliedLatest===ref+":"+k.sha256&&summary?.metadata?.scriptProjectedSourceHead===head.ref&&summary?.metadata?.scriptLayout===layoutVersion){await c.flush(undefined);return {status:"presented",ref,ops:0};}
    const rangeKey="script-view-range:"+canvasId;
    const saved=await ctx.storage.get(rangeKey) as ScriptRange|undefined;
    const knowledge:ScriptKnowledge={ref:k.ref,sha256:k.sha256,status:k.status,candidate:k.body,sourceHead:{ref:head.ref,length:head.text.length},objectVersions:Object.fromEntries(objects.filter(o=>o.status==="present").map(o=>[o.objectRef,o.ref]))};
    const full:ScriptRange={chapters:true,expanded:knowledge.candidate.chapters.map(c=>c.ref)};
    // Keep the user's view range on ordinary commits; explicit related/expand restores.
    const savedRange=saved&&typeof saved.chapters==="boolean"&&Array.isArray(saved.expanded)?saved:undefined;
    let range:ScriptRange=savedRange?{chapters:savedRange.chapters,expanded:savedRange.expanded.filter(x=>full.expanded.includes(x))}:full;
    const rawHints=await ctx.storage.get("script-semantic-terms:"+canvasId) as {sourceSha?:string;terms?:SemanticTerm[]}|undefined;
    const hints=rawHints&&rawHints.sourceSha===s.sha256&&Array.isArray(rawHints.terms)?rawHints.terms.filter(t=>["person","location","time","event"].includes(t.kind)&&typeof t.text==="string"&&t.text.trim()&&t.text.length<=100&&s.text.includes(t.text)):[];
    const terms=scriptSemanticTerms(knowledge,hints);
    if(JSON.stringify(src.metadata?.scriptSemanticTerms)!==JSON.stringify(terms))prefix.push({type:"update_node",id:src.id,metadata:{scriptSemanticTerms:terms}});
    if(input.branch){
        range=input.branch.ref==="overall"&&input.branch.action==="expand"?full:rangeAfterAction(range,input.branch,knowledge);
        if(input.branch.action==="collapse"){
            const ids=collapsedScriptIds(snap,knowledge,range);
            if(ids.length){prefix.push({type:"delete_node",ids});snap={...snap,nodes:snap.nodes.filter(n=>!ids.includes(n.id)).map(n=>n.metadata?.groupId&&ids.includes(n.metadata.groupId)?{...n,metadata:{...n.metadata,groupId:undefined}}:n),connections:snap.connections.filter(e=>!ids.includes(e.fromNodeId)&&!ids.includes(e.toNodeId))};}
        }
    }else if(input.scope==="related")range={chapters:true,expanded:k.body.chapters.map((c:any)=>c.ref)};
    const scope=input.scope==="existing"?"existing":"related";
    const ops=[...prefix,...projectScript(snap,src.id,knowledge,scope,latest?.ref??ref,range,hints)];
    const cursor:Record<string,unknown>={projectionExpanded:range.chapters,scriptExpandedChapters:range.expanded,scriptProjectedSourceHead:head.ref};
    if(ref===latest?.ref&&summary?.metadata?.projectionAppliedLatest!==ref+":"+k.sha256)cursor.projectionAppliedLatest=ref+":"+k.sha256;
    if(summary?.metadata?.projectionExpanded!==range.chapters||JSON.stringify(summary?.metadata?.scriptExpandedChapters)!==JSON.stringify(range.expanded)||cursor.projectionAppliedLatest||summary?.metadata?.scriptProjectedSourceHead!==head.ref)ops.push({type:"update_node",id:scriptProjectionId("overall"),metadata:cursor});
    signal.throwIfAborted();ctx.signal.throwIfAborted();
    if(ops.length)await c.transact({ops});
    await c.flush(undefined);
    await ctx.storage.set(rangeKey,range);
    return {status:"presented",ref,ops:ops.length,nodeIds:c.snapshot(undefined).nodes.filter(n=>n.metadata?.war170Projection&&n.metadata?.projectionVersion===ref&&n.metadata?.projectionStatus!=="absent").map(n=>n.id)};
}
async function presentKnowledgeUnlocked(ctx:PluginContext,c:CapabilityHandle<CanvasSessionCapability>,input:{ref?:string;sha256?:string;mode:"manual"|"auto";scope?:PresentationScope;branch?:{ref:string;action:"expand"|"collapse"}},signal:AbortSignal=ctx.signal,canvasId=ctx.scope.projectId){
    if(!input.ref||!/^(MD|WK|CP)-/.test(input.ref))return presentScript(ctx,c,input,signal,canvasId);
    const read=(route:string,body:object)=>request(ctx,route,body,undefined,canvasId,signal);
    const docId=documentIdOf(input.ref);
    const catalog=await read("knowledge/catalog",{});
    const latest=catalog.entries.filter((e:any)=>e.kind==="document"&&documentIdOf(e.ref)===docId).at(-1);
    const ref=input.ref.includes("@")?input.ref:latest?.ref;
    if(!ref)return {status:"empty",ref:"",ops:0};

    const k:DocumentKnowledge&{kind:string;recycledAt?:number}=await read("knowledge/read",{ref});
    if(k?.recycledAt)throw Error("该版本已移入回收站，请先恢复");
    if(!k||k.kind!=="document"||k.ref!==ref||typeof k.body!=="string"||(input.sha256&&input.sha256!==k.sha256))throw Error("文档引用校验失败");
    signal.throwIfAborted();ctx.signal.throwIfAborted();
    const snap=c.snapshot(undefined);if(snap.projectId!==canvasId)throw Error("画布作用域不匹配");
    const old=snap.nodes.find(n=>n.metadata?.businessProjection==="document:"+docId);
    if(input.mode==="auto"&&ref!==latest?.ref&&(!k.decisionRef||old?.metadata?.projectionVersion!==ref))return {status:"skipped",ref,ops:0};
    if(input.mode==="auto"&&old?.metadata?.projectionAppliedLatest===ref+":"+k.sha256&&old.metadata?.projectionVersion!==ref)return {status:"skipped",ref,ops:0};
    if(input.mode==="auto"&&!k.workKind&&old?.metadata?.projectionAppliedLatest===ref+":"+k.sha256){await c.flush(undefined);return {status:"presented",ref,ops:0};}
    const ops=projectDocument(snap,k,latest?.ref??ref);
    if(ref===latest?.ref&&old?.metadata?.projectionAppliedLatest!==ref+":"+k.sha256)
        ops.push({type:"update_node",id:"war170-document-"+docId,metadata:{projectionAppliedLatest:ref+":"+k.sha256}});
    signal.throwIfAborted();ctx.signal.throwIfAborted();
    if(ops.length)await c.transact({ops});
    await c.flush(undefined);return {status:"presented",ref,ops:ops.length,nodeIds:["war170-document-"+docId]};
}
const projectionQueues=new Map<string,Promise<unknown>>();
export function presentKnowledge(ctx:PluginContext,c:CapabilityHandle<CanvasSessionCapability>,input:{ref?:string;sha256?:string;mode:"manual"|"auto";scope?:PresentationScope;branch?:{ref:string;action:"expand"|"collapse"}},signal:AbortSignal=ctx.signal,canvasId=ctx.scope.projectId){
    if(!canvasId)throw Error("未绑定画布");
    const previous=projectionQueues.get(canvasId)??Promise.resolve();
    const pending=previous.catch(()=>{}).then(()=>{signal.throwIfAborted();return presentKnowledgeUnlocked(ctx,c,input,signal,canvasId);});
    projectionQueues.set(canvasId,pending);
    void pending.finally(()=>{if(projectionQueues.get(canvasId)===pending)projectionQueues.delete(canvasId);}).catch(()=>{});
    return pending;
}
export function Operator({ctx,onChange}:{ctx:PluginContext;onChange:()=>void}){
    const [status,setStatus]=useState<Status|null>(null),[owner,setOwner]=useState(""),[reviewer,setReviewer]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
    const [draft,setDraft]=useState<{parent:string;raw:string;commandId:string}|null>(null),[review,setReview]=useState(''),[notes,setNotes]=useState(""),[media,setMedia]=useState<{attemptId:string;url:string}|null>(null);
    const pending=useRef(false),commandIds=useRef(new Map<string,string>());
    const [role,setRole]=useState<"script"|"entity"|"director">("script"),[textPrompt,setTextPrompt]=useState("");
    const [textModels,setTextModels]=useState<{groupId:string;model:string;label:string}[]>([]),[textModel,setTextModel]=useState("");
    const [source,setSource]=useState<{sha256:string;text:string}|null>(null);
    const [knowledge,setKnowledge]=useState<ScriptKnowledge|null>(null);
    const canvas=()=>{const c=ctx.capabilities.get<CanvasSessionCapability>(canvasSession,ctx.scope);if(!c)throw Error("画布会话不可用");return c;};
    const loadScript=async()=>{const s=await request(ctx,"script/source",{}),n=await request(ctx,"script/latest",{});setSource(s);setKnowledge(n);return {s,n};};
    const importSelected=async()=>{const c=canvas(),snap=c.snapshot(undefined),id=snap.selection.nodeIds[0];const n=snap.nodes.find(n=>n.id===id);
        if(snap.selection.nodeIds.length!==1||(!n||!(n.type==="text"||n.type==="multi-format-renderer:document"&&n.metadata?.format==="markdown"))||!n.metadata?.content?.trim())throw Error("请选择一个包含完整原文的文本节点");
        if(!owner)throw Error("请输入 owner 令牌");
        const imported=await request(ctx,"script/import",{text:n.metadata.content},owner);
        await c.transact({ops:[{type:"update_node",id:n.id,metadata:{war170SourceRef:"S@1",war170SourceSha:imported.sha256}}]});
        await c.flush(undefined);setSource(imported);setMessage("已导入不可变 S@1");};
    const showKnowledge=async()=>{const {s,n}=await loadScript();if(!s||!n)throw Error("尚无专业知识候选");
        const r=await presentKnowledge(ctx,canvas(),{ref:n.ref,sha256:n.sha256,mode:"manual"});setMessage("已呈现 "+r.ref+" · "+r.ops+" 项画布操作");};
    const focusSource=async()=>{const c=canvas(),n=c.snapshot(undefined).nodes.find(x=>x.metadata?.war170SourceSha===source?.sha256);
        if(!n)throw Error("原文节点缺失");c.select({nodeIds:[n.id],connectionId:null});await ctx.commands.execute(canvasFocusNode,{nodeId:n.id},{scope:ctx.scope,signal:ctx.signal});};
    const [candidate,setCandidate]=useState<{text:string;role:string;applicable:boolean}|null>(null);
    const textOptions=async()=>{
        const response=await fetch("/api/channels",{signal:ctx.signal,cache:"no-store"});
        if(!response.ok)throw Error("读取已有模型渠道失败");
        const data=await response.json();
        const options:{groupId:string;model:string;label:string}[]=[];
        for(const c of data?.channels??[])for(const g of c.groups??[])if(g.hasApiKey)for(const m of g.models??[]){
            if(m.capability==="text"&&m.scriptId==="canvas-lab-siwc-preview"&&["gpt-6-luna","gpt-6.1-terra"].includes(m.name))options.push({groupId:g.id,model:m.name,label:g.name+" · "+m.name});
        }
        setTextModels(options);
        setTextModel(v=>options.some(o=>JSON.stringify([o.groupId,o.model])===v)?v:options.length?JSON.stringify([options[0].groupId,options[0].model]):"");
    };
    const selectedTextModel=textModels.find(o=>JSON.stringify([o.groupId,o.model])===textModel);
    useEffect(()=>{return()=>{if(media)URL.revokeObjectURL(media.url);};},[media]);
    const refresh=async()=>{const s=await request(ctx,"status",{});setStatus(s as Status);return s as Status;};
    const guard=async(fn:()=>Promise<void>)=>{if(pending.current||ctx.signal.aborted)return;pending.current=true;setBusy(true);setMessage("");try{await fn();}catch(e){if(!ctx.signal.aborted)setMessage(e instanceof Error?e.message:"操作未确认");}finally{pending.current=false;if(!ctx.signal.aborted)setBusy(false);}};
    const run=(route:string,body:object,role:Authority,command=false)=>void guard(async()=>{
        const token=role==="owner"?owner:reviewer;if(!token)throw Error("请输入对应权限令牌");
        const key=JSON.stringify([route,body]);if(command&&!commandIds.current.has(key))commandIds.current.set(key,crypto.randomUUID());
        await request(ctx,route,{...body,...(command?{commandId:commandIds.current.get(key)}:{})},token);
        commandIds.current.delete(key);await refresh();onChange();setMessage("已提交并刷新");
    });
    const plan=status?.objects.find(o=>o.kind==="scene");
    const version=plan?.versionId;
    const showPlan=()=>void guard(async()=>{if(!version)return;const x=await request(ctx,"plan/read",{versionId:version});const value=JSON.parse(x.raw);value.plan.revisionId="R-"+crypto.randomUUID();setDraft({parent:version,raw:JSON.stringify(value,null,2),commandId:crypto.randomUUID()});});
    const save=()=>void guard(async()=>{if(!draft||draft.parent!==version)throw Error("父版本已变更");if(!owner)throw Error("请输入 owner 令牌");await request(ctx,"plan/save",{commandId:draft.commandId,expectedParent:draft.parent,raw:draft.raw,choice:"hold"},owner);setDraft(null);await refresh();onChange();setMessage("修订已保存");});
    const openMedia=(t:Take)=>void guard(async()=>{const b=await request(ctx,"take/media",{attemptId:t.attemptId,sha256:t.sha256});setMedia({attemptId:t.attemptId,url:URL.createObjectURL(b)});});
    return <section className="space-y-2 border rounded p-2">
        <button className={btn} disabled={busy} onClick={()=>void guard(async()=>{await refresh();})}>读取业务状态</button>
        <p role="status">{message}</p>
        {status&&<>
            <label>Owner 令牌<input className={field} type="password" value={owner} onChange={e=>setOwner(e.target.value)}/></label>
            <label>Reviewer 令牌<input className={field} type="password" value={reviewer} onChange={e=>setReviewer(e.target.value)}/></label>
            <p>Plan {plan?.versionShortId??"未初始化"} · {status.revision?.choice??"无修订"} · Gate {status.gate?.wholePlan?"通过":"未通过"}</p>
            <button className={btn} disabled={!version||busy} onClick={showPlan}>编辑已有 Plan</button>
            {draft&&<><textarea aria-label="Plan 草稿" className={field} rows={8} value={draft.raw} onChange={e=>setDraft({...draft,raw:e.target.value})}/><button className={btn} disabled={busy||!owner||draft.parent!==version} onClick={save}>正式提交（仅保存）</button><button className={btn} onClick={()=>setDraft(null)}>取消草稿</button></>}
            <details open><summary>剧本分析 E1（开发入口）</summary>
                <p>选择文本或 Markdown 剧本节点导入 S@1；Process 由剧本 Agent 独立执行，N 为持续维护的专业分析。</p>
                <button className={btn} disabled={busy||!owner} onClick={()=>void guard(importSelected)}>导入选中原文 S@1</button>
                <button className={btn} disabled={busy} onClick={()=>void guard(async()=>{await loadScript();await refresh();})}>刷新剧本状态</button>
                <p>{source?"S@1 · "+source.sha256.slice(0,8):"尚未读取原文"} · {knowledge?.ref??"暂无候选"}</p>
                <button className={btn} disabled={busy} onClick={()=>void guard(textOptions)}>读取模型</button>
                <select aria-label="剧本分析模型" className={field} value={textModel} onChange={e=>setTextModel(e.target.value)}><option value="">选择模型</option>{textModels.map(o=><option key={JSON.stringify([o.groupId,o.model])} value={JSON.stringify([o.groupId,o.model])}>{o.label}</option>)}</select>
                <button className={btn} disabled={busy||!source||!owner||!selectedTextModel} onClick={()=>{if(source&&selectedTextModel)run("script/process",{groupId:selectedTextModel.groupId,model:selectedTextModel.model,sourceSha:source.sha256,expectedKnowledge:knowledge?.ref??null},"owner",true);}}>Process · 剧本分析</button>
                <button className={btn} disabled={busy} onClick={()=>void guard(showKnowledge)}>呈现 / 更新画布</button>
                <button className={btn} disabled={busy||!source} onClick={()=>void guard(focusSource)}>定位原文 S@1</button>
                {knowledge?.candidate.chapters.map(ch=><details key={ch.ref}><summary>{ch.ref} · {ch.title}</summary>{ch.scenes.map(ref=><p key={ref}>{ref} · {knowledge.candidate.scenes.find(s=>s.ref===ref)?.title}</p>)}</details>)}
            </details>
            <details><summary>专业文本任务（开发验证）</summary>
                <p className="text-xs">由现有 Coordinator 分派；只读专业方法、候选回执，不发布创作版本。</p>
                <label>专业角色<select className={field} value={role} onChange={e=>setRole(e.target.value as typeof role)}><option value="script">剧本 Agent</option><option value="entity">实体 Agent</option><option value="director">导演 Agent</option></select></label>
                <button className={btn} disabled={busy} onClick={()=>void guard(textOptions)}>读取已配置模型</button>
                <select aria-label="专业文本模型" className={field} value={textModel} onChange={e=>setTextModel(e.target.value)}><option value="">选择模型</option>{textModels.map(o=><option key={JSON.stringify([o.groupId,o.model])} value={JSON.stringify([o.groupId,o.model])}>{o.label}</option>)}</select>
                <textarea aria-label="专业文本任务" className={field} rows={4} value={textPrompt} onChange={e=>setTextPrompt(e.target.value)} placeholder="输入专业任务"/>
                <button className={btn} disabled={busy||!owner||!version||!selectedTextModel||!textPrompt.trim()} onClick={()=>{if(selectedTextModel){setCandidate(null);run("professional-text/start",{role,groupId:selectedTextModel.groupId,model:selectedTextModel.model,prompt:textPrompt},"owner",true);}}}>提交专业任务</button>
                {status.tasks.filter(t=>t.executor==="native-professional-text").map(t=>{
                    const a=status.attempts.find(a=>a.taskId===t.id&&a.state==="success"&&!a.disputed);
                    return <div key={t.id} className="border rounded p-1">{t.role} · {t.shortId??"Task"} · {t.status}{t.reason?" · "+t.reason:""} {a&&<button className={btn} disabled={busy} onClick={()=>void guard(async()=>{const result=await request(ctx,"professional-text/read",{attemptId:a.id});setCandidate({text:result.candidate.text,role:result.candidate.role,applicable:result.applicable});})}>查看候选</button>}</div>;
                })}
                {candidate&&<section className="border rounded p-2"><p>{candidate.role} · {candidate.role==="script"?"专业分析":"未批准候选"} · {candidate.applicable?"当前适用":"历史结果"}</p><pre className="whitespace-pre-wrap break-words text-xs">{candidate.text}</pre></section>}
            </details>
            {status.revision&&["hold","pending"].includes(status.revision.choice)&&<button className={btn} disabled={busy||!owner} onClick={()=>run("revision/choose",{editId:status.revision!.editId,versionId:status.revision!.versionId,choice:"queue"},"owner")}>保留并排队</button>}
            {version&&status.profile==="professional"&&<details><summary>已有 Gate 审阅 / 审批接口</summary><p>使用已有 Gate 检查记录或决定 JSON；不自动批准。</p><textarea aria-label="Gate 记录" className={field} rows={4} value={review} onChange={e=>setReview(e.target.value)}/><button className={btn} disabled={busy||!reviewer} onClick={()=>{try{const v=JSON.parse(review);run("gate/review",{versionId:version,assessments:v.assessments,risks:v.risks},"reviewer");}catch{setMessage("检查记录 JSON 无效");}}}>提交审阅</button><button className={btn} disabled={busy||!owner} onClick={()=>{try{run("gate/decision",{versionId:version,decision:JSON.parse(review)},"owner");}catch{setMessage("决定 JSON 无效");}}}>提交决定</button></details>}
            {status.takes.map(t=><div className="border rounded p-1 space-y-1" key={t.attemptId}><p>{t.shortId??"Take"} · {t.currentChoice?.applicable?t.currentChoice.verdict:"未选择"}</p><button className={btn} disabled={busy} onClick={()=>openMedia(t)}>播放 Take</button><button className={btn} disabled={busy||!owner} onClick={()=>run("take/technical",{attemptId:t.attemptId,sha256:t.sha256},"owner")}>技术审阅</button>{media?.attemptId===t.attemptId&&<video controls src={media.url} className="w-full"/>}<input className={field} placeholder="导演审阅说明" value={notes} onChange={e=>setNotes(e.target.value)}/>{(["pass","fail"] as const).map(verdict=><button key={verdict} className={btn} disabled={busy||!reviewer||!notes.trim()} onClick={()=>run("take/director",{attemptId:t.attemptId,sha256:t.sha256,verdict,notes},"reviewer",true)}>{verdict==="pass"?"审阅通过":"审阅不通过"}</button>)}<button className={btn} disabled={busy||!owner||!t.selectable} onClick={()=>run("take/choice",{attemptId:t.attemptId,sha256:t.sha256,expectedChoice:t.currentChoice?.commandId??null,verdict:"selected"},"owner",true)}>选择 Take</button></div>)}
            {status.processes.map((p,i)=><div key={p.id}>流程 {i+1} · <button className={btn} disabled={busy||!owner} onClick={()=>run("task/pause",{processId:p.id,paused:!p.paused},"owner")}>{p.paused?"恢复":"暂停"}</button></div>)}
            {status.tasks.map(t=>{const a=status.attempts.find(a=>a.taskId===t.id&&["claimed","intent","running","unknown"].includes(a.state));const can=t.status==="waiting"&&!a&&!status.attempts.some(a=>a.taskId===t.id&&a.disputed)||t.status==="active"&&a?.state==="claimed"&&!a.disputed&&!a.cancelRequested;return <div key={t.id}>{t.shortId??"Task"} · {t.status} {t.reason&&<span>· {t.reason}</span>} {can&&<button className={btn} disabled={busy||!owner} onClick={()=>run("task/cancel-unsent",{taskId:t.id,expectedAttemptId:a?.id??null},"owner")}>取消未发送</button>}</div>;})}
        </>}
    </section>;
}
