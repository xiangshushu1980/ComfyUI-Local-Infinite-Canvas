/** R4: Process is a direct action; presentation/version controls use one programmatic command. */
import {useEffect,useRef,useState} from "react";
import {IconAction} from "@infinite-canvas/plugin-sdk/ui/icon-action";
import {Popover,PopoverTrigger,PopoverContent} from "@infinite-canvas/plugin-sdk/ui/popover";
import {Tooltip,TooltipTrigger,TooltipContent} from "@infinite-canvas/plugin-sdk/ui/tooltip";
import type {PluginMenu,PluginMenuItemContentProps} from "@infinite-canvas/plugin-sdk";
import {request} from "./operator";
import type {ScriptKnowledge} from "./script-projection";
import {documentIdOf} from "./document-projection";
import {scriptPresent} from "./tools";
import {changeRecycle,RecycleGlyph,recycleEvent} from "./recycle";
const type="multi-format-renderer:document";
const displayRef=(ref:string)=>ref.replace(/^(MD|WK|CP)-([1-9][0-9]*)@([1-9][0-9]*)$/,"$1$2.v$3").replace(/^S@1$/,"S.v1");
type Source={text:string;sha256:string};
type Task={id:string;role?:string;executor?:string;status:string;shortId?:string;reason?:string};
type Status={tasks:Task[];attempts:{taskId:string;state:string;disputed:boolean}[]};
type ScriptState=Status&{bound:boolean;sourceImported:boolean;complete:boolean};
type Model={groupId:string;model:string;label:string};
const paths={play:"M8 5L19 12L8 19Z",chat:"M21 11.5a8 8 0 0 1-8 8H4l2.2-4A8 8 0 1 1 21 11.5Z",expand:"M6 6l6 6-6 6M13 6l6 6-6 6",collapse:"M18 6l-6 6 6 6M11 6l-6 6 6 6",history:"M3 12a9 9 0 1 1 2.6 6.4M3 5v7h7M12 7v5l3 2",check:"M5 12l4 4L19 6"} as const;
function Glyph({name}:{name:keyof typeof paths}){return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="16" height="16"><path d={paths[name]}/></svg>;}
const ask=(projectId:string,refs:string[],intent?:"adopt")=>window.dispatchEvent(new CustomEvent("canvas-lab:professional-question",{detail:{projectId,refs,intent}}));
const nodeTalk=(projectId:string,nodeId:string)=>window.dispatchEvent(new CustomEvent("canvas-lab:node-talk",{detail:{projectId,nodeId}}));
const related=(s:Status)=>s.tasks.filter(t=>t.role==="script"&&t.executor==="native-professional-text");
const unresolved=(s:Status)=>related(s).some(t=>["waiting","active"].includes(t.status))||s.attempts.some(a=>related(s).some(t=>t.id===a.taskId)&&(a.disputed||a.state==="unknown"));
function ScriptProcess({ctx,canvas,target}:PluginMenuItemContentProps){
    const id=target.location==="canvas.nodeToolbar"?target.nodeId:"";
    const [busy,setBusy]=useState(false),[status,setStatus]=useState<Status|null>(null);
    const [mainRunning,setMainRunning]=useState(false);
    const [initialized,setInitialized]=useState(false);
    const [hasContent,setHasContent]=useState(()=>!!canvas.getNodes().find(n=>n.id===id)?.metadata?.content?.trim());
    const pending=useRef(false);
    const currentText=()=>{
        const n=canvas.getNodes().find(n=>n.id===id);
        if(n?.type!==type||n.metadata?.format!=="markdown"||n.metadata?.war170ScriptRole!=="source"||!n.metadata?.content?.trim())throw Error("请选择包含原文的小说节点");
        return n.metadata.content;
    };
    useEffect(()=>{
        let active=true;
        const poll=async()=>{try{const [s,agents]=await Promise.all([request(ctx,"script/state",{}) as Promise<ScriptState>,fetch("/api/models/director-agents/"+encodeURIComponent(canvas.projectId),{signal:ctx.signal,cache:"no-store"}).then(r=>r.ok?r.json():[])]);if(active){setStatus(s);setInitialized(s.complete);setMainRunning(agents.some((a:any)=>a.role==="script"&&!a.parentThreadId&&!a.archived&&(a.status==="running"||a.operationStatus==="working")));}}catch{if(active)setStatus(null);}};
        const updateContent=()=>setHasContent(!!canvas.getNodes().find(n=>n.id===id)?.metadata?.content?.trim());
        updateContent();const unsub=canvas.subscribe(updateContent);
        void poll();const timer=setInterval(()=>void poll(),3000);
        return()=>{active=false;clearInterval(timer);unsub();};
    },[ctx.scope.projectId,id]);
    const start=async()=>{
        if(pending.current)return;
        pending.current=true;setBusy(true);
        try{
            const text=currentText();
            const prepared:ScriptState=await request(ctx,"script/prepare",{});
            setStatus(prepared);setInitialized(prepared.complete);
            if(prepared.complete)throw Error("已完成首次分析，请通过剧本 Agent 维护现有知识");
            const [s,k,state,channels,agents,objects]=await Promise.all([
                request(ctx,"script/source",{}) as Promise<Source|null>,
                request(ctx,"script/latest",{}) as Promise<ScriptKnowledge|null>,
                request(ctx,"status",{}) as Promise<Status>,
                fetch("/api/channels",{signal:ctx.signal,cache:"no-store"}).then(r=>{if(!r.ok)throw Error("读取模型失败");return r.json();}),
                fetch("/api/models/director-agents/"+encodeURIComponent(canvas.projectId),{signal:ctx.signal,cache:"no-store"}).then(r=>{if(!r.ok)throw Error("读取剧本 Agent 失败");return r.json();}),
                request(ctx,"script/objects",{}) as Promise<unknown[]>
            ]);
            setStatus(state);
            if(k&&objects.length){setInitialized(true);throw Error("已完成首次分析，请通过剧本 Agent 维护现有知识");}
            if(unresolved(state))throw Error("已有未结任务，请先核对状态");
            if(s&&s.text!==text)throw Error("原文已修改；当前 S@1 不可覆盖");
            const models:Model[]=[];
            for(const c of channels?.channels??[])for(const g of c.groups??[])if(g.hasApiKey)for(const m of g.models??[])
                if(m.capability==="text"&&m.scriptId==="canvas-lab-siwc-preview"&&["gpt-6-luna","gpt-6.1-terra"].includes(m.name))models.push({groupId:g.id,model:m.name,label:m.label??m.name});
            const main=agents.find((a:any)=>a.role==="script"&&!a.parentThreadId&&!a.archived);
            const selected=main?models.find(m=>m.groupId===main.groupId&&m.model===main.model):models.find(m=>m.model==="gpt-6-luna")??models[0];
            if(!selected)throw Error("当前剧本 Agent 模型不可用，请检查订阅渠道");
            if(main?.status==="running")throw Error("剧本 Agent 正在工作");
            const imported:Source=await request(ctx,"script/import",{text});
            if(currentText()!==text)throw Error("导入后原文发生变化，请核对");
            await canvas.transact([{type:"update_node",id,metadata:{war170SourceRef:"S@1",war170SourceSha:imported.sha256,editing:false,businessProjection:"source:S",projectionOwner:"script",projectionVersion:"S@1"}}]);
            await canvas.flush();
            await request(ctx,"script/process",{commandId:crypto.randomUUID(),groupId:selected.groupId,model:selected.model,sourceSha:imported.sha256,expectedKnowledge:k?.ref??null});
            setStatus(await request(ctx,"status",{}));
        }catch(e){if(!ctx.signal.aborted)window.dispatchEvent(new CustomEvent("canvas-lab:professional-notice",{detail:{projectId:canvas.projectId,role:"script",message:e instanceof Error?e.message:"提交未确认，请核对任务"}}));}
        finally{pending.current=false;if(!ctx.signal.aborted)setBusy(false);}
    };
    return <>{canvas.getNodes().find(n=>n.id===id)?.metadata?.war170SourceRef==="S@1"?<IconAction label="Node Talk" onClick={()=>nodeTalk(canvas.projectId,id)}><Glyph name="chat"/></IconAction>:null}{initialized?<span className="inline-flex items-center gap-1 px-1.5 text-xs text-emerald-600" role="status" title="首次分析已完成，后续通过剧本 Agent 局部维护"><Glyph name="check"/>已分析</span>:<IconAction label={!hasContent?"请先填写剧本原文":"剧本 Process · 首次分析"} disabled={busy||!hasContent||!status||unresolved(status)||mainRunning} onClick={()=>void start()}><Glyph name="play"/></IconAction>}</>;
}
function ProjectionControls({ctx,canvas,target}:PluginMenuItemContentProps){
    const id=target.location==="canvas.nodeToolbar"?target.nodeId:"",node=canvas.getNodes().find(n=>n.id===id);
    const doc=typeof node?.metadata?.businessProjection==="string"&&node.metadata.businessProjection.startsWith("document:")?node.metadata.businessProjection.slice(9):undefined;
    const [busy,setBusy]=useState(false),[versions,setVersions]=useState<string[]>([]),[versionOpen,setVersionOpen]=useState(false);
    const objectVersion=typeof node?.metadata?.scriptObjectVersion==="string"?node.metadata.scriptObjectVersion:undefined;
    const [preview,setPreview]=useState<{ref:string;body:unknown;status:string}|null>(null);
    const [previewError,setPreviewError]=useState("");
    const objectHistory=!!objectVersion&&!doc;
    const previewVersion=async(ref:string)=>{
        setPreviewError("");setPreview(null);
        try{const result=await request(ctx,"script/object",{ref});if(!result)throw Error("历史对象不存在");setPreview(result);}
        catch(e){setPreviewError(e instanceof Error?e.message:String(e));}
    };
    const pending=useRef(false);
    useEffect(()=>{
        let active=true;
        if(objectHistory&&objectVersion){
            if(versionOpen)void request(ctx,"script/object-history",{objectRef:objectVersion.split(".v")[0]}).then((rows:{ref:string}[])=>{if(active)setVersions(rows.map(r=>r.ref));}).catch(e=>{if(active)setPreviewError(String(e.message??e));});
            return ()=>{active=false;};
        }
        if(!doc&&node?.metadata?.war170Projection!=="overall")return;
        const refresh=()=>request(ctx,"knowledge/catalog",{}).then(c=>{if(active)setVersions(c.entries.filter((e:any)=>doc?e.kind==="document"&&documentIdOf(e.ref)===doc:e.kind==="script").map((e:any)=>e.ref).reverse());}).catch(()=>{});
        const change=(event:Event)=>{if((event as CustomEvent).detail?.projectId===ctx.scope.projectId)void refresh();};
        void refresh();window.addEventListener(recycleEvent,change);
        return()=>{active=false;window.removeEventListener(recycleEvent,change);};
    },[ctx.scope.projectId,node?.metadata?.projectionLatest,node?.metadata?.projectionVersion,objectVersion,versionOpen]);
    const run=async(ref?:string,branch?:{ref:string;action:"expand"|"collapse"})=>{
        if(pending.current)return;pending.current=true;setBusy(true);
        try{
            await ctx.commands.execute(scriptPresent,{ref,mode:"manual",branch},{scope:ctx.scope,signal:ctx.signal});
        }catch(e){if(!ctx.signal.aborted)window.dispatchEvent(new CustomEvent("canvas-lab:professional-notice",{detail:{projectId:canvas.projectId,role:node?.metadata?.projectionOwner??"script",message:e instanceof Error?e.message:"呈现未确认"}}));}
        finally{pending.current=false;if(!ctx.signal.aborted)setBusy(false);}
    };
    const version=String(node?.metadata?.projectionVersion??node?.metadata?.war170Knowledge??"");
    const businessRef=node?.metadata?.war170Projection;
    const summary=canvas.getNodes().find(n=>n.metadata?.war170Projection==="overall");
    const expanded=summary?.metadata?.scriptExpandedChapters as string[]|undefined;
    const isChapter=node?.metadata?.scriptObjectKind==="chapter"||typeof businessRef==="string"&&/^(?:CH|C)[1-9][0-9]*$/.test(businessRef);
    const branchOpen=businessRef==="overall"?!!summary?.metadata?.projectionExpanded:!!expanded?.includes(String(businessRef));
    const versionLabel=doc?"文档呈现版本":objectHistory?"对象版本历史":"剧本呈现版本";
    const versionChoices=versions;
    const branchLabel=(branchOpen?"收合":"展开")+(businessRef==="overall"?"章节":"场次");
    const choose=(ref?:string)=>{if(objectHistory){if(ref)void previewVersion(ref);return;}setVersionOpen(false);void run(ref);};
    const recycle=async(ref:string)=>{
        if(pending.current||!versions.includes(ref)||ref===versions[0])return;
        pending.current=true;setBusy(true);
        try{
            if(ref===version){
                const result=await ctx.commands.execute(scriptPresent,{ref:doc,mode:"manual"},{scope:ctx.scope,signal:ctx.signal});
                if(result.status!=="presented"||result.ref===ref)throw Error("未能切换到最新版本");
            }
            await changeRecycle(ctx,ref,"recycle");
            setVersions(v=>v.filter(x=>x!==ref));
            // If a new version was selected, toolbar may remount; the server receipt remains authoritative.
        }catch(e){if(!ctx.signal.aborted)window.dispatchEvent(new CustomEvent("canvas-lab:professional-notice",{detail:{projectId:canvas.projectId,role:"script",message:e instanceof Error?e.message:"回收未确认"}}));}
        finally{pending.current=false;if(!ctx.signal.aborted)setBusy(false);}
    };
    const recycleWork=async()=>{
        if(pending.current||!versions[0]||!doc||!/^(WK|CP)-/.test(doc))return;
        pending.current=true;setBusy(true);
        try{
            await changeRecycle(ctx,versions[0],"recycle","professional-work");
            await canvas.transact([{type:"delete_node",ids:[id]}]);
        }catch(e){if(!ctx.signal.aborted)window.dispatchEvent(new CustomEvent("canvas-lab:professional-notice",{detail:{projectId:canvas.projectId,role:"script",message:e instanceof Error?e.message:"回收未确认"}}));}
        finally{pending.current=false;if(!ctx.signal.aborted)setBusy(false);}
    };
    return <>
      <IconAction label="Node Talk" disabled={!version||node?.metadata?.projectionStatus==="absent"} onClick={()=>nodeTalk(canvas.projectId,id)}><Glyph name="chat"/></IconAction>
      {doc?.startsWith("CP-")?<IconAction label="采用当前候选版本" disabled={busy||!version||!!node?.metadata?.projectionDecision} onClick={()=>ask(canvas.projectId,[version],"adopt")}><Glyph name="check"/></IconAction>:null}
      {doc&&/^(WK|CP)-/.test(doc)?<IconAction label="回收整个工作成果" disabled={busy||!versions[0]} onClick={()=>void recycleWork()}><RecycleGlyph name="trash"/></IconAction>:null}
      {!doc&&(businessRef==="overall"||isChapter)?<IconAction label={branchLabel} disabled={busy||node?.metadata?.projectionStatus==="absent"} onClick={()=>void run(version||undefined,{ref:String(businessRef),action:branchOpen?"collapse":"expand"})}><Glyph name={branchOpen?"collapse":"expand"}/></IconAction>:null}
      {doc||objectHistory||businessRef==="overall"?<Popover open={versionOpen} onOpenChange={open=>{setVersionOpen(open);setPreview(null);setPreviewError("");}}>
        <Tooltip><TooltipTrigger asChild><PopoverTrigger asChild><button type="button" aria-label={versionLabel} disabled={busy} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40"><Glyph name="history"/></button></PopoverTrigger></TooltipTrigger><TooltipContent>{versionLabel} · {displayRef(objectVersion||version||"未选择")}</TooltipContent></Tooltip>
        <PopoverContent align="center" side="bottom" className="w-60 p-2" data-canvas-no-zoom data-canvas-shortcuts-ignore onMouseDown={e=>e.stopPropagation()} onPointerDown={e=>e.stopPropagation()}>
          <p className="px-2 py-1 text-xs opacity-70">当前：{displayRef(objectVersion||version||"未选择")}</p>
          {!objectHistory?<button type="button" className="w-full rounded px-2 py-2 text-left text-xs hover:bg-accent" onClick={()=>choose(doc)}>最新版本</button>:<p className="px-2 text-xs opacity-70">只读查看，不切换整体分析或回退其他对象。</p>}
          {versionChoices.map(v=><div key={v} className="flex items-center gap-1"><button type="button" aria-label={displayRef(v)} className="flex flex-1 items-center justify-between rounded px-2 py-2 text-left text-xs hover:bg-accent" disabled={busy} onClick={()=>choose(v)}>{displayRef(v)}{v===(objectVersion||version)?<Glyph name="check"/>:null}</button>{!objectHistory&&v!==versions[0]?<IconAction label={"删除 "+displayRef(v)} disabled={busy} onClick={()=>void recycle(v)}><RecycleGlyph name="trash"/></IconAction>:<span className="w-9 text-center text-xs text-muted-foreground" title={objectHistory?"历史只读":"最新版本不可回收"}>{v===versions[0]?"最新":""}</span>}</div>)}
          {objectHistory&&preview?<div className="mt-2 max-h-64 overflow-y-auto rounded border p-2 text-xs"><strong>{preview.ref} · {preview.status==="removed"?"已退休":"只读历史"}</strong>{preview.body===null?<p>对象在此版本已退休。</p>:<div className="space-y-1 mt-2">{Object.entries((preview.body as any)?.object??preview.body as object).map(([key,value])=><div key={key} className="break-words"><span className="opacity-70">{key}：</span>{typeof value==="string"?value:Array.isArray(value)?value.map(v=>typeof v==="string"?v:v.quote??JSON.stringify(v)).join("；"):JSON.stringify(value)}</div>)}</div>}</div>:null}
          {previewError?<p role="status" className="px-2 text-xs">{previewError}</p>:null}
        </PopoverContent>
      </Popover>:null}
    </>;
}
export const scriptMenu:PluginMenu={
    id:"canvas-lab-director:script-node",locations:["canvas.create","canvas.nodeToolbar","canvas.nodeContext"],
    transform:({ctx,canvas,target,items})=>{
        const sourceExists=()=>canvas.getNodes().some(n=>n.metadata?.war170ScriptRole==="source");
        if(target.location==="canvas.create"&&!target.extensions){
            if(sourceExists())return items;
            const position={...target.position};
            return [...items,{id:"canvas-lab-director:create-script",type:"action",title:"创建剧本",description:"小说或剧本原文 · 首次分析",run:async()=>{
                if(sourceExists())return;
                try{
                    const state:ScriptState=await request(ctx,"script/state",{});
                    const source:Source|null=state.sourceImported?await request(ctx,"script/source",{}):null;
                    if(sourceExists())return;
                    const id=crypto.randomUUID();
                    await canvas.transact([{type:"add_node",node:{id,type,title:"剧本原文",position,width:420,height:350,
                        metadata:{content:source?.text??"",format:"markdown",editing:!source,war170ScriptRole:"source",businessProjection:"source:S",projectionOwner:"script",...(source?{war170SourceRef:"S@1",war170SourceSha:source.sha256,projectionVersion:"S@1"}:{})}}}]);
                    canvas.setSelection({nodeIds:[id],connectionId:null});await canvas.flush();
                }catch(e){if(!ctx.signal.aborted)window.dispatchEvent(new CustomEvent("canvas-lab:professional-notice",{detail:{projectId:canvas.projectId,role:"script",message:e instanceof Error?e.message:"创建剧本未确认"}}));}
            }}];
        }
        if(target.location!=="canvas.nodeToolbar"&&target.location!=="canvas.nodeContext")return items;
        const n=canvas.getNodes().find(n=>n.id===target.nodeId);
        if(!n)return items;
        if(n.metadata?.war170Projection||typeof n.metadata?.businessProjection==="string"&&n.metadata.businessProjection.startsWith("document:")){
            return target.location==="canvas.nodeToolbar"?[...items,{id:"canvas-lab-director:script-presentation",type:"content",title:"剧本呈现",Content:ProjectionControls}]:items;
        }
        if(!(n.type==="text"||n.type===type&&n.metadata?.format==="markdown"))return items;
        if(n.type===type&&n.metadata?.war170ScriptRole==="source"){
            return target.location==="canvas.nodeToolbar"?[...items,{id:"canvas-lab-director:script-process",type:"content",title:"小说 Process",Content:ScriptProcess}]:items;
        }
        if(target.location!=="canvas.nodeContext"||sourceExists())return items;
        return [...items,{id:"canvas-lab-director:mark-script",type:"action",title:"设为剧本（Markdown）",run:async()=>{
            const current=canvas.getNodes().find(x=>x.id===n.id);
            if(!current||current.type!==n.type||current.metadata?.content!==n.metadata?.content)throw Error("节点已变化");
            const state:ScriptState=await request(ctx,"script/state",{});
            const source:Source|null=state.sourceImported?await request(ctx,"script/source",{}):null;
            if(source&&source.text!==current.metadata?.content)throw Error("该画布已有冻结原文；请使用创建剧本恢复原文节点");
            if(sourceExists())return;
            const latest=canvas.getNodes().find(x=>x.id===n.id);
            if(!latest||latest.metadata?.content!==current.metadata?.content)throw Error("节点已变化");
            await canvas.transact([{type:"update_node",id:n.id,patch:{type,title:"剧本 · "+n.title},metadata:{format:"markdown",war170ScriptRole:"source",businessProjection:"source:S",projectionOwner:"script",...(source?{war170SourceRef:"S@1",war170SourceSha:source.sha256,projectionVersion:"S@1",editing:false}:{})}}]);await canvas.flush();
        }}];
    }
};
