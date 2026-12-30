# TARGETED-REVISION — P1

**Baseline** `75300398d02c1ee1dfb4eace9eca22d85a8bd9d5`  
**Candidate** `b387148472e0c2106696bb0ee0a1317367596c97`

Static review of the supplied C3 delta and source only. No tools, execution, file changes, or production access. I found two P1 issues and one P2 issue. No P0 finding.

## 1. P1 — Memory authorization can expire before GPU dispatch

**Locations**

- `packages/server/src/models/hive-memory-admission.ts:20–29,34–49`
- `comfyui-gateway/src/hive-execution-gate.js:135–184`
- `packages/server/src/models/real-local-workflows.ts:46–49,97–105`
- `packages/server/src/models/tela-lifecycle.ts:112–120,122–128,344–353`
- `packages/server/src/models/strata-lifecycle.ts:215–229`

`waitForMemoryAdmission()` validates sample freshness when the response arrives and returns `void`. Every caller subsequently performs asynchronous verification before dispatch. None retains the sample timestamp or an expiration deadline.

The Comfy path provides a particularly concrete example. After successful memory admission, it performs two idle checks, receipt contract verification, GPU admission, lease and instance verification, and durable intent persistence. Real receipt verification itself can issue HTTP requests with 15-second timeouts.

**Counterexample**

1. Hive returns a normal sample already 9.9 seconds old, which passes the inclusive 10-second freshness rule.
2. Comfy performs its additional idle check, including the default 100 ms gap.
3. Receipt verification takes another three seconds. During that interval Hive changes to critical.
4. GPU, lease, instance and receipt checks all succeed.
5. The gateway sends `/prompt` using memory evidence that is now approximately 13 seconds old.

The same structural issue exists before cold startup, model loading and resident inference. Even an initially current sample can expire during a slow verification sequence.

This is a preventable stale-authorization window within C3's new admission mechanism. It does not require atomic OS/API transactions to address.

**Minimal remedy**

Return a bounded memory authorization containing the sample's remaining freshness lifetime. Check that lifetime immediately before each new dispatch. If expired, either pause without dispatch or repeat admission and the required post-wait checks within a bounded budget.

For Comfy, an expiration detected after durable intent persistence must use the existing proven-unsent settlement branch at lines 169–181.

**Required regression evidence**

Inject slow post-admission verification and advance the clock beyond sample freshness. Assert zero dispatch, appropriate pause or bounded revalidation, and correct lease and journal settlement. Include resident inference and at least one cold-start path.

## 2. P1 — Native Comfy cancellation cannot interrupt the newly introduced memory wait

**Locations**

- `packages/server/src/models/tasks.ts:35,175,387–392,407–413`
- `packages/server/src/models/local-workflows.ts:98–112,218–220`
- `comfyui-gateway/src/hive-execution-gate.js:133–139,161–168`

The admission primitive and execution gate correctly honor an aborted signal. The native task cancellation route does not deliver that signal during either new Comfy memory-wait phase.

Preparation receives the shared `preparationAbort.signal`, which is aborted only by host shutdown. Meanwhile, `cancel()` first waits for the opening promise and then returns `"waiting-only"` for local workflows without aborting the worker.

**Counterexample**

1. A native Comfy task enters memory admission with a held lease and zero recorded prompt attempts.
2. Hive reports critical.
3. The user cancels the task.
4. `ModelTasks.cancel()` returns `"waiting-only"` without aborting the worker.
5. Hive subsequently reports warning.
6. Admission succeeds and the gateway submits a new prompt after the cancellation request.

During cold preparation, cancellation can additionally remain blocked behind `await this.opening.get(taskId)` while the admission and startup sequence proceeds.

C2's existing waiting-only behavior protects custody of potentially dispatched work. C3 introduces a substantial cancellable interval in which dispatch is still provably absent. The supplied implementation does not distinguish these phases at the native cancellation boundary.

**Minimal remedy**

Provide task-scoped cancellation for preparation and pre-dispatch admission. Permit cancellation while the operation remains provably unsent, with an explicit transition to the existing custody semantics once dispatch becomes potentially ambiguous.

Preserve the existing waiting-only behavior for submitted or uncertain remote work. Do not turn cancellation into unconditional lease release or remote interruption.

**Required regression evidence**

Exercise the actual native `ModelTasks.cancel()` route during both preparation and prompt admission. Allow memory pressure to recover afterward and verify that no startup or prompt dispatch occurs, no prior receipt is removed, and owned resources are correctly settled.

If native cancellation is explicitly intended to remain waiting-only even before submission, that exception needs an explicit scope decision. The supplied cancellation tests alone do not establish that interpretation.

## 3. P2 — Native memory-pause detail is lost after successful reconciliation of an initially unsuccessful release

**Locations**

- `comfyui-gateway/src/hive-execution-gate.js:92–109,116–122`
- `packages/server/src/models/local-workflows.ts:237–261`
- `packages/server/src/models/tasks.ts:315–318`

The new error mapping preserves `HiveMemoryAdmissionError` when the journal is absent or already released with no attempts. It does not cover the equivalent proven-unsent outcome reached through successful reconciliation.

**Counterexample**

1. Memory admission times out with `HiveMemoryAdmissionError`.
2. No prompt attempt exists.
3. `finish()` issues the lease DELETE. Hive releases the lease, but the response is lost.
4. The `finally` failure supersedes the original memory exception.
5. Same-worker recovery confirms the durable release intent and authoritative lease absence.
6. The released journal contains zero attempts.
7. `local-workflows.ts:261` throws `MODEL_TASK_INTERRUPTED`, which `tasks.ts:317–318` records as failed.

The task has the same confirmed execution outcome as the ordinary memory-denial case, but the user receives a different status and loses the memory explanation.

**Minimal remedy**

Retain the original admission failure separately from cleanup errors. Once reconciliation proves release and zero attempts, restore the original memory pause. Continue prioritizing unresolved custody while reconciliation remains incomplete.

**Required regression evidence**

Combine memory denial with a lost release acknowledgement, followed by successful reconciliation. Assert paused status, memory-specific detail, zero prompts and a released empty journal.

## Areas that pass static review

| Area | Assessment |
|---|---|
| Normal and warning classification | Fresh recognized samples with the required finite, nonnegative numeric fields are admitted. |
| Critical and unknown handling | Both enter bounded polling. Read failures and malformed samples fail closed under the implemented validation rules. |
| Deadline handling | Monotonic elapsed-time accounting, shrinking request budgets, rejection at the deadline and response-body cancellation are present. |
| Comfy post-wait checks | Lease, instance, queue, receipt contract and GPU admission are rechecked before submission. |
| Proven-unsent settlement | The added final abort check remains inside the existing durable settlement branch. Earlier terminal receipts are preserved. |
| Tela | Cold startup and render receive separate memory checks. The real render adapter rechecks listener ownership and invocation identity. |
| Strata | Cold load and each new inference, including resident inference, receive admission checks. Backend identity, GPU state and lease checks follow the wait. |
| Cleanup independence | The supplied release, free, stop, scoped cancellation, FIFO drain and reconciliation paths do not invoke the memory admission hook. |
| Fixed-SHA packaging | `scripts/strata-caller/build-gate.sh:14–15` includes the new dependency in the reviewed revision's archive and source checksum inventory. |

## Evidence limitations

The supplied tests cover several important failure modes, including admission denial, post-wait resource changes, cancellation injected directly into admission, lost prompt receipt recovery and host shutdown.

The following evidence remains missing or incomplete for this review.

- Expiration of previously valid memory evidence during downstream checks.
- Native user cancellation through the actual task cancellation entry point during memory admission.
- Combined memory denial and release reconciliation failure.
- Fault injection specifically during the second Tela render wait and resident Strata inference wait for replaced instance, lost lease and changed GPU ownership.
- Actual fixed-SHA build output and checksum verification for this candidate.

Test execution results were not independently established. External PI migration, production deployment and activation of the old standalone Gateway remain outside this verdict.

**Disposition:** Retain the accepted C2 ownership and recovery structure. Address the two P1 findings with focused changes and regression tests, and preserve the memory-pause cause across successful cleanup reconciliation. No new controller or broader resource-management redesign is warranted.