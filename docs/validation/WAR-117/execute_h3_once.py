"""WAR-117 Picture+Video incremental experiment. Exactly one H3 POST; Hive guarded."""
import sys,time,json,uuid,hashlib,subprocess,traceback,shutil
from pathlib import Path
import requests
ROOT=Path('/home/sean/projects/canvas-lab')
BASE=ROOT/'docs/validation/WAR-117'
NAME=sys.argv[1] if len(sys.argv)>1 else None
assert NAME in ('A_picture_wabisabi','B_picture_equipment'),NAME
D=BASE/NAME
URL='http://127.0.0.1:8188'
LEASE=D/'lease_once'
COMFY=Path('/home/sean/projects/ComfyUI')
S=requests.Session()
def now():return time.strftime('%Y-%m-%dT%H:%M:%S%z')
def sha(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(4*1024*1024),b''):h.update(b)
 return h.hexdigest()
def save(n,data):
 p=D/n
 if p.exists():raise RuntimeError('Immutable receipt exists: '+str(p))
 p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
def cli(*argv,timeout=60):
 proc=subprocess.run(argv,capture_output=True,text=True,timeout=timeout)
 if proc.returncode:raise RuntimeError('CLI '+repr(argv)+' failed '+proc.stderr[-650:])
 return proc.stdout
def get(endpoint):
 # A transient busy ComfyUI API must not be mistaken for inference failure or justify a second POST.
 for attempt in range(4):
  try:
   r=S.get(URL+endpoint,timeout=45);r.raise_for_status()
   return r.json()
  except requests.exceptions.ReadTimeout:
   if attempt==3:raise
   time.sleep(4)

def qidle():
 q=get('/queue')
 return not q['queue_running'] and not q['queue_pending']
def log(*args):print(now(),NAME,*args,flush=True)
assert not (D/'submission.json').exists() and not LEASE.exists(),'Already submitted/leased, no retry'
f=json.loads((D/'execution_freeze.json').read_text())
wf=json.loads((D/'workflow_execution.json').read_text())
assert sha(D/'prompt.txt')==f['promptSha256']
assert sha(D/'workflow_execution.json')==f['workflowSha256']
assert sha(Path(f['comfyInput']))==f['sourceSha256']
assert wf['5']['inputs']['prompt']==(D/'prompt.txt').read_text()
assert '[video editing]' in wf['5']['inputs']['prompt']
assert wf['19']['inputs']['file']==Path(f['comfyInput']).name
assert wf['5']['inputs']['length']==141 and wf['10']['inputs']['steps']==8 and wf['8']['inputs']['noise_seed']==34001
assert wf['5']['inputs']['ref_image_size']=='match' and wf['5']['inputs']['ref_videos.ref_video_0']==['20',0]
assert wf['5']['inputs']['ref_images.ref_image_0']==['21',0]
assert '<Picture 1>' in wf['5']['inputs']['prompt'] and '<Subject 2>' in wf['5']['inputs']['prompt']
assert wf['21']['class_type']=='LoadImage' and wf['21']['inputs']['image']==Path(f['pictureInput']).name
assert sha(Path(f['pictureInput']))==f['pictureSHA256'], 'Picture was modified or unavailable'
assert len([k for k in wf['5']['inputs'] if k.startswith('ref_images.')])==1, 'Unexpected extra Picture'
check=json.loads(cli('python3',str(ROOT/'docs/agent/scripts/hive_comfyui_dcr.py'),'check'))
assert check['readiness']=='eligible' and check['queue']=='idle' and qidle(),check
save('preflight.json',{'at':now(),'check':check,'sourceSha256':f['sourceSha256'],'intent':'exactly one H3 post'})
lease=None;pid=None;terminal=False
try:
 cli('python3',str(ROOT/'docs/agent/scripts/hive_comfyui_dcr.py'),'acquire','--task','WAR117-PICTURE-'+NAME,'--run-dir',str(LEASE),'--ttl','3600000')
 lease=json.loads((LEASE/'hive-dcr-lease.json').read_text())['lease_id']
 occ=json.loads(cli('hive-resource','occupancy','--json'))
 assert lease in occ.get('leases',{}) and qidle()
 log('LEASE_HELD',lease)
 cid='WAR117-Studio11-'+NAME+'-'+uuid.uuid4().hex
 req={'client_id':cid,'prompt':wf}
 save('request.json',req)
 save('before_submit.json',{'at':now(),'lease':lease,'clientId':cid,'sourceSHA':f['sourceSha256'],'workflowSHA':f['workflowSha256'],'promptSHA':f['promptSha256'],'intent':'ONE_POST'})
 log('POST_START')
 try:
  resp=S.post(URL+'/prompt',json=req,timeout=60);resp.raise_for_status()
  data=resp.json()
 except BaseException as exc:
  save('submission_uncertain.json',{'at':now(),'error':repr(exc),'note':'Inspect /queue and /history before any retry'})
  raise
 if 'error' in data:raise RuntimeError('Comfy rejected '+str(data)[:500])
 pid=data['prompt_id']
 save('submission.json',{'at':now(),'promptId':pid,'response':data})
 log('POST_OK',pid)
 start=time.monotonic();beat=start;rec=None
 while time.monotonic()-start<2300:
  hist=get('/history/'+pid)
  if pid in hist:
   rec=hist[pid]
   status=rec.get('status',{})
   if status.get('completed') or status.get('status_str') in ('success','error'):break
  if time.monotonic()-beat>70:
   cli('python3',str(ROOT/'docs/agent/scripts/hive_comfyui_dcr.py'),'heartbeat','--run-dir',str(LEASE),'--ttl','3600000')
   beat=time.monotonic();log('HEARTBEAT')
  time.sleep(5)
 else:raise TimeoutError('No terminal history; do not retry')
 assert rec
 save('history.json',rec)
 terminal=True
 st=rec.get('status',{})
 if st.get('status_str')!='success' or not st.get('completed'):
  raise RuntimeError('Comfy history terminal failure: '+repr(st))
 outputs=rec.get('outputs',{}).get('15',{})
 files=[i for items in outputs.values() if isinstance(items,list) for i in items if isinstance(i,dict) and str(i.get('filename','')).lower().endswith('.mp4')]
 assert files,'No mp4 saved by Node15: '+repr(outputs)[:300]
 v=files[0]
 src=COMFY/'output'/v.get('subfolder','')/v['filename']
 assert src.is_file(),str(src)
 result=D/(NAME+'_H3.mp4')
 shutil.copy2(src,result)
 assert sha(result)==sha(src)
 subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nokey=1',str(result)],check=True,capture_output=True)
 save('outcome.json',{'status':'H3_HISTORY_SUCCESS','at':now(),'variant':NAME,'promptId':pid,'elapsedSeconds':round(time.monotonic()-start,1),'video':str(result),'videoSHA256':sha(result),'comfyOriginal':str(src),'sourceSHA256':f['sourceSha256'],'pictureSHA256':f['pictureSHA256']})
 log('SUCCESS',str(result),'sha',sha(result))
except BaseException:
 if not (D/'error.json').exists():
  save('error.json',{'at':now(),'promptId':pid,'terminal':terminal,'error':traceback.format_exc()[-3000:],'next':'If job uncertain, inspect history/queue and keep lease'})
 log('ERROR',traceback.format_exc()[-550:])
 raise
finally:
 if lease and terminal and qidle():
  try:
   cli('python3',str(ROOT/'docs/agent/scripts/hive_comfyui_dcr.py'),'release','--run-dir',str(LEASE))
   log('LEASE_RELEASED')
  except BaseException as exc:log('LEASE_RELEASE_FAILED',repr(exc))
 elif lease:
  log('LEASE_RETAINED_UNCERTAIN_OR_QUEUE_ACTIVE',pid)
