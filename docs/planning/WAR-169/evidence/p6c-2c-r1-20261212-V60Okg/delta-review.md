**TARGETED-REVISION** — one remaining expiry race. Dead-owner reconciliation passes.

### P1 — Late renewal can still publish after confirmed expiry

**Evidence:** `strata-lease-protocol.ts` → `renew()` and `strata-lifecycle.ts` → `startHeartbeat()`.

The protocol checks the cancellation signal before persisting renewed recovery evidence and the Hook receipt. However, the independent deadline relies on timer delivery. If the final occupancy response completes after the original confirmed expiry while the deadline callback is delayed, the signal can still be un-aborted.

`renew()` then accepts the newly extended Hive expiry and writes both records. Lifecycle subsequently detects `now() >= confirmedExpiry` and faults execution, but the renewed Hook receipt is already published.

The existing late-renewal test releases its stalled response **after observing cancellation**, leaving this ordering uncovered.

**Minimal change:** Enforce the original confirmed expiry inside `renew()` under the writer lock, immediately before persistence. Recheck before publishing the Hook receipt if the synchronous journal write crosses the deadline. Preserve the lifecycle watchdog and post-renewal guard.

**Regression test:** Inject a controllable clock. Advance it beyond the original expiry during the final occupancy read while returning an extended, identity-matching lease, before the watchdog callback runs. Assert renewal rejection, unchanged receipt and recovery expiry, and no execution revival.

### PASS — Remaining reviewed paths

- `strata-real-io.ts` propagates cooperative cancellation through both occupancy reads and heartbeat, retaining existing request deadlines.
- `withStrataLeaseLock()` awaits actual renewal settlement before releasing flock. No detached writer race was introduced.
- `reconcileAbsentReleaseIntents()` validates caller and journal identity, repeats owner-death and exact-ID absence checks, and fails closed on unknown occupancy.
- `finalizeReleased()` preserves foreign receipts through exact lease-ID and owner matching. Reconciliation issues neither DELETE nor unload.
- Execution cancellation remains distinct from terminal GPU proof. Activated cleanup still requires the existing fence/barrier and terminal evidence.

Static review only, based on the supplied delta against `647b2d5`. Reported 87/87 tests and unchanged TypeScript diagnostics were not independently rerun. No live GPU testing, production activation, or whole-C2 certification.