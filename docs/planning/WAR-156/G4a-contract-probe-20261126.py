import os, subprocess, json, tempfile, sys, hashlib, shlex
from pathlib import Path
root=Path.cwd()
skill=root/'skills/project-docs'
prod=Path('/home/sean/.pi/agent/skills/project-docs')
old=(prod/'SKILL.md').read_text()
candidate=(skill/'SKILL.md').read_text()
# Check all pre-existing rules remain present (only insertions).
cursor=0
for line in old.splitlines(keepends=True):
    pos=candidate.find(line,cursor)
    assert pos>=0,repr(line)
    cursor=pos+len(line)
assert (prod/'agents/openai.yaml').read_bytes()==(skill/'agents/openai.yaml').read_bytes()
ref=skill/'references/incremental-maintenance.md'
assert 'references/incremental-maintenance.md' in candidate and ref.is_file()
assert subprocess.check_output(['git','diff','--name-only']).decode().strip()==''  # no tracked runtime changes yet
print('existing_skill_rules_preserved',True)
print('agent_policy_unchanged',True)
print('candidate_skill_bytes',len((skill/'SKILL.md').read_bytes()))
print('on_demand_reference_bytes',len(ref.read_bytes()))
with tempfile.TemporaryDirectory(prefix='g4a-contract-') as scratch:
    s=Path(scratch); repo=s/'repo'; repo.mkdir(); cache=s/'cache'
    env={**os.environ,'PDOCS_CACHE':str(cache),'PYTHONDONTWRITEBYTECODE':'1'}
    def git(*args):
        return subprocess.check_output(['git','-C',str(repo),*args],stderr=subprocess.STDOUT).decode().strip()
    git('init','-b','main');git('config','user.email','fixture@example.invalid');git('config','user.name','Fixture')
    (repo/'docs').mkdir();(repo/'knowledge').mkdir()
    f=repo/'docs/guide.md'; f.write_text('# Guide\n\n[Topic](../knowledge/topic.md#topic)\n')
    k=repo/'knowledge/topic.md'; k.write_text('# Topic\n\nExisting fact.\n')
    idx=repo/'docs/INDEX.md';idx.write_text('# Index\n\n[Guide](guide.md)\n')
    git('add','.');git('commit','-m','accepted isolated fixture')
    commit=git('rev-parse','HEAD')
    def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
    orig=sha(k)
    vars={'ROOT':str(repo),'TREE':str(repo),'ACCEPTED_COMMIT':commit,'OLD_COMMIT':commit,'OLD_SHA':orig,'PATH_IN_REPO':'knowledge/topic.md','CURRENT_SHA':orig,'VERIFIED_PATH':'knowledge/topic.md','VERIFIED_SHA':orig,'APPROVED_ABSENT_PATH':'docs/guide.md','REV':''}
    def cmd(*args,expected='COMPLETE'):
        p=subprocess.run([sys.executable,'-B',str(root/'pdocs.py'),'--root',str(repo),'--scope','docs','--scope','knowledge',*args],env=env,capture_output=True,text=True)
        r=json.loads(p.stdout)
        assert r['status']==expected,(args,r,p.stderr)
        print('command',args[0],args[1:3],'status',r['status'])
        return r
    cmd('changes','--tree',str(repo),'--checkpoint',expected='UNINITIALIZED')
    cmd('changes','--tree',str(repo),'--baseline',commit)
    init=cmd('checkpoint','--tree',str(repo),'init','--baseline',commit)
    r=cmd('changes','--tree',str(repo),'--checkpoint')
    assert all(r['counts'][key]==0 for key in ('added','modified','deleted','unknown'))
    k.write_text('# Topic\n\nExisting fact.\nNew verified fixture fact.\n')
    pending=cmd('changes','--tree',str(repo),'--checkpoint')
    cur=sha(k)
    assert pending['counts']['modified']==1
    cmd('outline','--tree',str(repo),'--path','knowledge/topic.md','--sha256',cur)
    cmd('outline','--tree',str(repo),'--path','knowledge/topic.md','--sha256',cur,'--baseline',commit,'--old-sha256',orig)
    read=cmd('read','--tree',str(repo),'--path','knowledge/topic.md','--sha256',cur,'--lines','3:4',expected='FOUND')
    assert 'New verified fixture fact.' in read['text']
    cmd('references','--tree',str(repo),'--path','knowledge/topic.md','--direction','incoming','--include-candidates')
    cmd('duplicates','--tree',str(repo))
    cmd('structure','--tree',str(repo),'--index','docs/INDEX.md')
    accepted=cmd('checkpoint','--tree',str(repo),'confirm','--revision',pending['checkpoint_revision'],'--accept','knowledge/topic.md',cur)
    assert accepted['advanced']
    again=cmd('changes','--tree',str(repo),'--checkpoint')
    assert all(again['counts'][key]==0 for key in ('added','modified','deleted','unknown'))
    # Verify delete command contract in a disposable fixture only; no real delete.
    fsha=sha(f)
    f.unlink()
    pending=cmd('changes','--tree',str(repo),'--checkpoint')
    assert pending['counts']['deleted']==1
    cmd('checkpoint','--tree',str(repo),'confirm','--revision',pending['checkpoint_revision'],'--delete','docs/guide.md',fsha)
    assert cmd('changes','--tree',str(repo),'--checkpoint')['counts']['deleted']==0
    print('contract_smoke_pass')
print('G4A_CONTRACT_PASS')
