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
  return [
    "使用当前专业会话中的 Script Skill 与 S@1（SHA256: "+sourceSha+"）。已读取且版本匹配时直接复用上下文；缺失时调用 script_skill 或 script_source。仅依据原文自主分析，不注入冻结示例答案。",
    "首次任务独立分析；后续任务自动接续当前专业会话，根据本次要求继续工作，不重复已完成的工作。",
    "根据当前用户任务完成分析后，必须调用 script_candidate_stage 提交完整 N 候选。字段按工具 schema 提供；使用章节、场次、事件、揭示、缺口及分析数组。仅 events/reveal/gaps/analysis 使用 kind/text/evidence；事实必须有原文证据。证据 quote/start/end 必须逐字复制 script_source 的原文及 UTF-16 偏移。",
    "候选须标 role=script、domain=N、sourceRef=S@1、sourceSha="+sourceSha+"、approved=false。章节与场次按原文顺序，时长按原文，引用全局唯一；后续版本先读取当前 N，保留同一章节/场次的既有引用（不是顺序号），新增对象使用从未使用的新引用，移除对象不回收引用；不要因为改标题、顺序或局部修订重新编号。causes 仅引用已有事件；未知不得冒充事实。工具回执只表示暂存，不代表保存成功。",
    "工具完成后以自然语言简洁汇报分析重点及系统给出的保存状态；不要把候选 JSON 放进聊天正文，也不要声称工具未确认的版本已保存。"
  ].join("\n");
}
