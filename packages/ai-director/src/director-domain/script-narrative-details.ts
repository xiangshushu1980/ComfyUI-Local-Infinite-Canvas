// WAR-174 I1a: embedded, independently addressable narrative evidence.
// Parent object version + stable key identifies a mention/claim/time statement.
import {z} from "zod";
import type {ScriptCandidate,ScriptSource} from "./script-knowledge.js";

const text=z.string().trim().min(1);
const key=z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/);
const objectRef=z.string().regex(/^[A-Za-z][A-Za-z0-9.]*$/);
export const scriptLocalRef=z.object({object:objectRef,key:key.optional()}).strict();
const evidence=z.object({quote:z.string().min(1),start:z.number().int().nonnegative(),end:z.number().int().positive()}).strict();
const modelEvidence=z.object({quote:z.string().min(1),line:z.number().int().positive().optional()}).strict();
const documentMeta=z.object({
 title:text.max(256),method:z.enum(["structure","scene_function","character_arc","perspective","reveal","theme"]),
 scope:z.array(scriptLocalRef).min(1),dependencies:z.array(scriptLocalRef),limitations:text.optional()
}).strict();
export const scriptAnalysisDocument=z.discriminatedUnion("status",[
 documentMeta.extend({status:z.literal("draft"),markdown:text.max(2000000)}),
 documentMeta.extend({status:z.literal("bound"),ref:z.string().regex(/^MD-[1-9][0-9]*@[1-9][0-9]*$/),sha256:z.string().regex(/^[a-f0-9]{64}$/)})
]);
const eventStatus=z.enum(["occurred","reported","hypothetical","inferred","unknown"]);
function details<A extends z.ZodTypeAny>(anchor:A){
 const anchored={key,evidence:z.array(anchor).min(1)};
 const mention=z.object({...anchored,surface:text,category:z.enum(["person","object","place","group","other","unknown"]),role:text.optional()}).strict();
 const perspective=z.object({...anchored,focalizer:scriptLocalRef.optional(),access:text}).strict();
 const claim=z.object({...anchored,proposition:text,attribution:text,mode:z.enum(["assertion","observation","memory","report","plan","condition","inference","unknown"]),polarity:z.enum(["affirm","neg","unknown"]),truthStatus:z.enum(["text-supported","asserted","unresolved","contradicted","inferred"]),contentTime:text.optional()}).strict();
 const time=z.object({...anchored,expression:text,status:z.enum(["known","relative","range","unknown","disputed"]),reference:scriptLocalRef.optional()}).strict();
 const link=z.object({...anchored,target:scriptLocalRef,type:z.enum(["before","same_time","overlap","offset","causal","condition","motif","possible_same","related"]),basis:z.enum(["explicit","inferred","disputed"]),qualifier:text.optional()}).strict();
 return {
   scene:z.object({mentions:z.array(mention),perspectives:z.array(perspective)}).strict(),
   event:z.object({eventKind:z.enum(["action","state","speech","perception","other"]),status:eventStatus,participants:z.array(z.object({mention:scriptLocalRef,role:text}).strict()),claims:z.array(claim),storyTimes:z.array(time),links:z.array(link)}).strict(),
   gap:z.object({type:z.enum(["unknown","conflict","ambiguity","continuity"]),scope:z.array(scriptLocalRef).min(1),impact:z.array(z.enum(["N","W","D"])).min(1),blocking:z.boolean(),status:z.enum(["open","resolved","not_applicable"]),counterEvidence:z.object({evidence:z.array(anchor)}).strict().optional()}).strict(),
   reveal:z.object({information:z.array(scriptLocalRef).min(1),origin:scriptLocalRef.optional(),recipients:z.array(scriptLocalRef),mode:z.enum(["new","repeat","recontextualize","unknown"])}).strict(),
 };
}
export const scriptDetails=details(evidence);
export const scriptModelDetails=details(modelEvidence);
type LocalRef=z.infer<typeof scriptLocalRef>;

// Explicitly typed references only: never rewrite natural-language prose.
export function mapScriptDetailRefs(candidate:ScriptCandidate,map:(ref:string)=>string){
 const rewrite=(r:LocalRef)=>{if(r.object!=="N")r.object=map(r.object);};
 for(const s of candidate.scenes)for(const p of s.details?.perspectives??[])if(p.focalizer)rewrite(p.focalizer);
 for(const e of candidate.events){
   const d=e.details;if(!d)continue;
   for(const p of d.participants)rewrite(p.mention);
   for(const t of d.storyTimes)if(t.reference)rewrite(t.reference);
   for(const l of d.links)rewrite(l.target);
 }
 for(const ch of candidate.chapters)if(ch.functionRef)ch.functionRef=map(ch.functionRef);
 for(const sc of candidate.scenes)if(sc.functionRef)sc.functionRef=map(sc.functionRef);
 for(const g of candidate.gaps)for(const r of g.details?.scope??[])rewrite(r);
 for(const a of candidate.analysis)if(a.document){for(const r of [...a.document.scope,...a.document.dependencies])rewrite(r);}
 for(const r of candidate.reveal){
   const d=r.details;if(!d)continue;
   for(const i of d.information)rewrite(i);
   if(d.origin)rewrite(d.origin);
   for(const x of d.recipients)rewrite(x);
 }
}

export function validateScriptDetails(source:ScriptSource,candidate:Pick<ScriptCandidate,"chapters"|"scenes"|"events"|"reveal"|"gaps"|"analysis"|"coverage">,requireL2=true,chapterScope?:{prefix:string;externalPrefixes:string[];parentRefs:string[]}){
 if(candidate.coverage&&[...candidate.chapters,...candidate.scenes,...candidate.events,...candidate.reveal,...candidate.gaps,...candidate.analysis].some(x=>x.ref==="N"))throw Error("N reserved for work scope");
 const objects=new Set(["N",...[...candidate.chapters,...candidate.scenes,...candidate.events,...candidate.reveal,...candidate.gaps,...candidate.analysis].map(x=>x.ref)]);
 const locals=new Map<string,string>();
 const add=(ref:string,kind:string,entries:{key:string;evidence:{quote:string;start:number;end:number}[]}[])=>{
   for(const item of entries){
     const id=ref+":"+item.key;
     if(locals.has(id))throw Error("duplicate script local key: "+id);
     locals.set(id,kind);
     for(const a of item.evidence)if(a.start>=a.end||a.end>source.text.length||source.text.slice(a.start,a.end)!==a.quote)throw Error("detail source anchor mismatch: "+id);
   }
 };
 for(const s of candidate.scenes){if(s.details){add(s.ref,"mention",s.details.mentions);add(s.ref,"perspective",s.details.perspectives);}}
 for(const e of candidate.events){
   if(!e.details)continue;
   const d=e.details;
   if((d.status==="occurred")!==(e.kind==="fact"))throw Error("event fact/status mismatch: "+e.ref);
   add(e.ref,"claim",d.claims);add(e.ref,"time",d.storyTimes);add(e.ref,"link",d.links);
 }
 const check=(r:LocalRef,kind?:string)=>{
   if(kind&&!r.key)throw Error("script local key required: "+r.object+" (expected "+kind+")");
   if(!objects.has(r.object)){
     if(chapterScope&&!r.object.startsWith(chapterScope.prefix)&&(chapterScope.externalPrefixes.some(p=>r.object.startsWith(p))||chapterScope.parentRefs.includes(r.object)))return;
     throw Error("unknown script detail object: "+r.object);
   }
   if(r.key!==undefined){
     const actual=locals.get(r.object+":"+r.key);
     if(!actual||kind&&actual!==kind)throw Error("invalid script local ref: "+r.object+":"+r.key);
   }else if(kind)throw Error("script local key required: "+r.object);
 };
 for(const s of candidate.scenes)for(const p of s.details?.perspectives??[])if(p.focalizer)check(p.focalizer,"mention");
 for(const e of candidate.events){
   const d=e.details;if(!d)continue;
   for(const p of d.participants)check(p.mention,"mention");
   for(const t of d.storyTimes)if(t.reference)check(t.reference);
   for(const l of d.links)check(l.target);
 }
 for(const g of candidate.gaps){
   if((candidate.coverage||chapterScope)&&!g.details)throw Error("missing gap details: "+g.ref);
   for(const r of g.details?.scope??[])check(r);
   for(const a of g.details?.counterEvidence?.evidence??[])if(a.start>=a.end||a.end>source.text.length||source.text.slice(a.start,a.end)!==a.quote)throw Error("gap counter evidence mismatch");
 }
 for(const a of candidate.analysis){
   if(candidate.coverage&&requireL2&&!a.document)throw Error("missing professional document: "+a.ref);
   if(a.document)for(const r of [...a.document.scope,...a.document.dependencies])check(r);
 }
 const functions=new Set<string>();
 for(const o of [...candidate.chapters,...candidate.scenes]){
   if(!o.functionRef){
     if(candidate.coverage&&requireL2)throw Error("missing chapter/scene function binding: "+o.ref);
     continue;
   }
   const doc=candidate.analysis.find(a=>a.ref===o.functionRef)?.document;
   if(!doc||doc.method!=="scene_function"||!doc.scope.some(r=>r.object===o.ref&&!r.key)||functions.has(o.functionRef))throw Error("invalid chapter/scene function binding: "+o.ref);
   functions.add(o.functionRef);
 }
 if(candidate.coverage||chapterScope){
   if(candidate.scenes.some(s=>!s.details)||candidate.events.some(e=>!e.details||e.causes.length)||candidate.reveal.some(r=>!r.details))throw Error("missing D7 details or legacy causal duplication");
 }
 for(const r of candidate.reveal){
   const d=r.details;if(!d)continue;
   for(const i of d.information)check(i);
   if(d.origin)check(d.origin,"mention");
   for(const x of d.recipients)check(x,"mention");
 }
}
// Legacy D6 facts are intentionally excluded from the strict D7 occurred view.
export function isD7OccurredEvent(event:ScriptCandidate["events"][number]){
 return event.kind==="fact"&&event.details?.status==="occurred"&&event.evidence.length>0;
}
