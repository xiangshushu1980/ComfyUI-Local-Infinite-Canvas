from pathlib import Path
p=Path("/home/sean/projects/canvas-lab/infinite-canvas/web/src/stores/canvas/use-canvas-store.ts")
s=p.read_text()
s=s.replace('import { localForageStorage } from "@/lib/localforage-storage";','import { CANVAS_V2_KEY, CanvasMigrationRequired, compareAndSwapCanvasV2, readCanvasV2 } from "@/lib/canvas-persistence-v2";')
s=s.replace('    hydrated: boolean;\n    projects:', '    hydrated: boolean;\n    persistenceError: string | null;\n    projects:', 1)
start=s.index('const initialViewport: ViewportTransform')
end=s.index('export const useCanvasStore =',start)
s=s[:start]+'''const initialViewport: ViewportTransform = { x: 0, y: 0, k: 1 };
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

/** Viewport is a presentation preference, never an entire-project write trigger. */
export function saveCanvasViewport(id: string, viewport: ViewportTransform): void {
    try { window.localStorage.setItem(\`infinite-canvas:viewport_v2:\${id}\`, JSON.stringify(viewport)); }
    catch { /* A failed viewport preference must never overwrite canvas content. */ }
}
export function loadCanvasViewport(id: string, fallback: ViewportTransform): ViewportTransform {
    try {
        const raw = window.localStorage.getItem(\`infinite-canvas:viewport_v2:\${id}\`);
        const value: unknown = raw ? JSON.parse(raw) : null;
        if (value && typeof value === "object" && ["x", "y", "k"].every((key) => Number.isFinite((value as Record<string, unknown>)[key])) && (value as ViewportTransform).k > 0) return value as ViewportTransform;
    } catch { /* Use the saved project baseline when the preference is unavailable. */ }
    return fallback;
}

const canvasStorage: PersistStorage<CanvasStore> = {
    getItem: async () => {
        const { envelope, legacyPresent } = await readCanvasV2();
        if (!envelope && legacyPresent) throw new CanvasMigrationRequired();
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

''' + s[end:]
s=s.replace('            hydrated: false,\n            projects:', '            hydrated: false,\n            persistenceError: null,\n            projects:',1)
s=s.replace('            createProject: (title = i18n.t("canvas.project.untitled")) => {\n', '            createProject: (title = i18n.t("canvas.project.untitled")) => {\n                if (get().persistenceError) throw new Error(get().persistenceError!);\n')
s=s.replace('            importProject: (source) => {\n','            importProject: (source) => {\n                if (get().persistenceError) throw new Error(get().persistenceError!);\n')
s=s.replace('            renameProject: (id, title) =>\n                set(', '            renameProject: (id, title) =>\n                !get().persistenceError && set(')
s=s.replace('            deleteProjects: (ids) =>\n                set(', '            deleteProjects: (ids) =>\n                !get().persistenceError && set(')
s=s.replace('            replaceProjects: (projects, deletedProjects = []) => set({ projects, deletedProjects }),', '            replaceProjects: (projects, deletedProjects = []) => { if (!get().persistenceError) set({ projects, deletedProjects }); },')
s=s.replace('''            updateProject: (id, patch) =>
                set((state) => ({
                    projects: state.projects.map((project) => (project.id === id ? { ...project, ...patch, updatedAt: new Date().toISOString() } : project)),
                })),''','''            updateProject: (id, patch) => {
                if (get().persistenceError) return;
                set((state) => {
                    const current = state.projects.find((project) => project.id === id);
                    if (!current || Object.entries(patch).every(([key, value]) => current[key as keyof CanvasProject] === value)) return state;
                    return { projects: state.projects.map((project) => project.id === id ? { ...project, ...patch, updatedAt: new Date().toISOString() } : project) };
                });
            },''')
s=s.replace('            name: CANVAS_STORE_KEY,','            name: CANVAS_V2_KEY,')
s=s.replace('''            onRehydrateStorage: () => () => {
                useCanvasStore.setState({ hydrated: true });
            },''','''            onRehydrateStorage: () => (_state, error) => {
                if (error) blockedReason = error instanceof Error ? error : new Error(String(error));
                useCanvasStore.setState({ hydrated: true, persistenceError: blockedReason?.message ?? null });
            },''')
p.write_text(s)
print("updated",p,len(s))
