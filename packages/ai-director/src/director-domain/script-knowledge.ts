// WAR-170 E1: minimal structured Script candidate contract; no approval implied.
import {z} from "zod";
import {createHash} from "node:crypto";
const hash=(text:string)=>createHash("sha256").update(text).digest("hex");

const nonempty = z.string().trim().min(1);
const short = z.string().regex(/^[A-Za-z][A-Za-z0-9.]*$/);
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const anchor = z.object({quote: z.string().min(1), start: z.number().int().nonnegative(), end: z.number().int().positive()}).strict();
const claim = z.object({ref:short, kind:z.enum(["fact","inference","candidate","unknown"]), text:nonempty, evidence:z.array(anchor)}).strict();
const chapter = z.object({ref:short,title:nonempty,function:nonempty, scenes:z.array(short).min(1)}).strict();
const scene = z.object({ref:short,chapter:short,title:nonempty,location:nonempty,seconds:z.number().positive(),goal:nonempty,conflict:nonempty,turn:nonempty,inState:nonempty,outState:nonempty,continuity:nonempty,evidence:z.array(anchor).min(1)}).strict();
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
export function scriptAnalysisPrompt(sourceSha:string){
  return `先调用 script_skill 读取专业方法，再调用 script_source 读取 S@1（SHA256: ${sourceSha}）。仅依据原文自主进行剧本分析，不注入既有示例答案。返回一个严格 JSON 对象，不使用 Markdown 代码围栏。字段：role="script",domain="N",sourceRef="S@1",sourceSha="${sourceSha}",approved=false；overall={story,theme,arc,structure,reveal}；chapters=[{ref,title,function,scenes:[场次ref]}]；scenes=[{ref,chapter,title,location,seconds,goal,conflict,turn,inState,outState,continuity,evidence}]；events=[{ref,kind,text,scene,causes:[事件ref],evidence}]；reveal=[{ref,kind,text,scene,evidence}]；gaps 和 analysis=[{ref,kind,text,evidence}]。kind 只能为 fact/inference/candidate/unknown。每条 evidence 为 {quote,start,end}，使用 script_source 返回的行全文和起止 UTF-16 偏移，必须完全匹配。事实必须有原文证据；候选和未知不要冒充事实。稳定且不重复的短引用，章节与场次按原文顺序，causes 仅引用已有事件；详细写出依据、因果、揭示与缺口。`;
}
