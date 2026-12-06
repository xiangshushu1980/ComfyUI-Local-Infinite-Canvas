import test from "node:test";
import assert from "node:assert/strict";
import { selectH3SourceCases } from "../src/services/api/prompt-source-runtime";
const base = {id:"a",title:"Example",prompt:"Original prompt",sourceUrl:"https://example.org/post",mediaUrl:"/video.mp4",posterUrl:"/poster.jpg",mode:"Ref2VA",inputTypes:["image"],sourceType:"x",promptProvenance:"creator-verbatim",featured:{basis:"manual"}};
test("H3 source only retains published official or editor-selected creator prompts",()=>{
 const out=selectH3SourceCases([base,{...base,id:"b",featured:undefined},{...base,id:"c",promptProvenance:"not-published"},{...base,id:"d",sourceType:"official",promptProvenance:"official-verbatim",verified:true,featured:undefined},{...base,id:"e",prompt:""}],"https://example.org");
 assert.deepEqual(out.map(x=>x.id),["a","d"]);
 assert.equal(out[0].prompt,base.prompt);
 assert.equal(out[0].videoUrl,"https://example.org/video.mp4");
});
