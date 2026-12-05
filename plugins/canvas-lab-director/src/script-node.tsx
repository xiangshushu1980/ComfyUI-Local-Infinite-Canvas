/** R4: Process is a direct action; presentation/version controls use one programmatic command. */
import {useEffect,useRef,useState} from "react";
import type {PluginMenu,PluginMenuItemContentProps} from "@infinite-canvas/plugin-sdk";
import {request} from "./operator";
import type {ScriptKnowledge} from "./script-projection";
import {documentIdOf} from "./document-projection";
import {scriptPresent} from "./tools";
const type="multi-format-renderer:document";
type Source={text:string;sha256:string};
type Task={id:string;role?:string;executor?:string;status:string;shortId?:string;reason?:string};
type Status={tasks:Task[];attempts:{taskId:string;state:string;disputed:boolean}[]};
type Model={groupId:string;model:string;label:string};
const button="mx-1 h-9 rounded-lg px-2.5 text-sm hover:bg-accent disabled:opacity-40";
const related=(s:Status)=>s.tasks.filter(t=>t.role==="script"&&t.executor==="native-professional-text");
const unresolved=(s:Status)=>related(s).some(t=>["waiting","active"].includes(t.status))||s.attempts.some(a=>related(s).some(t=>t.id===a.taskId)&&(a.disputed||a.state==="unknown"));
function ScriptProcess({ctx,canvas,target}:PluginMenuItemContentProps){
    const id=target.location==="canvas.nodeToolbar"?target.nodeId:"";
    const [busy,setBusy]=useState(false),[status,setStatus]=useState<Status|null>(null),[message,setMessage]=useState("");
    const pending=useRef(false);
    const currentText=()=>{
        const n=canvas.getNodes().find(n=>n.id===id);
        if(n?.type!==type||n.metadata?.format!=="markdown"||n.metadata?.war170ScriptRole!=="source"||!n.metadata?.content?.trim())throw Error("请选择包含原文的小说节点");
        return n.metadata.content;
    };
    useEffect(()=>{
        let active=true;
        const poll=async()=>{try{const s:Status=await request(ctx,"status",{});if(active)setStatus(s);}catch{}};
        void poll();const timer=setInterval(()=>void poll(),3000);
        return()=>{active=false;clearInterval(timer);};
    },[ctx.scope.projectId]);
    const start=async()=>{
        if(pending.current)return;
        pending.current=true;setBusy(true);setMessage("");
        try{
            const text=currentText();
            const [s,k,state,channels,agents]=await Promise.all([
                request(ctx,"script/source",{}) as Promise<Source|null>,
                request(ctx,"script/latest",{}) as Promise<ScriptKnowledge|null>,
                request(ctx,"status",{}) as Promise<Status>,
                fetch("/api/channels",{signal:ctx.signal,cache:"no-store"}).then(r=>{if(!r.ok)throw Error("读取模型失败");return r.json();}),
                fetch("/api/models/director-agents/"+encodeURIComponent(canvas.projectId),{signal:ctx.signal,cache:"no-store"}).then(r=>{if(!r.ok)throw Error("读取剧本 Agent 失败");return r.json();})
            ]);
            setStatus(state);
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
            await canvas.transact([{type:"update_node",id,metadata:{war170SourceRef:"S@1",war170SourceSha:imported.sha256,businessProjection:"source:S",projectionOwner:"script",projectionVersion:"S@1"}}]);
            await canvas.flush();
            await request(ctx,"script/process",{commandId:crypto.randomUUID(),groupId:selected.groupId,model:selected.model,sourceSha:imported.sha256,expectedKnowledge:k?.ref??null});
            setStatus(await request(ctx,"status",{}));setMessage("已提交 · "+selected.label);
        }catch(e){if(!ctx.signal.aborted)setMessage(e instanceof Error?e.message:"提交未确认，请核对任务");}
        finally{pending.current=false;if(!ctx.signal.aborted)setBusy(false);}
    };
    const task=status&&related(status).at(-1),active=status&&unresolved(status);
    return <div className="flex items-center gap-1">
        <button type="button" className={button} aria-label="小说 Process" disabled={busy||!!active} onClick={()=>void start()}>{busy?"提交中…":active?"分析中…":"▶ Process"}</button>
        <span role="status" className="max-w-56 truncate text-xs opacity-70" title={message||task?.reason||task?.status}>{message||task?.status||""}</span>
    </div>;
}
function ProjectionControls({ctx,canvas,target}:PluginMenuItemContentProps){
    const id=target.location==="canvas.nodeToolbar"?target.nodeId:"",node=canvas.getNodes().find(n=>n.id===id);
    const doc=typeof node?.metadata?.businessProjection==="string"&&node.metadata.businessProjection.startsWith("document:")?node.metadata.businessProjection.slice(9):undefined;
    const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[versions,setVersions]=useState<string[]>([]);
    const pending=useRef(false);
    useEffect(()=>{
        let active=true;
        request(ctx,"knowledge/catalog",{}).then(c=>{if(active)setVersions(c.entries.filter((e:any)=>doc?e.kind==="document"&&documentIdOf(e.ref)===doc:e.kind==="script").map((e:any)=>e.ref).reverse());}).catch(()=>{});
        return()=>{active=false;};
    },[ctx.scope.projectId,node?.metadata?.projectionLatest,node?.metadata?.projectionVersion]);
    const run=async(ref?:string,scope:"existing"|"related"="related")=>{
        if(pending.current)return;pending.current=true;setBusy(true);setMessage("");
        try{
            const r=await ctx.commands.execute(scriptPresent,{ref,mode:"manual",scope},{scope:ctx.scope,signal:ctx.signal});
            setMessage(r.status==="presented"?"已呈现 "+r.ref:"尚无已保存成果");
        }catch(e){if(!ctx.signal.aborted)setMessage(e instanceof Error?e.message:"呈现未确认");}
        finally{pending.current=false;if(!ctx.signal.aborted)setBusy(false);}
    };
    const version=String(node?.metadata?.projectionVersion??node?.metadata?.war170Knowledge??"");
    return <div className="flex items-center gap-1">
        <button type="button" className={button} disabled={busy} onClick={()=>void run(version||doc)}>{doc?"呈现文档":"呈现关联"}</button>
        <button type="button" className={button} disabled={busy} onClick={()=>void run(doc)}>刷新最新</button>
        <select aria-label={doc?"文档呈现版本":"剧本呈现版本"} title="只切换显示版本，不回滚数据" className="h-8 rounded border px-1 text-xs" disabled={busy} value={version} onChange={e=>void run(e.target.value||doc,"existing")}>
            <option value="">最新</option>
            {!versions.includes(version)&&version?<option value={version}>{version}</option>:null}
            {versions.map(v=><option value={v} key={v}>{v}{v===versions[0]?" · 最新":""}</option>)}
        </select>
        <span className="max-w-48 truncate text-xs" role="status" title={message}>{message}</span>
    </div>;
}
export const scriptMenu:PluginMenu={
    id:"canvas-lab-director:script-node",locations:["canvas.nodeToolbar","canvas.nodeContext"],
    transform:({canvas,target,items})=>{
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
        if(target.location!=="canvas.nodeContext"||canvas.getNodes().some(n=>n.metadata?.war170ScriptRole==="source"))return items;
        return [...items,{id:"canvas-lab-director:mark-script",type:"action",title:"设为小说（Markdown）",run:async()=>{
            const current=canvas.getNodes().find(x=>x.id===n.id);
            if(!current||current.type!==n.type||current.metadata?.content!==n.metadata?.content)throw Error("节点已变化");
            await canvas.transact([{type:"update_node",id:n.id,patch:{type,title:"小说 · "+n.title},metadata:{format:"markdown",war170ScriptRole:"source",businessProjection:"source:S",projectionOwner:"script"}}]);await canvas.flush();
        }}];
    }
};
