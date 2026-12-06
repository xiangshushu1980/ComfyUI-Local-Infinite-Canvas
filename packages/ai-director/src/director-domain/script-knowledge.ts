// WAR-170 E1: minimal structured Script candidate contract; no approval implied.
import {z} from "zod";
import {createHash} from "node:crypto";
import {scriptDetails,scriptModelDetails,scriptAnalysisDocument,validateScriptDetails} from "./script-narrative-details.js";
import {scriptCoverageSchema,validateScriptCoverage,coveredThrough} from "./script-coverage.js";
const hash=(text:string)=>createHash("sha256").update(text).digest("hex");

const nonempty = z.string().trim().min(1);
const short = z.string().regex(/^[A-Za-z][A-Za-z0-9.]*$/);
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const anchor = z.object({quote: z.string().min(1), start: z.number().int().nonnegative(), end: z.number().int().positive()}).strict();
const lineage=z.array(short).min(1).optional();
const claim = z.object({ref:short,derivedFrom:lineage, kind:z.enum(["fact","inference","candidate","unknown"]), text:nonempty, evidence:z.array(anchor)}).strict();
const analysis=claim.extend({document:scriptAnalysisDocument.optional()});
const gap=claim.extend({details:scriptDetails.gap.optional()});
const chapter = z.object({ref:short,derivedFrom:lineage,title:nonempty,function:nonempty.optional(),functionRef:short.optional(), scenes:z.array(short).min(1)}).strict();
const scene = z.object({ref:short,derivedFrom:lineage,chapter:short,title:nonempty,location:nonempty,seconds:z.number().positive().optional(),storyTime:nonempty.optional(),eventDuration:nonempty.optional(),narrativeMode:z.enum(["present","memory","reported","hypothetical","unknown"]).optional(),goal:nonempty.optional(),conflict:nonempty.optional(),turn:nonempty.optional(),inState:nonempty.optional(),outState:nonempty.optional(),continuity:nonempty.optional(),functionRef:short.optional(),evidence:z.array(anchor).min(1),details:scriptDetails.scene.optional()}).strict();
const event = claim.extend({scene:short,causes:z.array(short),details:scriptDetails.event.optional()});
const reveal = claim.extend({scene:short,details:scriptDetails.reveal.optional()});
export const scriptSourceSchema = z.object({projectId:nonempty,canvasId:nonempty,ref:z.string().regex(/^S@[1-9][0-9]*$/),text:z.string().min(1),sha256:sha}).strict();
export const scriptCandidateSchema = z.object({
  role:z.literal("script"), domain:z.literal("N"), sourceRef:z.string().regex(/^S@[1-9][0-9]*$/), sourceSha:sha,
  approved:z.literal(false),coverage:scriptCoverageSchema.optional(),
  overall:z.object({story:nonempty,theme:nonempty,arc:nonempty,structure:nonempty,reveal:nonempty}).strict(),
  chapters:z.array(chapter).min(1),scenes:z.array(scene).min(1),events:z.array(event),
  reveal:z.array(reveal),gaps:z.array(gap),analysis:z.array(analysis),
}).strict();
export type ScriptSource = z.infer<typeof scriptSourceSchema>;
export type ScriptCandidate = z.infer<typeof scriptCandidateSchema>;

// Model-facing contract: program supplies source/role/approval metadata.
export const scriptCandidateInput=scriptCandidateSchema.omit({role:true,domain:true,sourceRef:true,sourceSha:true,approved:true});
// The durable contract keeps exact UTF-16 anchors; the model only selects quotations.
export const scriptEvidenceInput=z.object({quote:z.string().min(1),line:z.number().int().positive().optional()});
const modelClaim=claim.extend({evidence:z.array(scriptEvidenceInput)});
const modelGap=gap.extend({evidence:z.array(scriptEvidenceInput),details:scriptModelDetails.gap.optional()});
const modelAnalysis=analysis.extend({evidence:z.array(scriptEvidenceInput)});
const modelScene=scene.omit({seconds:true}).extend({evidence:z.array(scriptEvidenceInput).min(1),details:scriptModelDetails.scene.optional()}).strip();
const modelEvent=event.extend({evidence:z.array(scriptEvidenceInput),details:scriptModelDetails.event.optional()});
const modelReveal=reveal.extend({evidence:z.array(scriptEvidenceInput),details:scriptModelDetails.reveal.optional()});
export const scriptCandidateModelInput=scriptCandidateInput.omit({coverage:true}).extend({
  scenes:z.array(modelScene).min(1),events:z.array(modelEvent),
  reveal:z.array(modelReveal),gaps:z.array(modelGap),analysis:z.array(modelAnalysis)
});
export const scriptCandidatePartInput=scriptCandidateModelInput.partial();
// D6 wire contract remains unchanged until the host activates D7 stages.
const legacyChapter=chapter.omit({functionRef:true}).extend({function:nonempty});
const legacyModelScene=modelScene.omit({details:true,functionRef:true}).extend({goal:nonempty,conflict:nonempty,turn:nonempty,inState:nonempty,outState:nonempty,continuity:nonempty});
const legacyModelEvent=modelEvent.omit({details:true});
const legacyModelReveal=modelReveal.omit({details:true});
export const scriptLegacyCandidatePartInput=scriptCandidateModelInput.extend({
  chapters:z.array(legacyChapter).min(1),scenes:z.array(legacyModelScene).min(1),events:z.array(legacyModelEvent).min(1),
  reveal:z.array(legacyModelReveal),gaps:z.array(modelClaim),analysis:z.array(modelClaim)
}).partial();
export const scriptLegacyPatchModelSchema=z.discriminatedUnion("kind",[
  z.object({kind:z.literal("overall"),changes:scriptCandidateSchema.shape.overall.partial()}).strict(),
  z.object({kind:z.literal("chapter"),ref:short,changes:legacyChapter.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("scene"),ref:short,changes:legacyModelScene.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("event"),ref:short,changes:legacyModelEvent.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("reveal"),ref:short,changes:legacyModelReveal.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("gap"),ref:short,changes:modelClaim.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("analysis"),ref:short,changes:modelClaim.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("add"),object:z.discriminatedUnion("kind",[
    z.object({kind:z.literal("chapter"),value:legacyChapter}).strict(),
    z.object({kind:z.literal("scene"),value:legacyModelScene}).strict(),
    z.object({kind:z.literal("event"),value:legacyModelEvent}).strict(),
    z.object({kind:z.literal("reveal"),value:legacyModelReveal}).strict(),
    z.object({kind:z.literal("gap"),value:modelClaim}).strict(),
    z.object({kind:z.literal("analysis"),value:modelClaim}).strict(),
  ])}).strict(),
  z.object({kind:z.literal("remove"),collection:z.enum(["chapter","scene","event","reveal","gap","analysis"]),ref:short}).strict(),
  z.object({kind:z.literal("chapter_order"),refs:z.array(short).min(1)}).strict(),

]);
export type ScriptDraft=Partial<z.infer<typeof scriptCandidateInput>>;
export function resolveScriptEvidence(source:ScriptSource,input:z.infer<typeof scriptEvidenceInput>,path:string){
  const matches:number[]=[];
  for(let at=source.text.indexOf(input.quote);at>=0;at=source.text.indexOf(input.quote,at+1))matches.push(at);
  const lineAt=(at:number)=>source.text.slice(0,at).split("\n").length;
  const candidates=input.line===undefined?matches:matches.filter(at=>lineAt(at)===input.line);
  if(candidates.length!==1)throw Error(path+": "+(candidates.length?"AMBIGUOUS_QUOTE":"QUOTE_NOT_FOUND")+(matches.length?" candidate lines "+matches.slice(0,12).map(lineAt).join(","):""));
  return {quote:input.quote,start:candidates[0],end:candidates[0]+input.quote.length};
}
function normalizeEvidence(source:ScriptSource,object:unknown,path:string){
  const walk=(value:unknown,p:string):unknown=>{
    if(Array.isArray(value))return value.map((x,i)=>walk(x,p+"."+i));
    if(value===null||typeof value!=="object")return value;
    return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,k==="evidence"&&Array.isArray(v)?v.map((a,i)=>resolveScriptEvidence(source,scriptEvidenceInput.parse(a),p+".evidence."+i)):walk(v,p+"."+k)]));
  };
  return walk(object,path);
}
export function mergeScriptDraft(source:ScriptSource,previous:ScriptDraft|undefined,input:unknown):ScriptDraft{
  const part=scriptCandidatePartInput.parse(input);
  const draft=structuredClone(previous??{});
  if(part.overall)draft.overall=part.overall;
  const keys=["chapters","scenes","events","reveal","gaps","analysis"] as const;
  for(const key of keys){
    const entries=part[key];if(!entries)continue;
    const map=new Map((draft[key]??[]).map(x=>[x.ref,x]));
    const seen=new Set<string>();
    for(const entry of entries){
      if(seen.has(entry.ref))throw Error(key+"."+entry.ref+": duplicate reference");
      seen.add(entry.ref);
      const value="evidence" in entry?normalizeEvidence(source,entry,key+"."+entry.ref):entry;
      if("kind" in entry&&entry.kind==="fact"&&"evidence" in entry&&!entry.evidence.length)throw Error(key+"."+entry.ref+": fact requires source evidence");
      map.set(entry.ref,value as never);
    }
    // Preserve existing insertion order, replacing only submitted objects.
    Object.assign(draft,{[key]:[...map.values()]});
  }
  return scriptCandidateInput.partial().parse(draft);
}
export function removeScriptDraftRefs(previous:ScriptDraft,refs:string[]):ScriptDraft{
  const draft=structuredClone(previous);
  for(const ref of new Set(refs)){
    let found=0;
    for(const key of ["chapters","scenes","events","reveal","gaps","analysis"] as const){
      const items=draft[key];if(!items)continue;
      const next=items.filter(x=>x.ref!==ref);found+=items.length-next.length;
      Object.assign(draft,{[key]:next});
    }
    if(found!==1)throw Error("removeRefs."+ref+": unknown or ambiguous draft reference");
  }
  return draft;
}
export function finalizeScriptDraft(source:ScriptSource,draft:ScriptDraft){
  const full=scriptCandidateInput.parse(draft);
  const order=full.chapters.flatMap(ch=>ch.scenes);
  const byRef=new Map(full.scenes.map(sc=>[sc.ref,sc]));
  if(order.length!==full.scenes.length||new Set(order).size!==order.length||order.some(ref=>!byRef.has(ref)))throw Error("chapter scene order mismatch");
  full.scenes=order.map(ref=>byRef.get(ref)!);
  return validateScriptCandidate(source,{...full,role:"script",domain:"N",sourceRef:source.ref,sourceSha:source.sha256,approved:false});
}
export function bindScriptCandidate(source:ScriptSource,input:unknown){
  return finalizeScriptDraft(source,mergeScriptDraft(source,undefined,input));
}
export function scriptDraftDirectory(draft:ScriptDraft){
  return {overall:!!draft.overall,...Object.fromEntries((["chapters","scenes","events","reveal","gaps","analysis"] as const).map(k=>[k,draft[k]?.map(x=>x.ref)??null]))};
}
export const scriptPatchSchema=z.discriminatedUnion("kind",[
  z.object({kind:z.literal("overall"),changes:scriptCandidateSchema.shape.overall.partial()}).strict(),
  z.object({kind:z.literal("chapter"),ref:short,changes:chapter.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("scene"),ref:short,changes:scene.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("event"),ref:short,changes:event.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("reveal"),ref:short,changes:reveal.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("gap"),ref:short,changes:gap.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("analysis"),ref:short,changes:analysis.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("add"),object:z.discriminatedUnion("kind",[
    z.object({kind:z.literal("chapter"),value:chapter}).strict(),
    z.object({kind:z.literal("scene"),value:scene}).strict(),
    z.object({kind:z.literal("event"),value:event}).strict(),
    z.object({kind:z.literal("reveal"),value:reveal}).strict(),
    z.object({kind:z.literal("gap"),value:gap}).strict(),
    z.object({kind:z.literal("analysis"),value:analysis}).strict(),
  ])}).strict(),
  z.object({kind:z.literal("remove"),collection:z.enum(["chapter","scene","event","reveal","gap","analysis"]),ref:short}).strict(),
  z.object({kind:z.literal("chapter_order"),refs:z.array(short).min(1)}).strict(),

]);
export const scriptPatchModelSchema=z.discriminatedUnion("kind",[
  z.object({kind:z.literal("overall"),changes:scriptCandidateSchema.shape.overall.partial()}).strict(),
  z.object({kind:z.literal("chapter"),ref:short,changes:chapter.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("scene"),ref:short,changes:modelScene.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("event"),ref:short,changes:modelEvent.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("reveal"),ref:short,changes:modelReveal.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("gap"),ref:short,changes:modelGap.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("analysis"),ref:short,changes:modelAnalysis.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("add"),object:z.discriminatedUnion("kind",[
    z.object({kind:z.literal("chapter"),value:chapter}).strict(),
    z.object({kind:z.literal("scene"),value:modelScene}).strict(),
    z.object({kind:z.literal("event"),value:modelEvent}).strict(),
    z.object({kind:z.literal("reveal"),value:modelReveal}).strict(),
    z.object({kind:z.literal("gap"),value:modelGap}).strict(),
    z.object({kind:z.literal("analysis"),value:modelAnalysis}).strict(),
  ])}).strict(),
  z.object({kind:z.literal("remove"),collection:z.enum(["chapter","scene","event","reveal","gap","analysis"]),ref:short}).strict(),
  z.object({kind:z.literal("chapter_order"),refs:z.array(short).min(1)}).strict(),

]);
export function resolveScriptPatches(source:ScriptSource,raw:unknown){
  return z.array(scriptPatchModelSchema).parse(raw).map((p,i)=>{
    if(p.kind==="add"&&"evidence" in p.object.value)return {...p,object:{...p.object,value:normalizeEvidence(source,p.object.value,"patches."+i)}};
    if("changes" in p&&("evidence" in p.changes||"details" in p.changes))return {...p,changes:normalizeEvidence(source,p.changes,"patches."+i)};
    return p;
  });
}
const collections={chapter:"chapters",scene:"scenes",event:"events",reveal:"reveal",gap:"gaps",analysis:"analysis"} as const;
export function applyScriptPatch(source:ScriptSource,base:unknown,raw:unknown){
  const c=structuredClone(validateScriptCandidate(source,base));
  const patches=z.array(scriptPatchSchema).min(1).max(50).parse(raw);
  const seen=new Set<string>();
  for(const p of patches){
    if(p.kind==="add"){
      const {kind,value}=p.object;
      if(!/^New[A-Za-z0-9.]+$/.test(value.ref))throw Error("new object requires New alias");
      if(Object.values(collections).some(key=>c[key].some(o=>o.ref===value.ref)))throw Error("duplicate new object");
      // All final references and evidence are validated below, so a batch may
      // add a scene and update its chapter or events in either order.
      (c[collections[kind]] as {ref:string}[]).push(value);
      continue;
    }
    if(p.kind==="remove"){
      const id=p.collection+":"+p.ref;
      if(seen.has(id))throw Error("duplicate patch");
      seen.add(id);
      const list=c[collections[p.collection]];
      const i=list.findIndex(o=>o.ref===p.ref);
      if(i<0)throw Error("unknown removed object");
      list.splice(i,1);
      continue;
    }
    if(p.kind==="chapter_order"){
      if(seen.has("chapter_order")||p.refs.length!==c.chapters.length||new Set(p.refs).size!==p.refs.length)throw Error("invalid chapter order");
      seen.add("chapter_order");
      const byRef=new Map(c.chapters.map(ch=>[ch.ref,ch]));
      c.chapters=p.refs.map(ref=>{const ch=byRef.get(ref);if(!ch)throw Error("unknown chapter order ref");return ch;});
      continue;
    }
    const id=p.kind==="overall"?"overall":p.kind+":"+p.ref;
    if(seen.has(id)||!Object.keys(p.changes).length)throw Error("duplicate or empty patch");
    seen.add(id);
    const target=p.kind==="overall"?c.overall:c[collections[p.kind]].find(o=>o.ref===p.ref);
    if(!target)throw Error("unknown patch object");
    Object.assign(target,p.changes);
    if(p.kind==="chapter"&&p.changes.functionRef)delete (target as ScriptCandidate["chapters"][number]).function;
    if(p.kind==="scene"&&p.changes.functionRef)for(const field of ["goal","conflict","turn","inState","outState","continuity"] as const)delete (target as ScriptCandidate["scenes"][number])[field];
  }
  // Order derives from chapter membership, not the mutable array index.
  const byScene=new Map(c.scenes.map(sc=>[sc.ref,sc]));
  const order=c.chapters.flatMap(ch=>ch.scenes);
  if(order.length!==c.scenes.length||new Set(order).size!==order.length||order.some(ref=>!byScene.has(ref)))throw Error("chapter scene order mismatch");
  c.scenes=order.map(ref=>byScene.get(ref)!);
  return validateScriptCandidate(source,c);
}
export function scriptObjectView(c:ScriptCandidate,ref:string){
  if(ref==="overall")return c.coverage?{...c.overall,sourceLength:c.coverage.sourceLength,coveredThrough:coveredThrough(c.coverage)}:c.overall;
  if(ref==="directory")return {
    chapters:c.chapters.map(({ref,title,scenes})=>({ref,title,scenes})),
    scenes:c.scenes.map(({ref,title,chapter})=>({ref,title,chapter})),
    events:c.events.map(({ref,scene})=>({ref,scene})),
    reveal:c.reveal.map(({ref,scene})=>({ref,scene})),
    gaps:c.gaps.map(({ref})=>({ref})),analysis:c.analysis.map(({ref})=>({ref}))
  };
  for(const kind of Object.keys(collections) as (keyof typeof collections)[]){
    const object=c[collections[kind]].find(x=>x.ref===ref);
    if(object)return {kind,object,...(kind==="chapter"&&c.coverage?{sourceRange:c.coverage.chapters.find(ch=>ch.ref===ref)?.range}:{} )};
  }
  return null;
}
// Offsets are UTF-16 code units, identical to JS substring semantics.
export function scriptSource(projectId:string,canvasId:string,text:string,ref="S@1"):ScriptSource {
  return scriptSourceSchema.parse({projectId,canvasId,ref,text,sha256:hash(text)});
}
export function validateScriptCandidate(source:ScriptSource,raw:unknown,mode:"publication"|"integration"="publication"):ScriptCandidate {
  const s=scriptSourceSchema.parse(source);
  if(s.sha256!==hash(s.text))throw Error("source integrity mismatch");
  const c=scriptCandidateSchema.parse(raw);
  if(c.sourceSha!==s.sha256||c.sourceRef!==s.ref)throw Error("stale source");
  const refs=new Set<string>();
  for(const x of [...c.chapters,...c.scenes,...c.events,...c.reveal,...c.gaps,...c.analysis]){
    if(refs.has(x.ref))throw Error("duplicate knowledge ref");
    refs.add(x.ref);
  }
  const chapters=new Map(c.chapters.map(x=>[x.ref,x]));
  const scenes=new Map(c.scenes.map(x=>[x.ref,x]));
  const events=new Set(c.events.map(x=>x.ref));
  const order=c.chapters.flatMap(x=>x.scenes);
  if(order.length!==c.scenes.length||new Set(order).size!==order.length||order.some((ref,i)=>c.scenes[i]?.ref!==ref))throw Error("chapter scene order mismatch");
  for(const ch of c.chapters)if(ch.functionRef?ch.function!==undefined:mode==="publication"&&!ch.function)throw Error("chapter function requires one authority");
  for(const sc of c.scenes){
    const fields=[sc.goal,sc.conflict,sc.turn,sc.inState,sc.outState,sc.continuity];
    if(sc.functionRef?fields.some(x=>x!==undefined):mode==="publication"&&fields.some(x=>!x))throw Error("scene function requires one authority");
  }
  for(const ch of c.chapters)for(const ref of ch.scenes)if(scenes.get(ref)?.chapter!==ch.ref)throw Error("chapter scene mismatch");
  for(const sc of c.scenes)if(!chapters.has(sc.chapter))throw Error("unknown chapter");
  for(const x of [...c.events,...c.reveal])if(!scenes.has(x.scene))throw Error("unknown scene");
  for(const e of c.events)if(e.causes.some(r=>r===e.ref||!events.has(r)))throw Error("invalid causal ref");
  for(const x of [...c.scenes,...c.events,...c.reveal,...c.gaps,...c.analysis]){
    if("kind" in x&&x.kind==="fact"&&!x.evidence.length)throw Error("fact requires source evidence");
    for(const a of x.evidence)if(a.start>=a.end||a.end>s.text.length||s.text.slice(a.start,a.end)!==a.quote)throw Error("source anchor mismatch");
  }
  if(!c.coverage&&!c.events.length)throw Error("legacy script requires an event");
  validateScriptDetails(s,c,mode==="publication");
  validateScriptCoverage(s,c);
  return c;
}

/** Only method and output shape; source content comes from the scoped source tool. */
export function scriptAnalysisPrompt(_sourceSha:string){
  return [
    "使用宿主已直接载入的 Script Skill 与冻结 S@1。已有同版本原文时直接复用上下文；缺失时调用 script_source。仅依据原文自主分析，不注入冻结示例答案。",
    "首次任务独立分析；后续任务自动接续当前专业会话，根据本次要求继续工作，不重复已完成的工作。",
    "直接分析小说原文。用 script_candidate_stage 分批暂存 N：可先 overall/chapters；之后每批只提交1–2个场次及其事件，分批补充 reveal/gaps/analysis。不要在一个工具调用中写全部场次或所有详细事件；空集合明确提交 []。每批 finalize=false；最后 finalize=true 完整校验。仅 events/reveal/gaps/analysis 使用 kind/text/evidence；事实必须有逐字 quote；重复时提供从1开始的原文行号 line，程序计算偏移。校验错误按返回路径局部修正。",
    "身份及原文版本由程序补全。章场按叙述顺序，另用 storyTime 描述故事时序、eventDuration 描述事件持续时间，未知填未知；不要估计影视播放时长。narrativeMode 区分当前、回忆、转述、假设；首次分析可使用 C1/S1/E1 等任意合法短别名，跨批稳定且全局唯一，程序分配正式短号；首次不得填写 derivedFrom；后续版本先读取当前 N，保留同一章节/场次的既有引用（不是顺序号），新增对象使用本次提交临时别名 NewC1、NewS1、NewE1 等（New 开头、批内唯一），程序原子分配正式整数短号；移除对象不回收引用；不要因为改标题、顺序或局部修订重新编号。causes 仅引用已有事件；未知不得冒充事实。工具回执只表示暂存，不代表保存成功。",
    "工具完成后以自然语言简洁汇报分析重点及系统给出的保存状态；不要把候选 JSON 放进聊天正文，也不要声称工具未确认的版本已保存。"
  ].join("\n");
}
