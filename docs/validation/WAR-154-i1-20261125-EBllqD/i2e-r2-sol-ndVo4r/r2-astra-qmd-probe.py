"""Astra QMD #6–9 probes adapted for I2e-R2. Each run uses a disposable /tmp tree."""
import fcntl, hashlib, json, os, shutil, subprocess, sys, tempfile, time
from unittest.mock import patch
from pathlib import Path

SRC = Path("/home/sean/projects/project-docs-cli-worktrees/war-154-i2")
APP = str(SRC / "pdocs.py")
Q = "/tmp/war152-r1b-BABeYx/runtime/node_modules/.bin/qmd"
L = "/tmp/war152-r1a-fx1VAC/lychee"
td = tempfile.TemporaryDirectory(prefix="war154-i2e-probes-", dir="/tmp")
base = Path(td.name)
env = {**os.environ,"QMD_BIN":Q,"LYCHEE_BIN":L,"PDOCS_CACHE":str(base/"cache"),"QMD_FORCE_CPU":"1","QMD_LLAMA_GPU":"off","CUDA_VISIBLE_DEVICES":"","PYTHONDONTWRITEBYTECODE":"1","GIT_CONFIG_GLOBAL":"/dev/null","GIT_CONFIG_NOSYSTEM":"1","XDG_CACHE_HOME":str(base/"xdg-cache"),"XDG_CONFIG_HOME":str(base/"xdg-config"),"QMD_CONFIG_DIR":str(base/"qmd-config"),"TMPDIR":str(base)}
records = {}
def write(p, data):
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(data)
def script(name, body):
    p = base / name
    write(p, body); p.chmod(0o755); return str(p)
def git(root, *args):
    subprocess.run(["git","-C",str(root),*args],env=env,cwd=base,check=True,capture_output=True)
def repo(name):
    p = base/name; p.mkdir()
    git(p,"init","-b","main")
    git(p,"-c","user.name=Fixture","-c","user.email=test@invalid","commit","--allow-empty","-m","fixture")
    (p/"docs").mkdir();return p
def save(name, argv, rc, stdout, stderr):
    try: value=json.loads(stdout)
    except ValueError: value=stdout
    records[name] = {"argv":argv, "rc":rc, "bytes":len(stdout.encode()),"out":value,"stdout":stdout,"stderr":stderr}
    return value
def run(name, argv, *, cwd=base, extra=None, stdin=None):
    proc = subprocess.run(argv, cwd=cwd, env={**env,**(extra or {})},text=True,input=stdin,capture_output=True,timeout=60)
    return save(name,argv,proc.returncode,proc.stdout,proc.stderr)
def cli(name,p,*args,extra=None):
    return run(name,[sys.executable,"-B",APP,"--root",str(p),*args],extra=extra)
def lex(name,p,q,*more,extra=None):
    return cli(name,p,"search","--mode","lexical","--query",q,*more,extra=extra)

sys.path.insert(0,str(SRC))
import pdocs

# QMD source discovery and eligibility over conventional names and supported Markdown suffixes.
p=repo("lex")
for f,term in [("plain.md","plainbeacon"),("note.markdown","longsuffixbeacon"),("CAPS.MD","upperbeacon"),("Project Notes.md","spacebeacon"),(".hidden.md","hiddenbeacon"),("子目录/中文.md","chinesebeacon"),("temp.md","laterignoredbeacon")]:
    write(p/"docs"/f,term+"\n")
cli("q-build",p,"refresh")
for term in ["plainbeacon","longsuffixbeacon","upperbeacon","spacebeacon","hiddenbeacon","chinesebeacon"]:
    lex("q-"+term,p,term)
for term in ["longsuffixbeacon","upperbeacon"]:
    cli("q-exact-"+term,p,"search","--query",term)
lex("q-tree",p,"plainbeacon","--tree",str(p))
cli("q-unbuilt-scope",p,"--scope","docs/子目录","search","--mode","lexical","--query","chinesebeacon")
lex("q-no-binary",p,"plainbeacon",extra={"QMD_BIN":str(base/"absent")})
wrong=script("wrong-qmd","#!/bin/sh\necho 'qmd 2.8.0 (fixture)'\n")
lex("q-wrong-version",p,"plainbeacon",extra={"QMD_BIN":wrong})
write(p/".gitignore","temp.md\n")
lex("q-newly-ignored",p,"laterignoredbeacon")
cli("q-exact-newly-ignored",p,"search","--query","laterignoredbeacon")
write(p/"docs/plain.md","changedbeacon\n")
lex("q-stale-hit",p,"plainbeacon")
cli("q-dep-refresh",p,"refresh",extra={"QMD_BIN":str(base/"absent")})
cli("q-exact-after-failed-adapter",p,"search","--query","changedbeacon")
lex("q-generation-after-failure",p,"changedbeacon")
# Block a real QMD search between manifest read and SQLite lookup, then refresh/rename.
p=repo("overlap")
write(p/"docs/before.md","racebeacon\n")
cli("q-race-refresh1",p,"refresh")
lex("q-race-before",p,"racebeacon")
gate=script("qmd-search-gate",'''#!/usr/bin/env python3
import os,sys,time
from pathlib import Path
if sys.argv[1]=='search':
    Path(os.environ['GATE_READY']).touch()
    for i in range(1500):
        if Path(os.environ['GATE_GO']).exists():break
        time.sleep(.02)
os.execv(os.environ['REAL_QMD'],[os.environ['REAL_QMD'],*sys.argv[1:]])
''')
ready=base/"ready";go=base/"go"
argv=[sys.executable,"-B",APP,"--root",str(p),"search","--mode","lexical","--query","racebeacon"]
proc=subprocess.Popen(argv,env={**env,"QMD_BIN":gate,"REAL_QMD":Q,"GATE_READY":str(ready),"GATE_GO":str(go)},cwd=base,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
for i in range(500):
    if ready.exists():break
    time.sleep(.02)
assert ready.exists()
(p/"docs/before.md").rename(p/"docs/after.md")
# The reader holds the QMD lock. Wait for the new snapshot to become visible
# while refresh remains active, then release the query before awaiting refresh.
writer_argv=[sys.executable,"-B",APP,"--root",str(p),"refresh"]
writer=subprocess.Popen(writer_argv,env=env,cwd=base,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
try:
    with patch.dict(os.environ,env):
        sd=pdocs.state_dir(p)
        for _ in range(500):
            if pdocs.read_snapshot(sd)["generation"] == 2:
                break
            time.sleep(.02)
        snap=pdocs.read_snapshot(sd)
    with (sd/"qmd.lock").open("r") as lock:
        try:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            qmd_lock_held=False
        except BlockingIOError:
            qmd_lock_held=True
    records["q-race-scheduling"]={"active_reader":proc.poll() is None,"active_writer":writer.poll() is None,
                                  "published_generation":snap["generation"],"qmd_lock_held":qmd_lock_held}
    cli("q-race-exact-during",p,"search","--query","racebeacon")
finally:
    go.touch()
stdout,stderr=proc.communicate(timeout=30)
save("q-race-overlap",argv,proc.returncode,stdout,stderr)
stdout,stderr=writer.communicate(timeout=30)
save("q-race-refresh2",writer_argv,writer.returncode,stdout,stderr)
lex("q-race-after",p,"racebeacon")
# Validate the full 100-candidate window, independent content/source cursors, and 8KiB.
p=repo("window")
for i in range(102):write(p/"docs"/f"page{i:03d}.md",f"windowbeacon page {i}\n")
for i in range(13):write(p/"docs"/f"alias{i:02d}.md","aliasbeacon\n")
cli("q-window-build",p,"refresh")
for o in (0,90,99,100):lex("q-window-"+str(o),p,"windowbeacon","--offset",str(o),"--limit","10")
for o in (0,10):lex("q-alias-"+str(o),p,"aliasbeacon","--source-offset",str(o))
(p/"docs/alias00.md").write_text("changed\n")
lex("q-alias-partial",p,"aliasbeacon")
# Pin actual SQLite document coverage and detect separate scope-order keys.
p=repo("scope-set")
for path,term in [("left/x.md","leftforest"),("right/y.markdown","rightforest"),("right/z.MD","upperforest"),("left/.x.md","hiddenforest")]:
    write(p/"docs"/path,term+"\n")
cli("q-scope-set-build",p,"--scope","docs/left","--scope","docs/right","refresh")
cli("q-reversed-scope-set",p,"--scope","docs/right","--scope","docs/left","search","--mode","lexical","--query","leftforest")
with patch.dict(os.environ,env):
    sd=pdocs.state_dir(p);qe=pdocs.qmd_env(sd)
_,corpus,collection=pdocs.lexical_paths(sd,["docs/left","docs/right"])
run("q-actual-index-status",[Q,"status","--index","index"],extra=qe)
run("q-actual-index-ls",[Q,"ls",collection,"--index","index"],extra=qe)
sql_program = (
    "import json, sqlite3, sys; from pathlib import Path; "
    "db=sqlite3.connect(Path(sys.argv[1]).as_uri()+'?mode=ro',uri=True); "
    "print(json.dumps(db.execute('SELECT path, hash FROM documents WHERE collection=? AND active=1 ORDER BY path',"
    "(sys.argv[2],)).fetchall()))"
)
run("q-actual-index-sqlite",[sys.executable,"-B","-c",sql_program,qe["INDEX_PATH"],collection])
expected=sorted(sha for path in (p/"docs").rglob("*") if path.is_file()
                for sha in [hashlib.sha256(path.read_bytes()).hexdigest()])
records["q-actual-index-expected"]=[[sha+".md",sha] for sha in expected]
for term in ("leftforest","rightforest","upperforest","hiddenforest"):
    cli("q-scoped-"+term,p,"--scope","docs/left","--scope","docs/right","search","--mode","lexical","--query",term)
(p/"docs/right/y.markdown").unlink()
write(p/"docs/right/after.markdown","replacedforest\n")
cli("q-scope-rebuild",p,"--scope","docs/left","--scope","docs/right","refresh")
run("q-rebuilt-index-ls",[Q,"ls",collection,"--index","index"],extra=qe)
# Inject a failed registration on a clean cache; all other tool calls delegate to pinned QMD.
p=repo("register-fail");write(p/"docs/page.md","registrationmarker\n")
reg=script("qmd-add-fails",'''#!/bin/sh
if [ "$1" = collection ] && [ "$2" = add ]; then echo registration-failed >&2; exit 1; fi
exec "$REAL_QMD" "$@"
''')
cli("q-registration-failed",p,"refresh",extra={"QMD_BIN":reg,"REAL_QMD":Q})
lex("q-registration-search",p,"registrationmarker")
cli("q-registration-exact",p,"search","--query","registrationmarker")
# QMD valid JSON of the wrong shape and unmappable hits.
p=repo("q-schema");write(p/"docs/a.md","layoutmarker\n");cli("q-schema-build",p,"refresh")
badq=script("qmd-payload",'''#!/bin/sh
if [ "$1" = search ]; then printf '%s\\n' "$QBODY"; exit 0; fi
exec "$REAL_QMD" "$@"
''')
with patch.dict(os.environ,env):
    sd=pdocs.state_dir(p);qe=pdocs.qmd_env(sd)
mbase,_,collection=pdocs.lexical_paths(sd,["docs"])
raw_hit=run("q-schema-real-hit",[Q,"search","layoutmarker","--format","json","--full-path","--line-numbers","-c",collection,"--index","index"],extra=qe)[0]
lex("q-schema-real-empty",p,"missinglayoutmarker")
for k,body in [("empty","{}"),("alien",json.dumps([{**raw_hit,"file":"/nowhere.md"}])),
               ("null","null"),("bad-hit",json.dumps([{**raw_hit,"line":False}]))]:
    lex("q-schema-"+k,p,"layoutmarker",extra={"QMD_BIN":badq,"QBODY":body,"REAL_QMD":Q})
manifest_path=mbase/"manifest.json"
manifest=json.loads(manifest_path.read_text())
legacy={k:v for k,v in manifest.items() if k != "format"}
manifest_path.write_text(json.dumps(legacy))
lex("q-legacy-manifest",p,"layoutmarker")
next(iter(manifest["files"].values()))["source_ids"].append("unmapped-source")
manifest_path.write_text(json.dumps(manifest))
lex("q-schema-bad-manifest",p,"layoutmarker")
# A real coverage mismatch after a previously successful build.
p=repo("coverage-failure");write(p/"docs/live.md","oldcoveragemarker\n")
cli("q-coverage-initial",p,"refresh")
write(p/"docs/live.md","newcoveragemarker\n")
write(p/"docs/empty.md","  \n")
cli("q-coverage-failure",p,"refresh")
lex("q-coverage-lexical",p,"oldcoveragemarker")
cli("q-coverage-exact",p,"search","--query","newcoveragemarker")
# Empty registered scope is distinct from missed coverage.
p=repo("empty-scope")
cli("q-empty-collection",p,"refresh")
lex("q-empty-collection-search",p,"missingmarker")
# Delay a writer exactly after its normal snapshot publish, before entering qmd_build.
p=repo("writer-order");write(p/"docs/base.md","writerbeacon\n")
ready=base/"writer-ready";go=base/"writer-go"
runner=script("schedule-writer.py",'''import os,sys,time
from pathlib import Path
sys.path.insert(0,os.environ["FROZEN_DIR"])
import pdocs
original=pdocs.qmd_build
def delayed(*args):
    Path(os.environ["GATE_READY"]).touch()
    for i in range(1500):
        if Path(os.environ["GATE_GO"]).exists():break
        time.sleep(.02)
    return original(*args)
pdocs.qmd_build=delayed
sys.exit(pdocs.main())
''')
argv=[sys.executable,"-B",runner,"--root",str(p),"refresh"]
proc=subprocess.Popen(argv,cwd=base,env={**env,"FROZEN_DIR":str(SRC),"GATE_READY":str(ready),"GATE_GO":str(go)},stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
for i in range(500):
    if ready.exists():break
    time.sleep(.02)
assert ready.exists()
write(p/"docs/new.md","newwriterbeacon\n")
cli("q-writer-gen2",p,"refresh");lex("q-writer-before-resume",p,"newwriterbeacon")
go.touch()
so,se=proc.communicate(timeout=30);save("q-writer-gen1-late",argv,proc.returncode,so,se)
lex("q-writer-final",p,"newwriterbeacon")
# An incomplete base refresh preserves prior generation; unchanged surviving hit remains partial.
p=repo("partial-base");w=base/"partial-other"
git(p,"worktree","add","--detach",str(w),"HEAD")
write(p/"docs/base.md","survivingmarker\n");write(w/"docs/missing.md","missingmarker\n")
cli("q-complete-before-prune",p,"refresh")
shutil.rmtree(w)
cli("q-incomplete-base",p,"refresh");lex("q-search-partial-base",p,"survivingmarker")


# Actual CLI stdout budget with long mapped paths and a terminal oversized row.
p=repo("budget-cursors")
longdir = p / "docs" / ("a" * 200) / ("b" * 200) / ("c" * 200) / ("d" * 200)
for i in range(13):
    write(longdir / f"page{i:02d}.md", f"budgetmarker {i}\n")
oversized = p / "docs"
for i in range(7):
    oversized /= chr(i + 1) * 200
write(oversized / "page.md", "hugebudgetmarker\n")
cli("q-budget-build",p,"refresh")
offset=0
budget_keys=[]
for _ in range(13):
    key=f"q-budget-{offset}"
    budget_keys.append(key)
    page=lex(key,p,"budgetmarker","--limit","10","--offset",str(offset))
    if not page["has_more"]:
        break
    assert page["next_offset"] > offset
    offset=page["next_offset"]
lex("q-budget-oversized",p,"hugebudgetmarker")

def result(key):
    return records[key]["out"]

Path(sys.argv[1]).write_text(json.dumps(records,indent=2,ensure_ascii=False)+"\n")
for key in ("q-plainbeacon","q-longsuffixbeacon","q-upperbeacon","q-spacebeacon","q-hiddenbeacon","q-chinesebeacon",
            "q-scoped-leftforest","q-scoped-rightforest","q-scoped-upperforest","q-scoped-hiddenforest",
            "q-registration-exact","q-coverage-exact","q-race-before","q-race-exact-during","q-race-after",
            "q-writer-before-resume","q-writer-final","q-exact-after-failed-adapter"):
    assert result(key)["status"] == "FOUND", (key, result(key))
assert result("q-actual-index-sqlite") == records["q-actual-index-expected"]
assert result("q-scope-rebuild")["lexical"]["status"] == "COMPLETE"
assert result("q-registration-failed")["lexical"]["status"] == "ERROR"
assert result("q-coverage-failure")["lexical"]["status"] == "INCOMPLETE"
for key in ("q-registration-search","q-coverage-lexical","q-search-partial-base","q-unbuilt-scope","q-tree","q-generation-after-failure"):
    assert result(key)["status"] == "INCOMPLETE", (key, result(key))
for key in ("q-newly-ignored","q-stale-hit","q-race-overlap","q-alias-partial"):
    assert result(key)["status"] == "STALE", (key, result(key))
assert result("q-newly-ignored")["results"] == []
assert records["q-race-scheduling"] == {"active_reader":True,"active_writer":True,"published_generation":2,"qmd_lock_held":True}
assert result("q-race-refresh2")["lexical"]["status"] == "COMPLETE"
assert result("q-writer-gen1-late")["lexical"]["status"] == "STALE"
assert result("q-writer-final")["generation"] == 2
for key in ("q-schema-empty","q-schema-alien","q-schema-null","q-schema-bad-hit","q-schema-bad-manifest"):
    assert result(key)["status"] == "ERROR", (key, result(key))
assert "no snapshot mapping" in result("q-schema-alien")["error"]
assert "hit schema" in result("q-schema-bad-hit")["error"]
assert result("q-schema-real-empty")["status"] == "NOT_FOUND"
assert result("q-legacy-manifest")["status"] == "STALE"
assert result("q-empty-collection")["lexical"]["documents"] == 0
assert result("q-empty-collection-search")["status"] == "NOT_FOUND"
for offset,size,next_offset in [(0,10,10),(90,10,None),(99,1,None),(100,0,None)]:
    page=result(f"q-window-{offset}")
    assert (page["total"],page["candidate_results_truncated"],page["has_more"],page["next_offset"],len(page["results"])) == (100,True,next_offset is not None,next_offset,size)
for offset,count in [(0,10),(10,3)]:
    page=result(f"q-alias-{offset}")["results"][0]
    assert (page["source_count"],len(page["sources"])) == (13,count)
assert result("q-alias-partial")["results"][0]["source_count"] == 12
seen=set()
for key in budget_keys:
    page=result(key)
    assert records[key]["bytes"] <= 8192
    found={row["sha256"] for row in page["results"]}
    assert found and not (found & seen)
    seen.update(found)
    if page["has_more"]:
        assert page["output_truncated"] and page["next_offset"] == page["offset"] + len(found)
    else:
        assert page["next_offset"] is None
assert len(seen) == 13
page=result("q-budget-oversized")
assert records["q-budget-oversized"]["bytes"] <= 8192
assert (page["status"],page["results"],page["has_more"],page["next_offset"]) == ("TRUNCATED",[],False,None)
print(f"{len(records)} records; assertions passed")
