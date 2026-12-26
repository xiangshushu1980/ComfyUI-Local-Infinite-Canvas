import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createCoreClient, claimCAS } from "./resource-core-client.js";
import { createResourceWorkload } from "./resource-workload.js";
import { createResourceAdapter } from "./resource-adapter.js";
import { createComfyResourceProvider } from "./comfy-resource-provider.js";
import { createComfyWorkerSupervisor } from "./comfy-worker-supervisor.js";
import { createComfyWorkerLifecycle } from "./comfy-worker-lifecycle.js";
import { createComfyIngressCheck } from "./comfy-native-attestation.js";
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
  const acquisitionsDir = path.join(stateDir, "acquisitions");
  const acquireIntentPath = path.join(acquisitionsDir, encodeURIComponent(host + "/" + resource) + ".json");
  const resourceKey = host + "/" + resource;
  const coreOptions = { base: coreBase, timeoutMs: 5000, ...(request ? { request } : {}) };
  const ownerCore = createCoreClient({ ...coreOptions, token: ownerToken });
  const adapterCore = createCoreClient({ ...coreOptions, token: adapterToken });
  const workerEnv = env.HIVE_COMFY_WORKER_ENV_JSON ? JSON.parse(env.HIVE_COMFY_WORKER_ENV_JSON) : {};
  const startWorker = (supervisorFactory || createComfyWorkerSupervisor)({
    resourceKey, gpuUuid, ingressToken, stateDir: path.join(stateDir, "workers"), scopeParent, python, comfyRoot,
    port: workerPort, workerEnv,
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
      resourceKey, gpuUuid, start: startWorker,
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
    for (let attempt = 0; attempt < 4; attempt += 1) {
      let command;
      try { command = JSON.parse(await readFile(commandPath, "utf8")); }
      catch (error) { if (error.code !== "ENOENT") throw error; }
      if (!command) {
        command = await adapter.prepare("finish", { transitionId: transition.transitionId });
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
        await (await getLifecycle()).complete(expected);
        return;
      } catch (error) {
        if (error.uncertain && attempt < 3) continue;
        if (error.code !== "EVIDENCE_STALE") throw error;
        await unlink(commandPath).catch(unlinkError => { if (unlinkError.code !== "ENOENT") throw unlinkError; });
      }
    }
    throw Object.assign(new Error("Fresh Adapter evidence did not confirm safe Claim release"), { code: "COMFY_DRAIN_PENDING" });
  }

  async function run({ mode = "on-demand", context = {}, signal } = {}, operation) {
    if (mode !== "on-demand" && mode !== "reserved") throw new Error("Resource mode must be on-demand or reserved");
    if (typeof operation !== "function") throw new TypeError("Claim execution requires a callback");
    await mkdir(journalDir, { recursive: true, mode: 0o700 });
    await mkdir(finishesDir, { recursive: true, mode: 0o700 });
    await mkdir(acquisitionsDir, { recursive: true, mode: 0o700 });
    return withLock(signal, async () => {
      const principal = await ownerCore.identity();
      let acquireIntent;
      try { acquireIntent = JSON.parse(await readFile(acquireIntentPath, "utf8")); }
      catch (error) { if (error.code !== "ENOENT") throw error; }
      if (acquireIntent && (acquireIntent.principal !== principal || acquireIntent.mode !== mode)) {
        throw Object.assign(new Error("An unresolved Claim acquisition for this resource must be recovered before changing principal or mode"), { code: "CLAIM_ACQUIRE_RECOVERY_REQUIRED" });
      }
      const workload = createResourceWorkload(ownerCore, { host, resource, workload: "comfyui", mode, principal });
      const adapter = createResourceAdapter(adapterCore, { host, resource, sample: input => provider.sample(input) });
      const admission = await adapter.prepareAdmission();
      if (admission.command) await adapter.submit(admission.command);
      abortIfNeeded(signal);
      const ttlMs = acquireIntent?.ttlMs ?? (mode === "reserved" ? Number(env.HIVE_RESOURCE_RESERVED_TTL_MS || 300000) : undefined);
      if (!acquireIntent) {
        acquireIntent = { operationId: randomUUID(), principal, mode, context, ttlMs };
        const temp = acquireIntentPath + "." + randomUUID() + ".tmp";
        await writeFile(temp, JSON.stringify(acquireIntent), { flag: "wx", mode: 0o600 });
        await rename(temp, acquireIntentPath);
      }
      let claim;
      for (let attempt = 0; ; attempt += 1) {
        try {
          claim = await workload.acquire({ context: acquireIntent.context, ttlMs: acquireIntent.ttlMs, operationId: acquireIntent.operationId });
          break;
        } catch (error) {
          if (!error.uncertain || attempt >= 2) throw error;
        }
      }
      const expected = { id: claim.id, generation: claim.generation };
      let renewalError = null;
      let renewing = Promise.resolve();
      const heartbeatMs = renewIntervalMs ?? Math.max(1000, Math.floor((ttlMs || 300000) / 3));
      const heartbeat = mode === "reserved" ? setInterval(() => {
        renewing = renewing.then(async () => {
          const current = await workload.verify(expected);
          const result = await ownerCore.mutate("claims/renew", { host, resource, ...claimCAS(current), ttlMs }, randomUUID());
          if (!result?.claim || result.claim.id !== expected.id || result.claim.generation !== expected.generation || result.claim.state !== "held") {
            throw new Error("Reserved Claim renewal was not confirmed");
          }
          claim = result.claim;
        }).catch(error => { renewalError ||= error; });
      }, heartbeatMs) : null;
      heartbeat?.unref?.();
      try {
        await (await getLifecycle()).begin(claim);
        abortIfNeeded(signal);
        const client = clientFactory({ baseUrl: fixedBase, strictBase: true, retryAttempts: 1 });
        const managedComfy = {
          ...client,
          submit: async (workflow, options = {}) => {
            const submitted = await provider.submit(
              { claimId: claim.id, generation: claim.generation, principal, mode },
              { prompt: workflow }, { signal: options.signal },
            );
            activePrompts.set(submitted.prompt_id, { client, claimId: claim.id, generation: claim.generation });
            return { promptId: submitted.prompt_id, number: submitted.number, raw: submitted };
          },
        };
        const result = await operation({ comfy: managedComfy, claim, principal });
        if (renewalError) throw Object.assign(new Error("Reserved Claim ownership was lost during the workload", { cause: renewalError }), { code: "CLAIM_RENEWAL_FAILED" });
        return result;
      } finally {
        if (heartbeat) clearInterval(heartbeat);
        await renewing;
        if (!renewalError) {
          await releaseClaim({ workload, adapter, claim, expected, principal });
          await unlink(acquireIntentPath).catch(error => { if (error.code !== "ENOENT") throw error; });
        }
      }
    });
  }

  return {
    run,
    resourceKey,
    cancelPrompt(promptId) {
      const active = activePrompts.get(promptId);
      if (!active) throw Object.assign(new Error("Prompt is not bound to an active managed Claim"), { code: "COMFY_CLAIM_MISMATCH" });
      return active.client.cancel(promptId);
    },
  };
}
