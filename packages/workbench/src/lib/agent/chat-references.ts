/** Shortcut attachments are separate from editable mentions in the message body. */
export type ChatReference={ref:string;title:string;nodeId?:string};
export const emptyChatReferences:readonly ChatReference[]=[];
export function updateChatReferences(current:readonly ChatReference[],incoming:readonly ChatReference[],mode:"toggle"|"add"|"remove"):readonly ChatReference[]{
    const next=new Map(current.map(r=>[r.ref,r]));
    for(const r of new Map(incoming.map(r=>[r.ref,r])).values()){
        if(mode==="remove"||mode==="toggle"&&next.has(r.ref))next.delete(r.ref);
        else if(!next.has(r.ref))next.set(r.ref,r);
    }
    const list=[...next.values()];
    return list.length===current.length&&list.every((r,i)=>r===current[i])?current:list;
}
export function composeChatReferencePrompt(body:string,refs:readonly ChatReference[],anchor?:string){
    const tokens=[...new Set([...(anchor?[anchor]:[]),...refs.map(r=>r.ref)])].map(r=>"@"+r);
    return tokens.length?tokens.join(" ")+(body?"\n"+body:""):body;
}
export function chatReferenceKey(projectId:string,threadId?:string){
    return JSON.stringify([projectId,threadId??null]);
}
export function canvasChatReference(node:{id:string;title:string},businessRef?:string):ChatReference{
    return {ref:businessRef??"node:"+encodeURIComponent(node.id),title:node.title||"画布节点",nodeId:node.id};
}
