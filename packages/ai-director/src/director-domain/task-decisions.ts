// Adapted from WAR-157 1623f8c pure state table; no I/O or clock.
// Gate/GPU fail closed until I1c. Conflict selection/revision scheduling are I1d.
export type TaskFacts = {
    status: string; paused: boolean; parentCurrent: boolean; dependencyReason: string | null;
    policy: string; authorizationReason?: string|null; disputed: boolean; slotReady: boolean;
};
export function decideClaim(f: TaskFacts): string | null {
    if (f.status !== "waiting") return "not_waiting";
    if (f.paused) return "paused";
    if (f.disputed) return "receipt_conflict";
    if (!f.parentCurrent) return "stale_parent";
    if (f.dependencyReason) return f.dependencyReason;
    if (f.authorizationReason !== undefined) { if (f.authorizationReason) return f.authorizationReason; }
    else if (f.policy !== "local") return f.policy === "gate" ? "gate" : "authorization";
    if (!f.slotReady) return "resource";
    return null;
}
export const terminal = (state: string) => ["success","failed","cancelled","notAccepted"].includes(state);
export function decideSend(f: TaskFacts & { state: string; cancelRequested: boolean }): string | null {
    if (f.state !== "claimed") return "already_intended";
    if (f.cancelRequested) return "cancel_requested";
    return decideClaim({...f,status:"waiting"});
}
export function decideRetry(f: {state: string; status: string; disputed: boolean; cancelled: boolean}) {
    return f.state === "notAccepted" && f.status === "failed" && !f.disputed && !f.cancelled;
}
