import { createHash } from "node:crypto";
import { access } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { createRegistry, isApiWorkflow, applyBindings, buildContext, reorderQwenEditFiles, reorderQwenEditPrompt, applyLoraChain, type Graph, type RegistryEntry, type Parameter } from "../../../../comfyui-gateway/src/local-workflow-runtime.js";
import type { FsStorage } from "../storage/fs-storage.js";
import type { FrozenWorkflowInput, LocalWorkflowRequest, LocalWorkflowPlan } from "./local-workflows.js";

const sha = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
const invalid = (message: string) => new ModelExecutionError("MODEL_CONFIG_MISSING", message);
type Field = Parameter & { required?: boolean };
type Role = { role: string; kind: "image" | "video" | "audio"; min: number; max: number };
type Descriptor = { id: string; revision: string; label: string; description: string; parameters: Field[]; inputs: Role[]; output: LocalWorkflowPlan["output"]; loras: string[]; resourceState: "unknown" | "ready" | "missing"; missingResources: string[] };
type Entry = { descriptor: Descriptor; entry: RegistryEntry; mode: string };
type ResourceInfo = Record<string, { input?: { required?: Record<string, unknown[]>; optional?: Record<string, unknown[]> } }>;
const readOptions = (info: ResourceInfo, cls: string, field: string): string[] | undefined => {
    const spec = info[cls]?.input?.required?.[field] ?? info[cls]?.input?.optional?.[field];
    if (!Array.isArray(spec)) return undefined;
    const options = Array.isArray(spec[0]) ? spec[0] : spec[0] === "COMBO" && typeof spec[1] === "object" && spec[1] ? (spec[1] as {options?:unknown}).options : undefined;
    return Array.isArray(options) && options.every(v => typeof v === "string") ? options : undefined;
};
const fieldSchema = z.object({ key: z.string().min(1), label: z.string().optional(), type: z.enum(["number","text","textarea","select","boolean"]), min: z.number().optional(), max: z.number().optional(), step: z.number().positive().optional(), default: z.union([z.string(),z.number(),z.boolean()]).optional(), options: z.array(z.union([z.string(),z.number(),z.boolean()])).optional(), description: z.string().optional(), required: z.boolean().optional() }).strict();

function descriptors(entry: RegistryEntry, mode: string, info?: ResourceInfo): Entry | null {
    // Initial supported family: reuse actual Qwen registry modes. Other families
    // are not advertised as executable until their typed bindings are verified.
    if (entry.id !== "image-qwen21" || !["t2i","edit","inpaint"].includes(mode)) return null;
    const outputNodes = Object.entries(entry.workflow).filter(([,node])=>node.class_type==="SaveImage");
    if (outputNodes.length !== 1 || !isApiWorkflow(entry.workflow)) throw invalid("当前仅支持明确的单图片输出工作流");
    const fields: Field[] = [
        { key:"prompt", label:"提示词", type:"textarea", required:true },
        ...(entry.bindings.negative ? [{key:"negative",label:"负面提示词",type:"textarea", default: entry.bindings.negative.default as string}] : []),
        ...(entry.parameters ?? []).filter(p=>p.key in entry.bindings),
    ];
    // Standard descriptor fields not listed in parameters remain editable
    // when an explicit scalar params.* binding declares a typed default.
    for (const [key,b] of Object.entries(entry.bindings)) {
        if (fields.some(p=>p.key===key) || !b.from?.startsWith("params.") || b.from!=="params."+key || !["number","string","boolean"].includes(typeof b.default)) continue;
        fields.push({key,label:key,type:typeof b.default==="number"?"number":typeof b.default==="boolean"?"boolean":"text",default:b.default,required:b.required});
    }
    if (entry.outputSize) fields.push({key:"width",label:"输出宽度（可选）",type:"number",min:256,max:4096,step:32},{key:"height",label:"输出高度（可选）",type:"number",min:256,max:4096,step:32});
    const parameters = fields.map(p=>fieldSchema.parse(p));
    const inputs: Role[] = mode==="inpaint" ? [{role:"source",kind:"image",min:1,max:1},{role:"mask",kind:"image",min:1,max:1}] : mode==="edit" ? [{role:"source",kind:"image",min:1,max:1},{role:"reference",kind:"image",min:0,max:3}] : [];
    const missingResources: string[] = [];
    if (info) for (const node of Object.values(entry.workflow)) {
        if (!info[node.class_type]) { missingResources.push("节点 "+node.class_type); continue; }
        for (const [key,value] of Object.entries(node.inputs)) {
            if (!/(?:unet|clip|vae|ckpt|lora|model)_name$/.test(key) || typeof value!=="string") continue;
            const options=readOptions(info,node.class_type,key);
            if (!options || !options.includes(value)) missingResources.push(key+": "+value);
        }
    }
    const available = info ? [...new Set([...(readOptions(info,"LoraLoaderModelOnly","lora_name")??[]),...(readOptions(info,"LoraLoader","lora_name")??[])])] : [];
    const loras = entry.lora?.filter ? available.filter(name=>new RegExp(entry.lora!.filter!,"i").test(name)) : [];
    const output = {kind:"image" as const,nodeId:outputNodes[0][0],field:"images"};
    const revision=sha(JSON.stringify({workflow:entry.workflow,bindings:entry.bindings,defaults:entry.defaults,presets:entry.presets,outputSize:entry.outputSize,parameters,inputs,output,lora:entry.lora}));
    return {entry,mode,descriptor:{id:entry.id+":"+mode,revision,label:(entry.label||entry.name),description:entry.description??"",parameters,inputs,output,loras,resourceState:info?(missingResources.length?"missing":"ready"):"unknown",missingResources}};
}
function normalize(fields: Field[], supplied: Record<string, unknown>) {
    const allowed = new Set([...fields.map(f=>f.key),"loras"]);
    if (Object.keys(supplied).some(k=>!allowed.has(k))) throw invalid("存在未登记的工作流参数");
    const values: Record<string, unknown> = {};
    for (const f of fields) {
        const v = supplied[f.key] ?? f.default;
        if (v===undefined || v==="") { if(f.required)throw invalid("缺少参数 "+f.key); continue; }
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
export function createWorkflowCatalog(options:{directory:string; objectInfo?:()=>Promise<unknown>}) {
    async function entries() {
        await access(path.join(options.directory,"registry.json")); // do not create a missing registry
        const registry=createRegistry({dir:options.directory});
        await registry.load();
        let info: ResourceInfo | undefined;
        try { const raw=await options.objectInfo?.(); if(raw&&typeof raw==="object"&&!Array.isArray(raw)&&Object.keys(raw).length)info=raw as ResourceInfo; } catch { /* offline is unknown, not an empty catalog */ }
        const out: Entry[]=[];
        for(const listed of registry.list()) {
            if(listed.hidden)continue;
            const base=registry.resolve(listed.id); if(!base||base.id!=="image-qwen21")continue;
            for(const mode of Object.keys(base.variants??{})) {
                const entry=descriptors(registry.resolveForMode(base,mode),mode,info);
                if(entry)out.push(entry);
            }
        }
        return out;
    }
    return {
        list: async()=> (await entries()).map(e=>e.descriptor),
        async resolve(request: LocalWorkflowRequest, context:{runId:string;storage:FsStorage}): Promise<LocalWorkflowPlan> {
            const item=(await entries()).find(e=>e.descriptor.id===request.workflowId);
            if(!item||item.descriptor.revision!==request.revision)throw invalid("工作流不存在或版本已变化，请刷新配置");
            const {entry,descriptor,mode}=item;
            if(descriptor.resourceState==="unknown")throw invalid("ComfyUI 资源状态未知，请刷新");
            if(descriptor.resourceState==="missing")throw invalid("缺少工作流资源："+descriptor.missingResources.join("；"));
            const values=normalize(descriptor.parameters,request.parameters);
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
            const uploads: FrozenWorkflowInput[]=[];
            for(const [index,source] of request.inputs.entries()) {
                if(source.collection!=="images"||source.kind!=="image")throw invalid("当前工作流只接受图片素材");
                const asset=await context.storage.openAsset(source.collection,source.key);
                if(!asset)throw new ModelExecutionError("MODEL_REFERENCE_MISSING");
                try {
                    const ext=({"image/png":"png","image/jpeg":"jpg","image/webp":"webp"} as Record<string,string>)[asset.mime];
                    if(!ext)throw invalid("不支持的参考图格式");
                    const bytes=await asset.handle.readFile();
                    if(!bytes.length)throw invalid("空参考素材");
                    uploads.push({source,filename:"canvas-"+context.runId+"-"+index+"."+ext,mime:asset.mime,sha256:sha(bytes)});
                } finally { await asset.handle.close(); }
            }
            if(new Set(uploads.map(u=>u.sha256)).size!==uploads.length)throw invalid("参考图内容重复");
            let uploadedImages=uploads.map(u=>({name:u.filename,subfolder:"",type:"input"}));
            let prompt=String(values.prompt);
            if(mode==="edit"){uploadedImages=reorderQwenEditFiles(uploadedImages);prompt=reorderQwenEditPrompt(prompt,uploadedImages.length);}
            const params={...values,loras,...(mode==="edit"&&values.width?{editCanvasSize:values.width+"x"+values.height}:{})};
            const bound=applyBindings(entry.workflow,entry,buildContext({prompt,negative:values.negative,params,mode,count:1,size:values.width?values.width+"x"+values.height:undefined,uploadedImages,presets:entry.presets}),{logger:{warn(message){throw invalid(message)}}});
            const graph=applyLoraChain(bound,params,{available:descriptor.loras,filter:entry.lora?.filter,sourceNode:entry.lora?.source,loaderClass:entry.lora?.loader}).workflow;
            return {graph,uploads,output:descriptor.output};
        },
    };
}
