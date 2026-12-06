import { z } from "zod";
import { h3PromptIssue, telaAudioIssue, telaWorkflowId, type NativeWorkflowCatalog, type LocalWorkflowRequest } from "@infinite-canvas/shared/local-workflow";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { validTelaSize, telaSizeDefault, telaFrames, telaProfileIssue, type TelaTimingSample } from "@infinite-canvas/shared/tela-performance";
import { telaRequestSchema, type TelaTaskRequest } from "./tela-tasks.js";
export const telaRevision = "tela-v0.4.4-ref2va-v4";
const frames = [...telaFrames];
const invalid = (message:string) => new ModelExecutionError("MODEL_CONFIG_MISSING",message);
export function telaCatalog(samples: TelaTimingSample[]=[]):NativeWorkflowCatalog{
    return {executionAvailable:true,telaSamples:samples,catalog:[{
        id:telaWorkflowId,revision:telaRevision,label:"Tela H3 Ref2VA",
        description:"INT8 DiT · LightX2V 8-step · 0.59/0.99 MP · 24fps · 音频生成 · Auto VRAM",
        nativeGeneration:{enabled:true,kind:"video",label:"Tela H3 Ref2VA"},
        promptFormat:"h3-ref2va",
        parameters:[
            {key:"prompt",type:"textarea",label:"H3 提示词",required:true,description:"建议六段式；参考编号用于检查素材，不强制逐项引用。外部音频用于强制音轨，不等同多音频语义引用。"},
            {key:"size",type:"text",label:"输出尺寸",required:true,default:telaSizeDefault,description:"32 像素对齐；当前验证范围内的宽高。"},
            {key:"frames",type:"select",label:"推荐帧数（24fps）",options:frames,default:243,description:"按实测分辨率与帧数选择；片长仅供参考。"},
            {key:"mode",type:"select",label:"生成模式",options:["direct","window"],default:"direct",description:"直出优先；固定窗口按分辨率使用 243 或 141 帧、39 帧重叠。"},
            {key:"text",type:"select",label:"文本编码器",options:["int8","int4"],default:"int8"},
            {key:"audio",type:"select",label:"音频模式",options:["auto","generate","forced","external","none"],default:"auto",description:"自动：外部音频优先，否则有带音轨的参考视频时保留原音，没有原音时生成音频。"},
            {key:"seed",type:"number",label:"随机种子",min:0,max:Number.MAX_SAFE_INTEGER,step:1,default:31021},
        ],
        inputs:[{role:"reference",kind:"image",min:0,max:9,label:"有序参考图"},{role:"video",kind:"video",min:0,max:1,label:"参考视频"},{role:"audio",kind:"audio",min:0,max:1,label:"外部音频"}],
        output:{kind:"video",nodeId:"tela",field:"video"},loras:["LightX2V 8-step"],
        resourceState:"ready",missingResources:[],
    }]};
}
const parameters=z.object({prompt:z.string(),size:z.string().refine(validTelaSize).default(telaSizeDefault),frames:z.number().int(),mode:z.enum(["direct","window"]),text:z.enum(["int8","int4"]),seed:z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),audio:z.enum(["auto","generate","forced","external","none"]).default("auto")}).strict();
export function telaNativeRequest(request:LocalWorkflowRequest):TelaTaskRequest{
    if(request.workflowId!==telaWorkflowId||request.entryPoint!=="native"||request.revision!==telaRevision)throw invalid("Tela 模型版本或入口无效，请刷新");
    const parsed=parameters.safeParse(request.parameters);
    if(!parsed.success)throw invalid("Tela 参数无效");
    const p=parsed.data;
    const profileIssue=telaProfileIssue(p.size,p.frames,p.mode);if(profileIssue)throw invalid(profileIssue);
    const images=request.inputs.filter(i=>i.kind==="image"), videos=request.inputs.filter(i=>i.kind==="video"), audios=request.inputs.filter(i=>i.kind==="audio");
    if(images.length>9||videos.length>1||audios.length>1||request.inputs.some(i=>i.kind==="image"?i.role!=="reference"||i.collection!=="images":i.role!==i.kind||i.collection!=="media"))throw invalid("Tela 支持0–9张参考图、0–1段视频、0–1段外部音频");
    const audioIssue=telaAudioIssue(p.audio,videos.length,audios.length);if(audioIssue)throw invalid(audioIssue);
    const issue=h3PromptIssue(p.prompt.trim(),{image:images.length,video:videos.length,audio:audios.length});
    if(issue)throw invalid(issue);
    const result=telaRequestSchema.safeParse({...p,refs:images.map(i=>i.key),video:videos[0]?.key,audioRef:audios[0]?.key});
    if(!result.success)throw invalid("Tela 参数超出范围");
    return result.data;
}
