import { createHash } from "node:crypto";
import { access } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { createFreeWorkflowStore, createRegistry, isApiWorkflow, applyBindings, buildContext, reorderQwenEditFiles, reorderQwenEditPrompt, applyLoraChain, type Graph, type RegistryEntry, type Parameter } from "../../../../comfyui-gateway/src/local-workflow-runtime.js";
import type { FsStorage } from "../storage/fs-storage.js";
import { readFixedWorkflow,bindFixedWorkflow,type FixedWorkflow } from "./fixed-workflow.js";
import { verifyH3Reference, verifyH3AudioReference } from "./video-delivery.js";
import { freePlan, type FreePlan } from "./free-workflow-plan.js";
import type { FrozenWorkflowInput, LocalWorkflowRequest, LocalWorkflowPlan } from "./local-workflows.js";

const sha = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
const invalid = (message: string) => new ModelExecutionError("MODEL_CONFIG_MISSING", message);
type Field = Parameter & { required?: boolean };
type Role = { role: string; kind: "image" | "video" | "audio"; min: number; max: number; label?: string };
const nativeGenerationSchema=z.object({enabled:z.boolean(),kind:z.enum(["image","video"]),label:z.string().min(1)}).strict();
type NativeGeneration=z.infer<typeof nativeGenerationSchema>;
function publication(id:string,kind:"image"|"video",raw:unknown):NativeGeneration|undefined{
    if(raw===undefined)return undefined;
    const p=nativeGenerationSchema.parse(raw);
    if(p.kind!==kind||!["image-qwen21:t2i","h3-fast-v1"].includes(id))throw invalid("工作流原生发布用途不匹配");
    return p;
}
type Descriptor = { promptFormat?:"h3-ref2va"; configurationError?:string; nativeGeneration?:NativeGeneration; id: string; revision: string; label: string; description: string; parameters: Field[]; inputs: Role[]; output: LocalWorkflowPlan["output"]; loras: string[]; resourceState: "unknown" | "ready" | "missing"; missingResources: string[] };
const H3_IDS = new Set(["video-h3-t2v-novdn","video-h3-frames-novdn","video-h3-ref2va-novdn"]);
type Entry = { descriptor: Descriptor; entry?: RegistryEntry; mode: string; free?: FreePlan; fixed?:FixedWorkflow };
function invalidEntry(id:string,kind:"image"|"video",label:string,error:unknown):Entry{
    const message=error instanceof ModelExecutionError?error.message:"工作流登记配置无效，请检查定义";
    return {mode:"invalid",descriptor:{id,revision:"",label,description:message,configurationError:message,parameters:[],inputs:[],output:{kind,nodeId:"",field:""},loras:[],resourceState:"unknown",missingResources:[message]}};
}
type ResourceInfo = Record<string, { input?: { required?: Record<string, unknown[]>; optional?: Record<string, unknown[]> } }>;
const readOptions = (info: ResourceInfo, cls: string, field: string): string[] | undefined => {
    const spec = info[cls]?.input?.required?.[field] ?? info[cls]?.input?.optional?.[field];
    if (!Array.isArray(spec)) return undefined;
    const options = Array.isArray(spec[0]) ? spec[0] : spec[0] === "COMBO" && typeof spec[1] === "object" && spec[1] ? (spec[1] as {options?:unknown}).options : undefined;
    return Array.isArray(options) && options.every(v => typeof v === "string") ? options : undefined;
};
const fieldSchema = z.object({ key: z.string().min(1), label: z.string().optional(), type: z.enum(["number","text","textarea","select","boolean"]), min: z.number().optional(), max: z.number().optional(), step: z.number().positive().optional(), default: z.union([z.string(),z.number(),z.boolean()]).optional(), options: z.array(z.union([z.string(),z.number(),z.boolean()])).optional(), description: z.string().optional(), required: z.boolean().optional() }).strict();

function missing(graph: Graph, info?: ResourceInfo) {
    const missingResources: string[] = [];
    if (info) for (const node of Object.values(graph)) {
        if (!info[node.class_type]) { missingResources.push("节点 "+node.class_type); continue; }
        for (const [key,value] of Object.entries(node.inputs)) {
            if (!/(?:unet|clip|vae|ckpt|lora|model)_name$/.test(key) || typeof value!=="string") continue;
            const options=readOptions(info,node.class_type,key);
            if (!options || !options.includes(value)) missingResources.push(key+": "+value);
        }
    }
    return missingResources;
}
function descriptors(entry: RegistryEntry, mode: string, info?: ResourceInfo): Entry | null {
    // Initial supported family: reuse actual Qwen registry modes. Other families
    // are not advertised as executable until their typed bindings are verified.
    if(H3_IDS.has(entry.id))return h3Descriptor(entry,info);
    if (entry.id !== "image-qwen21" || !["t2i","edit","inpaint","outpaint"].includes(mode)) return null;
    const outputNodes = Object.entries(entry.workflow).filter(([,node])=>node.class_type==="SaveImage");
    if (outputNodes.length !== 1 || !isApiWorkflow(entry.workflow)) throw invalid("当前仅支持明确的单图片输出工作流");
    const fields: Field[] = [
        { key:"prompt", label:"提示词", type:"textarea", required:true },
        ...(entry.bindings.negative ? [{key:"negative",label:"负面提示词",type:"textarea", default: entry.bindings.negative.default as string}] : []),
        ...(entry.parameters ?? []).filter(p=>p.key in entry.bindings && !(mode==="outpaint"&&p.key==="resolution")),
    ];
    // Standard descriptor fields not listed in parameters remain editable
    // when an explicit scalar params.* binding declares a typed default.
    for (const [key,b] of Object.entries(entry.bindings)) {
        if (mode==="outpaint"&&["resolution","megapixels","outpaintWidth","outpaintHeight","left","right","top","bottom","feathering"].includes(key)) continue;
        if (fields.some(p=>p.key===key) || !b.from?.startsWith("params.") || b.from!=="params."+key || !["number","string","boolean"].includes(typeof b.default)) continue;
        fields.push({key,label:key,type:typeof b.default==="number"?"number":typeof b.default==="boolean"?"boolean":"text",default:b.default,required:b.required});
    }
    if(mode==="outpaint"){
        for(const [key,label] of [["left","向左扩展"],["top","向上扩展"],["right","向右扩展"],["bottom","向下扩展"]])fields.push({key,label:label+" (px)",type:"number",min:0,max:4096,step:1,default:0});
        fields.push({key:"feathering",label:"边缘羽化 (px)",type:"number",min:0,max:4096,step:1,default:40},
            {key:"outpaintWidth",label:"最终宽度 (px)",type:"number",min:1,max:8192,step:1,required:true},
            {key:"outpaintHeight",label:"最终高度 (px)",type:"number",min:1,max:8192,step:1,required:true});
    }
    if (entry.outputSize && mode!=="outpaint") fields.push({key:"width",label:"输出宽度（可选）",type:"number",min:256,max:4096,step:32},{key:"height",label:"输出高度（可选）",type:"number",min:256,max:4096,step:32});
    if(mode==="t2i"){
        const index=fields.findIndex(p=>p.key==="resolution");
        if(index>=0) fields[index]={...fields[index],label:"基础分辨率",description:"未显式指定宽高时使用的基础生成分辨率"};
    }
    const parameters = fields.map(p=>fieldSchema.parse(p));
    const inputs: Role[] = mode==="inpaint" ? [{role:"source",kind:"image",min:1,max:1},{role:"mask",kind:"image",min:1,max:1}] : mode==="edit" ? [{role:"source",kind:"image",min:1,max:1},{role:"reference",kind:"image",min:0,max:3}] : mode==="outpaint"?[{role:"source",kind:"image",min:1,max:1}]:[];
    const missingResources = missing(entry.workflow, info);
    const available = info ? [...new Set([...(readOptions(info,"LoraLoaderModelOnly","lora_name")??[]),...(readOptions(info,"LoraLoader","lora_name")??[])])] : [];
    const loras = entry.lora?.filter ? available.filter(name=>new RegExp(entry.lora!.filter!,"i").test(name)) : [];
    const output = {kind:"image" as const,nodeId:outputNodes[0][0],field:"images"};
    const revision=sha(JSON.stringify({workflow:entry.workflow,bindings:entry.bindings,defaults:entry.defaults,presets:entry.presets,outputSize:entry.outputSize,parameters,inputs,output,lora:entry.lora}));
    return {entry,mode,descriptor:{id:entry.id+":"+mode,revision,nativeGeneration:publication(entry.id+":"+mode,"image",entry.nativeGeneration),label:(entry.label||entry.name),description:entry.description??"",parameters,inputs,output,loras,resourceState:info?(missingResources.length?"missing":"ready"):"unknown",missingResources}};
}
function h3Descriptor(entry: RegistryEntry, info?: ResourceInfo): Entry {
    const mode=entry.id.includes("-frames-")?"h3-frames":entry.id.includes("-ref2va-")?"h3-reference":"h3-text";
    // H3 counts reference frames at 24fps; keep source duration across
    // different frame rates. Do not truncate long inputs.
    if(mode==="h3-reference")entry={...entry,bindings:{...entry.bindings,videos:{...entry.bindings.videos,forceRate:24} as RegistryEntry["bindings"][string]}};

    const outputs=Object.entries(entry.workflow).filter(([,n])=>n.class_type==="VHS_VideoCombine"&&n.inputs.save_output===true);
    if(outputs.length!==1||!isApiWorkflow(entry.workflow))throw invalid("H3 成品输出不明确");
    const parameters:Field[]=[
        {key:"prompt",label:"提示词",type:"textarea",required:true},
        {key:"width",label:"宽度",type:"number",min:256,max:2048,step:32,default:1344},
        {key:"height",label:"高度",type:"number",min:256,max:2048,step:32,default:768},
        {key:"seconds",label:"时长（秒，17n+5 帧对齐）",type:"number",min:0.25,max:15,default:5},
        ...(entry.parameters??[]),
    ];
    const inputs:Role[]=mode==="h3-frames"?[
        {role:"first",kind:"image",min:0,max:1,label:"首帧"},
        {role:"last",kind:"image",min:0,max:1,label:"尾帧"},
    ]:mode==="h3-reference"?[
        {role:"reference",kind:"image",min:0,max:6,label:"参考图"},
        {role:"video",kind:"video",min:0,max:1,label:"参考视频"},
        {role:"audio",kind:"audio",min:0,max:2,label:"参考音频"},
    ]:[];
    const output={kind:"video" as const,nodeId:outputs[0][0],field:"gifs"};
    const missingResources=missing(entry.workflow,info);
    if(info){
        for(const cls of mode==="h3-frames"?["LoadImage"]:mode==="h3-reference"?["LoadImage","VHS_LoadVideo","LoadAudio"]:[])if(!info[cls])missingResources.push("节点 "+cls);
        for(const [id,keys] of [["72",["encoder","decoder"]],["78",["upscaler_model"]],["111",["tiny_vae"]]] as const){
            const n=entry.workflow[id];if(!n)continue;
            for(const key of keys){const v=n.inputs[key];if(typeof v==="string"&&!readOptions(info,n.class_type,key)?.includes(v))missingResources.push(key+": "+v);}
        }
    }
    const available=info?[...new Set([...(readOptions(info,"LoraLoaderModelOnly","lora_name")??[]),...(readOptions(info,"LoraLoaderBypassModelOnly","lora_name")??[])])]:[];
    const loras=available.filter(name=>new RegExp(entry.lora?.filter??"^$","i").test(name));
    const revision=sha(JSON.stringify({workflow:entry.workflow,bindings:entry.bindings,defaults:entry.defaults,parameters,inputs,output,lora:entry.lora}));
    return {entry,mode,descriptor:{id:entry.id,revision,label:entry.label??entry.name,description:entry.description??"",parameters:parameters.map(p=>fieldSchema.parse(p)),inputs,output,loras,resourceState:info?(missingResources.length?"missing":"ready"):"unknown",missingResources}};
}
function normalize(fields: Field[], supplied: Record<string, unknown>) {
    const allowed = new Set([...fields.map(f=>f.key),"loras"]);
    if (Object.keys(supplied).some(k=>!allowed.has(k))) throw invalid("存在未登记的工作流参数");
    const values: Record<string, unknown> = {};
    for (const f of fields) {
        const v = supplied[f.key] ?? f.default;
        if (v===undefined || v===""&&f.type==="number") { if(f.required)throw invalid("缺少参数 "+f.key); continue; }
        if(f.required&&v==="")throw invalid("缺少参数 "+f.key);
        if (f.options?.length && !f.options.includes(v as never)) throw invalid("参数选项无效 "+f.key);
        if (f.type==="number" && (typeof v!=="number" || !Number.isFinite(v) || f.min!==undefined&&v<f.min || f.max!==undefined&&v>f.max || f.step!==undefined&&Math.abs((v-(f.min??0))/f.step-Math.round((v-(f.min??0))/f.step))>1e-7)) throw invalid("数值参数无效 "+f.key);
        if (["text","textarea"].includes(f.type??"") && typeof v!=="string" || f.type==="boolean" && typeof v!=="boolean") throw invalid("参数类型无效 "+f.key);
        values[f.key]=v;
    }
    if ((values.width===undefined)!==(values.height===undefined)) throw invalid("宽高必须同时设置");
    return values;
}
const loraSchema=z.array(z.object({name:z.string().min(1),strength:z.number().finite().min(-4).max(4)}).strict()).max(16);
/** Explicit local directory, read on refresh. No remote URL imports or writes to
 * existing registry during this first integration. Source graph and schema are
 * content-versioned, not mtime-only; existing tasks retain their frozen plan.
 */
export function createWorkflowCatalog(options:{directory:string; objectInfo?:()=>Promise<unknown>; free?:{sourceDirectory:string;dataDirectory:string}}) {
    const store = async () => {
        if(!options.free)throw invalid("自由工作流目录未配置");
        const f=createFreeWorkflowStore({dataDir:options.free.dataDirectory,comfyWorkflowsDir:options.free.sourceDirectory,strict:true,comfy:{objectInfo:async()=>{
            const info=await options.objectInfo?.();if(!info||typeof info!=="object"||!Object.keys(info).length)throw invalid("ComfyUI 资源状态未知");return info;
        }}});
        await f.load();return f;
    };
    let mutations:Promise<unknown>=Promise.resolve();
    const manage=async(action:{op:"import";source:string}|{op:"sync";id:string})=>{
        const operation=mutations.catch(()=>{}).then(async()=>{
            const f=await store();
            if(action.op==="import"){
                const sources=await f.listSources();
                if(!sources.some(s=>s.relative===action.source&&s.format!=="invalid"))throw invalid("来源文件不存在或格式不支持");
                const existing=(await f.list({archived:false})).find(s=>s.sourceRel===action.source);
                if(existing)return {id:existing.id,changed:false};
                const result=await f.importSource(action.source);return {id:result.id,changed:true};
            }
            const result=await f.sync(action.id);return {id:result.entry.id,changed:result.changed};
        });
        mutations=operation;return operation;
    };
    const management=async()=>{
        if(!options.free)return {sources:[],imported:[],enabled:false};
        const f=await store();return {sources:await f.listSources(),imported:await f.list({archived:false}),enabled:true};
    };

    // Share only concurrent read-only catalog metadata requests. No settled
    // cache: a later refresh and every submission resolve read fresh metadata.
    type InfoResult = {info?:ResourceInfo; diagnostic?:string};
    async function loadInfo():Promise<InfoResult> {
        try {
            const raw=await options.objectInfo?.();
            if(raw&&typeof raw==="object"&&!Array.isArray(raw)&&Object.keys(raw).length)return {info:raw as ResourceInfo};
            return {diagnostic:"ComfyUI 资源状态未知：目录为空或未配置"};
        } catch(error) {
            const timedOut=error instanceof Error && (error.name==="TimeoutError"||error.name==="AbortError");
            return {diagnostic:timedOut?"ComfyUI 资源状态未知：元数据查询超时":"ComfyUI 资源状态未知：元数据查询失败"};
        }
    }
    let listInfo:Promise<InfoResult>|undefined;
    function readListInfo(){
        if(!listInfo)listInfo=loadInfo().finally(()=>{listInfo=undefined});
        return listInfo;
    }
    async function entries(fresh=false) {
        await access(path.join(options.directory,"registry.json")); // do not create a missing registry
        const registry=createRegistry({dir:options.directory});
        await registry.load();
        const {info,diagnostic}=await (fresh?loadInfo():readListInfo());
        const out: Entry[]=[];
        for(const listed of registry.list()) {
            if(listed.hidden)continue;
            const base=registry.resolve(listed.id); if(!base)continue;
            if(H3_IDS.has(base.id)){try{out.push(h3Descriptor(base,info))}catch(e){out.push(invalidEntry(base.id,"video",base.label??base.name,e))}continue;}
            if(base.id!=="image-qwen21")continue;
            for(const mode of Object.keys(base.variants??{})) {
                try{
                    const entry=descriptors(registry.resolveForMode(base,mode),mode,info);
                    if(entry)out.push(entry);
                }catch(e){out.push(invalidEntry(base.id+":"+mode,"image",base.label??base.name,e))}
            }
        }
        try{
        const fixed=await readFixedWorkflow(options.directory);
        if(fixed){
            const def=fixed.definition;
            const missingResources=missing(fixed.graph,info);
            if(info){
                for(const [node,key] of def.models){
                    const n=fixed.graph[node],value=n.inputs[key];
                    if(typeof value!=="string"||!readOptions(info,n.class_type,key)?.includes(value)){
                        const message=key+": "+value;if(!missingResources.includes(message))missingResources.push(message);
                    }
                }
                for(const cls of ["LoadImage","VHS_LoadVideo","LoadAudio"])if(!info[cls])missingResources.push("节点 "+cls);
            }
            out.push({fixed,mode:"fixed",descriptor:{id:def.id,revision:fixed.revision,nativeGeneration:publication(def.id,"video",def.nativeGeneration),label:"H3 LightX2V 8-step（多模态参考）",description:def.description,promptFormat:def.parameters.prompt.format,parameters:fixed.fields.map(p=>fieldSchema.parse(p)),inputs:[{role:"reference",kind:"image",min:def.references.minimum??0,max:def.references.maximum},{role:"video",kind:"video",min:0,max:3,label:"参考视频（画面）"},{role:"audio",kind:"audio",min:0,max:3,label:"参考音频"}],output:{kind:"video",nodeId:def.output.node,field:def.output.field},loras:[],resourceState:info?(missingResources.length?"missing":"ready"):"unknown",missingResources}});
        }
        }catch(e){out.push(invalidEntry("h3-fast-v1","video","H3 LightX2V 8-step（图像参考）",e))}
        if(options.free){
            const f=await store();
            for(const saved of await f.list({archived:false})){
                const raw=f.get(saved.id);if(!raw)continue;
                try{
                    const plan=freePlan(raw,info);
                    const missingResources=missing(plan.graph,info);
                    if(saved.sourceMissing||saved.sourceChanged)missingResources.push("来源已变化或缺失，请先同步");
                    const descriptor:Descriptor={id:"free:"+raw.id,revision:plan.revision,label:raw.name,description:plan.warnings.join("；"),parameters:plan.fields.map(p=>fieldSchema.parse(p)),inputs:plan.images.map((b,i)=>({role:"image-"+(i+1),label:b.title+" · "+b.node,kind:"image",min:1,max:1})),output:plan.output,loras:[],resourceState:missingResources.length?"missing":info?"ready":"unknown",missingResources};
                    out.push({descriptor,mode:"free",free:plan});
                }catch(error){
                    // Imported unsupported graphs remain manageable; never
                    // advertise them as executable or break other workflows.
                }
            }
        }
        if(diagnostic)for(const item of out)if(item.descriptor.resourceState==="unknown")item.descriptor.missingResources.push(diagnostic);
        return out;
    }
    return {
        management,manage,
        list: async()=> (await entries()).map(e=>e.descriptor),
        async resolve(request: LocalWorkflowRequest, context:{runId:string;storage:FsStorage}): Promise<LocalWorkflowPlan> {
            const item=(await entries(true)).find(e=>e.descriptor.id===request.workflowId);
            if(item?.descriptor.configurationError)throw invalid(item.descriptor.configurationError);
            if(!item||item.descriptor.revision!==request.revision)throw invalid("工作流不存在或版本已变化，请刷新配置");
            if(request.entryPoint==="native"&&!item.descriptor.nativeGeneration?.enabled)throw invalid("此工作流未启用原生生成入口");
            const {entry,descriptor,mode}=item;
            if(descriptor.resourceState==="unknown")throw invalid(descriptor.missingResources.join("；")||"ComfyUI 资源状态未知，请刷新");
            if(descriptor.resourceState==="missing")throw invalid("缺少工作流资源："+descriptor.missingResources.join("；"));
            if (request.entryPoint === "native" && Object.keys(request.parameters).some(key => !descriptor.parameters.some(field => field.key === key))) {
                throw invalid("存在未登记的原生工作流参数");
            }
            const values=normalize(descriptor.parameters,request.parameters);
            if(mode==="outpaint"){
                if(["left","top","right","bottom"].every(k=>values[k]===0))throw invalid("至少扩展一个方向");
                // ComfyUI ImageScaleToTotalPixels uses 1024² per MP. Keep
                // encode resolution=0; final exact dimensions are node 18.
                values.megapixels=Math.min(4,Math.max(0.1,Number(values.outpaintWidth)*Number(values.outpaintHeight)/(1024*1024)));
                values.resolution=0;
            }
            const loras=loraSchema.parse(request.parameters.loras??[]);
            if(loras.some(l=>!descriptor.loras.includes(l.name))||new Set(loras.map(l=>l.name)).size!==loras.length)throw invalid("LoRA 不可用或重复");
            // Ordered, typed, named roles. Do not accept arbitrary paths/URLs.
            let position=0;
            for(const role of descriptor.inputs) {
                let n=0;
                while(request.inputs[position]?.role===role.role&&request.inputs[position]?.kind===role.kind){position++;n++;}
                if(n<role.min||n>role.max)throw invalid("参考素材角色或数量错误 "+role.role);
            }
            if(position!==request.inputs.length)throw invalid("多余或顺序错误的参考素材");
            if(mode==="h3-frames"||mode==="h3-reference"){
                if(!request.inputs.length)throw invalid("至少选择一个参考素材");
                if(mode==="h3-frames")values.frameMode=request.inputs.length===2?"both":request.inputs[0].role==="first"?"first":"last";
            }
            if(mode.startsWith("h3-")&&(Number(values.transition_step)>=Number(values.steps)||Number(values.w_min)>Number(values.w_max)))throw invalid("H3 SelfLift 参数不一致");
            const uploads: FrozenWorkflowInput[]=[];
            for(const [index,source] of request.inputs.entries()) {
                if(source.collection!==(source.kind==="image"?"images":"media"))throw invalid("参考素材类型与集合不一致");
                const asset=await context.storage.openAsset(source.collection,source.key);
                if(!asset)throw new ModelExecutionError("MODEL_REFERENCE_MISSING");
                try {
                    const ext=({"image/png":"png","image/jpeg":"jpg","image/webp":"webp","video/mp4":"mp4","video/webm":"webm","audio/wav":"wav","audio/x-wav":"wav","audio/mpeg":"mp3","audio/flac":"flac","audio/ogg":"ogg","audio/mp4":"m4a","audio/x-m4a":"m4a"} as Record<string,string>)[asset.mime];
                    if(!ext||!asset.mime.startsWith(source.kind+"/"))throw invalid("不支持的参考素材格式");
                    const bytes=await asset.handle.readFile();
                    if(!bytes.length)throw invalid("空参考素材");
                    if((mode==="h3-reference"||item.fixed)&&source.kind==="video"){
                        try{await verifyH3Reference(bytes)}catch(error){throw invalid("H3 参考视频无法解码或不在 2–15 秒范围内")}
                    }
                    if(item.fixed&&source.kind==="audio"){try{await verifyH3AudioReference(bytes)}catch{throw invalid("H3 参考音频无有效音轨或超出 15 秒")}}
                    uploads.push({source,filename:"canvas-"+context.runId+"-"+index+"."+ext,mime:asset.mime,sha256:sha(bytes)});
                } finally { await asset.handle.close(); }
            }
            if(new Set(uploads.map(u=>u.sha256)).size!==uploads.length)throw invalid("参考图内容重复");
            if(item.fixed){
                return {graph:bindFixedWorkflow(item.fixed,values,uploads.map(u=>({kind:u.source.kind,filename:u.filename})),context.runId),uploads,output:descriptor.output};
            }
            if(item.free){
                const graph=structuredClone(item.free.graph);
                for(const w of item.free.writes)if(values[w.key]!==undefined)graph[w.node].inputs[w.input]=values[w.key];
                for(const [i,b] of item.free.images.entries())graph[b.node].inputs[b.input]=uploads[i].filename;
                return {graph,uploads,output:item.free.output};
            }
            if(!entry)throw invalid("工作流配置缺失");
            const uploaded=(kind:string)=>uploads.filter(u=>u.source.kind===kind).map(u=>({name:u.filename,subfolder:"",type:"input"}));
            let uploadedImages=uploaded("image");
            let prompt=String(values.prompt);
            if(mode==="edit"){uploadedImages=reorderQwenEditFiles(uploadedImages);prompt=reorderQwenEditPrompt(prompt,uploadedImages.length);}
            const params={...values,loras,...(mode==="edit"&&values.width?{editCanvasSize:values.width+"x"+values.height}:{})};
            const bound=applyBindings(entry.workflow,entry,buildContext({prompt,negative:values.negative,params,mode,count:1,size:values.width?values.width+"x"+values.height:undefined,uploadedImages,uploadedVideos:uploaded("video"),uploadedAudios:uploaded("audio"),seconds:values.seconds,presets:entry.presets}),{logger:{warn(message){throw invalid(message)}}});
            const graph=applyLoraChain(bound,params,{available:descriptor.loras,filter:entry.lora?.filter,sourceNode:entry.lora?.source,loaderClass:entry.lora?.loader}).workflow;
            if(mode.startsWith("h3-")){
                // Validate dynamically inserted loader nodes against actual metadata.
                const info=await options.objectInfo?.() as ResourceInfo|undefined;
                if(!info||missing(graph,info).length)throw invalid("H3 绑定后的资源未就绪");
            }
            return {graph,uploads,output:descriptor.output};
        },
    };
}
