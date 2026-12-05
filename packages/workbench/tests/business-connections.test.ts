import assert from "node:assert/strict";
import {test} from "node:test";
import {canvasNeighbors} from "../src/lib/canvas/graph-index";
import {canvasGraphSchema} from "@infinite-canvas/shared/canvas/schema/canvas";
test("business hierarchy remains native graph edges but never becomes upstream or downstream generation resources",()=>{
 const node=(id:string)=>({id,type:"text",title:id,position:{x:0,y:0},width:100,height:100});
 const graph=canvasGraphSchema.parse({nodes:["source","summary","manual"].map(node),connections:[
  {id:"business",fromNodeId:"source",toNodeId:"summary",kind:"business"},
  {id:"resource",fromNodeId:"manual",toNodeId:"summary"},
 ]});
 assert.equal(graph.connections[0].kind,"business");
 assert.deepEqual(canvasNeighbors(graph,"summary","upstream","connection").map(n=>n.id),["manual"]);
 assert.deepEqual(canvasNeighbors(graph,"source","downstream","node"),[]);
 assert.deepEqual(canvasNeighbors(graph,"manual","downstream","node").map(n=>n.id),["summary"]);
});
