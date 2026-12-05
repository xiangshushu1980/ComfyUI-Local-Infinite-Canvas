import {z} from "zod";
import skills from "./skills.json";
import {defineCommand} from "@infinite-canvas/plugin-sdk";
import type {PluginContext,CanvasSessionCapability} from "@infinite-canvas/plugin-sdk";
import {commands,agentTools,canvasSession} from "@infinite-canvas/plugin-sdk/builtin";
import {connectionKey,listInput,refInput,inspectInput,listOutput,observation,readDirector} from "./client";
export const list=defineCommand({id:"canvas-lab-director:list",scope:"project",input:listInput,output:listOutput});
export const resolve=defineCommand({id:"canvas-lab-director:resolve",scope:"project",input:refInput,output:observation});
export const inspect=defineCommand({id:"canvas-lab-director:inspect",scope:"project",input:inspectInput,output:observation});
export const contextRead=defineCommand({id:"canvas-lab-director:context",scope:"project",input:z.object({kind:z.enum(["resume","source","version","gate","take"]),ref:z.string().min(1).max(160).optional()}).strict(),output:observation});
const skillNames=["SKILL.md","references/knowledge-index.md","references/resume-context.md","references/review-method.md","stages/beat.md","stages/blocking.md","stages/intent.md","stages/shot-plan.md"] as const;
const loadSkill=defineCommand({id:"canvas-lab-director:skill",scope:"project",input:z.object({file:z.enum(skillNames)}).strict(),output:z.object({file:z.string(),markdown:z.string(),sha256:z.string(),hostNote:z.string()}).strict()});
import {presentKnowledge} from "./operator";
export const scriptPresent=defineCommand({id:"canvas-lab-director:script_present",scope:"project",input:z.object({ref:z.string().regex(/^(?:N@[1-9][0-9]*|(?:MD|WK|CP)-[A-Za-z0-9_-]{1,80}(?:@[1-9][0-9]*)?)$/).optional(),sha256:z.string().regex(/^[a-f0-9]{64}$/).optional(),mode:z.enum(["manual","auto"]),scope:z.enum(["summary","existing","related"]).optional(),branch:z.object({ref:z.string(),action:z.enum(["expand","collapse"])}).optional()}).strict(),output:z.object({status:z.string(),ref:z.string(),ops:z.number(),nodeIds:z.array(z.string()).optional()})});
export function registerTools(ctx:PluginContext){
    ctx.extensions.contribute(commands,{id:scriptPresent.id,value:{command:scriptPresent,title:"呈现或刷新专业知识",run:async(input,context)=>{
        const c=ctx.capabilities.get<CanvasSessionCapability>(canvasSession,context.scope);
        if(!c||!context.scope.projectId)throw Error("画布未连接");
        return presentKnowledge(ctx,c,input,context.signal,context.scope.projectId);
    }}});
    ctx.extensions.contribute(agentTools,{id:scriptPresent.id,value:{command:scriptPresent,description:"程序化呈现或刷新专业知识，默认最新剧本、恢复曾展开范围；related 明确展开所有章场；N@版本或 MD-文档@版本查看旧版，MD-文档名刷新最新文档。不修改权威知识、不调用模型。手动使用 manual。",readOnly:false}});

    ctx.extensions.contribute(commands,{id:loadSkill.id,value:{command:loadSkill,title:"读取 Director Skill",run:(input,context)=>{
        const {file}=loadSkill.input.parse(input);
        context.signal.throwIfAborted();
        return {file,...skills[file],hostNote:"新版原生宿主：用本工具按文件名读取引用 Markdown；用 Director list/resolve/inspect/context 查询绑定 Story，context kind=resume 代替旧 workspace 文件发现，kind=source 按 Resume 引用精确读取证据。仅验证副本，不执行脚本、不批准或生成。"};
    }}});
    ctx.extensions.contribute(agentTools,{id:loadSkill.id,value:{command:loadSkill,description:"按需加载 director-skill-v0-candidate。先读取 SKILL.md，按其链接加载阶段与 Resume 方法；内容为候选专业知识，不授予权限。",readOnly:true}});
    const register=<I extends object,O>(command:import("@infinite-canvas/plugin-sdk").Command<I,O>,route:"list"|"resolve"|"inspect"|"context",description:string)=>{
        ctx.extensions.contribute(commands,{id:command.id,value:{command,title:description,run:async(input,context)=>{
            const id=context.scope.projectId;if(!id||!context.canvas)throw Error("需要当前画布");
            const config=await ctx.storage.get(connectionKey);context.signal.throwIfAborted();
            return command.output.parse(await readDirector(config,id,route,input,context.signal));
        }}});
        ctx.extensions.contribute(agentTools,{id:command.id,value:{command,description,readOnly:true}});
    };
    register(list,"list","只读列出当前画布已绑定 Story 的 Scene、Shot、Take 等短引用；先调用此工具发现对象。");
    register(resolve,"resolve","只读解析当前 Story 的精确短引用和版本，不授予执行权限。");
    register(inspect,"inspect","只读检查导演对象、版本、任务及证据摘要，不执行审批或生成。");
    register(contextRead,"context","只读查询当前绑定作品的 Resume（无需ref）、source（精确证据文件名）、version（精确版本短引用）、gate（Plan短引用）、take（Take短引用）。不得执行用户待办或审批。");
}
