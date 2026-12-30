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
    inode = (sd/"qmd.lock").stat().st_ino
    observed = []
    for attempt in range(100):
        rows = Path("/proc/locks").read_text().splitlines()
        observed = [row for row in rows if any(c.endswith(":"+str(inode)) for c in row.split())]
        if any("->" in row and "WRITE" in row for row in observed): break
        time.sleep(0.02)
    records["kernel-before-release"] = {
        "qmd_lock_inode":inode, "reader_pid":proc.pid, "writer_pid":writer.pid, "locks":observed,
        "writer_wchan":Path(f"/proc/{writer.pid}/wchan").read_text().strip(),
        "writer_status":writer.poll(),"reader_status":proc.poll(),"gate_open":go.exists(),
        "writer_fds": [str(fd.resolve()) for fd in Path(f"/proc/{writer.pid}/fd").iterdir()
                       if fd.resolve() == sd/"qmd.lock"]}

finally:
    go.touch()
stdout,stderr=proc.communicate(timeout=30)
save("q-race-overlap",argv,proc.returncode,stdout,stderr)
stdout,stderr=writer.communicate(timeout=30)
save("q-race-refresh2",writer_argv,writer.returncode,stdout,stderr)
lex("q-race-after",p,"racebeacon")

Path(sys.argv[1]).write_text(json.dumps(records,indent=2,ensure_ascii=False)+"\n")
obs=records["kernel-before-release"]
assert not obs["gate_open"] and obs["writer_status"] is None and obs["reader_status"] is None
assert obs["writer_fds"] and (any("->" in row and "WRITE" in row for row in obs["locks"]) or "lock" in obs["writer_wchan"]), obs
assert records["q-race-overlap"]["out"]["status"] == "STALE"
assert records["q-race-refresh2"]["out"]["lexical"]["status"] == "COMPLETE"
assert records["q-race-after"]["out"]["results"][0]["sources"][0]["path"] == "docs/after.md"
print(obs)
