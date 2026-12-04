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
  const anchor={quote:"原文行全文",start:0,end:1};
  const claim={ref:"G1",kind:"unknown",text:"字符串",evidence:[anchor]};
  // Type/shape example only: never provide frozen example conclusions.
  const shape={
    role:"script",domain:"N",sourceRef:"S@1",sourceSha,approved:false,
    overall:{story:"字符串",theme:"字符串",arc:"字符串",structure:"字符串",reveal:"字符串"},
    chapters:[{ref:"CH1",title:"字符串",function:"字符串",scenes:["SC1"]}],
    scenes:[{ref:"SC1",chapter:"CH1",title:"字符串",location:"字符串",seconds:1,goal:"字符串",conflict:"字符串",turn:"字符串",inState:"字符串",outState:"字符串",continuity:"字符串",evidence:[anchor]}],
    events:[{...claim,ref:"EV1",kind:"fact",scene:"SC1",causes:[]}],
    reveal:[{...claim,ref:"RV1",scene:"SC1"}],
    gaps:[claim],analysis:[{...claim,ref:"AN1",kind:"inference"}]
  };
  return [
    "使用当前专业会话中的 Script Skill 与 S@1（SHA256: "+sourceSha+"）。已读取且版本匹配时直接复用上下文；缺失时调用 script_skill 或 script_source。仅依据原文自主分析，不注入冻结示例答案。",
    "首次任务独立分析；后续任务自动接续当前专业会话，根据本次要求继续工作，不重复已完成的工作。",
    "交付必须是一个完整、可由 JSON.parse 解析的 JSON 对象；无 Markdown 围栏、无前言后记。下面是严格的字段及类型模板（占位内容不是答案，不得原样复制）：",
    JSON.stringify(shape),
    "overall 的五个字段、chapter.function 以及 scene.goal/conflict/turn/inState/outState/continuity 必须是 JSON 字符串，不能写成 kind/text/evidence 对象或数组。可在字符串内用简短的“事实：”“推断：”“候选：”“未知：”区分语义。",
    "仅 events/reveal/gaps/analysis 使用 kind/text/evidence 对象；scenes 的 evidence 是独立数组。kind 只允许 fact/inference/candidate/unknown，事实必须有至少一条原文证据。evidence 的 quote/start/end 必须逐字复制 script_source 给出的行全文和 UTF-16 起止偏移，不自行重算。",
    "章节与场次按原文顺序，保留原文时长；ref 全局唯一，causes 仅引用已有事件。避免因果猜测，未知不得冒充事实。每条分析简明，重复依据优先引用场次或事件短引用，除必需证据外不在所有字段重复原文。覆盖完整章场、关键事件、信息揭示、缺口和分析依据，不写冗长重复说明。",
    "输出前核对字段类型、引用、证据位置、数组及括号闭合；只输出一个完整合法的 JSON 对象。"
  ].join("\n");
}
