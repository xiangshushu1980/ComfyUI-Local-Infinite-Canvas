import { useQuery } from "@tanstack/react-query";
import { Plug, PlugZap, Plug2, ListOrdered, Cpu } from "lucide-react";
import type { LocalWorkflowReading } from "@infinite-canvas/shared/local-workflow";
import { models } from "@workbench/services/api/models/runtime";

function reading<T>(value: LocalWorkflowReading<T> | undefined, format: (value: T) => string, offline: boolean) {
    if (!value || value.state === "unavailable") return "不可用";
    return format(value.value) + (offline || value.state === "stale" ? "（已过期）" : "");
}
const gib = (bytes: number, digits = 1) => (bytes / 2 ** 30).toFixed(digits);
const at = (r?: LocalWorkflowReading<unknown>) => r && r.state !== "unavailable" ? " · "+new Date(r.at).toLocaleTimeString() : "";
const neutral="text-slate-500 dark:text-slate-400";
const good="text-emerald-600 dark:text-emerald-400";
const warn="text-amber-600 dark:text-amber-400";
const bad="text-red-600 dark:text-red-400";

export function CanvasLocalWorkflowStatus() {
    const query = useQuery({
        queryKey: ["canvas-local-workflow-status"],
        enabled: !!models.localWorkflows,
        queryFn: ({ signal }) => models.localWorkflows!.status(signal),
        retry: false,
        refetchInterval: query => query.state.data?.comfy === "disabled" && query.state.data?.backend !== "tela" ? false : 5000,
    });
    const status = query.data;
    if (!models.localWorkflows || status?.comfy === "disabled" && status?.backend !== "tela") return null;

    const offline = query.isError;
    const tela = status?.backend === "tela";
    const backend = !status ? "本地" : tela ? "Tela" : "ComfyUI";
    const hive = offline || !status?.hive || status.hive==="unavailable" ? "未知" : status.hive==="busy" ? "占用" : "空闲";
    const taskStatus = offline ? "离线" : status?.active ? "生成中" : status?.hive === "busy" ? "GPU占用" : status?.hive === "free" ? "空闲" : "未知";
    const service = status?.service==="idle" ? "按需启动" : status?.service==="starting" ? "启动中" : status?.service==="running" ? "运行中" : "不可用";
    const disconnected=offline||(tela ? status?.service==="unavailable" : status?.comfy==="unavailable");
    const comfy=disconnected?"不可用":tela?service:status?"已连接":"读取中";
    const Connection=disconnected?Plug:status?PlugZap:Plug2;
    const q=status?.queue,g=status?.gpu;
    const queueValue=q&&q.state!=="unavailable"?q.value:undefined;
    const gpuValue=g&&g.state!=="unavailable"?g.value:undefined;
    const staleQueue=Boolean(queueValue)&&(offline||q?.state==="stale");
    const staleGpu=Boolean(gpuValue)&&(offline||g?.state==="stale");
    const queueTone=!queueValue||staleQueue?neutral:queueValue.pending>0?warn:good;
    const ratio=gpuValue?gpuValue.usedBytes/gpuValue.totalBytes:0;
    const gpuTone=!gpuValue||staleGpu?neutral:ratio>=.9?bad:ratio>=.7?warn:good;
    const queue=reading(q,v=>v.running+" 运行 / "+v.pending+" 等待",offline);
    const gpu=reading(g,v=>gib(v.usedBytes)+" / "+gib(v.totalBytes)+" GiB",offline);
    const allocator=reading(status?.allocator,v=>gib(v.usedBytes,2)+" / "+gib(v.reservedBytes,2)+" GiB",offline);
    const title=[
        backend+" "+comfy+(status?" · "+new Date(status.checkedAt).toLocaleTimeString():""),
        "Hive GPU："+hive,
        tela ? "任务："+taskStatus+"（不排队）" : "队列 "+queue+at(q),
        "GPU 全局显存 "+gpu+(gpuValue?" · "+gpuValue.name:"")+at(g),
        ...(!tela?["ComfyUI 分配器（已用 / 已保留） "+allocator+at(status?.allocator)]:[]),
    ].join("\n");
    return <div aria-label="本地工作流状态" tabIndex={0}
        className="pointer-events-auto relative min-w-0 group/local-status cursor-default text-xs tabular-nums max-lg:absolute max-lg:left-1/2 max-lg:top-full max-lg:w-max max-lg:max-w-[90%] max-lg:-translate-x-1/2" title={title}>
        <div className="flex items-center gap-3 whitespace-nowrap" data-local-status-compact>
            <span data-status="connection" aria-label={backend+" "+comfy} className={"flex items-center "+(disconnected?bad:status?good:neutral)}><Connection aria-hidden="true" size={17}/><span className="ml-1">{backend}</span></span>
            <span data-status="queue" aria-label={tela?"任务 "+taskStatus:"队列 "+queue} className={"flex items-center gap-1 font-medium "+(tela?(taskStatus==="生成中"||taskStatus==="GPU占用"?warn:taskStatus==="空闲"?good:neutral):queueTone)}><ListOrdered aria-hidden="true" size={16}/><span>{tela?taskStatus:queueValue?(staleQueue?"~":"")+queueValue.running+"/"+queueValue.pending:"—"}</span></span>
            <span data-status="gpu" aria-label={"GPU 全局显存 "+gpu} className={"flex items-center gap-1 font-medium "+gpuTone}><Cpu aria-hidden="true" size={16}/><span>{gpuValue?(staleGpu?"~":"")+gib(gpuValue.usedBytes)+"/"+gib(gpuValue.totalBytes,0)+"G":"—"}</span></span>
        </div>
        <div className="pointer-events-none absolute left-1/2 top-full z-10 mt-2 hidden w-max max-w-[75vw] -translate-x-1/2 whitespace-pre-line rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground shadow-sm group-hover/local-status:block group-focus-visible/local-status:block">
            {title}
        </div>
    </div>;
}
