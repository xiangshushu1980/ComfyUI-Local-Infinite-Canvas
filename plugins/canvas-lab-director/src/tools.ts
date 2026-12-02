import {defineCommand} from "@infinite-canvas/plugin-sdk";
import type {PluginContext} from "@infinite-canvas/plugin-sdk";
import {commands,agentTools} from "@infinite-canvas/plugin-sdk/builtin";
import {connectionKey,listInput,refInput,inspectInput,listOutput,observation,readDirector} from "./client";
export const list=defineCommand({id:"canvas-lab-director:list",scope:"project",input:listInput,output:listOutput});
export const resolve=defineCommand({id:"canvas-lab-director:resolve",scope:"project",input:refInput,output:observation});
export const inspect=defineCommand({id:"canvas-lab-director:inspect",scope:"project",input:inspectInput,output:observation});
export function registerTools(ctx:PluginContext){
    const register=<I extends object,O>(command:import("@infinite-canvas/plugin-sdk").Command<I,O>,route:"list"|"resolve"|"inspect",description:string)=>{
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
}
