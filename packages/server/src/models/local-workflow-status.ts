import type { LocalWorkflowReading, LocalWorkflowStatus } from "@infinite-canvas/shared/local-workflow";
import { createComfyClient, readSystemStats, type ComfyDevice, type GpuStats } from "../../../../comfyui-gateway/src/local-workflow-runtime.js";

const unavailable = { state: "unavailable" } as const;
export const disabledLocalWorkflowStatus = (): LocalWorkflowStatus => ({
    checkedAt: new Date().toISOString(), comfy: "disabled", queue: unavailable, gpu: unavailable, allocator: unavailable,
});

function gpuReading(device: ComfyDevice | undefined, stats: GpuStats | null): LocalWorkflowStatus["gpu"] {
    if (!device || !stats?.gpuAt) return unavailable;
    const name = device.name?.replace(/^cuda:\d+\s+/, "").replace(/\s+:.*$/, "").trim();
    const pci = (value?: string) => value?.toLowerCase().replace(/^00000000:/, "0000:");
    const matches = stats.gpu.filter(gpu => device.uuid ? gpu.uuid === device.uuid
        : device.pci_bus_id ? pci(gpu.pciBusId) === pci(device.pci_bus_id) : gpu.name === name);
    if (matches.length !== 1) return unavailable;
    const gpu = matches[0];
    if (!Number.isFinite(gpu.memoryUsedMb) || !Number.isFinite(gpu.memoryTotalMb) ||
        gpu.memoryUsedMb < 0 || gpu.memoryTotalMb <= 0 || gpu.memoryUsedMb > gpu.memoryTotalMb) return unavailable;
    return {
        state: stats.gpuStale ? "stale" : "available", at: stats.gpuAt,
        value: { name: gpu.name, usedBytes: gpu.memoryUsedMb * 2 ** 20, totalBytes: gpu.memoryTotalMb * 2 ** 20 },
    };
}

function stale<T>(reading: LocalWorkflowReading<T> | undefined): LocalWorkflowReading<T> {
    return reading && reading.state !== "unavailable" ? { ...reading, state: "stale" } : unavailable;
}

export function createLocalWorkflowStatus(baseUrl: string, readGpu = readSystemStats) {
    const comfy = createComfyClient({ baseUrl, retryAttempts: 1, pinned: true });
    let previous: LocalWorkflowStatus | undefined;
    let pending: Promise<LocalWorkflowStatus> | undefined;
    return () => pending ??= (async () => {
        const [system, queue, stats] = await Promise.all([
            comfy.systemStats().catch(() => null),
            comfy.queue().catch(() => null),
            readGpu().catch(() => null),
        ]);
        const checkedAt = new Date().toISOString();
        const available = Array.isArray(system?.devices);
        const cuda = available ? system!.devices!.filter(device => device?.type === "cuda") : undefined;
        const device = cuda?.length === 1 ? cuda[0] : undefined;
        const gpu = gpuReading(device, stats);
        const reserved = device?.torch_vram_total;
        const free = device?.torch_vram_free;
        return previous = {
            checkedAt, comfy: available ? "available" : "unavailable",
            queue: Array.isArray(queue?.queue_running) && Array.isArray(queue?.queue_pending)
                ? { state: "available", at: checkedAt, value: { running: queue.queue_running.length, pending: queue.queue_pending.length } }
                : stale(previous?.queue),
            gpu: !available ? stale(previous?.gpu) : gpu,
            allocator: Number.isFinite(reserved) && Number.isFinite(free) && reserved! >= free! && free! >= 0
                ? { state: "available", at: checkedAt, value: { usedBytes: reserved! - free!, reservedBytes: reserved! } }
                : !available ? stale(previous?.allocator) : unavailable,
        };
    })().finally(() => { pending = undefined; });
}
