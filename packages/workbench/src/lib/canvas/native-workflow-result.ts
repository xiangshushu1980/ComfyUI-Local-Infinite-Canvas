import { telaWorkflowId } from "@infinite-canvas/shared/local-workflow";
import { ModelExecutionError, modelAssetUrl, type ModelTask } from "@infinite-canvas/shared/model-http";
import { imageBlobDimensions } from "@workbench/services/image-storage";
import { mediaBlobMetadata, readMediaBlob } from "@workbench/services/file-storage";

export async function nativeWorkflowResult(task: ModelTask, kind: "image" | "video", signal: AbortSignal) {
    const asset = kind === "image"
        ? Array.isArray(task.result) && task.result.length === 1 && task.result[0]
        : !Array.isArray(task.result) && typeof task.result === "object" && task.result;
    if (task.action !== kind || task.status !== "completed" || !asset ||
        asset.collection !== (kind === "image" ? "images" : "media") ||
        typeof asset.key !== "string" || !(task.model===telaWorkflowId && kind==="video" ? /^tela-[0-9a-f]{48}$/ : /^comfy-[0-9a-f]{48}$/).test(asset.key) ||
        typeof asset.mimeType !== "string" || !asset.mimeType.startsWith(kind + "/")) {
        throw new ModelExecutionError("MODEL_RESULT_MISSING");
    }
    const blob = await readMediaBlob(undefined, modelAssetUrl(asset), { signal });
    if (!blob.size || blob.type !== asset.mimeType) throw new ModelExecutionError("MODEL_RESULT_MISSING");
    const media = kind === "image"
        ? await imageBlobDimensions(blob, signal)
        : await mediaBlobMetadata(blob, signal, true);
    const durationMs = "durationMs" in media ? media.durationMs : undefined;
    if (!media.width || !media.height || kind === "video" && !durationMs) throw new ModelExecutionError("MODEL_RESULT_MISSING");
    return {
        content: "", storageKey: asset.key, mimeType: blob.type, bytes: blob.size,
        naturalWidth: media.width, naturalHeight: media.height, durationMs,
    };
}
