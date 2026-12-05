import { z } from "zod";
import { h3PromptIssue, telaWorkflowId, type NativeWorkflowCatalog, type LocalWorkflowRequest } from "@infinite-canvas/shared/local-workflow";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { telaSizes, telaSizeDefault, telaFrames, telaProfileIssue, type TelaTimingSample } from "@infinite-canvas/shared/tela-performance";
import { telaRequestSchema, type TelaTaskRequest } from "./tela-tasks.js";
export const telaRevision = "tela-v0.4.4-ref2va-v2";
const frames = [...telaFrames];
const invalid = (message:string) => new ModelExecutionError("MODEL_CONFIG_MISSING",message);
export function telaCatalog(samples: TelaTimingSample[]=[]):NativeWorkflowCatalog{
    return {executionAvailable:true,telaSamples:samples,catalog:[{
        id:telaWorkflowId,revision:telaRevision,label:"Tela H3 Ref2VA",
        description:"INT8 DiT · LightX2V 8-step · 0.59/0.99 MP · 24fps · 音频生成 · Auto VRAM",
        nativeGeneration:{enabled:true,kind:"video",label:"Tela H3 Ref2VA"},
        promptFormat:"h3-ref2va",
        parameters:[
            {key:"prompt",type:"textarea",label:"六段式提示词",required:true,description:"按 <Picture N> 引用有序图片。"},
            {key:"size",type:"select",label:"分辨率 / MP",options:[...telaSizes],default:telaSizeDefault},
            {key:"frames",type:"select",label:"推荐帧数（24fps）",options:frames,default:243,description:"按实测分辨率与帧数选择；片长仅供参考。"},
            {key:"mode",type:"select",label:"生成模式",options:["direct","window"],default:"direct",description:"直出优先；固定窗口按分辨率使用 243 或 141 帧、39 帧重叠。"},
            {key:"text",type:"select",label:"文本编码器",options:["int8","int4"],default:"int8"},
            {key:"seed",type:"number",label:"随机种子",min:0,max:Number.MAX_SAFE_INTEGER,step:1,default:31021},
        ],
        inputs:[{role:"reference",kind:"image",min:1,max:9,label:"有序参考图"}],
        output:{kind:"video",nodeId:"tela",field:"video"},loras:["LightX2V 8-step"],
        resourceState:"ready",missingResources:[],
    }]};
}
const parameters=z.object({prompt:z.string(),size:z.enum(telaSizes).default(telaSizeDefault),frames:z.number().int(),mode:z.enum(["direct","window"]),text:z.enum(["int8","int4"]),seed:z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)}).strict();
export function telaNativeRequest(request:LocalWorkflowRequest):TelaTaskRequest{
    if(request.workflowId!==telaWorkflowId||request.entryPoint!=="native"||request.revision!==telaRevision)throw invalid("Tela 模型版本或入口无效，请刷新");
    const parsed=parameters.safeParse(request.parameters);
    if(!parsed.success)throw invalid("Tela 参数无效");
    const p=parsed.data;
    const profileIssue=telaProfileIssue(p.size,p.frames,p.mode);if(profileIssue)throw invalid(profileIssue);
    if(request.inputs.length<1||request.inputs.length>9||request.inputs.some(i=>i.kind!=="image"||i.role!=="reference"||i.collection!=="images"))throw invalid("Tela 需要1–9张本地有序参考图");
    const issue=h3PromptIssue(p.prompt.trim(),request.inputs.length);
    if(issue)throw invalid(issue);
    const result=telaRequestSchema.safeParse({...p,refs:request.inputs.map(i=>i.key)});
    if(!result.success)throw invalid("Tela 参数超出范围");
    return result.data;
}
