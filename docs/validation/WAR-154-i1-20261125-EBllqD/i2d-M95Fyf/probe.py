import json,os,pathlib,subprocess,sys,time
e=pathlib.Path(__file__).resolve().parent
actor=os.environ.get("PROBE_ACTOR","direct")
assert actor in ("direct","sol")
args=sys.argv[1:]
assert args and args[0] in ("locate","search","read"), args
env=os.environ.copy()
env["PDOCS_CACHE"]=(e/"cache-path.txt").read_text().strip()
env.pop("QMD_BIN",None)
base=["python3","/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py","--root","/home/sean/projects/canvas-lab","--scope","docs/validation/WAR-153"]
t=time.monotonic()
p=subprocess.run(base+args,capture_output=True,env=env)
elapsed=round((time.monotonic()-t)*1000,2)
log=e/(actor+"-calls.jsonl")
rec={"args":args,"ms":elapsed,"bytes":len(p.stdout),"exit":p.returncode,"stdout":p.stdout.decode("utf-8","replace"),"stderr":p.stderr.decode("utf-8","replace")}
with log.open("a") as f: f.write(json.dumps(rec,ensure_ascii=False)+"\n")
sys.stdout.buffer.write(p.stdout)
sys.stderr.buffer.write(p.stderr)
sys.exit(p.returncode)
