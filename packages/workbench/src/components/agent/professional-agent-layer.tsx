import { useEffect, useRef, useState } from "react";
import { Bot, GitBranch, LoaderCircle, Plus, Crosshair, Layers, Square } from "lucide-react";
import { openProfessionalAgent, professionalAgentRoles, refreshProfessionalAgents, resetProfessionalAgents, spawnProfessionalAgent, stopProfessionalAgent, openNodeQuestion, attachActiveCanvasReferences, ensureNodeTalk, professionalNodeRef, useProfessionalAgentStore, type ProfessionalAgent, type ProfessionalRole } from "@workbench/stores/use-professional-agent-store";
import { useThemeStore } from "@workbench/stores/use-theme-store";
import { canvasThemes } from "@workbench/lib/canvas-theme";
import {nodeTalkIdentity} from "@infinite-canvas/shared/professional-ref";
import {canvasChatReference} from "@workbench/lib/agent/chat-references";
import {NodeTalkPanel} from "./node-talk-panel";
import {InheritanceIcon} from "./inheritance-icon";
import {projectionIdentity} from "@infinite-canvas/shared/canvas/ops/projection";
import type {CanvasNodeData} from "@infinite-canvas/shared/canvas/schema/canvas";
import type {ViewportTransform} from "@workbench/types/canvas";
const working=(a:ProfessionalAgent)=>a.status==="running"||a.operationStatus==="working";
type Notice={role:ProfessionalRole;message:string};
type LayerProps={projectId:string;nodes:CanvasNodeData[];viewport:ViewportTransform;size:{width:number;height:number};onFocus:(id:string)=>void};
function activeNodes(agent:ProfessionalAgent,nodes:CanvasNodeData[]){
    if(!working(agent))return [];
    const targets=new Set(agent.operationTargets??[]);
    return nodes.filter(n=>targets.has(n.id)||targets.has(projectionIdentity(n)??"")||targets.has("source:S")&&n.metadata?.war170SourceRef==="S@1");
}
const states={idle:"待命",running:"工作中",completed:"已完成",failed:"失败",interrupted:"已中断"};
export function ProfessionalSpawnMenu({projectId,onClose}:{projectId:string;onClose:()=>void}){
    const available=useProfessionalAgentStore(s=>s.projectId===projectId&&s.available);
    const agents=useProfessionalAgentStore(s=>s.agents);
    const pending=useProfessionalAgentStore(s=>s.pending);
    if(!available)return null;
    return <div className="border-t mt-1 pt-1"><p className="px-2 py-1 text-xs opacity-60">Spawn Agent</p>
        {(Object.keys(professionalAgentRoles) as ProfessionalRole[]).map(role=>{
            const meta=professionalAgentRoles[role],existing=agents.find(a=>a.role===role&&!a.parentThreadId&&!a.nodeTalk&&!a.archived);
            return <button key={role} type="button" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50" disabled={pending.includes(role)} onClick={()=>{onClose();void (existing?openProfessionalAgent(existing):spawnProfessionalAgent(projectId,role)).catch(()=>{});}}>
                <Bot className="size-4" style={{color:meta.color}}/>{meta.title}<span className="ml-auto text-xs opacity-60">{existing?"打开":"Spawn"}</span>
            </button>;
        })}
    </div>;
}
function AgentNPC({agent,all,nodes,expanded,onToggle,onFocus,notice}:{agent:ProfessionalAgent;all:ProfessionalAgent[];nodes:CanvasNodeData[];expanded:string[];onToggle:(id:string)=>void;onFocus:(id:string)=>void;notice?:Notice}){
    const targets=activeNodes(agent,nodes),shown=expanded.includes(agent.threadId),busy=working(agent);
    const ownedShown=expanded.includes("owned:"+agent.threadId);
    const actual=busy?(agent.operationTargets??[]):[];
    const missing=actual.filter(r=>!targets.some(n=>n.id===r||projectionIdentity(n)===r||r==="source:S"&&n.metadata?.war170SourceRef==="S@1"));
    const shortTarget=(r:string)=>r==="source:S"?"S@1":r.startsWith("script:")?r.slice(7):r.startsWith("document:")?r.slice(9):"未呈现的画布对象";
    const theme=canvasThemes[useThemeStore(s=>s.theme)];
    const pending=useProfessionalAgentStore(s=>s.pending.includes(agent.threadId));
    const meta=professionalAgentRoles[agent.role];
    const branch=!!agent.parentThreadId;
    const branches=all.filter(a=>a.parentThreadId===agent.threadId&&!a.archived&&!a.nodeTalk);
    const activity=notice?.role===agent.role&&!branch&&!busy?notice.message:agent.activity??(busy?"正在执行专业任务":agent.status==="completed"?"上一轮工作完成":agent.status==="failed"?"请查看失败原因":"等待对话");
    return <div className={branch?"ml-3 mt-1":"mb-2"} data-agent-thread={agent.threadId}>
        <div className="flex items-stretch rounded-lg border shadow-sm overflow-hidden" style={{background:theme.node.panel,borderColor:theme.node.stroke,borderLeftColor:meta.color,borderLeftWidth:3,color:theme.node.text}}>
            <button type="button" aria-label={branch?"打开 Side Talk":"打开 "+meta.title} className="flex min-w-0 flex-1 items-start gap-2 px-2.5 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10" onClick={()=>void openProfessionalAgent(agent).catch(()=>{})}>
                <span className="mt-0.5 shrink-0" style={{color:meta.color}}>{branch?<GitBranch className="size-4"/>:<Bot className="size-5"/>}</span>
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 text-xs font-semibold">{branch?"Side Talk":meta.title}{branch?<InheritanceIcon status={agent.inheritanceStatus}/>:null}{busy?<LoaderCircle className="ml-auto size-3 animate-spin"/>:<span className="ml-auto font-normal opacity-65">{states[agent.status]}</span>}</span>
                    <span className="mt-0.5 block truncate text-[11px] opacity-70" title={notice?.role===agent.role&&!branch&&!busy?notice.message:agent.error??activity}>{activity}</span>
                </span>
            </button>
            <button type="button" aria-label={(branch?"Side Talk":meta.title)+" 正在操作的节点"} title={actual.length?"显示 "+actual.length+" 个当前操作对象":"当前没有绑定操作对象"} className="px-1.5 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40" aria-pressed={shown} disabled={!actual.length} onClick={()=>onToggle(agent.threadId)}><Crosshair className="size-4" style={{color:shown?meta.color:undefined}}/></button>
            {!branch&&agent.role==="script"?<button type="button" aria-label="负责对象" title={ownedShown?"取消强调负责对象":"强调全部负责对象"} aria-pressed={ownedShown} className="px-1.5 hover:bg-black/5 dark:hover:bg-white/10" onClick={()=>onToggle("owned:"+agent.threadId)}><Layers className="size-4" style={{color:ownedShown?meta.color:undefined}}/></button>:null}
            {busy?<button type="button" aria-label="停止当前轮" title={agent.canStop?"请求停止本轮":"当前未进入可停止阶段或正在结算"} disabled={!agent.canStop} className="px-1.5 disabled:opacity-40 hover:bg-black/5 dark:hover:bg-white/10" onClick={()=>void stopProfessionalAgent(agent)}><Square className="size-3"/></button>:null}
            {!branch?<button type="button" aria-label={"为"+meta.title+"开启 Side Talk"} title="开启 Side Talk" className="px-2 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50" disabled={pending} onClick={()=>void spawnProfessionalAgent(agent.projectId,agent.role,agent.threadId).catch(()=>{})}><Plus className="size-4"/></button>:null}
        </div>
        {shown&&actual.length?<div className="mt-1 max-h-40 overflow-y-auto rounded-md border p-1 shadow-sm" style={{background:theme.node.panel,borderColor:theme.node.stroke,color:theme.node.text}}>{targets.map(n=><button key={n.id} type="button" title={n.title} className="block w-full truncate rounded px-2 py-1 text-left text-xs hover:bg-black/5 dark:hover:bg-white/10" onClick={()=>onFocus(n.id)}>{n.title}</button>)}{missing.map((r,i)=><p key={r} className="px-2 py-1 text-xs opacity-70">{shortTarget(r)} · 未呈现</p>)}</div>:null}
        {branches.map(b=><AgentNPC key={b.threadId} agent={b} all={all} nodes={nodes} expanded={expanded} onToggle={onToggle} onFocus={onFocus}/>)}
    </div>;
}
export function ProfessionalAgentLayer({projectId,nodes,viewport,size,onFocus}:LayerProps){
    const {agents,error,available}=useProfessionalAgentStore();
    const [expanded,setExpanded]=useState<string[]>([]),[notice,setNotice]=useState<Notice>();
    const [nodeTalk,setNodeTalk]=useState<{identity:string;ref:string;nodeId:string}|null>(null);
    const [nodeFocused,setNodeFocused]=useState(false);
    const [nodeError,setNodeError]=useState("");
    const latest=useRef({nodes,nodeTalk,nodeFocused});latest.current={nodes,nodeTalk,nodeFocused};
    useEffect(()=>{
        const open=(e:Event)=>{
            const d=(e as CustomEvent).detail;
            if(d?.projectId!==projectId)return;
            const n=latest.current.nodes.find(n=>n.id===d.nodeId);
            const ref=n&&professionalNodeRef(n),identity=ref&&nodeTalkIdentity(ref);
            if(!n||!ref||!identity){setNotice({role:"script",message:"节点没有独立业务版本，请先生成新剧本分析"});return;}
            setNodeError("");setNodeTalk({identity,ref,nodeId:n.id});setNodeFocused(true);
            void ensureNodeTalk(projectId,ref).catch(e=>setNodeError(String(e.message??e)));
        };
        const attach=(ids:readonly string[],mode:"toggle"|"add")=>{
            const refs=latest.current.nodes.filter(n=>ids.includes(n.id)).map(n=>canvasChatReference(n,professionalNodeRef(n)));
            if(!refs.length)return;
            const selected=latest.current.nodeTalk;
            const active=latest.current.nodeFocused&&selected?useProfessionalAgentStore.getState().agents.find(a=>!a.archived&&a.nodeTalk?.identity===selected.identity):undefined;
            if(latest.current.nodeFocused&&selected&&!active){setNodeError("节点对话尚未创建完成");return;}
            try{attachActiveCanvasReferences(projectId,refs,mode,active?.threadId);}
            catch(e){setNotice({role:"script",message:String((e as Error).message??e)});}
        };
        const middle=(e:Event)=>{const id=(e as CustomEvent).detail?.nodeId;if(typeof id==="string")attach([id],"toggle");};
        const batch=(e:Event)=>{const d=(e as CustomEvent).detail;if(d?.projectId===projectId&&Array.isArray(d.nodeIds))attach(d.nodeIds,"add");};
        const focus=(e:Event)=>{if((e as CustomEvent).detail?.projectId===projectId)setNodeFocused(false);};
        window.addEventListener("canvas-lab:node-talk",open);
        window.addEventListener("canvas-lab:professional-middle-reference",middle);
        window.addEventListener("canvas-lab:batch-reference",batch);
        window.addEventListener("canvas-lab:professional-active",focus);
        return()=>{window.removeEventListener("canvas-lab:node-talk",open);window.removeEventListener("canvas-lab:professional-middle-reference",middle);window.removeEventListener("canvas-lab:batch-reference",batch);window.removeEventListener("canvas-lab:professional-active",focus);};
    },[projectId]);
    useEffect(()=>{
        resetProfessionalAgents(projectId);setExpanded([]);setNotice(undefined);setNodeTalk(null);setNodeFocused(false);setNodeError("");
        let active=true,busy=false;
        const question=(event:Event)=>{const d=(event as CustomEvent).detail;if(d?.projectId===projectId&&Array.isArray(d.refs)&&d.refs.every((r:unknown)=>typeof r==="string"))void openNodeQuestion(projectId,d.refs,d.intent==="adopt"?"adopt":undefined).catch(e=>setNotice({role:"script",message:String(e.message??e)}));};
        window.addEventListener("canvas-lab:professional-question",question);
        const receive=(event:Event)=>{const d=(event as CustomEvent).detail;if(d?.projectId===projectId&&Object.hasOwn(professionalAgentRoles,d.role)&&typeof d.message==="string")setNotice({role:d.role,message:d.message});};
        window.addEventListener("canvas-lab:professional-notice",receive);
        const poll=async()=>{
            if(!active||busy)return;busy=true;
            try{await refreshProfessionalAgents(projectId);}catch{if(active)useProfessionalAgentStore.setState(s=>s.projectId===projectId?{available:false,error:s.available?"Agent 状态暂不可用":s.error}:{});}
            finally{busy=false;}
        };
        void poll();const timer=setInterval(()=>void poll(),1500);
        return ()=>{active=false;clearInterval(timer);window.removeEventListener("canvas-lab:professional-notice",receive);window.removeEventListener("canvas-lab:professional-question",question);if(useProfessionalAgentStore.getState().projectId===projectId)resetProfessionalAgents("");};
    },[projectId]);
    useEffect(()=>{
        if(notice&&agents.some(a=>a.role===notice.role&&!a.parentThreadId&&!a.nodeTalk&&working(a)))setNotice(undefined);
    },[agents,notice]);
    useEffect(()=>{setExpanded(v=>v.filter(id=>agents.some(a=>id==="owned:"+a.threadId||a.threadId===id&&working(a))));},[agents]);
    const current=agents.filter(a=>!a.archived&&!a.nodeTalk);
    const nodeAgent=nodeTalk?agents.find(a=>!a.archived&&a.nodeTalk?.identity===nodeTalk.identity):undefined;
    const anchor=nodeTalk?nodes.find(n=>{const r=professionalNodeRef(n);return r&&nodeTalkIdentity(r)===nodeTalk.identity;}):undefined;
    const unattachedTalks=agents.filter(a=>!a.archived&&a.nodeTalk&&!nodes.some(n=>{const r=professionalNodeRef(n);return r&&nodeTalkIdentity(r)===a.nodeTalk?.identity;}));
    const highlighted=current.flatMap(a=>expanded.includes("owned:"+a.threadId)?nodes.filter(n=>n.metadata?.projectionStatus!=="absent"&&projectionIdentity(n)!=="source:S"&&(n.metadata?.projectionOwner===a.role||!n.metadata?.projectionOwner&&a.responsibilities?.some(o=>o.target===projectionIdentity(n)))).map(n=>({a,n})):[]);
    const placements=current.flatMap(a=>{
        const targets=activeNodes(a,nodes);
        const anchor=targets.find(n=>n.id===a.focusTarget||projectionIdentity(n)===a.focusTarget)??targets[0];
        if(!anchor)return [];
        const x=viewport.x+(anchor.position.x+anchor.width/2)*viewport.k;
        const y=viewport.y+anchor.position.y*viewport.k-48;
        // Do not pretend to be above a different node when the real anchor is off-screen.
        if(x<120||x>size.width-120||y<55||y>size.height-40)return [];
        return [{agent:a,anchor,x,y}];
    });
    const attached=new Set(placements.map(p=>p.agent.threadId));
    const dock=current.filter(a=>!attached.has(a.threadId)&&!a.parentThreadId);
    const unattached=current.filter(a=>!attached.has(a.threadId));
    const toggle=(id:string)=>setExpanded(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]);
    const render=(a:ProfessionalAgent)=><AgentNPC key={a.threadId} agent={a} all={unattached} nodes={nodes} expanded={expanded} onToggle={toggle} onFocus={onFocus} notice={notice}/>;
    if(!current.length&&!error&&!notice&&!nodeTalk)return null;
    return <div className="absolute inset-0 z-40 pointer-events-none" aria-label="Agent 活动层">
        {current.filter(a=>expanded.includes(a.threadId)).flatMap(a=>activeNodes(a,nodes).map(n=><div key={a.threadId+":"+n.id} data-agent-target={n.id} className="absolute rounded-md border-2 pointer-events-none" style={{left:viewport.x+n.position.x*viewport.k-4,top:viewport.y+n.position.y*viewport.k-4,width:n.width*viewport.k+8,height:n.height*viewport.k+8,borderColor:professionalAgentRoles[a.role].color,boxShadow:"0 0 12px "+professionalAgentRoles[a.role].color+"80"}}/>))}
        {highlighted.map(({a,n})=><div key={"owned:"+a.threadId+":"+n.id} data-agent-owned={n.id} className="absolute rounded-xl border-[3px] pointer-events-none" style={{left:viewport.x+n.position.x*viewport.k-4,top:viewport.y+n.position.y*viewport.k-4,width:n.width*viewport.k+8,height:n.height*viewport.k+8,borderColor:professionalAgentRoles[a.role].color,background:professionalAgentRoles[a.role].color+"12",boxShadow:"0 0 0 3px "+professionalAgentRoles[a.role].color+"35,0 0 18px "+professionalAgentRoles[a.role].color+"70"}}/>)}
        {placements.map(({agent,anchor,x,y},i)=><div key={agent.threadId} data-agent-anchor={anchor.id} data-canvas-no-zoom data-canvas-shortcuts-ignore className="absolute w-60 -translate-x-1/2 -translate-y-full pointer-events-auto" style={{left:x,top:y-i*5}}>{render(agent)}</div>)}
        {nodeTalk?<div className="absolute z-50 pointer-events-auto" style={{width:Math.min(420,Math.max(250,size.width-24)),left:Math.max(12,Math.min(size.width-432,anchor?viewport.x+(anchor.position.x+anchor.width)*viewport.k+12:12)),top:Math.max(12,Math.min(size.height-440,anchor?viewport.y+anchor.position.y*viewport.k:12))}} data-canvas-no-zoom data-canvas-shortcuts-ignore onPointerDownCapture={()=>setNodeFocused(true)}>
            <NodeTalkPanel key={nodeAgent?.threadId??nodeTalk.identity} projectId={projectId} agent={nodeAgent} title={anchor?.title??nodeTalk.identity} currentRef={anchor?professionalNodeRef(anchor)??nodeTalk.ref:nodeTalk.ref} missing={!anchor} error={nodeError} onClose={()=>{setNodeTalk(null);setNodeFocused(false);setNodeError("");}} onCreate={()=>{setNodeError("");void ensureNodeTalk(projectId,anchor?professionalNodeRef(anchor)??nodeTalk.ref:nodeTalk.ref).catch(e=>setNodeError(String(e.message??e)));}}/>
        </div>:null}
        <div className="absolute right-4 top-16 max-h-[65%] w-60 overflow-y-auto thin-scrollbar pointer-events-auto" data-canvas-no-zoom data-canvas-shortcuts-ignore>
            {dock.map(render)}
            {unattachedTalks.length?<details className="rounded-lg border bg-background p-2 text-xs"><summary className="cursor-pointer">未呈现对象的 Node Talk · {unattachedTalks.length}</summary>{unattachedTalks.map(a=><button key={a.threadId} type="button" className="mt-1 flex w-full items-center gap-1 rounded p-1 text-left hover:bg-accent" onClick={()=>{setNodeTalk({identity:a.nodeTalk!.identity,ref:a.nodeTalk!.initialRef,nodeId:""});setNodeFocused(true);setNodeError("");}}><InheritanceIcon status={a.inheritanceStatus}/>{a.nodeTalk!.identity}</button>)}</details>:null}
            {notice&&!current.some(a=>a.role===notice.role&&!a.parentThreadId)?<div role="status" className="rounded-md border bg-background p-2 text-xs">{professionalAgentRoles[notice.role].title} · {notice.message}</div>:null}
            {error?<div role="status" className="rounded-md border bg-background p-2 text-xs">{error}</div>:null}
            {!available&&agents.length>0?<p className="bg-background px-2 text-xs">状态暂不可用 · 保留上次记录</p>:null}
        </div>
    </div>;
}
