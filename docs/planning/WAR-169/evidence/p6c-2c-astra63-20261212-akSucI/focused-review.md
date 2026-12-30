## Independent review — `647b2d50200bd9ed78f52b534859339c268adcee`

**Two P1 defects found** in the supplied resource gate, lease protocol and FIFO unload implementation. Both have reproducible failure paths without requiring a malicious caller or a broken Hive exclusivity contract.

### P1-1 — A stalled heartbeat can allow inference to continue beyond lease expiry

**Source** — `strata-lifecycle.ts`, `createStrataExecutionGate()`, particularly `startHeartbeat()` and `executeRun()`.

The gate verifies lease validity immediately before invoking `execute(combined)`. During execution, it relies on heartbeat failure to abort the run. There is no independent deadline enforcing the last confirmed lease expiration.

The interval callback skips renewal whenever `renewing` is pending. Neither `protocol.renew()` nor the underlying `occupancy()` and `heartbeat()` interfaces guarantee bounded completion. The flock acquisition timeout only bounds waiting to acquire the lock.

**Reproduction**

1. Canvas acquires a valid lease with a 60-second TTL and a 10-second heartbeat interval.
2. Start a long-running inference that correctly observes its abort signal.
3. Make the first renewal's occupancy request remain pending indefinitely.
4. Advance beyond 60 seconds. Every subsequent interval skips renewal because `renewing` remains pending.
5. Hive expires the lease and can grant GPU ownership to another consumer. Canvas inference still has an unaborted signal and can continue using the GPU.

The shared filesystem lock cannot prevent Hive from expiring a lease or granting another consumer access.

**Smallest fix**

Maintain an expiration watchdog alongside the existing heartbeat timer. Arm it from the authoritative expiration returned by acquisition or recovery, and reschedule it only after confirmed renewal. On expiration, mark the gate faulted and abort active execution. Clear it when custody ends. Ensure a delayed renewal cannot silently clear an expiration fault.

Bound the renewal I/O as well, so a hung renewal cannot indefinitely retain the writer lock or block cleanup through `stopHeartbeat()`.

**Test**

Use fake time and a deferred renewal promise. Start an abort-aware inference, advance past the last confirmed expiration, and assert that execution receives cancellation, the gate faults, and subsequent execution is rejected. Resolve the delayed heartbeat afterward and verify that it does not restore execution authority. Include a successful renewal case proving the watchdog moves to the new deadline.

### P1-2 — Successful DELETE followed by a crash can permanently block normal stale recovery

**Source** — `strata-lifecycle.ts`, `recoverStaleStrataLeases()`; `strata-lease-protocol.ts`, `release()` and `verifiedHandoffLocked()`.

The release protocol correctly supports reconciling an absent lease when its identity is known. Startup stale recovery discovers candidates through pending acquisition intents and Hive's current lease list. It never discovers outstanding release records solely from the durable journal.

**Reproduction**

1. PI acquires a lease, completes the FIFO barrier, and writes the verified `unloaded` handoff proof.
2. `release()` durably saves `release-intent`.
3. Hive successfully processes DELETE.
4. Kill PI before `save(l,"released")`. This also models a lost DELETE acknowledgement followed by process termination.
5. Restart PI and invoke `recoverStaleStrataLeases()`.
6. There is no pending acquisition and Hive reports no GPU lease. Recovery returns zero.
7. Both callers subsequently fail `verifiedHandoffLocked()` because the old journal entry remains `release-intent`.

Repeated normal recovery cannot resolve this state. The existing offline epoch rotation offers an administrative escape, but requires stopping the runtime for an outcome the protocol already knows how to reconcile safely.

**Smallest fix**

Expose a narrow protocol operation that enumerates validated, caller-owned `release-intent` recovery records under the existing writer lock. Have stale recovery process dead-owner candidates through the existing `release()` reconciliation path, including when Hive no longer lists them.

Preserve the existing identity checks and foreign-pointer protection. Do not broaden this recovery path to ambiguous acquisition or FIFO barrier intents.

**Test**

Inject a crash immediately after Hive commits DELETE and before the local `released` write. Recreate the gate and protocol with a dead original process identity, then run stale recovery against empty Hive occupancy. Assert that the journal becomes `released`, no second DELETE or unload occurs, and the verified handoff passes. Repeat with a foreign live lease and confirm its receipt and ownership remain untouched.

### Conservative behavior that I would retain

- **Lost acquisition ACK:** Exact identity reconciliation and refusal to retry an absent but potentially delayed POST are appropriate.
- **Lost FIFO ACK:** Retaining `barrier-intent` and refusing to infer completion from idle health is intentional protection against a delayed unload.
- **Concurrent renewal and release:** The shared flock, recovery-phase checks, fenced receipt handling and awaited renewal shutdown provide meaningful serialization. I found no separate P1 race in those transitions.
- **Stale ownership:** Refusing automatic unloading of an already loaded model belonging to a dead process is defensible without stronger attribution evidence.

Both fixes fit the existing gate and protocol. Neither requires another controller.

This is a static review of the three supplied files only. It does not certify deployment readiness, adapter behavior, or the complete release.