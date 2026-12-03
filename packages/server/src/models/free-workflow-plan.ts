import { createHash } from "node:crypto";
import { detectFreeBindings, type Graph, type FreeEntry, type Parameter } from "../../../../comfyui-gateway/src/local-workflow-runtime.js";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";

export type Scalar = string | number | boolean;
export type Write = { key:string;node:string;input:string };
export type FreePlan = { graph:Graph; fields:Parameter[]; writes:Write[]; images:{node:string;input:string;title:string}[]; output:{kind:"image";nodeId:string;field:string}; revision:string; warnings:string[] };
const invalid=(message:string)=>new ModelExecutionError("MODEL_CONFIG_MISSING",message);
type Info = Record<string,{input?:{required?:Record<string,unknown[]>;optional?:Record<string,unknown[]>}}>;
const numeric = new Set(["width","height","seed","noise_seed","steps","cfg","denoise","strength_model","strength_clip","megapixels","grounding_px","ref_boost","ref_boost_a"]);
const combo = new Set(["sampler_name","scheduler","aspect_ratio","upscale_method"]);
export function freePlan(entry:FreeEntry, info?:Info):FreePlan {
    const roots=Object.entries(entry.workflow).filter(([,n])=>n.class_type==="SaveImage");
    if(roots.length!==1 || Object.values(entry.workflow).some(n=>/SaveVideo|SaveWebM|VHS_VideoCombine|SaveAudio/i.test(n.class_type)))throw invalid("暂仅支持单个 SaveImage 成品输出");
    const output={kind:"image" as const,nodeId:roots[0][0],field:"images"};
    const seen=new Set<string>();
    const visit=(id:string)=>{if(seen.has(id))return;const n=entry.workflow[id];if(!n)throw invalid("工作流连接缺失");seen.add(id);
        for(const v of Object.values(n.inputs))if(Array.isArray(v)&&v.length===2&&typeof v[0]==="string"&&Number.isInteger(v[1]))visit(v[0]);};
    visit(output.nodeId);
    const graph=structuredClone(Object.fromEntries(Object.entries(entry.workflow).filter(([id])=>seen.has(id))));
    const bindings=detectFreeBindings(graph,info);
    const fields:Parameter[]=[],writes:Write[]=[];
    const add=(node:string,input:string,field:Omit<Parameter,"key">)=>{
        const key=node+"."+input;
        if(writes.some(w=>w.key===key))return;
        fields.push({...field,key});writes.push({key,node,input});
    };
    for(const b of bindings.textInputs) add(b.node,b.input,{type:"textarea",label:b.label+" · "+b.node+"."+b.input,default:b.default});
    for(const [id,n] of Object.entries(graph)){
        // Do not silently use saved file paths. Only known LoadImage sockets
        // may be replaced by an ordered native reference.
        if(/^Load(?:Video|Audio|ImageMask)/i.test(n.class_type))throw invalid("尚未支持此素材加载类型："+n.class_type);
        if(n.class_type==="LoadImage"&&!bindings.images.some(b=>b.node===id))throw invalid("图片输入未识别");
        for(const [key,value] of Object.entries(n.inputs)){
            if(key==="batch_size"){
                if(typeof value!=="number")throw invalid("批量参数必须是单张");
                n.inputs[key]=1;continue;
            }
            const spec=info?.[n.class_type]?.input?.required?.[key]??info?.[n.class_type]?.input?.optional?.[key];
            const opts=spec?.[1]&&typeof spec[1]==="object"?spec[1] as Record<string,unknown>:{};
            const label=(typeof n._meta==="object"&&n._meta&&(n._meta as {title?:string}).title||n.class_type)+" · "+id+"."+key;
            if(numeric.has(key)&&typeof value==="number"&&Number.isFinite(value)){
                const min=typeof opts.min==="number"?opts.min:undefined,max=typeof opts.max==="number"?opts.max:undefined;
                const seed=key==="seed"||key==="noise_seed";
                // Comfy seed supports values above 32 bits; JS safe integers only.
                add(id,key,{label,type:"number",default:value,min:seed?Math.max(0,min??0):min,max:seed?Math.min(Number.MAX_SAFE_INTEGER,max??Number.MAX_SAFE_INTEGER):max,step:seed||spec?.[0]==="INT"?1:undefined});
            }else if(combo.has(key)&&typeof value==="string"){
                const options=Array.isArray(spec?.[0])?spec[0]:opts.options;
                if(Array.isArray(options)&&options.length&&options.every(x=>typeof x==="string")&&options.includes(value))add(id,key,{label,type:"select",default:value,options});
            }
        }
    }
    const revision=createHash("sha256").update(JSON.stringify({source:entry.workflow,graph,fields,writes,images:bindings.images,output})).digest("hex");
    return {graph,fields,writes,images:bindings.images,output,revision,warnings:bindings.warnings};
}
