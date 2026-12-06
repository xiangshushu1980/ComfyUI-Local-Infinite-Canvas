import { inspectH3References } from "@workbench/lib/canvas/h3-reference-check";
import type { ReferenceImage } from "@workbench/types/image";
import { useSyncExternalStore } from "react";
import { getImagePreviewRevision, previewUrlFor, subscribeImagePreviews } from "@workbench/services/image-storage";
import { nativeInputKey } from "@workbench/lib/canvas/native-workflow-request";

export function CanvasH3ReferenceCheck({ prompt, images, maxImages, onConnect }: {
    prompt: string; images: ReferenceImage[]; maxImages: number; onConnect: () => void;
}) {
    useSyncExternalStore(subscribeImagePreviews, getImagePreviewRevision);
    if (!prompt.trim()) return null;
    const check = inspectH3References(prompt, images.length, maxImages);
    return <details open data-h3-reference-check className="mb-2 rounded-md border border-current/15 p-2 text-xs">
        <summary className="cursor-pointer font-medium">H3 引用检查 · 已连接 {images.length} / {maxImages}</summary>
        <div className="mt-1 max-h-44 space-y-1 overflow-y-auto">
            {check.slots.map(slot => {
                const image = images[slot.index-1];
                const state = slot.index > maxImages ? "超出上限" : !image ? "缺少参考图" : !nativeInputKey(image,"images") ? "图片尚未保存" : "已连接 · 请核对内容";
                const thumbnail = image ? previewUrlFor(image.storageKey) : undefined;
                return <div key={slot.index} className="rounded bg-current/5 p-1.5">
                    <div className="flex flex-wrap justify-between gap-1"><strong>{`<Picture ${slot.index}>`}</strong><span className={image && slot.index<=maxImages ? "" : "text-amber-600 dark:text-amber-400"}>{state}</span></div>
                    {slot.context && <div className="break-words opacity-75" title={slot.context}>{slot.context}</div>}
                    {image && <div className="mt-1 flex items-center gap-2">{thumbnail && <img src={thumbnail} alt="" className="size-8 shrink-0 rounded object-cover"/>}<span className="break-words">实际输入：{image.name}</span></div>}
                </div>;
            })}
            {!check.slots.length && <p className="opacity-70">没有识别到编号图片引用；请在主体定义中明确图片与用途。</p>}
            {check.named.length>0 && <p className="text-amber-600 dark:text-amber-400">非本地标准引用：{check.named.join("、")}。请明确对应图片编号并改为 Picture 标签。</p>}
            {check.namedContexts.map(ref=><p key={ref.label} className="break-words opacity-75">{ref.label} · {ref.context}</p>)}
            {check.unsupported.length>0 && <p className="text-destructive">当前工作流不支持这些引用：{check.unsupported.join("、")}。</p>}
            {check.gaps.length>0 && <p className="text-amber-600 dark:text-amber-400">缺少连续编号：{check.gaps.join("、")}</p>}
            {check.unused.length>0 && <p className="text-amber-600 dark:text-amber-400">已连接但未识别到对应引用：{check.unused.map(i=>`Picture ${i}`).join("、")}</p>}
            {(check.missing.length>0 || check.named.length>0 || !images.length) && <button type="button" className="rounded border border-current/20 px-2 py-1" onClick={onConnect}>连接参考图</button>}
            <p className="opacity-65">编号按实际生成输入顺序；图片内容是否符合文字用途须人工确认。</p>
        </div>
    </details>;
}
