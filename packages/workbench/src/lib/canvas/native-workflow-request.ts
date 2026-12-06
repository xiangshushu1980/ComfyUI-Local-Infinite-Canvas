import { validTelaSize } from "@infinite-canvas/shared/tela-performance";
import { h3MediaIssue } from "./h3-reference-check";
import {
    h3PromptIssue, telaAudioIssue, h3PromptSections, nativeWorkflowOptions, reconcileNativeValues, validWorkflowValue,
    type NativeWorkflowCatalog, type NativeWorkflowDescriptor, type WorkflowRole, type NativeWorkflowRequest, type NativeWorkflowSelection, type WorkflowValue,
} from "@infinite-canvas/shared/local-workflow";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import type { NodeGenerationContext } from "@workbench/components/canvas/canvas-node-generation";
import { storedAssetFromUrl } from "@workbench/lib/media-source";

export function resolveNativeWorkflow(catalog: NativeWorkflowCatalog, kind: "image" | "video", workflowId: string, revision: string) {
    const descriptor = nativeWorkflowOptions(catalog, kind).find(item => item.id === workflowId);
    if (!catalog.executionAvailable || !descriptor || (descriptor.resourceState !== "ready" && !(descriptor.startable && descriptor.resourceState === "unknown"))) {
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

    const media = nativeWorkflowMedia(context);
    const issue = nativeInputIssue(descriptor, media);
    if (issue) throw new ModelExecutionError("MODEL_CONFIG_MISSING", issue);
    const inputs = descriptor.inputs.flatMap(role => media[role.kind].map(item => {
        const collection = role.kind === "image" ? "images" : "media";
        const key = nativeInputKey(item, collection);
        if (!key) throw new ModelExecutionError("MODEL_REFERENCE_MISSING", "参考素材需先保存到本地工作区。");
        return { kind: role.kind, role: role.role, collection, key } as const;
    }));
    if (descriptor.id==="tela-h3-ref2va") {
        if(parameters.size!==undefined&&!validTelaSize(parameters.size))throw new ModelExecutionError("MODEL_CONFIG_MISSING","Tela 输出尺寸超出当前支持范围。");
        const issue=telaAudioIssue(parameters.audio,media.video.length,media.audio.length);
        if(issue)throw new ModelExecutionError("MODEL_CONFIG_MISSING",issue);
    }
    if (descriptor.promptFormat === "h3-ref2va") {
        const issue = h3PromptIssue(context.prompt.trim(), {image:media.image.length,video:media.video.length,audio:media.audio.length});
        if (issue) throw new ModelExecutionError("MODEL_CONFIG_MISSING", issue);
    }
    return { entryPoint: "native", workflowId: descriptor.id, revision: descriptor.revision, parameters, inputs };
}

const mediaLabels = { image: "图片", video: "视频", audio: "音频" };
export function nativeRoleLabel(role: WorkflowRole) {
    return role.label ?? (role.role === "reference" ? "参考" + mediaLabels[role.kind] : role.role);
}

export function nativeWorkflowMedia(context?: NodeGenerationContext) {
    return { image: context?.referenceImages ?? [], video: context?.referenceVideos ?? [], audio: context?.referenceAudios ?? [] };
}

export function nativeInputIssue(descriptor: NativeWorkflowDescriptor, sources: ReturnType<typeof nativeWorkflowMedia>) {
    for (const kind of ["image", "video", "audio"] as const) {
        const roles = descriptor.inputs.filter(role => role.kind === kind);
        const count = sources[kind].length;
        if (roles.length > 1) return "此工作流需要为同类型素材明确选择角色，当前节点暂不支持。";
        const role = roles[0];
        if (!role && count) return `此工作流不支持所选参考素材类型（${mediaLabels[kind]}）。`;
        if (role && (count < role.min || count > role.max)) {
            return `参考素材「${nativeRoleLabel(role)}」需要 ${role.min}–${role.max} 个（已选择 ${count} 个）。`;
        }
        if(role&&descriptor.promptFormat==="h3-ref2va"){
            for(const item of sources[kind]){
                const issue=h3MediaIssue(kind,item,descriptor.id);
                if(issue)return `${item.name}：${issue}`;
            }
        }
    }
}

export function nativeInputKey(item: { storageKey?: string; url?: string; dataUrl?: string }, collection: "images" | "media") {
    const url = item.dataUrl ?? item.url;
    const stored = url ? storedAssetFromUrl(url) : undefined;
    return item.storageKey ?? (stored?.collection === collection ? stored.key : undefined);
}

export function createH3PromptTemplate(referenceCount: number, draft: string) {
    const pictures = Array.from({ length: referenceCount }, (_, index) => `<Picture ${index + 1}>`).join("、");
    const headings = [...draft.matchAll(new RegExp(`^(${h3PromptSections.join("|")}):[ \t]*`, "gm"))];
    const existing = new Map<string, string>();
    headings.forEach((heading, index) => {
        const section = heading[1];
        const body = draft.slice(heading.index + heading[0].length, headings[index + 1]?.index).trim();
        if (body) existing.set(section, [existing.get(section), body].filter(Boolean).join("\n"));
    });
    const preamble = draft.slice(0, headings[0]?.index).trim();
    if (preamble) existing.set("summary", [preamble, existing.get("summary")].filter(Boolean).join("\n"));
    const example = [
        pictures ? `${pictures}：逐一说明参考图中的主体与场景。` : "描述主角、道具和场景。",
        "一句话概括视频内容。",
        "说明要保留的人物外观、背景及构图。",
        "按时间描述动作、镜头变化和场景过渡。",
        "描述环境音、音效及对白。无对白时直接说明。",
        "描述背景音乐风格，或填写无。",
    ];
    return h3PromptSections.map((section, index) => `${section}: ${existing.get(section) ?? example[index]}`).join("\n");
}
