**TARGETED-REVISION — WAR-169 C2c-R2, scope B**

Two P1 findings warrant correction before coordinated deployment.

### P1 — Unsent prompt can permanently block graphics execution

**`comfyui-gateway/src/hive-execution-gate.js` — `submit()`, `recoverInFlight()`**

1. GPU admission and lease verification succeed.
2. `submit()` persists the prompt intent.
3. The final `verify()` fails transiently before `send()` is called.
4. The catch block records `unknown` and enters reconciliation.
5. Recovery renews the valid lease while waiting for an exact queue/history receipt that cannot exist.

A transient Hive or instance lookup failure can therefore indefinitely block both graphics and PI through exclusive lease retention.

**Smallest fix:** Distinguish a known pre-dispatch verification failure from an ambiguous send. Durably remove or explicitly settle the unsent attempt before entering normal cleanup. Preserve conservative recovery for crashes after durable intent and ambiguous dispatches.

**Regression:** Fail only the final verification after intent persistence, restore the provider, assert zero sends, successful reconciliation/release and subsequent admission.

### P1 — Tela cleanup can stop an invocation it never launched

**`packages/server/src/models/tela-lifecycle.ts` — `createTelaDriver()`, `realTelaLifecycle().start()` and `.stop()`**

1. The driver passes `ensureNoTela()` and graphics admission.
2. Another Tela invocation appears before launch.
3. The driver sets `started=true` before `start()` performs its exclusive log creation, lease callback and `systemd-run`.
4. Log creation fails or systemd rejects the duplicate unit.
5. `finally` invokes `stop()`, which checks the lease and unit state but never establishes that this run owns the invocation.

The existing lease proves resource authority, not ownership of that particular service. The same weakness permits rendering against or stopping a replacement invocation after startup.

**Smallest fix:** Bind the launched unit to a per-run identity observable through systemd, including ambiguous launch responses. Require that identity before render and stop. Distinguish failures known to precede launch dispatch. Retain uncertainty when ownership cannot be established.

**Regression:** Inject a foreign invocation before failed launch and replace an owned invocation before render/cleanup. Assert no foreign render or stop. Preserve cleanup after a lost successful launch response.

### P2 — Inconsistent occupancy validation

**`tela-lifecycle.ts` — `verifyExclusiveGraphicsLease()`, `readHiveGpuOccupancy()`**

Unlike `hive-service-provider.js`, Tela accepts other lease entries without validating map-key/ID correspondence or string-only resource arrays. For example, an entry with `resources:[null]` can be classified as unrelated, allowing admission despite malformed occupancy.

Reuse the strict occupancy validation predicate and return unavailable or deny on malformed entries. Add malformed-resource and mismatched-key fixtures.

### Deployment boundary

The supplied code correctly separates new-compute admission from receipt reconciliation and cleanup. Running Strata requires explicit transition evidence by default. Receipt verification and scoped cancellation also default to denial. I found no automatic Strata activation in the supplied factories.

Coordinated legacy PI cutover, trusted invocation-bound activation and handoff evidence, and real GPU/listener/receipt validation remain deployment prerequisites. The reported controlled tests do not establish those conditions.

**No P0 identified. No production acceptance.** Static review limited to the supplied scope at `39308f7e`; no commands or tests executed.