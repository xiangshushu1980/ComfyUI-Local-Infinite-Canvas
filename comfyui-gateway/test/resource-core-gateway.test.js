import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createClaimRuntime } from "../src/resource-core/claim-runtime.js";
import { gatewayResourceMode } from "../src/resource-core/mode.js";
import { createResourceAdapter } from "../src/resource-core/resource-adapter.js";

const resourceKey = "canvas-test/gpu:0";
const probeModule = path.resolve("test/fixtures/resource-core-probe.js");

async function secondRuntime(t, fixture) {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), "canvas-claim-runtime-second-"));
  t.after(() => rm(dataDir, { recursive: true, force: true }));
  return fixture.createRuntime(dataDir);
}

async function makeFixture(t, { loseAcquireAck = false, loseReleaseAck = false, loseFinishAck = false, losePromptAck = false, initialClaim = null } = {}) {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), "canvas-claim-runtime-"));
  t.after(() => rm(dataDir, { recursive: true, force: true }));
  let claim = initialClaim;
  let transition = null;
  let renewals = 0;
  let releaseAckLost = false;
  let acquireAckLost = false;
  let finishAckLost = false;
  let promptAckLost = false;
  let promptSubmissions = 0;
  let cancellations = 0;
  const lifecycleEvents = [];
  const mutationIds = { acquire: [], release: [], finish: [] };
  const acquisitionReceipts = new Map();
  const claimRequests = [];
  const observations = [];
  const request = async (_base, endpoint, options = {}) => {
    const route = endpoint.replace("/api/core/", "");
    if (route === "identity") return { principal: options.token === "adapter-token" ? "adapter:canvas-test" : "canvas-gateway" };
    if (route.startsWith("claims?")) return { resourceKey, claim, transition, fence: "synthetic-fence-v1" };
    if (route === "resources/observe") {
      observations.push(options.body);
      if (claim && options.body.safe === true) {
        throw Object.assign(new Error("synthetic existing Claim rejects idle observation"), {
          status: 409, code: "OBSERVATION_NOT_ALLOWED", definitive: true,
          body: { code: "OBSERVATION_NOT_ALLOWED" },
        });
      }
      if (claim && options.body.safe === false) claim = { ...claim, state: "quarantined" };
      return { ok: true, claim };
    }
    if (route === "claims/request") {
      claimRequests.push(options.body);
      mutationIds.acquire.push(options.body.operationId);
      if (acquisitionReceipts.has(options.body.operationId)) return acquisitionReceipts.get(options.body.operationId);
      if (claim) {
        throw Object.assign(new Error(claim.mode === "reserved" || claim.state !== "held" ? "Claim is protected" : "Claim is occupied"), {
          status: 409, code: claim.mode === "reserved" || claim.state !== "held" ? "CLAIM_PROTECTED" : "CLAIM_WAIT",
          definitive: true,
          body: { code: claim.mode === "reserved" || claim.state !== "held" ? "CLAIM_PROTECTED" : "CLAIM_WAIT", conflicts: [{ ...claim }] },
        });
      }
      transition = null;
      claim = {
        id: "5f69e73d-7d35-4b01-8bbd-0bb8a972f3c1", resourceKey, owner: "canvas-gateway", workload: "comfyui",
        mode: options.body.mode, state: "held", generation: 1, revision: 1,
        ...(options.body.mode === "reserved" ? { expiresAt: new Date(Date.now() + options.body.ttlMs).toISOString() } : {}),
      };
      acquisitionReceipts.set(options.body.operationId, claim);
      if (loseAcquireAck && !acquireAckLost) {
        acquireAckLost = true;
        throw Object.assign(new Error("synthetic lost acquire ACK"), { uncertain: true });
      }
      return claim;
    }
    if (route === "claims/renew") {
      renewals += 1;
      claim = { ...claim, revision: claim.revision + 1, expiresAt: new Date(Date.now() + options.body.ttlMs).toISOString() };
      return { claim };
    }
    if (route === "claims/release") {
      mutationIds.release.push(options.body.operationId);
      if (!transition) {
        claim = { ...claim, state: "draining", revision: claim.revision + 1 };
        transition = { id: "039ef865-3e9a-42a2-b2c2-1b3ef2704ca7", kind: "release", state: "draining", fromClaimId: claim.id, fromGeneration: 1 };
      }
      if (loseReleaseAck && !releaseAckLost) {
        releaseAckLost = true;
        throw Object.assign(new Error("synthetic lost release ACK"), { uncertain: true });
      }
      return { claim, transition };
    }
    if (route === "transitions/finish") {
      mutationIds.finish.push(options.body.operationId);
      claim = null;
      transition = { ...transition, state: "completed" };
      if (loseFinishAck && !finishAckLost) {
        finishAckLost = true;
        throw Object.assign(new Error("synthetic lost finish ACK"), { uncertain: true });
      }
      return { claim, transition };
    }
    if (endpoint.endsWith("/prompt")) return { prompt_id: options.body.prompt_id, number: 1 };
    if (endpoint.includes("/history/")) return { status: { status_str: "success", completed: true }, outputs: {} };
    if (endpoint.endsWith("/queue")) return { queue_pending: [], queue_running: [] };
    throw new Error("Unexpected synthetic route " + endpoint);
  };
  const comfyRequest = async (_base, endpoint, options = {}) => {
    if (endpoint === "/prompt") {
      promptSubmissions += 1;
      if (losePromptAck && !promptAckLost) {
        promptAckLost = true;
        throw Object.assign(new Error("synthetic lost prompt ACK"), { uncertain: true });
      }
      return { prompt_id: options.body.prompt_id, number: 1 };
    }
    if (endpoint.startsWith("/history/")) return { [endpoint.slice("/history/".length)]: { status: { status_str: "success", completed: true } } };
    if (endpoint === "/queue") return { queue_pending: [], queue_running: [] };
    throw new Error("Unexpected synthetic ComfyUI route " + endpoint);
  };
  function createRuntime(runtimeDataDir = dataDir) {
    return createClaimRuntime({
      dataDir: runtimeDataDir,
      env: {
        HIVE_RESOURCE_CORE_URL: "http://127.0.0.1:3190",
        HIVE_RESOURCE_CORE_TOKEN: "owner-token",
        HIVE_RESOURCE_CORE_ADAPTER_TOKEN: "adapter-token",
        HIVE_RESOURCE_HOST: "canvas-test",
        HIVE_RESOURCE_GPU: "gpu:0",
        HIVE_COMFY_GPU_UUID: "GPU-12345678-1234-1234-1234-123456789abc",
        HIVE_COMFY_INGRESS_TOKEN: "abcdefghijklmnopqrstuvwxyz012345",
        HIVE_COMFY_ROOT: "/tmp/comfy-fixture",
        HIVE_COMFY_PYTHON: "/usr/bin/python3",
        HIVE_COMFY_CGROUP_PARENT: "/sys/fs/cgroup/test",
        HIVE_COMFY_GPU_PROBE_MODULE: probeModule,
        HIVE_COMFY_WORKER_PORT: "18188",
        HIVE_RESOURCE_RESERVED_TTL_MS: "30000",
      },
      request,
      comfyRequest,
      supervisorFactory: options => async claim => {
        lifecycleEvents.push(["supervisor", claim.id, options.port]);
        return { isSealed: () => false };
      },
      lifecycleFactory: ({ start }) => {
        let started = false;
        return {
          begin: async current => {
            lifecycleEvents.push(["begin", current.id]);
            if (!started) { started = true; await start(current); }
          },
          sample: async ({ purpose, resourceKey: key }) => {
            lifecycleEvents.push(["sample", purpose]);
            return { resourceKey: key, idle: true, observedAt: new Date().toISOString(), backendStopped: true };
          },
          complete: async current => lifecycleEvents.push(["complete", current.id]),
          checkIngress: async () => true,
        };
      },
      clientFactory: options => {
        assert.equal(options.strictBase, true);
        assert.equal(options.baseUrl, "http://127.0.0.1:18188");
        return {
          history: async () => ({ status: { completed: true }, outputs: {} }),
          view: async () => ({ buffer: Buffer.from("synthetic"), contentType: "image/png" }),
          cancel: async () => { cancellations += 1; },
          freeMemory: async () => {},
        };
      },
      renewIntervalMs: 5,
    });
  }
  return {
    runtime: createRuntime(), createRuntime, lifecycleEvents, mutationIds, claimRequests, observations,
    getClaim: () => claim, getRenewals: () => renewals,
    setClaim: value => { claim = value; },
    getPromptSubmissions: () => promptSubmissions, getCancellations: () => cancellations,
  };
}

test("On-demand generation binds submit, history, supervised lifecycle and release to one Claim", async t => {
  const fixture = await makeFixture(t);
  const result = await fixture.runtime.run({ mode: "on-demand" }, async ({ comfy, claim }) => {
    assert.equal(claim.mode, "on-demand");
    const submitted = await comfy.submit({ "1": { class_type: "SyntheticNode", inputs: {} } });
    assert.match(submitted.promptId, /^[0-9a-f-]{36}$/);
    return { history: await comfy.history(submitted.promptId), promptId: submitted.promptId };
  });
  assert.ok(result.history);
  assert.equal(fixture.getClaim(), null);
  assert.equal(fixture.lifecycleEvents.filter(([name]) => name === "begin").length, 2);
  assert.equal(fixture.lifecycleEvents.filter(([name]) => name === "supervisor").length, 1);
  assert.deepEqual(fixture.lifecycleEvents.filter(([name]) => name === "complete").map(([name]) => name), ["complete"]);
});

test("Tela Exclusive maps to Reserved, renews during work and releases through the same lifecycle", async t => {
  const fixture = await makeFixture(t);
  let observedMode;
  await fixture.runtime.run({ mode: "reserved", context: { caller: "tela" } }, async ({ claim }) => {
    observedMode = claim.mode;
    await new Promise(resolve => setTimeout(resolve, 25));
  });
  assert.equal(observedMode, "reserved");
  assert.ok(fixture.getRenewals() >= 1);
  assert.equal(fixture.getClaim(), null);
});

test("ComfyUI and Tela share one serialized Gateway admission path for the same GPU", async t => {
  const fixture = await makeFixture(t);
  let firstStarted = false;
  let releaseFirst;
  const firstGate = new Promise(resolve => { releaseFirst = resolve; });
  const first = fixture.runtime.run({ mode: "on-demand", context: { caller: "comfyui" } }, async () => {
    firstStarted = true;
    await firstGate;
    return "comfyui-done";
  });
  while (!firstStarted) await new Promise(resolve => setTimeout(resolve, 1));
  let telaStarted = false;
  const second = fixture.runtime.run({ mode: "reserved", context: { caller: "tela" } }, async ({ claim }) => {
    telaStarted = true;
    assert.equal(claim.mode, "reserved");
    return "tela-done";
  });
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(telaStarted, false);
  releaseFirst();
  assert.deepEqual(await Promise.all([first, second]), ["comfyui-done", "tela-done"]);
  assert.equal(telaStarted, true);
  assert.equal(fixture.getClaim(), null);
});

test("lost Core release and finish ACKs replay the exact immutable operation IDs", async t => {
  const fixture = await makeFixture(t, { loseReleaseAck: true, loseFinishAck: true });
  await fixture.runtime.run({ mode: "on-demand" }, async () => "finished");
  assert.equal(new Set(fixture.mutationIds.release).size, 1);
  assert.equal(fixture.mutationIds.release.length, 2);
  assert.equal(new Set(fixture.mutationIds.finish).size, 1);
  assert.equal(fixture.mutationIds.finish.length, 2);
  assert.equal(fixture.getClaim(), null);
});

test("lost Core acquire ACK replays the persisted operation ID before worker startup", async t => {
  const fixture = await makeFixture(t, { loseAcquireAck: true });
  await fixture.runtime.run({ mode: "on-demand" }, async () => "finished");
  assert.equal(fixture.mutationIds.acquire.length, 2);
  assert.equal(new Set(fixture.mutationIds.acquire).size, 1);
  assert.equal(fixture.lifecycleEvents.filter(([name]) => name === "supervisor").length, 1);
  assert.equal(fixture.getClaim(), null);
});

test("lost ComfyUI submit ACK is not resent and the saved prompt ID is drained before release", async t => {
  const fixture = await makeFixture(t, { losePromptAck: true });
  await assert.rejects(
    fixture.runtime.run({ mode: "on-demand" }, ({ comfy }) => comfy.submit({ "1": { class_type: "SyntheticNode", inputs: {} } })),
    error => error.code === "COMFY_SUBMISSION_UNCERTAIN" && /^[0-9a-f-]{36}$/.test(error.promptId),
  );
  assert.equal(fixture.getPromptSubmissions(), 1);
  assert.equal(fixture.getClaim(), null);
});

test("prompt cancellation targets the managed worker associated with its Claim", async t => {
  const fixture = await makeFixture(t);
  await fixture.runtime.run({ mode: "on-demand" }, async ({ comfy }) => {
    const submitted = await comfy.submit({ "1": { class_type: "SyntheticNode", inputs: {} } });
    await fixture.runtime.cancelPrompt(submitted.promptId);
  });
  assert.equal(fixture.getCancellations(), 1);
  assert.equal(fixture.getClaim(), null);
});

test("R2-C1: a second Runtime sends an occupied On-demand request to Core and retains permitted Claim Context", async t => {
  const existing = {
    id: "8b2f06ab-7e6d-4a1b-b07a-94e6dfe2d973", resourceKey, owner: "agent-a", workload: "comfyui",
    mode: "on-demand", state: "held", generation: 3, revision: 7,
    context: JSON.stringify({ task: "A's active render", interruptible: false }),
  };
  const fixture = await makeFixture(t, { initialClaim: existing });
  const otherRuntime = await secondRuntime(t, fixture);
  await assert.rejects(otherRuntime.run({ mode: "on-demand", context: { task: "B" } }, async () => "must not run"), error => {
    assert.equal(error.code, "CLAIM_WAIT");
    assert.equal(error.body.conflicts[0].id, existing.id);
    assert.equal(error.body.conflicts[0].context, existing.context);
    return true;
  });
  assert.equal(fixture.claimRequests.length, 1, "B reached claims/request");
  assert.equal(fixture.observations.length, 0, "B did not misclassify the active Claim as an idle/fault observation");
});

test("R2-C2: On-demand contender waits, then succeeds after the holder drains and confirms release", async t => {
  const fixture = await makeFixture(t);
  const otherRuntime = await secondRuntime(t, fixture);
  let releaseFirst;
  let firstStarted = false;
  const gate = new Promise(resolve => { releaseFirst = resolve; });
  const first = fixture.runtime.run({ mode: "on-demand", context: { task: "A" } }, async () => {
    firstStarted = true;
    await gate;
  });
  while (!firstStarted) await new Promise(resolve => setTimeout(resolve, 1));
  await assert.rejects(otherRuntime.run({ mode: "on-demand", context: { task: "B" } }, async () => "B"), error => error.code === "CLAIM_WAIT");
  releaseFirst();
  await first;
  const result = await otherRuntime.run({ mode: "on-demand", context: { task: "B" } }, async ({ claim }) => claim.id);
  assert.match(result, /^[0-9a-f-]{36}$/);
  assert.equal(fixture.getClaim(), null);
  assert.equal(fixture.observations.length, 2, "idle evidence was sampled only for the two unclaimed grants");
});

test("R2-C3: an active Reserved Claim is protected from a second Runtime", async t => {
  const fixture = await makeFixture(t);
  const otherRuntime = await secondRuntime(t, fixture);
  let releaseFirst;
  let firstStarted = false;
  const gate = new Promise(resolve => { releaseFirst = resolve; });
  const first = fixture.runtime.run({ mode: "reserved", context: { task: "reserved A" } }, async () => {
    firstStarted = true;
    await gate;
  });
  while (!firstStarted) await new Promise(resolve => setTimeout(resolve, 1));
  await assert.rejects(otherRuntime.run({ mode: "on-demand" }, async () => "must not run"), error => error.code === "CLAIM_PROTECTED");
  releaseFirst();
  await first;
  assert.equal(fixture.claimRequests.length, 2);
  assert.equal(fixture.observations.length, 1);
});

test("R2-C4: an explicit unsafe Adapter observation quarantines the active Claim", async t => {
  const fixture = await makeFixture(t);
  const claim = {
    id: "8b2f06ab-7e6d-4a1b-b07a-94e6dfe2d973", resourceKey, owner: "canvas-gateway", workload: "comfyui",
    mode: "on-demand", state: "held", generation: 1, revision: 1,
  };
  fixture.setClaim(claim);
  const purposes = [];
  const core = {
    inspect: async () => ({ claim: fixture.getClaim(), transition: null, fence: "synthetic-fence-v1" }),
    mutate: async route => {
      assert.equal(route, "resources/observe");
      fixture.setClaim({ ...fixture.getClaim(), state: "quarantined" });
      return { claim: fixture.getClaim() };
    },
  };
  const adapter = createResourceAdapter(core, {
    host: "canvas-test", resource: "gpu:0",
    sample: async input => {
      purposes.push(input.purpose);
      return { safe: false, evidenceId: "synthetic-fault-evidence", observedAt: new Date().toISOString() };
    },
  });
  await adapter.submit(await adapter.prepare("observe"));
  assert.deepEqual(purposes, ["fault"]);
  assert.equal(fixture.getClaim().state, "quarantined");
});

test("R2-C5: simultaneous independent Runtime requests produce one holder", async t => {
  const fixture = await makeFixture(t);
  const otherRuntime = await secondRuntime(t, fixture);
  const outcomes = await Promise.allSettled([
    fixture.runtime.run({ mode: "on-demand", context: { caller: "A" } }, async ({ claim }) => claim.id),
    otherRuntime.run({ mode: "on-demand", context: { caller: "B" } }, async ({ claim }) => claim.id),
  ]);
  assert.equal(outcomes.filter(item => item.status === "fulfilled").length, 1);
  assert.equal(outcomes.filter(item => item.status === "rejected" && item.reason.code === "CLAIM_WAIT").length, 1);
  assert.equal(fixture.getClaim(), null, "winning Runtime drained and released its Claim");
  assert.equal(fixture.claimRequests.length, 2);
});

test("R2-C6: Adapter requires exact Drain and Quarantine boundaries", async () => {
  let claim = { id: "claim-a", resourceKey, owner: "canvas-gateway", workload: "comfyui", mode: "on-demand", state: "held", generation: 1, revision: 1 };
  const core = { inspect: async () => ({ claim, transition: null, fence: "fence" }), mutate: async () => ({}) };
  const adapter = createResourceAdapter(core, { host: "canvas-test", resource: "gpu:0", sample: async () => ({ safe: true, evidenceId: "e", observedAt: new Date().toISOString() }) });
  await assert.rejects(adapter.prepare("finish", { transitionId: "missing" }), /no longer pending/);
  await assert.rejects(adapter.prepare("reconcile"), /not quarantined/);
  claim = { ...claim, state: "quarantined" };
  await assert.doesNotReject(adapter.prepare("reconcile"));
});

test("R2-C7: uncertain acquisition reuses one operationId and never starts a worker without a verified held Claim", async t => {
  const fixture = await makeFixture(t, { loseAcquireAck: true });
  await fixture.runtime.run({ mode: "on-demand" }, async () => "finished");
  assert.equal(fixture.mutationIds.acquire.length, 2);
  assert.equal(new Set(fixture.mutationIds.acquire).size, 1);
  assert.equal(fixture.lifecycleEvents.filter(([name]) => name === "supervisor").length, 1);
  assert.equal(fixture.getClaim(), null);
});

test("Core configuration is mandatory and unavailable admission cannot execute", () => {
  assert.throws(() => createClaimRuntime({ dataDir: "/tmp/claim-runtime-test", env: {} }), /HIVE_RESOURCE_CORE_URL/);
});

test("Canvas maps Tela Exclusive and Reserved requests to one Reserved Claim mode", () => {
  assert.equal(gatewayResourceMode({}), "on-demand");
  assert.equal(gatewayResourceMode({ gpuMode: "exclusive" }), "reserved");
  assert.equal(gatewayResourceMode({ gpuMode: "reserved" }), "reserved");
  assert.equal(gatewayResourceMode({ resourceMode: "on-demand" }), "on-demand");
  assert.throws(() => gatewayResourceMode({ gpuMode: "shared" }), error =>
    error.status === 409 && error.code === "unsupported_resource_mode");
});
