# TARGETED-REVISION — P1

**Baseline** `75300398d02c1ee1dfb4eace9eca22d85a8bd9d5`  
**Previously reviewed** `b387148472e0c2106696bb0ee0a1317367596c97`  
**Fixed candidate** `f368caf2161299daee6a15d65f3f889d87fab55e`

Independent static review of the supplied incremental diff and current source. No tool calls, execution, file changes, or production access.

The candidate substantially addresses all three original findings. I found **one remaining P1 cancellation/custody defect and one P2 cause-precedence defect** in the revised paths. No P0 finding.

## 1. Original findings — individual disposition

| Original finding | Disposition | Assessment |
|---|---|---|
| P1 — Memory authorization expires before dispatch | **RESOLVED** | Expiring permits reach the actual dispatch boundaries, including asynchronous adapter preparation. |
| P1 — Native cancellation cannot interrupt memory admission | **PARTIALLY RESOLVED** | Both original cancellation counterexamples are addressed. The CPU receipt preparation path can still acknowledge cancellation with unresolved custody. |
| P2 — Memory pause lost after successful release reconciliation | **RESOLVED for the original counterexample** | Same-worker memory refusal survives a lost release acknowledgement. A concurrent late cancellation introduces a separate cause-precedence inconsistency. |

## 2. P1 — CPU receipt preparation can acknowledge cancellation despite unresolved lease custody

**Locations**

- `packages/server/src/models/real-local-workflows.ts:121–129,139–148`
- `comfyui-gateway/src/hive-execution-gate.js:77–82,92–98,116–122,494–498`
- `packages/server/src/models/local-workflows.ts:106–120`
- `packages/server/src/models/tasks.ts:189–194,414–424`

### Problem

The native generation worker verifies journal settlement before reporting cancellation. The CPU receipt preparation path lacks equivalent protection.

In particular, `finish()` can return normally while retaining an unresolved lease.

```js
if(run.record.state==="reconcile"||run.inFlight||run.freeInFlight||
   run.record.attempts.some(a=>a.state!=="terminal")){
  run.record.state="reconcile";persist(run);return;
}
```

When the callback has already rejected, `run()` does not replace that rejection with `hive_terminal_unconfirmed`. Its additional terminal check is conditional on `succeeded`.

Consequently, the original cancellation exception can propagate through preparation despite unresolved custody. The unconditional `suspendClosedRun()` then stops the original gate's heartbeat.

### Concrete counterexample

1. On-demand Comfy activation requires a new CPU receipt.
2. The proof gate acquires a lease and starts its heartbeat.
3. Acquisition verification, queue checks and memory polling collectively extend past the heartbeat interval.
4. A heartbeat verification or renewal fails while the CPU proof is waiting for memory. The heartbeat handler sets `run.fault=true` and persists `state="reconcile"`.
5. The user cancels before the CPU proof POST.
6. Memory admission throws the task-scoped cancellation reason.
7. `finish()` sees `state="reconcile"` and returns without releasing or confirming the lease.
8. `run()` preserves the original cancellation exception because its callback failed.
9. `activate()` calls `suspendClosedRun()`, stopping the heartbeat without transferring custody to recovery.
10. `prepare()` and `submitLocal()` recognize the cancellation reason. `cancel()` returns `"cancelled"`.

The resulting state is:

- Zero CPU prompts submitted.
- Zero generation prompts submitted.
- An unresolved durable proof journal.
- An unconfirmed lease.
- No active proof-gate heartbeat.
- A successful cancellation acknowledgement.

The journal continues to block subsequent work, which limits the safety impact. Nevertheless, the cancellation acknowledgement violates the stated requirement that unconfirmed custody produce waiting-only behavior. Unlike ordinary native generation, this preparation has no persisted task record through which normal worker recovery can resume.

### Minimal remedy

In the CPU proof activation path, distinguish the original pre-dispatch exception from resource settlement.

Before propagating a cancellation as confirmed, require either:

- No proof journal was created, or
- The correctly bound proof journal is durably released with zero attempts.

If the proof journal remains unresolved, surface a custody-specific pause and return waiting-only through the existing cancellation route. Preserve or transfer the original gate's custody using the existing recovery mechanism where applicable.

Do not introduce unconditional DELETE, prompt replay, or a separate resource controller.

### Required regression evidence

Exercise cancellation through the native preparation entry point with a real proof gate and injected provider faults.

- Force a heartbeat failure during CPU proof memory admission.
- Cancel before dispatch.
- Assert zero POST.
- Assert that unresolved custody cannot produce a confirmed cancellation.
- Verify journal and heartbeat/recovery ownership.
- Separately verify that successful empty-journal settlement permits confirmed cancellation.

The supplied preparation fixture uses an injected `activate()` delay. It establishes signal delivery but does not exercise this CPU proof gate failure sequence.

## 3. P2 — Late cancellation can overwrite an earlier memory refusal during reconciliation

**Locations**

- `packages/server/src/models/local-workflows.ts:193–195,233–236,257–263,277–286`
- `packages/server/src/models/tasks.ts:333–341,414–433`

### Problem

The immediate settlement path correctly distinguishes an exception caused by cancellation from a cancellation signal that merely happens to be aborted.

```ts
if(cancelledBeforeDispatch(cancellation?.signal,error))
    throw cancellation!.signal.reason;
if(memoryRefusal)throw memoryRefusal;
```

The recovered empty-journal path instead checks only the current signal state.

```ts
if(cancellation?.signal.aborted)throw cancellation.signal.reason;
if(memoryRefusal)throw memoryRefusal;
```

This creates two different business outcomes for the same original admission failure, depending on whether cleanup required reconciliation.

### Concrete counterexample

1. Memory admission reaches its deadline and throws `HiveMemoryAdmissionError("critical")`.
2. `comfy.submit(...).catch(...)` retains that exception in `memoryRefusal`.
3. `finish()` issues DELETE. Hive releases the lease, but the acknowledgement is lost.
4. The worker enters reconciliation with zero attempts.
5. During reconciliation, the user requests cancellation. The worker remains marked `dispatched=false`, so its cancellation signal becomes aborted.
6. Reconciliation confirms authoritative lease absence and an empty released journal.
7. Line 284 throws the later cancellation reason before examining `memoryRefusal`.
8. `tasks.ts` records `cancelled`, losing the original memory-pressure pause.

With ordinary successful cleanup and the same late cancellation timing, lines 260–261 preserve the memory refusal because the original exception was not caused by cancellation.

The discrepancy is observable and conflicts with the requested same-worker original-cause retention.

### Minimal remedy

Retain the originating pre-dispatch failure independently of cleanup and subsequent cancellation requests.

At minimum, apply the retained memory refusal before consulting the live cancellation signal in the recovered empty-journal branch. Prefer recording the original recognized cancellation or memory-denial cause once, then applying the same resolution rule in both settlement branches.

Continue to prioritize unresolved custody over either business cause.

### Required regression evidence

Combine:

- Original memory denial.
- Lost release acknowledgement.
- A deliberately delayed reconciliation.
- User cancellation during that reconciliation.
- Confirmed released empty journal.

Assert that the original memory-specific pause survives. Retain the existing genuine-cancellation-plus-lost-ACK test to establish that cancellation remains correctly reported when it was the original cause.

## 4. Dispatch-boundary review

### Hive memory classification and permit — PASS

`packages/server/src/models/hive-memory-admission.ts:14–32,37–86`

The revised implementation preserves the authoritative Hive status and existing resource policy.

- Only recognized normal and warning samples with valid numeric fields can authorize work.
- Critical, malformed, stale and unavailable samples enter bounded polling.
- The wait retains its 20-second monotonic budget and shrinking request timeout.
- Permit lifetime is derived from remaining sample freshness.
- Future timestamp tolerance cannot extend the permit beyond ten monotonic seconds.
- Both wall-clock age and monotonic expiration are checked at dispatch.
- Expiration fails closed without introducing a new threshold or watchdog.

The exact ten-second boundary is conservatively rejected by the permit, even though the classifier itself accepts equality. This does not allow stale execution.

### Comfy actual transport — PASS

`comfyui-gateway/src/hive-execution-gate.js:133–197`  
`comfyui-gateway/src/comfy-client.js:97–112,165–174,187–225`

I traced the path through the actual `fetch()` invocation.

1. Acquire and verify the lease.
2. Obtain the memory permit.
3. Recheck queue and receipt contract.
4. Prepare the strict preview binding and serialized body.
5. Perform GPU and lease/instance checks.
6. Persist the attempt intent.
7. Verify again.
8. Check cancellation and permit freshness.
9. Mark dispatch.
10. Enter `send()`, `transport()`, `requestOnce()` and `fetch()`.

For the supplied native callback, there is no asynchronous suspension between the final permit check and entering `fetch()`.

Moving strict preview attachment and serialization ahead of the final checks closes the previous preventable stale-permit window.

The existing proven-unsent settlement remains correctly positioned. It removes only the current attempt, preserves earlier terminal receipts, and retains conservative custody if durable settlement fails. POST remains single-attempt.

### CPU receipt proof — PASS for dispatch, P1 for settlement

`packages/server/src/models/real-local-workflows.ts:110–148`

The CPU proof uses the shared memory admission hook and separates the pre-dispatch cancellation signal from the transport timeout.

A late user cancellation cannot directly interrupt the submitted proof POST through the new signal. Receipt, instance, graph, output and released-lease verification remain present.

The unresolved-custody exception described in section 2 prevents full acceptance of this path.

### Comfy cold startup — PASS

`packages/server/src/models/tela-lifecycle.ts:317–377`

The startup permit is checked after asynchronous exclusion, GPU, instance and lease checks, immediately before the startup command.

Failure before startup permits normal verified release. Cancellation after startup with unconfirmed cleanup retains the lease and surfaces a pause.

The existing active-instance fast path does not independently authorize prompt submission. The actual prompt gate still performs memory admission.

### Tela startup and render — PASS

`packages/server/src/models/tela-lifecycle.ts:112–140,184–194,210–232`  
`packages/server/src/models/tela-protocol.ts:93–104,122–130,145–181`

Both compute stages receive independent permits.

- **Startup:** The real adapter rechecks freshness after log preparation, lease callback, unit-state inspection and socket inspection.
- **Render:** The permit reaches the protocol's actual POST boundary after asynchronous authentication, ownership verification and serialization.
- **Cleanup:** Polling, content download, DELETE, owned stop and lease release do not consume a new memory permit.

The marker and invocation ownership checks remain in place.

### Strata cold load and resident inference — PASS

`packages/server/src/models/strata-lifecycle.ts:213–241`  
`packages/server/src/models/strata-real-io.ts:22–25,63–81`

The cold-load permit is checked both in the lifecycle and after the real adapter's final asynchronous runtime attestation.

The inference permit is independently acquired and checked after loaded-state, GPU ownership, backend-idle and lease verification. This applies to resident inference as well.

The callback invocation is the reviewed inference boundary. Caller-internal execution after that callback remains outside the specified scope.

### PI candidate wrapper removal — PASS

`scripts/strata-caller/server.mjs:14–18,53,82–85`  
`scripts/strata-caller/build-gate.sh:14–25,29–37`

The duplicated `io.load` wrapper is removed. The candidate constructs activated shared resources directly and supplies their gate and IO to the caller.

The fixed-SHA packaging source inventory includes `hive-memory-admission.ts`. The reviewed build script also checks the pinned dependency versions, required exports and package checksums.

This establishes the candidate wiring and packaging logic. Installation and external PI migration were not reviewed as runtime operations.

## 5. C2 resource and recovery invariants

| Invariant | Static assessment |
|---|---|
| Existing GPU admission authority | Preserved at the reviewed call sites. |
| Lease ownership and instance rechecks after memory waiting | Preserved. |
| Durable intent before prompt submission | Preserved. |
| Earlier terminal receipts during subsequent rejection | Preserved. |
| Unknown submission retains custody | Preserved. |
| No automatic prompt replay during recovery | Preserved. |
| Native user cancellation after dispatch | Preserves original worker and transport custody. |
| Verified release following empty-journal reconciliation | Preserved, subject to the P2 reporting issue. |
| Strata FIFO drain and terminal checks | Existing lifecycle integration preserved. |
| Cleanup independent of memory pressure | Preserved across the supplied paths. |
| Existing threshold and resource policy | No incremental policy changes identified. |
| Separate resource controller | None introduced. |

The supplied source establishes the continued use of the underlying GPU probe, Strata lease protocol and FIFO barrier. Their complete internal implementations were not included in this incremental source package, so I do not claim an independent re-audit of those unchanged internals.

## 6. Test evidence assessment

The implementer's evidence provides meaningful additional coverage.

| Evidence | Reported result |
|---|---:|
| Fresh baseline | 471 passed, 17 skipped |
| Candidate matched groups | 500 passed, 17 skipped |
| Additional preview suite | 5 passed |
| Candidate total | **505 passed, 17 skipped, 0 failed** |
| R1a added tests | 13 |
| R1b added tests | 8 |
| R1c added tests | 8 |
| Fixed-SHA packaging | Two identical builds reported |
| Required exports | 7/7 reported present |
| TypeScript diagnostics | Three existing diagnostics reported unchanged |

The supplied regression tests directly address the original stale-permit example, both native memory-wait cancellation phases, dispatch-before-ACK custody, lost release acknowledgement, second-stage Tela ownership changes, and resident Strata ownership changes.

The two counterexamples above involve combinations of faults that are absent from the supplied tests.

These results are **implementer-executed evidence**. I did not independently execute or reproduce them. The historical C2 raw logs remain unavailable, and the 17 optional tests remain skipped.

## 7. Residual risks and scope

The following limitations are acceptable within the stated review boundary.

- Memory pressure can change after the last valid sample or after the synchronous dispatch decision. The permit provides bounded freshness without atomic OS/API guarantees.
- A sufficiently slow verification sequence can exhaust a permit and produce a conservative pause even if pressure remains normal.
- The three-second cancellation helper bounds each opening or worker promise wait. Storage reads and other route overhead remain outside those individual timers.
- Uncertain ownership or missing terminal evidence can deliberately leave work blocked pending reconciliation.
- Cross-restart original-cause retention remains unchanged. Existing interrupted/no-replay semantics apply.
- Actual GPU activation, external PI migration, standalone Gateway activation, production deployment and C4 routing remain outside this verdict.

## Final disposition

**TARGETED-REVISION — P1**, with one additional P2 correction.

Retain the revised expiring-permit design, actual transport boundaries, split cancellation signals and existing C2 resource-management structure.

The remaining changes should be narrowly scoped to:

1. Preventing confirmed preparation cancellation when CPU receipt custody remains unresolved.
2. Preserving the originating admission cause consistently across immediate and recovered empty-journal settlement.
3. Adding regression tests for both combined-fault sequences.

No broader lifecycle redesign, new controller, resource threshold adjustment or production exercise is warranted for this revision.