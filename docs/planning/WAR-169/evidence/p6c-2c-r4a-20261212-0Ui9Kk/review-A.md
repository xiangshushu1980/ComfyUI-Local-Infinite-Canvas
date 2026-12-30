# ACCEPT — WAR-169 R4a

Frozen `75300398d02c1ee1dfb4eace9eca22d85a8bd9d5`  
Compared with `edb62a109b1d6c3f14302e2eeeebd85ef72d4380`

**All three R4 findings are closed. The PI assertion is strengthened correctly. No concrete new P0/P1/P2 identified in the supplied delta.**

## P1 — Comfy unsent prompt stranding — CLOSED

`hive-execution-gate.js` — `submit()`

The initial `persist(r)` now shares the pre-dispatch settlement handler with verification and payload construction.

- Failure before rename leaves the previous journal intact. Settlement removes the new attempt and persists the corrected record.
- Failure after rename may leave a visible intent. Settlement replaces it with the corrected durable record.
- Earlier terminal receipts survive both sequences. Normal cleanup still requires verified double-idle, release intent, lease verification, release and confirmed absence.
- If settlement itself fails, the attempt is restored in memory and custody enters `reconcile`.

`send(payload)` remains entirely outside the settlement handler. Synchronous throws, rejected promises, invalid acknowledgements and post-send persistence failures retain uncertainty. Recovery still requires exact execution evidence.

The four regression combinations cover both rename boundaries with and without preceding receipts, including subsequent admission.

## P2 — Strata interrupted rollback — CLOSED

`strata-lease-protocol.ts` — `acquire()`

The exact ordering under the common writer flock is correct:

1. Validate admission, capture previous proof, durably block handoff and persist acquisition intent.
2. Invoke the trusted adapter once.
3. Establish definitive nonacceptance through failed final pre-transport attestation or exact Hive `409 RESOURCE_BUSY`.
4. Revalidate lock identity.
5. Unlink the intent and fsync the journal directory.
6. Revalidate lock identity.
7. Restore previous proof if present, then propagate the acquisition error.

Clearance failure prevents restoration. Interruption after durable clearance and before restoration leaves a blocked epoch eligible for authorized offline rotation. Restoration failure before rename produces the same recoverable state. A failure after restoration rename can leave the previous valid proof visible, which is safe because nonacceptance and durable clearance already preceded restoration.

Timeout, lost acknowledgement, malformed response, unrelated rejection and empty occupancy gain no rollback authority. Exact-identity reconciliation, committed-intent archival refusal and no replay remain intact.

The regression tests exercise both definitive outcomes and failed clearance. The restoration fault demonstrates the relevant interrupted state without requiring an actual process crash.

## P2 — Tela authenticated readiness — CLOSED

`ready()` → `health()` → `json()` now executes:

`authHeaders()` → `assertListener()` → abort check → HTTP request.

The successful readiness path retains its post-response ownership check. Replacement during key loading results in zero HTTP requests and refuses foreign shutdown.

The remaining OS-level interval between verification and connection is an unchanged constraint.

## PI assertion — SATISFIED

A freshly constructed protocol must retrieve an existing, identity-validated recovery record in `held`, `draining` or `barrier-intent`. Missing evidence can no longer satisfy the assertion. Live custody, denied graphics handoff and absence of unload/DELETE remain covered.

## Acceptance boundary

Reported evidence includes five expected old-implementation failures and **83/83 targeted passes**. R4’s 307 passes and 17 conditional skips remain historical baseline evidence. Full R4a regression is pending.

Coordinated writer migration, trusted activation, initial handoff, ordered PI shutdown and real runtime/GPU verification remain deployment prerequisites.

**No corrective delta or new Controller warranted. Static incremental acceptance only. No production acceptance.**