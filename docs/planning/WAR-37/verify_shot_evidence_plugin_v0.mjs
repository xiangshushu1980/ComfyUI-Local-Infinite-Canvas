import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const root="/home/sean/projects/canvas-lab";
const pluginPath=root+"/docs/planning/WAR-37/war37-canvas-plugin-evidence-v0.js";
const data=readFileSync(pluginPath);
const spec=JSON.parse(readFileSync(root+"/docs/validation/WAR-42/r2-four-shot-3d-v0/canvas-evidence-import.json","utf8"));
const src="data:text/javascript;base64,"+data.toString("base64");
const mod=await import(src);
const R="6cbcaf51a55e4bb0a097147eb34dd3cb";
const SHA="58c5895d5d041703fca10f56ffcb96792796953803d32c66edcb7f94b7c7318f";
const SPEC=spec.sceneSpecSha256;
const TEST_IMG="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/9j/2wBDAA==";
const runtime={React:{
 createElement:(type,props,...children)=>({type,props:props||{},children}),
 useState:(v)=>[v,()=>{}],
 useEffect:()=>{},
}};
const plugin=mod.default(runtime);
assert.equal(plugin.id,"war37-director-preview");
assert.equal(plugin.version,"0.2.0");
assert.equal(plugin.nodes.length,3);
assert(plugin.css.includes(".w37ecompare"));
const typed=plugin.nodes.find(x=>x.type==="war37-director-preview:shot");
assert(typed?.Panel && typed?.Content);
function expand(node){
 if(Array.isArray(node))return node.flatMap(expand);
 if(node===null||node===undefined||node===false)return [];
 if(typeof node==="string"||typeof node==="number")return [node];
 if(typeof node.type==="function")return expand(node.type(node.props));
 return [{type:node.type,props:node.props},...node.children.flatMap(expand)];
}
function texts(out){return out.filter(x=>typeof x==="string").join(" / ");}
const evidence=spec.imageNodes.map(v=>({
 id:v.nodeId,type:"image",metadata:{
 content:TEST_IMG,frame:v.frame,shotId:v.shot,sourceSha:SHA,pilotRevision:R,
 sceneSpecSha256:SPEC,originalPngSha256:v.pngSha256,studyOnly:true,
 formalApproval:false,candidateVerdict:"NOT_ACCEPTED"
 }}));
function ctx(id,imgs=evidence,sha=SHA){
 return {
 node:{id:"test-"+id,type:typed.type,metadata:{
 war37Study:"war37-director-preview",shotId:id,sourceSha:sha,pilotRevision:R}},
 getNodes:()=>imgs,applyOps:()=>{},openPanel:()=>{},
 };
}
for(const sid of ["Shot02","Shot03"]){
 const card=expand(typed.Content({ctx:ctx(sid)}));
 const panel=expand(typed.Panel({ctx:ctx(sid),onClose:()=>{}}));
 assert.equal(card.filter(x=>x.type==="img").length,2);
 assert.equal(panel.filter(x=>x.type==="img").length,2);
 assert(texts(card).includes("白模审阅 · v0"));
 assert(texts(panel).includes("为什么不成立"));
 assert(texts(panel).includes("建议先改什么"));
 assert(texts(panel).includes("未通过"));
 assert(texts(panel).includes("8/12") || texts(panel).includes("6/12"));
 assert(texts(panel).includes("待连续动画") || texts(panel).includes("连续过程未证"));
 console.log("PASS",sid,"2 source-verified images; side-by-side comparisons, diagnosis, limits and next steps");
}
const noImg=expand(typed.Panel({ctx:ctx("Shot02",[]),onClose:()=>{}}));
assert.equal(noImg.filter(x=>x.type==="img").length,0);
assert(texts(noImg).includes("0 / 2 帧符合来源"));
console.log("PASS no evidence => zero pictures and explicit missing evidence");
const stale=expand(typed.Panel({ctx:ctx("Shot02",evidence,SHA.slice(0,-1)+"0"),onClose:()=>{}}));
assert.equal(stale.filter(x=>x.type==="img").length,0);
assert(texts(stale).includes("本 Shot 来源不匹配"));
console.log("PASS stale Shot source SHA => no evidence");
const oneCorrupt=evidence.map((x,i)=>i===0?{...x,metadata:{...x.metadata,originalPngSha256:"wrong"}}:x);
const wrong=expand(typed.Panel({ctx:ctx("Shot02",oneCorrupt),onClose:()=>{}}));
assert.equal(wrong.filter(x=>x.type==="img").length,1);
assert(texts(wrong).includes("1 / 2 帧符合来源"));
console.log("PASS wrong PNG SHA => failed frame withheld, no fabricated approval");
const noEvidenceShot=expand(typed.Content({ctx:ctx("Shot01")}));
assert.equal(noEvidenceShot.filter(x=>x.type==="img").length,0);
assert(texts(noEvidenceShot).includes("镜头任务"));
console.log("PASS Shot01 unchanged, no invented 3D evidence");
assert(!plugin.nodes.some(x=>x.resource && x.resource({}) ));
console.log("VERIFY_COMPLETE",plugin.version);
