import { useEffect } from "react";
import { Bot, GitBranch, LoaderCircle, Plus } from "lucide-react";
import { openProfessionalAgent, professionalAgentRoles, refreshProfessionalAgents, resetProfessionalAgents, spawnProfessionalAgent, useProfessionalAgentStore, type ProfessionalAgent, type ProfessionalRole } from "@workbench/stores/use-professional-agent-store";
import { useThemeStore } from "@workbench/stores/use-theme-store";
import { canvasThemes } from "@workbench/lib/canvas-theme";
const states={idle:"待命",running:"工作中",completed:"已完成",failed:"失败",interrupted:"已中断"};
export function ProfessionalSpawnMenu({projectId,onClose}:{projectId:string;onClose:()=>void}){
    const available=useProfessionalAgentStore(s=>s.projectId===projectId&&s.available);
    const agents=useProfessionalAgentStore(s=>s.agents);
    const pending=useProfessionalAgentStore(s=>s.pending);
    if(!available)return null;
    return <div className="border-t mt-1 pt-1"><p className="px-2 py-1 text-xs opacity-60">Spawn Agent</p>
        {(Object.keys(professionalAgentRoles) as ProfessionalRole[]).map(role=>{
            const meta=professionalAgentRoles[role],existing=agents.find(a=>a.role===role&&!a.parentThreadId&&!a.archived);
            return <button key={role} type="button" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50" disabled={pending.includes(role)} onClick={()=>{onClose();void (existing?openProfessionalAgent(existing):spawnProfessionalAgent(projectId,role)).catch(()=>{});}}>
                <Bot className="size-4" style={{color:meta.color}}/>{meta.title}<span className="ml-auto text-xs opacity-60">{existing?"打开":"Spawn"}</span>
            </button>;
        })}
    </div>;
}
function AgentNPC({agent,all}:{agent:ProfessionalAgent;all:ProfessionalAgent[]}){
    const theme=canvasThemes[useThemeStore(s=>s.theme)];
    const pending=useProfessionalAgentStore(s=>s.pending.includes(agent.threadId));
    const meta=professionalAgentRoles[agent.role];
    const branch=!!agent.parentThreadId;
    const branches=all.filter(a=>a.parentThreadId===agent.threadId&&!a.archived);
    const activity=agent.activity??(agent.status==="running"?"正在执行专业任务":agent.status==="completed"?"上一轮工作完成":agent.status==="failed"?"请查看失败原因":"等待对话");
    return <div className={branch?"ml-3 mt-1":"mb-2"} data-agent-thread={agent.threadId}>
        <div className="flex items-stretch rounded-lg border shadow-sm overflow-hidden" style={{background:theme.node.panel,borderColor:theme.node.stroke,borderLeftColor:meta.color,borderLeftWidth:3,color:theme.node.text}}>
            <button type="button" aria-label={branch?"打开 Side Talk":"打开 "+meta.title} className="flex min-w-0 flex-1 items-start gap-2 px-2.5 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10" onClick={()=>void openProfessionalAgent(agent).catch(()=>{})}>
                <span className="mt-0.5 shrink-0" style={{color:meta.color}}>{branch?<GitBranch className="size-4"/>:<Bot className="size-5"/>}</span>
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 text-xs font-semibold">{branch?"Side Talk":meta.title}{agent.status==="running"?<LoaderCircle className="ml-auto size-3 animate-spin"/>:<span className="ml-auto font-normal opacity-65">{states[agent.status]}</span>}</span>
                    <span className="mt-0.5 block truncate text-[11px] opacity-70" title={agent.error??activity}>{activity}</span>
                </span>
            </button>
            {!branch?<button type="button" aria-label={"为"+meta.title+"开启 Side Talk"} title="开启 Side Talk" className="px-2 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50" disabled={pending} onClick={()=>void spawnProfessionalAgent(agent.projectId,agent.role,agent.threadId).catch(()=>{})}><Plus className="size-4"/></button>:null}
        </div>
        {branches.map(b=><AgentNPC key={b.threadId} agent={b} all={all}/>)}
    </div>;
}
export function ProfessionalAgentLayer({projectId}:{projectId:string}){
    const {agents,error,available}=useProfessionalAgentStore();
    useEffect(()=>{
        resetProfessionalAgents(projectId);
        let active=true,busy=false;
        const poll=async()=>{
            if(!active||busy)return;busy=true;
            try{await refreshProfessionalAgents(projectId);}catch{if(active)useProfessionalAgentStore.setState(s=>s.projectId===projectId?{available:false,error:s.available?"Agent 状态暂不可用":s.error}:{});}
            finally{busy=false;}
        };
        void poll();const timer=setInterval(()=>void poll(),1500);
        return ()=>{active=false;clearInterval(timer);if(useProfessionalAgentStore.getState().projectId===projectId)resetProfessionalAgents("");};
    },[projectId]);
    if(!agents.some(a=>!a.archived)&&!error)return null;
    return <div className="absolute right-4 top-16 z-40 max-h-[65%] w-60 overflow-y-auto thin-scrollbar" data-canvas-no-zoom data-canvas-shortcuts-ignore aria-label="Agent 活动层">
        {agents.filter(a=>!a.parentThreadId&&!a.archived).map(a=><AgentNPC key={a.threadId} agent={a} all={agents}/>)}
        {error?<div role="status" className="rounded-md border bg-background p-2 text-xs">{error}</div>:null}
        {!available&&agents.length>0?<p className="bg-background px-2 text-xs">状态暂不可用 · 保留上次记录</p>:null}
    </div>;
}
