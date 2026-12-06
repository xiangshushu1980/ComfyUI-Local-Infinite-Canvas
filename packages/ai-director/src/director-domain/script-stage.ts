// WAR-174 I3b: stage-specific contracts for the existing Task/Attempt receipt ledger.
// This module is pure. A checkpoint is not a published N or an authorization.
import {z} from "zod";
import {createHash} from "node:crypto";
import {scriptCandidateSchema,validateScriptCandidate,type ScriptCandidate,type ScriptSource} from "./script-knowledge.js";
import {buildScriptDirectory,readScriptRange,type ScriptDirectory} from "./script-source-directory.js";
import {validateScriptDetails} from "./script-narrative-details.js";
import type {ScriptCoverage} from "./script-coverage.js";

const sha=z.string().regex(/^[a-f0-9]{64}$/);
const sourceRef=z.string().regex(/^S@[1-9][0-9]*$/);
const knowledgeRef=z.string().regex(/^N@[1-9][0-9]*$/);
const key=z.string().regex(/^[A-Za-z][A-Za-z0-9.]*$/);
const taskKey=z.string().regex(/^[A-Za-z0-9_-]+$/);
const stage=z.enum(["T0","T1","T2","T4"]);
const digest=(x:unknown)=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
export const stageSkillVersions=z.object({T0:sha,T1:sha,T2:sha,T4:sha}).strict();
export const scriptStagePlanSchema=z.object({
 projectId:z.string().min(1),canvasId:z.string().min(1),sourceRef,sourceSha:sha,directorySha:sha,
 expectedParent:knowledgeRef.nullable(),parentSha:sha.nullable(),contractSha:sha,skills:stageSkillVersions,
 previousKeys:z.array(key),targetKeys:z.array(key).min(1),cumulativeKeys:z.array(key).min(1),
 // Frozen retry ceiling, not reset by a new host conversation.
 maxAttemptsPerStage:z.number().int().min(1).max(4)
}).strict();
export type ScriptStagePlan=z.infer<typeof scriptStagePlanSchema>;
export type ParentSnapshot={ref:string;sha256:string;candidate:ScriptCandidate;source:ScriptSource};
export function freezeScriptStagePlan(source:ScriptSource,directory:ScriptDirectory,parent:ParentSnapshot|null,targetThrough:number,config:{contractSha:string;skills:z.infer<typeof stageSkillVersions>;maxAttemptsPerStage:number}):ScriptStagePlan{
 const rebuilt=buildScriptDirectory(source,directory.chapters.map(({segments,...ch})=>ch));
 if(digest(rebuilt)!==digest(directory))throw Error("source directory mismatch");
 let previousKeys:string[]=[];
 if(parent){
  const c=validateScriptCandidate(parent.source,parent.candidate);
  if(parent.source.projectId!==source.projectId||parent.source.canvasId!==source.canvasId||!source.text.startsWith(parent.source.text)||digest(c)!==parent.sha256)throw Error("parent snapshot mismatch");
  if(!c.coverage)throw Error("legacy parent requires explicit coverage reconciliation");
  previousKeys=c.coverage.chapters.map((ch,i)=>{
   const expected=directory.chapters[i];
   if(!expected||expected.start!==ch.range.start||expected.end!==ch.range.end||expected.kind!==ch.kind)throw Error("parent coverage boundary mismatch");
   return expected.key;
  });
 }
 if(!Number.isInteger(targetThrough)||targetThrough<=previousKeys.length||targetThrough>directory.chapters.length)throw Error("invalid cumulative target");
 const cumulativeKeys=directory.chapters.slice(0,targetThrough).map(ch=>ch.key);
 return scriptStagePlanSchema.parse({projectId:source.projectId,canvasId:source.canvasId,sourceRef:source.ref,sourceSha:source.sha256,directorySha:digest(directory),
  expectedParent:parent?.ref??null,parentSha:parent?.sha256??null,previousKeys,targetKeys:cumulativeKeys.slice(previousKeys.length),cumulativeKeys,...config});
}
export type StageStep={key:string;stage:z.infer<typeof stage>;chapterKey?:string;dependencies:string[]};
export function scriptStageSteps(raw:ScriptStagePlan):StageStep[]{
 const p=scriptStagePlanSchema.parse(raw);
 if(JSON.stringify([...p.previousKeys,...p.targetKeys])!==JSON.stringify(p.cumulativeKeys)||new Set(p.cumulativeKeys).size!==p.cumulativeKeys.length||(p.expectedParent===null)!==(p.parentSha===null))throw Error("invalid stage plan");
 const t1=p.targetKeys.map((chapterKey,i)=>({key:"T1-"+(i+1),stage:"T1" as const,chapterKey,dependencies:[i?"T1-"+i:"T0"]}));
 return [{key:"T0",stage:"T0",dependencies:[]},...t1,{key:"T2",stage:"T2",dependencies:t1.map(t=>t.key)},{key:"T4",stage:"T4",dependencies:["T2"]}];
}
const range=z.object({start:z.number().int().nonnegative(),end:z.number().int().positive()}).strict();
const rangeReceipt=range.extend({sourceRef,sourceSha:sha,chapterKey:key,sha256:sha});
export const stageDisposition=range.extend({status:z.enum(["analyzed","no_event","context","whitespace"])});
const chapterDraft=scriptCandidateSchema.omit({role:true,domain:true,sourceRef:true,sourceSha:true,approved:true,overall:true,coverage:true});
export const stageImpact=z.object({object:key,action:z.enum(["reviewed","changed","removed"]),reason:z.string().trim().min(1),evidence:z.array(range).min(1)}).strict();
export const stagePayload=z.discriminatedUnion("stage",[
 z.object({stage:z.literal("T0"),summary:z.string().trim().min(1),directorySha:sha,targetKeys:z.array(key).min(1)}).strict(),
 z.object({stage:z.literal("T1"),chapterKey:key,summary:z.string().trim().min(1),reads:z.array(rangeReceipt).min(1),dispositions:z.array(stageDisposition).min(1),draft:chapterDraft}).strict(),
 z.object({stage:z.literal("T2"),summary:z.string().trim().min(1),candidate:scriptCandidateSchema,impacts:z.array(stageImpact)}).strict(),
 z.object({stage:z.literal("T4"),summary:z.string().trim().min(1),candidate:scriptCandidateSchema,impacts:z.array(stageImpact)}).strict()
]);
export const stageCheckpointSchema=z.object({
 planSha:sha,taskKey,taskId:z.string().min(1),attemptId:z.string().min(1),requestSha:sha,attemptOrdinal:z.number().int().positive(),
 skillSha:sha,baseConfigSha:sha,inputs:z.array(z.object({taskKey,attemptId:z.string().min(1),sha256:sha}).strict()),
 payload:stagePayload
}).strict();
export type StageCheckpoint=z.infer<typeof stageCheckpointSchema>;
export function scriptStagePlanSha(p:ScriptStagePlan){return digest(scriptStagePlanSchema.parse(p));}
export function scriptCheckpointSha(c:StageCheckpoint){return digest(stageCheckpointSchema.parse(c));}

function verifySpans(source:ScriptSource,start:number,end:number,reads:{start:number;end:number}[],dispositions:z.infer<typeof stageDisposition>[]){
 let reached=start;
 for(const r of [...reads].sort((a,b)=>a.start-b.start||a.end-b.end)){
  if(r.start<start||r.end>end||r.start>=r.end||r.start>reached)throw Error("stage read coverage gap");
  reached=Math.max(reached,r.end);
 }
 if(reached!==end)throw Error("stage read coverage incomplete");
 let at=start;
 for(const r of dispositions){
  if(r.start!==at||r.end<=at||r.end>end||r.status==="whitespace"&&source.text.slice(r.start,r.end).trim())throw Error("stage semantic coverage invalid");
  at=r.end;
 }
 if(at!==end)throw Error("stage semantic coverage incomplete");
}
// Recursively validate only typed evidence arrays. Do not search prose for IDs.
function validateAnchors(source:ScriptSource,value:unknown,start:number,end:number){
 if(Array.isArray(value)){for(const x of value)validateAnchors(source,x,start,end);return;}
 if(!value||typeof value!=="object")return;
 for(const [k,v] of Object.entries(value)){
  if(k==="evidence"&&Array.isArray(v)){
   for(const a of v)if(!Number.isSafeInteger(a.start)||!Number.isSafeInteger(a.end)||a.start<start||a.end>end||a.start>=a.end||source.text.slice(a.start,a.end)!==a.quote)throw Error("stage anchor outside bound chapter");
  }else validateAnchors(source,v,start,end);
 }
}
const collections=["chapters","scenes","events","reveal","gaps","analysis"] as const;
export function stageCoverage(plan:ScriptStagePlan,directory:ScriptDirectory,parent:ParentSnapshot|null,checkpoints:StageCheckpoint[],candidate:ScriptCandidate):ScriptCoverage{
 const old=parent?.candidate.coverage?.chapters??[];
 const chapters=plan.cumulativeKeys.map((key,i)=>{
  const ch=directory.chapters.find(x=>x.key===key)!;
  const ref=candidate.chapters[i]?.ref;
  if(!ref)throw Error("cumulative candidate chapter missing");
  if(i<old.length){
   if(ref!==old[i].ref)throw Error("published chapter identity changed");
   return structuredClone(old[i]);
  }
  const cp=checkpoints.find(c=>c.payload.stage==="T1"&&c.payload.chapterKey===key);
  if(!cp||cp.payload.stage!=="T1")throw Error("chapter checkpoint missing");
  if(ref!==cp.payload.draft.chapters[0].ref)throw Error("chapter checkpoint identity mismatch");
  return {ref,kind:ch.kind,range:{start:ch.start,end:ch.end},reads:cp.payload.reads.map(({start,end})=>({start,end})),dispositions:cp.payload.dispositions};
 });
 if(candidate.chapters.length!==chapters.length)throw Error("cumulative candidate chapter count mismatch");
 return {sourceLength:directory.sourceLength,targetChapters:chapters.slice(old.length).map(ch=>ch.ref),chapters};
}
function checkParentImpact(source:ScriptSource,parent:ParentSnapshot|null,candidate:ScriptCandidate,impacts:z.infer<typeof stageImpact>[]){
 if(!parent){if(impacts.length)throw Error("unexpected parent impacts");return;}
 const old=new Map<string,unknown>(),next=new Map<string,unknown>();
 for(const k of collections){for(const x of parent.candidate[k])old.set(x.ref,x);for(const x of candidate[k])next.set(x.ref,x);}
 const declared=new Map(impacts.map(i=>[i.object,i]));
 if(declared.size!==impacts.length||impacts.some(i=>i.object!=="N"&&!old.has(i.object)))throw Error("invalid impact identity");
 for(const i of impacts)for(const r of i.evidence)if(r.start>=r.end||r.end>(candidate.coverage?.chapters.at(-1)?.range.end??source.text.length))throw Error("invalid impact evidence");
 for(const [ref,before] of old){
  const after=next.get(ref),change=!after?"removed":digest(before)!==digest(after)?"changed":"reviewed";
  if(change!=="reviewed"&&declared.get(ref)?.action!==change)throw Error("undeclared prior object impact: "+ref);
  if(declared.has(ref)&&declared.get(ref)!.action!==change)throw Error("impact action mismatch: "+ref);
 }
 const global=declared.get("N");
 if(!global||global.action==="removed"||global.action!==(digest(parent.candidate.overall)===digest(candidate.overall)?"reviewed":"changed"))throw Error("global conclusion review required");
}
// Trust only receipts from the caller's settled Coordinator dependencies. The
// ledger adapter must verify task/attempt applicability before calling this.
export function validateStageCheckpoint(raw:unknown,plan:ScriptStagePlan,source:ScriptSource,directory:ScriptDirectory,parent:ParentSnapshot|null,settled:StageCheckpoint[],attempt:{taskId:string;attemptId:string;requestSha:string;ordinal:number;taskKey:string;baseConfigSha:string;observedReads?:z.infer<typeof rangeReceipt>[]}){
 const c=stageCheckpointSchema.parse(raw),step=scriptStageSteps(plan).find(x=>x.key===attempt.taskKey);
 if(!step||c.taskKey!==step.key||c.taskId!==attempt.taskId||c.attemptId!==attempt.attemptId||c.requestSha!==attempt.requestSha||c.attemptOrdinal!==attempt.ordinal||c.attemptOrdinal>plan.maxAttemptsPerStage||c.payload.stage!==step.stage||c.skillSha!==plan.skills[step.stage]||c.baseConfigSha!==attempt.baseConfigSha||c.planSha!==scriptStagePlanSha(plan))throw Error("stage attempt binding mismatch");
 if(source.projectId!==plan.projectId||source.canvasId!==plan.canvasId||source.ref!==plan.sourceRef||source.sha256!==plan.sourceSha||digest(directory)!==plan.directorySha||parent?.ref!== (plan.expectedParent??undefined)||parent?.sha256!==(plan.parentSha??undefined))throw Error("stage source or parent mismatch");
 const steps=scriptStageSteps(plan),prior=steps.slice(0,steps.findIndex(s=>s.key===step.key));
 if(settled.length!==prior.length||prior.some(s=>!settled.some(cp=>cp.taskKey===s.key)))throw Error("incomplete preceding stage receipts");
 const byKey=new Map(settled.map(s=>[s.taskKey,s]));
 if(byKey.size!==settled.length||settled.some(s=>s.planSha!==c.planSha))throw Error("foreign or duplicate stage checkpoint");
 const expected=step.dependencies.map(k=>{const s=byKey.get(k);if(!s)throw Error("stage dependency missing");return {taskKey:k,attemptId:s.attemptId,sha256:scriptCheckpointSha(s)};});
 if(digest(c.inputs)!==digest(expected))throw Error("stage dependency receipt mismatch");
 const p=c.payload;
 if(p.stage==="T0"){
  if(p.directorySha!==plan.directorySha||digest(p.targetKeys)!==digest(plan.targetKeys))throw Error("T0 scope mismatch");
 }else if(p.stage==="T1"){
  const ch=directory.chapters.find(x=>x.key===step.chapterKey);
  if(!ch||p.chapterKey!==ch.key||p.draft.chapters.length!==1)throw Error("T1 chapter mismatch");
  const refs=collections.flatMap(k=>p.draft[k].map(x=>x.ref));
  // The host supplies chapter-scoped aliases; no naked temporary global IDs.
  const prefix="New"+ch.key+".";
  if(new Set(refs).size!==refs.length||refs.some(r=>!r.startsWith(prefix)))throw Error("T1 chapter alias namespace mismatch");
  const d=p.draft,chapter=d.chapters[0];
  if(d.scenes.some(s=>s.chapter!==chapter.ref)||digest(chapter.scenes)!==digest(d.scenes.map(s=>s.ref))||[...d.events,...d.reveal].some(x=>!d.scenes.some(s=>s.ref===x.scene)))throw Error("T1 chapter object scope mismatch");
  if(!attempt.observedReads||digest(p.reads.map(r=>rangeReceipt.parse(r)))!==digest(attempt.observedReads.map(r=>rangeReceipt.parse(r))))throw Error("stage actual read receipt mismatch");
  for(const r of p.reads){
   const actual=readScriptRange(source,directory,ch.key,r.start,r.end);
   const {text,...proof}=actual;
   if(digest(rangeReceipt.parse(proof))!==digest(rangeReceipt.parse(r)))throw Error("T1 read receipt mismatch");
  }
  verifySpans(source,ch.start,ch.end,p.reads,p.dispositions);
  validateAnchors(source,p.draft,ch.start,ch.end);
  // Validate chapter-local identities before accepting a durable T1 checkpoint.
  // Explicit cross-chapter targets remain deferred to full T2 validation.
  validateScriptDetails(source,p.draft,false,{prefix,
    externalPrefixes:plan.targetKeys.filter(k=>k!==ch.key).map(k=>"New"+k+"."),
    parentRefs:parent?collections.flatMap(k=>parent.candidate[k].map(o=>o.ref)):[]});
 }else{
  const manifest=stageCoverage(plan,directory,parent,settled,p.candidate);
  // Coverage is derived from actual chapter receipts, not generated by the model.
  if(digest(p.candidate.coverage)!==digest(manifest))throw Error("cumulative coverage mismatch");
  validateScriptCandidate(source,p.candidate,p.stage==="T2"?"integration":"publication");
  checkParentImpact(source,parent,p.candidate,p.impacts);
 }
 return c;
}
