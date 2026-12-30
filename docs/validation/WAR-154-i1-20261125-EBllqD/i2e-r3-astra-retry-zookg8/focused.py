"""Run via python3 -B focused.py <new output.json>. Fixtures and caches in /tmp."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time

src = Path("/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py")
ly = "/tmp/war152-r1a-fx1VAC/lychee"
qmd = "/tmp/war152-r1b-BABeYx/runtime/node_modules/.bin/qmd"
out = Path(sys.argv[1])
log = {}
def record(key, cmd, *, more=None, stdin=None):
    start = time.monotonic()
    p = subprocess.run([str(x) for x in cmd], cwd=base, env={**env, **(more or {})},
                       input=stdin, text=True, capture_output=True, timeout=45)
    log[key] = dict(argv=p.args, stdout=p.stdout, stderr=p.stderr, rc=p.returncode,
                    bytes=len(p.stdout.encode()), seconds=round(time.monotonic()-start, 3))
    return p
def cli(key, *args, more=None):
    p = record(key, [sys.executable, "-B", src, "--root", root, *args], more=more)
    return p.returncode, json.loads(p.stdout)
def git(*args):
    subprocess.run(["git", "-C", str(root), *args], env=env, capture_output=True, check=True)
def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data.encode() if isinstance(data, str) else data)
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def audit(key, *args, more=None):
    return cli(key, "audit", "--links", *args, more=more)
def search(key, term, mode="lexical"):
    return cli(key, "--scope", "./docs/", "search", "--mode", mode, "--query", term)[1]
def refresh(key):
    return cli(key, "--scope", "docs", "refresh")
def run():
    global root
    root = base / "mixed audit"
    root.mkdir(); git("init", "-b", "main")
    git("-c", "user.name=fixture", "-c", "user.email=fixture@invalid", "commit", "--allow-empty", "-m", "fixture")
    for rel in [".hidden/one.MD", "second.markdown", "中文 space.md"]:
        write(root/"docs"/rel, "[bad](gone.md) [same](gone.md) [external](https://example.invalid/shared)\n")
    write(root/"docs/zero.md", "# Zero links\n")
    write(root/"docs/invalid.md", b'\xff')
    raw_input = "".join(str(p)+"\n" for p in sorted((root/"docs").rglob("*")) if p.is_file() and p.name != "invalid.md")
    opts = [ly, "--cache=false", "--offline", "--hidden", "--no-ignore", "--default-extension", "md",
            "--include-fragments=anchor-only", "--no-progress", "--format", "json", "--files-from", "-"]
    record("raw-duplicates", opts, stdin=raw_input)
    audit("real-duplicates")
    # Distinct broken links and a forced local exclusion in a genuine checker report.
    # Add one invalid input so the final page is a checker diagnostic.
    for rel in [".hidden/one.MD", "second.markdown", "中文 space.md"]:
        write(root/"docs"/rel, "[bad](gone.md) [local](waive-local.md) [external](https://example.invalid/shared)\n")
    f = root/"docs/中文 space.md"
    with f.open("a") as output:
        for i in range(34):
            output.write(f"[external](https://example.invalid/{'x'*92}/{i})\n")
    before = {str(p):sha(p) for p in (root/"docs").rglob("*") if p.is_file()}
    checker = base/"controlled-checker"
    write(checker, """#!/usr/bin/env python3
import json, os, subprocess, sys
args = sys.argv[1:]
if "--version" in args:
    os.execv(os.environ["REAL_LY"], [os.environ["REAL_LY"], *args])
data = sys.stdin.buffer.read()
p = subprocess.run([os.environ["REAL_LY"], *args, "--exclude", "waive-local"], input=data, capture_output=True)
mode = os.environ.get("MODE","")
out = p.stdout
rc = p.returncode
if "--dump-inputs" in args and mode == "drop":
    out = b"".join(out.splitlines(keepends=True)[1:])
elif "--dump-inputs" not in args and mode == "bad-count":
    report = json.loads(out)
    report["excludes"] += 1
    report["total"] += 1
    out = json.dumps(report).encode()
with open(os.environ["CHECK_TRACE"], "a") as f:
    print(json.dumps(dict(argv=args, input=data.decode(), real_rc=p.returncode, stdout=out.decode(), stderr=p.stderr.decode())),file=f)
sys.stdout.buffer.write(out); sys.stderr.buffer.write(p.stderr); sys.exit(rc)
""")
    checker.chmod(0o755)
    trace = base/"trace"
    more = {"REAL_LY": ly, "LYCHEE_BIN": str(checker), "CHECK_TRACE":str(trace)}
    offset = 0
    for _ in range(50):
        _, page = audit("mixed-"+str(offset), "--offset", str(offset), more=more)
        offset = page["next_offset"]
        if offset is None: break
    for mode in ["drop", "bad-count"]:
        audit("invalid-"+mode, more={**more, "MODE": mode})
    log["checker-trace"] = [json.loads(s) for s in trace.read_text().splitlines()]
    log["audit-file-hashes"] = {"before":before, "after":{str(p):sha(p) for p in (root/"docs").rglob("*") if p.is_file()}}
    root = base / "stable QMD"
    root.mkdir(); git("init", "-b", "main")
    git("-c", "user.name=fixture", "-c", "user.email=fixture@invalid", "commit", "--allow-empty", "-m", "fixture")
    path = "docs/笔记 A.markdown"
    write(root/path, "# Note\nexactmarker stablelexeme\n")
    for gen in [1,2]:
        refresh("refresh-"+str(gen))
        search("hit-"+str(gen), "stablelexeme")
        search("miss-"+str(gen), "missinglexeme")
        cli("locate-"+str(gen), "locate","--path",path)
        cli("read-"+str(gen), "read","--tree",str(root),"--path",path,"--sha256",sha(root/path))
    db = next((base/"cache").rglob("index.sqlite"))
    conf = db.parents[2]/"qmd-config"
    manifest = next((base/"cache").rglob("manifest.json"))
    collection = json.loads(log["refresh-2"]["stdout"])["lexical"]["collection"]
    extra = {"INDEX_PATH":str(db), "QMD_CONFIG_DIR":str(conf),"XDG_CONFIG_HOME":str(conf.parent/"config"),"XDG_CACHE_HOME":str(conf.parent/"cache")}
    record("direct-no-hit",[qmd,"search","--format","json","-c",collection,"--index","index","--","missinglexeme"],more=extra)
    record("remove-collection",[qmd,"collection","remove",collection,"--index","index"],more=extra)
    search("unregistered-collection","stablelexeme"); search("exact-after-collection-loss","stablelexeme","exact")
    refresh("restore-collection")
    db.rename(db.with_suffix(".saved"))
    log["missing-index-before"] = {"index":db.is_file(),"manifest":manifest.is_file()}
    search("db-missing","stablelexeme")
    log["missing-index-after"] = {"index":db.is_file(),"manifest":manifest.is_file()}
    # Existing empty database file, as distinct from an empty registered scope.
    db.write_bytes(b"")
    search("db-empty-file","stablelexeme")
    search("exact-after-db-loss","stablelexeme","exact")
    refresh("rebuild-after-db-loss")
    search("recovered-hit","stablelexeme")
    (root/path).unlink()
    refresh("registered-empty")
    search("registered-empty-query","stablelexeme")
with tempfile.TemporaryDirectory(dir="/tmp",prefix="war154-r3-independent-") as t:
    base=Path(t)
    env={**os.environ, "TMPDIR":t,"PDOCS_CACHE":str(base/"cache"),"XDG_CONFIG_HOME":str(base/"cfg"),
         "XDG_CACHE_HOME":str(base/"xdg-cache"),"QMD_CONFIG_DIR":str(base/"qcfg"),
         "PYTHONDONTWRITEBYTECODE":"1","QMD_BIN":qmd,"LYCHEE_BIN":ly,"QMD_FORCE_CPU":"1","QMD_LLAMA_GPU":"off",
         "CUDA_VISIBLE_DEVICES":"","GIT_CONFIG_GLOBAL":"/dev/null","GIT_CONFIG_NOSYSTEM":"1",
         "GIT_CONFIG_COUNT":"1","GIT_CONFIG_KEY_0":"core.hooksPath","GIT_CONFIG_VALUE_0":"/dev/null"}
    try:
        run()
    finally:
        out.write_text(json.dumps(log,indent=2,ensure_ascii=False)+"\n")
