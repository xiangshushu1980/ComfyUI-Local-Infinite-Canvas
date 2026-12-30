import sys,pathlib as P,json,subprocess as S,os,collections
d=P.Path('/tmp/war152-r2c-bench-20261125')
arm=P.Path.cwd();mode=arm.name
f=json.loads((d/'fixture.json').read_text());m=f['selected'];root=d/'corpus'
keys=sorted(m); ids={str(i+1):k for i,k in enumerate(keys)}; rev={k:i for i,k in ids.items()}
def display(k):return {'id':rev[k],'path':m[k]['sources'][0]['path'],'hash':m[k]['sha256'][:12]}
def lex(query):
 q='/tmp/war152-r1b-BABeYx/runtime/node_modules/.bin/qmd'
 env={**os.environ,'XDG_CACHE_HOME':str(arm/'cache'),'XDG_CONFIG_HOME':str(arm/'config'),'QMD_CONFIG_DIR':str(arm/'config/qmd'),'QMD_FORCE_CPU':'1','QMD_LLAMA_GPU':'off','CUDA_VISIBLE_DEVICES':''}
 p=S.run([q,'search',query,'-n','10','--json','--line-numbers'],env=env,capture_output=True,text=True,check=True)
 return [{'key':x['file'].removeprefix('qmd://sample/'),'line':x.get('line'),'snippet':x.get('snippet','')[:400]} for x in json.loads(p.stdout)]
cmd=sys.argv[1];args=sys.argv[2:];output=None
if cmd=='list':
 output=[display(k) for k in keys]
elif cmd=='sources':
 k=ids[args[0]];output=[{x:s[x] for x in ['root','path','head','branch','status']} for s in m[k]['sources']]
elif cmd=='read':
 k=ids[args[0]];a=max(1,int(args[1]));b=min(a+99,int(args[2])); lines=(root/k).read_text(errors='replace').splitlines(); output='\n'.join(f'{i+1}: {lines[i]}' for i in range(a-1,min(b,len(lines))))
elif cmd=='search':
 query=args[0]
 if mode=='rg':
  p=S.run(['rg','-i','-n','--no-heading','--color','never','-e',query,str(root)],capture_output=True,text=True)
  hits=[]
  for line in p.stdout.splitlines()[:40]:
   file,n,s=line.split(':',2);k=P.Path(file).relative_to(root).as_posix();hits.append({**display(k),'line':int(n),'snippet':s[:350]})
  output=hits
 else:
  a=lex(query)
  if mode=='hybrid':
   idx=int(args[1])-1;v=json.loads((d/'vector-results.json').read_text())['results'][idx]['hits'];b=[{'key':x['key'],'line':x['line'],'snippet':x['snippet'][:400]} for x in v];scores=collections.defaultdict(float);hits={}
   for group in (a,b):
    for i,x in enumerate(group):scores[x['key']]+=1/(61+i);hits[x['key']]=x
   a=[hits[k] for k in sorted(scores,key=lambda k:-scores[k])]
  output=[{**display(x['key']),'line':x['line'],'snippet':x['snippet']} for x in a[:8]]
else:raise ValueError(cmd)
s=output if isinstance(output,str) else json.dumps(output,ensure_ascii=False)
print(s)
with (arm/'calls.jsonl').open('a') as f:f.write(json.dumps({'command':cmd,'args':args,'bytes':len(s.encode()),'output':s},ensure_ascii=False)+'\n')

