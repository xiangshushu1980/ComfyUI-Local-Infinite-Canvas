import {publicKnowledgeRef,internalKnowledgeRef,nodeTalkIdentity,professionalCanvasNodeRef} from "@infinite-canvas/shared/professional-ref";
// Canvas activity view of the native managed conversation host. No duplicate chat persistence.
import { create } from "zustand";
import { useAgentStore } from "./use-agent-store";
import { useAgentChatStore, refreshManagedChat, type AgentChatItem } from "./use-agent-chat-store";
import {changeChatReferences} from "./use-chat-reference-store";
import type {ChatReference} from "@workbench/lib/agent/chat-references";
import { useCanvasStore } from "./canvas/use-canvas-store";
export type ProfessionalRole="script"|"entity"|"director";
export type ProfessionalModelChoice={groupId:string;model:string};
export type ProfessionalModelCandidate=ProfessionalModelChoice&{label:string;providerId:"chatgpt-siwc"|"strata";profileId:string;health:string;admitted:boolean;isDefault:boolean};
export const professionalAgentRoles={
    script:{title:"剧本 Agent",color:"#38a169"},
    entity:{title:"实体 Agent",color:"#3182ce"},
    director:{title:"导演 Agent",color:"#9f7aea"},
} as const;
export type ProfessionalAgent={
    projectId:string;threadId:string;runId:string;role:ProfessionalRole;parentThreadId?:string;inheritanceStatus?:"same"|"advanced"|"edited"|"unknown";nodeTalk?:{identity:string;initialRef:string;prefixItems:number};
    title?:string;archived?:boolean;model:string;groupId:string;modelBinding?:{providerId:string;profileId:string;executionIdentity:string};status:"idle"|"running"|"completed"|"failed"|"interrupted";
    knowledgeVersion?:string;canStop?:boolean;responsibilities?:{ref:string;label:string;target:string}[];operationStatus?:"working";operationTargets?:string[];focusTarget?:string;activity?:string;error?:string;liveItems?:AgentChatItem[];failureItems?:AgentChatItem[];startedAt:number;finishedAt?:number;
};
type State={projectId:string;available:boolean;agents:ProfessionalAgent[];pending:string[];error:string;};
export const useProfessionalAgentStore=create<State>(()=>({projectId:"",available:false,agents:[],pending:[],error:""}));
const store=useProfessionalAgentStore;
const base="/api/models/director-agents";
const errors:Record<string,string>={
    MAIN_THREAD_REQUIRED:"请从当前主对话开启 Side Talk。",
    ARCHIVED_THREAD:"这段历史对话已归档。",
    DELIVERY_PENDING:"专业任务成果尚未确认保存，请稍后再管理对话。",
    REFERENCE_UNAVAILABLE:"引用对象或版本不存在，请重新选择。",
    RUN_NOT_STOPPABLE:"当前执行已结束或不可停止。",
    THREAD_BUSY:"该 Agent 正在工作，请等待或开启 Side Talk。",
    TEXT_SLOTS_BUSY:"当前执行槽已满，可稍后发送。",
    ROLE_SKILL_UNAVAILABLE:"该角色尚未配置 Skill。",
    CHANNEL_UNSUPPORTED:"所选专业模型或渠道不可用，请核对模型配置。",
    MODEL_CONFIG_CHANGED:"此会话的模型执行配置已经变化，请显式新建主对话。",
    STALE_OR_INCOMPATIBLE_THREAD:"会话配置或状态已经改变，请核对 Agent 记录。",
    FORK_CONFIG_MISMATCH:"当前会话与角色配置不匹配。",
    EDIT_BOUNDARY_UNAVAILABLE:"这条历史消息没有可靠的完整模型上下文边界，不能编辑。",
    CHAT_CHANGED:"对话已变化，请刷新后重试。",
    BRANCH_NOT_FOUND:"该分支已变化或不可用。",
    PROJECT_NOT_FOUND:"当前画布不存在或尚未保存。",
};
async function request<T>(url:string,body?:object):Promise<T>{
    const response=await fetch(url,{...(body?{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{}),cache:"no-store",signal:AbortSignal.timeout(15000)});
    if(!response.ok){
        const data=await response.json().catch(()=>null);
        throw Error(errors[data?.error]??("操作未确认："+(data?.error??response.status)));
    }
    return response.json();
}
export function fetchProfessionalModelCandidates(role:ProfessionalRole){
    return request<ProfessionalModelCandidate[]>("/api/models/professional-models/"+role+"?purpose=interactive");
}
export function resetProfessionalAgents(projectId:string){
    store.setState({projectId,available:false,agents:[],pending:[],error:""});
}
export async function refreshProfessionalAgents(projectId:string){
    const agents=await request<ProfessionalAgent[]>(base+"/"+encodeURIComponent(projectId));
    const current=store.getState();
    if(current.projectId!==projectId)return;
    // Read the native archive after a new run finishes, even if its chat panel is closed.
    const changed=agents.filter(a=>{
        const previous=current.agents.find(p=>p.threadId===a.threadId);
        return a.status!=="running"&&(!previous||previous.runId!==a.runId||previous.status!==a.status);
    });
    store.setState({available:true,agents,error:""});
    const removed=current.agents.filter(a=>!agents.some(b=>b.threadId===a.threadId));
    await Promise.all([...changed,...removed].map(a=>refreshManagedChat(projectId,a.threadId).catch(()=>{})));
}
export async function openProfessionalAgent(agent:ProfessionalAgent){
    await refreshManagedChat(agent.projectId,agent.threadId);
    if(store.getState().projectId!==agent.projectId)return;
    useAgentChatStore.getState().selectThread(agent.projectId,agent.threadId);
    const ui=useAgentStore.getState();
    ui.setAgentState({activeTab:"chat"});ui.openPanel();
    window.dispatchEvent(new CustomEvent("canvas-lab:professional-active",{detail:{projectId:agent.projectId,threadId:agent.threadId}}));
}
export async function spawnProfessionalAgent(projectId:string,role:ProfessionalRole,parentThreadId?:string,options?:{nodeRef?:string;open?:boolean;selection?:ProfessionalModelChoice}){
    const current=store.getState();if(current.projectId!==projectId)return;
    const pending=options?.nodeRef?"node:"+nodeTalkIdentity(options.nodeRef):parentThreadId??role;
    if(current.pending.includes(pending))return;
    store.setState({pending:[...current.pending,pending],error:""});
    try{
        await useCanvasStore.getState().flush(projectId);
        const choice=options?.selection;
        if(choice&&(parentThreadId||options?.nodeRef))throw Error("Side Talk 和 Node Talk 继承主会话模型");
        const agent=await request<ProfessionalAgent>(base+"/spawn",{projectId,role,parentThreadId,...(options?.nodeRef?{nodeRef:options.nodeRef}:{}),...choice});
        await refreshProfessionalAgents(projectId);
        if(options?.open!==false)await openProfessionalAgent(agent);
        return agent;
    }catch(error){if(store.getState().projectId===projectId)store.setState({error:error instanceof Error?error.message:"创建 Agent 未确认"});throw error;}
    finally{if(store.getState().projectId===projectId)store.setState(s=>({pending:s.pending.filter(x=>x!==pending)}));}
}
export async function sendProfessionalMessage(projectId:string,threadId:string,prompt:string,allowCanvas:boolean,edit?:{itemId:string;updatedAt:string;expectedRunId:string}){
    const current=store.getState();
    if(current.projectId!==projectId||current.pending.includes(threadId)||current.agents.some(a=>a.threadId===threadId&&(a.status==="running"||a.operationStatus==="working")))throw Error("会话正在工作或结算");
    store.setState({pending:[...current.pending,threadId],error:""});
    try{
        await useCanvasStore.getState().flush(projectId);
        const agent=await request<ProfessionalAgent>(base+"/chat",{projectId,threadId,prompt,allowCanvas,...(edit?{expectedRunId:edit.expectedRunId,edit:{itemId:edit.itemId,updatedAt:edit.updatedAt}}:{})});
        if(edit)await refreshManagedChat(projectId,threadId);
        if(store.getState().projectId===projectId)store.setState(s=>({agents:s.agents.map(a=>a.threadId===threadId?{...agent,liveItems:[{id:agent.runId,role:"user",text:prompt}]}:a)}));
        // A submitted run belongs to the native server and is not cancelled by changing panels.
        void refreshProfessionalAgents(projectId).catch(()=>{});
    }finally{if(store.getState().projectId===projectId)store.setState(s=>({pending:s.pending.filter(x=>x!==threadId)}));}
}

export async function switchProfessionalBranch(agent:ProfessionalAgent,updatedAt:string,branchId:string){
    const current=store.getState();
    if(current.projectId!==agent.projectId||current.pending.includes(agent.threadId)||agent.status==="running"||agent.operationStatus==="working")throw Error("会话正在工作或结算");
    store.setState({pending:[...current.pending,agent.threadId],error:""});
    try{
        const result=await request<ProfessionalAgent>(base+"/branch",{projectId:agent.projectId,threadId:agent.threadId,expectedRunId:agent.runId,updatedAt,branchId});
        await refreshManagedChat(agent.projectId,agent.threadId);
        if(store.getState().projectId===agent.projectId)store.setState(s=>({agents:s.agents.map(a=>a.threadId===agent.threadId?result:a)}));
        await refreshProfessionalAgents(agent.projectId);
    }finally{if(store.getState().projectId===agent.projectId)store.setState(s=>({pending:s.pending.filter(x=>x!==agent.threadId)}));}
}

export async function manageProfessionalConversation(agent:ProfessionalAgent,action:"replace"|"delete",options?:{open?:boolean;selection?:ProfessionalModelChoice}){
    const current=store.getState();if(current.projectId!==agent.projectId||current.pending.includes(agent.threadId))return;
    store.setState({pending:[...current.pending,agent.threadId],error:""});
    try{
        await useCanvasStore.getState().flush(agent.projectId);
        const result=await request<ProfessionalAgent|null>(base+"/manage",{projectId:agent.projectId,threadId:agent.threadId,expectedRunId:agent.runId,action,...(options?.selection?{selection:options.selection}:{})});
        await refreshProfessionalAgents(agent.projectId);
        await refreshManagedChat(agent.projectId,agent.threadId);
        if(result&&options?.open!==false)await openProfessionalAgent(result);
        else if(!result&&options?.open!==false&&store.getState().projectId===agent.projectId)useAgentStore.getState().setAgentState({activeTab:"history"});
        return result;
    }catch(error){if(store.getState().projectId===agent.projectId)store.setState({error:error instanceof Error?error.message:"会话管理未确认"});throw error;}
    finally{if(store.getState().projectId===agent.projectId)store.setState(s=>({pending:s.pending.filter(x=>x!==agent.threadId)}));}
}

export async function stopProfessionalAgent(agent:ProfessionalAgent){
    if(store.getState().projectId!==agent.projectId||!agent.canStop)return;
    try{await request(base+"/stop",{projectId:agent.projectId,threadId:agent.threadId,expectedRunId:agent.runId});await refreshProfessionalAgents(agent.projectId);}
    catch(error){if(store.getState().projectId===agent.projectId)store.setState({error:error instanceof Error?error.message:"停止未确认"});}
}

// Draft only: no automatic model invocation when a node is selected.
export const professionalNodeRef=professionalCanvasNodeRef;
const draftKey=(projectId:string,threadId:string)=>"professional-draft:"+projectId+":"+threadId;
export function readProfessionalDraft(projectId:string,threadId:string){return localStorage.getItem(draftKey(projectId,threadId))??"";}
export function writeProfessionalDraft(projectId:string,threadId:string,text:string){
 if(text)localStorage.setItem(draftKey(projectId,threadId),text);else localStorage.removeItem(draftKey(projectId,threadId));
}
export async function openNodeQuestion(projectId:string,refs:string[],intent?:"adopt"){
 if(store.getState().projectId!==projectId||!refs.length)return;
 let main=store.getState().agents.find(a=>a.role==="script"&&!a.parentThreadId&&!a.nodeTalk&&!a.archived);
 if(!main)main=await spawnProfessionalAgent(projectId,"script");
 if(!main)throw Error("主会话未确认");
 const existing=readProfessionalDraft(projectId,main.threadId);
 const additions=[...new Set(refs)].map(r=>"@"+publicKnowledgeRef(r)).filter(r=>!existing.split(/\s+/).includes(r));
 if(intent==="adopt"&&(refs.length!==1||!/^CP-[1-9][0-9]*@[1-9][0-9]*$/.test(internalKnowledgeRef(refs[0]))))throw Error("需要精确候选版本");
 const draft=intent==="adopt"?"采用 @"+publicKnowledgeRef(refs[0])+(existing.trim()?"\n"+existing:""):existing+(existing&&!/\s$/.test(existing)?" ":"")+additions.join(" ")+(additions.length?" ":"");
 writeProfessionalDraft(projectId,main.threadId,draft);
 await openProfessionalAgent(main);
 window.dispatchEvent(new CustomEvent("canvas-lab:professional-draft",{detail:{projectId,threadId:main.threadId,text:draft}}));
}

export async function ensureNodeTalk(projectId:string,ref:string){
    const identity=nodeTalkIdentity(ref);
    if(!identity)throw Error("节点尚无独立业务版本，请先生成新的剧本分析");
    const existing=store.getState().agents.find(a=>a.role==="script"&&!a.archived&&a.nodeTalk?.identity===identity);
    if(existing)return existing;
    // The server resolves the active main if one exists. Node Talk does not
    // create a hidden main conversation as a prerequisite.
    return spawnProfessionalAgent(projectId,"script",undefined,{nodeRef:ref,open:false});
}
/** Toggle a direct canvas attachment or add a selected batch to the active draft. */
export function attachActiveCanvasReferences(projectId:string,refs:readonly ChatReference[],mode:"toggle"|"add",overrideThreadId?:string){
    if(store.getState().projectId!==projectId||!refs.length)return;
    const threadId=overrideThreadId??useAgentChatStore.getState().activeThreadIds[projectId];
    const active=store.getState().agents.find(a=>a.threadId===threadId);
    if(active?.archived)throw Error("当前历史会话只读，请切换对话");
    changeChatReferences(projectId,threadId,refs,mode);
    if(!active?.nodeTalk){
        const ui=useAgentStore.getState();
        if(ui.activeTab!=="chat")ui.setAgentState({activeTab:"chat"});
        if(!ui.panelOpen||ui.panelClosing)ui.openPanel();
    }
}
