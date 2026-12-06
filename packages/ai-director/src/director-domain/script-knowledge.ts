// WAR-170 E1: minimal structured Script candidate contract; no approval implied.
import {z} from "zod";
import {createHash} from "node:crypto";
const hash=(text:string)=>createHash("sha256").update(text).digest("hex");

const nonempty = z.string().trim().min(1);
const short = z.string().regex(/^[A-Za-z][A-Za-z0-9.]*$/);
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const anchor = z.object({quote: z.string().min(1), start: z.number().int().nonnegative(), end: z.number().int().positive()}).strict();
const lineage=z.array(short).min(1).optional();
const claim = z.object({ref:short,derivedFrom:lineage, kind:z.enum(["fact","inference","candidate","unknown"]), text:nonempty, evidence:z.array(anchor)}).strict();
const chapter = z.object({ref:short,derivedFrom:lineage,title:nonempty,function:nonempty, scenes:z.array(short).min(1)}).strict();
const scene = z.object({ref:short,derivedFrom:lineage,chapter:short,title:nonempty,location:nonempty,seconds:z.number().positive(),goal:nonempty,conflict:nonempty,turn:nonempty,inState:nonempty,outState:nonempty,continuity:nonempty,evidence:z.array(anchor).min(1)}).strict();
const event = claim.extend({scene:short,causes:z.array(short)});
const reveal = claim.extend({scene:short});
export const scriptSourceSchema = z.object({projectId:nonempty,canvasId:nonempty,ref:z.literal("S@1"),text:z.string().min(1),sha256:sha}).strict();
export const scriptCandidateSchema = z.object({
  role:z.literal("script"), domain:z.literal("N"), sourceRef:z.literal("S@1"), sourceSha:sha,
  approved:z.literal(false),
  overall:z.object({story:nonempty,theme:nonempty,arc:nonempty,structure:nonempty,reveal:nonempty}).strict(),
  chapters:z.array(chapter).min(1),scenes:z.array(scene).min(1),events:z.array(event).min(1),
  reveal:z.array(reveal),gaps:z.array(claim),analysis:z.array(claim),
}).strict();
export type ScriptSource = z.infer<typeof scriptSourceSchema>;
export type ScriptCandidate = z.infer<typeof scriptCandidateSchema>;

// Model-facing contract: program supplies source/role/approval metadata.
export const scriptCandidateInput=scriptCandidateSchema.omit({role:true,domain:true,sourceRef:true,sourceSha:true,approved:true});
export function bindScriptCandidate(source:ScriptSource,input:unknown){
  return validateScriptCandidate(source,{...scriptCandidateInput.parse(input),role:"script",domain:"N",sourceRef:"S@1",sourceSha:source.sha256,approved:false});
}
export const scriptPatchSchema=z.discriminatedUnion("kind",[
  z.object({kind:z.literal("overall"),changes:scriptCandidateSchema.shape.overall.partial()}).strict(),
  z.object({kind:z.literal("chapter"),ref:short,changes:chapter.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("scene"),ref:short,changes:scene.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("event"),ref:short,changes:event.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("reveal"),ref:short,changes:reveal.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("gap"),ref:short,changes:claim.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("analysis"),ref:short,changes:claim.omit({ref:true,derivedFrom:true}).partial()}).strict(),
  z.object({kind:z.literal("add"),object:z.discriminatedUnion("kind",[
    z.object({kind:z.literal("chapter"),value:chapter}).strict(),
    z.object({kind:z.literal("scene"),value:scene}).strict(),
    z.object({kind:z.literal("event"),value:event}).strict(),
    z.object({kind:z.literal("reveal"),value:reveal}).strict(),
    z.object({kind:z.literal("gap"),value:claim}).strict(),
    z.object({kind:z.literal("analysis"),value:claim}).strict(),
  ])}).strict(),
  z.object({kind:z.literal("remove"),collection:z.enum(["chapter","scene","event","reveal","gap","analysis"]),ref:short}).strict(),
  z.object({kind:z.literal("chapter_order"),refs:z.array(short).min(1)}).strict(),

]);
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
  }
  // Order derives from chapter membership, not the mutable array index.
  const byScene=new Map(c.scenes.map(sc=>[sc.ref,sc]));
  const order=c.chapters.flatMap(ch=>ch.scenes);
  if(order.length!==c.scenes.length||new Set(order).size!==order.length||order.some(ref=>!byScene.has(ref)))throw Error("chapter scene order mismatch");
  c.scenes=order.map(ref=>byScene.get(ref)!);
  return validateScriptCandidate(source,c);
}
export function scriptObjectView(c:ScriptCandidate,ref:string){
  if(ref==="overall")return c.overall;
  if(ref==="directory")return {
    chapters:c.chapters.map(({ref,title,scenes})=>({ref,title,scenes})),
    scenes:c.scenes.map(({ref,title,chapter})=>({ref,title,chapter})),
    events:c.events.map(({ref,scene})=>({ref,scene})),
    reveal:c.reveal.map(({ref,scene})=>({ref,scene})),
    gaps:c.gaps.map(({ref})=>({ref})),analysis:c.analysis.map(({ref})=>({ref}))
  };
  for(const kind of Object.keys(collections) as (keyof typeof collections)[]){
    const object=c[collections[kind]].find(x=>x.ref===ref);
    if(object)return {kind,object};
  }
  return null;
}
// Offsets are UTF-16 code units, identical to JS substring semantics.
export function scriptSource(projectId:string,canvasId:string,text:string):ScriptSource {
  return scriptSourceSchema.parse({projectId,canvasId,ref:"S@1",text,sha256:hash(text)});
}
export function validateScriptCandidate(source:ScriptSource,raw:unknown):ScriptCandidate {
  const s=scriptSourceSchema.parse(source);
  if(s.sha256!==hash(s.text))throw Error("source integrity mismatch");
  const c=scriptCandidateSchema.parse(raw);
  if(c.sourceSha!==s.sha256)throw Error("stale source");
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
  for(const ch of c.chapters)for(const ref of ch.scenes)if(scenes.get(ref)?.chapter!==ch.ref)throw Error("chapter scene mismatch");
  for(const sc of c.scenes)if(!chapters.has(sc.chapter))throw Error("unknown chapter");
  for(const x of [...c.events,...c.reveal])if(!scenes.has(x.scene))throw Error("unknown scene");
  for(const e of c.events)if(e.causes.some(r=>r===e.ref||!events.has(r)))throw Error("invalid causal ref");
  for(const x of [...c.scenes,...c.events,...c.reveal,...c.gaps,...c.analysis]){
    if("kind" in x&&x.kind==="fact"&&!x.evidence.length)throw Error("fact requires source evidence");
    for(const a of x.evidence)if(a.start>=a.end||a.end>s.text.length||s.text.slice(a.start,a.end)!==a.quote)throw Error("source anchor mismatch");
  }
  return c;
}

/** Only method and output shape; source content comes from the scoped source tool. */
export function scriptAnalysisPrompt(_sourceSha:string){
  return [
    "使用宿主已直接载入的 Script Skill 与冻结 S@1。已有同版本原文时直接复用上下文；缺失时调用 script_source。仅依据原文自主分析，不注入冻结示例答案。",
    "首次任务独立分析；后续任务自动接续当前专业会话，根据本次要求继续工作，不重复已完成的工作。",
    "根据当前用户任务完成分析后，必须调用 script_candidate_stage 提交完整 N 候选。字段按工具 schema 提供；使用章节、场次、事件、揭示、缺口及分析数组。仅 events/reveal/gaps/analysis 使用 kind/text/evidence；事实必须有原文证据。证据 quote/start/end 必须逐字复制 script_source 的原文及 UTF-16 偏移。",
    "身份及原文版本由程序补全。章节与场次按原文顺序，时长按原文，引用全局唯一；后续版本先读取当前 N，保留同一章节/场次的既有引用（不是顺序号），新增对象使用本次提交临时别名 NewC1、NewS1、NewE1 等（New 开头、批内唯一），程序原子分配正式整数短号；移除对象不回收引用；不要因为改标题、顺序或局部修订重新编号。causes 仅引用已有事件；未知不得冒充事实。工具回执只表示暂存，不代表保存成功。",
    "工具完成后以自然语言简洁汇报分析重点及系统给出的保存状态；不要把候选 JSON 放进聊天正文，也不要声称工具未确认的版本已保存。"
  ].join("\n");
}
