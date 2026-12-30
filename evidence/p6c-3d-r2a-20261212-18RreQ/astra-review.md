# ACCEPT — WAR-169 C3d-R2a

**C2 baseline** `75300398d02c1ee1dfb4eace9eca22d85a8bd9d5`  
**Previously reviewed R2** `f368caf2161299daee6a15d65f3f889d87fab55e`  
**Fixed candidate R2a** `d7213856e2c629769d042c7d01cc6cd39e2137f4`

Independent incremental static review of the supplied diff, current source and implementer test evidence. Both remaining findings are resolved within the specified scope. I identified no actionable P0, P1 or P2 regression introduced by this delta.

No tool calls, commands, file changes, external access or production operations were performed.

## 1. Previous findings

| Finding | Disposition | Assessment |
|---|---|---|
| P1 — CPU receipt preparation acknowledges cancellation despite unresolved lease custody | **RESOLVED** | Cancellation propagation now depends on proof settlement. Unresolved custody produces a pause and waiting-only cancellation response, including repeated cancellation without a task row. |
| P2 — Late cancellation overwrites an earlier memory refusal during reconciliation | **RESOLVED** | Both immediate and recovered empty-journal paths retain the originating recognized admission failure. |

## 2. P1 — CPU receipt preparation and lease custody

### Original failure sequence

**Locations**

- `packages/server/src/models/real-local-workflows.ts:96–170,188–205`
- `packages/server/src/models/local-workflows.ts:92–94,109–124`
- `packages/server/src/models/tasks.ts:162–218,410–437`
- `comfyui-gateway/src/hive-execution-gate.js:77–122,368–498`

The previous counterexample depended on `finish()` returning normally with an unresolved record after a heartbeat fault, allowing the original cancellation exception to escape preparation.

R2a correctly handles that behavior without changing the shared gate's existing contract.

I traced the revised failure sequence through the native preparation entry point.

1. `submitLocal()` creates the task-scoped cancellation controller and registers the opening before preparation.
2. `prepare()` reserves the preparation slot under the existing journal lock.
3. Real activation invokes `runCpuReceiptProof()` with the preparation signal.
4. The proof gate acquires the lease. A heartbeat fault persists `state="reconcile"`.
5. User cancellation interrupts pre-dispatch admission. The proof helper captures the original submission failure.
6. `finish()` retains the unresolved record.
7. The proof helper independently reads and validates the proof journal.
8. An eligible empty unresolved record transfers to the existing `recoverInFlight()` mechanism.
9. Failed recovery produces `MODEL_TASK_PAUSED`.
10. `prepare()` and `submitLocal()` preserve that pause because it does not match the task-scoped cancellation reason.
11. `cancel()` returns waiting-only.

The original erroneous 204 path is closed for the reviewed counterexample.

### Exact proof binding and recovery — PASS

`real-local-workflows.ts:110–121,140–169`

The helper validates the proof record against the locally generated execution identity before attempting recovery.

| Binding or condition | Static assessment |
|---|---|
| Exact proof run ID | Checked |
| Expected gateway owner | Checked |
| Configured base URL | Checked |
| Expected ComfyUI instance | Checked |
| Single-prompt budget | Checked |
| Free operation prohibited | Checked |
| No free intent | Checked |
| Attempts array and cardinality | Checked |
| Empty attempts before recovery | Required |
| Exactly one unresolved journal matching the proof | Required |
| Recovery result identity and released state | Checked |
| Durable released empty record after recovery | Re-read and checked |
| No remaining unresolved journal | Required |

Malformed or mismatched evidence conservatively produces a custody pause.

The helper also preserves the legitimate pre-acquisition cancellation case where no proof journal was created.

### Same-worker custody transfer — PASS

`real-local-workflows.ts:146–160`  
`hive-execution-gate.js:368–438,487–498`

The recovery sequence is correctly ordered.

```ts
await gate.suspendClosedRun();

const settled = await gate.recoverInFlight({
    signal: AbortSignal.timeout(5000),
    pollMs: 1000
});
```

The original callback has closed before the transfer. `suspendClosedRun()` stops the original timer and waits for an outstanding heartbeat to finish. Recovery then operates on the existing journal and lease identity.

The existing recovery implementation:

- Verifies lease ownership, GPU resource membership, validity and instance identity.
- Renews a verified valid lease during recovery.
- Handles authoritative absence following a recorded release intent.
- Preserves unresolved evidence on unsuccessful recovery.
- Does not acquire another lease or submit another prompt.

The independent recovery signal prevents the original user cancellation from immediately aborting reconciliation.

The five-second signal establishes a recovery budget. Independent provider calls and polling delays can extend elapsed wall time, consistent with the stated contract.

### Unresolved preparation and repeated cancellation — PASS

`local-workflows.ts:92–94`  
`tasks.ts:419–430`

The new no-row guard closes the second route through which the original defect could otherwise recur.

```ts
if (!row?.value && this.localWorkflows?.hasUnresolvedExecution?.())
    return "waiting-only" as const;
```

Once preparation has failed and the opening has been removed, a subsequent cancellation can encounter an absent task row. Previously, that request could fall through to the generic successful cancellation return.

R2a checks the durable journal first. Journal inspection failures also conservatively return unresolved.

This is intentionally conservative when an absent task cannot be associated with a particular unresolved proof. The behavior is appropriate for the existing shared journal and exclusive execution model.

The unresolved journal continues to block subsequent preparation through `LocalWorkflowExecutor.prepare()`.

### Confirmed empty settlement — PASS

Both normal cancellation and recoverable heartbeat failure retain a valid route to confirmed cancellation.

| Scenario | Expected result from reviewed code |
|---|---|
| Cancellation before proof acquisition | Confirmed cancellation when no journal exists and no unresolved work remains |
| Cancellation during memory wait, ordinary release succeeds | Confirmed cancellation following released empty proof |
| Transient heartbeat fault, recovery verifies and releases the lease | Confirmed cancellation following durable empty settlement |
| Expired or unverifiable lease | Waiting-only, custody pause and unresolved journal |
| Recovery cannot establish release | Waiting-only, custody pause and durable admission block |
| Repeated cancellation with no task row and unresolved journal | Waiting-only |

No unconditional DELETE, automatic lease replacement or prompt replay was introduced.

## 3. CPU proof after dispatch and normal receipt verification

**Locations**

- `real-local-workflows.ts:75–88,122–139,161–168,195–204`
- `comfy-client.js:187–225`
- `hive-execution-gate.js:167–197,219–241`

**Assessment — PASS.**

The extraction into `runCpuReceiptProof()` preserves the separation between pre-dispatch cancellation and proof transport.

```ts
const budget = AbortSignal.timeout(30000);

const ack = await client.submit(graph, {
    requestId: runId,
    signal: budget,
    preDispatchSignal: signal
        ? AbortSignal.any([signal, budget])
        : budget
});
```

The task-scoped cancellation signal participates in admission and final pre-dispatch checks. Once the proof POST begins, its transport retains the independent budget.

A late user cancellation therefore permits the original CPU proof to finish, establish its exact receipt and release its lease. The surrounding preparation can subsequently honor cancellation before generation begins.

The original successful receipt verification remains intact.

- Exact CPU-only graph and run-specific token.
- Expected prompt ID, client identity and receipt nonce.
- Request and accepted graph hashes.
- Exact terminal history hash and successful status.
- Expected output folder, filename and file contents.
- Released journal with release intent.
- Authoritative lease absence.
- No unresolved execution.
- Subsequent live admission verification before settings persistence.

The helper also rejects cancellation propagation from a failed proof containing a recorded attempt when the failure represents cancellation. An unresolved proof containing an attempt is excluded from the new empty-proof recovery branch.

I found no incremental path that turns an uncertain submitted proof into a confirmed cancellation.

## 4. P2 — Original admission cause precedence

**Locations**

- `local-workflows.ts:196–198,235–240,258–289`
- `tasks.ts:333–341,431–437`

**Assessment — RESOLVED.**

R2a replaces the memory-only variable with an originating admission cause.

```ts
if (error instanceof HiveMemoryAdmissionError)
    admissionCause = error;
else if (cancelledBeforeDispatch(cancellation?.signal, error))
    admissionCause = cancellation!.signal.reason;
```

The capture occurs inside the submission rejection handler, before gate cleanup can replace the exception.

Both settlement branches subsequently use the captured cause.

```ts
if (admissionCause) throw admissionCause;
```

The recovered empty-journal branch no longer derives the original business outcome from the current cancellation signal alone.

### Previous counterexample retraced

| Step | R2a behavior |
|---|---|
| Memory admission throws critical-pressure refusal | Original `HiveMemoryAdmissionError` retained |
| Release succeeds but acknowledgement is lost | Gate persists reconciliation state |
| User cancels during reconciliation | Task-scoped signal becomes aborted |
| Recovery confirms authoritative absence | Original journal becomes released |
| Executor confirms empty attempts and binding | Retained memory refusal is thrown |
| Task worker classifies the failure | Paused with memory-specific detail |
| Cancellation route checks the final task state | Waiting-only |

`cancelledBeforeDispatch()` requires identity with the cancellation reason or its direct cause. The retained memory refusal does not satisfy that condition merely because the signal has subsequently become aborted.

### Genuine cancellation remains distinguishable

| Original admission cause | Cleanup outcome | Business outcome |
|---|---|---|
| Memory refusal | Immediate confirmed release | Memory-specific pause |
| Memory refusal | Lost ACK followed by confirmed release | Memory-specific pause |
| Memory refusal followed by late cancellation | Confirmed recovery | Memory-specific pause |
| Genuine pre-dispatch cancellation | Immediate confirmed release | Cancelled |
| Genuine pre-dispatch cancellation | Lost ACK followed by confirmed release | Cancelled |
| Either recognized cause | Unresolved custody | Custody takes precedence |

The retained cause remains local to the executing worker. Existing cross-restart interruption semantics are unchanged.

## 5. Incremental regression assessment

| Invariant | Result |
|---|---|
| Native preparation receives task-scoped cancellation | Preserved |
| Unconfirmed CPU proof custody prevents successful cancellation | Fixed |
| Repeated cancellation without a task row remains conservative | Fixed |
| Recovery operates on the original proof identity | Preserved |
| Valid lease heartbeat during existing recovery | Preserved |
| Invalid or unknown lease cannot authorize release | Preserved |
| Unresolved journal blocks subsequent work | Preserved |
| Normal CPU receipt validation | Preserved |
| Late cancellation leaves dispatched proof transport intact | Preserved |
| Original memory refusal survives late cancellation | Fixed |
| Genuine original cancellation survives successful reconciliation | Preserved |
| No automatic prompt replay | Preserved |
| No additional resource controller | Preserved |

No changes to the previously accepted freshness, Tela, Strata or packaging mechanisms require reopening those reviews.

## 6. Implementer-executed regression evidence

The five added tests directly address the remaining findings and relevant neighboring behavior.

| Added test | Coverage assessment |
|---|---|
| CPU proof heartbeat failure and cancellation cannot acknowledge unconfirmed custody | Exercises the original P1 sequence through native preparation, including repeated cancellation, missing task row and blocked subsequent admission |
| Late cancellation during lost release ACK reconciliation preserves original memory pause | Exercises the original P2 sequence with deliberately held recovery |
| CPU proof cancellation without heartbeat fault | Establishes ordinary confirmed empty release |
| CPU proof cancellation after one heartbeat fault | Establishes successful same-worker recovery, renewed heartbeat and confirmed release |
| Actual CPU proof success preserves exact receipt after late cancellation | Exercises the extracted proof helper, real gate and client logic with mocked transport and provider |

The heartbeat-failure tests now exercise `runCpuReceiptProof()` through the native preparation fixture. This closes the coverage gap identified in the previous review.

The reported aggregate counts are internally consistent.

| Suite | Tests | Passed | Failed | Skipped |
|---|---:|---:|---:|---:|
| R2 matched baseline | 517 | 500 | 0 | 17 |
| R2a matched candidate | 522 | 505 | 0 | 17 |
| Additional preview suite | 5 | 5 | 0 | 0 |
| **R2a cumulative candidate** | **527** | **510** | **0** | **17** |

Additional implementer-reported evidence includes:

- Both original failures reproduced before correction.
- Five added regression tests passing.
- Three existing TypeScript diagnostics unchanged.
- Two independently built fixed-SHA packages with identical contents.
- Seven required exports present.
- Previous R2 manifest containing 78 verified entries.

These are **implementer-executed results**. My assessment is based on the supplied evidence and static source inspection. I did not independently execute the tests, inspect raw logs or reproduce the builds.

The successful CPU proof regression uses mocked HTTP transport and an injected provider. It establishes the reviewed control flow and receipt checks within that fixture. Real ComfyUI execution remains outside this review.

## 7. Residual limitations

The following remain acceptable within the explicitly defined scope.

- Unresolved or unverifiable custody may deliberately block subsequent work until reconciliation becomes possible.
- Preparation recovery has a five-second signal budget, with independent I/O potentially extending elapsed time.
- The no-row cancellation guard can conservatively return waiting-only for an unrelated missing task while another unresolved journal exists.
- Cross-restart business-cause retention remains unchanged.
- Seventeen optional tests remain skipped.
- The three existing TypeScript diagnostics remain outstanding.
- Real GPU execution, production deployment, external PI migration and C4 routing remain unverified by this review.

None establishes a new actionable defect in the supplied R2a delta.

## Final disposition

**ACCEPT — WAR-169 C3d-R2a, candidate `d7213856e2c629769d042c7d01cc6cd39e2137f4`.**

| Severity | Outstanding findings |
|---|---:|
| P0 | 0 |
| P1 | 0 |
| P2 | 0 |

Both previously requested corrections are satisfied. The candidate preserves the existing resource-management architecture and resolves the two combined-fault counterexamples without broadening execution authority.

No further targeted revision is required for this incremental review. This acceptance is limited to the supplied source delta and evidence. It does not constitute production authorization or real GPU runtime acceptance.