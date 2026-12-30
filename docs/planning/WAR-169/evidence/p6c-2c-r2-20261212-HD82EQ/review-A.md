**TARGETED-REVISION** — Scope A, frozen `39308f7` against `0d7064a`. Two P1 normal-usability defects and one P2 recovery defect. No demonstrated P0.

### P1 — A pre-POST failure can permanently block both callers

**Files:** `strata-lease-protocol.ts` → `acquire`, `recoverAcquire`, `archiveStoppedStrataEpoch`; `strata-real-io.ts` → `io.acquire`.

1. The protocol verifies the handoff and empty occupancy, writes `blocked` and persists the acquire intent.
2. `io.acquire` repeats `contract.identity()` before sending the Hive POST.
3. That verification fails transiently. No POST was sent.
4. `findAcquired` returns absent. The exception lacks `definitelyNotAcquired`, so the intent remains.
5. Subsequent acquisitions by either caller fail. Recovery requires a matching live lease that cannot exist. Offline rotation explicitly refuses the intent.

A transient attestation failure therefore requires intervention outside the supplied recovery API.

**Smallest fix:** Move the final attestation before durable intent creation, or explicitly classify failure of that pre-dispatch check as definitely unsent and restore the previous proof under lock. Preserve uncertainty for transport failures.

**Regression:** Fail only the second identity check, assert zero POSTs, no pending intent, restored handoff, and successful subsequent acquisition by the other caller.

### P1 — A definitive Hive rejection can become an unrecoverable acquire intent

**File:** `strata-lease-protocol.ts` → `acquire`.

1. Hive definitively rejects the POST with the reviewed `409 RESOURCE_BUSY`.
2. The unconditional `await findAcquired(r)` encounters a transient occupancy failure.
3. Execution exits before examining `definitelyNotAcquired`.
4. The persisted intent blocks both callers indefinitely, even after Hive becomes healthy. Recovery cannot find the rejected lease.

This can occur during ordinary contention followed by a brief Hive outage.

**Smallest fix:** Handle the definitive rejection before the fallible reconciliation read. Clear the intent and restore the previous proof under the common lock. Retain the existing conservative path for ambiguous POST outcomes.

**Regression:** Inject the exact rejection followed by an occupancy timeout. Verify durable cleanup, no duplicate POST, and successful acquisition after contention clears. Confirm an ambiguous timeout still retains its intent.

### P2 — Interrupted atomic writes obstruct offline recovery

**File:** `strata-lease-protocol.ts` → `privateWrite`, `verifiedHandoffLocked`, `archiveStoppedStrataEpoch`.

A process killed after creating a journal temporary file but before rename leaves `*.tmp`. Handoff verification rejects the unexpected entry, and offline rotation also rejects it. Even a fully stopped, independently verified epoch cannot be archived through the supplied API.

**Smallest fix:** Permit strictly recognized private temporary files to be preserved during authorized offline archival. Continue rejecting them during online admission and never interpret them as committed evidence.

**Regression:** Simulate an interrupted journal write, verify online denial, then verify successful offline archival with the temporary evidence preserved.

### Safety and deployment boundary

The independent expiry watchdog, guarded renewal publication, FIFO fencing, and absent dead-owner release-intent reconciliation address the previously identified paths in the supplied code. I found no additional demonstrated safety violation in those paths.

The running legacy PI writer remains a **production activation blocker** until coordinated migration, reviewed runtime attestation, shared locking and initial handoff establishment. These are explicit deployment prerequisites, separate from the candidate defects.

Static review only. The reported controlled tests do not establish production acceptance.