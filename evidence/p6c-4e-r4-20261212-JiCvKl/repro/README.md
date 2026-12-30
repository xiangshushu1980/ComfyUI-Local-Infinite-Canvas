R4 counterexample reproduction; PASS here means the defect is observable, NOT a fix.
Frozen fce0e36. Scratch copies of tracked tests with appended fixture tests; no production data, actual GPU, actual Strata API or actual model requests. Temp files removed on exit.
runtime.log: 3/3 (F1 syntactically valid shortened journal after synthetic SIGKILL at durable point 0, F2 two conflicting-health cases using fixture HTTP/gate). F1 does not show that ordinary crash naturally produces a shortened valid journal. F2 only observes simulated unload/release.
runtime2.log: first pass 1/2; F4 test setup missing skillSha. runtime2-corrected.log: 2/2 after fixture correction; F4 native adapter throws ordinary Error before POST, runtime global fault consequence verified statically, not full integration reproduced. F8 malformed status/lease accepted.
Reproduction cases are separate from the 904 normal regression count.
F3/F5/F6/F7 static call-chain confirmation only; runtime counterexamples required in revision.
