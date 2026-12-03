import { useQuery } from "@tanstack/react-query";
import type { LocalWorkflowReading } from "@infinite-canvas/shared/local-workflow";
import { models } from "@workbench/services/api/models/runtime";

function reading<T>(value: LocalWorkflowReading<T> | undefined, format: (value: T) => string, offline: boolean) {
    if (!value || value.state === "unavailable") return "不可用";
    return format(value.value) + (offline || value.state === "stale" ? "（已过期）" : "");
}

const gib = (bytes: number, digits = 1) => (bytes / 2 ** 30).toFixed(digits);
const at = (reading?: LocalWorkflowReading<unknown>) => reading && reading.state !== "unavailable"
    ? ` · ${new Date(reading.at).toLocaleTimeString()}` : "";

export function CanvasLocalWorkflowStatus() {
    const query = useQuery({
        queryKey: ["canvas-local-workflow-status"],
        enabled: !!models.localWorkflows,
        queryFn: ({ signal }) => models.localWorkflows!.status(signal),
        retry: false,
        refetchInterval: query => query.state.data?.comfy === "disabled" ? false : 5000,
    });
    const status = query.data;
    if (!models.localWorkflows || status?.comfy === "disabled") return null;

    const offline = query.isError;
    const comfy = offline || status?.comfy === "unavailable" ? "不可用" : status ? "已连接" : "读取中";
    const queue = reading(status?.queue, value => `${value.running} 运行 / ${value.pending} 等待`, offline);
    const gpu = reading(status?.gpu, value => `${gib(value.usedBytes)} / ${gib(value.totalBytes)} GiB`, offline);
    const allocator = reading(status?.allocator, value => `${gib(value.usedBytes, 2)} / ${gib(value.reservedBytes, 2)} GiB`, offline);
    const title = [
        `ComfyUI ${comfy}${status ? ` · ${new Date(status.checkedAt).toLocaleTimeString()}` : ""}`,
        `队列 ${queue}${at(status?.queue)}`,
        `GPU 全局显存 ${gpu}${status?.gpu.state !== "unavailable" && status?.gpu ? ` · ${status.gpu.value.name}` : ""}${at(status?.gpu)}`,
        `ComfyUI 分配器（已用 / 已保留） ${allocator}${at(status?.allocator)}`,
    ].join("\n");
    return <div aria-label="本地工作流状态" tabIndex={0}
        className="pointer-events-auto relative min-w-0 group/local-status cursor-default text-xs tabular-nums max-lg:absolute max-lg:left-1/2 max-lg:top-full max-lg:w-max max-lg:max-w-[90%] max-lg:-translate-x-1/2"
        title={title}>
        <span className="block truncate">ComfyUI {comfy} · 队列 {queue} · 全局显存 {gpu}</span>
        <div className="pointer-events-none absolute left-1/2 top-full z-10 mt-2 hidden w-max max-w-[75vw] -translate-x-1/2 whitespace-pre-line rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground shadow-sm group-hover/local-status:block group-focus-visible/local-status:block">
            {title}
        </div>
    </div>;
}
