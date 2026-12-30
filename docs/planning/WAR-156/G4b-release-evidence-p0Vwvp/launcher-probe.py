import hashlib, json, os, subprocess, tempfile, shutil
from pathlib import Path
r=Path(os.environ['R'])
with tempfile.TemporaryDirectory(prefix='g4b-launcher-') as t:
    base=Path(t); repo=base/'repo';repo.mkdir()
    poison=base/'poison';poison.mkdir()
    (poison/'markdown_it.py').write_text('raise RuntimeError("ambient parser must not load")\n')
    env={**os.environ,'PDOCS_CACHE':str(base/'cache'),'PYTHONPATH':str(poison),'HOME':str(base)}
    for key in ('QMD_BIN','PDOCS_ENABLE_QMD','LYCHEE_BIN','PYTHONHOME','VIRTUAL_ENV'):
        env.pop(key,None)
    def git(*args):
        return subprocess.check_output(['git','-C',str(repo),*args],env=env,stderr=subprocess.STDOUT).decode().strip()
    git('init','-b','main');git('config','user.name','Fixture');git('config','user.email','fixture@example.invalid')
    (repo/'docs').mkdir();a=repo/'docs/INDEX.md';b=repo/'docs/guide.md'
    a.write_text('# Index\n\n[Guide](guide.md#guide)\n');b.write_text('# Guide\n\nverified fixture fact\n')
    git('add','.');git('commit','-m','isolated fixture');commit=git('rev-parse','HEAD')
    def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
    def cmd(*args,status='COMPLETE',launcher=r/'bin/pdocs'):
        p=subprocess.run([str(launcher),'--root',str(repo),'--scope','docs',*args],env=env,capture_output=True,text=True)
        try: out=json.loads(p.stdout)
        except Exception: raise AssertionError((args,p.returncode,p.stdout,p.stderr))
        assert out['status']==status,(args,p.returncode,out,p.stderr)
        print(args[0],args[1:3],out['status'],p.returncode,flush=True)
        return out
    cmd('locate','--path','docs/guide.md',status='FOUND')
    cmd('read','--tree',str(repo),'--path','docs/guide.md','--sha256',sha(b),'--lines','3:3',status='FOUND')
    cmd('changes','--checkpoint',status='UNINITIALIZED')
    init=cmd('checkpoint','init','--baseline',commit)
    assert cmd('changes','--checkpoint')['counts']['modified']==0
    old=sha(b);b.write_text('# Guide\n\nverified fixture fact\nnew fact\n')
    pending=cmd('changes','--checkpoint')
    assert pending['counts']['modified']==1
    cmd('outline','--path','docs/guide.md','--sha256',sha(b),'--baseline',commit,'--old-sha256',old)
    assert cmd('references','--path','docs/guide.md','--direction','incoming')['reference_count']==1
    assert cmd('structure','--index','docs/INDEX.md')['not_reached_count']==0
    cmd('duplicates')
    cmd('checkpoint','confirm','--revision',pending['checkpoint_revision'],'--accept','docs/guide.md',sha(b))
    assert cmd('changes','--checkpoint')['counts']['modified']==0
    assert cmd('audit','--links')['broken_count']==0
    # Deliberately missing bundle, without host site-packages, is an explicit MISSING.
    stripped=base/'stripped';(stripped/'bin').mkdir(parents=True)
    shutil.copy2(r/'pdocs.py',stripped/'pdocs.py');shutil.copy2(r/'bin/pdocs',stripped/'bin/pdocs')
    cmd('references',status='MISSING',launcher=stripped/'bin/pdocs')
    cmd('structure',status='MISSING',launcher=stripped/'bin/pdocs')
    cmd('locate','--path','docs/guide.md',status='FOUND',launcher=stripped/'bin/pdocs')
    print('LAUNCHER_SMOKE_PASS',flush=True)
