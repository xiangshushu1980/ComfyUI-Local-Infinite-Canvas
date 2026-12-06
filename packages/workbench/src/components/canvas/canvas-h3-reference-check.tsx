import { h3InputGroups, h3MediaIssue } from "@workbench/lib/canvas/h3-reference-check";
import { h3PromptFormatIssue, type NativeWorkflowDescriptor } from "@infinite-canvas/shared/local-workflow";
import type { ReadonlyCanvasNode } from "@infinite-canvas/plugin-sdk";
import type { ScopeBinding } from "@infinite-canvas/plugin-sdk/runtime";
import { CanvasNodeType } from "@infinite-canvas/shared/canvas/schema/canvas";
import { getGroupResourceNodes } from "@workbench/lib/canvas/canvas-resource-references";
import { readNodeResource } from "@workbench/lib/canvas/node-registry";
import { nativeInputKey, nativeWorkflowMedia } from "@workbench/lib/canvas/native-workflow-request";

export function CanvasH3ReferenceCheck({ prompt, media, descriptor, nodes, connectedNodes, scope, inputError, onConnect, onUseCompatible }: {
    prompt: string; media: ReturnType<typeof nativeWorkflowMedia>; descriptor: NativeWorkflowDescriptor;
    nodes: readonly ReadonlyCanvasNode[]; connectedNodes: readonly ReadonlyCanvasNode[]; scope: ScopeBinding;
    inputError?: string; onConnect: () => void; onUseCompatible?: () => void;
}) {
    const labels = {image:"参考图",video:"参考视频",audio:"参考音频"};
    const groups=h3InputGroups(prompt,descriptor.inputs,{image:media.image.length,video:media.video.length,audio:media.audio.length});
    const active=groups.filter(g=>g.required||g.connected);
    const unsupported=active.filter(g=>g.unsupported);
    const syntax=prompt.trim()?h3PromptFormatIssue(prompt):undefined;
    const connections=[...new Map(connectedNodes.flatMap(node=>node.type===CanvasNodeType.Group
        ?getGroupResourceNodes(node.id,nodes,"render",scope):[node]).map(node=>[node.id,node])).values()];
    const issues=connections.flatMap(node=>{
        const resource=readNodeResource(node,"render",scope);
        if(!resource)return [{title:node.title,text:"暂无可用内容"}];
        if(resource.kind==="text")return [];
        if(!descriptor.inputs.some(role=>role.kind===resource.kind))return [];
        if(!media[resource.kind].some(item=>item.id===node.id))return [{title:node.title,text:"已连接但未被选为输入"}];
        return [];
    });
    const rowClass="flex min-w-0 items-baseline justify-between gap-2";
    const warn="text-amber-600 dark:text-amber-400";
    const good="text-emerald-600 dark:text-emerald-400";
    return <section data-h3-reference-check className="mb-2 space-y-1 text-xs">
        <div className={rowClass}><strong>输入参数</strong><span className={!prompt.trim()||syntax?warn:good}>{!prompt.trim()?"等待提示词":syntax?"提示词格式待调整":"提示词格式正确"}</span></div>
        {syntax&&<p className={warn}>{syntax}</p>}
        {active.map(g=>{
            const items=media[g.kind];
            const indices=[...new Set([...g.check.slots.map(s=>s.index),...Array.from({length:items.length},(_,i)=>i+1)])].sort((a,b)=>a-b);
            const invalidMedia=items.some(item=>!nativeInputKey(item,g.kind==="image"?"images":"media")||h3MediaIssue(g.kind,item,descriptor.id));
            return <div key={g.kind} className="rounded-md border border-current/10 px-2 py-1">
                <div className={rowClass}><strong>{labels[g.kind]} {g.connected}/{g.required}</strong><span className={g.unsupported||g.missing||g.check.unused.length||g.check.invalid.length||invalidMedia||g.check.gaps.length?warn:good}>{g.unsupported?"当前模型不支持":g.missing?`缺少 ${g.missing}`:g.check.unused.length?`多余 ${g.check.unused.length}`:g.check.invalid.length?"超过上限":g.check.gaps.length?"编号不连续":invalidMedia?"素材需调整":"数量匹配"}</span></div>
                {indices.map(index=>{
                    const slot=g.check.slots.find(s=>s.index===index),item=items[index-1];
                    const mediaIssue=item?h3MediaIssue(g.kind,item,descriptor.id):undefined;
                    const problem=g.unsupported?"不支持":index>(g.role?.max??0)?"超限":!slot?"多余":!item?"待连接":!nativeInputKey(item,g.kind==="image"?"images":"media")?"未保存":mediaIssue;
                    return <div key={index} className="mt-1 min-w-0">
                        <div className={rowClass}><span className="truncate" title={item?.name}>{labels[g.kind]} {index}{item?` · ${item.name}`:""}</span><span className={"shrink-0 "+(problem?warn:good)}>{problem??"已接入"}</span></div>
                        {slot?.context&&<div className="truncate opacity-70" title={slot.context}>{slot.context}</div>}
                    </div>;
                })}
            </div>;
        })}
        {unsupported.length>0&&onUseCompatible&&<button type="button" className="rounded border border-current/20 px-2 py-1" onClick={onUseCompatible}>切换 ComfyUI H3（支持视频和音频）</button>}
        {groups.some(g=>!g.unsupported&&g.minimumMissing>0)&&<p className={warn}>{groups.filter(g=>!g.unsupported&&g.minimumMissing>0).map(g=>`当前模型至少需要 ${g.role?.min} 个${labels[g.kind]}`).join("；")}</p>}
        {issues.map((issue,i)=><p key={i} className={warn}>{issue.title} · {issue.text}</p>)}
        {inputError&&!unsupported.length&&<p className="text-destructive">{inputError}</p>}
        {groups.some(g=>g.role&&g.missing>0)&&<button type="button" className="rounded border border-current/20 px-2 py-1" onClick={onConnect}>连接参考素材</button>}
        <p className="opacity-60">按提示词编号对应；已接入不代表内容符合用途。</p>
    </section>;
}
