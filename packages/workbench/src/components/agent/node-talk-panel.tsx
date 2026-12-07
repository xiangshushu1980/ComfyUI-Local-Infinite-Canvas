import {canvasChatReference,composeChatReferencePrompt} from "@workbench/lib/agent/chat-references";
import {useChatReferences,readChatReferences,clearSubmittedChatReferences,clearChatReferences} from "@workbench/stores/use-chat-reference-store";
import {ChatReferenceChips} from "./chat-reference-chips";
import {CanvasResourceMentionTextarea} from "../canvas/canvas-resource-mention-textarea";
import {useAgentStore} from "@workbench/stores/use-agent-store";
import {professionalNodeRef} from "@workbench/stores/use-professional-agent-store";
import {useEffect,useRef,useState} from "react";
import {ArrowUp,Square,Trash2,X,Bot,LoaderCircle,Plus} from "lucide-react";
import {MessageResponse} from "@workbench/components/ai-elements/message";
import {useAgentChatStore,refreshManagedChat} from "@workbench/stores/use-agent-chat-store";
import {manageProfessionalConversation,sendProfessionalMessage,stopProfessionalAgent,readProfessionalDraft,writeProfessionalDraft,useProfessionalAgentStore,type ProfessionalAgent} from "@workbench/stores/use-professional-agent-store";
import {InheritanceIcon} from "./inheritance-icon";

export function NodeTalkPanel({projectId,agent,title,currentRef,missing,error,onClose,onCreate}:{projectId:string;agent?:ProfessionalAgent;title:string;currentRef:string;missing:boolean;error:string;onClose:()=>void;onCreate:()=>void}){
    const threadId=agent?.threadId;
    const shortcutRefs=useChatReferences(projectId,threadId);
    const context=useAgentStore(s=>s.canvasContext);
    const references=context?.snapshot.projectId===projectId?context.snapshot.nodes.map(n=>{
        const r=canvasChatReference(n,professionalNodeRef(n));
        return {id:r.ref,nodeId:n.id,kind:"text" as const,label:"@"+r.ref,title:r.title,signal:context.signal,active:true};
    }):[];
    const thread=useAgentChatStore(s=>s.threads.find(t=>t.id===threadId));
    const pending=useProfessionalAgentStore(s=>!!threadId&&s.pending.includes(threadId));
    const busy=pending||agent?.status==="running";
    const [draft,setDraft]=useState(()=>threadId?readProfessionalDraft(projectId,threadId):"");
    const [notice,setNotice]=useState("");
    const [resetting,setResetting]=useState(false);
    const list=useRef<HTMLDivElement>(null);
    const items=[...(thread?.items.slice(agent?.nodeTalk?.prefixItems??0)??[]),...(agent?.status==="running"?agent.liveItems??[]:[])];
    const lastRef=items.filter(i=>i.role==="user").at(-1)?.text.match(/^@(\S+)/)?.[1]??agent?.nodeTalk?.initialRef;
    useEffect(()=>{
        if(!threadId)return;
        void refreshManagedChat(projectId,threadId).catch(e=>setNotice(String(e.message??e)));
        const receive=(e:Event)=>{const d=(e as CustomEvent).detail;if(d?.projectId===projectId&&d.threadId===threadId)setDraft(d.text);};
        window.addEventListener("canvas-lab:professional-draft",receive);
        return()=>window.removeEventListener("canvas-lab:professional-draft",receive);
    },[projectId,threadId]);
    useEffect(()=>{if(list.current)list.current.scrollTop=list.current.scrollHeight;},[items.length,agent?.activity]);
    const update=(value:string)=>{setDraft(value);if(threadId)writeProfessionalDraft(projectId,threadId,value);};
    const send=async()=>{
        if(!threadId||busy||resetting||(!draft.trim()&&!shortcutRefs.length))return;
        setNotice("");
        const text=draft,attached=readChatReferences(projectId,threadId);
        try{
            await sendProfessionalMessage(projectId,threadId,composeChatReferencePrompt(text,attached,currentRef),true);
            clearSubmittedChatReferences(projectId,threadId,attached);
            if(readProfessionalDraft(projectId,threadId)===text)update("");
        }catch(e){setNotice(String((e as Error).message??e));}
    };
    const reset=async()=>{
        if(!agent||busy||resetting||!window.confirm("新建节点对话？旧对话将归档保留，新对话使用当前作品知识。"))return;
        setResetting(true);setNotice("");
        try{
            const fresh=await manageProfessionalConversation(agent,"replace",{open:false});
            if(fresh){update("");clearChatReferences(projectId,agent.threadId);}
        }catch(e){setNotice(String((e as Error).message??e));}
        finally{setResetting(false);}
    };
    const clear=async()=>{
        if(!agent||busy||resetting||!window.confirm("清理当前节点对话？已保存的专业成果不会删除。"))return;
        try{await manageProfessionalConversation(agent,"delete",{open:false});writeProfessionalDraft(projectId,agent.threadId,"");clearChatReferences(projectId,agent.threadId);onClose();}
        catch(e){setNotice(String((e as Error).message??e));}
    };
    return <section aria-label="Node Talk" className="flex flex-col overflow-hidden rounded-xl border border-emerald-700/50 bg-background text-foreground shadow-xl" style={{height:420,maxHeight:"80vh"}} onPointerDown={e=>e.stopPropagation()}>
        <header className="flex items-center gap-2 border-b px-3 py-2">
            <Bot className="size-4 text-emerald-600"/><strong className="min-w-0 flex-1 truncate text-xs" title={title}>{title} · Node Talk</strong>
            {agent?.parentThreadId?<InheritanceIcon status={agent.inheritanceStatus}/>:agent?<span title="无主会话，独立从作品知识初始化" className="text-[10px] opacity-70">独立</span>:null}
            {busy?<LoaderCircle className="size-4 animate-spin"/>:null}
            <button type="button" title="新建节点对话（归档旧对话）" aria-label="新建节点对话" disabled={!!busy||resetting||!agent} onClick={()=>void reset()} className="rounded p-1 hover:bg-accent disabled:opacity-40"><Plus className="size-4"/></button>
            <button type="button" title="清理节点对话" aria-label="清理节点对话" disabled={!!busy||resetting||!agent} onClick={()=>void clear()} className="rounded p-1 hover:bg-accent disabled:opacity-40"><Trash2 className="size-4"/></button>
            <button type="button" title="关闭（保留对话）" aria-label="关闭节点对话" onClick={onClose} className="rounded p-1 hover:bg-accent"><X className="size-4"/></button>
        </header>
        <div className="px-3 py-1 text-[11px] opacity-75">{currentRef}{agent?.knowledgeVersion?" · "+agent.knowledgeVersion:""}{missing?" · 当前画布未呈现此节点":""}{lastRef&&lastRef!==currentRef?" · 上次讨论 "+lastRef+"，本轮引用新版本":""}</div>
        <div ref={list} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-2 text-sm">
            {!agent?<div className="text-xs opacity-75">{error||"正在创建独立对话…"}{error?<button className="ml-2 underline" onClick={onCreate}>重试</button>:null}</div>:null}
            {items.map(item=>item.role==="assistant"?<div key={item.id}><MessageResponse className="agent-streamdown" isAnimating={item.status==="running"}>{item.text}</MessageResponse></div>:item.role==="user"?<div key={item.id} className="ml-6 whitespace-pre-wrap break-words rounded-md bg-secondary p-2">{item.text.replace(/^@\S+(?: +|\n)/,"")}</div>:item.role==="tool"?<details key={item.id} className="rounded border p-1.5 text-xs"><summary>{item.text} · {item.status==="failed"?"失败":item.status==="running"?"执行中":"完成"}</summary><pre className="max-h-36 overflow-auto whitespace-pre-wrap break-all">{JSON.stringify(item.toolOutput??item.toolInput??{},null,2)}</pre></details>:<p key={item.id} className="text-xs opacity-70">{item.text}</p>)}
            {busy?<p className="text-xs opacity-75" role="status">{agent?.activity??"正在提交…"}</p>:null}
        </div>
        {notice||agent?.error?<p className="px-3 py-1 text-xs text-red-600" role="status">{notice||agent?.error}</p>:null}
        <div className="border-t p-2">
            {agent?<ChatReferenceChips projectId={projectId} threadId={threadId} refs={shortcutRefs}/>:null}
            <div className="flex items-end gap-2">
            <CanvasResourceMentionTextarea aria-label="节点讨论内容" value={draft} onChange={update} onSubmit={()=>void send()} references={references} rows={3} placeholder="围绕此节点继续讨论…" disabled={!agent} className="min-w-0 flex-1 resize-none rounded-md border bg-transparent p-2 text-sm" containerClassName="min-w-0 flex-1"/>
            {agent?.canStop?<button type="button" title="停止本轮" onClick={()=>void stopProfessionalAgent(agent)} className="rounded p-2 hover:bg-accent"><Square className="size-4"/></button>:null}
            <button type="button" aria-label="发送节点问题" disabled={!agent||!!busy||resetting||(!draft.trim()&&!shortcutRefs.length)} onClick={()=>void send()} className="rounded-md bg-primary p-2 text-primary-foreground disabled:opacity-40"><ArrowUp className="size-4"/></button>
            </div>
        </div>
    </section>;
}
