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
    records[name] = {"argv":argv, "rc":rc, "bytes":len(stdout.encode()),"out":value,"stdout":stdout,"stderr":stderr}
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
if '--dump-inputs' in sys.argv:
    sys.stdout.write(sys.stdin.read()); sys.exit(0)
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
audit("ly-timeout-mapped",p,extra={"LYCHEE_BIN":fake,"CHECK_RC":"2","CHECK_BODY":json.dumps(r)})
p=repo("source-encoding")
(p/"docs/invalid.md").write_bytes(b'[bad](missing.md)\n\xff')
write(p/"docs/good.md","# no links\n")
audit("ly-unreadable-text",p);raw("ly-unreadable-text-raw",p,"docs/invalid.md","docs/good.md")
Path(sys.argv[1]).write_text(json.dumps(records,indent=2,ensure_ascii=False)+"\n")
