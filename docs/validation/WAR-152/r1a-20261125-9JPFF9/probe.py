import pathlib as P, subprocess as S, os, json, hashlib, time, collections, re, shutil
root=P.Path('/home/sean/projects/canvas-lab'); tools=P.Path('/tmp/war152-r1a-fx1VAC'); out=P.Path(__file__).parent
def run(args,cwd=None):
 t=time.perf_counter(); p=S.run([str(x) for x in args],cwd=cwd,capture_output=True); return p,round((time.perf_counter()-t)*1000,2)
def git(r,*a): return S.check_output(['git','-C',str(r),*a]).decode()
def h(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def z(r,*a): return set(git(r,*a).split('\0'))-{''}
records=[]; inventory=[]; start=time.perf_counter()
for rec in git(root,'worktree','list','--porcelain').strip().split('\n\n'):
 fields=rec.splitlines(); r=P.Path(fields[0][9:]); data={'root':str(r),'head':next((x[5:] for x in fields if x.startswith('HEAD ')),None),'branch':next((x[7:] for x in fields if x.startswith('branch ')),None)}
 if not r.is_dir() or any(x.startswith('prunable') for x in fields) or not (r/'docs').is_dir():
  data['skipped']='missing/prunable/no docs'; records.append(data); continue
 tracked=z(r,'ls-files','-z','--cached','--','docs')
 untracked=z(r,'ls-files','-z','--others','--exclude-standard','--','docs')
 ignored=z(r,'ls-files','-z','--others','--ignored','--exclude-standard','--','docs')
 modified=z(r,'diff','--name-only','-z','HEAD','--','docs')
 staged=z(r,'diff','--cached','--name-only','-z','--','docs')
 counts=collections.Counter(); sizes=collections.Counter(); md=collections.Counter(); ext=collections.Counter(); symlinks=0
 for base,dirs,files in os.walk(r/'docs',followlinks=False):
  dirs[:]=[d for d in dirs if not (P.Path(base)/d).is_symlink()]
  for f in files:
   p=P.Path(base)/f
   if p.is_symlink(): symlinks+=1; continue
   if not p.is_file(): continue
   rel=p.relative_to(r).as_posix()
   if rel.startswith('docs/validation/WAR-152/'): continue
   status='tracked_modified' if rel in tracked and rel in modified else 'tracked_clean' if rel in tracked else 'untracked' if rel in untracked else 'ignored' if rel in ignored else 'unclassified'
   size=p.stat().st_size; counts[status]+=1; sizes[status]+=size; ext[p.suffix.lower() or '(none)']+=1
   if p.suffix.lower() in ('.md','.markdown'):
    md[status]+=1
    inventory.append({'root':str(r),'head':data['head'],'branch':data['branch'],'path':rel,'status':status,'staged':rel in staged,'size':size,'sha256':h(p) if status not in ('ignored','unclassified') else None})
 data.update(counts=dict(counts),bytes=dict(sizes),markdown=dict(md),top_extensions=ext.most_common(10),symlink_files_excluded=symlinks,tracked_missing=sum(not (r/f).exists() for f in tracked)); records.append(data)
inventory_ms=round((time.perf_counter()-start)*1000,2)
(out/'worktree-inventory.json').write_text(json.dumps({'roots':records,'markdown':inventory,'ms':inventory_ms},ensure_ascii=False,indent=2))
w126=root.parent/'canvas-lab-worktrees/war-126-r2k2-isolated-20261124'
w151=root.parent/'canvas-lab-worktrees/war-151-i1-20261124'
cases=[
('h3',root,'docs/validation/WAR-108/README.md','24.4 方法结论','屋顶可见表面外观变化'),
('picture',root,'docs/validation/WAR-117/README.md','B 去背景 Picture','目的与前轮已有问题'),
('untracked',root,'docs/planning/document-system-governance-discussion-20261125.md','5. 新对话重点','inventory'),
('worktree',w126,'docs/validation/WAR-126/R3c8-research-closure-and-integration-handoff-20261124.md','2. 推荐保留的技术栈','SceneMap'),
('modified',root,'docs/README.md','Agent 快速入口','Gateway')]
results=[]
for name,r,rel,query,expected in cases:
 p=r/rel
 if not p.is_file(): results.append({'name':name,'missing':True}); continue
 source=p.read_bytes(); lines=source.decode().splitlines()
 heading=[(i+1,l) for i,l in enumerate(lines) if re.match(r'^#{1,6}\s',l) and query in l]
 rg,rg_ms=run(['rg','-n','-F','--',query,p])
 mdq,mdq_ms=run([tools/'mdq','--link-format','keep','# "'+query+'"',p])
 js,js_ms=run([tools/'mdq','-o','json','# "'+query+'"',p])
 rawrange=None
 if len(heading)==1:
  a,head=heading[0]; level=len(head)-len(head.lstrip('#')); end=next((i for i in range(a,len(lines)) if re.match(r'^#{1,'+str(level)+r'}\s',lines[i])),len(lines))
  rawrange=[a,end]; (out/(name+'-raw.md')).write_text('\n'.join(lines[a-1:end])+'\n')
 (out/(name+'-mdq.md')).write_bytes(mdq.stdout)
 (out/(name+'-mdq.json')).write_bytes(js.stdout)
 results.append({'name':name,'path':str(p),'source_sha256':hashlib.sha256(source).hexdigest(),'head':git(r,'rev-parse','HEAD').strip(),'status':next((x['status'] for x in inventory if x['root']==str(r) and x['path']==rel),None),'heading_matches':heading,'raw_range':rawrange,'source_bytes':len(source),'rg_ms':rg_ms,'rg_exit':rg.returncode,'rg_bytes':len(rg.stdout),'mdq_ms':mdq_ms,'mdq_exit':mdq.returncode,'mdq_bytes':len(mdq.stdout),'mdq_expected':expected.encode() in mdq.stdout,'mdq_json_ms':js_ms,'mdq_json_exit':js.returncode,'json_top_keys':list(json.loads(js.stdout).keys()) if js.returncode==0 and isinstance(json.loads(js.stdout),dict) else None})
# controlled links in temp, plus real navigation; never network.
fixture=tools/'fixture'; fixture.mkdir(exist_ok=True)
(fixture/'target.md').write_text('# Valid Section\n\n## 中文标题\n')
(fixture/'source.md').write_text('# Source\n\n[ok](target.md)\n[ok anchor](target.md#valid-section)\n[Chinese anchor](target.md#中文标题)\n[missing](absent.md)\n[bad anchor](target.md#not-a-section)\n[external](https://example.com/not-checked)\n')
linkresults=[]
for name,files in [('fixture',[fixture/'source.md']),('main-nav',[root/x for x in ['docs/README.md','docs/planning/README.md','docs/validation/README.md','docs/agent/README.md','docs/architecture/README.md']]),('worktree-nav',[w126/'docs/validation/WAR-126/R3c8-research-closure-and-integration-handoff-20261124.md',w151/'docs/validation/WAR-126/WAR-151-integration-transfer-20261124.md'])]:
 files=[p for p in files if p.is_file()]
 p,elapsed=run([tools/'lychee','--offline','--include-fragments=anchor-only','--no-progress','--format','json',*files],cwd=root)
 (out/(name+'-lychee.json')).write_bytes(p.stdout); (out/(name+'-lychee.stderr')).write_bytes(p.stderr)
 try:
  j=json.loads(p.stdout); summary={k:v for k,v in j.items() if isinstance(v,(int,float,bool,str))}; 
 except Exception as e: summary={'parse_error':str(e),'stderr':p.stderr.decode()[:200]}
 linkresults.append({'name':name,'files':list(map(str,files)),'ms':elapsed,'exit':p.returncode,'summary':summary})
shutil.copyfile(tools/'tools.json',out/'tools.json')
for name in ('source.md','target.md'): shutil.copyfile(fixture/name,out/('fixture-'+name))
report={'inventory_ms':inventory_ms,'roots':records,'sections':results,'links':linkresults}
(out/'results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False,indent=2))
print('FIXTURE RAW', (out/'fixture-lychee.json').read_text()[:5000])

