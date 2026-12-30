**TARGETED-REVISION** — Scope A, frozen `edb62a109b1d6c3f14302e2eeeebd85ef72d4380` against `39308f7e`.

Both prior P1 defects and the original P2 are addressed in their reported sequences. One new P2 recovery regression remains. No demonstrated P0 or P1.

### P2 — Interrupted definitive rollback can strand an unrecoverable intent

**File** `strata-lease-protocol.ts` → `acquire`, `recoverAcquire`, `archiveStoppedStrataEpoch`.

1. Acquisition persists the blocked handoff and acquire intent.
2. The adapter establishes definitive non-dispatch or receives the exact Hive `409 RESOURCE_BUSY` rejection.
3. The revised rollback restores `previousProof` **before** calling `clearIntent()`.
4. A restoration write failure, or termination after restoration but before intent removal, leaves a committed acquire intent.
5. Both callers and graphics admission remain blocked. `recoverAcquire` requires a matching live lease that cannot exist. Offline archival explicitly rejects the committed intent.

The new temporary-file exception cannot resolve this sequence. Even a recognized interrupted restoration temporary file coexists with the committed intent.

This is a recovery regression relative to R2’s cleanup ordering. It requires an additional storage failure or interruption, so P2 is appropriate. The conservative treatment of genuinely unknown POST outcomes remains correct.

**Smallest fix** — Once definitive nonacceptance is established under the common lock, durably clear the intent while the handoff remains blocked, then restore the previous proof. An interrupted restoration consequently leaves a blocked epoch eligible for authorized offline recovery. Alternatively, persist an explicit recoverable definitive-settlement state.

**Regression** — Inject restoration failure for both definitive outcomes. Verify online denial, successful authorized offline rotation, preservation of interrupted evidence and subsequent admission. Separately retain the test that an ambiguous POST with a committed intent prevents archival and replay.

### Prior R2 disposition

| Finding | Assessment |
|---|---|
| P1 pre-POST attestation failure | Fixed for ordinary operation. `io.acquire` retains the final attestation and marks its failure definitively unsent before entering transport. |
| P1 definitive Hive rejection followed by occupancy failure | Fixed. `acquire` processes definitive rejection before the fallible `findAcquired` read. |
| P2 interrupted journal writes | Fixed for the original case. Offline archival recognizes restricted temporary names, checks private regular-file identity and preserves incomplete bytes. Online admission continues to reject remnants. |

### Safety and operational boundary

Ambiguous acquisition outcomes still require exact live-lease reconciliation without replay. Lost FIFO acknowledgements retain `barrier-intent`. DELETE uncertainty requires authoritative absence before finalization. I found no newly demonstrated safety regression in those paths.

The supplied final acquisition attestation remains present. The runtime-contract and drain-barrier implementations are outside the supplied excerpts, so their internal invocation-binding guarantees cannot be independently verified here.

Coordinated legacy-writer migration, shared locking, trusted activation receipts and initial handoff establishment remain explicit production prerequisites. They are separate from the candidate recovery defect.

**Evidence** — Static review only. The reported R3c 185/185 suite and reproducible package do not establish production acceptance. R4 regression results remain unknown.