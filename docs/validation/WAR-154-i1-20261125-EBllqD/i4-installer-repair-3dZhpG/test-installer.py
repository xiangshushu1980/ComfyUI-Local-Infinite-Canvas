import os,subprocess,tempfile,sys,json
from pathlib import Path
w,old,e=map(Path,sys.argv[1:])
records=[]
realgit=subprocess.check_output(["which","git"],text=True).strip()
with tempfile.TemporaryDirectory(prefix="war154-i4-preflight-",dir="/tmp") as tmp:
    t=Path(tmp)
    for case in ("unstaged","staged","untracked","git-status-failed"):
        repo=t/case; subprocess.run([realgit,"clone","--quiet","--local","--no-hardlinks",str(w),str(repo)],check=True)
        home=t/(case+"-home");home.mkdir()
        env={**os.environ,"HOME":str(home),"GIT_CONFIG_GLOBAL":"/dev/null","GIT_CONFIG_NOSYSTEM":"1"}
        if case in ("unstaged","staged"):
            with (repo/"pdocs.py").open("a") as f:f.write("\n# dirty fixture\n")
            if case=="staged":subprocess.run([realgit,"-C",str(repo),"add","pdocs.py"],check=True,env=env)
        elif case=="untracked":(repo/"extra").write_text("fixture")
        else:
            shim=t/"shim";shim.mkdir()
            g=shim/"git";g.write_text('#!/bin/sh\nif [ "$1" = status ]; then exit 42; fi\nexec '+realgit+' "$@"\n');g.chmod(0o755)
            env["PATH"]=str(shim)+":"+env["PATH"]
        cmd=[str(repo/"install-local.sh"),str(old/"qmd"),str(old/"bin/lychee"),str(old/"bin/rg"),str(old/"bin/node")]
        r=subprocess.run(cmd,env=env,capture_output=True,text=True)
        no_release=not (home/".local/share/project-docs-cli/releases").exists()
        records.append(dict(case=case,rc=r.returncode,stdout=r.stdout,stderr=r.stderr,no_release=no_release))
        print(case,r.returncode,no_release,r.stderr.strip())
        assert r.returncode==2 and no_release and "refusing installation" in r.stderr
(e/"dirty-preflight.json").write_text(json.dumps(records,indent=2)+"\n")
