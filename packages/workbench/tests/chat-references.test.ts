import {test} from "node:test";
import assert from "node:assert/strict";
import {canvasChatReference,chatReferenceKey,composeChatReferencePrompt,updateChatReferences} from "../src/lib/agent/chat-references";
import {professionalCanvasNodeRef} from "@infinite-canvas/shared/professional-ref";
import {compactCanvasState,readCanvasNodes} from "@infinite-canvas/shared/canvas/tools/tools";

const a=canvasChatReference({id:"nodeA",title:"场次一"},"SC1.v1"),b=canvasChatReference({id:"nodeB",title:"参考图"});
test("shortcut toggle and batch add are idempotent, independent of typed mentions",()=>{
 const one=updateChatReferences([], [a], "toggle");
 assert.deepEqual(one,[a]);
 assert.deepEqual(updateChatReferences(one,[a],"toggle"),[]);
 const two=updateChatReferences(one,[a,b,a],"add");
 assert.deepEqual(two,[a,b]);
 assert.equal(updateChatReferences(two,[a,b],"add"),two);
 assert.deepEqual(updateChatReferences(two,[a],"remove"),[b]);
 assert.equal(composeChatReferencePrompt("比较 @SC1.v1 和 @SC1.v1",two),"@SC1.v1 @node:nodeB\n比较 @SC1.v1 和 @SC1.v1");
});
test("different precise versions coexist; anchor is not duplicated; native IDs are escaped",()=>{
 const newer=canvasChatReference({id:"nodeA",title:"场次一"},"SC1.v2");
 assert.deepEqual(updateChatReferences([a],[newer],"toggle"),[a,newer]);
 assert.equal(composeChatReferencePrompt("比较",[a,newer],"SC1.v1"),"@SC1.v1 @SC1.v2\n比较");
 assert.equal(canvasChatReference({id:"a b/中",title:"媒体"}).ref,"node:a%20b%2F%E4%B8%AD");
 assert.notEqual(chatReferenceKey("p","t"),chatReferenceKey("p","u"));
 assert.notEqual(chatReferenceKey("p"),chatReferenceKey("q"));
});
test("native canvas reads expose only exact business projection reference",()=>{
 const node={id:"n",title:"场次一",type:"multi-format-renderer:document",position:{x:0,y:0},width:100,height:100,metadata:{scriptObjectVersion:"SC1.v2",content:"test"}};
 const state={projectId:"p",title:"p",nodes:[node],connections:[],selectedNodeIds:[],viewport:{x:0,y:0,k:1}};
 assert.equal(professionalCanvasNodeRef(node),"SC1.v2");
 assert.equal(compactCanvasState(state).nodes[0].businessRef,"SC1.v2");
 assert.equal(readCanvasNodes(state,["n"]).nodes[0].businessRef,"SC1.v2");
 assert.equal(professionalCanvasNodeRef({metadata:{war170SourceRef:"S@1"}}),"S.v1");
 assert.equal(professionalCanvasNodeRef({metadata:{projectionStatus:"absent",scriptObjectVersion:"SC1.v2"}}),undefined);
});
