import {
    h3PromptIssue, nativeWorkflowOptions, reconcileNativeValues, validWorkflowValue,
    type NativeWorkflowCatalog, type NativeWorkflowRequest, type NativeWorkflowSelection, type WorkflowValue,
} from "@infinite-canvas/shared/local-workflow";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import type { NodeGenerationContext } from "@workbench/components/canvas/canvas-node-generation";
import { storedAssetFromUrl } from "@workbench/lib/media-source";

export function resolveNativeWorkflow(catalog: NativeWorkflowCatalog, kind: "image" | "video", workflowId: string, revision: string) {
    const descriptor = nativeWorkflowOptions(catalog, kind).find(item => item.id === workflowId);
    if (!catalog.executionAvailable || !descriptor || descriptor.resourceState !== "ready") {
        throw new ModelExecutionError("MODEL_UNAVAILABLE", descriptor?.missingResources.join("；") || "本地工作流当前不可用，请刷新工作流目录。");
    }
    if (descriptor.revision !== revision) throw new ModelExecutionError("MODEL_CONFIG_MISSING", "工作流版本已变化，请刷新并确认参数。");
    return descriptor;
}

export function buildNativeWorkflowRequest(
    catalog: NativeWorkflowCatalog, kind: "image" | "video", selection: NativeWorkflowSelection, context: NodeGenerationContext,
): NativeWorkflowRequest {
    const descriptor = resolveNativeWorkflow(catalog, kind, selection.workflowId, selection.revision);
    const { values, incompatible, removed } = reconcileNativeValues(descriptor.parameters, selection.values);
    const parameters: Record<string, WorkflowValue> = { ...values, prompt: context.prompt.trim() };
    if (incompatible.length || removed.length || descriptor.parameters.some(field => {
        const value = parameters[field.key];
        return value === undefined ? field.required : !validWorkflowValue(field, value);
    })) throw new ModelExecutionError("MODEL_CONFIG_MISSING", "工作流参数无效，请检查并重设。");
    if ((values.width === undefined) !== (values.height === undefined)) {
        throw new ModelExecutionError("MODEL_CONFIG_MISSING", "宽高必须同时设置。");
    }

    const sources = { image: context.referenceImages, video: context.referenceVideos, audio: context.referenceAudios };
    for (const mediaKind of ["image", "video", "audio"] as const) {
        if (sources[mediaKind].length && !descriptor.inputs.some(role => role.kind === mediaKind)) {
            throw new ModelExecutionError("MODEL_CONFIG_MISSING", "此工作流不支持所选参考素材类型。");
        }
    }
    const inputs = descriptor.inputs.flatMap(role => {
        const items = sources[role.kind];
        if (items.length < role.min || items.length > role.max) {
            throw new ModelExecutionError("MODEL_CONFIG_MISSING", `参考素材「${role.label ?? role.role}」需要 ${role.min}–${role.max} 个。`);
        }
        const collection = role.kind === "image" ? "images" : "media";
        return items.map(item => {
            const url = "dataUrl" in item ? item.dataUrl : "url" in item ? item.url : undefined;
            const stored = url ? storedAssetFromUrl(url) : undefined;
            const key = item.storageKey ?? (stored?.collection === collection ? stored.key : undefined);
            if (!key) throw new ModelExecutionError("MODEL_REFERENCE_MISSING", "参考素材需先保存到本地工作区。");
            return { kind: role.kind, role: role.role, collection, key } as const;
        });
    });
    if (descriptor.promptFormat === "h3-ref2va") {
        const issue = h3PromptIssue(context.prompt.trim(), inputs.length);
        if (issue) throw new ModelExecutionError("MODEL_CONFIG_MISSING", issue);
    }
    return { entryPoint: "native", workflowId: descriptor.id, revision: descriptor.revision, parameters, inputs };
}
