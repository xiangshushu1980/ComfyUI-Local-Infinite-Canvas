import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { DomainStore } from "./store.js";
import type { EntityCommit } from "./store.js";

const bytes = (s: string) => Buffer.from(s);
const base = (content = "entity-v1", expectedParent: string | null = null, commandId = "c1"): EntityCommit =>
    ({ projectId: "story", canvasId: "canvas", objectId: "e1", commandId, expectedParent, content: bytes(content) });
function fixture() {
    const root = mkdtempSync(join(tmpdir(), "war158-i1a-"));
    const store = new DomainStore(root);
    store.createProject("story", "canvas");
    store.createObject("story", "canvas", "e1", "entity");
    return { root, store, clean: () => rmSync(root, { recursive: true, force: true }) };
}
const withStore = (fn: (store: DomainStore, root: string) => void) => {
    const { store, root, clean } = fixture();
    try { fn(store, root); } finally { store.close(); clean(); }
};
const worker = join(dirname(fileURLToPath(import.meta.url)), "store-test-worker.test.ts");
const tsx = join(process.cwd(), "node_modules", ".bin", "tsx");
function child(root: string, mode: string, parent: string, command: string, content: string) {
    return spawnSync(tsx, [worker, root, mode, parent, command, content], { encoding: "utf8" });
}
function competing(root: string, parent: string, command: string, content: string): Promise<number | null> {
    return new Promise((resolve, reject) => {
        const p = spawn(tsx, [worker, root, "commit", parent, command, content], { stdio: "pipe" });
        p.on("error", reject);
        p.on("exit", resolve);
    });
}

test("schema migration, identity hierarchy, binding and cross-project isolation", () => withStore((s) => {
    s.createProject("other", "canvas2");
    s.createObject("other", "canvas2", "e1", "entity");
    s.createObject("story", "canvas", "scene1", "scene");
    s.createObject("story", "canvas", "shot1", "shot", "scene1");
    s.createObject("story", "canvas", "segment1", "segment", "scene1");
    s.createObject("story", "canvas", "take1", "take", "segment1");
    assert.throws(() => s.createProject("third", "canvas"), /UNIQUE/);
    assert.throws(() => s.createProject("same", "same"), /CHECK/);
    assert.throws(() => s.createObject("other", "canvas2", "shot1", "shot", "scene1"), /not found/);
    assert.throws(() => s.createObject("story", "canvas2", "x", "entity"), /mismatch/);
    assert.throws(() => s.createObject("story", "canvas", "bad", "take", "shot1"), /parent/);
    const result = s.saveEntity(base());
    assert.equal(s.current("other", "e1"), null);
    assert.throws(() => s.readVersion({projectId:"other", objectId:"e1", versionId:result.versionId}), /not found/);
    assert.throws(() => s.saveEntity({...base(),canvasId:"canvas2"}), /mismatch/);
    assert.throws(() => s.saveEntity({...base(),objectId:"shot1"}), /domain-specific/);
    assert.throws(() => s.saveEntity({...base(),objectId:"scene1",formalApproval:true} as EntityCommit), /domain-specific/);
    assert.equal(s.publications("other").length, 0);
}));

test("version CAS, duplicate commands, identical content and immutable history", () => withStore((s) => {
    const a = s.saveEntity(base());
    assert.deepEqual(s.saveEntity(base()), a);
    assert.throws(() => s.saveEntity(base("different")), /payload conflict/);
    const same = s.saveEntity(base("entity-v1", a.versionId, "same"));
    assert.deepEqual(same, { versionId:a.versionId, changed:false });
    const b = s.saveEntity(base("entity-v2", a.versionId, "c2"));
    assert.equal(b.changed,true);
    assert.throws(() => s.saveEntity(base("loser",a.versionId,"c3")), /stale parent/);
    assert.equal(s.readVersion({projectId:"story",objectId:"e1",versionId:a.versionId}).toString(), "entity-v1");
    assert.equal(s.current("story","e1")?.versionId,b.versionId);
    assert.equal(s.publications("story").length,2);
    assert.deepEqual(s.saveEntity(base()),a);
    assert.equal(s.publications("story",Number(s.publications("story")[0]?.seq)).length,1);
}));

test("real two-process CAS has exactly one winner and one publication", async () => {
    const {store,root,clean} = fixture();
    try {
        const a = store.saveEntity(base());
        const results = await Promise.all([competing(root,a.versionId,"raceA","A"),competing(root,a.versionId,"raceB","B")]);
        assert.deepEqual(results.sort(),[0,21]);
        assert.equal(store.publications("story").length,2);
        const current = store.current("story","e1")!;
        assert.match(store.readVersion(current).toString(),/^[AB]$/);
    } finally {store.close();clean();}
});

test("actual process exit after file publish before DB transaction: orphan is not formal", () => {
    const {store,root,clean}=fixture();
    try {
        const a=store.saveEntity(base());
        store.close();
        const crashed=child(root,"stage-only",a.versionId,"c2","orphan");
        assert.equal(crashed.status,73,crashed.stderr);
        const reopened=new DomainStore(root);
        try {
            assert.equal(reopened.current("story","e1")?.versionId,a.versionId);
            assert.equal(reopened.publications("story").length,1);
            const b=reopened.saveEntity(base("orphan",a.versionId,"c2"));
            assert.equal(reopened.current("story","e1")?.versionId,b.versionId);
            assert.equal(reopened.publications("story").length,2);
        } finally {reopened.close();}
    } finally {clean();}
});

test("actual process exit after commit: reopen and replay do not create another publication", () => {
    const {store,root,clean}=fixture();
    try {
        const a=store.saveEntity(base());
        store.close();
        const crashed=child(root,"commit-exit",a.versionId,"c2","committed");
        assert.equal(crashed.status,74,crashed.stderr);
        const reopened=new DomainStore(root);
        try {
            const b=reopened.current("story","e1")!;
            assert.notEqual(b.versionId,a.versionId);
            assert.equal(reopened.readVersion(b).toString(),"committed");
            assert.equal(reopened.saveEntity(base("committed",a.versionId,"c2")).versionId,b.versionId);
            assert.equal(reopened.publications("story").length,2);
        } finally {reopened.close();}
    } finally {clean();}
});

test("missing or tampered bytes are not silently accepted as valid history", () => withStore((s,root) => {
    const a=s.saveEntity(base());
    const ref={projectId:"story",objectId:"e1",versionId:a.versionId};
    const digest=createHash("sha256").update("entity-v1").digest("hex");
    const path=join(root,"blobs",digest);
    const original=readFileSync(path);
    writeFileSync(path,bytes("entity-X1"));
    assert.throws(() => s.readVersion(ref),/integrity/);
    assert.throws(() => s.saveEntity(base("entity-v1",a.versionId,"same")),/integrity/);
    unlinkSync(path);
    assert.throws(() => s.readVersion(ref),/ENOENT/);
    assert.deepEqual(s.saveEntity(base()),a);
    assert.throws(() => s.readVersion(ref),/ENOENT/);
    assert.equal(s.current("story","e1")?.versionId,a.versionId);
    assert.equal(s.publications("story").length,1);
    writeFileSync(path,original);
    assert.equal(s.readVersion(ref).toString(),"entity-v1");
}));

test("SQLite rollback after real publication insert failure leaves old pointer and no version", () => withStore((s,root) => {
    const a=s.saveEntity(base());
    const db=new DatabaseSync(join(root,"domain.sqlite"));
    try {
        db.exec("CREATE TRIGGER fault BEFORE INSERT ON publications BEGIN SELECT RAISE(ABORT,'injected publication fault'); END;");
        assert.throws(() => s.saveEntity(base("fault",a.versionId,"c2")),/injected/);
        assert.equal(s.current("story","e1")?.versionId,a.versionId);
        assert.equal(s.publications("story").length,1);
        assert.equal(db.prepare("SELECT count(*) AS n FROM versions").get()?.n,1);
        assert.equal(db.prepare("SELECT count(*) AS n FROM submissions").get()?.n,1);
        db.exec("DROP TRIGGER fault;");
        s.saveEntity(base("fault",a.versionId,"c2"));
        assert.equal(s.publications("story").length,2);
    } finally {db.close();}
}));
