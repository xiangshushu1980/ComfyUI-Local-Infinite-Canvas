# WAR-218 · Canvas Gateway Claim-only integration

## 2026-12-26 · 单一独占 Claim 候选

正式 Gateway 入口必须配置 Core。省略模式，旧客户端仅接受显式 exclusive。已移除 Reserved 选项和对应配置。每次调用独立申请，5 分钟存活期限，Gateway 每 100 秒续期。续期失败停止新提交，留给隔离恢复。只有同一次调用的重试能重用申请 ID，崩溃后新任务不得借用旧申请。排空等待 Worker 实际退出，退场证据不足时保留保护。HTTP 入口名称中的 on-demand 仅为原控制器路径。

Hivemind 的 server/lib 为八个共享模块的维护入口。发布前从该仓库执行 `node server/scripts/check-canvas-resource-core.mjs /path/to/canvas-lab`。独立发布仍携带本地副本。受控桥来自 Canvas c6b1c77a，已同步到 docs/agent/scripts/hive_comfyui_dcr.py 并适配单一协议。

在 comfyui-gateway 运行 `node --test test/resource-core-gateway.test.js test/resource-core-r2c-process.mjs`，18 项通过。覆盖临时 Go Core 跨进程争用、重启隔离后同一 Runtime 恢复、异步退出两轮清理和旧 Context 不串用。未运行全套 Gateway、真实 Worker、Tela 或 GPU。历史环境变量和双模式命令不再适用。

## 以下为 R2 历史集成记录

This is a code integration candidate on Canvas Lab main. It adapts the Gateway generation boundary to the Hivemind Resource Core API and the worker lifecycle accepted at Hivemind commit 420b4f0ad57708d9b1b37d2838e293b96a28e4ea. The Hivemind worktree is read-only for this integration.

## Call path

~~~text
Canvas generation / Tela Canvas API request
  -> Canvas Gateway workload wrapper
  -> one Claim per workflow execution
  -> Resource Core Client + Adapter
  -> Comfy Resource Provider
  -> Supervisor -> Guarded Launcher -> dedicated ComfyUI worker
  -> terminal prompt + empty queue + worker/cgroup exit + GPU cleanup evidence
  -> Core transition finish and Claim release
~~~

On-demand requests use an On-demand Claim. Canvas gpuMode=exclusive and gpuMode=reserved requests are both mapped to a Reserved Claim for the duration of that generation; a positive TTL is renewed while work runs. The claim workload is comfyui because both Canvas and Tela execute through the same ComfyUI worker and one Resource Core arbitration key. shared is rejected.

The Gateway serializes local workloads for the configured GPU. The Core remains authoritative across processes and callers: a competing Claim request is rejected by the Core. A local mutex is only a queue for this one Gateway instance and does not grant ownership.

### R2-C admission and Context boundary

Before a new request, `ResourceAdapter.prepareAdmission()` inspects the bound Core resource. With no Claim, it samples and submits fresh `idle` evidence. With an existing Claim, it does not invoke the Provider or label occupancy as a fault; it sends `claims/request` so Core applies `CLAIM_WAIT` or `CLAIM_PROTECTED` and returns the Context allowed to that principal. If another process grants a Claim between the read and idle observation, Core returns the current boundary without storing the late idle evidence; the requester then enters normal Claim arbitration. Drain, reconcile and explicit fault observations remain separate Adapter actions. Fault isolation requires a fresh `probeFault` witness; absent or invalid fault evidence fails closed. Drain completion remains bound to the transition, source generation, Core fence and fresh cleanup evidence.

The `probeFault` hook is a witness interface, not an active monitor. The Gateway runtime does not currently schedule or invoke fault observation independently; `ResourceAdapter.prepare("observe")` can execute that path when explicitly called, but Claim admission must not call it. Wiring a verified, ongoing fault monitor belongs to the later Worker monitoring/lifecycle acceptance. R2-C4 validates the Adapter's explicit unsafe-observation contract with synthetic evidence; it does not claim production fault monitoring is active.

Canvas accepts structured workflow Context and serializes it to JSON text at the workload boundary, matching the Core's UTF-8 text contract (maximum 2048 bytes). This keeps the Core contract stable and makes Context returned in a conflict response readable by the requesting caller.

## Required runtime configuration

The executable Gateway entrypoint enables Claim control and fails during startup if the Resource Core and worker configuration is absent. It does not fall back to the old direct ComfyUI submit path.

| Variable | Purpose |
| --- | --- |
| HIVE_RESOURCE_CORE_URL | Loopback HTTP origin for Claim-only Core, normally http://127.0.0.1:3190. Remote origins are rejected. |
| HIVE_RESOURCE_CORE_TOKEN | Ordinary Core owner credential for the stable Gateway principal. |
| HIVE_RESOURCE_CORE_ADAPTER_TOKEN | Adapter credential bound by Core configuration to the exact host/resource below. Keep it separate from the owner credential. |
| HIVE_RESOURCE_HOST | Canonical lowercase host component, such as eric. |
| HIVE_RESOURCE_GPU | Concrete configured key such as gpu:0; do not use gpu:exclusive or gpu:shared. |
| HIVE_RESOURCE_RESERVED_TTL_MS | Optional positive Reserved TTL in milliseconds; default is 300000. |
| HIVE_COMFY_GPU_UUID | Physical GPU UUID bound to the resource. |
| HIVE_COMFY_INGRESS_TOKEN | Dedicated 32–128 character base64url credential used by the guarded worker ingress. |
| HIVE_COMFY_ROOT | Absolute ComfyUI source/runtime root to launch under the Guarded Launcher. |
| HIVE_COMFY_PYTHON | Absolute ComfyUI virtual-environment Python executable. |
| HIVE_COMFY_CGROUP_PARENT | Absolute delegated cgroup v2 parent, exclusively managed for Gateway workers. |
| HIVE_COMFY_WORKER_PORT | Fixed unused unprivileged loopback TCP port for the managed worker. |
| HIVE_COMFY_GPU_PROBE_MODULE | Absolute JavaScript module exporting probeIdle and sampleGpuCleanup; `probeFault` is an optional fresh, resource-bound hardware fault witness. |
| HIVE_COMFY_WORKER_ENV_JSON | Optional JSON object of additional worker environment values. Do not put Core or Adapter credentials here. |

HIVE_COMFY_GPU_PROBE_MODULE is a remaining integration dependency. It must provide fresh, resource-bound idle and cleanup observations from WSL using read-only observation. Windows processes are not started, stopped, or assigned Claims. If the Windows observer is missing, incomplete, or unavailable, the probe must return Unknown or fail; it must not claim that the device is idle. The current module is not included in this candidate because the Canvas main tree has no verified WSL/Windows observer implementation. Without it, work fails closed before launching a worker.

The existing Gateway COMFY_URL remains for non-execution health/setup and input upload operations. Its storage roots must match the managed worker HIVE_COMFY_ROOT so uploaded input files are visible to the worker. Generation, caption, local prompt enhancement, interpolation and memory release use the managed worker client with fixed-base routing and no port scan.

## Persistence and recovery

The Gateway stores prompt IDs in its existing task store and the provider journal beneath <dataDir>/resource-core/submissions. Immutable release and Adapter finish intents are stored beneath <dataDir>/resource-core/finishes with private file permissions. A lost Core ACK is replayed using the saved operation ID and exact command. A lost Comfy submit ACK is never resent; its original prompt ID remains journaled for history lookup.

After a Gateway or worker crash, Core recovery/quarantine is authoritative. The Canvas runtime does not infer idle from a missing process, empty queue, aggregate memory, or Windows display state. If fresh evidence is unavailable, release remains pending or Core quarantines the resource.

## Validation boundary

The pre-R2-C Canvas baseline was 284 Gateway tests: 277 passed, 1 skipped, and 6 failed. Those failures were already present in the parent commit: duplicate model filenames, two path/extra-model-path fixture mismatches, Qwen prompt template aliases, the Krea/four-view pack count, and third-party node manifest naming.

On 2026-12-26, `HOST=127.0.0.1 npm test` completed with 291 tests: 284 passed, 6 failed, and 1 skipped. All seven added Gateway regressions passed; the failure count is unchanged from the 284-test parent baseline. `node --test test/resource-core-gateway.test.js` passed 16/16. `node --test test/resource-core-r2c-process.mjs` passed 1/1.

Canvas Lab `main` fix commit: `7bb2440a763ae2482ce9d6446b6f3d7de70c4430`.

The independent process acceptance builds the Go Core into a temporary directory and starts separate Runtime child processes against a temporary state file. It covers On-demand WAIT with permitted Context, retry after safe drain, Reserved protection, an unsafe Adapter fault observation and Quarantine, simultaneous requests with one holder, draining transition protection, and process interruption/restart quarantine followed by explicit reconciliation. For C5, a local HTTP proxy holds both separate processes at `claims/request` and forwards the pair only after both arrive, so overlap does not rely on scheduling luck. The process test also catches Core contract mismatches that the in-memory synthetic fixture cannot expose, including Context's text encoding. All fixtures use synthetic GPU/ComfyUI evidence and isolated files; they do not start a real service or access a GPU.

### Independent review follow-up · 2026-12-26

The Go late-idle regression now captures the Adapter fence and idle evidence while the resource is empty, grants a Claim through another principal, and only then submits the old evidence. It verifies the Claim snapshot (including generation and revision) and generation counter remain unchanged, the stale witness is not stored, and the next request receives `CLAIM_WAIT`.

`probeFault` is an optional provider witness interface; it is not an active monitor. The current Gateway runtime does not schedule fault observation and Claim admission must never invoke it for an occupied resource. A verified ongoing fault-monitor caller is deferred to Worker monitoring/lifecycle acceptance. The explicit unsafe Adapter contract remains covered with synthetic evidence, which is not production-monitor acceptance.

Follow-up verification: Go unit, race and vet pass; Gateway Resource Core tests pass 16/16; separate-process acceptance passes 1/1; full Gateway remains 291 tests (284 pass, 6 fail, 1 skip), with no increase over the pre-R2-C six-failure baseline.

The Hivemind Go module was based on `420b4f0ad57708d9b1b37d2838e293b96a28e4ea` and includes R2-C Core commit `08e974d0bb4806bf6c54ea26189af4a86a178fb6`. It passed `go test -count=1 ./...`, `go test -race -count=1 ./...`, and `go vet ./...`. Core returns a read-only current Claim boundary when valid late `safe=true` idle evidence races with a grant; it does not store that idle evidence or alter the Claim.

Final R2-C counts and exact command output are recorded after the full suite in this document's Git revision and Linear WAR-218 update.

### Final R2-C targeted convergence · 2026-12-26

Baseline: Hivemind R2 at `b18f6010ff75e9ed39cf7dc3d7c840b61d8ef94c` (unchanged), Canvas main at `5bec8adabdbf009f1d30308bea93a75406092fb9`. Only the standalone process acceptance and this document changed.

- C5 serializes admission, not arbitration: Runtime C submits its real idle evidence and reaches the proxy's `claims/request` barrier before Runtime D is commanded to run. D samples after C's observation was accepted, eliminating reverse-order idle evidence submission. The proxy forwards both requests only after two distinct owner credentials arrive. The test verifies different child PIDs, one acquired Claim matching the Core's held Claim, and the competing Runtime's `CLAIM_WAIT`. No sleep, evidence rewrite, Core mock, or production admission modification is required.
- A barrier deadline cancels rather than releases the pair, retaining rejection for late requests. An inline check against the same proxy and temporary Core proves that an incomplete pair and its late second request both receive HTTP 408 with a barrier-specific error.
- Runtime message reads use a 15-second deadline and fail on stdout EOF or child/pipe error with diagnostics. HTTP requests have a 10-second deadline; child shutdown waits up to 3 seconds per signal (SIGTERM then SIGKILL if needed). The registered cleanup stops the test-owned processes, closes the proxy and removes the test-owned scratch directory, including when startup or assertions fail.

Verification on Eric (WSL): one preliminary standalone pass, then ten independent, strictly serial final-version runs of `node --test test/resource-core-r2c-process.mjs` (each externally bounded to 180 seconds): 10/10 passed, no failures or timeouts, approximately 2.46–2.53 seconds per run. After every final run, the process and temporary-directory checks found no remaining R2-C test Runtime or temporary Core. `node --test test/resource-core-gateway.test.js` passed 16/16.

The complete Gateway suite is not repeated: the changed standalone `.mjs` is not selected by the package test glob `test/*.test.js`; neither shared fixtures nor production source changed. The earlier 291-test result (284 pass, 6 known baseline failures, 1 skip) therefore remains the recorded full-suite baseline, not a fresh run. Hivemind Go unit/race/vet is likewise not repeated because its worktree is unchanged. No GPU, real ComfyUI service or production Core was used.

This closes only the current R2-C test-strengthening scope. The optional fault witness is not a running monitor, and the Worker monitoring/lifecycle and production acceptance remain separate.

On the unchanged Hivemind R2 worktree at 420b4f0ad57708d9b1b37d2838e293b96a28e4ea, `go test -race -count=1 ./...` and `go vet ./...` passed. The isolated R2 Provider, Supervisor and temporary-Core Node suites passed 11/11 with the documented ComfyUI Python environment. The Guarded Launcher Python suite passed 2/2. No real cgroup parent, Core service, ComfyUI service, model, or GPU was used.

These tests use a synthetic Core and ComfyUI HTTP contract, injected lifecycle/supervisor doubles, and temporary directories. The production WSL probe and real service mounting remain unverified here; this candidate is not a deployment or cutover authorization.

For a later authorized service configuration, install these values only in the user service environment, protect the Core/Adapter and ingress credentials, configure Core credentials plus the Adapter binding for the one concrete resource, and validate the cgroup parent, worker root, Python environment, port and observer before starting the service. Confirm existing old Hive Res callers and in-flight work have been cut over or drained before switching any production entrypoint. Keep rollback instructions and the prior release unchanged until independent review and a separately authorized cutover.
