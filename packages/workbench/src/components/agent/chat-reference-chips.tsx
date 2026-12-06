import {X} from "lucide-react";
import type {ChatReference} from "@workbench/lib/agent/chat-references";
import {changeChatReferences} from "@workbench/stores/use-chat-reference-store";
export function ChatReferenceChips({projectId,threadId,refs,disabled}:{projectId:string;threadId?:string;refs:readonly ChatReference[];disabled?:boolean}){
    if(!refs.length)return null;
    return <div aria-label="快捷引用" className="mb-2 flex max-h-24 flex-wrap gap-1 overflow-y-auto">
        {refs.map(r=><span key={r.ref} className="inline-flex max-w-full items-center gap-1 rounded-md border bg-muted px-1.5 py-1 text-[11px]" title={r.title+" · @"+r.ref}>
            <span className="truncate">{r.ref.startsWith("node:")?"@"+r.title:"@"+r.ref}</span>
            <button type="button" aria-label={"移除引用 "+r.title+" "+r.ref} disabled={disabled} className="shrink-0 rounded hover:bg-accent disabled:opacity-40" onClick={()=>changeChatReferences(projectId,threadId,[r],"remove")}><X className="size-3"/></button>
        </span>)}
    </div>;
}
