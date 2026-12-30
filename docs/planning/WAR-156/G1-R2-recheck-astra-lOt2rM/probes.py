"""Use python3 -B probes.py R1_ARCHIVE_DIR R2_ARCHIVE_DIR. Evidence is JSONL."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

versions = dict(zip(("r1", "r2"), map(Path, sys.argv[1:]), strict=True))
temp = tempfile.TemporaryDirectory(prefix="r2-probes-")
base = Path(temp.name)
env = dict(os.environ, HOME=str(base), GIT_CONFIG_GLOBAL="/dev/null", GIT_CONFIG_NOSYSTEM="1", GIT_OPTIONAL_LOCKS="0")
env.pop("QMD_BIN", None)


def log(case, **fields):
    print(json.dumps(dict(case=case, **fields)), flush=True)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def git(root, *args):
    return subprocess.check_output(["git", "-C", root, *args], env=env, stderr=subprocess.PIPE)


def put(root, name, data):
    f = root / name
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_bytes(data)


def make(name, files):
    root = base / name
    root.mkdir()
    git(root, "init", "-b", "main")
    for path, raw in files.items():
        put(root, path, raw)
    git(root, "add", ".")
    git(root, "-c", "user.name=review", "-c", "user.email=review@invalid", "commit", "-m", "fixture")
    return root


def cache(version):
    return base / "cache" / r.name / version


def run(version, *args):
    args = list(map(str, args))
    p = subprocess.run([sys.executable, "-B", versions[version] / "pdocs.py", "--root", r, *args],
                       capture_output=True, env=dict(env, PDOCS_CACHE=str(cache(version))))
    data = json.loads(p.stdout)
    log(r.name, version=version, args=args, rc=p.returncode, result=data, stderr=p.stderr.decode())
    return data


def search(version, mode, term):
    return run(version, "search", "--tree", r, "--mode", mode, "--query", term)


def paths(d):
    return {s["path"] for i in d["results"] for s in i["sources"]}


block = b"## Evidence\nunique bytes\n"
old = b"# A\n" + block + b"# B\n## Evidence\ndifferent bytes\n"
new = b"# B\n" + block
op, np = "docs/old.md", "docs/new.md"
r = make("cross", {op: old})
put(r, np, new)
put(r, op, old.replace(block, b"", 1))
args = ("outline", "--path", np, "--baseline", "HEAD", "--old-path", op)
assert git(r, "show", "HEAD:" + op) == old and old.count(block) == new.count(block) == 1
log("cross.truth", old=old.decode(), new=new.decode(), old_sha=sha(old), new_sha=sha(new), block_sha=sha(block))
before = run("r1", *args)
assert before["status"] == "COMPLETE" and before["counts"]["moved_candidate"] == 0
wrong, = [x for x in before["section_changes"] if x["kind"] == "modified"]
assert wrong["old"]["line_start"] == 5 and wrong["new"]["line_start"] == 2
after = run("r2", *args)
assert after["status"] == "COMPLETE" and after["counts"]["unknown"] == 0
assert (after["old_path"], after["path"], after["old_sha256"], after["new_sha256"]) == (op, np, sha(old), sha(new))
move, = [x for x in after["section_changes"] if x["kind"] == "moved_candidate"]
assert move["match"] == "exact_subtree"
for side, title in (("old", "A"), ("new", "B")):
    s = move[side]
    assert (s["title_path"], s["line_start"], s["line_end"], s["subtree_sha256"]) == ([title, "Evidence"], 2, 3, sha(block))

r = make("ambiguous", {op: b"# A\n" + block + b"# B\n" + block})
for parent in (b"C", b"B"):
    put(r, np, b"# " + parent + b"\n" + (b"new intro\n" if parent == b"B" else b"") + block)
    d = run("r2", *args)
    children = [x for x in d["section_changes"] if (x["old"] or x["new"])["subtree_sha256"] == sha(block)]
    assert d["status"] == "INCOMPLETE" and len(children) == 3 and all(x["kind"] == "unknown" for x in children)
r = make("same-file", {op: old})
put(r, op, new)
a, b = [run(v, "outline", "--path", op, "--baseline", "HEAD") for v in versions]
assert a == b and b["counts"]["modified"] == 1 and b["counts"]["moved_candidate"] == 0
log("P2-1.pass")

wip, neighbor, bracket = "docs/n[1].md", "docs/n1.md", "docs/n[2].md"
r = make("eligibility", {neighbor: b"# tracked\n", bracket: b"# tracked control\n"})
payload = b"# marker_literal\n"
put(r, wip, payload)
for v in versions:
    assert run(v, "refresh")["status"] == "COMPLETE"
for mode in ("exact", "regex"):
    d = search("r2", mode, "marker_literal")
    assert d["status"] == "FOUND" and d["stale_sources"] == 0 and paths(d) == {wip}
hit, = d["results"]
indexed = ("read", "--id", hit["doc_id"], "--source", hit["sources"][0]["source_id"])
assert run("r2", *indexed)["text"].encode() == payload
changes = ("changes", "--baseline", "HEAD")
assert run("r2", *changes)["counts"]["added"] == 1
rev = run("r2", "checkpoint", "init", "--baseline", "HEAD")["checkpoint_revision"]
assert run("r2", "checkpoint", "confirm", "--revision", rev, "--accept", wip, sha(payload))["advanced"]
put(r, ".gitignore", b"docs/n*.md\n")
ignored = git(r, "ls-files", "--others", "--ignored", "--exclude-standard", "-z").decode().split("\0")[:-1]
members = git(r, "ls-files", "--cached", "-z").decode().split("\0")[:-1]
assert ignored == [wip] and set(members) == {neighbor, bracket}
log("eligibility.git", ignored=ignored, tracked=members)
for mode in ("exact", "regex"):
    d = search("r1", mode, "marker_literal")
    assert d["status"] == "FOUND" and paths(d) == {wip} and d["stale_sources"] == 0
    d = search("r2", mode, "marker_literal")
    assert (d["status"], d["stale_sources"], d["total"], d["results"]) == ("STALE", 1, 0, [])
    d = search("r2", mode, "tracked")
    assert (d["status"], d["stale_sources"], paths(d)) == ("STALE", 1, {neighbor, bracket})
assert run("r2", *indexed)["status"] == "NOT_FOUND"
for path in (wip, neighbor, bracket):
    for command in ("read", "locate"):
        d = run("r2", command, "--tree", r, "--path", path)
        assert d["status"] == ("NOT_FOUND" if path == wip else "FOUND")
        if path == wip:
            assert "text" not in d
        else:
            assert d["sha256"] == sha((r / path).read_bytes())
d = run("r2", *changes)
assert d["counts"]["added"] == d["counts"]["deleted"] == 0
d = run("r2", "changes", "--checkpoint")
entry, = d["changes"]
assert (entry["kind"], entry["path"]) == ("unknown", wip) and d["counts"]["deleted"] == 0
(r / ".gitignore").unlink()
for mode in ("exact", "regex"):
    d = search("r2", mode, "marker_literal")
    assert (d["status"], d["stale_sources"], paths(d)) == ("FOUND", 0, {wip})
assert run("r2", *indexed)["text"].encode() == payload
assert run("r2", "locate", "--tree", r, "--path", wip)["status"] == "FOUND"
assert run("r2", *changes)["counts"]["added"] == 1
assert run("r2", "changes", "--checkpoint")["changes"] == []
log("P2-2.pass")

r = make("lines", {"docs/anchor.txt": b"x"})
body = "text\u2028# phantom\u0085tail\u2029end"
formats = {"lf": ["\n"]*6, "crlf": ["\r\n"]*6, "cr": ["\r"]*6, "mixed": ["\r", "\r\n", "\n", "\r", "\n", "\r\n"]}
oracles = {}
for name, eols in formats.items():
    texts = ["# A", body, chr(96)*3, "# fake", chr(96)*3, "# B", "evidence_" + name + "_end"]
    chunks = [(s + e).encode() for s, e in zip(texts, eols + (["\r"] if name == "mixed" else [""]), strict=True)]
    path = "docs/" + name + ".md"
    put(r, path, b"".join(chunks))
    oracles[name] = (path, texts, chunks)
for v in versions:
    assert run(v, "refresh")["status"] == "COMPLETE"
old_hit, = search("r1", "exact", "evidence_cr_end")["results"]
source, = old_hit["sources"]
assert source["line"] == 1
d = run("r1", "read", "--id", old_hit["doc_id"], "--source", source["source_id"], "--lines", "1:1")
assert d["text"] == "# A\r"
assert search("r1", "regex", "^evidence_cr_end$")["status"] == "NOT_FOUND"
snapshot, = cache("r2").rglob("snapshot.json")
scan = json.loads(snapshot.read_bytes())["complete"]
for name, (path, texts, chunks) in oracles.items():
    raw = b"".join(chunks)
    row, = [x for x in scan["rows"] if x["path"] == path]
    assert (row["lines"], row["sha256"]) == (7, sha(raw))
    d = run("r2", "outline", "--path", path)
    assert [(s["title_path"], s["line_start"], s["line_end"]) for s in d["sections"]] == [(["A"], 1, 5), (["B"], 6, 7)]
    assert d["new_sha256"] == sha(raw)
    for s, start, end in zip(d["sections"], (0, 5), (5, 7), strict=True):
        assert s["heading_sha256"] == sha(chunks[start])
        assert s["direct_sha256"] == sha(b"".join(chunks[start+1:end]))
        assert s["subtree_sha256"] == sha(b"".join(chunks[start:end]))
    sec = run("r2", "read", "--tree", r, "--path", path, "--section", "B")
    assert sec["text"].encode() == b"".join(chunks[5:])
    log("lines.truth", path=path, scan_lines=row["lines"], raw_hex=raw.hex(), file_sha=sha(raw),
        A_sha=sha(b"".join(chunks[:5])), B_sha=sha(b"".join(chunks[5:])))
    for n in (2, 7):
        for mode in ("exact", "regex"):
            query = texts[n-1] if mode == "exact" else "^" + texts[n-1] + "$"
            d = search("r2", mode, query)
            assert d["status"] == "FOUND" and d["stale_sources"] == 0
            hit, src = next((i, s) for i in d["results"] for s in i["sources"] if s["path"] == path)
            assert (hit["line"], src["line"], hit["snippet"], hit["sha256"]) == (n, n, texts[n-1], sha(raw))
            coord = src["line"]
            live = run("r2", "read", "--id", hit["doc_id"], "--source", src["source_id"], "--lines", f"{coord}:{coord}")
            assert (live["status"], live["total_lines"], live["line_start"], live["line_end"]) == ("FOUND", 7, n, n)
            assert live["text"].encode() == chunks[n-1] and live["sha256"] == sha(raw)
    assert (r / path).read_bytes() == raw
log("P2-3.pass")

