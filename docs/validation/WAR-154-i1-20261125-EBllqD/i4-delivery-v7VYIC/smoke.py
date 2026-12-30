import json,hashlib,os,sys,subprocess,time,tempfile
from pathlib import Path
e,r=map(Path,sys.argv[1:])
p=Path("/home/sean/projects/canvas-lab");u=Path("/home/sean/projects/unity-agent-knowledge")
records={}
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def gitstatus(root):return subprocess.check_output(["git","-C",str(root),"status","--porcelain","--untracked-files=all"]).decode()
with tempfile.TemporaryDirectory(prefix="war154-i4-smoke-",dir="/tmp") as tmp:
    env={**os.environ,"PATH":"/usr/bin:/bin","PDOCS_CACHE":tmp+"/pdocs","PYTHONDONTWRITEBYTECODE":"1","QMD_FORCE_CPU":"1","QMD_LLAMA_GPU":"off","CUDA_VISIBLE_DEVICES":"","GIT_CONFIG_GLOBAL":"/dev/null","GIT_CONFIG_NOSYSTEM":"1"}
    for k in ("QMD_BIN","LYCHEE_BIN","PDOCS_ENABLE_QMD"):env.pop(k,None)
    def cli(key,root,*args,qmd=False):
        cmd=[str(r/"bin/pdocs"),"--root",str(root),*args]
        start=time.monotonic();out=subprocess.run(cmd,env={**env,**({"PDOCS_ENABLE_QMD":"1"} if qmd else {})},cwd=tmp,capture_output=True,timeout=90)
        records[key]={"argv":cmd,"qmd":qmd,"rc":out.returncode,"ms":round((time.monotonic()-start)*1000,2),"stdout_bytes":len(out.stdout),"stdout":out.stdout.decode(),"stderr":out.stderr.decode()}
        v=json.loads(out.stdout);print(key,out.returncode,v.get("status"),records[key]["ms"],records[key]["stdout_bytes"],flush=True)
        return v
    try:
        rel="docs/validation/WAR-154-i1-20261125-EBllqD/I2-governance-priority-decision-20261125.md"
        sha="3114801c615811addea49e494132325adf868b3e776b0ba6e8763af414285b21"
        assert digest(p/rel)==sha
        v=cli("canvas-locate",p,"locate","--path",rel,"--tree",str(p),"--sha256",sha)
        assert v["status"]=="FOUND" and v["sha256"]==sha,v
        v=cli("canvas-read",p,"read","--tree",str(p),"--path",rel,"--sha256",sha,"--lines","6:11")
        assert v["status"]=="FOUND" and v["sha256"]==sha and "Hindsight Reflection" in v["text"],v
        assert v["text"].splitlines()==(p/rel).read_text().splitlines()[5:11]
        before=gitstatus(u);up="docs/architecture/unity-specialized-cli-extension.md";before_sha=digest(u/up)
        scope=["--scope","docs/architecture"]
        v=cli("unity-refresh-exact",u,*scope,"refresh")
        assert v["status"]=="COMPLETE" and v["lexical"]["status"]=="DISABLED",v
        v=cli("unity-exact",u,*scope,"search","--query","官方支持自定义命令")
        assert v["status"]=="FOUND" and any(s["path"]==up for x in v["results"] for s in x["sources"]),v
        v=cli("unity-locate",u,"locate","--path",up,"--tree",str(u),"--sha256",before_sha)
        assert v["status"]=="FOUND" and v["sha256"]==before_sha,v
        v=cli("unity-read",u,"read","--tree",str(u),"--path",up,"--sha256",before_sha,"--lines","7:10")
        assert v["status"]=="FOUND" and v["sha256"]==before_sha and "CliCommand" in v["text"],v
        assert v["text"].splitlines()==(u/up).read_text().splitlines()[6:10]
        v=cli("unity-qmd-refresh",u,*scope,"refresh",qmd=True)
        assert v["status"]=="COMPLETE" and v["lexical"]["status"]=="COMPLETE",v
        v=cli("unity-qmd-search",u,*scope,"search","--mode","lexical","--query","GSpawn",qmd=True)
        assert v["status"]=="FOUND" and any(s["path"]==up for x in v["results"] for s in x["sources"]),v
        v=cli("unity-qmd-miss",u,*scope,"search","--mode","lexical","--query","zzqmdtestnonexistentword",qmd=True)
        assert v["status"]=="NOT_FOUND",v
        v=cli("unity-audit",u,*scope,"audit","--links","--limit","10")
        assert v["status"] in ("COMPLETE","INCOMPLETE") and v.get("checked_files",0)>0,v
        assert digest(u/up)==before_sha and gitstatus(u)==before
        records["unity-originals_unchanged"]=True;print("SMOKE PASS")
    finally:(e/"installed-smoke.json").write_text(json.dumps(records,ensure_ascii=False,indent=2)+"\n")
