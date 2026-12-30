"""Verify R3 witness records, then observe real coverage, generation and empty scope."""
import hashlib
import json
import os
from pathlib import Path
import sys
import tempfile
from unittest.mock import patch

tests = Path("/home/sean/projects/project-docs-cli-worktrees/war-154-i2/tests")
sys.path.insert(0, str(tests))
from test_pdocs import PdocsLifecycle, pdocs

out = Path(__file__).resolve().parent
raw = json.loads((out / "index-loss.json").read_text())
status_keys = {
    "known-hit": "FOUND", "known-miss": "NOT_FOUND", "cache-absent": "INCOMPLETE",
    "reopened-lexical": "INCOMPLETE", "reopened-exact": "FOUND", "recovered": "FOUND",
}
for key, expected in status_keys.items():
    assert raw[key]["rc"] == 0 and json.loads(raw[key]["stdout"])["status"] == expected, key
for key in ("pinned-status", "pinned-list", "pinned-search", "refresh-before", "restore"):
    assert raw[key]["rc"] == 0, key
missing = json.loads(raw["reopened-lexical"]["stdout"])
assert (missing["expected_documents"], missing["indexed_documents"]) == (1, 0)
assert "run refresh" in missing["error"]
assert json.loads(raw["pinned-search"]["stdout"]) == []
for key in ("refresh-before", "restore"):
    build = json.loads(raw[key]["stdout"])["lexical"]
    assert (build["status"], build["documents"]) == ("COMPLETE", 1)
states = [raw[key] for key in ("healthy-state", "absent-state", "reopened-state")]
source = hashlib.sha256(b"registrybeacon\n").hexdigest()
for state in states:
    assert state["expected_source_sha256"] == source
    assert state["manifest_names"] == [source + ".md"]
    assert state["manifest_sha256"] == states[0]["manifest_sha256"]
    assert state["manifest_generation"] == 1
assert states[0]["active_rows"] == [[source + ".md", source]]
assert states[1]["db_bytes"] is None
assert states[2]["db_bytes"] > 0 and states[2]["active_rows"] == []
report = {"index_loss_assertions": "PASS", "statuses": status_keys, "expected_indexed": [1, 0],
          "source_sha256": source, "manifest_sha256": states[0]["manifest_sha256"]}

with tempfile.TemporaryDirectory(dir="/tmp", prefix="war154-r4-scope-") as scratch:
    os.environ.update(TMPDIR=scratch, XDG_CONFIG_HOME=scratch + "/config", XDG_CACHE_HOME=scratch + "/cache")
    case = PdocsLifecycle()
    case.setUp()
    try:
        binary = case.pinned_qmd()
        rc, built = case.qmd_cli("refresh")
        assert rc == 0 and built["lexical"]["documents"] == 1
        sd = pdocs.state_dir(case.root)
        real_coverage = pdocs.qmd_coverage
        def search(term):
            return pdocs.lexical_search(case.root, term, ["docs"], None, 5)
        with patch.object(pdocs, "qmd_coverage", wraps=real_coverage) as coverage:
            report["positive"] = search("needle")
            report["positive_coverage_calls"] = coverage.call_count
            assert report["positive"]["status"] == "FOUND" and coverage.call_count == 0

        def observe_then_publish(*args):
            lock = (sd / "qmd.lock").stat()
            dev_inode = f"{os.major(lock.st_dev):02x}:{os.minor(lock.st_dev):02x}:{lock.st_ino}"
            lines = [line for line in Path("/proc/locks").read_text().splitlines()
                     if line.split()[1:6] == ["FLOCK", "ADVISORY", "READ", str(os.getpid()), dev_inode]]
            report["kernel_read_lock"] = lines
            assert len(lines) == 1
            error = real_coverage(*args)
            report["coverage_return"] = error
            assert error is None
            advanced = pdocs.publish(case.root, ["docs"])
            report["advanced_generation"] = advanced["generation"]
            assert advanced["state"] == "COMPLETE" and advanced["generation"] > built["generation"]
            return error
        with patch.object(pdocs, "qmd_coverage", side_effect=observe_then_publish) as coverage:
            report["miss_with_generation_change"] = search("absentmarker")
            assert coverage.call_count == 1
            stale = report["miss_with_generation_change"]
            assert stale["status"] == "STALE" and stale["generation"] == built["generation"]
            assert "snapshot advanced" in stale["error"]

        (case.repo / "docs/empty").mkdir()
        args = ("--scope", "docs/empty")
        rc, built = case.qmd_cli(*args, "refresh")
        report["empty_refresh"] = built
        assert rc == 0 and (built["lexical"]["status"], built["lexical"]["documents"]) == ("COMPLETE", 0)
        listing = pdocs.qmd_run(binary, pdocs.qmd_env(sd), "collection", "list")
        report["qmd_collections"] = {"argv": listing.args, "stdout": listing.stdout.decode(),
                                      "stderr": listing.stderr.decode(), "rc": listing.returncode}
        assert listing.returncode == 0 and built["lexical"]["collection"] in listing.stdout.decode()
        rc, got = case.qmd_cli(*args, "search", "--mode", "lexical", "--query", "needle")
        report["empty_search"] = got
        assert rc == 0 and got["status"] == "NOT_FOUND"
    finally:
        case.tearDown()
        (out / "verification.json").write_text(json.dumps(report, indent=2) + "\n")
print("PASS: original index-loss statuses, counts, hint, source and manifest hashes; positive path, shared lock, generation advance, registered empty scope")
