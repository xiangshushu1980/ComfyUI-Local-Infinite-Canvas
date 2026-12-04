/** Canvas-first E1 entry. Source representation stays a native renderer node.
 * Explicit owner submission uses the existing operator protocol. No credentials
 * stored in metadata or plugin storage, no model/Agent dispatch from rendering. */
import {useEffect,useRef,useState} from "react";
import type {PluginMenu,PluginMenuItemContentProps} from "@infinite-canvas/plugin-sdk";
import {Dialog,DialogTrigger,DialogContent,DialogTitle,DialogDescription} from "@infinite-canvas/plugin-sdk/ui/dialog";
import {request} from "./operator";
import {projectScript,type ScriptKnowledge} from "./script-projection";

const type="multi-format-renderer:document";
type Source={text:string;sha256:string};
type Task={id:string;role?:string;executor?:string;status:string;shortId?:string;reason?:string};
type Status={tasks:Task[];attempts:{taskId:string;state:string;disputed:boolean}[]};
type Model={groupId:string;model:string;label:string};
const button="rounded-md border px-3 py-1.5 text-sm disabled:opacity-40";
function ScriptProcess({ctx,canvas,target}:PluginMenuItemContentProps){
    const id=target.location==="canvas.nodeToolbar"?target.nodeId:"";
    const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[owner,setOwner]=useState("");
    const [models,setModels]=useState<Model[]>([]),[model,setModel]=useState("");
    const [source,setSource]=useState<Source|null>(null),[knowledge,setKnowledge]=useState<ScriptKnowledge|null>(null);
    const [status,setStatus]=useState<Status|null>(null),[message,setMessage]=useState("");
    const pending=useRef(false),submitted=useRef(false);
    const node=()=>canvas.getNodes().find(n=>n.id===id);
    const currentText=()=>{
        const n=node();
        if(n?.type!==type||n.metadata?.format!=="markdown"||n.metadata?.war170ScriptRole!=="source"||!n.metadata?.content?.trim())throw Error("请选择包含原文的 Markdown 剧本");
        return n.metadata.content;
    };
    async function refresh(project:boolean){
        const s:Source|null=await request(ctx,"script/source",{});
        const k:ScriptKnowledge|null=await request(ctx,"script/latest",{});
        const state:Status=await request(ctx,"status",{});
        setSource(s);setKnowledge(k);setStatus(state);
        if(project&&s&&k&&currentText()===s.text){
            // A source is bound by the explicit import, not by matching text alone.
            if(node()?.metadata?.war170SourceSha!==s.sha256)throw Error("原文尚未绑定；请通过 Process 入口核对");
            const ops=projectScript(canvas.getSnapshot(),id,k);
            if(ops.length){await canvas.transact(ops);await canvas.flush();}
            setMessage("已呈现 "+k.ref+" · 未批准候选");
        }
        return {s,k,state};
    }
    async function modelsRead(){
        const res=await fetch("/api/channels",{signal:ctx.signal,cache:"no-store"});
        if(!res.ok)throw Error("读取模型失败");
        const data=await res.json(),list:Model[]=[];
        for(const c of data?.channels??[])for(const g of c.groups??[])if(g.hasApiKey)for(const m of g.models??[])
            if(m.capability==="text"&&m.scriptId==="canvas-lab-siwc-preview"&&["gpt-6-luna","gpt-6.1-terra"].includes(m.name))list.push({groupId:g.id,model:m.name,label:m.label??m.name});
        const preferred=list.find(m=>m.model==="gpt-6-luna")??list[0];
        setModels(list);setModel(v=>list.some(m=>JSON.stringify([m.groupId,m.model])===v)?v:preferred?JSON.stringify([preferred.groupId,preferred.model]):"");
    }
    async function guard(fn:()=>Promise<void>){
        if(pending.current||ctx.signal.aborted)return;
        pending.current=true;setBusy(true);setMessage("");
        try{await fn();}catch(e){if(!ctx.signal.aborted)setMessage(e instanceof Error?e.message:"操作未确认");}
        finally{pending.current=false;if(!ctx.signal.aborted)setBusy(false);}
    }
    const tasks=status?.tasks.filter(t=>t.role==="script"&&t.executor==="native-professional-text")??[];
    const active=tasks.some(t=>["waiting","active"].includes(t.status));
    const disputed=status?.attempts.some(a=>tasks.some(t=>t.id===a.taskId)&&(a.disputed||a.state==="unknown"));
    const selected=models.find(m=>JSON.stringify([m.groupId,m.model])===model);
    useEffect(()=>{
        if(!open)return;
        void guard(async()=>{await refresh(false);await modelsRead();});
        // The popup is a view of the current node. A closed view never starts work.
    },[open]);
    useEffect(()=>{
        if(!open||!active)return;
        const timer=setInterval(()=>{if(!pending.current&&!ctx.signal.aborted)void guard(async()=>{await refresh(true);});},3000);
        return()=>clearInterval(timer);
    },[open,active]);
    const start=()=>void guard(async()=>{
        if(!selected||!owner||submitted.current)throw Error("请选择模型并完成本地 Owner 授权");
        const text=currentText();
        const {s,k,state}=await refresh(false);
        const related=state.tasks.filter(t=>t.role==="script"&&t.executor==="native-professional-text");
        if(related.some(t=>["waiting","active"].includes(t.status))||state.attempts.some(a=>related.some(t=>t.id===a.taskId)&&(a.disputed||a.state==="unknown")))throw Error("已有未结任务，请先核对状态");
        if(s&&s.text!==text)throw Error("原文已修改；当前 S@1 不可覆盖");
        const imported:Source=await request(ctx,"script/import",{text},owner);
        if(currentText()!==text)throw Error("导入后原文发生变化，请核对");
        await canvas.transact([{type:"update_node",id,metadata:{war170SourceRef:"S@1",war170SourceSha:imported.sha256}}]);
        await canvas.flush();setSource(imported);
        submitted.current=true;
        try{
            await request(ctx,"script/process",{commandId:crypto.randomUUID(),groupId:selected.groupId,model:selected.model,sourceSha:imported.sha256,expectedKnowledge:k?.ref??null},owner);
            setOwner("");await refresh(true);submitted.current=false;setMessage("已提交剧本分析 · Agent 后台执行");
        }catch{setOwner("");throw Error("提交未确认；请核对任务状态，不要重复提交");}
    });
    return <Dialog open={open} onOpenChange={value=>{setOpen(value);if(!value)setOwner("");}}>
        <DialogTrigger asChild><button type="button" className="mx-1 h-9 rounded-lg px-2.5 text-sm hover:bg-accent" aria-label="剧本 Process">▶ Process</button></DialogTrigger>
        <DialogContent><DialogTitle>剧本分析</DialogTitle><DialogDescription>由剧本 Agent 独立分析当前原文；成果回到这张画布。</DialogDescription>
            <div className="space-y-3 text-sm">
                <p>{source?"原文 S@1 · "+source.sha256.slice(0,8):"未导入原文"} {knowledge?" · "+knowledge.ref+" 未批准":""}</p>
                {tasks.slice(-3).map(t=><p key={t.id}>{t.shortId??"剧本任务"} · {t.status}{t.reason?" · "+t.reason:""}</p>)}
                <label className="block">模型<select aria-label="剧本分析模型" className="mt-1 w-full rounded border p-2" value={model} onChange={e=>setModel(e.target.value)}><option value="">选择模型</option>{models.map(m=><option key={JSON.stringify([m.groupId,m.model])} value={JSON.stringify([m.groupId,m.model])}>{m.label}</option>)}</select></label>
                <label className="block">本地 Owner 授权<input aria-label="剧本 Owner 令牌" autoComplete="off" type="password" className="mt-1 w-full rounded border p-2" value={owner} onChange={e=>setOwner(e.target.value)}/></label>
                <div className="flex flex-wrap gap-2"><button type="button" className={button+" bg-primary text-primary-foreground"} disabled={busy||!status||!owner||!selected||active||!!disputed||submitted.current} onClick={start}>开始分析</button>
                    <button type="button" className={button} disabled={busy} onClick={()=>void guard(async()=>{await refresh(false);await modelsRead();})}>刷新状态</button>
                    <button type="button" className={button} disabled={busy||!knowledge} onClick={()=>void guard(async()=>{await refresh(true);})}>呈现成果</button></div>
                <p role="status">{message}</p>
            </div>
        </DialogContent>
    </Dialog>;
}
export const scriptMenu:PluginMenu={
    id:"canvas-lab-director:script-node",locations:["canvas.nodeToolbar","canvas.nodeContext"],
    transform:({canvas,target,items})=>{
        if(target.location!=="canvas.nodeToolbar"&&target.location!=="canvas.nodeContext")return items;
        const n=canvas.getNodes().find(n=>n.id===target.nodeId);
        if(!n||n.metadata?.war170Projection||!(n.type==="text"||n.type===type&&n.metadata?.format==="markdown"))return items;
        if(n.type===type&&n.metadata?.war170ScriptRole==="source"){
            return target.location==="canvas.nodeToolbar"?[...items,{id:"canvas-lab-director:script-process",type:"content",title:"剧本 Process",Content:ScriptProcess}]:items;
        }
        // Explicit action only; ordinary Markdown nodes gain no Process UI.
        if(target.location!=="canvas.nodeContext")return items;
        return [...items,{id:"canvas-lab-director:mark-script",type:"action",title:"设为剧本（Markdown）",run:async()=>{
            const current=canvas.getNodes().find(x=>x.id===n.id);
            if(!current||current.type!==n.type||current.metadata?.content!==n.metadata?.content)throw Error("节点已变化");
            await canvas.transact([{type:"update_node",id:n.id,patch:{type},metadata:{format:"markdown",war170ScriptRole:"source"}}]);await canvas.flush();
        }}];
    }
};
