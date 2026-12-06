import type { LocalWorkflowStatus } from "@infinite-canvas/shared/local-workflow";

/** Display actual connections only; the shared counter never counts the same
 * task twice (Canvas task plus the backend's own queue entry). */
export function localWorkflowDisplay(status: LocalWorkflowStatus | undefined, offline: boolean) {
    const connected = offline || !status ? undefined
        : status.backend === "tela" ? status.service === "running" ? "tela" : undefined
        : status.comfy === "available" ? "comfy" : undefined;
    const q = status?.queue;
    let queue = q && q.state !== "unavailable" ? q.value : undefined;
    let stale = !!queue && (offline || q?.state === "stale");
    if (status && !offline && status.backend === "tela") {
        queue = { running: status.active ? 1 : 0, pending: 0 };
        stale = false;
    } else if (status && !offline && status.active && (!queue || queue.running + queue.pending === 0)) {
        queue = { running: 1, pending: 0 };
        stale = false;
    } else if (!queue && status?.service === "idle" && !offline && status.active === false) {
        queue = { running: 0, pending: 0 };
        stale = false;
    }
    return { connected, queue, stale };
}

/** Compact toolbar indicators are only useful while their readings are nonzero.
 * Preserve nonzero stale readings with the existing stale marker; unknown is
 * not treated as a zero reading or displayed as a placeholder. */
export function localWorkflowCompactVisibility(display: ReturnType<typeof localWorkflowDisplay>, gpu: LocalWorkflowStatus["gpu"] | undefined) {
    return {
        queue: !!display.queue && display.queue.running + display.queue.pending > 0,
        gpu: !!gpu && gpu.state !== "unavailable" && gpu.value.usedBytes > 0,
    };
}
