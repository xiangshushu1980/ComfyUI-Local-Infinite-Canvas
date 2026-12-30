import pathlib as P, json, os, subprocess as S, time, re, hashlib, statistics, shutil
d=P.Path('/tmp/war152-r1b-BABeYx'); out=P.Path(__file__).parent
env={**os.environ,'XDG_CACHE_HOME':str(d/'cache'),'XDG_CONFIG_HOME':str(d/'config'),'QMD_CONFIG_DIR':str(d/'config/qmd'),'QMD_FORCE_CPU':'1','QMD_LLAMA_GPU':'off','CUDA_VISIBLE_DEVICES':''}
q=d/'runtime/node_modules/.bin/qmd'; m=json.loads((d/'manifest.json').read_text())
cases=[
('short','光斑','docs/validation/WAR-108/README.md'),
('english','Picture','docs/validation/WAR-117/README.md'),
('mixed','去背景 Picture','docs/validation/WAR-117/README.md'),
('cn','研究阶段收口','docs/validation/WAR-126/R3c8-research-closure-and-integration-handoff-20261124.md'),
('cn','文档系统现状','docs/planning/document-system-governance-discussion-20261125.md'),
('mixed','Agent 工具整合','docs/validation/WAR-126/R3c8-research-closure-and-integration-handoff-20261124.md'),
('id','WAR-151','docs/validation/WAR-126/WAR-151-integration-transfer-20261124.md'),
('natural','如何让高斯场景中摄影机避开障碍物','docs/validation/WAR-126/R3c8-research-closure-and-integration-handoff-20261124.md'),
('natural','输入视频的白色瑕疵如何修复','docs/validation/WAR-108/README.md'),
('natural','移除图片背景后是否更容易控制设备外观','docs/validation/WAR-117/README.md'),
('natural','多个浏览器窗口修改同一个画布如何防止覆盖','docs/README.md'),
]
# Last query intentionally exploratory: no exact target adjudication; report top hits only.
def run(args):
 t=time.perf_counter()
 p=S.run(['/usr/bin/time','-f','__TIME__ %e %M',str(q),*args],cwd=d,env=env,capture_output=True)
 dt=round((time.perf_counter()-t)*1000,2); match=re.search(r'__TIME__ ([0-9.]+) (\d+)',p.stderr.decode())
 return p,dt,int(match[2]) if match else None
rows=[]
for kind,query,target in cases:
 p,dt,rss=run(['search',query,'-n','5','--json','--line-numbers'])
 try: hits=json.loads(p.stdout)
 except Exception: hits=[]
 if not isinstance(hits,list):hits=[]
 expanded=[]
 for x in hits:
  key=x['file'].removeprefix('qmd://war152/')
  s=m.get(key,{}).get('sources',[])
  expanded.append({**x,'source_count':len(s),'sources':[{'root':v['root'],'path':v['path'],'head':v['head'],'status':v['status']} for v in s]})
 matched=[i+1 for i,x in enumerate(expanded) if any(v['path']==target for v in x['sources'])]
 rows.append({'kind':kind,'query':query,'target':target,'target_rank':matched[0] if matched else None,'ms':dt,'rss_kib':rss,'bytes':len(p.stdout),'exit':p.returncode,'stderr':p.stderr.decode(),'hits':expanded})
# Incremental refresh only on copied corpus, unique marker.
fixture=d/'corpus'/'war152-incremental-probe.md'
marker='WAR152LEXPROBEALPHA'; marker2='WAR152LEXPROBEBETA'
steps=[]
def update(label,query):
 p,dt,rss=run(['update']); s,st,srss=run(['search',query,'-n','5','--json']); 
 try: hits=json.loads(s.stdout)
 except Exception: hits=[]
 steps.append({'label':label,'update_exit':p.returncode,'update_ms':dt,'rss_kib':rss,'update_output':(p.stdout+p.stderr).decode(),'query':query,'search_exit':s.returncode,'search_ms':st,'hits':hits})
fixture.write_text('# '+marker+'\n\n隔离测试\n'); update('add',marker)
fixture.write_text('# '+marker2+'\n\n隔离测试\n'); update('edit',marker2)
p,dt,rss=run(['search',marker,'-n','5','--json']); steps.append({'label':'old_marker_after_edit','exit':p.returncode,'ms':dt,'output':p.stdout.decode()})
fixture.unlink(); update('delete',marker2)
status,_,_=run(['status'])
report={'cases':rows,'incremental':steps,'final_status':status.stdout.decode(),'index_size':(d/'cache/qmd/index.sqlite').stat().st_size}
(out/'qmd-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
for name in ['manifest.json','index.log','install.log','sample.json']:shutil.copyfile(d/name,out/name)
shutil.copyfile(d/'runtime/package-lock.json',out/'package-lock.json')
print(json.dumps({'queries':[{k:v for k,v in x.items() if k not in ['hits','stderr']}|{'top':[(z['title'],z.get('line'),z['source_count']) for z in x['hits'][:2]]} for x in rows],'incremental':[{'label':x['label'],'ms':x.get('update_ms',x.get('ms')),'exit':x.get('update_exit',x.get('exit')),'hit_count':len(x.get('hits',[])),'output':x.get('output','')[:120]} for x in steps],'index_bytes':report['index_size'],'status':report['final_status'][:800]},ensure_ascii=False,indent=2))

