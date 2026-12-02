import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createServer } from "node:http";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
const videoBytes = Buffer.from("synthetic-video-fixture-not-playable");
async function fixture(t: TestContext) {
    const dir = await mkdtemp(join(tmpdir(), "canvas-local-workflow-"));
    const journal = join(dir, "journal"), workspace = join(dir, "workspace"), web = join(dir, "web");
    await mkdir(web); await writeFile(join(web, "index.html"), "<!doctype html><title>fixture</title>");
    let lease: any = null, prompt: any = null, complete = false, allowContract = true, ackMode: "normal" | "hold" | "drop" = "normal";
    let prompts = 0, acquires = 0, releases = 0, downloads = 0, heartbeats = 0;
    const server = createServer(async (req, res) => {
        const url = new URL(req.url!, "http://127.0.0.1");
        const chunks: Buffer[] = []; for await (const c of req) chunks.push(c);
        const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {};
        const json = (o: unknown) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); };
        try {
            switch (url.pathname) {
                case "/mock-hive/instance": return json("fixture-instance");
                case "/mock-hive/contract": return json(allowContract && body.instance === "fixture-instance" ? "comfy-receipt-v1" : null);
                case "/mock-hive/eligible": return json(true);
                case "/mock-hive/lookup": return json(lease?.id === body.id ? lease : null);
                case "/mock-hive/owned": return json(lease?.owner === body.owner ? [lease] : []);
                case "/mock-hive/acquire":
                    assert.equal(lease, null); acquires++; lease = { id: randomUUID(), owner: body.owner, resources: ["gpu:0"], expiresAt: new Date(Date.now() + 60000).toISOString() }; return json(lease);
                case "/mock-hive/heartbeat":
                    assert.equal(body.id, lease?.id); heartbeats++; lease.expiresAt = new Date(Date.now() + 60000).toISOString(); return json(lease);
                case "/mock-hive/release":
                    assert.equal(body.id, lease?.id); assert(complete || !prompt); releases++; lease = null; return json({});
                case "/prompt":
                    assert(lease); assert.equal(prompt, null); prompts++; assert.equal(body.prompt["1"].inputs.seed, 42); assert(body.prompt_id && body.extra_data.canvas_lab_gateway_receipt.nonce);
                    prompt = [1, body.prompt_id, body.prompt, { ...body.extra_data, client_id: body.client_id }, []];
                    if (ackMode === "hold") return;
                    if (ackMode === "drop") { res.socket!.destroy(); return; }
                    return json({ prompt_id: prompt[1] });
                case "/queue": return json({ queue_running: prompt && !complete ? [prompt] : [], queue_pending: [] });
                case "/history": case "/history/" + prompt?.[1]:
                    return json(prompt && complete ? { [prompt[1]]: { prompt, status: { status_str: "success", completed: true }, outputs: { "1": prompt[2]["1"].inputs.kind === "video" ? { videos: [{ filename: "output.mp4", type: "output" }] } : { images: [{ filename: "output.png", type: "output" }] } } } } : {});
                case "/view":
                    assert(complete); downloads++;
                    if (prompt[2]["1"].inputs.kind === "video") { assert.equal(url.searchParams.get("filename"), "output.mp4"); res.setHeader("content-type", "video/mp4"); return res.end(videoBytes); }
                    assert.equal(url.searchParams.get("filename"), "output.png"); res.setHeader("content-type", "image/png"); return res.end(png);
                default: res.statusCode = 404; return json({ error: "unknown fixture route" });
            }
        } catch (error) { res.statusCode = 400; return json({ error: String(error) }); }
    });
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const base = "http://127.0.0.1:" + (server.address() as any).port;
    const children: ChildProcess[] = [];
    t.after(async () => {
        for (const child of children) if (child.exitCode === null && child.signalCode === null) { const e = once(child, "exit"); child.kill("SIGKILL"); await e; }
        server.closeAllConnections(); await new Promise<void>(r => server.close(() => r()));
        await rm(dir, { recursive: true, force: true });
    });
    async function start(directory = workspace, mode = "normal") {
        const child = spawn(process.execPath, ["--import", import.meta.resolve("tsx"), fileURLToPath(new URL("./fixtures/local-workflow-host.mts", import.meta.url)), directory, journal, web, base, mode], { stdio: ["ignore", "pipe", "pipe"] });
        children.push(child); let output = "", stderr = "";
        child.stderr!.on("data", b => { stderr += b; });
        const origin = await new Promise<string>((resolve, reject) => {
            const timer = setTimeout(() => reject(Error("host startup timeout " + stderr)), 10000);
            child.stdout!.on("data", b => { output += b; const line = output.split("\n").find(s => s.startsWith("HOST ")); if (line) { clearTimeout(timer); resolve(line.slice(5)); } });
            child.once("exit", code => { clearTimeout(timer); reject(Error("host exit " + code + " " + stderr)); });
        });
        async function request(route: string, data?: unknown, originOverride?: string) {
            return fetch(origin + route, data === undefined ? {} : { method: "POST", headers: { "content-type": "application/json", ...(originOverride ? { origin: originOverride } : {}) }, body: JSON.stringify(data) });
        }
        return { child, origin, request, get output() { return output; } };
    }
    async function until<T>(fn: () => T | Promise<T>, pred: (v: T) => boolean, timeout = 10000): Promise<T> {
        const deadline = Date.now() + timeout;
        while (true) { const val = await fn(); if (pred(val)) return val; if (Date.now() > deadline) throw Error("timeout: " + JSON.stringify(val)); await sleep(20); }
    }
    async function kill(child: ChildProcess) { const e = once(child, "exit"); child.kill("SIGKILL"); assert.equal((await e)[1], "SIGKILL"); }
    async function stop(child: ChildProcess) { const e = once(child, "exit"); child.kill("SIGTERM"); assert.equal((await e)[0], 0); }
    const submission = { taskId: "fixture-task", request: { workflowId: "fixture-only", revision: "v1", parameters: { seed: 42 }, inputs: [] }, target: { page: "canvas", projectId: "project", nodeId: "node", slotId: "slot" } };
    const route = "/api/models/local-workflow/task";
    const snapshot = async (host: Awaited<ReturnType<typeof start>>) => (await host.request("/api/models/task/" + submission.taskId)).json();
    return { start, kill, stop, until, submission, route, snapshot, dir, journal, workspace, counts: () => ({ prompts, acquires, releases, downloads, heartbeats }), complete: () => { complete = true; }, hold: () => { ackMode = "hold"; }, drop: () => { ackMode = "drop"; }, denyContract: () => { allowContract = false; } };
}

test("native HTTP local workflow: same-origin, strict request, single owner, idempotent task and waiting-only cancel", { timeout: 20000 }, async t => {
    const f = await fixture(t);
    const host = await f.start(), other = await f.start(join(f.dir, "other"));
    assert.equal((await other.request("/health")).status, 200);
    assert.equal((await other.request("/api/channels")).status, 200);
    assert.equal((await other.request(f.route, f.submission)).status, 400);
    assert.equal((await host.request(f.route, f.submission, "https://not-local.invalid")).status, 403);
    assert.equal((await host.request(f.route, { ...f.submission, graph: {} })).status, 400);
    const res = await host.request(f.route, f.submission); assert.equal(res.status, 202);
    await f.until(f.counts, v => v.prompts === 1);
    assert.equal((await host.request(f.route, f.submission)).status, 202);
    assert.equal((await host.request(f.route, { ...f.submission, request: { ...f.submission.request, parameters: { seed: 43 } } })).status, 409);
    assert.equal((await host.request(f.route, { ...f.submission, taskId: "another" })).status, 409);
    const cancel = await host.request("/api/models/task/fixture-task/cancel", {});
    assert.equal(cancel.status, 202); assert.deepEqual(await cancel.json(), { status: "waiting-only", remoteCancelled: false });
    assert.equal((await f.snapshot(host)).status, "running"); assert.equal(f.counts().releases, 0);
    f.complete();
    const done = await f.until(() => f.snapshot(host), v => v.status === "completed");
    assert.deepEqual(done.target, f.submission.target);
    assert.deepEqual(Buffer.from(await (await host.request("/api/assets/images/" + done.result[0].key)).arrayBuffer()), png);
    assert.deepEqual(f.counts(), { prompts: 1, acquires: 1, releases: 1, downloads: 1, heartbeats: 0 });
    await f.stop(host.child); await f.stop(other.child);
});
test("real host SIGKILL after accepted/no ACK; native startup resumes original receipt and delivers once", { timeout: 20000 }, async t => {
    const f = await fixture(t); f.hold(); const host = await f.start();
    assert.equal((await host.request(f.route, f.submission)).status, 202);
    await f.until(f.counts, v => v.prompts === 1);
    const [file] = (await readdir(f.journal)).filter(n => n.endsWith(".json"));
    const pre = JSON.parse(await readFile(join(f.journal, file), "utf8"));
    assert.equal(pre.attempts[0].state, "intent"); assert.equal(pre.attempts[0].promptId, undefined);
    await f.kill(host.child);
    const restarted = await f.start(); await f.until(f.counts, v => v.heartbeats >= 1);
    assert.equal(f.counts().releases, 0); f.complete();
    const done = await f.until(() => f.snapshot(restarted), v => v.status === "completed");
    assert.deepEqual(done.target, f.submission.target);
    assert.deepEqual(Buffer.from(await (await restarted.request("/api/assets/images/" + done.result[0].key)).arrayBuffer()), png);
    await f.stop(restarted.child);
    const reopened = await f.start();
    assert.equal((await f.snapshot(reopened)).result[0].key, done.result[0].key);
    assert.equal((await reopened.request(f.route, f.submission)).status, 202);
    assert.equal(f.counts().prompts, 1); assert.equal(f.counts().acquires, 1); assert.equal(f.counts().releases, 1); assert.equal(f.counts().downloads, 1);
    await f.stop(reopened.child);
});
test("live lost ACK transfers custody to same worker recovery without resubmission", { timeout: 15000 }, async t => {
    const f = await fixture(t); f.drop(); const host = await f.start();
    assert.equal((await host.request(f.route, f.submission)).status, 202);
    await f.until(f.counts, v => v.heartbeats >= 1);
    assert.equal(f.counts().releases, 0); f.complete();
    await f.until(() => f.snapshot(host), v => v.status === "completed");
    assert.equal(f.counts().prompts, 1); assert.equal(f.counts().acquires, 1); assert.equal(f.counts().releases, 1);
    await f.stop(host.child);
});
test("unverified receipt contract fails before lease and prompt", { timeout: 15000 }, async t => {
    const f = await fixture(t); f.denyContract(); const host = await f.start();
    assert.equal((await host.request(f.route, f.submission)).status, 202);
    const denied = await f.until(() => f.snapshot(host), v => v.status !== "running");
    assert.equal(denied.status, "failed");
    assert.deepEqual(f.counts(), { prompts: 0, acquires: 0, releases: 0, downloads: 0, heartbeats: 0 });
    await f.stop(host.child);
});

test("real host SIGKILL after native asset saved but before task completion; stable asset reused", { timeout: 20000 }, async t => {
    const f = await fixture(t); const host = await f.start(f.workspace, "hold-completion");
    assert.equal((await host.request(f.route, f.submission)).status, 202);
    await f.until(f.counts, v => v.prompts === 1);
    f.complete();
    await f.until(() => host.output, v => v.includes("BEFORE_COMPLETE"));
    const assetDir = join(f.workspace, "assets", "images");
    const original = (await readdir(assetDir)).filter(n => n.endsWith(".json"));
    assert.equal(original.length, 1);
    const assetRecord = JSON.parse(await readFile(join(assetDir, original[0]), "utf8"));
    assert.equal((await f.snapshot(host)).status, "running");
    assert.equal(f.counts().releases, 1);
    await f.kill(host.child);
    const reopened = await f.start();
    const done = await f.until(() => f.snapshot(reopened), v => v.status === "completed");
    assert.equal(done.result[0].key, assetRecord.key);
    assert.deepEqual(done.target, f.submission.target);
    assert.deepEqual((await readdir(assetDir)).filter(n => n.endsWith(".json")), original);
    assert.deepEqual(Buffer.from(await (await reopened.request("/api/assets/images/" + done.result[0].key)).arrayBuffer()), png);
    assert.equal(f.counts().prompts, 1); assert.equal(f.counts().acquires, 1); assert.equal(f.counts().releases, 1); assert.equal(f.counts().downloads, 2);
    await f.stop(reopened.child);
});

test("local single-video result uses the native media collection; default host stays disabled", { timeout: 20000 }, async t => {
    const f = await fixture(t);
    const disabled = await f.start(join(f.dir, "disabled"), "disabled");
    assert.equal((await disabled.request("/health")).status, 200);
    assert.equal((await disabled.request("/api/channels")).status, 200);
    assert.equal((await disabled.request(f.route, f.submission)).status, 400);
    const host = await f.start();
    assert.equal((await host.request(f.route, { ...f.submission, request: { ...f.submission.request, workflowId: "unregistered" } })).status, 400);
    assert.equal((await host.request(f.route, { ...f.submission, request: { ...f.submission.request, workflowId: "fixture-video" } })).status, 202);
    await f.until(f.counts, v => v.prompts === 1);
    f.complete();
    const done = await f.until(() => f.snapshot(host), v => v.status === "completed");
    assert.equal(done.action, "video"); assert.equal(done.result.collection, "media"); assert.equal(done.result.mimeType, "video/mp4");
    assert.deepEqual(Buffer.from(await (await host.request("/api/assets/media/" + done.result.key)).arrayBuffer()), videoBytes);
    assert.equal(f.counts().prompts, 1); assert.equal(f.counts().acquires, 1); assert.equal(f.counts().releases, 1);
    await f.stop(host.child); await f.stop(disabled.child);
});
