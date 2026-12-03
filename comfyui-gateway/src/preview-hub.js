import { truncate } from "./util.js";

const PREVIEW_EVENT = "kj_preview_override";
const PROGRESS_EVENT = "progress_state";
const DEFAULT_TTL_MS = 10 * 60 * 1000;
const IDLE_CLOSE_MS = 5 * 60 * 1000;

export function createPreviewHub({ comfyUrl, logger, ttlMs = DEFAULT_TTL_MS, strictProgress = false } = {}) {
  const previews = new Map();
  const progressByPrompt = new Map();
  const promptByRequest = new Map();
  const sockets = new Map();

  function wsEndpoint(clientId) {
    // comfyUrl 可以是 getter：ComfyUI 端口自动发现后，预览 WebSocket 也要跟着切。
    const url = new URL(typeof comfyUrl === "function" ? comfyUrl() : comfyUrl);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    url.pathname = "/ws";
    url.search = "";
    url.searchParams.set("clientId", clientId);
    return url.toString();
  }

  function createProgress(socket, promptId) {
    const record = {
      promptId,
      clientId: socket.clientId,
      sampling: false,
      measured: false,
      samplers: socket.plan?.samplers || Object.keys(socket.plan?.steps || {}),
      requestId: socket.requestId || null,
      total: socket.plan?.total || 0,
      planNodes: socket.plan?.steps || {},
      absoluteNodes: socket.plan?.absolute || {},
      nodeRatios: new Map(),
      nodeValues: new Map(),
      fallbackStep: null,
      fallbackTotal: null,
      step: 0,
      state: "queued",
      updatedAt: Date.now(),
    };
    progressByPrompt.set(promptId, record);
    if (record.requestId) promptByRequest.set(record.requestId, promptId);
    return record;
  }

  function ensureProgress(socket, promptId) {
    return progressByPrompt.get(promptId) || createProgress(socket, promptId);
  }

  function computeStep(record) {
    if (record.planNodes && Object.keys(record.planNodes).length) {
      let steps = 0;
      for (const [nodeId, planned] of Object.entries(record.planNodes)) {
        if (record.absoluteNodes?.[nodeId]) {
          steps += Math.min(planned, Math.max(0, record.nodeValues.get(nodeId) || 0));
          continue;
        }
        const ratio = record.nodeRatios.get(nodeId) || 0;
        steps += Math.min(1, Math.max(0, ratio)) * planned;
      }
      record.step = Math.min(record.total, Math.round(steps));
      return;
    }
    if (record.fallbackTotal) {
      record.step = Math.min(record.fallbackTotal, Math.max(0, record.fallbackStep || 0));
    }
  }

  function handleProgressState(socket, data) {
    const promptId = data?.prompt_id;
    if (!promptId) return;
    const record = ensureProgress(socket, promptId);
    for (const node of Object.values(data.nodes || {})) {
      const nodeId = String(node?.node_id ?? node?.display_node_id ?? "");
      if (!record.planNodes?.[nodeId]) continue;
      const value = Number(node.value);
      const max = Number(node.max);
      if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) continue;
      if (record.absoluteNodes?.[nodeId]) {
        record.nodeValues.set(nodeId, Math.max(record.nodeValues.get(nodeId) || 0, value));
        continue;
      }
      const ratio = Math.min(1, Math.max(0, value / max));
      record.nodeRatios.set(nodeId, Math.max(record.nodeRatios.get(nodeId) || 0, ratio));
    }
    record.state = "running";
    record.updatedAt = Date.now();
    computeStep(record);
  }

  function finishPrompt(socket, promptId, state) {
    const id = promptId || socket.promptId;
    const record = id ? progressByPrompt.get(id) : null;
    if (!record) return;
    record.state = state;
    record.step = record.total || record.step;
    record.updatedAt = Date.now();
  }

  function handlePreview(socket, data) {
    const promptId = socket.promptId;
    if (!promptId || !data.image) return;
    previews.set(promptId, {
      data: String(data.image),
      mime: String(data.mime || "image/jpeg"),
      step: Number.isFinite(Number(data.step)) ? Number(data.step) : null,
      total: Number.isFinite(Number(data.total)) ? Number(data.total) : null,
      nodeId: data.node_id || null,
      updatedAt: Date.now(),
    });
    const step = Number(data.step);
    const total = Number(data.total);
    if (Number.isFinite(step) && Number.isFinite(total) && total > 0) {
      const record = progressByPrompt.get(promptId);
      if (record && !record.total) {
        record.fallbackStep = step;
        record.fallbackTotal = total;
        record.total = total;
        record.state = "running";
        record.updatedAt = Date.now();
        computeStep(record);
      }
    }
  }

  // The native receipt gate knows the prompt ID before POST. Only accept
  // events from the socket and prompt bound to that specific request.
  function handleStrictProgress(socket, type, data) {
    if (!data?.prompt_id || data.prompt_id !== socket.promptId) return;
    const record = progressByPrompt.get(socket.promptId);
    if (!record || record.clientId !== socket.clientId) return;
    if (["done", "error", "cancelled"].includes(record.state)) return;
    if (type === "execution_start" || type === "executing") {
      record.state = "running";
      record.sampling = type === "executing" && record.samplers.includes(String(data.node));
      record.measured = false;
    } else if (type === PROGRESS_EVENT || type === "progress") {
      const nodes = type === "progress" ? [{ ...data, node_id: data.node }] : Object.values(data.nodes || {});
      const active = nodes.filter(node => (type === "progress" || node?.state === "running") &&
        (!node?.prompt_id || node.prompt_id === record.promptId));
      if (!active.length) return;
      record.state = "running";
      const nodeId = node => String(node?.node_id ?? node?.display_node_id ?? "");
      const activeSamplers = active.filter(node => record.samplers.includes(nodeId(node)));
      record.sampling = activeSamplers.length > 0;
      record.measured = false;
      const validSteps = node => Number.isInteger(node?.value) && Number.isInteger(node?.max) &&
        node.value >= 0 && node.max > 0 && node.value <= node.max;
      const planned = record.samplers.every(id => Object.hasOwn(record.planNodes, id));
      for (const node of nodes) {
        if (node?.prompt_id && node.prompt_id !== record.promptId || !validSteps(node)) continue;
        const id = nodeId(node);
        if (!planned || !Object.hasOwn(record.planNodes, id)) continue;
        if (record.absoluteNodes[id] && node.max <= record.planNodes[id]) {
          record.nodeValues.set(id, Math.max(record.nodeValues.get(id) || 0, node.value));
        } else if (node.max === record.planNodes[id]) {
          record.nodeRatios.set(id, Math.max(record.nodeRatios.get(id) || 0, node.value / node.max));
        }
      }
      const measured = activeSamplers.find(node => validSteps(node) &&
        (node.max === record.planNodes[nodeId(node)] || record.absoluteNodes[nodeId(node)] && node.max <= record.planNodes[nodeId(node)]));
      if (planned && measured) {
        record.total = socket.plan.total;
        record.measured = true;
        computeStep(record);
      } else if (record.samplers.length === 1 && !record.absoluteNodes[record.samplers[0]] && validSteps(activeSamplers[0])) {
        record.step = activeSamplers[0].value;
        record.total = activeSamplers[0].max;
        record.measured = true;
      }
    } else if (type === "execution_success") {
      record.state = "done";
    } else if (type === "execution_error") {
      record.state = "error";
    } else if (type === "execution_interrupted") {
      record.state = "cancelled";
    } else return;
    record.updatedAt = Date.now();
    socket.lastActivity = record.updatedAt;
  }

  function handleMessage(clientId, raw, entry) {
    if (typeof raw !== "string") return;
    let message;
    try {
      message = JSON.parse(raw);
    } catch {
      return;
    }
    const socket = sockets.get(clientId);
    if (socket !== entry || socket.ws.readyState !== 1) return;
    if (strictProgress) return handleStrictProgress(socket, message?.type, message?.data);
    if (message?.type === PREVIEW_EVENT) {
      handlePreview(socket, message.data || {});
    } else if (message?.type === PROGRESS_EVENT) {
      handleProgressState(socket, message.data || {});
    } else if (message?.type === "execution_success") {
      finishPrompt(socket, message.data?.prompt_id, "done");
    } else if (message?.type === "execution_error") {
      finishPrompt(socket, message.data?.prompt_id, "error");
    } else if (message?.type === "execution_interrupted") {
      finishPrompt(socket, message.data?.prompt_id, "cancelled");
    } else {
      return;
    }
    socket.lastActivity = Date.now();
  }

  function ensure(clientId) {
    if (!clientId || typeof WebSocket !== "function") return Promise.resolve(false);
    const existing = sockets.get(clientId);
    if (existing && existing.ws.readyState <= 1) return existing.ready;

    const ready = new Promise((resolve) => {
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      let ws;
      try {
        ws = new WebSocket(wsEndpoint(clientId));
      } catch (error) {
        logger?.warn?.(`预览 WebSocket 创建失败：${error?.message || error}`);
        finish(false);
        return;
      }
      const entry = { ws, clientId, promptId: null, requestId: null, plan: null, lastActivity: Date.now() };
      sockets.set(clientId, entry);
      ws.addEventListener("open", () => {
        try {
          if (!strictProgress) ws.send(JSON.stringify({ type: "feature_flags", data: { supports_preview_metadata: true } }));
        } catch {
          // Preview negotiation is best-effort.
        }
        finish(true);
      });
      ws.addEventListener("message", (event) => handleMessage(clientId, event.data, entry));
      ws.addEventListener("error", () => {
        logger?.warn?.(`预览 WebSocket 连接失败：${truncate(clientId, 80)}`);
        finish(false);
      });
      ws.addEventListener("close", () => {
        if (sockets.get(clientId) === entry) sockets.delete(clientId);
        finish(false);
      });
      setTimeout(() => {
        finish(ws.readyState === 1);
        if (strictProgress && ws.readyState === 0) ws.close();
      }, 2500).unref?.();
    });
    const entry = sockets.get(clientId);
    if (entry) entry.ready = ready;
    return ready;
  }

  function bindPrompt(clientId, promptId, { requestId = null, plan = null } = {}) {
    const socket = sockets.get(clientId);
    if (!socket || !promptId) return;
    const alreadyBound = socket.promptId === promptId && socket.requestId === requestId;
    socket.promptId = promptId;
    socket.requestId = requestId;
    socket.plan = plan;
    const record = progressByPrompt.get(promptId);
    if (!strictProgress || !alreadyBound || !record || record.clientId !== clientId || record.requestId !== requestId) createProgress(socket, promptId);
  }

  function get(promptId) {
    const preview = previews.get(promptId);
    if (!preview) return null;
    if (Date.now() - preview.updatedAt > ttlMs) {
      previews.delete(promptId);
      return null;
    }
    return preview;
  }

  function getProgress(promptId) {
    const progress = progressByPrompt.get(promptId);
    if (!progress) return null;
    if (Date.now() - progress.updatedAt > ttlMs) {
      progressByPrompt.delete(promptId);
      return null;
    }
    return progress;
  }

  function getByRequest(requestId) {
    const promptId = promptByRequest.get(requestId);
    return promptId ? getProgress(promptId) : null;
  }

  function closeIdle() {
    const now = Date.now();
    for (const [clientId, entry] of sockets) {
      if (now - entry.lastActivity < IDLE_CLOSE_MS) continue;
      try {
        entry.ws.close();
      } catch {
        // ignore
      }
      sockets.delete(clientId);
    }
    for (const [promptId, preview] of previews) {
      if (now - preview.updatedAt > ttlMs) previews.delete(promptId);
    }
    for (const [promptId, progress] of progressByPrompt) {
      if (now - progress.updatedAt > ttlMs) {
        progressByPrompt.delete(promptId);
        if (progress.requestId && promptByRequest.get(progress.requestId) === promptId) promptByRequest.delete(progress.requestId);
      }
    }
  }

  const timer = setInterval(closeIdle, 60 * 1000);
  timer.unref?.();

  function close() {
    clearInterval(timer);
    for (const entry of sockets.values()) entry.ws.close();
    sockets.clear();
    previews.clear();
    progressByPrompt.clear();
    promptByRequest.clear();
  }

  return { ensure, bindPrompt, get, getProgress, getByRequest, closeIdle, close, strictProgress,
    connected: (clientId) => sockets.get(clientId)?.ws.readyState === 1,
  };
}
