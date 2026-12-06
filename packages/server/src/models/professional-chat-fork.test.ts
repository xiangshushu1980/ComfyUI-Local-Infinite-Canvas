import assert from "node:assert/strict";
import {test} from "node:test";
import {archiveThreadSchema} from "@infinite-canvas/shared/chat";
import {conversationPrefix,forkEditedConversation,switchConversationBranch,messageBoundary,initPrefix,sideMode,inheritedPrefix,inheritanceStatus,retainContextBoundaries} from "./professional-chat-fork.js";
const user=(text:string)=>({role:"user" as const,content:text});
const answer=(text:string)=>({role:"assistant" as const,content:text});
const base=()=>archiveThreadSchema.parse({id:"thread",projectId:"p",title:"test",managedRole:"script",updatedAt:"2026-12-06T00:00:00.000Z",items:[
    {id:"first",role:"user",text:"same"},{id:"t",role:"tool",text:"read"},{id:"a",role:"assistant",text:"one"},
    {id:"failed",role:"user",text:"failed"},{id:"e",role:"error",text:"stopped"},
    {id:"second",role:"user",text:"same"},{id:"b",role:"assistant",text:"two"}],
    messages:[user(initPrefix+"\n{}"),user("same"),{role:"assistant",content:[{type:"tool-call",toolCallId:"c",toolName:"read",input:{}}]},{role:"tool",content:[{type:"tool-result",toolCallId:"c",toolName:"read",output:{type:"json",value:{ok:true}}}]},answer("one"),user("same"),answer("two")]});
test("legacy duplicate prompts use verified order, not text search; omit UI-only failed turns",()=>{
    const t=base();
    assert.deepEqual(messageBoundary(t,"first"),{messages:1,context:1});
    assert.deepEqual(messageBoundary(t,"second"),{messages:5,context:5});
    assert.equal(messageBoundary(t,"failed"),undefined);
    const p=conversationPrefix(t,"second")!;
    assert.deepEqual(p.messages,t.messages.slice(0,5));
    assert.equal(p.items.at(-1)?.id,"e");
    assert.equal(conversationPrefix({...t,messages:t.messages.slice(0,3)}),undefined);
    assert.equal(messageBoundary({...t,messages:[...t.messages,user("unmapped")]},"second"),undefined);
    assert.equal(messageBoundary({...t,items:[...t.items,{id:"first",role:"user",text:"same"}]},"first"),undefined);
});
test("explicit context boundaries retain exact seed and tool pairs, including failed attempt markers",()=>{
    const t=base();
    t.contextMessages=[user(sideMode),...t.messages];
    t.items.find(i=>i.id==="second")!.modelBoundary={messages:5,context:6};
    t.items.find(i=>i.id==="failed")!.modelBoundary={messages:5,context:6,failed:true};
    assert.deepEqual(messageBoundary(t,"second"),{messages:5,context:6});
    assert.deepEqual(messageBoundary(t,"failed"),{messages:5,context:6});
    const p=conversationPrefix(t,"failed")!;
    assert.deepEqual(p.contextMessages,t.contextMessages.slice(0,6));
    t.items.find(i=>i.id==="second")!.modelBoundary={messages:3,context:4};
    assert.equal(messageBoundary(t,"second"),undefined);
});
test("fork/switch roundtrip preserves original paths, logical slot, and independent model context",()=>{
    const t=base();
    t.contextTokens=120;
    const f=forkEditedConversation(t,"second")!;
    assert.equal(f.id,t.id);
    assert.equal(f.contextTokens,undefined);
    assert.deepEqual(f.branches![0].messages,t.messages);
    assert.deepEqual(f.messages,t.messages.slice(0,5));
    const persisted=archiveThreadSchema.parse(JSON.parse(JSON.stringify(f)));
    const original=switchConversationBranch(persisted,persisted.branches![0].id)!;
    assert.deepEqual(original.messages,t.messages);
    assert.deepEqual(original.items,t.items);
    assert.equal(original.contextTokens,120);
    assert.equal(original.contextMessages,undefined);
    const edit=switchConversationBranch(original,persisted.activeBranch!.id)!;
    assert.equal(edit.contextTokens,undefined);
    assert.deepEqual(edit.messages,f.messages);
    assert.equal(edit.branches!.length,1);
    assert.equal(switchConversationBranch(edit,"unknown"),undefined);
});

test("inheritance tracks exact original prefix, ignores metadata, and detects main edits or progress",()=>{
    const original=base(),prefix=inheritedPrefix(original);
    assert.equal(inheritanceStatus(prefix,{...original,updatedAt:"2026-12-06T01:00:00.000Z"}),"same");
    assert.equal(inheritanceStatus(prefix,{...original,messages:[...original.messages,user("next"),answer("done")]}),"advanced");
    const edited=forkEditedConversation(original,"second")!;
    assert.equal(inheritanceStatus(prefix,edited),"edited");
    assert.equal(inheritanceStatus(prefix,switchConversationBranch(edited,edited.branches![0].id)!),"same");
    assert.equal(inheritanceStatus(undefined,original),"unknown");
    assert.equal(inheritanceStatus(prefix,undefined),"unknown");
    assert.equal(inheritanceStatus(prefix,{...original,contextMessages:[user("different"),...original.messages]}),"edited");
});

test("stage rotation retains exact old editable context instead of replaying full history",()=>{
    const original=base(),old=retainContextBoundaries(original);
    const messages=[...original.messages,user("stage"),answer("done")];
    const thread=archiveThreadSchema.parse({...original,messages,contextMessages:messages.slice(-2),items:[...old,
        {id:"stage",role:"user",text:"stage",modelBoundary:{messages:messages.length-2,context:0,contextStart:messages.length-2}},
        {id:"done",role:"assistant",text:"done"}]});
    const oldBranch=forkEditedConversation(thread,"second")!;
    assert.deepEqual(oldBranch.contextMessages,original.messages.slice(0,5));
    const stageBranch=forkEditedConversation(thread,"stage")!;
    assert.deepEqual(stageBranch.contextMessages,[]);
    assert.deepEqual(switchConversationBranch(oldBranch,oldBranch.branches![0].id)!.contextMessages,thread.contextMessages);
    assert.equal(forkEditedConversation({...thread,items:thread.items.map(i=>i.id==="stage"?{...i,modelBoundary:{messages:messages.length-2,context:0,contextStart:1}}:i)},"stage"),undefined);
});
