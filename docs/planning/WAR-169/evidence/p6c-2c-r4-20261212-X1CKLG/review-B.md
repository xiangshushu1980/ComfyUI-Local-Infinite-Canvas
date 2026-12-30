# TARGETED-REVISION — WAR-169 C2c-R4, scope B

Frozen `edb62a109b1d6c3f14302e2eeeebd85ef72d4380`. **One P1 and one P2 remain. No demonstrated P0.**

## P1 — Failed intent persistence can still strand an unsent Comfy prompt

**`hive-execution-gate.js` — `submit()`, `finish()`, `recoverInFlight()`**

The R2 final-verification failure is fixed, but an adjacent pre-dispatch failure reaches the same permanent blockage.

1. `submit()` executes `r.record.attempts.push(attempt);persist(r)` outside the new settlement handler.
2. That journal write throws transiently. `send()` has never been invoked.
3. The outer `finally` clears `inFlight`, leaving the in-memory attempt in `intent`.
4. `finish()` observes the nonterminal attempt, sets `reconcile` and successfully persists it after storage recovers.
5. Recovery renews the valid lease while awaiting an impossible receipt.

This also occurs if the initial write fails before creating the committed journal entry. `finish()` subsequently manufactures durable uncertainty about a definitively unsent prompt.

**Smallest fix:** Include the initial intent persistence in the pre-dispatch settlement handler. Remove the current attempt and durably persist the resulting record before ordinary cleanup. Preserve conservative custody if settlement itself fails.

**Regression:** Inject a one-shot journal failure specifically during initial prompt-intent persistence. Assert zero sends, no surviving unsent attempt, verified release and subsequent admission. Cover failure both before and after rename.

This is a residual R2 defect, not a demonstrated R4 introduction.

## P2 — Tela authenticated health request bypasses final invocation verification

**`tela-lifecycle.ts` — `realTelaLifecycle().ready()`; `tela-protocol.ts` — `health()`, `json()`**

1. `ready()` validates the invocation and listener.
2. `health()` calls `json()` without an identity callback.
3. `json()` asynchronously reads the API key.
4. A replacement listener can receive the authenticated health request during that interval.
5. The subsequent `assertListener()` can detect replacement only after transmission.

R4 correctly installs the final guard for submission, polling, content download and deletion. The authenticated readiness request remains uncovered. This is a residual isolation gap, with no demonstrated foreign compute dispatch through this path.

**Smallest fix:** Accept an optional `beforeRequest` in `health()` and forward it to `json()`. Supply `assertListener` from `ready()`.

**Regression:** Replace the invocation between the initial readiness check and authenticated request dispatch. Assert zero HTTP requests.

## R2 disposition

| Finding | Assessment |
|---|---|
| Comfy final verification failure | Fixed for the reported sequence. Adjacent persistence failure remains. |
| Tela invocation ownership | Fixed for pre-dispatch failures, duplicate units, observed replacements and matching lost-ACK cleanup. |
| Tela malformed occupancy | Fixed. Shared validation rejects malformed resource arrays and mismatched map identities. |

Unknown launch ACK without matching invocation correctly prevents release and replay. The retained marker also prevents subsequent launches through that lifecycle object. This is intentional conservative refusal requiring reconciliation, not grounds for automatically clearing ownership. Normal confirmed stop resets both identity fields.

The protocol’s final request callbacks and post-lease stop identity check materially improve replacement protection. They do not establish atomic systemd or listener ownership across external dispatch.

## Acceptance boundary

Coordinated legacy cutover, trusted activation and handoff evidence, and real listener/GPU/receipt verification remain deployment prerequisites. No new controller is warranted.

Static review only. The reported R3c 185/185 and reproducible package do not establish R4 regression results or deployment readiness. No commands, tests, writes, delegation or GPU operations performed.