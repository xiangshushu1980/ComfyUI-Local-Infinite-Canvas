import pathlib as P, subprocess as S, collections as C, json, hashlib, os, time, difflib, tempfile, re
root=P.Path('/home/sean/projects/canvas-lab'); out=P.Path(__file__).parent
def sha(b):return hashlib.sha256(b).hexdigest()
def git(r,*args):return S.check_output(['git','-C',str(r),*args],stderr=S.PIPE).decode()
def z(r,*args):return set(git(r,*args).split('\0'))-{''}
def scan(r):
 start=time.perf_counter(); records=[]; rows=[]; bodies={}; nested=[]; errors=[]
 for rec in git(r,'worktree','list','--porcelain').strip().split('\n\n'):
  lines=rec.splitlines(); w=P.Path(lines[0][9:]); head=next((x[5:] for x in lines if x.startswith('HEAD ')),None); branch=next((x[7:] for x in lines if x.startswith('branch ')),None)
  item={'root':str(w),'head':head,'branch':branch}
  if any(x.startswith('prunable') for x in lines) or not (w/'docs').is_dir():
   item['skipped']='prunable/missing docs';records.append(item);continue
  tracked=z(w,'ls-files','-z','--cached','--','docs'); ignored=z(w,'ls-files','-z','--others','--ignored','--exclude-standard','--','docs'); untracked=z(w,'ls-files','-z','--others','--exclude-standard','--','docs'); dirty=z(w,'diff','--name-only','-z','HEAD','--','docs'); staged=z(w,'diff','--cached','--name-only','-z','--','docs')
  item['missing_tracked_markdown']=[x for x in sorted(tracked) if x.lower().endswith(('.md','.markdown')) and not (w/x).exists()]
  records.append(item)
  for base,dirs,files in os.walk(w/'docs',followlinks=False):
   b=P.Path(base)
   if b!=w/'docs' and (b/'.git').exists():
    nested.append({'root':str(b),'parent':str(w),'head':git(b,'rev-parse','HEAD').strip()});dirs[:]=[];continue
   dirs[:]=[x for x in dirs if x!='.git' and not (b/x).is_symlink()]
   for name in files:
    f=b/name; rel=f.relative_to(w).as_posix()
    if f.suffix.lower() not in ('.md','.markdown') or rel.startswith('docs/validation/WAR-152/') or f.is_symlink() or not f.is_file():continue
    status='tracked_modified' if rel in tracked and rel in dirty else 'tracked_clean' if rel in tracked else 'ignored' if rel in ignored else 'untracked' if rel in untracked else 'unclassified'
    row={'root':str(w),'branch':branch,'head':head,'path':rel,'status':status,'staged':rel in staged,'bytes':f.stat().st_size}
    if status not in ('ignored','unclassified'):
     try:
      before=f.stat();data=f.read_bytes();after=f.stat()
      if (before.st_mtime_ns,before.st_size)!=(after.st_mtime_ns,after.st_size):raise ValueError('file changed during read')
      h=sha(data);row['sha256']=h;bodies.setdefault(h,data)
     except (OSError,ValueError) as e:errors.append({'path':str(f),'error':str(e)})
    rows.append(row)
 return records,rows,bodies,nested,errors,round((time.perf_counter()-start)*1000,2)
def group(rows):
 byhash=C.defaultdict(list); bypath=C.defaultdict(set)
 for x in rows:
  if 'sha256' in x:byhash[x['sha256']].append(x);bypath[x['path']].add(x['sha256'])
 return byhash,bypath
def resolve(rows,path,source=None):
 hits=[x for x in rows if x['path']==path and 'sha256' in x and (source is None or x['root']==str(source))]
 if not hits:return 'NOT_FOUND',[]
 if len({x['sha256'] for x in hits})>1:return 'AMBIGUOUS',hits
 return 'FOUND',hits
def verify(x):
 p=P.Path(x['root'])/x['path']
 return p.is_file() and sha(p.read_bytes())==x['sha256']
records,rows,bodies,nested,errors,scanms=scan(root); g,p=group(rows)
versions=[];near=[]
for path,hs in sorted(p.items()):
 if len(hs)>1:
  variants=[]
  for h in sorted(hs):
   sources=[x for x in g[h] if x['path']==path]; variants.append({'sha256':h,'sources':sources})
  versions.append({'path':path,'variants':variants,'unscoped_resolution':resolve(rows,path)[0]})
  for i,a in enumerate(sorted(hs)):
   for b in sorted(hs)[i+1:]:
    score=difflib.SequenceMatcher(None,bodies[a].decode(errors='replace').splitlines(),bodies[b].decode(errors='replace').splitlines(),autojunk=False).ratio()
    near.append({'path':path,'a':a,'b':b,'line_similarity':round(score,4)})
report={'roots':records,'rows':rows,'nested':nested,'errors':errors,'scan_ms':scanms,'counts':dict(C.Counter(x['status'] for x in rows)),'hashed':sum(len(v) for v in g.values()),'unique':len(g),'exact_duplicate_groups':sum(len(v)>1 for v in g.values()),'cross_path_groups':sum(len({x['path'] for x in v})>1 for v in g.values()),'versions':versions,'same_path_similarity':near}
(out/'live-inventory.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
# Independent disposable Git fixture. Copy real document bytes, all modifications limited to temp repository.
d=P.Path(tempfile.mkdtemp(prefix='war152-r2a-')); repo=d/'repo'; repo.mkdir(); w=d/'agent-worktree'; corpus=d/'corpus'; corpus.mkdir()
def cmd(*args,cwd=repo):
 p=S.run([str(a) for a in args],cwd=cwd,capture_output=True,text=True,check=True);return p.stdout
cmd('git','init','-b','main');cmd('git','config','user.name','WAR152 isolated probe');cmd('git','config','user.email','probe@example.invalid')
(repo/'docs').mkdir(); path='docs/scene.md'; base=(root/'docs/validation/WAR-117/README.md').read_bytes(); (repo/path).write_bytes(base+b'\n\n## WAR152R2ABASE\n'); (repo/'docs/shared.md').write_text('# WAR152R2ASHARED\n')
(repo/'.gitignore').write_text('docs/ignored.md\n');cmd('git','add','.');cmd('git','commit','-m','fixture baseline')
env={**os.environ,'XDG_CACHE_HOME':str(d/'cache'),'XDG_CONFIG_HOME':str(d/'config'),'QMD_CONFIG_DIR':str(d/'config/qmd'),'QMD_FORCE_CPU':'1','QMD_LLAMA_GPU':'off','CUDA_VISIBLE_DEVICES':''}
q=P.Path('/tmp/war152-r1b-BABeYx/runtime/node_modules/.bin/qmd')
def qrun(*a):
 t=time.perf_counter();p=S.run([str(q),*a],cwd=d,env=env,capture_output=True,text=True,check=True);return p.stdout,round((time.perf_counter()-t)*1000,2)
steps=[]; allstates={}; last={}
def reconcile(label,initial=False):
 rs,rr,bb,nn,ee,scanms=scan(repo);gg,pp=group(rr)
 # stable full-content hash filename; keep all source paths in manifest.
 before={f.stem for f in corpus.glob('*.md')};after=set(gg)
 for h in after-before:(corpus/(h+'.md')).write_bytes(bb[h])
 for h in before-after:(corpus/(h+'.md')).unlink()
 newmap={h:[{'root':x['root'],'path':x['path'],'status':x['status'],'head':x['head'],'branch':x['branch']} for x in xs] for h,xs in gg.items()}
 a,b=qrun('collection','add',str(corpus),'--name','fixture','--mask','**/*.md') if initial else qrun('update')
 checks={}
 for word in ['WAR152R2ABASE','WAR152R2ASHARED','WAR152R2ANEW','WAR152R2AEDIT','WAR152R2ADIRTY','WAR152R2AIGNORED']:
  raw,ms=qrun('search',word,'-n','10','--json'); hits=json.loads(raw); checks[word]=[{'file':x['file'],'sources':newmap.get(P.Path(x['file']).stem,[])} for x in hits]
 step={'label':label,'roots':len([x for x in rs if not x.get('skipped')]),'rows':len(rr),'unique':len(gg),'content_added':len(after-before),'content_removed':len(before-after),'scan_ms':scanms,'update_ms':b,'update_log':a,'resolution':resolve(rr,path)[0],'queries':checks,'errors':ee}
 steps.append(step);allstates[label]={'rows':rr,'groups':newmap,'roots':rs};return rr,step
rr,s=reconcile('base',True);assert s['roots']==1 and len(s['queries']['WAR152R2ABASE'])==1
cmd('git','worktree','add','-b','agent-test',str(w))
rr,s=reconcile('worktree_added'); assert s['roots']==2 and s['content_added']==0 and len(s['queries']['WAR152R2ASHARED'][0]['sources'])==2
old=next(x for x in rr if x['root']==str(w) and x['path']==path)
(w/path).write_bytes(base+b'\n\n## WAR152R2AEDIT\n')
(w/'docs/new.md').write_text('# WAR152R2ANEW\n')
(w/'docs/ignored.md').write_text('# WAR152R2AIGNORED\n')
rr,s=reconcile('dirty_and_untracked'); assert s['resolution']=='AMBIGUOUS' and not verify(old) and resolve(rr,path,w)[0]=='FOUND' and resolve(rr,path,repo)[0]=='FOUND'; assert len(s['queries']['WAR152R2AEDIT'])==1 and len(s['queries']['WAR152R2ANEW'])==1 and not s['queries']['WAR152R2AIGNORED']
assert next(x for x in rr if x['root']==str(w) and x['path']==path)['status']=='tracked_modified'
assert next(x for x in rr if x['root']==str(w) and x['path']=='docs/new.md')['status']=='untracked'
(w/'docs/new.md').rename(w/'docs/renamed.md')
rr,s=reconcile('rename');assert s['content_added']==0 and s['content_removed']==0 and s['queries']['WAR152R2ANEW'][0]['sources'][0]['path']=='docs/renamed.md'
cmd('git','add','docs/scene.md','docs/renamed.md',cwd=w);cmd('git','commit','-m','fixture branch change',cwd=w)
rr,s=reconcile('commit');assert s['content_added']==0 and s['content_removed']==0 and next(x for x in rr if x['root']==str(w) and x['path']==path)['status']=='tracked_clean'
# Remove only our temporary worktree after removing our ignored synthetic file.
(w/'docs/ignored.md').unlink();cmd('git','worktree','remove',str(w))
rr,s=reconcile('worktree_removed');assert s['roots']==1 and not s['queries']['WAR152R2AEDIT'] and not s['queries']['WAR152R2ANEW'] and len(s['queries']['WAR152R2ASHARED'][0]['sources'])==1
# relative markdown link regression in two trees; use actual Lychee offline against fixture only.
ly=P.Path('/tmp/war152-r1a-fx1VAC/lychee'); (repo/'docs/link.md').write_text('# Link\n\n[ok](shared.md)\n[missing](no-such.md)\n[bad](shared.md#absent)\n')
l=S.run([str(ly),'--offline','--include-fragments=anchor-only','--no-progress','--format','json',str(repo/'docs/link.md')],cwd=d,capture_output=True,text=True)
(out/'fixture-lychee.json').write_text(l.stdout);lj=json.loads(l.stdout);assert lj['errors']==2 and lj['successful']==1
fixture={'temp':str(d),'steps':steps,'states':allstates,'stale_source_rejected':True,'explicit_scope_pass':True,'lychee':{'exit':l.returncode,'successful':lj['successful'],'errors':lj['errors']},'final_status':qrun('status')[0]}
(out/'fixture-results.json').write_text(json.dumps(fixture,ensure_ascii=False,indent=2))
print(json.dumps({'live':{k:v for k,v in report.items() if k not in ('rows','roots','versions','same_path_similarity')},'version_paths':[(x['path'],len(x['variants'])) for x in versions],'near_pairs':len(near),'near_ge_0.8':sum(x['line_similarity']>=.8 for x in near),'fixture':[{k:v for k,v in x.items() if k not in ('queries','update_log')} for x in steps],'stale_source_rejected':True,'lychee':fixture['lychee']},ensure_ascii=False,indent=2))

