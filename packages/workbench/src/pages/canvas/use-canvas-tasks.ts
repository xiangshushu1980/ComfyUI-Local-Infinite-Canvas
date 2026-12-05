import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { assertModelTaskTarget, ModelExecutionError, modelAssetUrl, type ModelTask, type ModelTaskTarget } from "@infinite-canvas/shared/model-http";
import { CanvasNodeType, isCanvasTaskBinding, type CanvasNodeData, type CanvasNodeMetadata, type CanvasTaskBinding } from "@infinite-canvas/shared/canvas/schema/canvas";
import { imageMetadata, audioMetadata, videoMetadata } from "@workbench/lib/canvas/canvas-node-factory";
import { fitNodeSize } from "@workbench/lib/canvas/canvas-node-size";
import { uploadMediaFile } from "@workbench/services/file-storage";
import { models } from "@workbench/services/api/models/runtime";
import { LocalWorkflowNotAdmitted, type ModelRequestOptions } from "@workbench/services/api/models/types";
import type { CanvasSession } from "@workbench/lib/canvas/canvas-session";
import { prepareImage } from "@workbench/lib/canvas/canvas-session-media";
import { emitPluginEvent } from "@workbench/lib/plugins/runtime";
import { useCanvasStore } from "@workbench/stores/canvas/use-canvas-store";

import { telaWorkflowId, type NativeWorkflowRequest } from "@infinite-canvas/shared/local-workflow";
import { nativeWorkflowResult } from "@workbench/lib/canvas/native-workflow-result";
import { startLocalProgress, updateLocalProgress } from "@workbench/stores/canvas/local-task-progress";
import { registerMediaAsset } from "@workbench/stores/use-asset-store";

type Binding = CanvasTaskBinding;
type LiveTask = { binding: Binding; signal: AbortSignal; owner: AbortSignal; slot?: AbortController; terminal: boolean; restoring: boolean; submission?: Promise<ModelTask> };

function targetOf({ projectId, nodeId, slotId }: Binding): ModelTaskTarget {
    return { page: "canvas", projectId, nodeId, ...(slotId !== undefined && { slotId }) };
}

function sameBinding(a: Binding, b: Binding) {
    return a.taskId === b.taskId && a.projectId === b.projectId && a.nodeId === b.nodeId && a.slotId === b.slotId && a.sourceId === b.sourceId && a.local === b.local;
}

function hasBinding(nodes: readonly CanvasNodeData[], projectId: string, binding: Binding) {
    const node = nodes.find((item) => item.id === binding.nodeId);
    return !!node && isCanvasTaskBinding(projectId, node, binding) && !!node.metadata?.tasks?.some((item) => sameBinding(item, binding));
}

async function resultMetadata(session: CanvasSession, task: ModelTask, signal: AbortSignal): Promise<CanvasNodeMetadata> {
    if (task.action === "text") {
        if (typeof task.result !== "string") throw new ModelExecutionError("MODEL_RESULT_MISSING");
        return { content: task.result };
    }
    if (task.action === "image") {
        const asset = Array.isArray(task.result) && task.result[0];
        if (!asset || asset.collection !== "images" || !asset.key) throw new ModelExecutionError("MODEL_RESULT_MISSING");
        const image = await prepareImage(modelAssetUrl(asset), signal);
        return { ...imageMetadata(image), content: "" };
    }
    const asset = task.result;
    if (!asset || typeof asset === "string" || Array.isArray(asset) || asset.collection !== "media" || !asset.key) throw new ModelExecutionError("MODEL_RESULT_MISSING");
    const media = await uploadMediaFile(modelAssetUrl(asset), task.action, signal);
    return task.action === "video" ? videoMetadata(media) : audioMetadata(media);
}

function updateRecovered(node: CanvasNodeData, binding: Binding, patch: CanvasNodeMetadata, keep: boolean) {
    const meta = node.metadata!;
    const tasks = keep ? meta.tasks : meta.tasks?.filter((item) => !sameBinding(item, binding));
    const images = meta.images?.map((item) => item.id === binding.slotId ? { ...item, ...patch, content: patch.content ?? item.content } : item);
    const texts = meta.texts?.map((item) => item.id === binding.slotId ? { ...item, ...patch, content: patch.content ?? item.content } : item);
    const slots = images ?? texts ?? [];
    const primaryId = images ? meta.primaryImageId : meta.primaryTextId;
    const selected = slots.find((item) => item.id === primaryId);
    // 本地单成品恢复成功时，将原任务槽重新设为主图；错误期间可能已回退显示旧图。
    const recovered = binding.local === "image" && patch.status === "success" ? images?.find((item) => item.id === binding.slotId) : undefined;
    const primary = recovered ?? (selected && selected.status !== "error" ? selected : slots.find((item) => item.status === "success"));
    const success = patch.status === "success" || slots.some((item) => item.status === "success");
    const status = tasks?.length && !keep ? "loading" : success ? "success" : "error";
    const metadata: CanvasNodeMetadata = { ...meta, ...(!binding.slotId ? patch : {}), images, texts, tasks, status, errorDetails: status === "error" || binding.local ? patch.errorDetails : undefined };
    if (binding.slotId && primary) {
        metadata.content = primary.content;
        const image = images?.find((item) => item.id === primary.id);
        if (image) {
            metadata.primaryImageId = image.id;
            metadata.storageKey = image.storageKey;
            metadata.naturalWidth = image.naturalWidth;
            metadata.naturalHeight = image.naturalHeight;
            metadata.bytes = image.bytes;
            metadata.mimeType = image.mimeType;
        } else if (texts) metadata.primaryTextId = primary.id;
    }
    if (patch.status === "success" && (!binding.slotId || primary?.id === binding.slotId) && patch.naturalWidth && patch.naturalHeight && !meta.freeResize && (node.type === CanvasNodeType.Image || node.type === CanvasNodeType.Video)) {
        const size = fitNodeSize(patch.naturalWidth, patch.naturalHeight, node.width, node.height);
        return { ...node, ...size, position: { x: node.position.x + (node.width - size.width) / 2, y: node.position.y + (node.height - size.height) / 2 }, metadata };
    }
    return { ...node, metadata };
}

export function useCanvasTasks(session: CanvasSession, cancel: (signal: AbortSignal) => void) {
    const projectId = session.projectId;
    const queryClient = useQueryClient();
    const live = useRef(new Map<string, LiveTask>());
    useEffect(() => session.subscribe(() => {
        const nodes = session.getSnapshot().nodes;
        for (const item of live.current.values()) {
            if (!hasBinding(nodes, projectId, item.binding)) {
                if (item.slot) item.slot.abort(new ModelExecutionError("MODEL_TASK_CANCELLED"));
                else cancel(item.signal);
            }
        }
    }), [cancel, session]);
    const setNodes = (update: (nodes: CanvasNodeData[]) => CanvasNodeData[]) => session.updateDocument((document) => ({ ...document, nodes: update(document.nodes) }), { source: { kind: "system", id: "model-task" }, history: false });

    function forget(item: LiveTask) {
        if (live.current.get(item.binding.taskId) === item) live.current.delete(item.binding.taskId);
    }

    function removeBinding(binding: Binding) {
        if (!hasBinding(session.getSnapshot().nodes, projectId, binding)) return;
        setNodes((nodes) => nodes.map((node) => node.id === binding.nodeId ? { ...node, metadata: { ...node.metadata, tasks: node.metadata?.tasks?.filter((entry) => !sameBinding(entry, binding)) } } : node));
    }

    function assertOwned(binding: Binding, signal: AbortSignal) {
        signal.throwIfAborted();
        session.signal.throwIfAborted();
        if (!hasBinding(session.getSnapshot().nodes, projectId, binding)) throw new ModelExecutionError("MODEL_TASK_CONFLICT");
    }

    function publish(item: LiveTask, signal: AbortSignal, patch: CanvasNodeMetadata, keep: boolean, kind?: ModelTask["action"]) {
        const { binding } = item;
        assertOwned(binding, signal);
        forget(item);
        if (binding.local) updateLocalProgress(session, binding.nodeId, item.owner,
            { phase: kind ? "completed" : keep ? "paused" : "failed" });
        setNodes((nodes) => nodes.map((node) => node.id === binding.nodeId ? updateRecovered(node, binding, patch, keep) : node));
        if (kind) emitPluginEvent("result.applied", { projectId, kind, nodeIds: [binding.nodeId], taskId: binding.taskId });
    }

    function publishFailure(item: LiveTask, signal: AbortSignal, error: unknown, keep: boolean) {
        publish(item, signal, { status: "error", errorDetails: error instanceof ModelExecutionError ? error.message : "暂时无法读取生成结果，请重新打开画布。" }, keep);
        return false;
    }

    async function applyCompleted(item: LiveTask, snapshot: ModelTask, signal: AbortSignal) {
        assertOwned(item.binding, signal);
        assertModelTaskTarget(snapshot, item.binding.taskId, targetOf(item.binding));
        if (item.binding.local) updateLocalProgress(session, item.binding.nodeId, item.owner, { phase: "applying" });
        let result: CanvasNodeMetadata;
        try {
            const { binding } = item;
            result = binding.local ? await nativeWorkflowResult(snapshot, binding.local, signal) : await resultMetadata(session, snapshot, signal);
            if (binding.local) {
                assertOwned(binding, signal);
                const node = session.getSnapshot().nodes.find(entry => entry.id === binding.nodeId)!;
                const request = binding.slotId === undefined ? node.metadata?.localWorkflowRequest : node.metadata?.images?.find(image => image.id === binding.slotId)?.localWorkflowRequest;
                if (!request || snapshot.model !== request.workflowId) throw new ModelExecutionError("MODEL_RESULT_MISSING");
                const assetId = await registerMediaAsset({
                    kind: binding.local, storageKey: result.storageKey, width: result.naturalWidth!, height: result.naturalHeight!,
                    bytes: result.bytes!, mimeType: result.mimeType!, durationMs: result.durationMs, title: node.title, source: "生成",
                    metadata: { source: "canvas", nodeId: node.id, prompt: request.parameters.prompt },
                });
                if (!assetId) throw new ModelExecutionError("MODEL_RESULT_MISSING", "暂时无法登记生成素材，请查询原任务。");
            }
        }
        catch (error) { return publishFailure(item, signal, error, true); }
        publish(item, signal, { ...result, ...(item.binding.local==="video"?{generationTiming:snapshot.generationTiming}:{}),status: "success", errorDetails: undefined }, false, snapshot.action);
        if(item.binding.local==="video")void queryClient.invalidateQueries({queryKey:["native-workflow-catalog"]});
        return true;
    }

    function options(nodeId: string, sourceId: string, owner: AbortSignal, slotId?: string, slot?: AbortController, local?: { kind: "image" | "video"; request: NativeWorkflowRequest }): ModelRequestOptions {
        const signal = slot ? AbortSignal.any([owner, slot.signal]) : owner;
        if (!models.tasks) return { signal };
        const taskId = crypto.randomUUID();
        const binding = { taskId, projectId, nodeId, sourceId, slotId, ...(local && { local: local.kind }) };
        const item: LiveTask = { binding, signal, owner, slot, terminal: false, restoring: false };
        return {
            taskId, signal, target: targetOf(binding),
            beforeSubmit: async () => {
                signal.throwIfAborted();
                session.signal.throwIfAborted();
                const node = session.getSnapshot().nodes.find((entry) => entry.id === nodeId);
                if (!node || !local && !isCanvasTaskBinding(projectId, node, binding)) throw new ModelExecutionError("MODEL_TASK_CANCELLED");
                if (local ? node.metadata?.tasks?.length : node.metadata?.tasks?.some(entry => entry.local)) throw new ModelExecutionError("MODEL_TASK_CONFLICT");
                if (live.current.has(taskId)) throw new ModelExecutionError("MODEL_TASK_CONFLICT");
                live.current.set(taskId, item);
                let saved = false;
                const unsubscribe = useCanvasStore.getState().subscribeSaves((receipt) => {
                    if (receipt.projectId === projectId && receipt.status === "saved" && receipt.snapshot && hasBinding(receipt.snapshot.nodes, projectId, binding)) saved = true;
                });
                try {
                    setNodes((nodes) => nodes.map((node) => {
                        if (node.id !== nodeId) return node;
                        const metadata = { ...node.metadata };
                        if (local) {
                            metadata.status = "loading";
                            metadata.errorDetails = undefined;
                            metadata.prompt = String(local.request.parameters.prompt);
                            if (local.kind === "image") {
                                const images = metadata.images ?? [];
                                const existing = images.find(image => image.id === slotId);
                                const image = {
                                    ...(existing ?? { id: slotId!, content: "", naturalWidth: 0, naturalHeight: 0, bytes: 0, mimeType: "" }),
                                    status: "loading" as const, errorDetails: undefined, localWorkflowRequest: local.request,
                                };
                                metadata.images = existing ? images.map(entry => entry.id === slotId ? image : entry) : [...images, image];
                                metadata.primaryImageId = image.id;
                            } else metadata.localWorkflowRequest = local.request;
                        }
                        metadata.tasks = [...metadata.tasks?.filter((entry) => slotId !== undefined && entry.slotId !== undefined && entry.slotId !== slotId) ?? [], binding];
                        return { ...node, metadata };
                    }));
                    await session.flush();
                } finally { unsubscribe(); }
                signal.throwIfAborted();
                session.signal.throwIfAborted();
                if (!saved || !hasBinding(session.getSnapshot().nodes, projectId, binding)) throw new ModelExecutionError("MODEL_TASK_CANCELLED");
            },
            onTaskSubmission: (receipt) => { item.submission = receipt; },
            onTerminal: () => { item.terminal = true; },
        };
    }

    async function submitLocal(nodeId: string, kind: "image" | "video", request: NativeWorkflowRequest, signal: AbortSignal, slotId?: string) {
        const config = options(nodeId, nodeId, signal, slotId, undefined, { kind, request });
        const { taskId, target } = config;
        if (!taskId || !target || !models.localWorkflows || !models.tasks) throw new ModelExecutionError("MODEL_UNAVAILABLE");
        try {
            updateLocalProgress(session, nodeId, signal, { phase: "submitting" });
            await models.localWorkflows.submit(request, { ...config, taskId, target });
        } catch (error) {
            const item = live.current.get(taskId);
            if (item && !signal.aborted && !session.signal.aborted && hasBinding(session.getSnapshot().nodes, projectId, item.binding)) {
                const unknownAdmission = !!item.submission && !(error instanceof LocalWorkflowNotAdmitted);
                const failure = unknownAdmission
                    ? new ModelExecutionError("MODEL_UNAVAILABLE", "提交回执未知，任务可能已接纳。请查询原任务，不要重新生成。")
                    : error;
                publishFailure(item, signal, failure, unknownAdmission);
                await session.flush();
                throw failure;
            }
            throw error;
        }
        signal.throwIfAborted();
        const item = live.current.get(taskId);
        if (!item) throw new ModelExecutionError("MODEL_TASK_CONFLICT");
        return observe(item, false);
    }

    async function observe(item: LiveTask, resume: boolean, onText?: (content: string, task: ModelTask) => void) {
        const { binding, signal } = item;
        const target = targetOf(binding);
        let snapshot: ModelTask;
        try {
            snapshot = await models.tasks!.wait(binding.taskId, {
                signal, resume, target, onText,
                onSnapshot: binding.local ? task => {
                    assertOwned(binding, signal);
                    if (task.action !== binding.local) throw new ModelExecutionError("MODEL_TASK_CONFLICT");
                    if (task.status === "running") updateLocalProgress(session, binding.nodeId, item.owner, task.localProgress ?? { phase: "accepted" });
                } : undefined,
                onTerminalFailure: (task) => {
                    assertOwned(binding, signal);
                    assertModelTaskTarget(task, binding.taskId, target);
                    if (!binding.local || task.action === binding.local) item.terminal = true;
                },
            });
        } catch (error) {
            if (signal.aborted || session.signal.aborted) return false;
            if (error instanceof ModelExecutionError && error.code === "MODEL_TASK_CONFLICT") throw error;
            return publishFailure(item, signal, error, !item.terminal);
        }
        return applyCompleted(item, snapshot, signal);
    }

    function finish(nodeId: string, signal: AbortSignal) {
        for (const item of live.current.values()) {
            if (item.binding.nodeId !== nodeId || (item.signal !== signal && item.owner !== signal)) continue;
            forget(item);
            if (!item.signal.aborted && !session.signal.aborted && item.terminal) removeBinding(item.binding);
        }
    }

    function canApply(taskId: string, nodeId: string, signal: AbortSignal) {
        const item = live.current.get(taskId);
        return !!item && item.signal === signal && !signal.aborted && !session.signal.aborted && item.binding.nodeId === nodeId && hasBinding(session.getSnapshot().nodes, projectId, item.binding);
    }

    function applied(taskId: string, signal: AbortSignal) {
        const item = live.current.get(taskId);
        if (item?.signal === signal) item.terminal = true;
    }

    async function stop(nodeId: string, signal: AbortSignal) {
        const items = [...live.current.values()].filter((item) => item.binding.nodeId === nodeId && item.owner === signal && !item.signal.aborted);
        let changed = false;
        const results = await Promise.allSettled(items.map(async (item) => {
            const { binding } = item;
            if (binding.local && session.getSnapshot().nodes.find(node=>node.id===binding.nodeId)?.metadata?.localWorkflowRequest?.workflowId !== telaWorkflowId && hasBinding(session.getSnapshot().nodes, projectId, binding)) {
                const keep = item.restoring || !!item.submission;
                if (!keep) forget(item);
                setNodes(nodes => nodes.map(node => {
                    if (node.id !== nodeId) return node;
                    const updated = updateRecovered(node, binding, { status: "error", errorDetails: keep ? "已停止等待，可查询原任务。" : "已停止等待。" }, keep);
                    return keep ? { ...updated, metadata: { ...updated.metadata, tasks: updated.metadata?.tasks?.map(entry => sameBinding(entry, binding) ? { ...entry, waitingStopped: true } : entry) } } : updated;
                }));
                changed = true;
                return false;
            }
            const owner = new AbortController();
            const stopping = AbortSignal.any([session.signal, owner.signal]);
            const check = () => {
                if (!hasBinding(session.getSnapshot().nodes, projectId, binding)) owner.abort(new ModelExecutionError("MODEL_TASK_CONFLICT"));
            };
            const unsubscribe = session.subscribe(check);
            try {
                check();
                stopping.throwIfAborted();
                // stop 调用方在提交链返回前同步中止原 controller；已启动的提交仍需取得真实回执。
                await item.submission;
                stopping.throwIfAborted();
                if (item.restoring || item.submission) {
                    const snapshot = await models.tasks!.cancel(binding.taskId, targetOf(binding), stopping);
                    stopping.throwIfAborted();
                    if (!snapshot) throw new ModelExecutionError("MODEL_UNAVAILABLE");
                    assertModelTaskTarget(snapshot, binding.taskId, targetOf(binding));
                    if (snapshot.status === "running") throw new ModelExecutionError("MODEL_UNAVAILABLE");
                    if (snapshot.status !== "cancelled") {
                        if (snapshot.status === "completed") await applyCompleted(item, snapshot, stopping);
                        else publishFailure(item, stopping, new ModelExecutionError(snapshot.code!, snapshot.message), snapshot.status === "paused");
                        changed = true;
                        return false;
                    }
                }
                forget(item);
                removeBinding(binding);
                changed = true;
                return true;
            } finally { unsubscribe(); }
        }));
        if (changed) await session.flush();
        for (const result of results) if (result.status === "rejected") throw result.reason;
        return results.every((result) => result.status === "fulfilled" && result.value);
    }

    async function restore(node: CanvasNodeData, controller: AbortController, resume = false) {
        const { signal } = controller;
        const bindings = node.metadata?.tasks ?? [];
        signal.throwIfAborted();
        session.signal.throwIfAborted();
        const nodes = session.getSnapshot().nodes;
        const claimed = new Set<string>();
        for (const binding of bindings) {
            const previous = live.current.get(binding.taskId);
            // 旧观察已取消但其读取可能还没返回；新视图可继续观察同一绑定。
            const replacing = previous && (previous.restoring || binding.local) && previous.signal.aborted && sameBinding(previous.binding, binding);
            if (node.id !== binding.nodeId || !hasBinding(nodes, projectId, binding) || claimed.has(binding.taskId) || (previous && !replacing)) throw new ModelExecutionError("MODEL_TASK_CONFLICT");
            claimed.add(binding.taskId);
        }
        const results = await Promise.allSettled(bindings.map(async (binding) => {
            const slot = binding.slotId !== undefined ? new AbortController() : undefined;
            const signal = slot ? AbortSignal.any([controller.signal, slot.signal]) : controller.signal;
            const item: LiveTask = { binding, signal, owner: controller.signal, slot, terminal: false, restoring: true };
            const target = targetOf(binding);
            live.current.set(binding.taskId, item);
            if (binding.local) startLocalProgress(session, binding.nodeId, item.owner, { phase: "recovering" });
            try {
                if (resume && binding.waitingStopped) {
                    setNodes(entries => entries.map(entry => entry.id === node.id ? {
                        ...entry, metadata: { ...entry.metadata, tasks: entry.metadata?.tasks?.map(task => sameBinding(task, binding) ? { ...task, waitingStopped: undefined } : task) },
                    } : entry));
                }
                return await observe(item, resume, binding.local ? undefined : (content, task) => {
                    assertOwned(binding, signal);
                    assertModelTaskTarget(task, binding.taskId, target);
                    setNodes((items) => items.map((entry) => {
                        if (entry.id !== node.id) return entry;
                        const meta = entry.metadata!;
                        return { ...entry, metadata: { ...meta, ...(!binding.slotId || meta.primaryTextId === binding.slotId ? { content } : {}), texts: meta.texts?.map((text) => text.id === binding.slotId ? { ...text, content } : text) } };
                    }));
                });
            } finally { forget(item); }
        }));
        for (const result of results) if (result.status === "rejected") throw result.reason;
        return results.some((result) => result.status === "fulfilled" && result.value);
    }
    return { options, submitLocal, finish, restore, stop, canApply, applied };
}
