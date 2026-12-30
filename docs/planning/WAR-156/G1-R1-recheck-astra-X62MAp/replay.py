"""Run with python3 independent-fixtures.py /path/to/frozen/pdocs.py > independent-results.jsonl."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

cli = Path(sys.argv[1]).resolve()
temp = tempfile.TemporaryDirectory(prefix="war156-g1-fixture-", dir="/tmp")
base = Path(temp.name)
env = dict(os.environ, PDOCS_CACHE=str(base / "cache"), GIT_CONFIG_GLOBAL="/dev/null",
           GIT_CONFIG_NOSYSTEM="1", PYTHONDONTWRITEBYTECODE="1", CUDA_VISIBLE_DEVICES="",
           GIT_OPTIONAL_LOCKS="0")
env.pop("QMD_BIN", None)
def digest(blob):
    return hashlib.sha256(blob).hexdigest()
def log(label, **fields):
    print(json.dumps(dict(case=label, **fields), ensure_ascii=False), flush=True)
def git(repo, *args):
    return subprocess.run(["git", "-C", str(repo), *args], env=env, capture_output=True,
                          check=True).stdout.decode().strip()
def file(repo, rel, raw):
    p = repo / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(raw)
    return p
def make(name, files=None):
    repo = base / name
    repo.mkdir()
    git(repo, "init", "-b", "main")
    git(repo, "config", "user.name", "Fixture")
    git(repo, "config", "user.email", "fixture@example.invalid")
    for rel, raw in (files or {}).items():
        file(repo, rel, raw)
    if files:
        git(repo, "add", ".")
        git(repo, "commit", "-m", "accepted")
    return repo
def cmd(label, repo, *args, optional_locks=False):
    e = dict(env)
    if optional_locks:
        e.pop("GIT_OPTIONAL_LOCKS", None)
    proc = subprocess.run([sys.executable, "-B", str(cli), "--root", str(repo), *map(str, args)],
                          env=e, capture_output=True)
    body = json.loads(proc.stdout)
    log(label, args=list(map(str,args)), rc=proc.returncode, stdout_bytes=len(proc.stdout),
        result=body, stderr=proc.stderr.decode())
    return body
def cpfile(repo):
    return next(p for p in (base / "cache").glob("*/maintenance/*.json")
                if json.loads(p.read_bytes())["key"]["tree"] == str(repo))


def evidence_state(label, repo, key):
    data = cpfile(repo).read_bytes()
    state = json.loads(data)
    log(label, path=key, accepted_sha=state["files"].get(key), state_sha=digest(data),
        revision=state["revision"], sequence=state["sequence"])
    return data

def cache_inventory():
    root = base/"cache"
    return {str(p.relative_to(root)): (digest(p.read_bytes()) if p.is_file() else None)
            for p in root.rglob("*")}

def real_delete(prefix, repo, key, rev, expected):
    before = evidence_state(prefix+".before-delete", repo, key)
    (repo/key).unlink()
    res = cmd(prefix+".real-delete",repo,"changes","--checkpoint")
    assert res["status"] == "COMPLETE" and [(x["path"],x["kind"],x["old_sha256"]) for x in res["changes"]] == [(key,"deleted",expected)]
    done = cmd(prefix+".confirm-real",repo,"checkpoint","confirm","--revision",rev,"--delete",key,expected)
    assert done["advanced"] and done["checkpoint_revision"] != rev
    after = evidence_state(prefix+".after-delete",repo,key)
    assert key not in json.loads(after)["files"]
    assert not cmd(prefix+".zero",repo,"changes","--checkpoint")["changes"]

# Sparse-checkout has positive index evidence that the old blob is retained.
r = make("sparse", {"docs/show/a.md": b"A", "docs/hidden/b.md": b"B"})
rev = cmd("sparse.init", r, "checkpoint", "init", "--baseline", "HEAD")["checkpoint_revision"]
before = evidence_state("sparse.before",r,"docs/hidden/b.md")
git(r, "sparse-checkout", "set", "--cone", "docs/show")
log("sparse.git-truth", index=git(r,"ls-files","-t"), porcelain=git(r,"status","--porcelain"),
    retained=git(r,"show","HEAD:docs/hidden/b.md"))
cmd("sparse.git", r, "changes", "--baseline", "HEAD")
cmd("sparse.pending", r, "changes", "--checkpoint")
cmd("sparse.confirm", r, "checkpoint", "confirm", "--revision", rev, "--delete", "docs/hidden/b.md", digest(b"B"))
cmd("sparse.after", r, "changes", "--checkpoint")
assert before == evidence_state("sparse.rejected-state",r,"docs/hidden/b.md")
git(r, "sparse-checkout", "disable")
cmd("sparse.restored", r, "changes", "--checkpoint")

real_delete("sparse",r,"docs/hidden/b.md",rev,digest(b"B"))

# Overlapping requested scopes, a parent remains visible.
r = make("overlap", {"docs/a.md": b"a", "docs/sub/b.md": b"b"})
scopes = ("--scope", "docs", "--scope", "docs/sub")
rev = cmd("overlap.init", r,*scopes,"checkpoint","init","--baseline","HEAD")["checkpoint_revision"]
before=evidence_state("overlap.before",r,"docs/sub/b.md")
(r/"docs/sub").rename(r/"out")
cmd("overlap.git", r,*scopes,"changes","--baseline","HEAD")
cmd("overlap.checkpoint", r,*scopes,"changes","--checkpoint")
cmd("overlap.confirm", r,*scopes,"checkpoint","confirm","--revision",rev,"--delete","docs/sub/b.md",digest(b"b"))

assert before == evidence_state("overlap.after",r,"docs/sub/b.md")

# Registered path now belongs to a different repository with a resolvable HEAD.
r = make("identity", {"docs/a.md": b"# Original\n"})
w = base / "registered"
git(r,"worktree","add","--detach",str(w),"HEAD")
w.rename(base/"saved-tree")
make("registered", {"docs/a.md": b"# Foreign\n"})
log("identity.truth", registration=git(r,"worktree","list","--porcelain"),
    actual_repo=git(w,"rev-parse","--absolute-git-dir"), real_repo=git(r,"rev-parse","--absolute-git-dir"))
cmd("identity.changes",r,"changes","--tree",w,"--baseline","HEAD")
cmd("identity.outline",r,"outline","--tree",w,"--path","docs/a.md","--baseline","HEAD")

# New repository, explicit empty initialization.
r = make("unborn")
file(r,"docs/a.md",b"# WIP")
cmd("unborn.pending",r,"changes","--checkpoint")
cmd("unborn.init",r,"checkpoint","init","--empty")
cmd("unborn.after",r,"changes","--checkpoint")
log("unborn.git-truth", porcelain=git(r,"status","--porcelain"), state_exists=any(
    json.loads(p.read_bytes())["key"]["tree"]==str(r) for p in (base/"cache").glob("*/maintenance/*.json")))

# Untracked WIP, dry reads, real mode 000, re-observation, partial confirmation, isolation.
r = make("lifecycle", {"docs/main.md":b"# Main\n","docs/area/b.md":b"b0","docs/keep.md":b"keep"})
rev = cmd("life.init",r,"checkpoint","init","--baseline","HEAD")["checkpoint_revision"]
state = cpfile(r)
initial = state.read_bytes()
file(r,"docs/area/b.md",b"b1")
git(r,"add","docs/area/b.md")
file(r,"docs/area/b.md",b"b2")
u = file(r,"docs/u.md",b"v1")
def confirm(label, rev, *args):
    return cmd(label,r,"checkpoint","confirm","--revision",rev,*args)
cmd("life.refresh",r,"refresh")
cmd("life.read",r,"read","--tree",r,"--path","docs/main.md")
assert state.read_bytes() == initial
u.chmod(0)
try:
    res = cmd("life.permission",r,"changes","--checkpoint")
    assert res["status"] == "INCOMPLETE"
    assert confirm("life.permission-refusal",rev,"--accept","docs/area/b.md",digest(b"b2"))["status"] == "INCOMPLETE"
    assert state.read_bytes() == initial
finally:
    u.chmod(0o600)
assert confirm("life.wrong-sha",rev,"--accept","docs/area/b.md",digest(b"b2"),"--accept","docs/u.md",digest(b"v0"))["status"] == "STALE"
assert state.read_bytes() == initial
rev2 = confirm("life.partial",rev,"--accept","docs/u.md",digest(b"v1"))["checkpoint_revision"]
assert confirm("life.old-revision",rev,"--accept","docs/area/b.md",digest(b"b2"))["status"] == "STALE"
res = cmd("life.partial-pending",r,"changes","--checkpoint")
assert [(c["path"],c["git_status"]) for c in res["changes"]] == [("docs/area/b.md",["MM"])]
u.write_bytes(b"v2")
res = cmd("life.u2",r,"changes","--checkpoint")
assert any(c["old_sha256"] == digest(b"v1") and c["new_sha256"] == digest(b"v2") for c in res["changes"])
rev3 = confirm("life.accept-u2",rev2,"--accept","docs/u.md",digest(b"v2"))["checkpoint_revision"]
u.rename(r/"docs/v.md")
res = cmd("life.renamed",r,"changes","--checkpoint")
assert res["counts"]["rename_candidates"] == 1
rev4 = confirm("life.accept-rename",rev3,"--accept","docs/v.md",digest(b"v2"),"--delete","docs/u.md",digest(b"v2"),"--accept","docs/area/b.md",digest(b"b2"))["checkpoint_revision"]
for i in range(2):
    assert not cmd("life.zero-"+str(i),r,"changes","--checkpoint")["changes"]
assert not confirm("life.noop",rev4,"--accept","docs/v.md",digest(b"v2"))["advanced"]
w = base/"life-linked"
git(r,"worktree","add","--detach",str(w),"HEAD")
assert cmd("life.tree",r,"changes","--tree",w,"--checkpoint")["status"] == "UNINITIALIZED"
assert cmd("life.scope",r,"--scope","docs/area","changes","--checkpoint")["status"] == "UNINITIALIZED"
w.rename(base/"life-gone")
assert cmd("life.gone",r,"changes","--tree",w,"--checkpoint")["status"] == "INCOMPLETE"
state.unlink()
assert cmd("life.lost",r,"changes","--checkpoint")["status"] == "UNINITIALIZED"
cmd("life.rebuilt",r,"checkpoint","init","--baseline","HEAD")
assert {x["path"] for x in cmd("life.rebuilt-pending",r,"changes","--checkpoint")["changes"]} == {"docs/v.md","docs/area/b.md"}

# Confirm unknown for ignored/symlink/nested replacements plus independent page truth.
r = make("boundaries", {f"docs/{name}":b"old" for name in ("ignored.md","link/x.md","vendor/x.md","keep.md")})
git(r,"rm","--cached","docs/ignored.md")
file(r,"docs/.gitignore",b"ignored.md\n")
(r/"docs/link").rename(base/"linksaved")
(r/"docs/link").symlink_to(base/"linksaved",target_is_directory=True)
git(r/"docs/vendor","init","-b","main")
off=0
all_rows=[]
entries=[]
while off is not None:
    res=cmd("boundaries.page",r,"changes","--baseline","HEAD","--offset",off,"--limit","2")
    assert res["status"]=="INCOMPLETE"
    entries.extend(sum((res[k] for k in ("changes","excluded","diagnostics")),[]))
    all_rows.extend(res["changes"])
    off=res["next_offset"]
assert len(entries)==res["total_entries"]
assert {(x["path"],x["kind"]) for x in all_rows} == {("docs/"+n,"unknown") for n in ("ignored.md","link/x.md","vendor/x.md")}

# Independent section byte oracle, cross-file evidence, missing evidence.
r=make("outline",{"docs/old.md":b"# P\r\nintro\r\n## Child\r\n~~~md\r\n# fake\r\n~~~\r\nlast"})
part=b"## Child\r\n~~~md\r\n# fake\r\n~~~\r\nlast"
file(r,"docs/new.md",b"# Q\r\n"+part)
res=cmd("sections.cross-file",r,"outline","--path","docs/new.md","--baseline","HEAD","--old-path","docs/old.md")
assert len(res["sections"])==2 and res["sections"][1]["direct_sha256"]==digest(part.split(b"\r\n",1)[1])
assert res["sections"][1]["subtree_sha256"]==digest(part)
assert any(x["kind"]=="moved_candidate" for x in res["section_changes"])
for args in [("--old-sha256",digest(part)),("--baseline","HEAD","--old-path","docs/absent.md")]:
    missing=cmd("sections.missing",r,"outline","--path","docs/new.md",*args)
    assert missing["status"]=="INCOMPLETE" and not missing["section_changes"]
def outline(label,raw):
    file(r,"docs/new.md",raw)
    return cmd(label,r,"outline","--path","docs/new.md")
outline("sections.unicode-line", "# A\nbody\u2028# invented\n# B\n".encode())
outline("sections.cr-fence",b"# A\r```\r# fake\r```\r# B\r")

# Duplicate parent titles. Subtrees (including Child) are unchanged after swapping
# the child under another identifiable parent. Keep both parent bodies distinct.
before = b"# P\nred\n## Child\nleaf\n# P\nblue\n"
after = b"# P\nred\n# P\nblue\n## Child\nleaf\n"
evidence=file(base,"parents-old.md",before)
file(r,"docs/new.md",after)
cmd("sections.duplicate-parents",r,"outline","--path","docs/new.md","--old-file",evidence,"--old-sha256",digest(before))

# Read-only CLI with the user's normal Git settings. Trigger stat-cache refresh.
r=make("index",{"docs/a.md":b"identical"})
p=r/"docs/a.md"
st=p.stat()
os.utime(p,ns=(st.st_atime_ns,st.st_mtime_ns-3000000000))
idx=r/".git/index"
before=digest(idx.read_bytes())
cmd("index.changes",r,"changes","--baseline","HEAD",optional_locks=True)
log("index.after",before=before,after=digest(idx.read_bytes()),index_blob=git(r,"rev-parse",":docs/a.md"),head_blob=git(r,"rev-parse","HEAD:docs/a.md"))

# Read metadata overflow even when there are no matching rows. All scopes exist.
r = make("metadata",{"anchor.txt":b"x"})
scopes=["area-"+str(i)+"-"+("z"*190) for i in range(25)]
for scope in scopes:
    (r/scope).mkdir()
opts=sum((["--scope",s] for s in scopes),[])
inventory=cache_inventory()
cmd("pages.metadata",r,*opts,"changes","--baseline","HEAD","--limit","1")

assert inventory == cache_inventory()

# Compare unchanged duplicate blocks at the very same locations: independent edit.
r=make("dupes",{"docs/n.md":b"# Repeat\nx\n# Repeat\nx\n# Real\nold\n"})
file(r,"docs/n.md",b"# Repeat\nx\n# Repeat\nx\n# Real\nnew\n")
cmd("sections.unchanged-duplicates",r,"outline","--path","docs/n.md","--baseline","HEAD")

# The explicit old path is a different document, but the heading breadcrumb
# is identical. The preserved raw block moves from lines 3-4 to lines 1-2.
r=make("cross-same-title",{"docs/old.md":b"# Intro\nintro\n# Evidence\nsource evidence\n# More\nmore\n"})
file(r,"docs/new.md",b"# Evidence\nsource evidence\n")
file(r,"docs/old.md",b"# Intro\nintro\n# More\nmore\n")
cmd("sections.cross-same-path",r,"outline","--path","docs/new.md","--baseline","HEAD","--old-path","docs/old.md")
log("sections.cross-truth", old_lines=[3,4],new_lines=[1,2],raw_sha=digest(b"# Evidence\nsource evidence\n"))

# Overflow in the success response after a checkpoint mutation, and in
# read-back: even an empty/one-row page cannot yield the revision.
r=make("metadata-state",{"anchor.txt":b"x"})
scopes=["d"+str(i)+"-"+("area"*49) for i in range(42)]
for scope in scopes:
    (r/scope).mkdir()
file(r,scopes[-1]+"/pending.md",b"pending")
opts=sum((["--scope",s] for s in scopes),[])
inventory=cache_inventory()
cmd("pages.init-overflow",r,*opts,"checkpoint","init","--empty")
log("pages.init-on-disk",checkpoint_exists=any(json.loads(p.read_bytes())["key"]["tree"]==str(r) for p in (base/"cache").glob("*/maintenance/*.json")), cache_tree_identical=inventory==cache_inventory())
cmd("pages.pending-overflow",r,*opts,"changes","--checkpoint","--limit","1")
cmd("pages.second-init",r,*opts,"checkpoint","init","--empty")

assert inventory == cache_inventory()

# Duplicate contents do not establish unique rename candidates. Staged content
# and committed-but-unaccepted content remain distinguishable.
r=make("candidate",{"docs/a.md":b"same","docs/b.md":b"same","docs/keep.md":b"v0"})
h=git(r,"rev-parse","HEAD")
file(r,"docs/keep.md",b"v1")
git(r,"add","docs/keep.md")
git(r,"commit","-m","new, not accepted")
(r/"docs/a.md").rename(r/"docs/new1.md")
(r/"docs/b.md").rename(r/"docs/new2.md")
res=cmd("candidates.ambiguous",r,"changes","--baseline",h)
assert res["counts"] == dict(added=2,modified=1,deleted=2,unknown=0,unchanged=0,rename_candidates=0)
assert not any("rename_candidate_from" in x or "rename_candidate_to" in x for x in res["changes"])

# Oversized section row must fail explicitly and terminate the cursor.
file(r,"docs/long.md",b"# "+b"x"*10000+b"\nbody\n")
res=cmd("pages.oversized-row",r,"outline","--path","docs/long.md","--limit","1")
assert res["status"]=="INCOMPLETE" and res["next_offset"] is None

# Select a scope containing ignored content only.
r=make("ignored-scope",{"docs/anchor.md":b"x"})
file(r,".gitignore",b"docs/ignore/\n")
file(r,"docs/ignore/new.md",b"excluded")
cmd("ignored.scoped",r,"--scope","docs/ignore","changes","--baseline","HEAD")

# Git check-ignore's index lookup matches a tracked neighbour through the []
# pathspec; --no-index reports the actual rule on the literal pathname.
r=make("brackets",{"docs/n1.md":b"# tracked\n"})
key="docs/n[1].md"
p=file(r,key,b"# accepted WIP\n")
rev=cmd("literal.init",r,"checkpoint","init","--baseline","HEAD")["checkpoint_revision"]
rev=cmd("literal.accept",r,"checkpoint","confirm","--revision",rev,"--accept",key,digest(p.read_bytes()))["checkpoint_revision"]
file(r,".gitignore",b"docs/n*.md\n")
before=evidence_state("literal.before",r,key)
log("literal.truth",matches=git(r,"check-ignore","--no-index","-v","--",key),
    tracked=git(r,"ls-files"),ignored=git(r,"ls-files","--others","--ignored","--exclude-standard"))
cmd("literal.present",r,"changes","--checkpoint")
cmd("literal.outline",r,"outline","--path",key)
p.unlink()
cmd("literal.absent",r,"changes","--checkpoint")
cmd("literal.confirm",r,"checkpoint","confirm","--revision",rev,"--delete",key,digest(b"# accepted WIP\n"))
cmd("literal.after",r,"changes","--checkpoint")

assert before == evidence_state("literal.rejected-state",r,key)
(r/".gitignore").unlink()
file(r,key,b"# accepted WIP\n")
cmd("literal.restored",r,"changes","--checkpoint")
real_delete("literal",r,key,rev,digest(b"# accepted WIP\n"))

# Without a similarly named tracked file the otherwise identical refusal is correct.
r=make("literal-control",{"docs/keep.md":b"# tracked\n"})
p=file(r,key,b"# accepted WIP\n")
rev=cmd("literal-control.init",r,"checkpoint","init","--baseline","HEAD")["checkpoint_revision"]
rev=cmd("literal-control.accept",r,"checkpoint","confirm","--revision",rev,"--accept",key,digest(p.read_bytes()))["checkpoint_revision"]
file(r,".gitignore",b"docs/n*.md\n")
p.unlink()
assert cmd("literal-control.absent",r,"changes","--checkpoint")["status"]=="INCOMPLETE"
assert cmd("literal-control.confirm",r,"checkpoint","confirm","--revision",rev,"--delete",key,digest(b"# accepted WIP\n"))["status"]=="INCOMPLETE"
# Loss of the checkpoint and an old accepted untracked document. Only the
# operator's explicit commit survives. Do not infer historical WIP acceptance.
r=make("loss",{"docs/main.md":b"# Main"})
u=file(r,"docs/tmp.md",b"unique accepted wip")
rev=cmd("loss.init",r,"checkpoint","init","--baseline","HEAD")["checkpoint_revision"]
cmd("loss.accept",r,"checkpoint","confirm","--revision",rev,"--accept","docs/tmp.md",digest(u.read_bytes()))
cpfile(r).unlink()
u.unlink()
cmd("loss.direct-rebuild",r,"checkpoint","init","--baseline","HEAD")
cmd("loss.after",r,"changes","--checkpoint")

# Only one exclusion is present in the filesystem. Observe the cursor over it.
r=make("one-link",{"docs/a.md":b"# Main"})
(r/"docs/z.md").symlink_to("a.md")
res=cmd("pages.one-link.0",r,"changes","--baseline","HEAD","--limit","1")
if res["next_offset"] is not None:
    cmd("pages.one-link.1",r,"changes","--baseline","HEAD","--limit","1","--offset",res["next_offset"])

# Control for potential Git stat-cache side effects.
r=make("index-control",{"docs/a.md":b"identical"})
p=r/"docs/a.md"
st=p.stat()
os.utime(p,ns=(st.st_atime_ns,st.st_mtime_ns-3000000000))
before=digest((r/".git/index").read_bytes())
cmd("index-control.changes",r,"changes","--baseline","HEAD")
log("index-control.after",before=before,after=digest((r/".git/index").read_bytes()))

# Literal scope positive control with a wildcard-shaped directory name.
r=make("literal-scope",{"docs/[a]/x.md":b"old","docs/a/x.md":b"unrelated"})
file(r,"docs/[a]/x.md",b"new")
file(r,"docs/a/x.md",b"foreign")
res=cmd("literal-scope.only",r,"--scope","docs/[a]","changes","--baseline","HEAD")
assert [x["path"] for x in res["changes"]] == ["docs/[a]/x.md"]
# Identify which Git read causes the index-byte change, then verify a bounded fix.
for name, disable_refresh in [("default",False),("no-auto-refresh",True)]:
    r=make("diff-"+name,{"docs/a.md":b"identical"})
    p=r/"docs/a.md"
    st=p.stat()
    os.utime(p,ns=(st.st_atime_ns,st.st_mtime_ns-3000000000))
    idx=r/".git/index"
    original=digest(idx.read_bytes())
    args=["-c","diff.autoRefreshIndex=false"] if disable_refresh else []
    git(r,*args,"--literal-pathspecs","diff","--name-only","-z","HEAD","--","docs")
    after_diff=digest(idx.read_bytes())
    git(r,"--literal-pathspecs","status","--porcelain=v1","-z","--no-renames","--untracked-files=all","--","docs")
    log("index.isolate."+name,before=original,after_diff=after_diff,after_status=digest(idx.read_bytes()))
log("all-completed",fixtures="temporary repositories",cli_sha256=digest(cli.read_bytes()))
