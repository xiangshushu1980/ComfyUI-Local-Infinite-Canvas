from pathlib import Path
p=Path('/home/sean/projects/canvas-lab/infinite-canvas/web/src/lib/canvas-persistence-v2.ts')
s=p.read_text()
start=s.index('/** Read the new key;')
end=s.index('/** Atomic compare-and-swap',start)
new='''/**
 * One-time v1 -> v2 cutover. The v1 key is never changed or deleted.
 * A single transaction makes it impossible for two new tabs to seed v2 twice.
 * Once v2 exists, further writes by still-open legacy clients affect v1 only.
 */
export async function readCanvasV2(): Promise<{ envelope: { storageRevision: number; state: unknown; version?: number } | null; legacyPresent: boolean }> {
    const db = await openCanvasDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        let envelope: ReturnType<typeof parseEnvelope> = null;
        let legacyPresent = false;
        let failure: Error | null = null;
        const fail = (error: unknown) => {
            failure = error instanceof Error ? error : new Error(String(error));
            tx.abort();
        };
        const latest = store.get(CANVAS_V2_KEY);
        latest.onsuccess = () => {
            try {
                envelope = parseEnvelope(latest.result);
                if (envelope) return;
                const legacy = store.get(CANVAS_V1_KEY);
                legacy.onsuccess = () => {
                    try {
                        if (legacy.result == null) return;
                        legacyPresent = true;
                        if (typeof legacy.result !== "string") throw new Error("Canvas 旧版数据格式无效");
                        const parsed: unknown = JSON.parse(legacy.result);
                        if (!parsed || typeof parsed !== "object" || !("state" in parsed)) throw new Error("Canvas 旧版数据缺少项目集合");
                        const value = parsed as { state: { projects?: unknown; deletedProjects?: unknown }; version?: number };
                        if (!value.state || !Array.isArray(value.state.projects) || !Array.isArray(value.state.deletedProjects)) throw new Error("Canvas 旧版项目集合不完整");
                        envelope = { state: value.state, version: value.version ?? 0, storageRevision: 1 };
                        store.put(JSON.stringify(envelope), CANVAS_V2_KEY);
                    } catch (error) { fail(error); }
                };
            } catch (error) { fail(error); }
        };
        tx.oncomplete = () => { db.close(); resolve({ envelope, legacyPresent }); };
        tx.onerror = () => { db.close(); reject(failure || tx.error || new Error("Canvas IndexedDB 读取失败")); };
        tx.onabort = () => { db.close(); reject(failure || tx.error || new Error("Canvas IndexedDB 迁移取消")); };
    });
}

'''
s=s[:start]+new+s[end:]
# migration required no longer used
s=s.replace('export class CanvasMigrationRequired extends Error {\n    constructor() {\n        super("检测到旧版 Canvas 数据，但尚未完成 v2 安全迁移。请先核验备份并迁移，当前页面禁止写入。");\n        this.name = "CanvasMigrationRequired";\n    }\n}\n\n','')
p.write_text(s)
store=Path('/home/sean/projects/canvas-lab/infinite-canvas/web/src/stores/canvas/use-canvas-store.ts')
s=store.read_text().replace('CANVAS_V2_KEY, CanvasMigrationRequired, CanvasRevisionConflict','CANVAS_V2_KEY, CanvasRevisionConflict')
s=s.replace('''        const { envelope, legacyPresent } = await readCanvasV2();
        if (!envelope && legacyPresent) throw new CanvasMigrationRequired();''','''        const { envelope } = await readCanvasV2();''')
store.write_text(s)
print('Implemented transactional one-time v1 -> v2 migration')
