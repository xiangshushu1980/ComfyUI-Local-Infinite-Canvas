# WAR-154 I2e-R2 QMD implementation evidence

Branch `war-154/i2` at frozen R1 `7dff87be28cc505b60e725910a3823c1c33229cc`. Four worktree files changed and the coordinator retains commit control. This run covers Astra P2 #6–9. The original Astra report, probe and records are identified by SHA in [provenance](r2-provenance.txt). The frozen R1 and earlier evidence directories were preserved.

## Observations

| Finding | Evidence |
| --- | --- |
| #6 | QMD 2.9.0 reported **4 active files and 0 vectors**. Actual collection listing and read-only SQLite path/hash rows matched the independently calculated SHA set for the four supported filename forms. All four short-keyword queries mapped back to their original source paths. An existing collection was replaced at generation 2. Injected registration failure returned lexical `ERROR`; a genuine whitespace-only omission returned lexical `INCOMPLETE` with **1 actual of 2 expected**. Both refresh calls exited 2 and exact search remained `FOUND`. An empty registered collection was independently valid and its search returned `NOT_FOUND`. |
| #7 | A newly ignored source and an edited source both returned `STALE` with zero results. The suite also withheld an unregistered source after identical bytes were recreated at its old location. Non-array JSON, invalid hit shape, valid-shaped unmapped file and invalid manifest mapping returned `ERROR`. A genuine empty result returned `NOT_FOUND`. The old manifest format returned `STALE`. Source pages returned 10+3 of 13 and an edited alias left 12 eligible mappings with `STALE`. The frozen two-worktree same-path version test passed. |
| #8 | Both CLI processes were active, the reader held the QMD lock and generation 2 had already published. Exact search returned `FOUND` in generation 2 at that point. The paused reader returned `STALE` and the completed generation 2 search found the renamed path. The original delayed writer schedule returned nested lexical `STALE` with exit 2 for gen1, with gen2 still `FOUND` after it resumed. |
| #9 | 102 matches yielded a 100-candidate window. At offset 0, `next_offset=10`; at 90, 99 and 100, `has_more=false` and `next_offset=null`. The 13-result 8 KiB fixture returned 5, 5 and 3 results at offsets 0, 5 and 10, at most 7,676 bytes per page. A 446-byte terminal oversized response had zero results and no continuation. |

## Concurrency schedule

The QMD rebuild takes its exclusive lock and then the snapshot writer lock. It verifies the current generation under both and holds them through manifest publication. The lexical reader takes the shared QMD lock and checks the snapshot again after querying and validating sources. Snapshot publication takes only the writer lock and releases it before starting a lexical rebuild. Exact lookup reads the published snapshot independently.

Astra's original reader probe called refresh synchronously before releasing the query. With the shared QMD lock this would make the harness wait for a writer it was preventing from finishing. The adapted probe starts refresh as a second process, waits until its snapshot generation is published, checks both processes are active and a nonblocking exclusive QMD lock is denied, then exercises exact search before releasing the query. The original delayed old-writer probe is retained. The gates only change scheduling. The searches and builds run the pinned executable.

## Reproduction and provenance

The [baseline suite](r2-baseline-suite.txt) passed 32/32 at 8.576 s (8.69 s wall). The [final suite](r2-suite.txt) passed 38/38 at 26.170 s (26.28 s wall), including the six target regressions, with no skips. The [adapted Astra probe](r2-astra-qmd-probe.py) passed assertions over 76 [raw records](r2-probes.json) in 22.20 s. The records include commands, stdout, stderr, exit codes and byte counts. [Probe timing](r2-probe-run.txt) · [Pinned CLI controls](r2-qmd-schema-control.txt) · [Static checks](r2-static-checks.txt)

```sh
cd /home/sean/projects/project-docs-cli-worktrees/war-154-i2
E=/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r2-sol-ndVo4r
T=$(mktemp -d /tmp/war154-r2-repeat-XXXXXX)
export TMPDIR="$T" PYTHONDONTWRITEBYTECODE=1 GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export QMD_FORCE_CPU=1 QMD_LLAMA_GPU=off CUDA_VISIBLE_DEVICES=''
export QMD_BIN=/tmp/war152-r1b-BABeYx/runtime/node_modules/.bin/qmd
export LYCHEE_BIN=/tmp/war152-r1a-fx1VAC/lychee
export XDG_CACHE_HOME="$T/cache" XDG_CONFIG_HOME="$T/config" QMD_CONFIG_DIR="$T/qmd"
/usr/bin/time -f 'wall=%e exit=%x' python3 -B -m unittest discover -s tests -v
/usr/bin/time -f 'wall=%e exit=%x' python3 -B "$E/r2-astra-qmd-probe.py" "$T/probes.json"
git diff --check
sha256sum pdocs.py tests/test_pdocs.py
```

- Code SHA256 `3f5cbf656ea6febd357d13f3226d6ac93dcfd94f54c791795021e7f792c183f4`.
- Tests SHA256 `29ed249639599e22395783baeb2e7597c367e53990d8e6fc0eae1e5f674cdd4e`.
- The archived initial probe assertion expected `STALE` after a missing dependency rebuild. The observed `INCOMPLETE` is correct because the attempted rebuild withdrew its manifest. The final probe also uses literal `printf` for injected JSON, so the alien-path and invalid-hit cases reach their intended validation checks.

QMD coverage and overlap were tested in disposable fixtures. The frozen suite includes its existing scoped Canvas Lab read-only exact search. Production QMD coverage, ranking and latency, and deployment acceptance were outside this run. QMD remains optional short-keyword discovery under the governance-priority decision. Astra R3 independent review is pending.
