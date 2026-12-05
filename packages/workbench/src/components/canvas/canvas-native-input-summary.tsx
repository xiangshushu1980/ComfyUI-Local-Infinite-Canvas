import type { NativeWorkflowDescriptor } from "@infinite-canvas/shared/local-workflow";
import type { ReadonlyCanvasNode, ReadonlyCanvasConnection } from "@infinite-canvas/plugin-sdk";
import type { ScopeBinding } from "@infinite-canvas/plugin-sdk/runtime";
import { CanvasNodeType } from "@infinite-canvas/shared/canvas/schema/canvas";
import { parseComposerTokens } from "@infinite-canvas/shared/canvas/config-references";
import { getGroupResourceNodes } from "@workbench/lib/canvas/canvas-resource-references";
import { nativeInputKey, nativeRoleLabel, nativeWorkflowMedia } from "@workbench/lib/canvas/native-workflow-request";
import { readNodeResource } from "@workbench/lib/canvas/node-registry";

export function CanvasNativeInputSummary({ descriptor, nodeId, nodes, connections, scope, prompt, media }: {
    descriptor: NativeWorkflowDescriptor;
    nodeId: string;
    nodes: readonly ReadonlyCanvasNode[];
    connections: readonly ReadonlyCanvasConnection[];
    scope: ScopeBinding;
    prompt: string;
    media: ReturnType<typeof nativeWorkflowMedia>;
}) {
    const tokens = parseComposerTokens(prompt);
    const mentions = tokens.flatMap(token => token.type === "reference" ? [token.nodeId] : []);
    const links = connections.filter(connection => connection.kind !== "business" && connection.toNodeId === nodeId).map(connection => {
        const node = nodes.find(item => item.id === connection.fromNodeId);
        return { connection, node };
    });
    return <details className="mb-2 text-xs text-muted-foreground" open>
        <summary className="cursor-pointer select-none">
            {descriptor.inputs.length ? descriptor.inputs.map(role =>
                `${nativeRoleLabel(role)} ${media[role.kind].length} / ${role.max}（${role.min ? `至少 ${role.min} 个` : "可选"}）`).join(" · ")
                : "仅接收提示词和标量参数 · 无图片、视频或音频输入"}
        </summary>
        {links.length > 0 && <ul className="mt-1 max-h-24 space-y-0.5 overflow-y-auto pl-3">
            {links.flatMap(({ connection, node }) => {
                if (!node) return <li key={connection.id}>连接的节点已不存在</li>;
                const members = node.type === CanvasNodeType.Group ? getGroupResourceNodes(node.id, nodes, "render", scope) : [node];
                if (!members.length) return <li key={connection.id}>{node.title} · 组内没有可用素材</li>;
                return members.map(member => {
                    const resource = readNodeResource(member, "render", scope);
                    let reason: string;
                    if (!resource) reason = "暂无可用内容";
                    else if (resource.kind === "text") reason = !mentions.length || mentions.includes(node.id)
                        ? "作为提示词文字" : "未在提示词中引用";
                    else {
                        const role = descriptor.inputs.find(role => role.kind === resource.kind);
                        const index = media[resource.kind].findIndex(item => item.id === member.id);
                        reason = !role ? "该工作流不支持此类输入"
                            : index < 0 ? "未在提示词中引用"
                            : index >= role.max ? "超出输入数量上限"
                            : !nativeInputKey(resource, resource.kind === "image" ? "images" : "media") ? "需先保存至本地工作区"
                            : `${nativeRoleLabel(role)} ${index + 1}${descriptor.promptFormat === "h3-ref2va" ? ` · <Picture ${index + 1}>` : ""}`;
                    }
                    return <li key={`${connection.id}:${member.id}`}>{member.title || member.id} · {reason}</li>;
                });
            })}
        </ul>}
    </details>;
}
