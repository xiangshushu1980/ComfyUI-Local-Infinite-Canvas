/**
 * WAR-98: the authoritative canvas project collection is a single v2 IndexedDB key.
 * A write is accepted only if its expected revision still matches inside one readwrite
 * transaction. The legacy v1 key remains untouched and cannot write into v2.
 */
export const CANVAS_V1_KEY = "infinite-canvas:canvas_store";
export const CANVAS_V2_KEY = "infinite-canvas:canvas_store_v2";
const DB_NAME = "infinite-canvas";
const STORE_NAME = "app_state";

export class CanvasRevisionConflict extends Error {
    constructor(readonly expected: number, readonly actual: number) {
        super(`Canvas 保存冲突（本窗口版本 ${expected}，最新版本 ${actual}）。请重新加载画布；当前更改未保存。`);
        this.name = "CanvasRevisionConflict";
    }
}

function openCanvasDb(): Promise<IDBDatabase> {
    if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB 不可用，已禁止无保护的 Canvas 写入"));
    return new Promise((resolve, reject) => {
        // No version passed: open the existing localforage database without an upgrade.
        const request = indexedDB.open(DB_NAME);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
        };
        request.onsuccess = () => {
            if (!request.result.objectStoreNames.contains(STORE_NAME)) {
                request.result.close();
                reject(new Error("Canvas IndexedDB app_state 不存在"));
            } else resolve(request.result);
        };
        request.onerror = () => reject(request.error || new Error("IndexedDB 打开失败"));
        request.onblocked = () => reject(new Error("IndexedDB 被其他窗口阻塞"));
    });
}

function parseEnvelope(value: unknown): { storageRevision: number; state: unknown; version?: number } | null {
    if (value == null) return null;
    if (typeof value !== "string") throw new Error("Canvas v2 存储格式无效");
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || !("state" in parsed) || !("storageRevision" in parsed)) throw new Error("Canvas v2 缺少版本信息");
    const record = parsed as { storageRevision: unknown; state: unknown; version?: number };
    if (!Number.isSafeInteger(record.storageRevision) || (record.storageRevision as number) < 1) throw new Error("Canvas v2 revision 不合法");
    return record as { storageRevision: number; state: unknown; version?: number };
}

/**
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

/** Atomic compare-and-swap; no localStorage fallback is permitted. */
export async function compareAndSwapCanvasV2(expectedRevision: number, state: unknown, version = 0): Promise<number> {
    const db = await openCanvasDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        const get = store.get(CANVAS_V2_KEY);
        let revision = -1;
        let reason: Error | null = null;
        get.onsuccess = () => {
            try {
                const current = parseEnvelope(get.result);
                const actual = current?.storageRevision ?? 0;
                if (actual !== expectedRevision) {
                    reason = new CanvasRevisionConflict(expectedRevision, actual);
                    tx.abort();
                    return;
                }
                revision = actual + 1;
                store.put(JSON.stringify({ state, version, storageRevision: revision }), CANVAS_V2_KEY);
            } catch (error) {
                reason = error instanceof Error ? error : new Error(String(error));
                tx.abort();
            }
        };
        tx.oncomplete = () => { db.close(); resolve(revision); };
        tx.onerror = () => { db.close(); reject(reason || tx.error || new Error("Canvas IndexedDB 提交失败")); };
        tx.onabort = () => { db.close(); reject(reason || tx.error || new Error("Canvas IndexedDB 提交取消")); };
    });
}

/**
 * Explicit, one-time bootstrap API for a separately VERIFIED export, never an
 * automatic import of a potentially stale v1 snapshot. Seed must be validated
 * by the caller against a frozen backup before invocation.
 */
export async function seedVerifiedCanvasV2(verifiedLegacyJson: string): Promise<number> {
    const parsed: unknown = JSON.parse(verifiedLegacyJson);
    if (!parsed || typeof parsed !== "object" || !("state" in parsed)) throw new Error("无法迁移：旧快照格式无效");
    const state = (parsed as { state: unknown }).state;
    if (!state || typeof state !== "object" || !Array.isArray((state as { projects?: unknown }).projects) || !Array.isArray((state as { deletedProjects?: unknown }).deletedProjects)) {
        throw new Error("无法迁移：项目集合格式无效");
    }
    // CAS(0) guarantees that an existing v2 dataset is never overwritten by bootstrap.
    return compareAndSwapCanvasV2(0, state, (parsed as { version?: number }).version ?? 0);
}
