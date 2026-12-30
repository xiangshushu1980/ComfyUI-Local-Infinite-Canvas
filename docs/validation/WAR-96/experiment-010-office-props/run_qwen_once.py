#!/usr/bin/env python3
"""WAR-96 010 office P-only: ONE native ComfyUI /prompt after genuine DCR-owned Hive gpu:0 lease.
No Codex identity impersonation, no model install, no retry if submission outcome unknown.
"""
from pathlib import Path
import requests,hashlib,json,subprocess,re,time,uuid,datetime,io,sys
from PIL import Image
ROOT=Path(__file__).resolve().parent
VARIANT=sys.argv[1].upper()
assert VARIANT in ('P','C','D')
SEED=int(sys.argv[2])
RUN=ROOT/('run_'+VARIANT+'_'+str(SEED))
assert not RUN.exists(),'Native run already exists: refuse duplicate generation'
frozen=json.loads((ROOT/'request-frozen.json').read_text())
lc=json.loads((ROOT/'request-frozen.json').read_text())
assert SEED in lc['seeds'] and VARIANT in lc['groups']
imgs=[Path(item['path']) for item in lc['references']]
files=[dict(item) for item in lc['references']]
CTRL={'files':{Path(x['path']).name:{'sha256':x['sha256']} for x in files}}
REQUEST={'parameters':{'seed':SEED,'prompt':frozen['prompt']},'references':[files[i] for i in lc['groups'][VARIANT]]}
assert len(REQUEST['references'])==len(lc['groups'][VARIANT]) and REQUEST['parameters']['seed']==SEED
END='http://127.0.0.1:8188';s=requests.Session()
def sha(b):return hashlib.sha256(b).hexdigest()
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def get(p):
 r=s.get(END+p,timeout=20);r.raise_for_status();return r.json()
def q():
 j=get('/queue');return len(j.get('queue_running',[])),len(j.get('queue_pending',[]))
def g():
 j=get('/system_stats')['devices'][0];return round(j['vram_free']/2**30,3)
def hive():
 return json.loads(subprocess.check_output(['hive-resource','occupancy','--json'],text=True,timeout=20))
def run(*args):
 r=subprocess.run(list(args),capture_output=True,text=True,timeout=25)
 return {'code':r.returncode,'stdout':r.stdout.strip()[:500],'stderr':r.stderr.strip()[:500]}
def store(name,x):
 p=RUN/name
 if p.exists():raise FileExistsError(str(p))
 p.write_text(json.dumps(x,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
started_at=now();t0=time.monotonic_ns()
ready=json.loads(subprocess.check_output(['hive-resource','inspect','--for','comfyui','--json'],text=True,timeout=30))
assert ready.get('execution',{}).get('status')=='eligible','Hive ComfyUI not eligible'
assert q()==(0,0),'ComfyUI queue non-empty'
state=hive();assert not state.get('occupied') and not state.get('leases'),'Hive GPU busy'
lease=''
try:
 a=run('hive-resource','lease','acquire','--owner','canvas-lab-chatgpt-dcr-WAR96-010-OFFICE-'+VARIANT+'-'+str(SEED),'--resources','gpu:0','--ttl','900000')
 if a['code']!=0:raise RuntimeError('Hive acquire failed '+str(a))
 ids=set(re.findall(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',a['stdout']+' '+a['stderr'],re.I))
 assert len(ids)==1,(a,ids)
 lease=next(iter(ids))
 assert hive().get('leases',{}).get(lease),'lease not visible'
 RUN.mkdir()
 store('hive-inspect.json',ready)
 store('lease-acquired.json',{'at':now(),'leaseId':lease,'owner':'canvas-lab-chatgpt-dcr-WAR96-010-OFFICE-'+VARIANT+'-'+str(SEED),'acquire':a})
 assert q()==(0,0),'queue became busy after lease'
 store('resource-preflight.json',{'at':now(),'freeGiB':g(),'queue':q(),'hiveEligible':True,'note':'No manual 15GiB hard gate and no /free request'})
 # Create two input references on ComfyUI, verifying server bytes before POST /prompt.
 uploads=[]
 for i,item in enumerate(REQUEST['references']):
  path=Path(item['path']);raw=path.read_bytes()
  assert sha(raw)==CTRL['files'][path.name]['sha256']
  upload_name=f'WAR96_010_{VARIANT}_{i}_{sha(raw)[:12]}_{uuid.uuid4().hex[:8]}.png'
  with path.open('rb') as f:
   r=s.post(END+'/upload/image',files={'image':(upload_name,f,'image/png')},
      data={'type':'input','overwrite':'false'},timeout=45)
  r.raise_for_status();j=r.json()
  assert j.get('name')==upload_name and j.get('type') in ('input',None),j
  sub=j.get('subfolder','');rr=s.get(END+'/view',
      params={'filename':upload_name,'subfolder':sub,'type':'input'},timeout=45)
  rr.raise_for_status();assert sha(rr.content)==sha(raw)
  uploads.append({'index':i,'name':upload_name,'subfolder':sub,'sha256':sha(raw),
                  'source':str(path),'role':item['role']})
 store('verified-uploads.json',uploads)
 workflow=json.loads((ROOT.parent/'controlled-x2/check_01/workflow.json').read_text())
 workflow['5']['inputs']['prompt']=REQUEST['parameters']['prompt']
 workflow['7']['inputs']['seed']=REQUEST['parameters']['seed']
 if VARIANT=='P':
  workflow['5']['inputs'].pop('images.image_1',None)
  workflow['5']['inputs'].pop('images.image_2',None)
  workflow.pop('ref_0',None)
  workflow.pop('ref_1',None)
 elif VARIANT=='C':
  assert workflow['5']['inputs']['images.image_1']==['ref_0',0]
  workflow['5']['inputs'].pop('images.image_2',None)
  workflow.pop('ref_1',None)
 else:
  assert workflow['5']['inputs']['images.image_1']==['ref_0',0]
  assert workflow['5']['inputs']['images.image_2']==['ref_1',0]
 assert workflow['1']['inputs']['unet_name']=='qwen_image_2.1_turbo_int8_convrot.safetensors'
 for i,u in enumerate(uploads):
  workflow[f'ref_{i}']['inputs']['image']=(u['subfolder']+'/' if u['subfolder'] else '')+u['name']
 assert workflow['7']['inputs']['seed']==REQUEST['parameters']['seed'] and workflow['7']['inputs']['steps']==8
 workflow['9']['inputs']['filename_prefix']='WAR96_010_LC2_'+VARIANT+'_'+str(SEED)+'_20261119/'+uuid.uuid4().hex[:12]
 assert workflow['5']['inputs']['prompt']==frozen['prompt'] and workflow['7']['inputs']['seed']==SEED
 assert sum(1 for k in workflow if k.startswith('ref_'))==len(lc['groups'][VARIANT])
 store('workflow.json',workflow)
 client_id='war96-010-office-'+VARIANT.lower()+'-'+str(SEED)+'-'+uuid.uuid4().hex
 store('submission-intent.json',{'at':now(),'status':'POST_ONCE_NO_RETRY','clientId':client_id,
   'leaseId':lease,'workflowSha256':sha((RUN/'workflow.json').read_bytes()),
   'requestSha256':sha((ROOT/'request-frozen.json').read_bytes()),'queue':q(),'freeGiB':g()})
 assert q()==(0,0),'queue nonempty immediately before POST'
 print('010_QWEN_'+VARIANT+'_POST_PROMPT',flush=True)
 try:
  rr=s.post(END+'/prompt',json={'prompt':workflow,'client_id':client_id},timeout=45)
  rr.raise_for_status();submit=rr.json()
 except BaseException as ex:
  store('submission-unknown.json',{'at':now(),'error':repr(ex)[:600],
      'status':'UNKNOWN_OUTCOME_CHECK_HISTORY_BEFORE_ANY_RESUBMIT'})
  raise
 prompt_id=submit.get('prompt_id')
 assert prompt_id,submit
 store('submission.json',{'at':now(),'promptId':prompt_id,'clientId':client_id,
     'status':'CONFIRMED_ONE_POST','submissionResponse':submit})
 start=time.monotonic();hist=None;last=-1000
 for tick in range(300):
  history=get('/history/'+prompt_id)
  if prompt_id in history:
   hist=history[prompt_id];status=hist.get('status',{})
   if status.get('completed') or status.get('status_str') in ('success','error'):break
  if time.monotonic()-last>45:
   hb=run('hive-resource','lease','heartbeat',lease,'--ttl','900000')
   if hb['code']!=0:print('X2_LEASE_HEARTBEAT_WARNING',hb,flush=True)
   last=time.monotonic()
  time.sleep(2)
 if hist is None:
  store('timeout.json',{'at':now(),'promptId':prompt_id,'status':'HISTORY_MISSING'})
  raise RuntimeError('History not found, no retry')
 store('history.json',hist)
 if hist.get('status',{}).get('status_str')=='error':
  raise RuntimeError('ComfyUI reported error, see history.json')
 assert hist.get('status',{}).get('completed'),'History did not report terminal completed'
 images=hist.get('outputs',{}).get('9',{}).get('images',[])
 assert len(images)==1,images
 ref=images[0]
 rv=s.get(END+'/view',params={'filename':ref['filename'],
       'subfolder':ref.get('subfolder',''),'type':ref.get('type','output')},timeout=60)
 rv.raise_for_status();data=rv.content
 assert Image.open(io.BytesIO(data)).size==(1024,576),'Wrong output geometry'
 out=RUN/'output-00.png';assert not out.exists();out.write_bytes(data)
 store('result.json',{'status':'ONE_QWEN_IMAGE_COMPLETED','at':now(),'promptId':prompt_id,
    'output':'output-00.png','sha256':sha(data),'bytes':len(data),
    'dimensions':[1024,576],'seed':SEED,'references':[u['sha256'] for u in uploads],
    'elapsedSeconds':round(time.monotonic()-start,2),'model':'Qwen Image 2.1 Turbo INT8'})
 print('010_QWEN_'+VARIANT+'_SUCCESS',json.dumps({'sha256':sha(data),'bytes':len(data),'promptId':prompt_id}),flush=True)
finally:
 if lease:
  try:
   idle=q()==(0,0)
   if idle and not (RUN/'submission-unknown.json').exists() and (not (RUN/'submission.json').exists() or (RUN/'history.json').exists()):
    result=run('hive-resource','lease','release',lease)
    print('X2_LEASE_RELEASE',result,flush=True)
    if RUN.exists():store('lease-final.json',{'at':now(),'release':result,'occupancy':hive()})
   else:
    print('X2_LEASE_KEPT_QUEUE_ACTIVE',q(),flush=True)
    if RUN.exists():store('lease-final.json',{'at':now(),'released':False,'queue':q(),'reason':'ACTIVE_QUEUE'})
  except Exception as ex:
   print('X2_LEASE_FINAL_EXCEPTION',repr(ex)[:300],flush=True)

 end_time=now()
 with (ROOT/'stage-events.jsonl').open('a') as f:
  f.write(json.dumps({'experimentNo':10,'stageId':'OFFICE_qwen_'+VARIANT+'_'+str(SEED),'attemptNo':1,'event':'native_qwen_generation','seed':SEED,'variant':VARIANT,'startedAtUtc':started_at,'endedAtUtc':end_time,'wallDurationMs':round((time.monotonic_ns()-t0)/1e6),'status':'SUCCESS' if (RUN/'result.json').exists() else 'FAIL_OR_UNKNOWN','inputPathsWithSha256':[{'path':'request-frozen.json','sha256':sha((ROOT/'request-frozen.json').read_bytes())}]+[{'path':r['path'],'sha256':r['sha256']} for r in REQUEST['references']],'outputPathsWithSha256':[{'path':str(p.relative_to(ROOT)),'sha256':sha(p.read_bytes())} for p in [RUN/'workflow.json',RUN/'result.json',RUN/'output-00.png'] if p.exists()],'toolOrModel':'Qwen 2.1 Turbo INT8 LC2 + Hive + ComfyUI','gpuInferenceMs':None,'queueWaitMs':None,'agentThinkingMs':None,'renderMs':None,'notes':'ComfyUI workflow total recorded separately; no GPU-only trace'},ensure_ascii=False)+'\n')
