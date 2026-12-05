import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { TelaProtocol, telaDefaultProfile, telaServeArgs, telaLogProgress } from "./tela-protocol.js";

test("Tela serve profile matches verified direct and fixed-window flags", () => {
    const direct = telaServeArgs(telaDefaultProfile);
    assert.equal(direct[direct.indexOf("--window-frames") + 1], "0");
    const fixed = telaServeArgs({ ...telaDefaultProfile, mode: "window", text: "int4", loras: [{ name: "test.safetensors", strength: 0.5 }] });
    assert.equal(fixed[fixed.indexOf("--window-frames") + 1], "243");
    assert.equal(fixed[fixed.indexOf("--window-overlap") + 1], "39");
    assert.ok(fixed.includes("text=int4"));
    assert.ok(fixed.includes("test.safetensors:0.5"));
});

test("Tela real T6 log progress, without fake direct step counters", () => {
    assert.deepEqual(telaLogProgress("window_step window=2/3 step=7/8 ms=9831.9 mode=pin"),
        { phase: "sampling", sampled: { step: 15, total: 24 } });
    assert.equal(telaLogProgress("window_step window=4/3 step=7/8 ms=9831.9 mode=pin"), undefined);
    assert.equal(telaLogProgress("text_encoder prefix=miss"), undefined);
    assert.deepEqual(telaLogProgress("decode video_vae: checkpoint"), { phase: "downloading" });
});

test("loopback HTTP protocol preserves ordered references and checks exact output", async t => {
    const input = { refs: ["/refs/2.png", "/refs/1.png"], prompt: "test", size: "1024x576", frames: 243, seed: 31021, audio: "generate" as const, out: "/job/out.mp4" };
    let mismatch = false, received: unknown, requests = 0;
    const server = createServer(async (req, res) => {
        res.setHeader("Content-Type", "application/json");
        if (req.url === "/health") return res.end(JSON.stringify({ ok: true, ready: true, abi_version: 2, gpu: "RTX 4090", renders: 0, vram_free_mb: 2960, vram_total_mb: 24563 }));
        if (req.url === "/free") return res.end(JSON.stringify({ ok: true, vram_free_mb: 24100, vram_total_mb: 24563 }));
        if (req.url === "/render") {
            requests++;
            const chunks: Buffer[] = [];
            for await (const chunk of req) chunks.push(chunk);
            received = JSON.parse(Buffer.concat(chunks).toString());
            return res.end(JSON.stringify({ ok: true, out: input.out, frames: mismatch ? 124 : 243, width: 1024, height: 576, audio_samples: 324000, audio_rate: 32000, wall_ms: 100000, dit_ms: 78321 }));
        }
        res.statusCode = 404;
        res.end();
    });
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
    const addr = server.address();
    assert.ok(addr && typeof addr === "object");
    const client = new TelaProtocol("http://127.0.0.1:" + addr.port);
    const signal = new AbortController().signal;
    assert.equal((await client.health(signal)).ready, true);
    assert.equal((await client.render(input, signal)).frames, 243);
    assert.deepEqual(received, input);
    mismatch = true;
    await assert.rejects(client.render(input, signal));
    assert.equal(requests, 2);
    assert.equal((await client.free(signal)).vram_free_mb, 24100);
    assert.throws(() => new TelaProtocol("http://example.com"));
});
