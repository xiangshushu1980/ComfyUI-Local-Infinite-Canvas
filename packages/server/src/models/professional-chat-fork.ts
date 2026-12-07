// Only complete, persisted model exchanges are eligible for historical forks.
// Branch payloads are archive metadata, never part of the model request.
import {createHash,randomUUID} from "node:crypto";
import {type ArchiveThread, archiveThreadSchema} from "@infinite-canvas/shared/chat";
import {nextRecordUpdatedAt} from "@infinite-canvas/shared/storage-data";
export const initPrefix="【Agent 工作初始化】";
export const sideMode="【会话运行模式】Side Talk：独立探索，可保存 WK/CP，不可提交权威知识或创作决定；需要生效时转交主会话。";
type Boundary={messages:number;context:number;contextStart?:number};
export function completeTextContext(messages:ArchiveThread["messages"]):boolean{
    const pending=new Set<string>();
    for(const m of messages){
        if(typeof m.content==="string"){
            if(pending.size||m.role==="tool")return false;
            continue;
        }
        if(pending.size&&m.role!=="tool")return false;
        for(const part of m.content){
            if(part.type==="file"||part.type==="image")return false;
            if(part.type==="tool-call"){
                if(m.role!=="assistant"||typeof part.toolCallId!=="string"||pending.has(part.toolCallId))return false;
                pending.add(part.toolCallId);
            }
            if(part.type==="tool-result"){
                if(m.role!=="tool"||typeof part.toolCallId!=="string"||!pending.delete(part.toolCallId))return false;
            }
        }
    }
    return !pending.size;
}
const hidden=(s:string)=>s===sideMode||[initPrefix,"【作品知识上下文】","【节点知识上下文】"].some(prefix=>s.startsWith(prefix+"\n"));
function legacyIndices(items:ArchiveThread["items"],messages:ArchiveThread["messages"]){
    if(messages.some(m=>m.role==="user"&&typeof m.content!=="string"))return;
    const visible=items.filter((item,i)=>item.role==="user"&&items[i+1]?.role!=="error");
    // The old host emitted exactly one model user message for a successful visible
    // turn, plus reserved initialization/mode messages; failed turns were UI-only.
    if(visible.some(i=>hidden(i.text)))return;
    const users=messages.flatMap((m,i)=>m.role==="user"&&typeof m.content==="string"&&!hidden(m.content)?[{text:m.content,index:i}]:[]);
    if(users.length!==visible.length||users.some((u,i)=>u.text!==visible[i].text))return;
    return new Map(visible.map((item,i)=>[item.id,users[i].index]));
}
export function messageBoundary(thread:ArchiveThread,itemId:string):Boundary|undefined{
    const item=thread.items.find(i=>i.id===itemId);
    if(!item||item.role!=="user"||thread.items.filter(i=>i.id===itemId).length!==1)return;
    const messages=thread.messages,context=thread.contextMessages??messages;
    if(!completeTextContext(messages)||!completeTextContext(context))return;
    const a=item.modelBoundary?.messages??legacyIndices(thread.items,messages)?.get(itemId);
    const b=item.modelBoundary?.context??legacyIndices(thread.items,context)?.get(itemId);
    if(a===undefined||b===undefined||a<0||b<0||a>messages.length)return;
    const origin=item.modelBoundary?.contextStart;
    // A formal stage rotates the live context without deleting the archive.
    // Only an explicitly recorded, exact archival suffix may reconstruct an old epoch.
    if(origin!==undefined){
        if(origin+b!==a||origin>a)return;
        const prefix=messages.slice(origin,a);
        if(!completeTextContext(messages.slice(0,a))||!completeTextContext(prefix))return;
        if(item.modelBoundary?.failed){
            if(thread.items[thread.items.findIndex(i=>i.id===itemId)+1]?.role!=="error")return;
        }else if(messages[a]?.role!=="user"||messages[a].content!==item.text)return;
        return {messages:a,context:b,contextStart:origin};
    }
    if(b>context.length)return;
    if(item.modelBoundary?.failed){
        if(thread.items[thread.items.findIndex(i=>i.id===itemId)+1]?.role!=="error")return;
        if(!completeTextContext(messages.slice(0,a))||!completeTextContext(context.slice(0,b)))return;
        return {messages:a,context:b};
    }
    if(messages[a]?.role!=="user"||messages[a].content!==item.text||context[b]?.role!=="user"||context[b].content!==item.text)return;
    if(!completeTextContext(messages.slice(0,a))||!completeTextContext(context.slice(0,b)))return;
    return {messages:a,context:b};
}
export function conversationPrefix(thread:ArchiveThread,itemId?:string){
    const messages=thread.messages,context=thread.contextMessages??messages;
    if(!completeTextContext(messages)||!completeTextContext(context))return;
    if(itemId===undefined)return {items:thread.items,messages,contextMessages:context};
    const boundary=messageBoundary(thread,itemId);
    if(!boundary)return;
    return {items:thread.items.slice(0,thread.items.findIndex(i=>i.id===itemId)),messages:messages.slice(0,boundary.messages),contextMessages:boundary.contextStart!==undefined?messages.slice(boundary.contextStart,boundary.messages):context.slice(0,boundary.context)};
}
// Preserve old editable turns before dropping a live context. Refuse to invent
// an epoch for a non-suffix context (e.g. unrelated legacy fork seed).
export function retainContextBoundaries(thread:ArchiveThread):ArchiveThread["items"]{
    const context=thread.contextMessages??thread.messages,origin=thread.messages.length-context.length;
    if(origin<0||JSON.stringify(thread.messages.slice(origin))!==JSON.stringify(context))return thread.items;
    return thread.items.map(item=>{
        if(item.role!=="user"||item.modelBoundary?.contextStart!==undefined)return item;
        const b=messageBoundary(thread,item.id);
        if(!b||origin+b.context!==b.messages)return item;
        return {...item,modelBoundary:{...item.modelBoundary,...b,contextStart:origin}};
    });
}
function active(thread:ArchiveThread){return thread.activeBranch??{id:randomUUID(),label:"原对话"};}
function snapshot(thread:ArchiveThread,branch=active(thread)){
    return {...branch,items:thread.items,messages:thread.messages,contextMessages:thread.contextMessages,contextTokens:thread.contextTokens};
}
export function forkEditedConversation(thread:ArchiveThread,itemId:string):ArchiveThread|undefined{
    const prefix=conversationPrefix(thread,itemId);
    if(!prefix)return;
    const branch=active(thread);
    return archiveThreadSchema.parse({...thread,...prefix,contextTokens:undefined,updatedAt:nextRecordUpdatedAt(thread.updatedAt),
        activeBranch:{id:randomUUID(),label:"编辑分支 "+((thread.branches?.length??0)+1)},
        branches:[...(thread.branches??[]),snapshot(thread,branch)]});
}
export function switchConversationBranch(thread:ArchiveThread,branchId:string):ArchiveThread|undefined{
    if(thread.activeBranch?.id===branchId)return thread;
    const branch=thread.branches?.find(b=>b.id===branchId);
    if(!branch||!completeTextContext(branch.messages)||!completeTextContext(branch.contextMessages??branch.messages))return;
    const {id,label,...content}=branch;
    return archiveThreadSchema.parse({...thread,...content,contextMessages:content.contextMessages,contextTokens:content.contextTokens,activeBranch:{id,label},updatedAt:nextRecordUpdatedAt(thread.updatedAt),
        branches:[...(thread.branches??[]).filter(b=>b.id!==id),snapshot(thread)]});
}

// A fork remembers only the digest and length of its original complete model prefix.
// UI notices, timestamps and the child's later turns cannot change inheritance.
export type InheritedPrefix={messages:number;context:number;digest:string};
const prefixDigest=(messages:ArchiveThread["messages"],context:ArchiveThread["messages"])=>createHash("sha256").update(JSON.stringify([messages,context])).digest("hex");
export function inheritedPrefix(thread:ArchiveThread):InheritedPrefix{
    const context=thread.contextMessages??thread.messages;
    return {messages:thread.messages.length,context:context.length,digest:prefixDigest(thread.messages,context)};
}
export function inheritanceStatus(prefix:InheritedPrefix|undefined,parent:ArchiveThread|undefined):"same"|"advanced"|"edited"|"unknown"{
    if(!prefix||!parent)return "unknown";
    const messages=parent.messages,context=parent.contextMessages??messages;
    if(messages.length<prefix.messages||context.length<prefix.context||prefixDigest(messages.slice(0,prefix.messages),context.slice(0,prefix.context))!==prefix.digest)return "edited";
    return messages.length===prefix.messages&&context.length===prefix.context?"same":"advanced";
}
