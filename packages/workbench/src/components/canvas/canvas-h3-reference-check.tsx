import { h3InputGroups, h3MediaIssue } from "@workbench/lib/canvas/h3-reference-check";
import { h3PromptFormatIssue, type NativeWorkflowDescriptor } from "@infinite-canvas/shared/local-workflow";
import type { ReadonlyCanvasNode } from "@infinite-canvas/plugin-sdk";
import type { ScopeBinding } from "@infinite-canvas/plugin-sdk/runtime";
import { CanvasNodeType } from "@infinite-canvas/shared/canvas/schema/canvas";
import { getGroupResourceNodes } from "@workbench/lib/canvas/canvas-resource-references";
import { readNodeResource } from "@workbench/lib/canvas/node-registry";
import { nativeInputKey, nativeWorkflowMedia } from "@workbench/lib/canvas/native-workflow-request";

export function CanvasH3ReferenceCheck({ prompt, media, descriptor, nodes, connectedNodes, scope, inputError }: {
    prompt: string; media: ReturnType<typeof nativeWorkflowMedia>; descriptor: NativeWorkflowDescriptor;
    nodes: readonly ReadonlyCanvasNode[]; connectedNodes: readonly ReadonlyCanvasNode[]; scope: ScopeBinding;
    inputError?: string;
}) {
    const labels = {image:"图片",video:"视频",audio:"音频"};
    const tags = {image:"Picture",video:"Video",audio:"Audio"};
    const descriptions = {image:"角色、场景、道具",video:"动作、表演、运镜",audio:"声音、语气、节奏"};
    const tela=descriptor.id==="tela-h3-ref2va";
    const groups=h3InputGroups(prompt,descriptor.inputs,{image:media.image.length,video:media.video.length,audio:media.audio.length});
    const active=groups.filter(g=>g.role||g.required||g.connected);
    const syntax=prompt.trim()?h3PromptFormatIssue(prompt):undefined;
    const messages=new Set<string>();
    if(inputError)messages.add(inputError);
    if(syntax)messages.add(syntax);
    const connections=[...new Map(connectedNodes.flatMap(node=>node.type===CanvasNodeType.Group
        ?getGroupResourceNodes(node.id,nodes,"render",scope):[node]).map(node=>[node.id,node])).values()];
    for(const node of connections){
        const resource=readNodeResource(node,"render",scope);
        if(!resource)messages.add(`${node.title}：暂无可用内容`);
        else if(resource.kind!=="text"&&descriptor.inputs.some(role=>role.kind===resource.kind)&&!media[resource.kind].some(item=>item.id===node.id))
            messages.add(`${node.title}：未选为输入`);
    }
    const row="flex min-w-0 items-baseline justify-between gap-2";
    const warn="text-amber-600 dark:text-amber-400";
    const info="text-muted-foreground";
    return <section data-h3-reference-check className="mb-2 space-y-1 text-xs">
        <div className={row}><strong>输入参数</strong><span className={info}>{prompt.trim()?"文本已填写":"待填写文本"}</span></div>
        {active.map(g=>{
            const items=media[g.kind];
            const description=tela&&g.kind==="video"?"视频引导":tela&&g.kind==="audio"?"外部音轨":descriptions[g.kind];
            const missing=g.check.slots.filter(s=>s.index>g.connected);
            const bad=g.unsupported||g.minimumMissing||g.connected>(g.role?.max??0);
            return <div key={g.kind} className="min-w-0">
                <div className={row}>
                    <span title={description}>{labels[g.kind]} <span className={info}>{description}</span></span>
                    <span className={bad?warn:info}>{g.unsupported?"不支持":`${g.connected} / ${g.role?.max??0}`}</span>
                </div>
                {items.map((item,i)=>{
                    const issue=g.unsupported?"不支持":i>=(g.role?.max??0)?"超限":!nativeInputKey(item,g.kind==="image"?"images":"media")?"未保存":h3MediaIssue(g.kind,item,descriptor.id);
                    const slot=g.check.slots.find(s=>s.index===i+1);
                    return <div key={item.id} className={row+" pl-2"} title={slot?.context}>
                        <span className="truncate" title={item.name}>{tags[g.kind]} {i+1} · {item.name}</span>
                        <span className={"shrink-0 "+(issue?warn:info)}>{issue??"已接入"}</span>
                    </div>;
                })}
                {missing.map(s=><div key={s.index} className={row+" pl-2 "+warn}><span className="truncate" title={s.context}>{tags[g.kind]} {s.index}</span><span>未接入</span></div>)}
            </div>;
        })}
        {[...messages].map(message=><p key={message} className={warn}>{message}</p>)}
    </section>;
}
