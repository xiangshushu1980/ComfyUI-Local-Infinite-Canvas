# TARGETED-REVISION — WAR-169 C2c-R4

Frozen `edb62a109b1d6c3f14302e2eeeebd85ef72d4380`

**One P1 and two P2 findings remain. No demonstrated P0.** The supplied acquisition implementation resolves C’s evidence gap.

## P1 — Comfy can permanently strand a definitively unsent prompt

**`hive-execution-gate.js` — `submit()`, `finish()`, `recoverInFlight()`**

B’s finding is confirmed. Initial intent persistence occurs outside the pre-dispatch settlement handler. A transient write failure leaves the in-memory attempt in `intent`. `finish()` can subsequently persist it as unresolved, although `send()` was never invoked. Recovery can indefinitely renew the lease awaiting impossible execution evidence.

**Smallest correction:** Move the initial `persist(r)` inside the existing pre-dispatch `try`, leaving the attempt insertion immediately before it. On failure, remove only that attempt and durably persist the corrected record before normal verified cleanup. Preserve earlier receipts and conservative custody if settlement fails.

Keep `send()` entirely outside this handler. An exception after entering transport must never authorize removal of the attempt.

**Regression:** Inject one-shot failures before and after rename. Verify zero sends, preserved earlier receipts, verified release and subsequent admission.

## P2 — Interrupted Strata rollback can permanently strand acquisition

**`strata-lease-protocol.ts` — `acquire()`, `recoverAcquire()`, `archiveStoppedStrataEpoch()`**

A’s finding is confirmed. Restoring `previousProof` before clearing the committed intent creates an unrecoverable intermediate state if restoration fails or execution stops before clearing. No matching lease can exist, and offline archival correctly refuses committed acquisition intents.

**Smallest safe ordering**, entirely under the existing common writer lock:

1. Establish definitive nonacceptance through the trusted adapter.
2. Revalidate the lock and retain the durable blocked handoff.
3. Execute `clearIntent()` including journal-directory fsync.
4. Only after successful clearance, revalidate the lock and restore `previousProof` if present.
5. Propagate the original acquisition failure.

An interruption after durable clearance leaves a blocked epoch eligible for authorized offline rotation. If clearance fails, do not restore the proof. An interruption before durable clearance retains conservative uncertainty.

**Never apply this ordering to ambiguous POST outcomes.** Timeout, lost acknowledgement, malformed response and empty occupancy cannot establish nonacceptance. Preserve exact-identity reconciliation, archival refusal and no replay.

**Regression:** Exercise both definitive outcomes with restoration failure and interruption after durable clearance. Verify online denial, authorized offline recovery and continued refusal for ambiguous POSTs.

## P2 — Tela authenticated readiness lacks final invocation verification

**`tela-lifecycle.ts` — `ready()`; `tela-protocol.ts` — `health()`**

B’s finding is confirmed. Asynchronous API-key loading separates listener verification from authenticated dispatch. A replacement listener can receive credentials before the subsequent ownership check.

**Smallest correction:** Forward an optional `beforeRequest` through `health()` to `json()` and supply `assertListener` from `ready()`. Retain the post-response check. Test replacement during key loading with zero HTTP requests.

## Closed findings and acceptance boundary

The exact acquisition code confirms final pre-transport attestation and definitive Hive `409 RESOURCE_BUSY` handling before occupancy lookup. Both previous acquisition P1 sequences are fixed. The original temporary-journal recovery issue, frozen-SHA enforcement and reported PI hardening are addressed.

C’s stronger durable-custody assertion is a coverage improvement. Coordinated writer migration, trusted activation, initial handoff, ordered PI shutdown and real runtime/GPU verification remain deployment prerequisites. No new controller is warranted.

Reported R4 evidence supports the candidate baseline: 104 original, 185 resource and 18 supplementary passes, 17 existing conditional skips, zero failures, unchanged test names and three existing TypeScript diagnostics, identical fixed-SHA package.

**Static review only. Production remains untouched and unaccepted.**