import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useMatch } from "react-router-dom";
import { Button } from "@infinite-canvas/plugin-sdk/ui/button";
import { IconAction } from "@infinite-canvas/plugin-sdk/ui/icon-action";
import { PluginError } from "@infinite-canvas/shared/plugins";
import {subscriptionLoginRequired,subscriptionRecoveryPrefix,type SubscriptionRecoveryStatus} from "@infinite-canvas/shared/subscription-status";
import { nanoid } from "nanoid";
import { Textarea } from "@infinite-canvas/plugin-sdk/ui/textarea";
import { ArrowDownLeft, ArrowUp, ArrowUpRight, ChartPie, Gauge, ImagePlus, Square, AtSign, Send, GitMerge, Database, Pencil } from "lucide-react";
import { Conversation, ConversationContent, ConversationScrollButton } from "@workbench/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@workbench/components/ai-elements/message";
import { Shimmer } from "@workbench/components/ai-elements/shimmer";
import { Tool, ToolHeader, ToolContent, ToolInput, ToolOutput } from "@workbench/components/ai-elements/tool";

import { ModelPicker } from "@workbench/components/model-picker";
import { canvasThemes } from "@workbench/lib/canvas-theme";
import { getAgentUsage } from "@workbench/lib/agent/agent-chat-usage";
import { useThemeStore } from "@workbench/stores/use-theme-store";
import { encodeGroupModel, findGroupModel, useConfigStore } from "@workbench/stores/use-config-store";
import { useAgentStore } from "@workbench/stores/use-agent-store";
import { holdChatDraft, useAgentChatStore, refreshManagedChat, type ChatSubmission } from "@workbench/stores/use-agent-chat-store";
import { createChatSubmission, sendAgentMessage } from "@workbench/services/api/agent-chat";
import { switchProfessionalBranch, sendProfessionalMessage, useProfessionalAgentStore, professionalAgentRoles, spawnProfessionalAgent, stopProfessionalAgent, professionalNodeRef, readProfessionalDraft, writeProfessionalDraft, openProfessionalAgent } from "@workbench/stores/use-professional-agent-store";
import { CanvasResourceMentionTextarea } from "../canvas/canvas-resource-mention-textarea";
import { AgentChatSettings } from "./agent-chat-settings";
import { AgentChatImages } from "./agent-chat-images";
import { useAgentImages } from "./use-agent-images";
import "./agent-chat.css";

function SubscriptionError({value}:{value?:string}){
    return subscriptionLoginRequired(value)?<span>ChatGPT 订阅需要重新登录。 <a className="underline underline-offset-2" href="http://127.0.0.1:17392/" target="_blank" rel="noopener noreferrer">重新登录 ChatGPT</a>，完成后重试当前对话。</span>:<>{value}</>;
}

const tokenCountFormat = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

const starterPrompts = ["帮我整理当前画布上的节点", "根据画布内容写一段分镜文案", "用现有图片生成一组风格统一的新图"];

const toolLabels: Record<string, string> = {
    canvas_get_state: "读取画布", canvas_get_nodes: "读取节点详情", canvas_list_models: "查看模型", canvas_apply_ops: "编排画布",
    canvas_create_text_nodes: "创建文本", canvas_create_generation_flow: "创建生成流程",
    generation_get_status: "查看生成进度", prompts_search: "搜索提示词", assets_list: "查看资产", assets_add: "添加资产",
    canvas_list_references: "查看参考图", canvas_insert_media: "插入素材", canvas_view_image: "查看图片",
};

export function AgentChat() {
    const projectId = useMatch("/canvas/:id")!.params.id!;
    const theme = canvasThemes[useThemeStore((state) => state.theme)];
    const config = useConfigStore((state) => state.config);
    const updateConfig = useConfigStore((state) => state.updateConfig);
    const threadId = useAgentChatStore((state) => state.activeThreadIds[projectId]);
    const thread = useAgentChatStore((state) => state.threads.find((item) => item.id === threadId));
    const professional=useProfessionalAgentStore(s=>s.projectId===projectId?s.agents.find(a=>a.threadId===threadId):undefined);
    const submittingProfessional=useProfessionalAgentStore(s=>!!threadId&&s.pending.includes(threadId));
    const managed = Boolean(thread?.managedRole||professional);
    const managedBusy=professional?.status==="running"||professional?.operationStatus==="working"||submittingProfessional;
    const canvasContext=useAgentStore(s=>s.canvasContext);
    const main=useProfessionalAgentStore(s=>s.agents.find(a=>a.role==="script"&&!a.parentThreadId&&!a.archived));
    const storageError = useAgentChatStore((state) => state.storageError);
    const threadLocked = useAgentChatStore((state) => state.receiving.has(threadId) || state.deletions.has(threadId));
    const run = useAgentChatStore((state) => state.run);
    const runningThreadId = useAgentStore((state) => state.runningThreadId);
    const liveItems = useAgentStore((state) => state.liveItems);
    const compacting = useAgentStore((state) => state.compacting);
    const draftThread = useMemo(() => threadId ?? nanoid(), [projectId, threadId]);
    const { images, adding, error: imageError, addImages, removeImage, capture } = useAgentImages(projectId, threadId, draftThread);
    const fileRef = useRef<HTMLInputElement>(null);
    const activeImagePreview = useRef<(() => void) | null>(null);
    const [prompt, setPrompt] = useState("");
    const [editing,setEditing]=useState<{itemId:string;text:string;updatedAt:string;expectedRunId:string}>();
    const [branchError,setBranchError]=useState("");
    useEffect(()=>{setEditing(undefined);setBranchError("");},[threadId]);
    const submitEdit=async()=>{
        if(!editing||!professional||!threadId||!editing.text.trim()||managedBusy)return;
        setBranchError("");
        try{await sendProfessionalMessage(projectId,threadId,editing.text,true,editing);setEditing(undefined);}
        catch(e){setBranchError(e instanceof Error?e.message:String(e));}
    };
    const changeBranch=async(branchId:string)=>{
        if(!professional||!thread||managedBusy)return;
        setBranchError("");
        try{await switchProfessionalBranch(professional,thread.updatedAt,branchId);setEditing(undefined);}
        catch(e){setBranchError(e instanceof Error?e.message:String(e));}
    };
    const [handoff,setHandoff]=useState("");
    const [handoffStatus,setHandoffStatus]=useState("");
    const [handoffBusy,setHandoffBusy]=useState(false);
    const snapshot=canvasContext?.snapshot.projectId===projectId?canvasContext.snapshot:undefined;
    const selectedRefs=(snapshot?.nodes??[]).filter(n=>snapshot?.selectedNodeIds.includes(n.id)).map(professionalNodeRef).filter((r):r is string=>!!r);
    const references=useMemo(()=>{
        if(!canvasContext||canvasContext.snapshot.projectId!==projectId)return [];
        const entries=new Map<string,{ref:string;title:string}>();
        for(const n of canvasContext.snapshot.nodes){const ref=professionalNodeRef(n);if(ref)entries.set(ref,{ref,title:n.title});}
        for(const o of main?.responsibilities??[]){
            const ref=o.target.startsWith("script:")&&main?.knowledgeVersion?main.knowledgeVersion+":"+o.target.slice(7):o.target.startsWith("document:")?o.ref:undefined;
            if(ref&&!entries.has(ref))entries.set(ref,{ref,title:o.label});
        }
        return [...entries.values()].map(x=>({id:x.ref,nodeId:x.ref,kind:"text" as const,label:"@"+x.ref,title:x.title,signal:canvasContext.signal,active:true}));
    },[canvasContext,projectId,main?.responsibilities,main?.knowledgeVersion]);
    const handoffKey="professional-handoff:"+projectId+":"+threadId;
    useEffect(()=>{setHandoff(localStorage.getItem(handoffKey)??"");setHandoffStatus("");},[handoffKey]);
    useEffect(()=>{
        const receive=(e:Event)=>{const d=(e as CustomEvent).detail;if(d?.projectId===projectId&&d.threadId===threadId)setPrompt(d.text);};
        window.addEventListener("canvas-lab:professional-draft",receive);
        return()=>window.removeEventListener("canvas-lab:professional-draft",receive);
    },[projectId,threadId]);
    const updateManagedPrompt=(text:string)=>{setPrompt(text);if(threadId)writeProfessionalDraft(projectId,threadId,text);};
    const transfer=async()=>{
        if(!professional?.parentThreadId||!main||!handoff.trim()||handoffBusy)return;
        const current=handoff.trim();
        if(main.status==="running"||main.operationStatus==="working"){setHandoffStatus("主会话忙，内容已保留，空闲后可发送");return;}
        setHandoffBusy(true);
        try{await sendProfessionalMessage(projectId,main.threadId,current,true);localStorage.removeItem(handoffKey);setHandoff("");setHandoffStatus("已由主会话接收（不代表已保存成果）");}
        catch(e){setHandoffStatus("未确认："+(e instanceof Error?e.message:String(e)));}
        finally{setHandoffBusy(false);}
    };

    const pending = useRef<ChatSubmission | undefined>(undefined);
    const [notice, setNotice] = useState<{ threadId?: string; text: string }>();
    const saveError = notice?.threadId === draftThread ? notice?.text : undefined;
    const hasDraft = Boolean(prompt || images.length || adding);
    useLayoutEffect(() => { if (threadId && hasDraft) return holdChatDraft(threadId); }, [threadId, hasDraft]);
    const ready = useAgentChatStore((state) => state.ready);
    const items = managed ? [...(thread?.items??[]),...(professional?.status==="running"?(professional.liveItems??[]):[])] : runningThreadId === threadId ? liveItems : thread?.items;
    const recoveryRunId=professional?.status==="failed"&&!professional.archived&&subscriptionLoginRequired(professional.error)?professional.runId:undefined;
    const [recovery,setRecovery]=useState<{runId:string;ready:boolean}>();
    const subscriptionReady=!!recoveryRunId&&recovery?.runId===recoveryRunId&&recovery.ready;
    useEffect(()=>{
        if(!threadId||!recoveryRunId)return;
        let active=true,checking=false,seenNotice:string|undefined;
        const check=async()=>{
            if(checking||!active)return;
            checking=true;
            try{
                const res=await fetch("/api/models/director-agents/subscription-recovery",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({projectId,threadId,expectedRunId:recoveryRunId}),cache:"no-store",signal:AbortSignal.timeout(5000)});
                if(!res.ok)throw Error("status unavailable");
                const status:SubscriptionRecoveryStatus=await res.json();
                if(!active)return;
                setRecovery({runId:recoveryRunId,ready:status.ready===true});
                if(status.noticeId&&seenNotice!==status.noticeId){
                    await refreshManagedChat(projectId,threadId);
                    seenNotice=status.noticeId;
                }
            }catch{if(active)setRecovery({runId:recoveryRunId,ready:false});}
            finally{checking=false;}
        };
        void check();
        const interval=setInterval(()=>void check(),5000);
        window.addEventListener("focus",check);
        return()=>{active=false;clearInterval(interval);window.removeEventListener("focus",check);};
    },[projectId,threadId,recoveryRunId]);
    const busy = Boolean(run || runningThreadId);
    const localRun = run && run.projectId === projectId && (run.threadId === threadId || pending.current?.threadId === run.threadId) ? run : null;
    const saving = Boolean(localRun && !runningThreadId);
    // 替换停止按钮，避免按下时的回复结束后，松开鼠标或空格却激活下一轮。
    const actionKey = useMemo(() => localRun ? crypto.randomUUID() : "send", [localRun]);
    const thinking = busy && runningThreadId === threadId && !items?.some((item) => item.status === "running" && (item.role === "tool" || item.text));
    const lastUsage = items?.findLast(item => item.usage)?.usage;
    const usage = useMemo(() => getAgentUsage(managed ? (lastUsage ? [lastUsage] : []) : (items?.flatMap(item => item.usage ? [item.usage] : []) ?? [])), [items, managed, lastUsage]);
    // Old managed archives stored an accumulated context number: do not mislabel it.
    const contextTokens = managed ? lastUsage?.contextTokens : thread?.contextTokens;
    const outputTokensPerSecond = items?.findLast((item) => item.usage)?.outputTokensPerSecond;
    const contextWindow = findGroupModel(config, professional ? encodeGroupModel(professional.groupId,professional.model) : config.textModel)?.model?.agentSettings?.contextWindow;
    const usageFields = [
        { label: "输入", value: usage.inputTokens, icon: ArrowDownLeft, detail: [managed ? "最近完成轮累计输入（包含缓存命中）" : "输入总量（包含缓存命中）", managed && lastUsage?.stepCount !== undefined ? "模型调用："+lastUsage.stepCount+" 次" : null, usage.cacheReadTokens !== undefined ? `缓存命中：${usage.cacheReadTokens.toLocaleString("zh-CN")} Token` : null, usage.cacheHitRate !== undefined ? `缓存率：${usage.cacheHitRate.toFixed(1)}%` : null].filter(Boolean).join("\n") },
        { label: "输出", value: usage.outputTokens, icon: ArrowUpRight, detail: [managed ? "最近完成轮累计输出（包含思考）" : "输出总量（包含思考）", usage.reasoningTokens !== undefined ? `思考：${usage.reasoningTokens.toLocaleString("zh-CN")} Token` : null].filter(Boolean).join("\n") },
    ];

    useLayoutEffect(() => {
        pending.current = undefined;
        setNotice((current) => current?.threadId === draftThread ? current : undefined);
        setPrompt(threadId?readProfessionalDraft(projectId,threadId):"");
    }, [projectId, draftThread]);

    const send = () => {
        const history = useAgentChatStore.getState();
        if(managed){
            if(!threadId||!professional||professional.archived||!prompt.trim()||managedBusy)return;
            const text=prompt;
            setNotice(undefined);
            void sendProfessionalMessage(projectId,threadId,text,true).then(()=>{if(readProfessionalDraft(projectId,threadId)===text)writeProfessionalDraft(projectId,threadId,"");setPrompt(p=>p===text?"":p);}).catch(e=>setNotice({threadId:draftThread,text:e instanceof Error?e.message:"发送未确认"}));
            return;
        }
        if ((!prompt && !images.length) || busy || adding || !ready || history.run || history.receiving.has(threadId) || history.deletions.has(threadId) || history.activeThreadIds[projectId] !== threadId) return;
        const batch = capture();
        if (!batch) return;
        const previous = pending.current;
        const unchanged = previous?.item.text === prompt && previous.item.images?.length === images.length && images.every((image, index) => image.storageKey === previous.item.images![index].storageKey);
        const submission = unchanged ? previous : createChatSubmission(projectId, prompt, images, draftThread, previous);
        pending.current = submission;
        setNotice(undefined);
        void sendAgentMessage(projectId, prompt, { images, submission, signal: batch.signal, onSaved(state) {
            if (batch.signal.aborted || pending.current !== submission) return;
            pending.current = undefined;
            if (state === "previous") {
                setNotice({ threadId: draftThread, text: "上次消息已在原对话中保存，当前草稿仍在。请核对后再发送。" });
                return;
            }
            batch.received();
            setPrompt((value) => value === prompt ? "" : value);
            if (state === "advanced") setNotice({ threadId: submission.threadId, text: "消息已保存，对话已有后续内容，本次未再请求回复。" });
        }, onSaveError(error) {
            if (batch.signal.aborted || pending.current !== submission) return;
            if (error instanceof PluginError && error.code === "PLUGIN_CONFLICT") {
                pending.current = undefined;
                setNotice({ threadId: draftThread, text: "对话已更改，请核对聊天记录和草稿后重新发送。" });
            } else setNotice({ threadId: draftThread, text: "消息尚未确认保存。草稿已保留，请重试发送。" });
        } });
    };

    return (
        <>
            {managed&&professional?<div className="shrink-0 border-b px-4 py-2 text-xs"><strong>{professionalAgentRoles[professional.role].title}{professional.archived?" · 历史对话":professional.parentThreadId?" · Side Talk":" · 主会话"}</strong><span className="ml-2 opacity-70">{professional.model}</span><p className="mt-1 opacity-70" role="status">{professional.activity??"等待对话"}{professional.error?<> · {subscriptionReady?<span className="text-green-600 dark:text-green-400">上一轮认证失败 · 当前登录已恢复，可重试</span>:<SubscriptionError value={professional.error}/>}</>:""}</p>{!professional.archived&&!professional.parentThreadId?<button type="button" className="mt-1 underline underline-offset-2" onClick={()=>void spawnProfessionalAgent(projectId,professional.role,professional.threadId).catch(()=>{})}>开启 Side Talk</button>:null}</div>:null}
            {managed&&professional&&thread?.activeBranch&&thread.branches?.length?<div className="shrink-0 border-b px-4 py-2 text-xs flex items-center gap-2"><label htmlFor="professional-chat-branch">对话分支</label><select id="professional-chat-branch" className="min-w-0 flex-1 rounded border bg-background p-1" value={thread.activeBranch.id} disabled={managedBusy||professional.archived} onChange={e=>void changeBranch(e.target.value)}>{[thread.activeBranch,...thread.branches].map(b=><option key={b.id} value={b.id}>{b.label}</option>)}</select></div>:null}
            {branchError?<p className="shrink-0 px-4 py-2 text-xs text-red-600" role="alert">{branchError}</p>:null}
            {!items?.length ? (
                <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-5 text-center">
                    <h3 className="text-sm font-medium">描述你想在画布上完成的事情</h3>
                    <div className="flex w-full flex-col gap-1.5">
                        {starterPrompts.map((text) => <Button key={text} type="button" variant="ghost" className="h-auto justify-center whitespace-normal rounded-xl px-3 py-2 text-center text-sm font-normal hover:bg-black/5 dark:hover:bg-white/10" style={{ color: theme.node.muted }} disabled={threadLocked} onClick={() => setPrompt(text)}>{text}</Button>)}
                    </div>
                </div>
            ) : <Conversation className="min-h-0 flex-1">
                <ConversationContent className="gap-5 px-5 py-5">
                    {items.map((item) => item.role === "tool" ? (
                        <Tool key={item.id} className="mb-0" title={item.text}>
                            <ToolHeader type={`tool-${item.toolName}`} state={item.status === "running" ? "input-available" : item.status === "failed" ? "output-error" : "output-available"} title={toolLabels[item.toolName!] ?? item.text ?? "画布操作"} />
                            {managed?<ToolContent><p className="text-xs">{item.text}</p>{item.toolInput!==undefined?<ToolInput input={item.toolInput}/>:null}{item.toolOutput!==undefined?<ToolOutput output={item.toolOutput} errorText={undefined}/>:null}</ToolContent>:null}
                        </Tool>
                    ) : item.role === "user" ? (
                        <Message key={item.id} from="user" className="max-w-[85%]">
                            {item.images?.length ? <AgentChatImages key={`${projectId}:${threadId}`} images={item.images} activePreview={activeImagePreview} /> : null}
                            {editing?.itemId===item.id?<div className="w-full space-y-2"><Textarea aria-label="编辑历史消息" value={editing.text} onChange={e=>setEditing({...editing,text:e.target.value})} rows={4}/><p className="text-xs opacity-70">从此消息重新生成。原分支保留，已提交的作品成果不会回滚。</p><div className="flex justify-end gap-2"><Button type="button" variant="ghost" size="sm" onClick={()=>setEditing(undefined)} disabled={managedBusy}>取消</Button><Button type="button" size="sm" disabled={managedBusy||!editing.text.trim()} onClick={()=>void submitEdit()}>保存并重新生成</Button></div></div>:<>{item.text ? <MessageContent className="whitespace-pre-wrap break-words leading-7">{item.text}</MessageContent> : null}
                            {managed&&professional&&!professional.archived&&!managedBusy&&thread?.items.some(i=>i.id===item.id)&&item.text&&!item.images?.length?<IconAction label="编辑消息" onClick={()=>{setBranchError("");setEditing({itemId:item.id,text:item.text,updatedAt:thread.updatedAt,expectedRunId:professional.runId});}}><Pencil/></IconAction>:null}</>}
                        </Message>
                    ) : item.role === "error" || item.role === "notice" ? (
                        <p key={item.id} role="status" className="text-sm leading-6" style={{ color: item.role==="notice"&&item.id.startsWith(subscriptionRecoveryPrefix)?undefined:theme.node.muted }}><span className={item.role==="notice"&&item.id.startsWith(subscriptionRecoveryPrefix)?"text-green-600 dark:text-green-400":undefined}><SubscriptionError value={item.text}/></span></p>
                    ) : item.text ? (
                        <Message key={item.id} from="assistant" className="max-w-full">
                            <MessageResponse className="agent-streamdown" isAnimating={item.status === "running"} lineNumbers={false} controls={{ code: { copy: true, download: false }, table: { copy: true, download: false, fullscreen: false } }} translations={{ copyCode: "复制代码", copied: "已复制", copyLink: "复制链接" }}>{item.text}</MessageResponse>
                        </Message>
                    ) : null)}
                    {managedBusy?<div role="status" className="text-xs opacity-70"><Shimmer className="text-sm">{professional?.activity??"正在提交…"}</Shimmer></div>:null}
                    {thinking ? <div role="status" aria-live="polite"><Shimmer className="text-sm">{compacting ? "正在压缩上下文…" : "正在思考…"}</Shimmer></div> : null}
                </ConversationContent>
                <ConversationScrollButton aria-label="回到最新消息" />
            </Conversation>}
            <div className="shrink-0 px-3 pb-3">
                {saveError || storageError ? <p role="alert" className="mb-2 text-xs" style={{ color: theme.node.muted }}>{saveError || "聊天记录暂时无法读取或保存，请检查存储后重试。"}{storageError && <Button type="button" variant="ghost" size="xs" onClick={() => void useAgentChatStore.getState().flush().catch((error) => console.error("[agent] retry chat storage", error))}>重试聊天记录</Button>}</p> : null}
                {usageFields.some(({ value }) => value !== undefined) || outputTokensPerSecond !== undefined || contextTokens !== undefined || usage.cacheHitRate !== undefined ? (
                    <div className="mb-2 flex flex-nowrap items-center justify-center gap-3 whitespace-nowrap px-1 text-xs leading-5 tabular-nums" style={{ color: theme.node.muted }} role="group" aria-label="当前对话用量">
                        {usageFields.map(({ label, value, icon: Icon, detail }) => value === undefined ? null : (
                            <span key={label} className="inline-flex shrink-0 items-center gap-1" aria-label={label} title={`${label}：${value.toLocaleString("zh-CN")} Token\n${detail}`}>
                                <Icon className="size-3.5" aria-hidden="true" />
                                <span>{tokenCountFormat.format(value)}</span>
                            </span>
                        ))}
                        {usage.cacheHitRate !== undefined ? (
                            <span className="inline-flex shrink-0 items-center gap-1" aria-label="缓存命中" title={`缓存命中：${usage.cacheReadTokens!.toLocaleString("zh-CN")} / ${usage.inputTokens!.toLocaleString("zh-CN")} Token（${usage.cacheHitRate.toFixed(1)}%）${managed ? " · 最近完成轮累计" : ""}`}>
                                <Database className="size-3.5" aria-hidden="true" />
                                <span>{usage.cacheHitRate.toFixed(1)}%</span>
                            </span>
                        ) : null}
                        {outputTokensPerSecond !== undefined ? (
                            <span className="inline-flex shrink-0 items-center gap-1" aria-label="输出速度" title="最近一轮每秒输出的 Token 数，包含思考；不计首个输出前的等待和画布操作耗时">
                                <Gauge className="size-3.5" aria-hidden="true" />
                                <span>{outputTokensPerSecond.toFixed(1)} TPS</span>
                            </span>
                        ) : null}
                        {contextTokens !== undefined ? (
                            <span className="inline-flex shrink-0 items-center gap-1" aria-label="上下文" title={`最近请求上下文：${contextTokens.toLocaleString("zh-CN")} Token${contextWindow ? ` / ${contextWindow.toLocaleString("zh-CN")} Token` : "（未设置上限）"}\n最后一次完成请求的输入及输出，非整轮累计；尚未计入新输入。`}>
                                <ChartPie className="size-3.5" aria-hidden="true" />
                                <span>{contextWindow ? `${(contextTokens / contextWindow * 100).toFixed(1)}%` : tokenCountFormat.format(contextTokens)}</span>
                            </span>
                        ) : null}
                    </div>
                ) : null}
                {imageError || adding ? <p role="status" className="mb-2 text-xs" style={{ color: theme.node.muted }}>{adding ? "正在添加图片…" : imageError}</p> : null}
                {managed ? <div className="rounded-2xl border px-3 pb-2 pt-2" style={{borderColor:theme.node.stroke}}>
                    {professional?.role==="script"&&selectedRefs.length&&!professional.archived?<IconAction label={"引用选中节点（"+selectedRefs.length+"）"} onClick={()=>updateManagedPrompt(prompt+" "+[...new Set(selectedRefs)].map(r=>"@"+r).join(" ")+" ")}><AtSign/></IconAction>:null}
                    <CanvasResourceMentionTextarea className="agent-chat-input w-full resize-none bg-transparent" rows={3} readOnly={Boolean(professional?.archived)} value={prompt} onChange={updateManagedPrompt} references={professional?.role==="script"?references:[]} placeholder={professional?.archived?"历史会话（只读）":"输入 @ 引用节点或短号，提出问题…"} aria-label="聊天内容" onSubmit={send}/>
                    {professional?.parentThreadId&&professional.role==="script"&&!professional.archived?<details className="mt-2 text-xs"><summary className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 list-none" aria-label="转交主会话" title="转交主会话"><GitMerge className="size-4"/></summary><Textarea rows={3} value={handoff} onChange={e=>{setHandoff(e.target.value);localStorage.setItem(handoffKey,e.target.value);}} placeholder="填写明确任务/授权、@CP-编号@版本、@N@版本:对象及依据；不合并聊天记录" aria-label="转交任务"/><IconAction label="加入选中引用" onClick={()=>{const v=[...new Set(selectedRefs)].map(r=>"@"+r).join(" ");setHandoff(handoff+" "+v+" ");localStorage.setItem(handoffKey,handoff+" "+v+" ");}}><AtSign/></IconAction><IconAction label="发送至主会话" disabled={!handoff.trim()||!main||handoffBusy} onClick={()=>void transfer()}><Send/></IconAction>{handoffStatus?<p role="status">{handoffStatus}</p>:handoff?<p role="status">未发送 · 草稿已保留</p>:null}</details>:null}
                    <div className="mt-2 flex items-center gap-2">
                        <span className="text-xs opacity-60">{professional?.parentThreadId?"Side Talk":"专业主会话"}</span>
                        <div className="flex-1"/>{professional?.canStop?<IconAction label="停止当前轮" onClick={()=>void stopProfessionalAgent(professional)}><Square/></IconAction>:null}<IconAction label="发送消息" className="agent-panel-action" disabled={managedBusy||!professional||professional.archived||!prompt.trim()} onClick={send}><ArrowUp/></IconAction>
                    </div>
                </div> : <div className="rounded-2xl border px-3 pb-2 pt-2" style={{ borderColor: theme.node.stroke }} onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) { event.preventDefault(); event.stopPropagation(); } }} onDrop={(event) => { if (event.dataTransfer.files.length) { event.preventDefault(); event.stopPropagation(); void addImages(Array.from(event.dataTransfer.files)); } }} onPaste={(event) => { const files = Array.from(event.clipboardData.files).filter((file) => file.type.startsWith("image/")); if (files.length) { event.preventDefault(); event.stopPropagation(); void addImages(files); } }}>
                    {images.length ? <AgentChatImages key={`${projectId}:${threadId}`} images={images} activePreview={activeImagePreview} onRemove={removeImage} removeDisabled={saving} /> : null}
                    <Textarea className="agent-chat-input" rows={3} readOnly={threadLocked || saving} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="告诉我你想做什么…" aria-label="聊天内容" onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); }
                    }} />
                    <div className="mt-2 flex items-center gap-2">
                        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(event) => { void addImages(Array.from(event.target.files!)); event.target.value = ""; }} />
                        <Button type="button" variant="ghost" size="icon-sm" className="agent-panel-action" aria-label="添加参考图" title="添加参考图，也可粘贴或拖入" disabled={busy || threadLocked || adding || !ready || storageError} onClick={() => fileRef.current?.click()}><ImagePlus className="size-4" /></Button>
                        <AgentChatSettings />
                        <div className="min-w-0 flex-1"><ModelPicker config={config} capability="text" value={config.textModel} onChange={(model) => updateConfig("textModel", model)} className="!min-w-0 !border-0 !px-1 !shadow-none" /></div>
                        <Button key={actionKey} type="button" variant="ghost" size="icon-sm" className="agent-panel-action" aria-label={saving ? "取消发送" : localRun ? "停止回复" : saveError && pending.current ? "重试发送" : "发送消息"} disabled={!localRun && (busy || (!prompt && !images.length) || adding || !ready || threadLocked)} onClick={localRun ? () => {
                            const history = useAgentChatStore.getState();
                            if (history.run === localRun && history.activeThreadIds[projectId] === threadId && useAgentStore.getState().canvasContext?.snapshot.projectId === projectId) localRun.controller.abort();
                        } : send}>{localRun ? <Square className="size-4" /> : <ArrowUp className="size-4" />}</Button>
                    </div>
                </div>}
            </div>
        </>
    );
}
