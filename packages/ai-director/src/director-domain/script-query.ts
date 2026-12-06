// WAR-174 I4: read-only, snapshot-pinned narrative consumption.
import {z} from "zod";
import {isD7OccurredEvent} from "./script-narrative-details.js";
import type {ScriptCandidate,ScriptSource} from "./script-knowledge.js";
import type {ScriptObjectRevision} from "./script-object-revisions.js";
const range=z.object({start:z.number().int().nonnegative(),end:z.number().int().positive()}).strict().refine(r=>r.end>r.start);
export const scriptQueryInput=z.object({
 snapshotRef:z.string().regex(/^N@[1-9][0-9]*$/).optional(),
 view:z.enum(["events","claims","mentions","timeline","relations","reveal","gaps","documents"]),
 scope:range.optional(),scene:z.string().min(1).optional(),
 mentions:z.array(z.string().trim().min(1)).max(20).optional(),
 match:z.enum(["and","or"]).default("and"),
 eventStatus:z.enum(["occurred","reported","hypothetical","inferred","unknown","all"]).default("occurred"),
 offset:z.number().int().nonnegative().default(0),limit:z.number().int().min(1).max(100).default(20)
}).strict();
export type ScriptQuery=z.infer<typeof scriptQueryInput>;
type Anchor={start:number;end:number;quote:string};
type Local={object:string;key?:string};
export function queryScriptSnapshot(
 snapshot:{ref:string;sha256:string;candidate:ScriptCandidate}|null,
 source:ScriptSource,head:ScriptSource,revisions:ScriptObjectRevision[],raw:unknown
){
 const q=scriptQueryInput.parse(raw),c=snapshot?.candidate;
 if(q.snapshotRef&&snapshot?.ref!==q.snapshotRef)throw Error("script snapshot not found");
 if(c&&(c.sourceRef!==source.ref||c.sourceSha!==source.sha256))throw Error("query source mismatch");
 const through=c?.coverage?.chapters.at(-1)?.range.end??(c?source.text.length:0);
 // Only an immutable prefix may be compared with a newer source.
 const currentPrefix=head.text.startsWith(source.text);
 const scope=q.scope??{start:0,end:q.snapshotRef?source.text.length:head.text.length};
 const domainLength=Math.max(source.text.length,currentPrefix?head.text.length:0);
 if(scope.end>domainLength)throw Error("query scope outside source");
 const coverage={status:!c?"not_analyzed":!c.coverage?"legacy":scope.start>=through?"not_analyzed":scope.end>through?"partially_analyzed":"analyzed",
  publishedThrough:through,sourceLength:source.text.length,currentSourceLength:head.text.length,
  currentSourceRef:head.ref,currentSourceSha:head.sha256,sourceMatchesHead:source.sha256===head.sha256,verifiedPrefix:currentPrefix,
  chapters:c?.coverage?.chapters??[]};
 const versions=new Map(revisions.filter(r=>r.status==="present").map(r=>[r.objectRef,r.ref]));
 const exact=(r:Local)=>({object:r.object,version:versions.get(r.object)??null,...(r.key?{key:r.key}:{})});
 const within=(a:Anchor[])=>a.some(x=>x.start<scope.end&&x.end>scope.start);
 const scenes=c?.scenes??[],events=c?.events??[];
 const mention=(r:Local)=>scenes.find(s=>s.ref===r.object)?.details?.mentions.find(m=>m.key===r.key);
 const names=(arr:string[])=>{const terms=q.mentions??[];return !terms.length||(q.match==="and"?terms.every(t=>arr.includes(t)):terms.some(t=>arr.includes(t)));};
 const sceneMatch=(s:string)=>!q.scene||q.scene===s;
 const eligible=(e:typeof events[number])=>q.eventStatus==="all"||(q.eventStatus==="occurred"?isD7OccurredEvent(e):e.details?.status===q.eventStatus);
 const eventMatch=(e:typeof events[number])=>sceneMatch(e.scene)&&names((e.details?.participants??[]).map(p=>mention(p.mention)?.surface??""));
 const eventRow=(e:typeof events[number])=>({ref:exact({object:e.ref}),scene:exact({object:e.scene}),text:e.text,kind:e.kind,
  status:e.details?.status??"legacy",occurred:isD7OccurredEvent(e),evidence:e.evidence,
  participants:e.details?.participants.map(p=>({...p,mention:exact(p.mention),surface:mention(p.mention)?.surface}))??[]});
 let rows:unknown[]=[];
 if(q.view==="events")rows=events.filter(e=>eligible(e)&&eventMatch(e)&&within(e.evidence)).map(eventRow);
 if(q.view==="claims")rows=events.filter(eventMatch).flatMap(e=>(e.details?.claims??[]).filter(x=>within(x.evidence)).map(x=>({...x,ref:exact({object:e.ref,key:x.key}),event:eventRow(e),contentTime:x.contentTime??null,speechTimes:e.details?.storyTimes??[]})));
 if(q.view==="mentions")rows=scenes.filter(s=>sceneMatch(s.ref)&&names((s.details?.mentions??[]).filter(m=>within(m.evidence)).map(m=>m.surface))).flatMap(s=>(s.details?.mentions??[]).filter(m=>within(m.evidence)&&(!q.mentions?.length||q.mentions.includes(m.surface))).map(m=>({...m,ref:exact({object:s.ref,key:m.key})})));
 if(q.view==="timeline")rows=events.filter(e=>eligible(e)&&eventMatch(e)&&within(e.evidence)).map(e=>({...eventRow(e),times:(e.details?.storyTimes??[]).map(t=>({...t,ref:exact({object:e.ref,key:t.key}),reference:t.reference?exact(t.reference):null})),ordering:"source_order_not_story_chronology"})).sort((a,b)=>Math.min(...a.evidence.map(x=>x.start))-Math.min(...b.evidence.map(x=>x.start)));
 if(q.view==="relations"||q.view==="timeline"){
  const temporal=new Set(["before","same_time","overlap","offset"]);
  const links=events.filter(e=>eventMatch(e)&&eligible(e)).flatMap(e=>(e.details?.links??[]).filter(l=>within(l.evidence)&&(q.view!=="timeline"||temporal.has(l.type))).map(l=>{
   const target=events.find(x=>x.ref===l.target.object);
   return {...l,ref:exact({object:e.ref,key:l.key}),from:exact({object:e.ref}),target:exact(l.target),
    confirmed:temporal.has(l.type)&&l.basis==="explicit"&&isD7OccurredEvent(e)&&!!target&&isD7OccurredEvent(target)};
  }));
  if(q.view==="relations")rows=links;
  else rows=[...rows.map(row=>({kind:"event",row})),...links.map(row=>({kind:"constraint",row}))];
 }
 if(q.view==="reveal")rows=(c?.reveal??[]).filter(r=>sceneMatch(r.scene)&&within(r.evidence)&&names((scenes.find(s=>s.ref===r.scene)?.details?.mentions??[]).map(m=>m.surface))).sort((a,b)=>(a.evidence[0]?.start??Infinity)-(b.evidence[0]?.start??Infinity)).map(r=>({...r,ref:exact({object:r.ref}),scene:exact({object:r.scene}),details:r.details&&{...r.details,information:r.details.information.map(exact),origin:r.details.origin?exact(r.details.origin):null,recipients:r.details.recipients.map(exact)},perspectives:scenes.find(s=>s.ref===r.scene)?.details?.perspectives??[]}));
 if(q.view==="gaps")rows=(c?.gaps??[]).filter(g=>within(g.evidence)||(!g.evidence.length&&!q.scope)).map(g=>({...g,ref:exact({object:g.ref}),details:g.details&&{...g.details,scope:g.details.scope.map(exact)}}));
 if(q.view==="documents")rows=(c?.analysis??[]).filter(a=>a.document?.status==="bound"&&(!q.scope||within(a.evidence))&&(!q.scene||a.document.scope.some(r=>r.object===q.scene))).map(a=>({ref:exact({object:a.ref}),document:a.document}));
 const total=rows.length;
 return {snapshotRef:snapshot?.ref??null,snapshotSha:snapshot?.sha256??null,sourceRef:source.ref,sourceSha:source.sha256,coverage,
  query:q,total,offset:q.offset,nextOffset:q.offset+q.limit<total?q.offset+q.limit:null,
  resultStatus:total?(q.offset>=total?"page_out_of_range":"matches"):coverage.status==="not_analyzed"||coverage.status==="partially_analyzed"?"not_analyzed":coverage.status==="legacy"?"legacy_unverified":"no_matches",
  rows:rows.slice(q.offset,q.offset+q.limit)};
}
