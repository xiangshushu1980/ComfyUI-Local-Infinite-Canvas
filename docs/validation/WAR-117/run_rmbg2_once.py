#!/usr/bin/env python3
"""WAR-117 B: one RMBG-2.0 preprocessing job, leased; does not run H3."""
from pathlib import Path
import json,time,requests,subprocess,uuid,hashlib,shutil,traceback
ROOT=Path('/home/sean/projects/canvas-lab')
D=ROOT/'docs/validation/WAR-117/B_clean_object'
D.mkdir(parents=True,exist_ok=True)
COMFY=Path('/home/sean/projects/ComfyUI')
INPUT=COMFY/'input/WAR117_B_picture_equipment.jpg'
URL='http://127.0.0.1:8188'
LEASE=D/'lease_rmbg'
EXPECTED='52f206a1b5e575ba7e24aba2afe8d3d20e6e56d93278ce7e827f65da0e60f3e5'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(name,obj):
 p=D/name
 if p.exists():raise RuntimeError('Immutable receipt already exists '+str(p))
 p.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
def cli(*args):
 x=subprocess.run(args,capture_output=True,text=True,check=True,timeout=45)
 return x.stdout
def get(path):
 r=requests.get(URL+path,timeout=35);r.raise_for_status();return r.json()
def idle():
 q=get('/queue');return len(q['queue_running'])==0 and len(q['queue_pending'])==0
def log(*s):print(time.strftime('%Y-%m-%dT%H:%M:%S%z'),*s,flush=True)
assert sha(INPUT)==EXPECTED,'Input sha mismatch'
assert not (D/'submission_rmbg.json').exists() and not LEASE.exists(),'Refuse duplicate'
workflow={
 '1':{'class_type':'LoadImage','inputs':{'image':INPUT.name}},
 '2':{'class_type':'RMBG','inputs':{'image':['1',0],'model':'RMBG-2.0','process_res':1024,'sensitivity':1.0,'mask_blur':0,'mask_offset':0,'invert_output':False,'refine_foreground':False,'background':'Alpha'}},
 '3':{'class_type':'MaskToImage','inputs':{'mask':['2',1]}},
 '4':{'class_type':'SaveImage','inputs':{'images':['3',0],'filename_prefix':'WAR-117/B-clean-object/B_rmbg2_mask'}},
 '5':{'class_type':'SaveImage','inputs':{'images':['2',0],'filename_prefix':'WAR-117/B-clean-object/B_rmbg2_cutout'}}
}
save('workflow_rmbg.json',workflow)
check=json.loads(cli('python3',str(ROOT/'docs/agent/scripts/hive_comfyui_dcr.py'),'check'))
assert check['readiness']=='eligible' and check['queue']=='idle' and idle(),check
save('preflight_rmbg.json',{'readiness':check,'originalSHA':EXPECTED,'model':'RMBG-2.0','intent':'one output mask'})
lease=None; pid=None; terminal=False
try:
 cli('python3',str(ROOT/'docs/agent/scripts/hive_comfyui_dcr.py'),'acquire','--task','WAR117-RMBG-2-B','--run-dir',str(LEASE),'--ttl','600000')
 lease=json.loads((LEASE/'hive-dcr-lease.json').read_text())['lease_id']
 occ=json.loads(cli('hive-resource','occupancy','--json'))
 assert lease in occ.get('leases',{}) and idle()
 log('LEASE_HELD')
 req={'client_id':'WAR117-RMBG2-'+uuid.uuid4().hex,'prompt':workflow}
 save('request_rmbg.json',req)
 save('before_submit_rmbg.json',{'time':time.strftime('%FT%T%z'),'lease':lease,'inputSHA':EXPECTED,'workflowSHA':sha(D/'workflow_rmbg.json'),'onePost':True})
 log('POST_START')
 try:
  res=requests.post(URL+'/prompt',json=req,timeout=60);res.raise_for_status();response=res.json()
 except BaseException as exc:
  save('submission_uncertain_rmbg.json',{'error':repr(exc),'next':'Inspect queue and history; no blind retries'})
  raise
 pid=response.get('prompt_id')
 if not pid:raise RuntimeError('Comfy rejected '+repr(response)[:700])
 save('submission_rmbg.json',{'promptId':pid,'response':response})
 log('POST_OK',pid)
 start=time.monotonic();last=start
 while time.monotonic()-start<800:
  h=get('/history/'+pid)
  if pid in h:
   rec=h[pid]; st=rec.get('status',{})
   if st.get('completed') or st.get('status_str') in ('success','error'):break
  if time.monotonic()-last>70:
   cli('python3',str(ROOT/'docs/agent/scripts/hive_comfyui_dcr.py'),'heartbeat','--run-dir',str(LEASE),'--ttl','600000')
   last=time.monotonic()
  time.sleep(4)
 else: raise TimeoutError('RMBG history not terminal')
 terminal=True
 save('history_rmbg.json',rec)
 assert rec['status'].get('status_str')=='success',rec['status']
 outputs=rec.get('outputs',{})
 artifacts={}
 for node, label in [('4','mask'),('5','cutout')]:
  imgs=outputs.get(node,{}).get('images',[])
  assert imgs,'Missing '+label
  info=imgs[0];src=COMFY/('output' if info.get('type')!='temp' else 'temp')/info.get('subfolder','')/info['filename']
  assert src.exists(),src
  dst=D/('B_rmbg2_'+label+'.png')
  assert not dst.exists()
  shutil.copy2(src,dst)
  artifacts[label]={'localFile':str(dst),'SHA256':sha(dst),'comfyFile':str(src)}
 save('outcome_rmbg.json',{'status':'SUCCESS','promptId':pid,'elapsedSeconds':round(time.monotonic()-start,2),'originalSHA':EXPECTED,'artifacts':artifacts})
 log('SUCCESS',round(time.monotonic()-start,2),artifacts)
except BaseException:
 if not (D/'error_rmbg.json').exists():
  save('error_rmbg.json',{'promptId':pid,'terminal':terminal,'error':traceback.format_exc()[-5000:]})
 log('ERROR',traceback.format_exc()[-700:])
 raise
finally:
 if lease and terminal and idle():
  cli('python3',str(ROOT/'docs/agent/scripts/hive_comfyui_dcr.py'),'release','--run-dir',str(LEASE))
  log('LEASE_RELEASED')
 elif lease: log('LEASE_RETAINED_UNCERTAIN_OR_RUNNING')
