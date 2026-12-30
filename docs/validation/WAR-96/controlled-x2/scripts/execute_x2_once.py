#!/usr/bin/env python3
"""WAR-96 X2 one-shot runner: lease -> idle Comfy model-cache unload -> resource gate -> Qwen once -> release.
Never restart services, kill processes or touch production code.
"""
from pathlib import Path
import subprocess,time,re,json,hashlib,requests,datetime,sys
ROOT=Path(__file__).resolve().parents[1]
RUN=ROOT/'execution_01'
assert not RUN.exists(),'Output run already exists. No resubmission permitted.'
CHECK=ROOT/'check_01'
assert json.loads((CHECK/'receipt.json').read_text())['status']=='checked'
assert (ROOT/'request-x2.json').is_file()
END='http://127.0.0.1:8188'
s=requests.Session()
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def save(name,data):
 p=ROOT/name
 if p.exists():raise FileExistsError(str(p))
 p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
def gpu():
 j=s.get(END+'/system_stats',timeout=12).json()['devices'][0]
 # use ComfyUI's own free-space metric for the same baseline as A1.
 return {'freeGiB':round(j['vram_free']/2**30,3),'totalGiB':round(j['vram_total']/2**30,3),'deviceName':j['name']}
def q():
 a=s.get(END+'/queue',timeout=12).json()
 return {'running':len(a.get('queue_running',[])),'pending':len(a.get('queue_pending',[]))}
def hive():
 return json.loads(subprocess.check_output(['hive-resource','occupancy','--json'],text=True,timeout=18))
def cmd(*args):
 p=subprocess.run(list(args),capture_output=True,text=True,timeout=25)
 return {'code':p.returncode,'out':p.stdout.strip()[:500],'err':p.stderr.strip()[:500]}
pre={'at':now(),'comfy':gpu(),'queue':q(),'hive':hive(),'gateFreeGiB':15.0}
assert pre['queue']=={'running':0,'pending':0},'ComfyUI queue is occupied'
assert not pre['hive'].get('leases') and not pre['hive'].get('occupied'),'Another Hive lease or occupancy exists'
save('resource-before.json',pre)
lease=''
try:
 # Explicit, truthful DCR owner; not a claimed Codex thread ID.
 acquire=cmd('hive-resource','lease','acquire','--owner','chatgpt-dcr-war96-x2','--resources','gpu:0','--ttl','900000')
 if acquire['code']!=0:raise RuntimeError('Hive GPU acquire rejected: '+str(acquire))
 uuids=re.findall(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',acquire['out']+' '+acquire['err'],re.I)
 if len(set(uuids))!=1:raise RuntimeError('Lease output has no unique UUID: '+str(acquire))
 lease=uuids[0]
 state=hive()
 if not state.get('leases',{}).get(lease):raise RuntimeError('Lease not visible in Hive occupancy')
 save('lease-acquired.json',{'at':now(),'id':lease,'acquire':acquire,
       'occupancy':state,'source':'DCR ChatGPT direct single-run resource lease'})
 if q()!={'running':0,'pending':0}:raise RuntimeError('Queue changed after acquisition')
 # Only unload in-process idle cached weights; no interrupt or service restart.
 res=s.post(END+'/free',json={'unload_models':True,'free_memory':True},timeout=15)
 res.raise_for_status()
 history=[]
 for i in range(18):
  info=gpu();history.append({'sec':2*i,**info})
  if info['freeGiB']>=15:break
  time.sleep(2)
 save('cache-release-and-gate.json',{'at':now(),'httpStatus':res.status_code,
       'intent':'ComfyUI idle model cache unload via official /free; no process termination',
       'freeVramSamples':history,'accepted':history[-1]['freeGiB']>=15,
       'thresholdGiB':15,'queue':q()})
 if history[-1]['freeGiB']<15:
  print('X2_GPU_GATE_BLOCKED_AFTER_CACHE_UNLOAD',history[-1],flush=True)
  sys.exit(3)
 if q()!={'running':0,'pending':0}:raise RuntimeError('Queue not idle before submit')
 save('submission-authorized.json',{'at':now(),'leaseId':lease,'queue':q(),'vram':gpu(),
       'seed':96111802,'maxSubmissions':1,'requestSha256':hashlib.sha256((ROOT/'request-x2.json').read_bytes()).hexdigest()})
 args=['pi-skill-run','comfyui','workflow.py','run','--execute','--endpoint',END,
       '--request',str(ROOT/'request-x2.json'),'--output-dir',str(RUN),
       '--lease-id',lease,'--keep-lease']
 print('X2_EXECUTE_ONCE_START',flush=True)
 with (ROOT/'executor-output.log').open('x') as fp:
  p=subprocess.Popen(args,stdout=fp,stderr=subprocess.STDOUT,text=True)
  t0=time.monotonic();last=0
  while p.poll() is None:
   if time.monotonic()-last>50:
    heartbeat=cmd('hive-resource','lease','heartbeat',lease,'--ttl','900000')
    if heartbeat['code']!=0:print('LEASE_HEARTBEAT_FAILED',heartbeat,flush=True)
    last=time.monotonic()
   time.sleep(3)
  returncode=p.returncode
  print('X2_EXECUTE_ENDED',returncode,'elapsedSec',round(time.monotonic()-t0,2),flush=True)
 save('executor-exit.json',{'code':returncode,'finishedAt':now(),
       'receiptExists':(RUN/'receipt.json').exists(),'queue':q()})
 if returncode!=0:raise RuntimeError('Runner returned '+str(returncode)+'; see executor-output.log and receipt')
 assert (RUN/'receipt.json').exists(),'No receipt'
 rec=json.loads((RUN/'receipt.json').read_text())
 assert rec['status']=='completed','Completed runner receipt required'
 print('X2_COMPLETE',json.dumps({'outputs':rec.get('outputs',[]),'run':str(RUN)})[:1800],flush=True)
finally:
 if lease:
  try:
   quiet=q()=={'running':0,'pending':0}
   if quiet:
    r=cmd('hive-resource','lease','release',lease)
    print('X2_LEASE_RELEASE',r,flush=True)
    save('lease-final.json',{'at':now(),'release':r,'after':hive()})
   else:
    print('X2_QUEUE_ACTIVE_KEEP_LEASE_TTL',q(),flush=True)
    save('lease-final.json',{'at':now(),'note':'not_released_queue_active','queue':q(),'leaseId':lease})
  except Exception as ex:print('LEASE_FINAL_ERROR',type(ex).__name__,str(ex)[:200],flush=True)
