"""Run with python3 -B probe.py /tmp/output.json. All fixtures use a disposable /tmp tree."""
import hashlib, json, os, shutil, subprocess, sys, tempfile, time
from pathlib import Path

SRC = Path("/home/sean/projects/project-docs-cli-worktrees/war-154-i2")
APP = str(SRC / "pdocs.py")
Q = "/tmp/war152-r1b-BABeYx/runtime/node_modules/.bin/qmd"
L = "/tmp/war152-r1a-fx1VAC/lychee"
params = ["--offline", "--include-fragments=anchor-only", "--no-progress", "--format", "json", "--files-from", "-"]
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
    records[name] = {"argv":argv, "rc":rc, "bytes":len(stdout.encode()),"out":value,"stderr":stderr}
    return value
def run(name, argv, *, cwd=base, extra=None, stdin=None):
    proc = subprocess.run(argv, cwd=cwd, env={**env,**(extra or {})},text=True,input=stdin,capture_output=True,timeout=60)
    return save(name,argv,proc.returncode,proc.stdout,proc.stderr)
def cli(name,p,*args,extra=None):
    return run(name,[sys.executable,"-B",APP,"--root",str(p),*args],extra=extra)
def audit(name,p,*more,extra=None):
    return cli(name,p,"audit","--links",*more,extra=extra)
def lex(name,p,q,*more,extra=None):
    return cli(name,p,"search","--mode","lexical","--query",q,*more,extra=extra)
def raw(name,p,*paths):
    return run(name,[L,*params],cwd=p,stdin="".join(str(p/s)+"\n" for s in paths))
def filehashes(p):
    return {str(x.relative_to(p)):hashlib.sha256(x.read_bytes()).hexdigest() for x in p.rglob("*") if x.is_file() and ".git" not in x.parts}

# Real Lychee dependencies, source visibility, and attribution across two trees.
p=repo("audit")
w=base/"audit-other"
git(p,"worktree","add","--detach",str(w),"HEAD")
write(p/"docs/read.md","[good](target.md#ok) [bad](absent.md) [anchor](target.md#other) [outside](https://example.invalid/a)\n")
write(w/"docs/read.md","[good](target.md#ok) [outside](https://example.invalid/a)\n")
for t in (p,w):write(t/"docs/target.md","# ok\n")
write(p/".gitignore","ignore.md\n")
write(p/"docs/ignore.md","[bad](ignored-missing.md)\n")
(p/"docs/symlink.md").symlink_to(p/"docs/ignore.md")
nested=p/"docs/nested";nested.mkdir();git(nested,"init");write(nested/"nested.md","[bad](nested-missing.md)")
before = [filehashes(t) for t in (p,w)]
audit("ly-real",p)
records["ly-read-only-default"] = before==[filehashes(t) for t in (p,w)]
cli("ly-absent-scope",p,"--scope","docs/none","audit","--links")
cli("ly-symlink-scope",p,"--scope","docs/symlink.md","audit","--links")
shutil.rmtree(w)
audit("ly-prunable",p)
p=repo("paging")
write(p/"docs/page.md","".join(f"[web{i}](https://example.invalid/{i})\n" for i in range(3)))
for i in (0,1,2):audit("ly-skipped-"+str(i),p,"--limit","1","--offset",str(i))
write(p/"docs/page.md","".join(f"[bad{i}](missing-{i}.md)\n" for i in range(32)))
audit("ly-budget-default",p);audit("ly-budget-1",p,"--limit","1")
write(p/"docs/page.md","".join(f"[web{i}](https://example.invalid/{'x'*120}/{i})\n" for i in range(45)))
audit("ly-budget-skipped-default",p);audit("ly-budget-skipped-5",p,"--limit","5")
# Real checker with project settings as commonly permitted by Lychee.
p=repo("config")
write(p/"docs/page.md","[external](https://example.invalid/a) [exempt](waived-local.md) [bad](missing.md)\n")
write(p/"lychee.toml",'cache = true\nexclude = ["waived-local"]\n')
before=filehashes(p)
audit("ly-config",p)
after=filehashes(p)
records["ly-config-writes"]={k:(before.get(k),v) for k,v in after.items() if v!=before.get(k)}
raw("ly-config-raw",p,"docs/page.md")
# Real pinned checker on excluded input and empty-link source.
write(p/"lychee.toml",'exclude_path = ["page.md"]\n')
audit("ly-config-source-exclude",p)
raw("ly-config-source-raw",p,"docs/page.md")
# Unambiguous dependency failures and injected checker output after version handshake.
p=repo("schema");write(p/"docs/page.md","[bad](missing.md)\n")
real_report=raw("ly-schema-control",p,"docs/page.md")
audit("ly-missing",p,extra={"LYCHEE_BIN":str(base/"does-not-exist")})
fake=script("controlled-lychee", """#!/usr/bin/env python3
import os,sys,json
from pathlib import Path
if sys.argv[1]=='--version':
    print(os.environ.get('CHECK_VERSION','lychee 0.24.2'))
    sys.exit(0)
if os.environ.get('MUTATE'):
    Path(sys.stdin.readline().strip()).write_text('changed during checker\\n')
print(os.environ['CHECK_BODY'])
sys.exit(int(os.environ['CHECK_RC']))
""")
def shim(name,body,rc,**kw):
    audit(name,p,extra={"LYCHEE_BIN":fake,"CHECK_RC":str(rc),"CHECK_BODY":body,**kw})
shim("ly-wrong-version","{}",0,CHECK_VERSION="lychee 0.24.1")
for label,body,rc in [("empty","{}",0),("exit2-empty","{}",2),("array","[]",0),("bad-json","invalid",0),("exit4","{}",4),("map-null",'{"error_map":null}',0)]:
    shim("ly-schema-"+label,body,rc)
missing_map={**real_report};missing_map.pop("error_map")
shim("ly-partial-error",json.dumps(missing_map),2)
alien={**real_report,"error_map":{str(base/"foreign.md"):next(iter(real_report["error_map"].values()))}}
shim("ly-unknown-source",json.dumps(alien),2)
shim("ly-source-changes",json.dumps(real_report),2,MUTATE="1")
# Subprocess timeout handler injected at checker call, with no five-minute wall wait.
sys.path.insert(0,str(SRC))
import pdocs
from unittest.mock import patch
orig_run=subprocess.run
def timeout_check(argv,*args,**kwargs):
    if argv[0]==L and "--files-from" in argv:raise subprocess.TimeoutExpired(argv,kwargs["timeout"])
    return orig_run(argv,*args,**kwargs)
with patch.dict(os.environ,env), patch.object(subprocess,"run",timeout_check):
    records["ly-injected-timeout"]=pdocs.audit_links(p,["docs"])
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
cli("q-race-refresh2",p,"refresh")
go.touch()
stdout,stderr=proc.communicate(timeout=30)
save("q-race-overlap",argv,proc.returncode,stdout,stderr)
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
run("q-actual-index-status",[Q,"status"],extra=qe)
# Failed registration followed by real qmd update on a clean cache.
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
if [ "$1" = search ]; then echo "$QBODY"; exit 0; fi
exec "$REAL_QMD" "$@"
''')
for k,body in [("empty","{}"),("alien",'[{"file":"/nowhere.md"}]'),("null","null")]:
    lex("q-schema-"+k,p,"layoutmarker",extra={"QMD_BIN":badq,"QBODY":body,"REAL_QMD":Q})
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
# A default project checker output setting on an existing disposable file.
p=repo("checker-output");write(p/"docs/note.md","[bad](absent.md)\n")
write(p/"report.json","existing fixture content\n")
write(p/"lychee.toml",'output = "report.json"\n')
before=filehashes(p)
audit("ly-overwrite",p)
after=filehashes(p)
records["ly-overwritten-files"]={k:(before.get(k),v) for k,v in after.items() if v!=before.get(k)}
# .lycheeignore can waive local references even independently of lychee.toml.
p=repo("local-waiver");write(p/"docs/a.md","[x](skipme.md)\n")
write(p/".lycheeignore","skipme\\.md\n")
audit("ly-dotignore",p);raw("ly-dotignore-raw",p,"docs/a.md")
# Raw offline timeout summary with a nonempty timeout map, plus a real checker input failure.
p=repo("timeout-report");write(p/"docs/page.md","[x](gone.md)\n")
r=dict(raw("ly-timeout-control",p,"docs/page.md"))
r["timeout_map"]=r["error_map"];r["timeouts"]=r["errors"];r["errors"]=0;r["error_map"]={}
shim("ly-timeout-mapped",json.dumps(r),2)
p=repo("source-encoding")
(p/"docs/invalid.md").write_bytes(b'[bad](missing.md)\n\xff')
write(p/"docs/good.md","# no links\n")
audit("ly-unreadable-text",p);raw("ly-unreadable-text-raw",p,"docs/invalid.md","docs/good.md")
Path(sys.argv[1]).write_text(json.dumps(records,indent=2,ensure_ascii=False)+"\n")
