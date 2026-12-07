import hashlib,json,pathlib,sqlite3,sys
root=pathlib.Path('/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/human-acceptance-20261202')
def sha(b):return hashlib.sha256(b).hexdigest()
def files(directory):
 return {str(p.relative_to(directory)):sha(p.read_bytes()) for p in sorted(directory.rglob('*')) if p.is_file() and not p.is_symlink()}
reg=root/'registry/stories.json'
out={'registry':sha(reg.read_bytes()),'stories':{}}
for e in json.loads(reg.read_text())['entries']:
 if not e.get('authorityRoot'):continue
 p=pathlib.Path(e['authorityRoot'])/'domain.sqlite'
 with sqlite3.connect(f'file:{p}?mode=ro',uri=True) as c:
  c.execute('begin')
  quick=c.execute('pragma quick_check').fetchone()[0]
  tasks=c.execute('select status,count(*) from tasks group by status').fetchall()
  assert quick=='ok',(e['projectId'],quick)
  assert not any(s not in ('failed','succeeded','cancelled','canceled','superseded') for s,n in tasks),tasks
  tables={}
  for (name,) in c.execute("select name from sqlite_master where type='table' order by name"):
   rows=sorted(repr(x) for x in c.execute('select * from "'+name.replace('"','""')+'"'))
   tables[name]={'rows':len(rows),'sha256':sha('\n'.join(rows).encode())}
  out['stories'][e['projectId']]={'integrity':quick,'tasks':tasks,'tables':tables}
for name in ('chats','projects','scripts'):
 out[name]=files(root/'workspace'/name)
print(json.dumps(out,sort_keys=True,indent=2))
