"""Cold QMD cache after a good refresh, using real QMD status to reopen the store."""
import hashlib
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile

app = "/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py"
binary = "/tmp/war152-r1b-BABeYx/runtime/node_modules/.bin/qmd"
records = {}
def cmd(key, args, **extra):
    p = subprocess.run([str(a) for a in args], cwd=t, env={**env, **extra}, capture_output=True, timeout=45)
    records[key] = {"argv": p.args, "stdout": p.stdout.decode(), "stderr": p.stderr.decode(), "rc": p.returncode}
    return p
def cli(key,*args):
    p = cmd(key, [sys.executable, "-B", app, "--root", repo, *args])
    return json.loads(p.stdout)
def read_state(key):
    m = json.loads(manifest.read_text())
    dbrows = None
    if db.is_file():
        with sqlite3.connect(db.as_uri()+"?mode=ro", uri=True) as conn:
            dbrows = conn.execute("SELECT path,hash FROM documents WHERE active=1 AND collection=?", (collection,)).fetchall()
    records[key] = dict(manifest_sha256=hashlib.sha256(manifest.read_bytes()).hexdigest(),
                        manifest_generation=m["generation"], manifest_names=sorted(Path(x).name for x in m["files"]),
                        expected_source_sha256=hashlib.sha256(source.read_bytes()).hexdigest(),
                        db_bytes=db.stat().st_size if db.exists() else None, active_rows=dbrows)
with tempfile.TemporaryDirectory(dir="/tmp",prefix="war154-r3-cold-cache-") as tmp:
    t=Path(tmp); repo=t/"repo"; repo.mkdir()
    env={**os.environ,"QMD_BIN":binary, "PDOCS_CACHE":str(t/"pdocs"),"TMPDIR":tmp,
         "XDG_CONFIG_HOME":str(t/"config"),"XDG_CACHE_HOME":str(t/"cache"),"QMD_CONFIG_DIR":str(t/"qconfig"),
         "QMD_FORCE_CPU":"1","QMD_LLAMA_GPU":"off","CUDA_VISIBLE_DEVICES":"","PYTHONDONTWRITEBYTECODE":"1",
         "GIT_CONFIG_GLOBAL":"/dev/null","GIT_CONFIG_NOSYSTEM":"1","GIT_CONFIG_COUNT":"1",
         "GIT_CONFIG_KEY_0":"core.hooksPath","GIT_CONFIG_VALUE_0":"/dev/null"}
    try:
        cmd("init",["git","init","-b","main",repo]).check_returncode()
        cmd("fixture-commit",["git","-C",repo,"-c","user.name=Fixture","-c","user.email=fixture@invalid","commit","--allow-empty","-m","fixture"]).check_returncode()
        source=repo/"docs"/"note.md";source.parent.mkdir();source.write_text("registrybeacon\n")
        assert cli("refresh-before","refresh")["lexical"]["documents"]==1
        manifest=next((t/"pdocs").rglob("manifest.json"))
        db=next((t/"pdocs").rglob("index.sqlite")); home=db.parents[2]
        collection=json.loads(records["refresh-before"]["stdout"])["lexical"]["collection"]
        extra={"QMD_CONFIG_DIR":str(home/"qmd-config"),"XDG_CONFIG_HOME":str(home/"config"),"XDG_CACHE_HOME":str(home/"cache"),"INDEX_PATH":str(db),"NO_COLOR":"1"}
        records["qmd-environment"]=extra
        def lexical(key, term):
            return cli(key,"search","--mode","lexical","--query",term)["status"]
        assert lexical("known-hit","registrybeacon")=="FOUND"
        assert lexical("known-miss","absentkeyword")=="NOT_FOUND"
        read_state("healthy-state")
        db.parent.rename(t/"saved-qmd-cache")
        assert lexical("cache-absent","registrybeacon")=="INCOMPLETE"
        read_state("absent-state")
        cmd("pinned-status",[binary,"status","--index","index"],**extra).check_returncode()
        read_state("reopened-state")
        cmd("pinned-list",[binary,"ls",collection,"--index","index"],**extra)
        cmd("pinned-search",[binary,"search","--format","json","-c",collection,"--index","index","--","registrybeacon"],**extra)
        lex=lexical("reopened-lexical","registrybeacon")
        exact=cli("reopened-exact","search","--query","registrybeacon")["status"]
        print("Reopened index:",lex,"exact:",exact,"active rows:",len(records["reopened-state"]["active_rows"]))
        assert exact=="FOUND"
        assert cli("restore","refresh")["lexical"]["status"]=="COMPLETE"
        assert lexical("recovered","registrybeacon")=="FOUND"
        print("Recovery: FOUND")
    finally:
        Path(sys.argv[1]).write_text(json.dumps(records,indent=2)+"\n")
