import os,sys,time,json,subprocess,hashlib
from pathlib import Path
f=Path(__file__).resolve().parent
repo=f/'repo'; linked=f/'linked'
tool='/home/sean/projects/project-docs-cli-worktrees/war-154-i1-repair/pdocs.py'
env=dict(os.environ,PDOCS_CACHE=str(f/'cache'),PYTHONDONTWRITEBYTECODE='1')
log=f/(sys.argv[1]+'.jsonl')
def record(x):
    with log.open('a') as h: h.write(json.dumps(x,ensure_ascii=False)+'\n')
def call(*args):
    start=time.time_ns()
    r=subprocess.run([sys.executable,tool,'--root',str(repo),*args],env=env,capture_output=True,text=True,timeout=20)
    end=time.time_ns()
    x=json.loads(r.stdout)
    record(dict(kind='cli',args=args,start_ns=start,end_ns=end,rc=r.returncode,result=x,stderr=r.stderr))
    return x,r.returncode
def flag(n): (f/n).touch()
def wait(n):
    end=time.monotonic()+20
    while not (f/n).exists():
        if time.monotonic()>end: raise RuntimeError('timeout '+n)
        time.sleep(.03)
def snapshot():
    files=list((f/'cache').rglob('snapshot.json'))
    assert len(files)==1,files
    x=json.loads(files[0].read_text()); c=x.get('complete')
    record(dict(kind='envelope',ns=time.time_ns(),complete=c,attempt=x.get('attempt') or x.get('last_attempt'),state=x.get('state')))
    return x
initial=json.loads((f/'initial-locate.json').read_text())
row=(initial.get('sources') or [initial])[0]
sha=row['sha256']; sid=row['source_id']; expected=(repo/'docs/stable.md').read_text()
if sys.argv[1]=='writer':
    wait('reader-ready')
    oldgit=(linked/'.git').read_bytes()
    try:
        for phase in ('success','failure','recovery'):
            if phase=='success':
                (repo/'docs/new.md').write_text('# Newly added\nWAR154-DUAL-NEW\n')
                for i in range(700):
                    (repo/'docs'/f'filler-{i:04d}.md').write_text(f'# Fixture {i}\n')
            elif phase=='failure':
                (linked/'.git').write_text('gitdir: /nonexistent/pdocs-war154-dual-fixture\n')
            else:
                (linked/'.git').write_bytes(oldgit)
            flag(phase+'-start'); wait(phase+'-reader-ready')
            x,rc=call('refresh'); snapshot()
            assert x['status']==('INCOMPLETE' if phase=='failure' else 'COMPLETE'),x
            flag(phase+'-done'); wait(phase+'-ack')
    finally:
        (linked/'.git').write_bytes(oldgit)
    flag('writer-pass')
elif sys.argv[1]=='reader':
    x,rc=call('read','--id',sha,'--source',sid)
    assert x['status']=='FOUND' and x['text']==expected and x['sha256']==sha,x
    flag('reader-ready')
    for phase,expected_gen in [('success',2),('failure',2),('recovery',3)]:
        wait(phase+'-start'); flag(phase+'-reader-ready')
        while not (f/(phase+'-done')).exists():
            x,rc=call('read','--id',sha,'--source',sid)
            assert x['status']=='FOUND' and x['text']==expected and x['sha256']==sha,x
            time.sleep(.03)
        x,rc=call('read','--id',sha,'--source',sid)
        assert x['status']=='FOUND' and x['text']==expected and x['sha256']==sha,x
        assert x['snapshot_generation']==expected_gen,x
        assert x['snapshot_state']==('INCOMPLETE' if phase=='failure' else 'FOUND') or (phase!='failure' and x['snapshot_state']=='COMPLETE'),x
        y,rc=call('search','--query','WAR154-DUAL-STABLE')
        assert y['generation']==expected_gen,y
        if phase=='failure':
            assert y['status']=='ERROR' and 'not a git repository' in y.get('error','') and not y.get('results'),y
            fallback,rc=call('search','--tree',str(repo),'--query','WAR154-DUAL-STABLE')
            assert fallback['status']=='INCOMPLETE' and fallback['generation']==expected_gen and fallback['results'][0]['sha256']==sha,fallback
        else:
            assert y['status']=='FOUND' and y['results'][0]['sha256']==sha,y
        snapshot(); flag(phase+'-ack')
    flag('reader-pass')
print(sys.argv[1]+' PASS')
