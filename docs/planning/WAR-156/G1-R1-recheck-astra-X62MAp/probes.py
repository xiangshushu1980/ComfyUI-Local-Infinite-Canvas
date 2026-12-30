"""Usage: python probes.py FROZEN_EXPORT G1_EXPORT I4_EXPORT. All writes use TemporaryDirectory."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

versions = dict(zip(("r1", "g1", "i4"), [Path(v).resolve() for v in sys.argv[1:]], strict=True))
tmp = tempfile.TemporaryDirectory(prefix="pdocs-r1-probes-")
base = Path(tmp.name)
env = dict(os.environ, HOME=str(base), GIT_CONFIG_GLOBAL="/dev/null", GIT_CONFIG_NOSYSTEM="1",
           QMD_FORCE_CPU="1", QMD_LLAMA_GPU="off", CUDA_VISIBLE_DEVICES="", PYTHONDONTWRITEBYTECODE="1")
env.pop("QMD_BIN", None)
def record(case, **data):
    print(json.dumps({"case": case, **data},ensure_ascii=False),flush=True)
def h(raw):
    return hashlib.sha256(raw).hexdigest()
def put(repo, path, raw):
    target=repo/path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(raw)
def git(repo, *args):
    return subprocess.check_output(["git","-C",str(repo),*args],stderr=subprocess.PIPE,env=env)
def make(name, files):
    repo=base/name
    repo.mkdir()
    for args in [("init","-b","main"),("config","user.name","review"),("config","user.email","review@invalid")]:
        git(repo,*args)
    for path,raw in files.items():
        put(repo,path,raw)
    git(repo,"add",".")
    git(repo,"commit","-m","fixture baseline")
    return repo
def cli(tag,repo,*args,version="r1"):
    args=list(map(str,args))
    cmd=[sys.executable,"-B",str(versions[version]/"pdocs.py"),"--root",str(repo),*args]
    p=subprocess.run(cmd,env={**env,"PDOCS_CACHE":str(base/("cache-"+version))},capture_output=True)
    result=json.loads(p.stdout)
    record(tag, version=version, repo=repo.name, args=args, rc=p.returncode, bytes=len(p.stdout), result=result)
    return result
# Exercise byte budget exactly at the supported threshold, then one byte above it.
sc=["scope"+str(i)+"x"*191 for i in range(10)]
size=lambda s: len((json.dumps(s,indent=2,ensure_ascii=False)+"\n").encode())
sc[-1]+="y"*(2048-size(sc))
assert size(sc)==2048 and len(sc[-1])<=255
r=make("budget",{"anchor":b"x"})
wanted=set()
for i,s in enumerate(sc):
    for n in range(2):
        path=s+f"/w{n}.md"
        put(r,path,f"{i}:{n}".encode())
        wanted.add(path)
opts=[a for s in sc for a in ("--scope",s)]
init=cli("limit.init",r,*opts,"checkpoint","init","--empty")
assert init["advanced"] and init["checkpoint_revision"]
for mode in [("--baseline","HEAD"),("--checkpoint",)]:
    offset=0
    seen=[]
    pages=0
    while offset is not None:
        row=cli("limit.page",r,*opts,"changes",*mode,"--limit",100,"--offset",offset)
        assert row["status"]=="COMPLETE" and row["returned"] and row["counts"]["added"]==len(wanted)
        assert row["next_offset"] in (None,offset+row["returned"])
        assert len((json.dumps(row,ensure_ascii=False,indent=2)+"\n").encode())<=8192
        if mode==("--checkpoint",): assert row["checkpoint_revision"]==init["checkpoint_revision"]
        seen.extend(x["path"] for x in row["changes"] if x["kind"]=="added")
        offset=row["next_offset"]; pages+=1
    assert len(seen)==len(wanted) and set(seen)==wanted and pages>1
    record("limit.truth", scope_bytes=size(sc), baseline=mode, pages=pages, matched=len(seen))
path=sc[0]+"/w0.md"
done=cli("limit.confirm",r,*opts,"checkpoint","confirm","--revision",init["checkpoint_revision"],"--accept",path,h((r/path).read_bytes()))
assert done["advanced"] and init["checkpoint_revision"]!=done["checkpoint_revision"]
large=sc.copy()
large[-1]+="z"
(r/large[-1]).mkdir()
opts=[a for s in large for a in ("--scope",s)]
def inventory():
    root=base/"cache-r1"
    return {str(p.relative_to(root)):h(p.read_bytes()) if p.is_file() else None for p in root.rglob("*")}
before=inventory()
for args in [("changes","--baseline","HEAD"),("checkpoint","init","--empty"),("changes","--checkpoint"),("checkpoint","confirm","--revision",done["checkpoint_revision"],"--accept",path,h((r/path).read_bytes()))]:
    row=cli("limit.over",r,*opts,*args)
    assert row["status"]=="INCOMPLETE" and "2048" in row["error"]
assert before==inventory()
record("limit.over-truth",scope_bytes=size(large),cache_tree_equal=True)

# Whole old and current raw bytes deliberately compete with a homonymous title path.
block=b"## Evidence\nunique bytes\n"
old=b"# A\n"+block+b"# B\n## Evidence\ndifferent bytes\n"
new=b"# B\n"+block
r=make("conflict",{"docs/old.md":old})
put(r,"docs/new.md",new)
put(r,"docs/old.md",old.replace(block,b"",1))
record("conflict.truth",old=old.decode(),new=new.decode(),old_lines=[2,3],new_lines=[2,3],
       block_sha=h(block),once_each=old.count(block)==new.count(block)==1)
for v in ("g1","r1"):
    cli("conflict.compare",r,"outline","--path","docs/new.md","--baseline","HEAD","--old-path","docs/old.md",version=v)
# Two indistinguishable origin blocks, no path or parent match.
old=b"# A\n"+block+b"# B\n"+block
r=make("ambiguous-cross",{"docs/old.md":old})
put(r,"docs/new.md",b"# C\n"+block)
cli("ambiguous.cross",r,"outline","--path","docs/new.md","--baseline","HEAD","--old-path","docs/old.md")
# Direct & indexed read, exact & regex search and outline use a common source oracle.
r=make("lines",{"docs/anchor.txt":b"x"})
for name,sep in [("lf","\n"),("crlf","\r\n"),("cr","\r")]:
    body="text\u2028# phantom\u0085tail\u2029end"
    lines=["# A",body,"```","# fake","```","# B","evidence_"+name+"_end"]
    path="docs/"+name+".md"
    raw=sep.join(lines).encode()
    put(r,path,raw)
    row=cli(name+".outline",r,"outline","--path",path)
    assert [(s["title_path"],s["line_start"],s["line_end"]) for s in row["sections"]]==[(["A"],1,5),(["B"],6,7)]
    a,b=row["sections"]
    assert a["direct_sha256"]==h((sep.join(lines[1:5])+sep).encode())
    assert b["subtree_sha256"]==h(sep.join(lines[5:]).encode()) and row["new_sha256"]==h(raw)
    assert cli(name+".section",r,"read","--tree",r,"--path",path,"--section","B")["text"]==sep.join(lines[5:])
    assert cli(name+".body",r,"read","--tree",r,"--path",path,"--lines","2:2")["text"]==body+sep
for v in ("r1","i4","g1"):
    cli("retrieval.refresh",r,"refresh",version=v)
    for name in ("lf","crlf","cr"):
        term="evidence_"+name+"_end"
        row=cli(name+".exact",r,"search","--query",term,"--tree",r,version=v)
        # Select the case by explicit path (lf/cr prefixes may have other hits).
        item,source=next((item,s) for item in row["results"] for s in item["sources"] if s["path"]=="docs/"+name+".md")
        n=source["line"]
        cli(name+".follow-hit",r,"read","--id",item["doc_id"],"--source",source["source_id"],"--lines",f"{n}:{n}",version=v)
        cli(name+".regex",r,"search","--mode","regex","--query","^"+term+"$","--tree",r,version=v)
# Live ignore rule added after indexing; a tracked wildcard neighbour is present.
r=make("search-ignore",{"docs/n1.md":b"# tracked\n","docs/n[2].md":b"# tracked control\n"})
key="docs/n[1].md"
put(r,key,b"# marker_literal\n")
for v in ("i4","g1","r1"):
    cli("eligibility.refresh",r,"refresh",version=v)
put(r,".gitignore",b"docs/n*.md\n")
record("eligibility.truth",ignored=git(r,"ls-files","--others","--ignored","--exclude-standard").decode(),
       tracked=git(r,"ls-files").decode())
for v in ("i4","g1","r1"):
    for mode in ("exact","regex"):
        cli("eligibility."+mode,r,"search","--query","marker_literal","--mode",mode,version=v)
    cli("eligibility.read",r,"read","--tree",r,"--path",key,version=v)
    cli("eligibility.tracked",r,"read","--tree",r,"--path","docs/n[2].md",version=v)
record("complete", frozen_pdocs_sha=h((versions["r1"]/"pdocs.py").read_bytes()))
