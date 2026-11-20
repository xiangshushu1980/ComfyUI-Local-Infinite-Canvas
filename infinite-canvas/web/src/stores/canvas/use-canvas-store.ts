import { create } from "zustand";
import { persist, type PersistStorage, type StorageValue } from "zustand/middleware";

import { nanoid } from "nanoid";
import i18n from "@/i18n";
import { CANVAS_V2_KEY, CanvasRevisionConflict, compareAndSwapCanvasV2, readCanvasV2 } from "@/lib/canvas-persistence-v2";
import type { CanvasBackgroundMode } from "@/lib/canvas-theme";
import type { CanvasAssistantSession, CanvasConnection, CanvasNodeData, ViewportTransform } from "@/types/canvas";

export type CanvasProject = {
    id: string;
    title: string;
    createdAt: string;
    updatedAt: string;
    nodes: CanvasNodeData[];
    connections: CanvasConnection[];
    chatSessions: CanvasAssistantSession[];
    activeChatId: string | null;
    backgroundMode: CanvasBackgroundMode;
    showImageInfo: boolean;
    viewport: ViewportTransform;
};

export type CanvasDeletedProject = {
    id: string;
    deletedAt: string;
};

type CanvasStore = {
    hydrated: boolean;
    persistenceError: string | null;
    projects: CanvasProject[];
    deletedProjects: CanvasDeletedProject[];
    createProject: (title?: string) => string;
    importProject: (project: Partial<CanvasProject>) => string;
    openProject: (id: string) => CanvasProject | null;
    renameProject: (id: string, title: string) => void;
    deleteProjects: (ids: string[]) => void;
    replaceProjects: (projects: CanvasProject[], deletedProjects?: CanvasDeletedProject[]) => void;
    updateProject: (id: string, patch: Partial<Pick<CanvasProject, "nodes" | "connections" | "chatSessions" | "activeChatId" | "backgroundMode" | "showImageInfo" | "viewport">>) => void;
};

const initialViewport: ViewportTransform = { x: 0, y: 0, k: 1 };
type PersistedCanvasState = Pick<CanvasStore, "projects" | "deletedProjects">;
let expectedRevision = 0;
let queuedPersistState: PersistedCanvasState | null = null;
let pendingValue: StorageValue<CanvasStore> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let writeTail = Promise.resolve();
let blockedReason: Error | null = null;

function blockCanvasWrites(error: unknown) {
    blockedReason = error instanceof Error ? error : new Error(String(error));
    useCanvasStore.setState({ persistenceError: blockedReason.message });
}

async function commitPending(): Promise<void> {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    if (!pendingValue || blockedReason) {
        await writeTail;
        if (blockedReason) throw blockedReason;
        return;
    }
    const value = pendingValue;
    pendingValue = null;
    const work = writeTail.then(async () => {
        if (blockedReason) return;
        try {
            expectedRevision = await compareAndSwapCanvasV2(expectedRevision, value.state, value.version);
        } catch (error) {
            blockCanvasWrites(error);
        }
    });
    writeTail = work;
    await work;
    if (blockedReason) throw blockedReason;
}

/** Explicit flush for Agent receipts. Resolves only after the IndexedDB transaction commits. */
export async function flushCanvasPersistence(): Promise<number> {
    await commitPending();
    if (pendingValue) await commitPending();
    if (blockedReason) throw blockedReason;
    return expectedRevision;
}

export function getCanvasPersistenceRevision(): number {
    return expectedRevision;
}

/** A preflight check before Agent changes memory. CAS at commit still decides any race. */
export async function assertCanvasPersistenceCurrent(): Promise<void> {
    await flushCanvasPersistence();
    const { envelope } = await readCanvasV2();
    const actual = envelope?.storageRevision ?? 0;
    if (actual !== expectedRevision) {
        const error = new CanvasRevisionConflict(expectedRevision, actual);
        blockCanvasWrites(error);
        throw error;
    }
}

/** Viewport is a presentation preference, never an entire-project write trigger. */
export function saveCanvasViewport(id: string, viewport: ViewportTransform): void {
    try { window.localStorage.setItem(`infinite-canvas:viewport_v2:${id}`, JSON.stringify(viewport)); }
    catch { /* A failed viewport preference must never overwrite canvas content. */ }
}
export function loadCanvasViewport(id: string, fallback: ViewportTransform): ViewportTransform {
    try {
        const raw = window.localStorage.getItem(`infinite-canvas:viewport_v2:${id}`);
        const value: unknown = raw ? JSON.parse(raw) : null;
        if (value && typeof value === "object" && ["x", "y", "k"].every((key) => Number.isFinite((value as Record<string, unknown>)[key])) && (value as ViewportTransform).k > 0) return value as ViewportTransform;
    } catch { /* Use the saved project baseline when the preference is unavailable. */ }
    return fallback;
}

const canvasStorage: PersistStorage<CanvasStore> = {
    getItem: async () => {
        const { envelope } = await readCanvasV2();
        expectedRevision = envelope?.storageRevision ?? 0;
        const state = envelope?.state as PersistedCanvasState | undefined;
        queuedPersistState = state ?? null;
        return envelope ? { state: state as StorageValue<CanvasStore>["state"], version: envelope.version ?? 0 } : null;
    },
    setItem: (_name, value) => {
        if (blockedReason) return;
        const state = value.state as PersistedCanvasState;
        if (queuedPersistState?.projects === state.projects && queuedPersistState.deletedProjects === state.deletedProjects) return;
        queuedPersistState = state;
        pendingValue = value;
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(() => { void commitPending().catch(() => undefined); }, 400);
    },
    removeItem: async () => { throw new Error("Canvas v2 禁止无保护清除存储"); },
};

export const useCanvasStore = create<CanvasStore>()(
    persist(
        (set, get) => ({
            hydrated: false,
            persistenceError: null,
            projects: [],
            deletedProjects: [],
            createProject: (title = i18n.t("canvas.project.untitled")) => {
                if (get().persistenceError) throw new Error(get().persistenceError!);
                const now = new Date().toISOString();
                const id = nanoid();
                const project: CanvasProject = {
                    id,
                    title,
                    createdAt: now,
                    updatedAt: now,
                    nodes: [],
                    connections: [],
                    chatSessions: [],
                    activeChatId: null,
                    backgroundMode: "lines",
                    showImageInfo: false,
                    viewport: initialViewport,
                };
                set((state) => ({ projects: [project, ...state.projects] }));
                return id;
            },
            importProject: (source) => {
                if (get().persistenceError) throw new Error(get().persistenceError!);
                const now = new Date().toISOString();
                const project: CanvasProject = {
                    id: nanoid(),
                    title: source.title || i18n.t("canvas.project.imported"),
                    createdAt: source.createdAt || now,
                    updatedAt: now,
                    nodes: source.nodes || [],
                    connections: source.connections || [],
                    chatSessions: source.chatSessions || [],
                    activeChatId: source.activeChatId || null,
                    backgroundMode: source.backgroundMode || "lines",
                    showImageInfo: source.showImageInfo || false,
                    viewport: source.viewport || initialViewport,
                };
                set((state) => ({ projects: [project, ...state.projects] }));
                return project.id;
            },
            openProject: (id) => {
                return get().projects.find((item) => item.id === id) || null;
            },
            renameProject: (id, title) =>
                !get().persistenceError && set((state) => ({
                    projects: state.projects.map((project) => (project.id === id ? { ...project, title: title.trim() || project.title, updatedAt: new Date().toISOString() } : project)),
                })),
            deleteProjects: (ids) =>
                !get().persistenceError && set((state) => {
                    const now = new Date().toISOString();
                    const removing = new Set(ids);
                    const projects = state.projects.filter((project) => !removing.has(project.id));
                    const deletedProjects = [...state.deletedProjects.filter((item) => !removing.has(item.id)), ...ids.map((id) => ({ id, deletedAt: now }))];
                    return { projects, deletedProjects };
                }),
            replaceProjects: (projects, deletedProjects = []) => { if (!get().persistenceError) set({ projects, deletedProjects }); },
            updateProject: (id, patch) => {
                if (get().persistenceError) return;
                set((state) => {
                    const current = state.projects.find((project) => project.id === id);
                    if (!current || Object.entries(patch).every(([key, value]) => current[key as keyof CanvasProject] === value)) return state;
                    return { projects: state.projects.map((project) => project.id === id ? { ...project, ...patch, updatedAt: new Date().toISOString() } : project) };
                });
            },
        }),
        {
            name: CANVAS_V2_KEY,
            storage: canvasStorage,
            partialize: (state) =>
                ({
                    projects: state.projects,
                    deletedProjects: state.deletedProjects,
                }) as StorageValue<CanvasStore>["state"],
            onRehydrateStorage: () => (_state, error) => {
                if (error) blockedReason = error instanceof Error ? error : new Error(String(error));
                useCanvasStore.setState({ hydrated: true, persistenceError: blockedReason?.message ?? null });
            },
        },
    ),
);
