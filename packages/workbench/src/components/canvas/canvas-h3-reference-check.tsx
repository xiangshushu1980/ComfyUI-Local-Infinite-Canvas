import { inspectH3References } from "@workbench/lib/canvas/h3-reference-check";
import type { NativeWorkflowDescriptor } from "@infinite-canvas/shared/local-workflow";
import type { ReadonlyCanvasNode } from "@infinite-canvas/plugin-sdk";
import type { ScopeBinding } from "@infinite-canvas/plugin-sdk/runtime";
import { CanvasNodeType } from "@infinite-canvas/shared/canvas/schema/canvas";
import { getGroupResourceNodes } from "@workbench/lib/canvas/canvas-resource-references";
import { readNodeResource } from "@workbench/lib/canvas/node-registry";
import { nativeInputKey, nativeWorkflowMedia } from "@workbench/lib/canvas/native-workflow-request";

export function CanvasH3ReferenceCheck({ prompt, media, descriptor, nodes, connectedNodes, scope, inputError, promptError, onConnect }: {
    prompt: string; media: ReturnType<typeof nativeWorkflowMedia>; descriptor: NativeWorkflowDescriptor;
    nodes: readonly ReadonlyCanvasNode[]; connectedNodes: readonly ReadonlyCanvasNode[]; scope: ScopeBinding;
    inputError?: string; promptError?: string; onConnect: () => void;
}) {
    const typeLabels = { image: "图片", video: "视频", audio: "音频", text: "文本" };
    const roleLabels = { image: "参考图", video: "参考视频", audio: "参考音频" };
    const groups = (["image","video","audio"] as const).map(kind=>{
        const role=descriptor.inputs.find(role=>role.kind===kind);
        const items=media[kind], max=role?.max??0,min=role?.min??0;
        const check=inspectH3References(prompt,items.length,max,kind);
        const required=Math.max(min,check.slots.at(-1)?.index??0);
        return {kind,role,items,max,min,check,required,missing:Math.max(0,required-items.length)};
    });
    const active=groups.filter(g=>g.role||g.items.length||g.check.slots.length);
    const missing=active.reduce((n,g)=>n+g.missing,0);
    const unsaved=active.some(g=>g.items.some(item=>!nativeInputKey(item,g.kind==="image"?"images":"media")));
    const extra=active.some(g=>g.items.length>g.max||g.check.unused.length>0);
    const badNumbers=active.some(g=>g.check.invalid.length||g.check.gaps.length);
    const aliases=[...active.flatMap(g=>g.check.named),...groups[0].check.unsupported.filter(label=>label.startsWith("@[")&&(/video|视频/i.test(label)?groups[1].role:groups[2].role))];
    const unsupported=groups[0].check.unsupported.filter(label=> /video|视频/i.test(label)?!groups[1].role : /audio|音频/i.test(label)?!groups[2].role : true);
    const connections = [...new Map(connectedNodes.flatMap(node => node.type === CanvasNodeType.Group
        ? getGroupResourceNodes(node.id, nodes, "render", scope) : [node]).map(node => [node.id,node])).values()];
    const issues = connections.flatMap(node => {
        const resource = readNodeResource(node, "render", scope);
        if (!resource) return [{title:node.title, text:"暂无可用内容"}];
        const kind = resource.kind;
        if (kind === "text") return [];
        if (!descriptor.inputs.some(role => role.kind === kind)) return [{title:node.title, text:`类型不匹配：${typeLabels[kind]}`}];
        if (!media[kind].some(item => item.id === node.id)) return [{title:node.title, text:"已连接但未被选为输入"}];
        return [];
    });
    const attachmentIssue = inputError || issues.length || unsaved || extra || missing || badNumbers || unsupported.length;
    const status = issues.length || inputError || unsupported.length ? "接入有问题" : missing ? "缺少参考素材" : unsaved ? "素材未保存" : extra ? "参考素材需核对" : badNumbers ? "编号需核对" : "接入成功";
    const formatIssue = !prompt.trim() ? "待填写" : promptError || aliases.length || unsupported.length ? "格式待调整" : "格式通过";
    return <details data-h3-reference-check className="mb-2 text-xs">
        <summary className="cursor-pointer select-none">
            输入 · {active.filter(g=>g.kind==="image"||g.items.length||g.required).map(g=>`${roleLabels[g.kind]} ${g.items.length}/${g.required}`).join(" · ")}
            <span className={attachmentIssue ? "ml-2 text-amber-600 dark:text-amber-400" : "ml-2 text-emerald-600 dark:text-emerald-400"}>{status}</span>
            {formatIssue !== "格式通过" && <span className="ml-2 text-muted-foreground">· 提示词{formatIssue}</span>}
        </summary>
        <div className="mt-2 max-h-48 space-y-2 overflow-y-auto">
            <div><strong>提示词 · 文本</strong><div className="opacity-70">描述视频内容、动作、镜头和声音。{formatIssue}</div></div>
            {active.map(g=>{
                const indices=new Set([...g.check.slots.map(slot=>slot.index),...Array.from({length:Math.max(g.items.length,g.min)},(_,i)=>i+1)]);
                const unit=g.kind==="image"?"张":"段";
                return <section key={g.kind}>
                    <strong>{roleLabels[g.kind]} · {typeLabels[g.kind]}（{g.role?`${g.min}–${g.max} ${unit}`:"不支持"}）</strong>
                    {g.kind==="video"&&g.role&&<div className="opacity-70">2–15 秒，仅画面参考；声音请单独连接音频。</div>}
                    {g.kind==="audio"&&g.role&&<div className="opacity-70">独立声音参考，最长 15 秒。</div>}
                    {[...indices].sort((a,b)=>a-b).map(index=>{
                        const slot=g.check.slots.find(s=>s.index===index),item=g.items[index-1];
                        const problem=index>g.max?"超出上限":!item?"未接入":!nativeInputKey(item,g.kind==="image"?"images":"media")?"未保存":!slot?"多余输入":undefined;
                        return <div key={index} className="border-t border-current/10 pt-1">
                            <div className="flex justify-between gap-2"><strong>{roleLabels[g.kind]} {index}</strong><span className={problem?"text-amber-600 dark:text-amber-400":"text-emerald-600 dark:text-emerald-400"}>{problem??"接入成功"}</span></div>
                            {slot?.context&&<div className="break-words opacity-75">{slot.context}</div>}
                            {item&&<div className="truncate" title={item.name}>{item.name}</div>}
                        </div>;
                    })}
                    {g.check.gaps.length>0&&<p>缺少编号：{g.check.gaps.join("、")}</p>}
                </section>;
            })}
            {issues.map((issue,i)=><p key={i} className="text-amber-600 dark:text-amber-400">{issue.title} · {issue.text}</p>)}
            {inputError&&<p className="text-destructive">{inputError}</p>}
            {aliases.length>0&&<p className="text-amber-600 dark:text-amber-400">引用格式待调整：{aliases.join("、")}</p>}
            {unsupported.length>0&&<p className="text-destructive">不支持的引用：{unsupported.join("、")}</p>}
            {promptError&&<p className="text-amber-600 dark:text-amber-400">{promptError}</p>}
            {missing>0&&<button type="button" className="rounded border border-current/20 px-2 py-1" onClick={onConnect}>连接参考素材</button>}
            <p className="opacity-60">接入成功仅表示类型和编号对应，不代表图片内容符合用途。</p>
        </div>
    </details>;
}
