import assert from "node:assert/strict";
import { test } from "node:test";

import { createPreviewHub } from "../src/preview-hub.js";

class FakeWebSocket {
  static instances = [];

  constructor(url) {
    this.url = url;
    this.readyState = 0;
    this.listeners = {};
    FakeWebSocket.instances.push(this);
    queueMicrotask(() => {
      this.readyState = 1;
      this.emit("open", {});
    });
  }

  addEventListener(type, handler) {
    (this.listeners[type] ||= []).push(handler);
  }

  send() {}

  close() {
    this.readyState = 3;
    this.emit("close", {});
  }

  emit(type, event) {
    for (const handler of this.listeners[type] || []) handler(event);
  }

  message(payload) {
    this.emit("message", { data: JSON.stringify(payload) });
  }
}

test("progress_state is aggregated across samplers into the planned step count", async () => {
  const original = globalThis.WebSocket;
  globalThis.WebSocket = FakeWebSocket;
  try {
    const hub = createPreviewHub({ comfyUrl: "http://127.0.0.1:8188" });
    await hub.ensure("client-1");
    hub.bindPrompt("client-1", "prompt-1", {
      requestId: "req-1",
      plan: { total: 13, steps: { 7: 7, 9: 6 } },
    });
    const socket = FakeWebSocket.instances.at(-1);
    socket.message({
      type: "progress_state",
      data: {
        prompt_id: "prompt-1",
        nodes: {
          7: { node_id: "7", value: 3, max: 7, state: "running" },
          9: { node_id: "9", value: 0, max: 1, state: "pending" },
        },
      },
    });
    assert.equal(hub.getByRequest("req-1").step, 3);
    socket.message({
      type: "progress_state",
      data: {
        prompt_id: "prompt-1",
        nodes: {
          7: { node_id: "7", value: 7, max: 7, state: "finished" },
          9: { node_id: "9", value: 3, max: 6, state: "running" },
        },
      },
    });
    assert.equal(hub.getByRequest("req-1").step, 10);
    socket.message({ type: "execution_success", data: { prompt_id: "prompt-1" } });
    const progress = hub.getByRequest("req-1");
    assert.equal(progress.step, 13);
    assert.equal(progress.state, "done");
  } finally {
    globalThis.WebSocket = original;
  }
});

test("SelfLift stage one keeps room for the high-res stage", async () => {
  const original = globalThis.WebSocket;
  globalThis.WebSocket = FakeWebSocket;
  try {
    const hub = createPreviewHub({ comfyUrl: "http://127.0.0.1:8188" });
    await hub.ensure("client-3");
    hub.bindPrompt("client-3", "prompt-3", {
      requestId: "req-3",
      plan: { total: 9, steps: { 78: 9 }, absolute: { 78: true } },
    });
    const socket = FakeWebSocket.instances.at(-1);
    socket.message({
      type: "progress_state",
      data: { prompt_id: "prompt-3", nodes: { 78: { node_id: "78", value: 6, max: 6, state: "running" } } },
    });
    assert.equal(hub.getByRequest("req-3").step, 6);
    socket.message({
      type: "progress_state",
      data: { prompt_id: "prompt-3", nodes: { 78: { node_id: "78", value: 7, max: 9, state: "running" } } },
    });
    assert.equal(hub.getByRequest("req-3").step, 7);
    socket.message({
      type: "progress_state",
      data: { prompt_id: "prompt-3", nodes: { 78: { node_id: "78", value: 9, max: 9, state: "finished" } } },
    });
    assert.equal(hub.getByRequest("req-3").step, 9);
  } finally {
    globalThis.WebSocket = original;
  }
});

test("preview step metadata is used when the workflow has no sampler plan", async () => {
  const original = globalThis.WebSocket;
  globalThis.WebSocket = FakeWebSocket;
  try {
    const hub = createPreviewHub({ comfyUrl: "http://127.0.0.1:8188" });
    await hub.ensure("client-2");
    hub.bindPrompt("client-2", "prompt-2", { requestId: "req-2", plan: { total: 0, steps: {} } });
    const socket = FakeWebSocket.instances.at(-1);
    socket.message({
      type: "kj_preview_override",
      data: { image: "AAAA", mime: "image/jpeg", step: 2, total: 8 },
    });
    const progress = hub.getByRequest("req-2");
    assert.equal(progress.step, 2);
    assert.equal(progress.total, 8);
  } finally {
    globalThis.WebSocket = original;
  }
});

test("native prompt is bound before POST, ignores misrouted events and rebinds after disconnect", async (t) => {
  const { createComfyClient } = await import("../src/comfy-client.js");
  const original = globalThis.WebSocket;
  globalThis.WebSocket = FakeWebSocket;
  t.after(() => { globalThis.WebSocket = original; });
  const hub = createPreviewHub({ comfyUrl: "http://127.0.0.1:12345", strictProgress: true });
  t.after(() => hub.close());
  const graph = { "7": { class_type: "KSampler", inputs: { steps: 8 } } };
  let client, posts = 0;
  const gate = {
    async submit(_base, _graph, send, identity) {
      client = identity.clientId;
      assert.equal(identity.requestId, "task-1");
      return send({ prompt_id: "prompt-1" });
    },
  };
  const send = (socket, prompt, value) => socket.message({
    type: "progress", data: { prompt_id: prompt, node: "7", value, max: 8 },
  });
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    posts++;
    const body = JSON.parse(options.body);
    const socket = FakeWebSocket.instances.at(-1);
    assert.equal(socket.readyState, 1);
    assert.equal(new URL(socket.url).searchParams.get("clientId"), body.client_id);
    assert.equal(body.client_id, client);
    assert.equal(body.prompt_id, "prompt-1");
    send(socket, "other-prompt", 7);
    assert.equal(hub.getByRequest("task-1").state, "queued");
    send(socket, "prompt-1", 3);
    assert.equal(hub.getByRequest("task-1").step, 3);
    return Response.json({ prompt_id: "prompt-1" });
  });
  const comfy = createComfyClient({ baseUrl: "http://127.0.0.1:12345", executionGate: gate, previewHub: hub });
  await comfy.submit(graph, { requestId: "task-1" });
  const first = FakeWebSocket.instances.at(-1);
  assert.equal(hub.getByRequest("task-1").measured, true);
  first.close();
  assert.equal(hub.connected(client), false);
  await hub.ensure(client);
  hub.bindPrompt(client, "prompt-1", { requestId: "task-1", plan: { total: 8, steps: { "7": 8 } } });
  send(first, "prompt-1", 8);
  assert.equal(hub.getByRequest("task-1").measured, false);
  const current = FakeWebSocket.instances.at(-1);
  current.message({ type: "executing", data: { prompt_id: "prompt-1", node: "unplanned" } });
  assert.equal(hub.getByRequest("task-1").sampling, false);
  send(current, "prompt-1", 5);
  assert.equal(hub.getByRequest("task-1").step, 5);
  current.message({ type: "execution_error", data: { prompt_id: "prompt-1" } });
  send(current, "prompt-1", 8);
  assert.equal(hub.getByRequest("task-1").state, "error");
  assert.equal(hub.getByRequest("task-1").step, 5);
  assert.equal(posts, 1);
});

test("native single sampler with unknown plan uses only valid reported steps", async (t) => {
  const original = globalThis.WebSocket;
  globalThis.WebSocket = FakeWebSocket;
  t.after(() => { globalThis.WebSocket = original; });
  const hub = createPreviewHub({ comfyUrl: "http://127.0.0.1:12345", strictProgress: true });
  t.after(() => hub.close());
  await hub.ensure("h3");
  hub.bindPrompt("h3", "p", { requestId: "task", plan: { total: 0, steps: {}, samplers: ["14"] } });
  const socket = FakeWebSocket.instances.at(-1);
  socket.message({ type: "executing", data: { prompt_id: "p", node: "14" } });
  assert.equal(hub.getByRequest("task").sampling, true);
  assert.equal(hub.getByRequest("task").measured, false);
  socket.message({ type: "progress", data: { prompt_id: "p", node: "14", value: 2, max: 8 } });
  assert.equal(hub.getByRequest("task").measured, true);
  assert.equal(hub.getByRequest("task").step, 2);
  assert.equal(hub.getByRequest("task").total, 8);
});
