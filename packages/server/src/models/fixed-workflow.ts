import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { z } from "zod";
import { isApiWorkflow, type Graph, type Parameter } from "../../../../comfyui-gateway/src/local-workflow-runtime.js";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
const invalid=(m:string)=>new ModelExecutionError("MODEL_CONFIG_MISSING",m);
const hash=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
const target=z.tuple([z.string(),z.string()]);
const integer=z.object({type:z.literal("integer"),default:z.number(),minimum:z.number(),maximum:z.number(),multipleOf:z.number().positive().optional(),target});
const definition=z.object({
 id:z.literal("h3-fast-v1"),version:z.literal(1),description:z.string(),
 source:z.object({sha256:z.string().regex(/^[a-f0-9]{64}$/)}),
 template:z.literal("h3-fast-v1.api.json"),
 parameters:z.object({prompt:z.object({type:z.literal("string"),required:z.literal(true),target,format:z.literal("h3-ref2va")}),seed:integer,width:integer,height:integer,length:integer}).strict(),
 references:z.object({maximum:z.literal(4),node:z.string(),input_prefix:z.literal("ref_images.ref_image_"),loader:z.literal("LoadImage"),field:z.literal("image"),minimum:z.number().int().min(0).max(4).optional(),index_start:z.number().int().optional()}),
 output:z.object({node:z.string(),field:z.literal("images"),extension:z.literal(".mp4"),prefix_target:target,media:z.literal("video+audio"),audio_node:z.string(),audio_field:z.literal("audio")}),
 models:z.array(target),
});
export type FixedWorkflow={graph:Graph;fields:(Parameter&{required?:boolean})[];definition:z.infer<typeof definition>;revision:string};
const sections=["subject_definitions","summary","retention_analysis","detailed_description","overall_soundscape","non_diegetic_music"];
/** Read the versioned shared-skill snapshot, not a mutable external runner.
 * The shared executor retains its own resource authorization and lifecycle. */
export async function readFixedWorkflow(directory:string):Promise<FixedWorkflow|null>{
 const root=join(directory,"fixed");
 let raw:Buffer;
 try{raw=await readFile(join(root,"h3-fast-v1.json"))}catch(e){if((e as NodeJS.ErrnoException).code==="ENOENT")return null;throw e}
 const d=definition.parse(JSON.parse(raw.toString()));
 const bytes=await readFile(join(root,d.template));
 if(hash(bytes)!==d.source.sha256)throw invalid("固定工作流来源哈希不一致");
 const graph:Graph=JSON.parse(bytes.toString());
 if(!isApiWorkflow(graph)||graph[d.output.node]?.class_type!=="SaveVideo"||!graph[d.references.node]||graph[d.references.node].class_type!=="MiniMaxH3ReferenceToVideo"||graph[d.output.audio_node]?.class_type!=="VAEDecodeAudio")throw invalid("固定工作流结构不匹配");
 for(const [node,key] of [...Object.values(d.parameters).map(p=>p.target),d.output.prefix_target,...d.models])if(!graph[node]||!(key in graph[node].inputs))throw invalid("固定工作流绑定不存在");
 if(Object.keys(graph[d.references.node].inputs).some(k=>k.startsWith(d.references.input_prefix))||Object.keys(graph).some(k=>k.startsWith("ref_")))throw invalid("固定图已包含参考素材");
 const fields:FixedWorkflow["fields"]=[{key:"prompt",type:"textarea",label:"H3 Ref2VA 六段式提示词",required:true,description:"按共享 H3 skill 编写；用 <Picture N> 对应参考图。"}];
 for(const key of ["seed","width","height","length"] as const){
  const p=d.parameters[key];
  fields.push({key,type:"number",label:key==="length"?"请求帧数（24fps，实际帧数由模型对齐）":key,default:p.default,min:p.minimum,max:Math.min(p.maximum,Number.MAX_SAFE_INTEGER),step:p.multipleOf??1});
 }
 return {graph,fields,definition:d,revision:hash(Buffer.concat([raw,bytes]))};
}
export function bindFixedWorkflow(f:FixedWorkflow,values:Record<string,unknown>,filenames:string[],runId:string):Graph{
 const d=f.definition,prompt=String(values.prompt);
 const headings=[...prompt.matchAll(new RegExp("^("+sections.join("|")+"):\\s*","gm"))].map(m=>m[1]);
 if(headings.join("|")!==sections.join("|"))throw invalid("H3 Ref2VA 需要六段式有序提示词");
 for(let i=0;i<filenames.length;i++)if(!prompt.includes("<Picture "+(i+1)+">"))throw invalid("提示词缺少有序参考图 <Picture "+(i+1)+">");
 const graph=structuredClone(f.graph);
 for(const [key,spec] of Object.entries(d.parameters)){
  const [node,field]=spec.target;
  graph[node].inputs[field]=values[key];
 }
 const [node,field]=d.output.prefix_target;
 graph[node].inputs[field]="canvas-h3-"+runId;
 for(const [i,name] of filenames.entries()){
  const id="ref_"+i;
  graph[id]={class_type:d.references.loader,inputs:{[d.references.field]:name}};
  graph[d.references.node].inputs[d.references.input_prefix+(i+(d.references.index_start??0))]=[id,0];
 }
 return graph;
}
