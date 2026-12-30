import json,pathlib as P,time,os,subprocess as S,collections,statistics
d=P.Path('/tmp/war152-r2b-d1cBBo');f=json.loads((d/'fixture.json').read_text());v=json.loads((d/'vector-results.json').read_text())
q=P.Path('/tmp/war152-r1b-BABeYx/runtime/node_modules/.bin/qmd')
env={**os.environ,'XDG_CACHE_HOME':str(d/'cache'),'XDG_CONFIG_HOME':str(d/'config'),'QMD_CONFIG_DIR':str(d/'config/qmd'),'QMD_FORCE_CPU':'1','QMD_LLAMA_GPU':'off','CUDA_VISIBLE_DEVICES':''}
def qr(*a):
 t=time.perf_counter();p=S.run([str(q),*a],cwd=d,env=env,capture_output=True,text=True,check=True);return p.stdout,(time.perf_counter()-t)*1000
log,build=qr('collection','add',str(d/'corpus'),'--name','sample','--mask','**/*.md')
print('LEX INDEX',round(build,2),flush=True)
def lex(term):
 r,ms=qr('search',term,'-n','10','--json','--line-numbers')
 return [{**x,'key':x['file'].removeprefix('qmd://sample/')} for x in json.loads(r)],ms
def fuse(a,b):
 agg=collections.defaultdict(float);obj={}
 for hits in (a,b):
  for i,x in enumerate(hits):agg[x['key']]+=1/(60+i+1);obj[x['key']]=x
 return [{**obj[k],'score':s} for k,s in sorted(agg.items(),key=lambda t:-t[1])[:10]]
results=[]
for i,(query,rewrite,target) in enumerate(f['cases']):
 a,ams=lex(query);b,bms=lex(rewrite);c=v['results'][i]['hits'];cms=v['results'][i]['ms'];ff=fuse(b,c);methods={}
 for name,hits,ms in [('raw_lex',a,ams),('rewrite_lex',b,bms),('vector',c,cms),('rewrite_plus_vector_rrf',ff,bms+cms)]:
  rank=next((j+1 for j,x in enumerate(hits) if any(s['path']==target for s in f['selected'][x['key']]['sources'])),None)
  methods[name]={'rank':rank,'ms':round(ms,2),'hits':hits}
 results.append({'query':query,'rewrite':rewrite,'target':target,'methods':methods})
 print(i+1,{k:x['rank'] for k,x in methods.items()},flush=True)
summary={}
for subset,items in [('all',results),('natural',results[:-2]),('keyword',results[-2:])]:
 summary[subset]={}
 for name in results[0]['methods']:
  rr=[x['methods'][name] for x in items];summary[subset][name]={'hit1':sum(x['rank']==1 for x in rr),'hit5':sum(x['rank'] is not None and x['rank']<=5 for x in rr),'hit10':sum(x['rank'] is not None for x in rr),'mrr10':round(sum(1/x['rank'] if x['rank'] else 0 for x in rr)/len(rr),4),'median_ms':round(statistics.median(x['ms'] for x in rr),2)}
report={'summary':summary,'results':results,'lexbuild_ms':build,'lexbuild_log':log,'qmd_index_bytes':(d/'cache/qmd/index.sqlite').stat().st_size}
(d/'comparison.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps(summary,ensure_ascii=False,indent=2),flush=True)

