**TARGETED-REVISION** — Scope C, frozen `39308f7e`. Three P1 findings and one P2. No demonstrated P0.

### P1 — Socket-idle PI can prevent activation and subsequent Canvas use

`strata-runtime-contract.ts` — `realStrataRuntimeIO.fields()`, `piLaunch()`.

`systemctl show` omits empty properties by default. An inactive socket-activated service can have empty `ControlGroup` and `InvocationID`. `fields()` requires every requested property to appear, so it can reject the observation before `piLaunch()` reaches its explicitly supported stopped branch.

Sequence: PI exits normally → socket remains listening → Canvas verifies identity or deployment initializes handoff → missing properties cause rejection. PI's intended idle state becomes an availability failure.

**Fix:** Add `--all` to the property query, retaining strict field validation. Regression-test actual systemctl-shaped inactive output, followed by a fresh running PI incarnation and another idle exit.

### P1 — Coordinated PI shutdown can prevent its own cleanup

`server.mjs` — `shutdown()`; `strata-runtime-contract.ts` — `piLaunch()`; `strata-real-io.ts` — drain identity wiring.

Sequence: PI owns a resident lease → systemd stops the service, entering `deactivating`, or the socket is stopped first → SIGTERM invokes `shutdown()` → `caller.unload()` requires a drain identity → `piLaunch()` rejects the service/socket state. Cleanup fails before terminal proof, leaving custody unresolved. The README's socket-first cutover exposes this conflict if applied while an activated PI owns a lease.

**Fix:** Explicitly require successful owned unload and authoritative release verification while the service and socket are still active, before stopping either. For ordinary systemd stops, provide an equivalent pre-stop quiescence procedure or narrowly verified cleanup-only path. Preserve admission denial during shutdown.

**Regression:** Simulate resident PI shutdown with both service deactivation and socket-first stopping. Verify successful pre-stop release or durable refusal without claiming clean shutdown.

### P1 — A pre-POST contract failure permanently blocks ordinary acquisition

`strata-lease-protocol.ts` — `acquire()`; `strata-real-io.ts` — `io.acquire()`.

Sequence: initial identity verification succeeds → handoff becomes blocked and acquire intent is persisted → redundant `contract.identity()` fails, for example during PI restart → no Hive POST occurs → occupancy finds nothing → intent remains. Both callers and graphics handoff are blocked. `recoverAcquire()` cannot reconcile absence, and offline archival expressly rejects pending intents.

**Fix:** Distinguish proven pre-dispatch failure from uncertain POST delivery. Restore prior proof and clear intent under the lock only for the former, or eliminate the redundant verification if the existing locked check suffices.

**Regression:** Fail the second identity check, assert zero POSTs and subsequent successful acquisition. Preserve blocking for genuine lost POST responses.

### P2 — Release SHA validation can be bypassed

`build-gate.sh` — initial revision validation.

The regex is the left operand of `&&`. Bash `set -e` does not terminate on its failure there. A symbolic revision such as `HEAD` can therefore reach `git archive`, undermining the frozen-release requirement.

**Fix:** Use separate mandatory checks or an explicit rejection branch. Test `HEAD`, abbreviated SHA, branch names and the reviewed full SHA.

### Deployment boundary

The disabled Canvas execution path, independently authorized receipt issuance, immutable artifact verification, coordinated legacy shutdown and offline recovery authority remain explicit deployment prerequisites. The supplied files do not establish their production completion. The controlled test counts do not resolve the systemd integration findings.

**No production acceptance or activation recommendation.**