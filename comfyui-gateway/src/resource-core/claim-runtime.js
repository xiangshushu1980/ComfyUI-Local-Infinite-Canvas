import { setTimeout as delay } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createCoreClient, claimCAS, requestJson } from "./resource-core-client.js";
import { createResourceWorkload } from "./resource-workload.js";
import { createResourceAdapter } from "./resource-adapter.js";
import { createComfyResourceProvider } from "./comfy-resource-provider.js";
import { createComfyWorkerSupervisor } from "./comfy-worker-supervisor.js";
import { createComfyWorkerLifecycle } from "./comfy-worker-lifecycle.js";
import { createComfyIngressCheck } from "./comfy-native-attestation.js";
import { createComfyOnDemandController } from "./comfy-on-demand-controller.js";
import { writeJsonAtomic } from "../util.js";
import { createComfyClient } from "../comfy-client.js";

function required(env, name) {
  const value = String(env[name] || "").trim();
  if (!value) throw new Error(name + " is required for Claim controlled ComfyUI execution");
  return value;
}

function fixedWorkerPort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("HIVE_COMFY_WORKER_PORT must be a fixed unprivileged TCP port");
  return port;
}

function abortIfNeeded(signal) {
  if (signal?.aborted) throw signal.reason || Object.assign(new Error("Generation cancelled"), { code: "cancelled" });
}

export function createClaimRuntime({ dataDir, env = process.env, request, comfyRequest, lifecycleFactory, supervisorFactory, clientFactory = createComfyClient, renewIntervalMs } = {}) {
  const coreBase = required(env, "HIVE_RESOURCE_CORE_URL").replace(/\/$/, "");
  const coreUrl = new URL(coreBase);
  if (coreUrl.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(coreUrl.hostname) || coreUrl.pathname !== "/") {
    throw new Error("HIVE_RESOURCE_CORE_URL must be a loopback HTTP origin");
  }
  const ownerToken = required(env, "HIVE_RESOURCE_CORE_TOKEN");
  const adapterToken = required(env, "HIVE_RESOURCE_CORE_ADAPTER_TOKEN");
  const host = required(env, "HIVE_RESOURCE_HOST");
  const resource = required(env, "HIVE_RESOURCE_GPU");
  const gpuUuid = required(env, "HIVE_COMFY_GPU_UUID");
  const ingressToken = required(env, "HIVE_COMFY_INGRESS_TOKEN");
  const comfyRoot = path.resolve(required(env, "HIVE_COMFY_ROOT"));
  const python = path.resolve(required(env, "HIVE_COMFY_PYTHON"));
  const scopeParent = path.resolve(required(env, "HIVE_COMFY_CGROUP_PARENT"));
  const probePath = pathToFileURL(path.resolve(required(env, "HIVE_COMFY_GPU_PROBE_MODULE"))).href;
  const workerPort = fixedWorkerPort(env.HIVE_COMFY_WORKER_PORT);
  const stateDir = path.join(dataDir, "resource-core");
  const journalDir = path.join(stateDir, "submissions");
  const finishesDir = path.join(stateDir, "finishes");
  const resourceKey = host + "/" + resource;
  const coreOptions = { base: coreBase, timeoutMs: 5000, ...(request ? { request } : {}) };
  const ownerCore = createCoreClient({ ...coreOptions, token: ownerToken });
  const adapterCore = createCoreClient({ ...coreOptions, token: adapterToken });
  const workerEnv = env.HIVE_COMFY_WORKER_ENV_JSON ? JSON.parse(env.HIVE_COMFY_WORKER_ENV_JSON) : {};
  const workerDir = path.join(stateDir, "workers");
  const startWorker = (supervisorFactory || createComfyWorkerSupervisor)({
    resourceKey, gpuUuid, ingressToken, stateDir: workerDir, scopeParent, python, comfyRoot,
    port: workerPort, workerEnv, comfyArgs: JSON.parse(env.HIVE_COMFY_ARGS_JSON || "[]"),
  });
  const fixedBase = "http://127.0.0.1:" + workerPort;
  let lifecycle;
  let probePromise;
  let probeFault;
  const workerLifecycle = {
    begin: async claim => (await getLifecycle()).begin(claim),
    sample: async (...args) => (await getLifecycle()).sample(...args),
    complete: async (...args) => (await getLifecycle()).complete(...args),
    checkIngress: async (...args) => (await getLifecycle()).checkIngress(...args),
  };
  const provider = createComfyResourceProvider(adapterCore, {
    host, resource, comfyBase: fixedBase + "/", journalDir, ingressToken, workerLifecycle,
    probeFault: input => {
      if (!probeFault) throw new Error('Independent ComfyUI fault observation witness is unavailable');
      return probeFault(input);
    },
    ...(comfyRequest ? { request: comfyRequest } : {}),
  });
  let tail = Promise.resolve();
  const activePrompts = new Map();

  async function getLifecycle() {
    if (lifecycle) return lifecycle;
    probePromise ||= import(probePath);
    const loaded = await probePromise;
    const probe = loaded.default || loaded;
    if (typeof probe.probeIdle !== "function" || typeof probe.sampleGpuCleanup !== "function") {
      throw new Error("GPU probe module must export probeIdle and sampleGpuCleanup");
    }
    probeFault = typeof probe.probeFault === "function"
      ? input => probe.probeFault({ ...input, resourceKey, gpuUuid })
      : null;
    lifecycle = (lifecycleFactory || createComfyWorkerLifecycle)({
      resourceKey, gpuUuid, start: startWorker, startupTimeoutMs: 90000,
      createIngressCheck: () => createComfyIngressCheck({
        comfyBase: fixedBase, resourceKey, gpuUuid, token: ingressToken,
      }),
      probeIdle: input => probe.probeIdle({ ...input, resourceKey, gpuUuid }),
      sampleGpuCleanup: input => probe.sampleGpuCleanup({ ...input, resourceKey, gpuUuid }),
    });
    return lifecycle;
  }

  async function withLock(signal, fn) {
    const previous = tail;
    let unlock;
    tail = new Promise(resolve => { unlock = resolve; });
    await previous;
    try {
      abortIfNeeded(signal);
      return await fn();
    } finally {
      unlock();
    }
  }

  async function releaseClaim({ workload, adapter, claim, expected, principal }) {
    const intentPath = path.join(finishesDir, claim.id + "-" + claim.generation + ".json");
    let saved;
    try { saved = JSON.parse(await readFile(intentPath, "utf8")); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
    const intent = saved?.release || await workload.prepareRelease(expected);
    if (!saved) {
      const temp = intentPath + "." + randomUUID() + ".tmp";
      await writeFile(temp, JSON.stringify({ principal, release: intent }), { flag: "wx", mode: 0o600 });
      await rename(temp, intentPath);
    } else if (saved.principal !== principal) {
      throw new Error("Persisted Claim release belongs to a different principal");
    }
    let transition;
    for (let attempt = 0; ; attempt += 1) {
      try {
        transition = await workload.release(intent);
        break;
      } catch (error) {
        if (!error.uncertain || attempt >= 2) throw error;
      }
    }
    if (transition.status !== "draining") throw new Error("Claim release is not draining");
    const commandPath = path.join(finishesDir, transition.transitionId + ".finish.json");
    const deadline = performance.now() + 25000;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      let command;
      try { command = JSON.parse(await readFile(commandPath, "utf8")); }
      catch (error) { if (error.code !== "ENOENT") throw error; }
      if (!command) {
        // retire() requests shutdown. Only later evidence can confirm it.
        while (!command) {
          try {
            command = await adapter.prepare("finish", { transitionId: transition.transitionId });
          } catch (error) {
            if (error.code !== "COMFY_DRAIN_PENDING" || performance.now() >= deadline) throw error;
            await delay(150);
          }
        }
        const temp = commandPath + "." + randomUUID() + ".tmp";
        await writeFile(temp, JSON.stringify(command), { flag: "wx", mode: 0o600 });
        await rename(temp, commandPath);
      }
      try {
        const receipt = await adapter.submit(command);
        if (receipt?.transition?.state !== "completed" || receipt.claim !== null) throw new Error("Core did not confirm safe Claim release");
        await unlink(commandPath).catch(error => { if (error.code !== "ENOENT") throw error; });
        await unlink(intentPath).catch(error => { if (error.code !== "ENOENT") throw error; });
        for (const [promptId, entry] of activePrompts) {
          if (entry.claimId === expected.id && entry.generation === expected.generation) activePrompts.delete(promptId);
        }
        await (await getLifecycle()).complete({ claimId: expected.id, generation: expected.generation });
        return;
      } catch (error) {
        if (error.uncertain && attempt < 3) continue;
        if (error.code !== "EVIDENCE_STALE") throw error;
        await unlink(commandPath).catch(unlinkError => { if (unlinkError.code !== "ENOENT") throw unlinkError; });
      }
    }
    throw Object.assign(new Error("Fresh Adapter evidence did not confirm safe Claim release"), { code: "COMFY_DRAIN_PENDING" });
  }

  async function run({ context = {}, signal } = {}, operation) {
    if (typeof operation !== "function") throw new TypeError("Claim execution requires a callback");
    await mkdir(workerDir, { recursive: true, mode: 0o700 });
    await mkdir(journalDir, { recursive: true, mode: 0o700 });
    await mkdir(finishesDir, { recursive: true, mode: 0o700 });
    return withLock(signal, async () => {
      const principal = await ownerCore.identity();
      const workload = createResourceWorkload(ownerCore, { host, resource, workload: "comfyui", principal });
      const adapter = createResourceAdapter(adapterCore, { host, resource, sample: input => provider.sample(input) });
      const admission = await adapter.prepareAdmission();
      if (admission.command) await adapter.submit(admission.command);
      abortIfNeeded(signal);
      // Retries belong to this invocation only. After a crash the Core
      // blocks new work until expiry, quarantine and verified recovery.
      const ttlMs = 300000;
      const operationId = randomUUID();
      let claim;
      for (let attempt = 0; ; attempt += 1) {
        try {
          claim = await workload.acquire({ context, ttlMs, mode: "work", operationId });
          break;
        } catch (error) {
          if (!error.uncertain || attempt >= 2) throw error;
        }
      }
      const expected = { id: claim.id, generation: claim.generation };
      let renewalError = null;
      let renewing = Promise.resolve();
      const heartbeatMs = renewIntervalMs ?? ttlMs / 3;
      const heartbeat = setInterval(() => {
        renewing = renewing.then(async () => {
          if (renewalError) return;
          const current = await workload.verify(expected);
          const result = await ownerCore.mutate("claims/renew", { host, resource, ...claimCAS(current), ttlMs }, randomUUID());
          if (!result || result.id !== expected.id || result.generation !== expected.generation || result.state !== "held") {
            throw new Error("Claim renewal was not confirmed");
          }
          claim = result;
        }).catch(error => { renewalError ||= error; });
      }, heartbeatMs);
      heartbeat.unref();
      const workId = randomUUID();
      let workBegun = false;
      try {
        claim = await workload.beginWork(claim, workId);
        workBegun = true;
        await (await getLifecycle()).begin(claim);
        abortIfNeeded(signal);
        const client = clientFactory({ baseUrl: fixedBase, strictBase: true, retryAttempts: 1 });
        const managedComfy = {
          ...client,
          submit: async (workflow, options = {}) => {
            if (renewalError) throw renewalError;
            const submitted = await provider.submit(
              { claimId: claim.id, generation: claim.generation, principal },
              { prompt: workflow }, { signal: options.signal, workId },
            );
            activePrompts.set(submitted.prompt_id, { client, claimId: claim.id, generation: claim.generation });
            return { promptId: submitted.prompt_id, number: submitted.number, raw: submitted };
          },
        };
        const result = await operation({ comfy: managedComfy, claim, principal });
        return result;
      } finally {
        clearInterval(heartbeat);
        await renewing;
        if (renewalError) throw Object.assign(new Error("Claim heartbeat failed. Check worker and reconcile."), { code: "CLAIM_RENEWAL_FAILED", cause: renewalError });
        if (workBegun) {
          const current = await workload.verify(expected);
          const active = Object.hasOwn(current.activeWorks || {}, workId) ? current.activeWorks[workId] : undefined;
          if (!active?.operationId) throw Object.assign(new Error("Core work incarnation is unavailable"), { code: "COMFY_WORK_NOT_ACTIVE" });
          const workStatus = await provider.workStatus(workId, active.operationId);
          if (workStatus.submitted && !workStatus.terminal) {
            throw Object.assign(new Error("ComfyUI work is not confirmed terminal; Claim remains Busy."), { code: "COMFY_WORK_UNCONFIRMED" });
          }
          const ended = await adapterCore.mutate("claims/end-work", {
            host, resource, ...claimCAS(current), workId,
          }, randomUUID());
          claim = ended.claim;
          if (workStatus.submitted) await provider.clearWork(workId, active.operationId);
        }
        await releaseClaim({ workload, adapter, claim, expected, principal });
      }
    });
  }

  return {
    run,
    resourceKey,
    async readCatalog(refresh = false) {
      const file = path.join(stateDir, "worker-catalog.json");
      if (!refresh) {
        const cache = JSON.parse(await readFile(file, "utf8"));
        if (cache.resourceKey !== resourceKey || cache.root !== comfyRoot) throw new Error("Worker configuration changed. Refresh the catalog.");
        return cache;
      }
      const catalog = await run({ context: "扫描 ComfyUI 节点与模型目录" }, async () => {
        if (!await workerLifecycle.checkIngress({ resourceKey })) throw new Error("Worker identity not confirmed");
        const nodes = await requestJson(fixedBase, "/api/object_info", { token: ingressToken, timeoutMs: 30000 });
        if (!nodes.SaveImage || !nodes.LoadImage) throw new Error("Incomplete ComfyUI catalog");
        return { resourceKey, root: comfyRoot, capturedAt: new Date().toISOString(), nodes };
      });
      await writeJsonAtomic(file, catalog);
      return catalog;
    },
    async stageInput(buffer, filename) {
      // Uploads precede Claim acquisition. Write only new media in the local input directory.
      if (path.basename(filename) !== filename || !/\.(png|webp|jpg|jpeg|gif|bmp|avif|mp4|mov|mkv|webm|wav|mp3|flac|m4a|ogg)$/i.test(filename))
        throw new Error("Unsupported input filename");
      await writeFile(path.join(comfyRoot, "input", filename), buffer, { flag: "wx", mode: 0o600 });
      return { name: filename, subfolder: "", type: "input" };
    },
    // Both entry points share admission, the submission journal and the
    // retained worker scope. Core arbitrates races between their principals.
    async createController() {
      await mkdir(workerDir, { recursive: true, mode: 0o700 });
      return createComfyOnDemandController({
        host, resource, coreBase, stateDir, adapterToken, ingressToken,
        comfyBase: fixedBase, workerLifecycle, sharedProvider: provider,
      });
    },
    cancelPrompt(promptId) {
      const active = activePrompts.get(promptId);
      if (!active) throw Object.assign(new Error("Prompt is not bound to an active managed Claim"), { code: "COMFY_CLAIM_MISMATCH" });
      return active.client.cancel(promptId);
    },
  };
}
