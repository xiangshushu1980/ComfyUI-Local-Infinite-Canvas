import assert from "node:assert/strict";
import { test } from "node:test";
import { createLocalWorkflowStatus, disabledLocalWorkflowStatus } from "./local-workflow-status.js";

test("read-only status coalesces reads, matches the target GPU and preserves stale timestamps", async t => {
    let online = true, ambiguous = false, gpuStale = false;
    const requests: string[] = [];
    t.mock.method(globalThis, "fetch", async (input: string, init?: RequestInit) => {
        const url = new URL(input);
        assert.equal(url.origin, "http://127.0.0.1:12345");
        assert.equal(init?.method ?? "GET", "GET");
        requests.push(url.pathname);
        if (!online) throw Error("fixture disconnected");
        if (url.pathname === "/queue") return Response.json({ queue_running: [{}], queue_pending: [{}, {}] });
        assert.equal(url.pathname, "/system_stats");
        return Response.json({ devices: [{
            type: "cuda", name: "cuda:0 NVIDIA Fixture : cudaMallocAsync", ...(!ambiguous && { uuid: "GPU-fixture" }),
            torch_vram_total: 10, torch_vram_free: 2,
        }] });
    });
    const gpuAt = "2026-12-03T01:00:00.000Z";
    const read = createLocalWorkflowStatus("http://127.0.0.1:12345", async () => ({
        gpuAt, gpuStale, gpu: [
            { uuid: "GPU-other", name: "NVIDIA Fixture", memoryUsedMb: 1, memoryTotalMb: 100 },
            { uuid: "GPU-fixture", name: "NVIDIA Fixture", memoryUsedMb: 20, memoryTotalMb: 100 },
        ],
    }));
    const first = read();
    assert.equal(read(), first);
    const status = await first;
    assert.deepEqual(requests.sort(), ["/queue", "/system_stats"]);
    assert.equal(status.comfy, "available");
    assert.deepEqual(status.queue, { state: "available", at: status.checkedAt, value: { running: 1, pending: 2 } });
    assert.deepEqual(status.allocator, { state: "available", at: status.checkedAt, value: { usedBytes: 8, reservedBytes: 10 } });
    assert.deepEqual(status.gpu, { state: "available", at: gpuAt, value: { name: "NVIDIA Fixture", usedBytes: 20 * 2 ** 20, totalBytes: 100 * 2 ** 20 } });
    gpuStale = true;
    assert.deepEqual((await read()).gpu, { ...status.gpu, state: "stale" });
    online = false;
    const stale = await read();
    assert.equal(stale.comfy, "unavailable");
    assert.deepEqual(stale.gpu, { ...status.gpu, state: "stale" });
    assert.equal(stale.queue.state, "stale");
    assert.equal(stale.allocator.state, "stale");
    online = true;
    gpuStale = false;
    assert.equal((await read()).gpu.state, "available");
    ambiguous = true;
    assert.deepEqual((await read()).gpu, { state: "unavailable" });
    assert.equal(disabledLocalWorkflowStatus().comfy, "disabled");
});
