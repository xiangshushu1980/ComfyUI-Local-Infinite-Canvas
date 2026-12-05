import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import type { NativeWorkflowDescriptor } from "@infinite-canvas/shared/local-workflow";
import { PluginManager } from "../plugins/manager.js";
import { FsStorage } from "../storage/fs-storage.js";

const qwen = "image-qwen21:t2i", h3 = "h3-fast-v1";
const projectId = "ng3-browser";
const projectPath = "/api/storage/projects/" + projectId;
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAIAAADTED8xAAACwElEQVR4nO3TMQ0AMAzAsIIdpmEarMHoEUsGkCdz7oOsWS+ARQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQJoBSDMAaQYgzQCkGYA0A5BmANIMQNoHfHUaX9EgIdoAAAAASUVORK5CYII=", "base64");
const img = (n: number) => ({ key: key(n), mimeType: "image/png", collection: "images" });
const vid = (n: number) => ({ key: key(n), mimeType: "video/mp4", collection: "media" });
const key = (n: number) => "comfy-" + n.toString(16).padStart(48, "0");
const env = process.env;
const focused = env.WAR169_NG3_FOCUS === "1";
const human = env.WAR169_NG5_HUMAN === "1";
const enabled = !!(env.WAR169_PLAYWRIGHT && env.WAR169_CHROMIUM && env.WAR169_UI_DIR && env.WAR169_NG3_VIDEO);

function descriptor(kind: "image" | "video", revision: string): NativeWorkflowDescriptor {
    const image = kind === "image";
    return {
        id: image ? qwen : h3, label: image ? "Qwen fixture" : "H3 fixture", description: "", revision,
        ...(!image && { promptFormat: "h3-ref2va" as const }),
        nativeGeneration: { enabled: true, kind, label: image ? "Qwen fixture" : "H3 fixture" },
        parameters: [
            { key: "prompt", type: "textarea", required: true },
            { key: "seed", label: "种子", type: "number", min: 0, max: 4294967295, step: 1 },
            { key: "width", label: "宽度", type: "number", min: 256, max: 1024, step: 32, ...(!image && { default: 768 }) },
            { key: "height", label: "高度", type: "number", min: 256, max: 1024, step: 32, ...(!image && { default: 512 }) },
            ...(image ? [{ key: "cfg", label: "CFG", type: "number" as const, min: 1, max: revision === "v1" ? 4 : 2, default: 1 }]
                : [{ key: "length", label: "帧数", type: "number" as const, min: 96, max: 355, step: 1, default: 121 }]),
            ...(revision === "v2" ? [{ key: "shift", label: "位移", type: "number" as const, min: 0, max: 3, default: 2 }] : []),
        ],
        inputs: image ? [] : [{ role: "reference", kind: "image", min: 0, max: 4 }],
        output: { kind, nodeId: "17", field: "images" },
        loras: [], resourceState: "ready", missingResources: [],
    };
}

async function eventually<T>(action: () => Promise<T>, accept: (value: T) => boolean, ms = 12000): Promise<T> {
    const end = Date.now() + ms;
    do {
        const value = await action();
        if (accept(value)) return value;
        await delay(75);
    } while (Date.now() < end);
    throw new Error("fixture condition did not settle");
}

test("NG3 browser native generation against isolated host and mocked model HTTP", { skip: !enabled, timeout: 240_000 }, async t => {
    const temp = await mkdtemp(join(tmpdir(), "canvas-ng3-browser-"));
    let closeBrowser: (() => Promise<void>) | undefined;
    let closing = false;
    let statusReads = 0;
    let statusStale = false;
    const data = join(temp, "workspace");
    const video = await readFile(env.WAR169_NG3_VIDEO!);
    const store = await FsStorage.open(data);
    const now = new Date().toISOString();
    const node = (id: string, type: string, x: number, y: number, metadata = {}) => ({
        id, type, title: id, position: { x, y }, width: 225, height: 170, metadata,
    });
    const project = (id: string, nodes: unknown[], connections: unknown[] = []) => ({
        schemaVersion: 1, id, title: id, createdAt: now, updatedAt: now, nodes, connections,
    });
    try {
        await store.save("projects", projectId, project(projectId, [
            node("image-node", "image", 170, 85, { model: "fixture-group::cloud-image", size: "1024x1024", quality: "high", count: 1 }),
            node("video-node", "video", 670, 85, { model: "fixture-group::cloud-video", size: "16:9", seconds: "6" }),
            node("missing-key", "image", 425, 85, { model: "no-key::missing-image" }),
        ], [{ id: "image-to-video", fromNodeId: "image-node", toNodeId: "video-node" }]), "fixture");
        await store.save("projects", "other-project", project("other-project", [node("image-node", "image", 170, 85)]), "fixture");
        await store.save("privateChannels", "channels", [{
            id: "synthetic-siwc", name: "SIWC fixture", baseUrl: "https://invalid.example",
            groups: [
                { id: "fixture-group", name: "Fixture group", apiKey: "synthetic-key", models: [
                    { name: "cloud-image", capability: "image", scriptId: "openai-image" },
                    { name: "cloud-video", capability: "video", scriptId: "openai-video" },
                    { name: "cloud-chat", capability: "text", scriptId: "openai-chat" },
                ] },
                { id: "no-key", name: "No key", apiKey: "", models: [{ name: "missing-image", capability: "image", scriptId: "openai-image" }] },
            ],
        }], "fixture");
        for (let n = 1; n <= 14; n++) await store.saveAsset("images", key(n), Readable.from(png), "image/png", "fixture");
        for (const n of [30, 31]) await store.saveAsset("media", key(n), Readable.from(video), "video/mp4", "fixture");
        if (focused) {
            const plugin = join(data, "plugins", "ng3-probe");
            await mkdir(plugin, { recursive: true });
            await writeFile(join(plugin, "client.js"), `export default { contributions: [], setup(ctx) {
                window.__ng3Probe = { list: capability => ctx.models.listModels({capability}), reject: model => ctx.models.generateImage({ model, prompt: "must not execute" }) };
                const off = ctx.on("result.applied", event => console.log("NG3_APPLIED " + JSON.stringify(event)));
                return () => { off(); delete window.__ng3Probe; };
            } };`);
            const manager = new PluginManager(store);
            try { await manager.enable("ng3-probe", true); } finally { await manager.close(); }
        }
    } finally { await store.close(); }

    // Disabled executor. All model HTTP is intercepted before it can reach the server.
    const child = spawn(process.execPath, ["--import", import.meta.resolve("tsx"),
        fileURLToPath(new URL("./fixtures/local-workflow-host.mts", import.meta.url)),
        data, join(temp, "journal"), env.WAR169_UI_DIR!, "http://127.0.0.1:1", focused ? "disabled-probe" : "disabled",
    ], { stdio: ["ignore", "pipe", "inherit"] });
    t.after(async () => {
        closing = true;
        try { await closeBrowser?.(); }
        finally {
            if (child.exitCode === null && child.signalCode === null) {
                const exited = once(child, "exit");
                child.kill("SIGKILL");
                await exited;
            }
            await rm(temp, { recursive: true, force: true });
        }
    });
    let output = "";
    child.stdout!.on("data", chunk => { output += chunk; });
    const line = await eventually(async () => output.match(/^HOST (http:\/\/127\.0\.0\.1:\d+)/m), Boolean);
    const origin = line![1];
    const get = async (path: string) => (await fetch(origin + path)).json();
    const metadata = async (nodeId: string, path = projectPath) =>
        (await get(path))?.value?.nodes.find((item: { id: string }) => item.id === nodeId)?.metadata;
    const initialChannels = await get("/api/channels");
    const { chromium } = createRequire(import.meta.url)(env.WAR169_PLAYWRIGHT!);
    const browser = await chromium.launch({
        executablePath: env.WAR169_CHROMIUM, headless: true,
        args: ["--disable-gpu", "--disable-background-networking", "--no-first-run", "--disable-sync"],
    });
    closeBrowser = () => browser.close();
    const context = await browser.newContext({ viewport: { width: 1550, height: 1000 }, serviceWorkers: "block" });

    if (focused) await context.addInitScript(() => localStorage.setItem("canvas-image-toolbar-preferences", JSON.stringify({visibility:{"builtin:image-angle":true},showLabels:false})));
    type Submission = { taskId: string; target: { projectId: string; nodeId: string; slotId?: string; page: string }; request: any };
    const local: Submission[] = [], cloud: Submission[] = [], reads: string[] = [], resumes: string[] = [];
    const snapshots = new Map<string, any>();
    const errors: unknown[] = [];
    let revision = "v1", available = true, offline = false, cancelled = 0, channelsPut = 0;
    let mode: "complete" | "reject" | "drop" | "hold" | "bad-result" = "complete";
    let failAsset = false, holdSave = false, failedAssetReads = 0;
    let savingBinding = false;
    const releaseSave = Promise.withResolvers<void>();
    let expectedApplyKey: string | undefined;
    const mediaWrites: string[] = [];
    const complete = (id: string, result?: unknown) => {
        const original = snapshots.get(id)!;
        snapshots.set(id, { ...original, status: "completed", revision: "finished", result: result ?? original.result });
    };
    await context.route("**/*", async (route: any) => {
        const request = route.request(), url = new URL(request.url());
        if (url.origin !== origin) {
            if (["blob:", "data:", "about:"].includes(url.protocol)) return route.continue();
            return route.abort();
        }
        const path = url.pathname, method = request.method();
        const json = (value: unknown, status = 200) => route.fulfill({ json: value, status });
        try {
            if (path === "/api/channels" && method === "PUT") {
                channelsPut++;
                return json({ error: { code: "STORAGE_INVALID" } }, 400);
            }
            if (path === projectPath && method === "PUT" && holdSave &&
                request.postDataJSON().value?.nodes.some((item: any) => item.metadata?.tasks?.some((binding: any) => binding.local))) {
                holdSave = false;
                savingBinding = true;
                await releaseSave.promise;
                return route.continue();
            }
            if (/^\/api\/assets\/(images|media)\//.test(path) && method === "PUT") mediaWrites.push(path);
            if (failAsset && expectedApplyKey && path.endsWith("/" + expectedApplyKey)) { failedAssetReads++; return json({}, 503); }
            if (!path.startsWith("/api/models/")) {
                if (path === "/api/channels/models" || path.startsWith("/api/network")) return route.abort();
                return route.continue();
            }
            if (path === "/api/models/director-agents/"+projectId) return json([]);
            if (path === "/api/models/local-workflow/status") {
                const state = statusStale ? "stale" : "available";
                const at = "2026-12-03T01:00:00.000Z";
                statusReads++;
                return json({ checkedAt: at, comfy: statusStale ? "unavailable" : "available",
                    queue: { state, at, value: { running: 1, pending: 2 } },
                    gpu: { state, at, value: { name: "Fixture GPU", usedBytes: 8 * 2 ** 30, totalBytes: 16 * 2 ** 30 } },
                    allocator: { state, at, value: { usedBytes: 2 ** 30, reservedBytes: 2 ** 31 } },
                });
            }
            if (path === "/api/models/local-workflow/catalog") return offline
                ? json({ error: { code: "MODEL_UNAVAILABLE" } }, 503)
                : json({ executionAvailable: available, catalog: [descriptor("image", revision), descriptor("video", "v1")] });
            if (path === "/api/models/local-workflow/task" || path === "/api/models/task") {
                const body: Submission = request.postDataJSON();
                const isLocal = path.includes("local-workflow");
                const list = isLocal ? local : cloud;
                list.push(body);
                const meta = await metadata(body.target.nodeId);
                assert.equal(body.target.page, "canvas");
                assert.equal(body.target.projectId, projectId);
                assert(!("sourceId" in body.target));
                const binding = meta.tasks.find((binding: any) => binding.taskId === body.taskId);
                assert(binding, "POST must observe saved binding in the real host");
                const action = isLocal ? (body.request.workflowId === qwen ? "image" : "video") : body.request.action;
                if (action === "image") assert(meta.images.some((slot: any) => slot.id === body.target.slotId));
                if (isLocal) {
                    assert.equal(binding.local, action);
                    const frozen = action === "image" ? meta.images.find((slot: any) => slot.id === body.target.slotId).localWorkflowRequest : meta.localWorkflowRequest;
                    assert.deepEqual(frozen, body.request);
                    if (action === "video") assert(!("slotId" in body.target));
                    if (mode === "reject") return json({ admitted: false, error: { code: "MODEL_CONFIG_MISSING", message: "fixture admission denied" } }, 400);
                }
                const asset = action === "image" ? img(isLocal ? list.length : 14) : vid(isLocal ? 30 : 31);
                const result = action === "image" ? [asset] : asset;
                const snapshot = {
                    taskId: body.taskId, action, target: body.target, model: isLocal ? body.request.workflowId : body.request.call.model,
                    status: !isLocal || mode === "complete" || mode === "bad-result" ? "completed" : "running",
                    revision: "start", createdAt: Date.now(), updatedAt: Date.now(),
                    result: isLocal && mode === "bad-result" ? [asset, asset] : result,
                };
                snapshots.set(body.taskId, snapshot);
                if (isLocal && mode === "drop") return route.abort("connectionreset");
                return json(snapshot, 202);
            }
            if (path === "/api/models/task/changes") {
                const watchers = request.postDataJSON();
                const changed = await eventually(async () => closing || watchers.map((item: any) => snapshots.get(item.taskId)).find((item: any) => item && watchers.find((w: any) => w.taskId === item.taskId).revision !== item.revision), Boolean, 80000);
                if (closing) return;
                return json(changed);
            }
            const [, id, operation] = path.match(/^\/api\/models\/task\/([^/]+)(?:\/([^/]+))?$/) ?? [];
            if (id) {
                if (operation === "cancel") { cancelled++; return json({ status: "waiting-only" }, 202); }
                if (operation === "resume") { resumes.push(id); complete(id); return json({}, 202); }
                reads.push(id);
                return snapshots.has(id) ? json(snapshots.get(id)) : json({ error: { code: "MODEL_TASK_MISSING" } }, 404);
            }
            throw Error("Unexpected model route " + path);
        } catch (error) {
            if (closing) return;
            errors.push(error);
            return json({ error: { code: "MODEL_UNAVAILABLE" } }, 500);
        }
    });

    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on("pageerror", (error: Error) => errors.push(error));
    const appliedEvents: any[] = [];
    const consoleErrors: string[] = [];
    page.on("console", (message: any) => {
        const text = message.text();
        if (text.startsWith("NG3_APPLIED ")) appliedEvents.push(JSON.parse(text.slice("NG3_APPLIED ".length)));
        if (message.type() === "error") consoleErrors.push(text);
    });
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const selectNode = async (id: string) => page.locator(`[data-node-id="${id}"]`).click();
    const fillPrompt = async (text: string) => page.locator('[role="textbox"][aria-multiline="true"]').fill(text);
    const choose = async (label: string, previous: string) => {
        await button(previous).click();
        await page.getByRole("option", { name: new RegExp(label) }).click();
    };
    const ui = {
        generate: () => button("生成").click(),
        param: () => button("本地工作流参数").click(),
        close: () => page.keyboard.press("Escape"),
        waitAsset: (id: string, assetKey: string) => eventually(() => metadata(id), meta => meta?.storageKey === assetKey && !meta.tasks?.length),
        waitError: (id: string, message: RegExp) => eventually(() => metadata(id), meta => message.test(meta?.errorDetails ?? "")),
        waitPost: (n: number) => eventually(async () => local.at(n - 1), Boolean),
    };
    const open = async (id: string) => {
        await page.goto(origin + "/canvas/" + projectId);
        await selectNode(id);
        await button("生成").waitFor().catch(async (error: unknown) => {
            console.log("Reopen diagnostics", id, await page.locator("[data-node-id]").count(), await page.getByRole("button").allTextContents());
            throw error;
        });
    };
    console.log("NG3 fixture HOST", origin);
    await open("image-node");
    console.log("NG3 browser loaded canvas and editor");
    if (human) {
        await choose("Qwen fixture", "cloud-image");
        await page.getByText(/无图片、视频或音频输入/).waitFor();
        await fillPrompt("human acceptance: leave the panel during a running task");
        mode = "hold";
        await ui.generate();
        const submitted = (await ui.waitPost(1))!;
        await button("停止等待").waitFor();
        const firstRing = page.locator('[data-node-id="image-node"] [data-local-phase]');
        const status = page.getByLabel("本地工作流状态");
        assert.match(await status.getAttribute("title"), /1 运行 \/ 2 等待[\s\S]*8.0 \/ 16.0[\s\S]*1.00 \/ 2.00/);
        await firstRing.filter({ hasText: "已接纳" }).waitFor();
        const start = snapshots.get(submitted.taskId);
        snapshots.set(submitted.taskId, { ...start, revision: "sampling", localProgress: { phase: "sampling", sampled: { step: 3, total: 8 } } });
        await firstRing.getByRole("progressbar").waitFor();
        assert.equal(await firstRing.getByRole("progressbar").getAttribute("aria-valuenow"), "3");
        await selectNode("video-node");
        await firstRing.getByRole("progressbar").waitFor();
        assert.equal(await page.locator('[data-node-id="video-node"] [data-local-phase]').count(), 0);
        snapshots.set(submitted.taskId, { ...start, revision: "unknown", localProgress: { phase: "recovering" } });
        await firstRing.filter({ hasText: "进度未知" }).waitFor();
        assert.equal(await firstRing.getByRole("progressbar").count(), 0);
        statusStale = true;
        await status.getByLabel("ComfyUI 不可用",{exact:true}).waitFor();
        await status.locator('[data-status="queue"]').getByText("~1/2",{exact:true}).waitFor();
        await status.locator('[data-status="gpu"]').getByText("~8.0/16G",{exact:true}).waitFor();
        assert.equal(statusReads, 2);
        complete(submitted.taskId);
        console.log("HUMAN fixture completed after switching node", submitted.taskId);
        await ui.waitAsset("image-node", key(1));
        assert.equal(local.length, 1);
        assert.equal(cancelled, 0);
        console.log("PASS local result applies without open source panel or reload");
        await choose("H3 fixture", "cloud-video");
        await ui.generate();
        await page.getByRole("alert").filter({ hasText: "请输入提示词，再生成本地工作流。" }).waitFor();
        assert.equal(local.length, 1);
        await fillPrompt("short invalid prompt");
        await ui.generate();
        await page.getByRole("alert").filter({ hasText: "H3 Ref2VA 需要六段式有序提示词" }).waitFor();
        assert.equal(local.length, 1);
        console.log("PASS empty and invalid video prompts explain rejection; no submission");
        await page.getByText(/image-node · 参考图片 1 · <Picture 1>/).waitFor();
        await button("补齐 H3 六段结构").click();
        const template = (await eventually(() => metadata("video-node"), meta => meta?.composerContent?.includes("non_diegetic_music:"))).composerContent;
        assert.match(template, /subject_definitions: <Picture 1>/);
        assert.match(template, /summary: short invalid prompt/);
        const valid = template.replace("summary: short invalid prompt", "summary: edited fixture");
        await fillPrompt(valid);
        await ui.generate();
        const submittedVideo = (await ui.waitPost(2))!;
        assert.equal(submittedVideo.request.parameters.prompt, valid);
        assert.deepEqual(submittedVideo.request.inputs, [{ kind: "image", role: "reference", collection: "images", key: key(1) }]);
        await button("停止等待").waitFor();
        await selectNode("image-node");
        await delay(500);
        complete(submittedVideo.taskId);
        await ui.waitAsset("video-node", key(30));
        assert.equal(local.length, 2);
        assert.equal(cancelled, 0);
        assert.equal(cloud.length, 0);
        assert.deepEqual(errors, []);
        console.log("PASS video result applies without open panel or reload");
        return;
    }
    if (focused) {
        await page.waitForFunction(() => !!(window as any).__ng3Probe);
        const models = await page.evaluate(async () => {
            const probe = (window as any).__ng3Probe;
            return Promise.all(["image", "video", "text"].map(kind => probe.list(kind)));
        });
        assert(models[0].some((entry: any) => entry.value === "fixture-group::cloud-image"));
        assert(models[1].some((entry: any) => entry.value === "fixture-group::cloud-video"));
        assert(models[2].some((entry: any) => entry.value === "fixture-group::cloud-chat"));
        assert(!JSON.stringify(models).match(/image-qwen21|h3-fast-v1|Qwen fixture|H3 fixture/));
        assert.equal(await page.evaluate(async (id: string) => {
            try { await (window as any).__ng3Probe.reject(id); return false; } catch { return true; }
        }, qwen), true);
        assert.equal(local.length + cloud.length, 0);
        console.log("PASS Plugin SDK models list and explicit local ID rejection");
        // Config dialog from intentional rejected plugin call is closed before canvas selection.
        await page.keyboard.press("Escape");
        await open("image-node");
        await choose("Qwen fixture", "cloud-image");
        await fillPrompt("event probe image");
        await ui.generate();
        const submitted = (await ui.waitPost(1))!;
        await ui.waitAsset("image-node", key(1));
        await eventually(async () => appliedEvents.length, n => n === 1);
        assert.deepEqual(appliedEvents[0], { projectId, kind: "image", nodeIds: ["image-node"], taskId: submitted.taskId });
        await open("image-node");
        assert.equal(appliedEvents.length, 1);
        console.log("PASS image result.applied exactly once and refresh no replay", submitted.taskId);
        // Existing image editor entry refuses a local generation; no child/task/cloud request.
        const beforeNodes = (await get(projectPath)).value.nodes.length;
        await page.getByRole("button", { name: "添加蒙版遮罩后局部修改", exact: true }).click();
        await page.getByLabel("修改要求", { exact: true }).fill("change color");
        console.log("Mask dialog buttons", await page.getByRole("button").allTextContents());
        // Brush on visible mask canvas to satisfy the editor's mask precondition.
        const maskCanvas = page.locator('canvas.cursor-none:visible');
        await maskCanvas.waitFor();
        const rect = await maskCanvas.boundingBox();
        assert(rect);
        await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
        await page.mouse.down();
        await page.mouse.move(rect.x + rect.width / 2 + 15, rect.y + rect.height / 2 + 15, { steps: 5 });
        await page.mouse.up();
        await button("立刻生成").click();
        await eventually(async () => consoleErrors, arr => arr.some(v => v.includes("nodeEditImageMask")));
        assert(consoleErrors.some(v => v.includes("本地工作流不支持此图片编辑命令")));
        await page.getByText("本地工作流不支持此图片编辑命令，请主动切换到线上模型。", {exact:true}).waitFor();
        assert.equal((await get(projectPath)).value.nodes.length, beforeNodes);
        assert.equal(local.length, 1); assert.equal(cloud.length, 0);
        console.log("PASS mask generation entry rejects local selection visibly without mutation or model request");
        await open("image-node");
        await button("生成角度").click();
        await button("AI 生成").click();
        await page.getByText("本地工作流不支持此图片编辑命令，请主动切换到线上模型。", {exact:true}).waitFor();
        assert.equal((await get(projectPath)).value.nodes.length, beforeNodes);
        assert.equal(local.length, 1); assert.equal(cloud.length, 0);
        console.log("PASS angle generation entry rejects local selection visibly without mutation or model request");
        await open("video-node");
        await choose("H3 fixture", "cloud-video");
        const eventPrompt = "subject_definitions: <Picture 1>\nsummary: fixture\nretention_analysis: preserve\ndetailed_description: motion\noverall_soundscape: test\nnon_diegetic_music: none";
        await fillPrompt(eventPrompt);
        await eventually(() => metadata("video-node"), meta => meta?.composerContent === eventPrompt);
        await ui.generate();
        const submittedVideo = (await ui.waitPost(2))!;
        await ui.waitAsset("video-node", key(30));
        await eventually(async () => appliedEvents.length, n => n === 2);
        assert.deepEqual(appliedEvents[1], { projectId, kind: "video", nodeIds: ["video-node"], taskId: submittedVideo.taskId });
        await open("video-node");
        assert.equal(appliedEvents.length, 2);
        assert.equal(local.length, 2); assert.equal(cloud.length, 0);
        console.log("PASS video result.applied exactly once and refresh no replay", submittedVideo.taskId);
        await page.goto(origin + "/canvas/" + projectId);
        await button("Agent").click();
        const agent = page.getByLabel("聊天内容", {exact:true});
        await agent.waitFor();
        const agentPicker = page.locator("aside button[title]").filter({hasText: /cloud-chat|选择模型|请先选择模型/}).first();
        await agentPicker.click();
        const agentOptions = await page.getByRole("option").allTextContents();
        assert(agentOptions.some(v => v.includes("cloud-chat")));
        assert(!agentOptions.some(v => /Qwen fixture|H3 fixture|ComfyUI/.test(v)));
        await page.getByRole("option", { name: /cloud-chat/ }).click();
        console.log("PASS Canvas Agent picker", agentOptions);
        await page.goto(origin + "/create");
        for (const [tab, label] of [["图片创作", "cloud-image"], ["视频创作", "cloud-video"], ["Agent 模式", "cloud-chat"]]) {
            await page.getByRole("tab", { name: tab, exact: true }).click();
            const picker = page.locator('button[title]').filter({hasText: /cloud-|选择模型|请先选择模型/}).first();
            await picker.click();
            const options = await page.getByRole("option").allTextContents();
            assert(options.some(v => v.includes(label)), JSON.stringify(options));
            assert(!options.some(v => /Qwen fixture|H3 fixture|ComfyUI/.test(v)), JSON.stringify(options));
            await page.getByRole("option", { name: new RegExp(label) }).click();
            console.log("PASS Create", tab, options);
        }
        assert.equal(channelsPut, 0);
        assert.deepEqual(await get("/api/channels"), initialChannels);
        assert.deepEqual(errors, []);
        return;
    }
    await choose("Qwen fixture", "cloud-image");
    await ui.param();
    assert.equal(await page.getByLabel("CFG", { exact: true }).inputValue(), "1");
    await page.getByLabel("种子", { exact: true }).fill("42");
    await page.getByLabel("CFG", { exact: true }).fill("3");
    await ui.close();
    await choose("cloud-image", "Qwen fixture");
    await choose("Qwen fixture", "cloud-image");
    await ui.param();
    assert.equal(await page.getByLabel("种子", { exact: true }).inputValue(), "42");
    revision = "v2";
    await button("刷新工作流目录").click();
    await page.getByText("请重设参数 cfg", { exact: true }).waitFor();
    await button("重设失效参数并确认").click();
    assert.equal(await page.getByLabel("位移", { exact: true }).inputValue(), "2");
    assert.equal(await page.getByLabel("CFG", { exact: true }).inputValue(), "1");
    await page.getByLabel("宽度", { exact: true }).fill("769");
    await page.getByLabel("高度", { exact: true }).fill("512");
    await ui.close();
    await fillPrompt("first image");
    await ui.generate();
    await page.getByText("工作流参数无效，请检查并重设。", { exact: true }).waitFor();
    assert.equal(local.length, 0);
    await ui.param();
    await page.getByLabel("宽度", { exact: true }).fill("768");
    await ui.close();

    console.log("NG3 browser validated settings and invalid parameter");
    mode = "reject";
    holdSave = true;
    await ui.generate();
    await eventually(async () => savingBinding, Boolean);
    assert.equal(local.length, 0, "submission ahead of save response");
    releaseSave.resolve();
    await ui.waitPost(1);
    await ui.waitError("image-node", /fixture admission denied/);
    assert.equal((await metadata("image-node")).tasks.length, 0);

    mode = "drop";
    await ui.generate();
    const lost = (await ui.waitPost(2))!;
    const unknown = await ui.waitError("image-node", /提交回执未知.*查询原任务/);
    assert.equal(unknown.images.find((slot: any) => slot.id === lost.target.slotId).status, "error");
    assert.match(unknown.images.find((slot: any) => slot.id === lost.target.slotId).errorDetails, /提交回执未知/);
    await button("生成").waitFor();
    assert.equal(await button("生成").isDisabled(), true);
    assert.equal((await metadata("image-node")).tasks[0].taskId, lost.taskId);
    assert.equal(cloud.length, 0);
    snapshots.set(lost.taskId, { ...snapshots.get(lost.taskId), status: "paused", revision: "paused", code: "MODEL_TASK_PAUSED" });
    await open("image-node");
    await button("查询原任务").last().click();
    await ui.waitAsset("image-node", key(2));
    assert.deepEqual(resumes, [lost.taskId]);
    const image = await metadata("image-node");
    assert.equal(image.images.find((slot: any) => slot.id === lost.target.slotId).storageKey, key(2));
    assert.equal(image.naturalWidth, 256);
    assert.equal(image.naturalHeight, 256);
    assert.equal(image.bytes, png.length);
    assert.equal(image.localWorkflow.values.seed, 42);
    assert.equal(image.model, "fixture-group::cloud-image");
    console.log("PASS save-before-submit, explicit rejection, lost ACK, refresh/resume original ID, image key and metadata");

    mode = "bad-result";
    await ui.generate();
    const malformed = (await ui.waitPost(3))!;
    await ui.waitError("image-node", /结果/);
    assert.equal((await metadata("image-node")).tasks[0].taskId, malformed.taskId);
    complete(malformed.taskId, [img(3)]);
    failAsset = true;
    expectedApplyKey = key(3);
    await button("查询原任务").last().click();
    await eventually(async () => failedAssetReads, count => count > 0);
    await ui.waitError("image-node", /暂时无法读取生成结果/);
    await button("生成").waitFor();
    assert.equal((await metadata("image-node")).tasks[0].taskId, malformed.taskId);
    failAsset = false;
    await button("查询原任务").last().click();
    await ui.waitAsset("image-node", key(3));

    await ui.param();
    await page.getByLabel("种子", { exact: true }).fill("99");
    await ui.close();
    await fillPrompt("current settings prompt");
    mode = "complete";
    await button("按上次参数重跑").click();
    const rerun = (await ui.waitPost(4))!;
    assert.equal(rerun.request.parameters.seed, 42);
    assert.equal(rerun.request.parameters.prompt, "first image");
    assert.equal(rerun.target.slotId, malformed.target.slotId);
    await ui.waitAsset("image-node", key(4));
    await ui.generate();
    const current = (await ui.waitPost(5))!;
    assert.equal(current.request.parameters.seed, 99);
    assert.equal(current.request.parameters.prompt, "current settings prompt");
    assert.notEqual(current.target.slotId, rerun.target.slotId);
    await ui.waitAsset("image-node", key(5));
    console.log("PASS dynamic schema, local/online settings persistence, result rejection/recovery, saved rerun vs current generate");

    await selectNode("video-node");
    await choose("H3 fixture", "cloud-video");
    const h3Prompt = "subject_definitions: <Picture 1>\nsummary: fixture\nretention_analysis: preserve\ndetailed_description: motion\noverall_soundscape: test\nnon_diegetic_music: none";
    await fillPrompt(h3Prompt);
    await eventually(() => metadata("video-node"), meta => meta?.composerContent === h3Prompt);
    mode = "hold";
    console.log("H3 prompt before generate", JSON.stringify(await page.locator('[role="textbox"][aria-multiline="true"]').innerHTML()));
    await ui.generate();
    const long = (await ui.waitPost(6).catch(async error => {
        console.log("H3 diagnostics", JSON.stringify(await metadata("video-node")), await page.locator('[data-sonner-toast]').allTextContents(), errors);
        throw error;
    }))!;
    assert.deepEqual(long.request.inputs, [{ kind: "image", role: "reference", collection: "images", key: key(5) }]);
    assert.equal(long.request.parameters.length, 121);
    assert.equal(long.request.parameters.prompt, h3Prompt);
    await eventually(async () => reads.includes(long.taskId), Boolean);
    await button("停止等待").click();
    const confirmation = page.getByRole("alertdialog", { name: "停止等待？" });
    await confirmation.getByRole("button", { name: "停止等待", exact: true }).click();
    await ui.waitError("video-node", /已停止等待/);
    assert.equal(cancelled, 0);
    const stopped = await metadata("video-node");
    assert.equal(stopped.tasks[0].taskId, long.taskId);
    assert.equal(stopped.tasks[0].waitingStopped, true);
    const start = Date.now();
    await button("查询原任务").last().click();
    await eventually(async () => reads.filter(id => id === long.taskId).length, count => count >= 2);
    await delay(env.WAR169_NG3_LONG === "1" ? 62_000 : 250);
    assert.equal(local.length, 6);
    assert.equal((await metadata("video-node")).tasks[0].taskId, long.taskId);
    complete(long.taskId);
    const actual = await ui.waitAsset("video-node", key(30));
    assert.equal(actual.naturalWidth, 64);
    assert.equal(actual.naturalHeight, 48);
    assert.equal(actual.bytes, video.length);
    assert(actual.durationMs >= 900 && actual.durationMs <= 1200);
    await open("video-node");
    assert.equal((await metadata("video-node")).storageKey, key(30));
    const library = (await get("/api/storage/library/state")).value.state.assets;
    assert.equal(library.filter((asset: any) => asset.data.storageKey === key(30)).length, 1);
    assert.equal(library.find((asset: any) => asset.data.storageKey === key(30)).metadata.durationMs, actual.durationMs);
    assert.equal(library.filter((asset: any) => asset.data.storageKey === key(2)).length, 1);
    assert.deepEqual(mediaWrites, []);
    console.log("PASS whole-video target, ordered input, waiting-only stop, resume, duration, single asset key", Date.now() - start, "ms");

    await choose("cloud-video", "H3 fixture");
    await fillPrompt("online video test");
    await ui.generate();
    await ui.waitAsset("video-node", key(31));
    await open("image-node");
    await choose("cloud-image", "Qwen fixture");
    await fillPrompt("online image test");
    await ui.generate();
    await eventually(async () => cloud.length, count => count === 2);
    const online = cloud.map(body => body.request);
    assert.deepEqual(online.map(request => [request.action, request.call.groupId, request.call.model, request.call.scriptId]), [
        ["video", "fixture-group", "cloud-video", "openai-video"],
        ["image", "fixture-group", "cloud-image", "openai-image"],
    ]);
    assert.equal(online[0].options.seconds, "6");
    assert.equal(online[1].options.quality, "high");
    assert.equal(online[1].options.size, "1024x1024");
    await eventually(async () => {
        const doc = (await get(projectPath)).value;
        return doc.nodes.find((item: any) => item.metadata?.storageKey === key(14));
    }, Boolean);
    await selectNode("missing-key");
    await fillPrompt("missing key test");
    await ui.generate();
    await page.getByRole("dialog").last().waitFor();
    assert.equal(cloud.length, 2);
    assert.equal(local.length, 6);
    assert.equal(channelsPut, 0);
    assert.deepEqual(await get("/api/channels"), initialChannels);
    assert.deepEqual(errors, []);
    console.log("PASS cloud image/video request and result, missing key, fixture SIWC channels unchanged");

    // A local selection must never fall through to the retained cloud channel.
    await open("image-node");
    await choose("Qwen fixture", "cloud-image");
    await fillPrompt("unavailable local fixture");
    available = false;
    await ui.param();
    await button("刷新工作流目录").click();
    await page.getByText("本地工作流执行当前不可用。", { exact: true }).last().waitFor();
    await ui.close();
    if (!await button("生成").isVisible()) await selectNode("image-node");
    await ui.generate();
    await page.getByText("本地工作流当前不可用，请刷新工作流目录。", { exact: true }).waitFor();
    assert.equal(local.length, 6);
    assert.equal(cloud.length, 2);
    assert.equal((await metadata("image-node")).localWorkflow.enabled, true);
    available = true;
    offline = true;
    await ui.param();
    await button("刷新工作流目录").click();
    await page.getByText("无法读取本地工作流目录。", { exact: true }).last().waitFor();
    await ui.close();
    if (!await button("生成").isVisible()) await selectNode("image-node");
    await ui.generate();
    await eventually(async () => (await page.locator("[data-sonner-toast]").allTextContents()).length, n => n > 0);
    assert.equal(cloud.length, 2);
    assert.equal(local.length, 6);
    offline = false;
    await ui.param();
    await button("刷新工作流目录").click();
    await page.getByLabel("位移", { exact: true }).waitFor();
    await ui.close();
    if (!await button("生成").isVisible()) await selectNode("image-node");
    console.log("PASS unavailable and offline local selection never falls back to cloud");

    // Switch projects while a local task is running; only its original target can receive the result.
    mode = "hold";
    await fillPrompt("project switch fixture");
    await ui.generate();
    const switched = (await ui.waitPost(7))!;
    await eventually(async () => reads.includes(switched.taskId), Boolean);
    await page.goto(origin + "/canvas/other-project");
    await page.locator('[data-node-id="image-node"]').waitFor();
    complete(switched.taskId);
    await delay(300);
    assert.equal((await metadata("image-node", "/api/storage/projects/other-project")).storageKey, undefined);
    assert.equal((await metadata("image-node")).tasks[0].taskId, switched.taskId);
    await open("image-node");
    await ui.waitAsset("image-node", key(7));
    assert.equal(local.length, 7);
    assert.equal(cloud.length, 2);
    console.log("PASS project switch isolates identical node ID and restores original task");

    // Remove the stopped task's real slot before the old task completes.
    await fillPrompt("delete slot fixture");
    await ui.generate();
    const deleted = (await ui.waitPost(8))!;
    await eventually(async () => reads.includes(deleted.taskId), Boolean);
    await button("停止等待").click();
    await page.getByRole("alertdialog", { name: "停止等待？" }).getByRole("button", { name: "停止等待", exact: true }).click();
    await ui.waitError("image-node", /已停止等待/);
    const target = page.locator('[data-node-id="image-node"]');
    await target.getByRole("button", { name: "图片组已收起" }).click();
    await target.getByRole("button", { name: "删除", exact: true }).click();
    await eventually(() => metadata("image-node"), meta => !meta.images.some((slot: any) => slot.id === deleted.target.slotId));
    complete(deleted.taskId);
    await open("image-node");
    await delay(300);
    const afterDelete = await metadata("image-node");
    assert(!afterDelete.tasks.some((binding: any) => binding.taskId === deleted.taskId));
    assert(!afterDelete.images.some((slot: any) => slot.id === deleted.target.slotId || slot.storageKey === key(8)));
    assert.equal(local.length, 8);
    assert.equal(cancelled, 0);
    assert.equal(channelsPut, 0);
    assert.deepEqual(await get("/api/channels"), initialChannels);
    assert.deepEqual(errors, []);
    console.log("PASS deleted task slot is not resurrected; no cancel, repeat submit or cloud fallback");
});

// Independent pure-Web runtime, with its own origin and browser DB. No local host
// model API is available and any attempt to reach a cloud endpoint is intercepted.
test("NG3 pure Web rejects persisted local image/video selection without cloud fallback", { skip: !focused || !enabled || !env.WAR169_WEB_UI_DIR, timeout: 60000 }, async t => {
    const temp = await mkdtemp(join(tmpdir(), "canvas-ng3-pure-web-"));
    const child = spawn(process.execPath, ["--import", import.meta.resolve("tsx"),
        fileURLToPath(new URL("./fixtures/local-workflow-host.mts", import.meta.url)),
        join(temp, "workspace"), join(temp, "journal"), env.WAR169_WEB_UI_DIR!, "http://127.0.0.1:1", "disabled",
    ], {stdio:["ignore", "pipe", "inherit"]});
    let browser: any;
    t.after(async () => {
        await browser?.close();
        if (child.exitCode === null && child.signalCode === null) {
            const exited = once(child,"exit"); child.kill("SIGKILL"); await exited;
        }
        await rm(temp, {recursive:true, force:true});
    });
    let output = "";
    child.stdout!.on("data", chunk => { output += chunk; });
    const line = await eventually(async () => output.match(/^HOST (http:\/\/127\.0\.0\.1:\d+)/m), Boolean);
    const origin = line![1];
    const {chromium} = createRequire(import.meta.url)(env.WAR169_PLAYWRIGHT!);
    browser = await chromium.launch({headless:true, executablePath:env.WAR169_CHROMIUM, args:["--disable-gpu","--disable-background-networking","--no-first-run","--disable-sync"]});
    const context = await browser.newContext({viewport:{width:1550,height:1000}, serviceWorkers:"block"});
    const modelRequests: string[] = [];
    await context.route("**/*", (route: any) => {
        const u = new URL(route.request().url());
        if (u.pathname.startsWith("/api/models") || u.hostname === "invalid.example") modelRequests.push(u.href);
        if (u.origin !== origin || u.pathname.startsWith("/api/")) return route.abort();
        return route.continue();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    await page.goto(origin + "/");
    await page.waitForFunction(async () => {
        const databases = await indexedDB.databases();
        return databases.some(db => db.name === "infinite-canvas-v1");
    });
    const now = new Date().toISOString();
    const pid = "ng3-pure-web";
    const nodes = (["image","video"] as const).map((kind,i) => ({
        id: kind+"-node", type:kind, title:kind, position:{x:200+i*450,y:120}, width:225, height:170,
        metadata:{model:"fixture-group::cloud-"+kind, localWorkflow:{enabled:true,workflowId:kind==="image"?qwen:h3,revision:"v1",values:{}}, prompt:"test local reject"}
    }));
    const channels = [{id:"fixture",name:"fixture",baseUrl:"https://invalid.example",groups:[{id:"fixture-group",name:"Fixture",apiKey:"synthetic-key",models:[{name:"cloud-image",capability:"image",scriptId:"openai-image"},{name:"cloud-video",capability:"video",scriptId:"openai-video"}]}]}];
    await page.evaluate(async ({pid,now,nodes,channels}:any) => {
        const db:any = await new Promise((resolve,reject) => {
            const r=indexedDB.open("infinite-canvas-v1"); r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
        });
        const tx=db.transaction(["projects_v1","channels"],"readwrite");
        tx.objectStore("projects_v1").put({schemaVersion:1,id:pid,title:pid,createdAt:now,updatedAt:now,nodes,connections:[]},pid);
        tx.objectStore("channels").put(channels,"channels");
        await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
        db.close();
    }, {pid,now,nodes,channels});
    for (const kind of ["image","video"]) {
        await page.goto(origin+"/canvas/"+pid);
        await page.locator(`[data-node-id="${kind}-node"]`).click();
        await page.getByRole("button",{name:"本地工作流参数",exact:true}).click();
        await page.getByText("本地工作流需要在本地工作台执行。",{exact:true}).last().waitFor();
        await page.keyboard.press("Escape");
        await page.locator('[role="textbox"][aria-multiline="true"]').fill("test local reject");
        await page.getByRole("button",{name:"生成",exact:true}).click();
        await page.locator("[data-sonner-toast]").getByText("本地工作流需要在本地工作台执行。",{exact:true}).waitFor();
        assert.deepEqual(modelRequests,[]);
        const meta = await page.evaluate(async ({pid,kind}:any) => {
            const db:any=await new Promise((resolve,reject)=>{const r=indexedDB.open("infinite-canvas-v1");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
            const doc:any=await new Promise((resolve,reject)=>{const r=db.transaction("projects_v1").objectStore("projects_v1").get(pid);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
            db.close(); return doc.nodes.find((node:any)=>node.id===kind+"-node").metadata;
        }, {pid,kind});
        assert.equal(meta.localWorkflow.enabled,true);
        assert.equal(meta.model,"fixture-group::cloud-"+kind);
        assert(!meta.tasks?.length);
        console.log("PASS pure Web",kind,"explicit rejection, retained local selection, no model request");
    }
});
