import { createStore, type StoreApi } from "zustand/vanilla";
import type { LocalTaskProgress } from "@infinite-canvas/shared/model-http";
import type { CanvasSession } from "@workbench/lib/canvas/canvas-session";

export type LocalProgress = LocalTaskProgress | {
    phase: "validating" | "submitting" | "applying" | "completed" | "failed" | "paused";
};
type ProgressEntry = { owner: AbortSignal; progress: LocalProgress };
type ProgressState = Record<string, ProgressEntry>;
const stores = new WeakMap<CanvasSession, StoreApi<ProgressState>>();

export function localTaskProgress(session: CanvasSession) {
    let store = stores.get(session);
    if (!store) {
        store = createStore<ProgressState>(() => ({}));
        stores.set(session, store);
    }
    return store;
}

export function startLocalProgress(session: CanvasSession, nodeId: string, owner: AbortSignal, progress: LocalProgress) {
    const store = localTaskProgress(session);
    store.setState({ [nodeId]: { owner, progress } });
    owner.addEventListener("abort", () => {
        const state = store.getState();
        if (state[nodeId]?.owner !== owner) return;
        const { [nodeId]: _removed, ...remaining } = state;
        store.setState(remaining, true);
    }, { once: true });
}

export function updateLocalProgress(session: CanvasSession, nodeId: string, owner: AbortSignal, progress: LocalProgress) {
    const store = localTaskProgress(session);
    if (owner.aborted || store.getState()[nodeId]?.owner !== owner) return;
    store.setState({ [nodeId]: { owner, progress } });
}
