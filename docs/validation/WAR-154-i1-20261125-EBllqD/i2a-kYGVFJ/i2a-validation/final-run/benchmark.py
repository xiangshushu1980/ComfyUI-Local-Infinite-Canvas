#!/usr/bin/env python3
"""Read-only QMD lexical vs exact rg benchmark for the frozen Canvas Lab docs scope."""
import json, os, pathlib, subprocess, sys, time

TOOL = pathlib.Path("/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py")
ROOT = pathlib.Path("/home/sean/projects/canvas-lab")
OUT = pathlib.Path(os.environ.get("PDOCS_BENCH_OUT", "/tmp/war154-i2a-run"))
QMD_CASES = json.loads(pathlib.Path("/home/sean/projects/canvas-lab/docs/validation/WAR-152/r1b-20261125-PYdLtW/qmd-results.json").read_text())["cases"]
CASES = [c for c in QMD_CASES if c["kind"] not in ("natural",)]
LONG = [c for c in QMD_CASES if c["kind"] == "natural"]
REWRITES = json.loads(pathlib.Path("/home/sean/projects/canvas-lab/docs/validation/WAR-152/r1b-20261125-PYdLtW/rewrites.json").read_text())
CASES += LONG + REWRITES

def call(argv, cwd=None):
    start = time.perf_counter_ns()
    p = subprocess.run(argv, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    ms = (time.perf_counter_ns() - start) / 1e6
    return p, {"argv": list(map(str, argv)), "exit": p.returncode, "ms": round(ms, 3), "stdout_bytes": len(p.stdout), "stderr_bytes": len(p.stderr), "stdout": p.stdout.decode("utf-8", "replace"), "stderr": p.stderr.decode("utf-8", "replace")}

env = os.environ.copy()
refresh, refresh_raw = call([sys.executable, str(TOOL), "--root", str(ROOT), "--scope", "docs", "refresh"])
(OUT / "refresh.json").write_bytes(refresh.stdout); (OUT / "refresh.stderr").write_bytes(refresh.stderr)
if refresh.returncode:
    raise SystemExit("pdocs refresh failed; see refresh.json/stderr")
results = []
for n, case in enumerate(CASES):
    q = case["query"]
    lex, lex_raw = call([sys.executable, str(TOOL), "--root", str(ROOT), "--scope", "docs", "search", "--mode", "lexical", "--query", q])
    rg, rg_raw = call(["rg", "--json", "--files-with-matches", "--fixed-strings", "--ignore-case", "-e", q, "--glob", "!docs/validation/WAR-154-i1-20261125-EBllqD/i2a-kYGVFJ/i2a-validation/**", "--", "docs"], cwd=ROOT)
    warm, warm_raw = call([sys.executable, str(TOOL), "--root", str(ROOT), "--scope", "docs", "search", "--mode", "lexical", "--query", q])
    key = f"{n:02d}"
    (OUT / f"{key}-qmd.json").write_bytes(lex.stdout); (OUT / f"{key}-qmd.stderr").write_bytes(lex.stderr)
    (OUT / f"{key}-warm-qmd.json").write_bytes(warm.stdout); (OUT / f"{key}-warm-qmd.stderr").write_bytes(warm.stderr)
    (OUT / f"{key}-rg.jsonl").write_bytes(rg.stdout); (OUT / f"{key}-rg.stderr").write_bytes(rg.stderr)
    try: payload = json.loads(lex.stdout)
    except ValueError: payload = {"status": "INVALID_JSON"}
    target = case.get("target")
    found = []
    for item in payload.get("results", []):
        for src in item.get("sources", []):
            if not target or src.get("path") == target: found.append({"sha256": item["sha256"], "source": src})
    raw = {"query": q, "kind": case.get("kind", "rewrite"), "expected_target": target,
           "top_sources": [s for item in payload.get("results", []) for s in item.get("sources", [])[:2]],
           "qmd_first_after_refresh": {k: lex_raw[k] for k in ("exit", "ms", "stdout_bytes", "stderr_bytes")},
           "qmd_repeat": {k: warm_raw[k] for k in ("exit", "ms", "stdout_bytes", "stderr_bytes")},
           "rg": {k: rg_raw[k] for k in ("exit", "ms", "stdout_bytes", "stderr_bytes")},
           "correct_path_count": len(found), "correct_path_hashes": sorted({x["sha256"] for x in found}),
           "lexical_status": payload.get("status"), "result_count": payload.get("total")}
    results.append(raw)
    if n == 0 and payload.get("results"):
        src = payload["results"][0]["sources"][0]
        read, read_raw = call([sys.executable, str(TOOL), "--root", str(ROOT), "read", "--tree", src["root"], "--path", src["path"], "--sha256", payload["results"][0]["sha256"], "--lines", "1:5"])
        (OUT / "raw-read.json").write_bytes(read.stdout); (OUT / "raw-read.stderr").write_bytes(read.stderr)
        raw["raw_read"] = {"exit": read.returncode, "ms": read_raw["ms"], "bytes": len(read.stdout), "result": json.loads(read.stdout)}

summary = {"tool_commit": subprocess.check_output(["git", "-C", str(TOOL.parent), "rev-parse", "HEAD"], text=True).strip(),
           "scope": ["docs"], "case_count": len(results), "refresh": {k: refresh_raw[k] for k in ("exit", "ms", "stdout_bytes", "stderr_bytes")},
           "qmd_cases_with_expected_path": sum(bool(x["correct_path_count"]) for x in results if x["expected_target"]),
           "expected_path_cases": sum(bool(x["expected_target"]) for x in results), "cases": results}
(OUT / "benchmark.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n")
print(json.dumps({k: summary[k] for k in ("tool_commit", "case_count", "refresh", "qmd_cases_with_expected_path", "expected_path_cases")}, ensure_ascii=False))
