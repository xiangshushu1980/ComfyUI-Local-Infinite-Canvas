# WAR-169 P6c-C4e-R4 — integrated regression and independent re-review
Date 2026-12-12 CST. Decision: REGRESSION PASS / INDEPENDENT REVIEW TARGETED REVISION / NO MERGE.

## Fixed subject and evidence
Prerequisite R3 completed on this turn. Candidate fce0e36b2ff8463a31c8cac5d6ce1d84280c3a26; tree faf08c312bc5e83fb679c403f9e058c50078f7f7; main remains d7213856e2c629769d042c7d01cc6cd39e2137f4. Candidate and main clean before custody. Evidence: evidence/p6c-4e-r4-20261212-JiCvKl/SHA256SUMS (121 entries verified), SHA256 58573e9e0cdf0f65c60e41aeb678b965f6d8dfc6220e3bb6d7baa2dfdcf7bf22.
Normal regression: 904 total, 887 pass, 17 original conditional skips, 0 fail/cancel. All 843 original pass names retained, +44 (R1a2, R1b20, R2 18, R3 4). Browser 21/21. Web/plugin builds pass; deterministic gate dual-build match. Typecheck retains 3 server and 22 Workbench historical diagnostics; no additions; plugin clean. No claims of full typecheck clean.
Astra Medium independent read-only review: 331s, exit0, 219046 input tokens (9472 cached), 11309 output (277 reasoning). Raw report astra-review.md SHA256 394c88e5a7f79399746048a88c9f3ff7c61cea9d020dace2d9dd6b9b96697ffa; comparison.json SHA256 68008d33c1c42c978bdba23d085502bbec1e35e6dee7764cf2dd83e7fc46457a. Original 10 issues: 6 FIXED, 4 PARTIAL, 0 OPEN. Current 8 findings (4 P1, 4 P2, 0 P0). No architecture redesign recommended. PASS from normal regression does not override findings.

## Findings and independent confirmation
| ID | Severity | Failure mode | Confirmation |
|---|---|---|---|
| F1 | P1 | Valid JSON with truncated journal change list can silently discard history and related replacements. | Runtime isolated fixture (synthetic corruption after SIGKILL at durable point 0); not evidence that an ordinary crash naturally creates this corruption. |
| F2 | P1 | Acknowledged load contradicted by subsequent health, or lost resident observation followed by admission failure, can lead to an unauthorized cleanup unload/release. | Two mock HTTP/gate counterexamples reproduced, no GPU. |
| F3 | P1 | First D7 T0 automatic main spawn may resolve changed model config without frozen identity and persist wrong binding. | Static call-chain confirmed; race fixture pending. |
| F4 | P1 | Definitive pre-send main mismatch/busy throws ordinary Error and can halt Coordinator as ambiguous global fault. | Adapter reproduced zero POST and ordinary Error; runtime escalation statically checked, not full integration reproduced. |
| F5 | P2 | New Run published before corresponding archive refresh, old transcript can send against new Run; failed refresh not retried reliably. | Static confirmed, browser race fixture pending. |
| F6 | P2 | Formal preflight calls agent list with auto-presentation side effects before identity rejection. | Static conditional path confirmed; do not attribute independent poll writes to preflight. |
| F7 | P2 | Local Script revision tools emit Strata model source but no-model revision endpoint/schema restricts to remote models. | Static confirmed; separate provenance from formal inference or explicitly disable unsupported capability; no false remote identity. |
| F8 | P2 | Idle with lease and resident with invalid lease UUID accepted. | DTO fixture reproduced. |

Five counterexamples in corrected isolated reproduction logs (three in runtime.log, two in runtime2-corrected.log). First runtime2.log failure from missing skillSha in fixture, corrected and rerun; retained. These are defect-observation tests, excluded from normal regression totals. F3/F5/F6/F7 not yet independently runtime-reproduced. Unproven hypotheses in Astra report (including terminal/tool-loop and deadline interleavings) are not counted as defects.

## Next checkpoint (proposed)
R5a: F1/F2 narrow safety/integrity remediation; preserve redo architecture, fail closed for missing changes/identity mismatch, revoke stale custody on contradictory health. R5b: F3/F4/F6 formal initialization, definite-unsent classification, pure preflight. R5c: F5/F7/F8 interaction coherence, local revision capability contract, DTO validity. Reproduce before fix, confirm regression after fix; targeted actual SDK tests for non-success tool step and tool deadline, then retained-name regression and focused independent re-review. Do not reopen settled architectural choices absent evidence; no merge until accepted and user approval.

## Operational custody
No actual model inference/GPU, deployment, production data changes, service restart/stop/start, external PI migration, or git push/merge. Service snapshots show strata-caller active to inactive during review; other four states/PIDs unchanged. Cause not investigated; no action. External PI fingerprints equal. No production behavior proven by fixture tests.
