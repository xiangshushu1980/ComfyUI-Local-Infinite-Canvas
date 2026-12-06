import {create} from "zustand";
import {chatReferenceKey,emptyChatReferences,updateChatReferences,type ChatReference} from "@workbench/lib/agent/chat-references";
const storageKey="canvas-lab:chat-reference-drafts:v1";
type Drafts=Record<string,readonly ChatReference[]>;
function readDrafts():Drafts{
    try{
        const raw=JSON.parse(localStorage.getItem(storageKey)??"{}");
        return Object.fromEntries(Object.entries(raw).filter(([,v])=>Array.isArray(v)&&v.every(r=>r&&typeof r.ref==="string"&&typeof r.title==="string"))) as Drafts;
    }catch{return {};}
}
export const useChatReferenceStore=create<{drafts:Drafts}>(()=>({drafts:readDrafts()}));
function put(key:string,refs:readonly ChatReference[]){
    const drafts={...useChatReferenceStore.getState().drafts};
    if(refs.length)drafts[key]=refs;else delete drafts[key];
    useChatReferenceStore.setState({drafts});
    try{localStorage.setItem(storageKey,JSON.stringify(drafts));}catch{}
}
export function readChatReferences(projectId:string,threadId?:string){
    return useChatReferenceStore.getState().drafts[chatReferenceKey(projectId,threadId)]??emptyChatReferences;
}
export function useChatReferences(projectId:string,threadId?:string){
    return useChatReferenceStore(s=>s.drafts[chatReferenceKey(projectId,threadId)]??emptyChatReferences);
}
export function changeChatReferences(projectId:string,threadId:string|undefined,refs:readonly ChatReference[],mode:"toggle"|"add"|"remove"){
    const prior=readChatReferences(projectId,threadId),next=updateChatReferences(prior,refs,mode);
    if(next!==prior)put(chatReferenceKey(projectId,threadId),next);
}
/** Do not clear a draft that the user edited during the network round trip. */
export function clearSubmittedChatReferences(projectId:string,threadId:string|undefined,submitted:readonly ChatReference[]){
    if(readChatReferences(projectId,threadId)===submitted)put(chatReferenceKey(projectId,threadId),[]);
}
export function clearChatReferences(projectId:string,threadId?:string){
    put(chatReferenceKey(projectId,threadId),[]);
}
