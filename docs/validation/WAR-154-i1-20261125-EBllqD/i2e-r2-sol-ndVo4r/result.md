Implemented WAR-154 I2e-R2 QMD fixes #6–9 on `war-154/i2`. HEAD remains at `7dff87b`; the changes are uncommitted.

- **#6 Coverage.** Refresh uses full-SHA `.md` filenames and verifies the target collection’s actual indexed files before publishing its manifest. Pinned QMD reported all four filename variants. Registration failure and a real coverage gap left exact search available.
- **#7 Source validation.** Lexical search checks live Git eligibility, worktree registration, SHA, and source mapping before returning snippets. Malformed or unmappable hits return `ERROR`; a legitimate empty result returns `NOT_FOUND`. Same-path versions and 10+3 source paging passed.
- **#8 Concurrency.** The overlapping reader returned `STALE`, exact search found generation 2 during the overlap, and the delayed generation 1 writer could not overwrite generation 2.
- **#9 Pagination.** The 100-candidate cap is independent of `has_more`. Byte-trimmed pages advanced correctly, and an oversized first result returned a terminal diagnostic.

**Verification:** 38/38 tests passed in 26.170 s with QMD 2.9.0 and Lychee 0.24.2. The adapted Astra probes passed 76 records in 22.20 s. R1 Lychee code is unchanged. Commands, raw outputs, and code/test hashes are in the [evidence report](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r2-sol-ndVo4r/r2-result.md).

QMD remains optional short-keyword discovery. Production QMD coverage and performance were outside this run. Independent acceptance is pending Astra R3.