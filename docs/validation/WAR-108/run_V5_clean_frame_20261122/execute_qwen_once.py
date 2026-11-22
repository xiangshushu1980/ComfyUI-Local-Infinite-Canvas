#!/usr/bin/env python3
"""WAR-108 V5: ONE Qwen Image 2.1 reference-edit, ComfyUI+real Hive lease, no retry."""
from pathlib import Path
import requests,subprocess,json,hashlib,time,uuid,re,io,datetime
from PIL import Image
R=Path(__file__).resolve().parent
C=Path('/home/sean/projects/canvas-lab')
END='http://127.0.0.1:8188'
S=requests.Session()
def sha(x):return hashlib.sha256(x).hexdigest()
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def save(n,v):
 p=R/n
 assert not p.exists(),str(p)
 p.write_text(json.dumps(v,indent=2,ensure_ascii=False,sort_keys=True)+'\n')
def get(path):
 r=S.get(END+path,timeout=20);r.raise_for_status();return r.json()
def queue():
 q=get('/queue');return len(q['queue_running']),len(q['queue_pending'])
def cli(*x):
 r=subprocess.run(x,capture_output=True,text=True,timeout=30);return {'code':r.returncode,'stdout':r.stdout[:2000],'stderr':r.stderr[:1000]}
def occupancy():
 return json.loads(subprocess.check_output(['hive-resource','occupancy','--json'],text=True,timeout=20))
source=R/'gs_t0p2.png';later=R/'gs_t5p4.png'
inputs=[source,later]
manifest=json.loads((R/'input_manifest.json').read_text())
for p in inputs:assert sha(p.read_bytes())==manifest['files'][p.name]
assert queue()==(0,0)
readiness=json.loads(subprocess.check_output(['hive-resource','inspect','--for','comfyui','--json'],text=True,timeout=40))
assert readiness['execution']['status']=='eligible',readiness['execution']
assert not occupancy().get('leases') and not occupancy().get('occupied'),'occupied'
save('qwen_preflight.json',{'at':now(),'ready':readiness['execution'],'queue':queue(),'inputs':{p.name:sha(p.read_bytes()) for p in inputs}})
lease=None
try:
 owner='canvas-lab-chatgpt-dcr-WAR108-V5-QWEN'
 ac=cli('hive-resource','lease','acquire','--owner',owner,'--resources','gpu:0','--ttl','900000')
 ids=re.findall(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',ac['stdout']+' '+ac['stderr'],re.I)
 assert ac['code']==0 and len(set(ids))==1,ac
 lease=ids[0]; assert lease in occupancy().get('leases',{}),'lease missing'
 save('qwen_lease.json',{'acquire':ac,'leaseId':lease,'owner':owner,'at':now()})
 assert queue()==(0,0)
 up=[]
 for i,p in enumerate(inputs):
  name='WAR108_V5_QWEN_%s_%s.png'%(i,sha(p.read_bytes())[:16])
  with p.open('rb') as f:
   r=S.post(END+'/upload/image',files={'image':(name,f,'image/png')},data={'type':'input','overwrite':'false'},timeout=45);r.raise_for_status()
  j=r.json(); assert j['name']==name,j
  view=S.get(END+'/view',params={'filename':name,'subfolder':j.get('subfolder',''),'type':'input'},timeout=45);view.raise_for_status()
  assert sha(view.content)==sha(p.read_bytes())
  up.append({'index':i,'name':name,'sha256':sha(p.read_bytes()),'path':str(p)})
 save('qwen_uploaded.json',up)
 w=json.loads((C/'docs/validation/WAR-96/controlled-x2/check_01/workflow.json').read_text())
 assert w['1']['inputs']['unet_name']=='qwen_image_2.1_turbo_int8_convrot.safetensors'
 assert w['5']['class_type']=='TextEncodeQwenImage21'
 for i,x in enumerate(up):w[f'ref_{i}']['inputs']['image']=x['name']
 prompt=(
 'Perform an exact-view photographic IMAGE RESTORATION, NOT a new composition. '
 'Image 1 shows the Japanese courtyard at the desired target viewpoint at the start of the source video. '
 'Image 2 is a later frame of THIS SAME courtyard from a slightly moved camera, useful for the authentic intact dark-gray tiled roof, wood-and-bamboo boundary wall, rocks, garden shrubs, bridge, and foliage. '
 'In Image 1 the huge white semi-transparent blown-out streak across the LEFT FOREGROUND below the gray roof (roughly x=0..320, y=200..390) is a corrupted Gaussian-splat rendering artifact, NOT genuine white sky, cloud, fog, sunshine, or a physical object. '
 'Make this defective region look like a normally photographed real garden: natural coherent dark-gray tiled sloping roof and eaves as appropriate above, and behind/below its real edge, visible believable green leaves, stone/ground, fence and natural shrubs with correct perspective and occlusion. '
 'Completely eliminate the unnatural white blob and its blurred streaks. Continue existing roof tiles and edge naturally and keep realistic textures, NOT smooth invented geometry. '
 'Very strictly preserve Image 1 camera framing, original other scene elements, image topology, exact positions and apparent dimensions of the arched bridge, pink flowering bushes, sculpted pine, bamboo fence, stone path, sky, willow and tall bamboo, and their daylight appearance. '
 'Use Image 2 only as factual structural / material evidence, do not switch to Image 2 viewpoint, zoom in, relocate any object or invent people. '
 'Output exactly ONE clean realistic full-screen Japanese courtyard frame, without split panels, explanatory marks or captions.'
 )
 w['5']['inputs']['prompt']=prompt
 w['7']['inputs'].update({'seed':1085001,'steps':8,'cfg':1.0})
 w['9']['inputs']['filename_prefix']='WAR-108/V5-Qwen-target/'+uuid.uuid4().hex[:10]
 assert w['6']['inputs']['width']==1024 and w['6']['inputs']['height']==576
 save('qwen_request.json',{'prompt':prompt,'references':[{'role':'source frame exact viewpoint','sha256':up[0]['sha256']},{'role':'later same-garden roof details','sha256':up[1]['sha256']}],'model':w['1']['inputs']['unet_name'],'seed':1085001,'steps':8,'size':[1024,576]})
 save('qwen_workflow.json',w)
 cid='war108-v5-qwen-'+uuid.uuid4().hex
 save('qwen_before_submit.json',{'at':now(),'lease':lease,'queue':queue(),'clientId':cid,'workflowSHA':sha((R/'qwen_workflow.json').read_bytes()),'submitIntent':'EXACTLY_ONE_POST'})
 assert queue()==(0,0)
 print('V5_QWEN_POST',flush=True)
 try:
  rr=S.post(END+'/prompt',json={'prompt':w,'client_id':cid},timeout=45);rr.raise_for_status();resp=rr.json()
 except BaseException as e:
  save('qwen_submission_uncertain.json',{'error':repr(e),'at':now()});raise
 pid=resp['prompt_id'];save('qwen_submission.json',{'prompt_id':pid,'response':resp,'at':now()})
 start=time.monotonic();last=0;hist=None
 for tick in range(500):
  h=get('/history/'+pid)
  if pid in h:
   hist=h[pid];s=hist.get('status',{})
   if s.get('completed') or s.get('status_str') in ('success','error'):break
  if time.monotonic()-last>=35:
   hb=cli('hive-resource','lease','heartbeat',lease,'--ttl','900000')
   if hb['code']!=0:print('HEARTBEAT_WARNING',hb,flush=True)
   last=time.monotonic()
  time.sleep(2)
 assert hist is not None,'HISTORY_NOT_TERMINAL'
 save('qwen_history.json',hist)
 assert hist.get('status',{}).get('completed'),hist.get('status',{})
 pics=hist['outputs']['9']['images'];assert len(pics)==1,pics
 ref=pics[0];r=S.get(END+'/view',params={'filename':ref['filename'],'subfolder':ref.get('subfolder',''),'type':ref.get('type','output')},timeout=80);r.raise_for_status()
 data=r.content;assert Image.open(io.BytesIO(data)).size==(1024,576)
 out=R/'qwen_raw_target.png';assert not out.exists();out.write_bytes(data)
 save('qwen_outcome.json',{'status':'SUCCESS','at':now(),'promptId':pid,'elapsedSeconds':round(time.monotonic()-start,2),'rawSha256':sha(data),'rawImage':str(out),'size':[1024,576]})
 print('V5_QWEN_SUCCESS',json.dumps({'prompt_id':pid,'sha256':sha(data),'elapsedSeconds':round(time.monotonic()-start,2)}),flush=True)
finally:
 if lease:
  qq=queue()
  if qq==(0,0):
   rr=cli('hive-resource','lease','release',lease)
   save('qwen_lease_final.json',{'release':rr,'at':now(),'occupancy':occupancy(),'queue':qq})
   print('V5_QWEN_LEASE_RELEASED',rr['code']==0,flush=True)
  else: 
   save('qwen_lease_final.json',{'released':False,'at':now(),'queue':qq})
   print('V5_QWEN_LEASE_RETAINED_QUEUE_ACTIVE',qq,flush=True)
