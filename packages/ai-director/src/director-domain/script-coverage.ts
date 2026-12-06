// WAR-174 I1: host-owned cumulative coverage manifest. Reads are not semantic dispositions.
import {z} from "zod";
import type {ScriptCandidate,ScriptSource} from "./script-knowledge.js";
const range=z.object({start:z.number().int().nonnegative(),end:z.number().int().positive()}).strict();
const ref=z.string().regex(/^[A-Za-z][A-Za-z0-9.]*$/);
export const scriptCoverageSchema=z.object({
 sourceLength:z.number().int().positive(),
 targetChapters:z.array(ref).min(1),
 chapters:z.array(z.object({
  ref,kind:z.enum(["author","analytical"]),range,
  reads:z.array(range).min(1),
  dispositions:z.array(range.extend({status:z.enum(["analyzed","no_event","context","whitespace"])})).min(1)
 }).strict()).min(1)
}).strict();
export type ScriptCoverage=z.infer<typeof scriptCoverageSchema>;
export function coveredThrough(c:ScriptCoverage){return c.chapters.at(-1)!.range.end;}
export function validateScriptCoverage(source:ScriptSource,candidate:ScriptCandidate){
 const c=candidate.coverage;if(!c)return;
 if(c.sourceLength!==source.text.length)throw Error("coverage source length mismatch");
 if(c.chapters.length!==candidate.chapters.length||c.chapters.some((ch,i)=>ch.ref!==candidate.chapters[i].ref))throw Error("coverage chapter order mismatch");
 const ids=new Set(c.chapters.map(ch=>ch.ref));
 if(new Set(c.targetChapters).size!==c.targetChapters.length||c.targetChapters.some(r=>!ids.has(r)))throw Error("invalid coverage target");
 let start=0;
 const within=(r:{start:number;end:number},min:number,max:number)=>r.start>=min&&r.end<=max&&r.start<r.end;
 for(const ch of c.chapters){
  const {range:r}=ch;
  if(r.start!==start||!within(r,0,c.sourceLength))throw Error("non-contiguous cumulative coverage");
  let read=r.start;
  for(const a of [...ch.reads].sort((a,b)=>a.start-b.start||a.end-b.end)){
   if(!within(a,r.start,r.end)||a.start>read)throw Error("chapter read coverage gap");
   read=Math.max(read,a.end);
  }
  if(read!==r.end)throw Error("chapter read coverage incomplete");
  let semantic=r.start;
  for(const a of ch.dispositions){
   if(!within(a,r.start,r.end)||a.start!==semantic)throw Error("chapter semantic coverage gap or overlap");
   if(a.status==="whitespace"&&source.text.slice(a.start,a.end).trim())throw Error("non-whitespace disposition");
   semantic=a.end;
  }
  if(semantic!==r.end)throw Error("chapter semantic coverage incomplete");
  start=r.end;
 }
 const sceneChapter=new Map(candidate.scenes.map(s=>[s.ref,s.chapter]));
 const chapterRanges=new Map(c.chapters.map(ch=>[ch.ref,ch.range]));
 const inChapter=(e:{start:number;end:number},chapter:string)=>{
   const r=chapterRanges.get(chapter);
   if(!r||!within(e,r.start,r.end))throw Error("scene or reveal outside chapter coverage");
 };
 for(const s of candidate.scenes)for(const e of s.evidence)inChapter(e,s.chapter);
 for(const r of candidate.reveal)for(const e of r.evidence)inChapter(e,sceneChapter.get(r.scene)!);
 // All evidence must stay in the cumulative published prefix. An event may be
 // narrated again in a different chapter, so do not constrain it to one scene.
 const walk=(value:unknown)=>{
  if(Array.isArray(value)){value.forEach(walk);return;}
  if(!value||typeof value!=="object")return;
  for(const [key,v] of Object.entries(value)){
   if(key==="evidence"&&Array.isArray(v)){
    for(const a of v)if(!within(a,0,start))throw Error("evidence outside published coverage");
   }else walk(v);
  }
 };
 walk(candidate);
}
