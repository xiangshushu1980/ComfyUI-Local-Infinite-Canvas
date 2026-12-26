# WAR-218 · Canvas Gateway Claim-only integration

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
| HIVE_COMFY_GPU_PROBE_MODULE | Absolute JavaScript module exporting probeIdle and sampleGpuCleanup. |
| HIVE_COMFY_WORKER_ENV_JSON | Optional JSON object of additional worker environment values. Do not put Core or Adapter credentials here. |

HIVE_COMFY_GPU_PROBE_MODULE is a remaining integration dependency. It must provide fresh, resource-bound idle and cleanup observations from WSL using read-only observation. Windows processes are not started, stopped, or assigned Claims. If the Windows observer is missing, incomplete, or unavailable, the probe must return Unknown or fail; it must not claim that the device is idle. The current module is not included in this candidate because the Canvas main tree has no verified WSL/Windows observer implementation. Without it, work fails closed before launching a worker.

The existing Gateway COMFY_URL remains for non-execution health/setup and input upload operations. Its storage roots must match the managed worker HIVE_COMFY_ROOT so uploaded input files are visible to the worker. Generation, caption, local prompt enhancement, interpolation and memory release use the managed worker client with fixed-base routing and no port scan.

## Persistence and recovery

The Gateway stores prompt IDs in its existing task store and the provider journal beneath <dataDir>/resource-core/submissions. Immutable release and Adapter finish intents are stored beneath <dataDir>/resource-core/finishes with private file permissions. A lost Core ACK is replayed using the saved operation ID and exact command. A lost Comfy submit ACK is never resent; its original prompt ID remains journaled for history lookup.

After a Gateway or worker crash, Core recovery/quarantine is authoritative. The Canvas runtime does not infer idle from a missing process, empty queue, aggregate memory, or Windows display state. If fresh evidence is unavailable, release remains pending or Core quarantines the resource.

## Validation boundary

Canvas focused integration and runner tests passed 21/21, including acquire, release and finish ACK replay, prompt ACK loss, cancellation, mode mapping, Reserved renewal, claim-bound completion, and serialized ComfyUI/Tela admission. The complete Gateway suite ran 284 tests: 277 passed, 1 skipped, and 6 failed. The failures are existing fixture/baseline mismatches in duplicate model filenames, Windows drive path handling (two tests), Qwen prompt template aliases, the Krea/four-view pack count, and third-party node manifest naming. No test in the new Resource Core integration file failed.

On the unchanged Hivemind R2 worktree at 420b4f0ad57708d9b1b37d2838e293b96a28e4ea, `go test -race -count=1 ./...` and `go vet ./...` passed. The isolated R2 Provider, Supervisor and temporary-Core Node suites passed 11/11 with the documented ComfyUI Python environment. The Guarded Launcher Python suite passed 2/2. No real cgroup parent, Core service, ComfyUI service, model, or GPU was used.

These tests use a synthetic Core and ComfyUI HTTP contract, injected lifecycle/supervisor doubles, and temporary directories. The production WSL probe and real service mounting remain unverified here; this candidate is not a deployment or cutover authorization.

For a later authorized service configuration, install these values only in the user service environment, protect the Core/Adapter and ingress credentials, configure Core credentials plus the Adapter binding for the one concrete resource, and validate the cgroup parent, worker root, Python environment, port and observer before starting the service. Confirm existing old Hive Res callers and in-flight work have been cut over or drained before switching any production entrypoint. Keep rollback instructions and the prior release unchanged until independent review and a separately authorized cutover.
