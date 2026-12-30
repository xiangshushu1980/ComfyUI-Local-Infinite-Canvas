# UNKNOWN — Scope C, frozen `edb62a109b1d6c3f14302e2eeeebd85ef72d4380`

**No newly demonstrated P0/P1/P2 in the supplied implementation delta.** The runtime and packaging corrections are satisfactory on static inspection. The acquisition corrections lack their implementation in the supplied material, preventing independent closure of the remaining P1.

## R2 findings

| Finding | Assessment |
|---|---|
| P1 pre-POST acquisition failure | **Unverified** |
| P1 definitive Hive rejection | **Unverified** |
| P2 frozen SHA enforcement | **Fixed** |
| PI shutdown ordering | **Addressed as deployment prerequisite** |
| Inactive PI properties | **Defensive hardening complete** |

### P1 — Acquisition rollback remains unverified

`strata-real-io.test.ts` adds appropriate regressions for both previously identified sequences.

- Second attestation fails → zero Hive POSTs → pending intent cleared → handoff restored → other caller acquires successfully.
- Exact `409 RESOURCE_BUSY` → occupancy becomes unavailable → intent cleared → handoff restored → subsequent acquisition succeeds.

However, neither `strata-lease-protocol.ts::acquire()` nor `strata-real-io.ts::io.acquire()` is supplied in the implementation delta or source excerpts.

Consequently, I cannot establish that final attestation remains immediately before dispatch, rollback occurs under the lock, or the definitive-unsent classification excludes ambiguous transport and response failures.

**Smallest closure:** Supply those implementations and the corresponding `recoverAcquire()` path. Verify lost ACK after Hive acceptance, interrupted dispatch and empty occupancy retain unresolved custody without replay. This is an evidence gap, not a newly demonstrated defect.

### P2 — Frozen SHA enforcement fixed

`build-gate.sh` now independently rejects invalid revision syntax and requires `git rev-parse --verify "$rev^{commit}"` to equal the supplied full SHA before creating output.

The previous `errexit` exemption is eliminated. Symbolic, abbreviated and nonexistent revisions cannot reach packaging through the identified bypass.

### PI normal operation and shutdown

`realStrataRuntimeIO.fields()` now requests `--all` and rejects missing, duplicate and unexpected properties. `piLaunch()` retains socket-trigger validation, running-instance binding and repeated observations. The supplied fixture exercises idle → running → idle and invalid states. This addresses the requested defensive hardening without reinstating the rejected R2 P1.

The README now correctly requires ingress quiescence, owned unload, terminal evidence and authoritative release before stopping either PI unit. Rollback follows the same ordering.

`server.mjs::shutdown()` continues to deny admission, abort work, await pending requests and report failed cleanup through a nonzero exit status. Unexpected deactivation remains a recovery condition. This is consistent with the accepted coordinated-deployment constraint.

**Regression improvement:** The unexpected-deactivation test uses `(await p.protocol.recovery(l))?.phase !== "released"`, which also passes when the recovery record is absent. Assert record existence and its expected unresolved phase, preferably after reopening resources. This would substantiate the claimed durable custody.

## Acceptance boundary

The reported R3c 185/185 suite and reproducible package are supporting evidence. R4 results remain unknown. The supplied tests do not establish real systemd shutdown behavior, production recovery or deployment readiness.

**Scope C cannot independently ACCEPT until the acquisition implementation is available for inspection.** No production activation or GPU authorization is implied.