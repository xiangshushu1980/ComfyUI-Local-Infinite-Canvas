# TARGETED-REVISION — WAR-169 C2c-R2

Frozen `39308f7`. **Four P1, three P2, one deployment prerequisite, one rejected P1.** No demonstrated P0. The candidate needs focused corrections before acceptance. Preserve native PI socket activation and the existing shared-lease architecture. No new controller.

## P1 — Required revisions

1. **Tela invocation ownership — accept B.** `tela-lifecycle.ts:115–128,152–155,169–193` sets `started` before even exclusive log creation. Cleanup can stop a foreign unit after failed launch. Listener/cgroup membership establishes association with the current unit, while the GPU lease establishes resource authority. Neither establishes ownership of that invocation. Bind launch to a unique observable run identity and verified invocation. Revalidate before render and stop. Test failed pre-launch, duplicate unit, replacement and successful launch with lost ACK. Never stop a foreign invocation or declare uncertain cleanup complete.

2. **Strata pre-POST failure — accept A/C once.** `strata-lease-protocol.ts:183–190,210–216` and `strata-real-io.ts:50–54` establish the stranded-intent sequence. Preserve final attestation and classify its failure before POST as definitively unsent. Restore prior handoff and clear intent under lock. Test second-attestation failure, zero POSTs and successful acquisition by the other caller.

3. **Definitive Hive rejection — accept A.** Protocol lines 190–196 perform fallible reconciliation before handling the exact `409 RESOURCE_BUSY` classification from real IO line 27. Process authoritative nonacceptance before that read, sharing the preceding rollback path. Test rejection followed by occupancy outage. For both acquisition fixes, retain intent on ambiguous transport failure, absent occupancy or interrupted dispatch. Never replay an uncertain POST.

4. **Comfy unsent prompt — accept B.** `hive-execution-gate.js:155–163,300–303` converts a failed final verification into an attempt requiring impossible terminal history. Durably remove or explicitly settle the proven-unsent attempt before ordinary verified cleanup. Test zero sends, eventual release and readmission. Preserve conservative recovery after crashes or lost submission ACKs.

The Comfy submission and Tela ownership weaknesses remain C2-relevant even if inherited from earlier implementations. They directly affect shared-GPU availability and service isolation. The excerpts alone cannot establish their introduction commit.

## P2 — Required hardening

5. **Interrupted journal writes — accept A.** Protocol lines 369–372 and 432–440 reject temporary remnants online and offline. Permit only strictly recognized, private, regular temporary files during authorized offline archival. Preserve them without parsing as committed evidence. Test partial writes, hostile entries and continued rejection of committed acquire intents.

6. **Tela occupancy validation — accept B.** Lines 198–214 permit malformed resource members and mismatched map identities. Apply strict validation consistently. Test `[null]`, missing resources and mismatched IDs. Deny admission or report unavailable.

7. **Frozen SHA enforcement — accept C.** `build-gate.sh:7` exempts failed left-hand `&&` validation from `errexit`. Require both checks independently before output creation. Reject symbolic, abbreviated and nonexistent revisions. Accept the exact reviewed full commit.

## Deployment prerequisite and rejected finding

8. **PI shutdown — defer C as an explicit operational prerequisite.** Runtime lines 104–112 reject deactivation and stopped sockets during drain. Correct README cutover and rollback ordering. Quiesce ingress, complete owned unload and verify release while both units remain active, then stop socket before service. Test resident pre-stop release and unexpected SIGTERM with durable refusal. This ordering does not establish automatic recovery. Preserve shutdown admission denial.

9. **Inactive PI property omission — reject C’s demonstrated P1 classification.** Observed systemd 255 returned empty properties identically with and without `--all`. The observed not-found Tela unit is not a loaded, socket-triggered idle PI service. `fields()` accepts present empty values. Add `--all` defensively and test loaded idle → running → idle with strict trigger validation.

**Acceptance boundary:** Rerun controlled regressions against the reported 164-test suite, retaining prior 104-test coverage. Static review only. Production remains legacy, disabled from candidate activation, and separately gated by coordinated migration, trusted receipts, immutable artifacts and verified initial handoff. No production acceptance.