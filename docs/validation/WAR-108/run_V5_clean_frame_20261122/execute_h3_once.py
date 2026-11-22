#!/usr/bin/env python3
"""WAR-108 V5: original GS Video1 + Qwen clean Picture1, EXACTLY ONE H3 POST."""
from pathlib import Path
import requests,subprocess,json,hashlib,time,uuid,re,datetime,io
R=Path(__file__).resolve().parent
C=Path('/home/sean/projects/canvas-lab')
S=requests.Session();END='http://127.0.0.1:8188'
def sha(x):return hashlib.sha256(x).hexdigest()
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def store(n,x):
 p=R/n;assert not p.exists(),str(p)
 p.write_text(json.dumps(x,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
def get(p):
 rr=S.get(END+p,timeout=20);rr.raise_for_status();return rr.json()
def queue():
 q=get('/queue');return len(q.get('queue_running',[])),len(q.get('queue_pending',[]))
def cli(*args):
 r=subprocess.run(args,capture_output=True,text=True,timeout=30)
 return {'code':r.returncode,'stdout':r.stdout.strip()[:2500],'stderr':r.stderr.strip()[:1600]}
def occ():
 return json.loads(subprocess.check_output(['hive-resource','occupancy','--json'],text=True,timeout=20))
pic=R/'qwen_raw_target.png'
assert pic.is_file() and sha(pic.read_bytes())=='ffa692175cb67dac9ba243bea63314f03e80538f6ba4ecf8135f49341abd9a02'
assert json.loads((R/'qwen_outcome.json').read_text())['status']=='SUCCESS'
video=Path('/home/sean/projects/ComfyUI/input/WAR108_R0_GSonly_roof_approach_141f_24fps.mp4')
assert sha(video.read_bytes())=='0f40c4267a97d3cb135ab09554f60ea179a3fa28ec90404c8e0fa72708d3901f'
assert queue()==(0,0)
ready=json.loads(subprocess.check_output(['hive-resource','inspect','--for','comfyui','--json'],text=True,timeout=40))
assert ready['execution']['status']=='eligible',ready['execution']
assert not occ().get('leases') and not occ().get('occupied'),'GPU busy'
store('h3_preflight.json',{'at':now(),'ready':ready['execution'],'queue':queue(),'videoSHA':sha(video.read_bytes()),'pictureSHA':sha(pic.read_bytes())})
lease=None
try:
 owner='canvas-lab-chatgpt-dcr-WAR108-V5-H3'
 ac=cli('hive-resource','lease','acquire','--owner',owner,'--resources','gpu:0','--ttl','900000')
 ids=set(re.findall(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',ac['stdout']+' '+ac['stderr'],re.I))
 assert ac['code']==0 and len(ids)==1,ac
 lease=next(iter(ids));assert lease in occ().get('leases',{})
 store('h3_lease.json',{'at':now(),'leaseId':lease,'owner':owner,'acquire':ac})
 assert queue()==(0,0)
 upload='WAR108_V5_qwen_clean_target_'+sha(pic.read_bytes())[:12]+'.png'
 with pic.open('rb') as f:
  rr=S.post(END+'/upload/image',files={'image':(upload,f,'image/png')},data={'type':'input','overwrite':'false'},timeout=50)
 rr.raise_for_status();j=rr.json();assert j['name']==upload
 vr=S.get(END+'/view',params={'filename':upload,'subfolder':j.get('subfolder',''),'type':'input'},timeout=60);vr.raise_for_status()
 assert sha(vr.content)==sha(pic.read_bytes())
 store('h3_picture_uploaded.json',{'at':now(),'name':upload,'sha256':sha(vr.content),'bytes':len(vr.content)})
 w=json.loads((C/'docs/validation/WAR-108/run_V4_close_splat_20261122/B_explicit/workflow_execution.json').read_text())
 assert w['1']['inputs']['unet_name']=='minimax_h3_ref2va_pruned_int8_convrot.safetensors'
 assert w['5']['inputs']['ref_videos.ref_video_0']==['20',0]
 assert w['19']['inputs']['file']==video.name
 w['16']['inputs']['image']=upload
 w['5']['inputs']['ref_images.ref_image_0']=['16',0]
 p='''subject_definitions:
<Subject 1> is the fixed Japanese garden courtyard visible throughout <Video 1>, with the dark gray-tiled house roof on the LEFT foreground, roof eaves, wood wall, stone bridge, rock garden, clipped shrubs, pink flowers, sculpted pine tree, stepping stones, bamboo fence and tall bamboo.
<Video 1> is the ORIGINAL GS-only moving source video for editing. It supplies all 141 frames of the uninterrupted 5.875-second camera motion, spatial relationships, object sizes, perspective and the timing of the foreground roof as the camera moves. It contains no people.
<Picture 1> is a CLEAN, repaired target appearance of the EXACT SAME garden from near the beginning of <Video 1>. In <Picture 1> the large opaque white Gaussian-splat smear below the left dark tiled roof has already been replaced with a coherent dark tile roof, sloping roof eave, wooden wall and realistic garden foliage. Use THIS restored appearance as the intended visual result for that damaged left region across the moving video.

summary:
[video editing + reference generation] The target video is an edited version of <Video 1>. Repair the original large opaque white semi-transparent Gaussian-splat smear along and BELOW THE LEFT FOREGROUND ROOF by transferring the clean roof edge, solid gray roof tiles, wooden wall and natural foliage appearance shown in <Picture 1> into the corresponding damaged area. When the camera moves, that formerly white region must show believable solid roof/wall/vegetation with temporally coherent occlusion and perspective, rather than any white blob, cloudy sheet or drifting smear. Preserve <Video 1> camera motion, single-shot continuity, existing garden layout, colors, daylight, relative landmark sizes and duration. Do not introduce people or change the overall scene.

retention_analysis:
<Subject 1> (throughout [Shot 1]): partially_preserved - Keep the visible bridge, fence, rocks, plants, garden objects, light and relative positions as defined by <Video 1>; only reconstruct the defective left foreground roof/foliage appearance into the clean visual target seen in <Picture 1>.
<Video 1> ([Shot 1]): fully_preserved - Use the same temporal structure, camera motion, uninterrupted shot, frame timing and garden spatial progression. The white splat defect is NOT content to preserve.
<Picture 1> ([Shot 1]): attribute_transfer - Transfer the clean roof tiles, sharp eaves, natural wooden wall and detailed foliage of the repaired Picture 1 to the corresponding damaged region of <Video 1>. Keep <Video 1> as the authority for viewpoint and temporal movement; do not freeze the image or copy its still-camera position.

detailed_description:
The same Japanese courtyard is filmed in one uninterrupted moving shot. In the source the camera starts close to the left foreground roof with a large white artificial Gaussian rendering streak covering what should be physical roof/wall and plants. This is a rendering error, not sunlit fog, glare, smoke, sky or a new object. In the output, from the first frames onward, that region looks like a naturally photographed tiled roof with coherent dark tile rows and an intact eave, neighboring wooden facade and real visible green foliage, like <Picture 1>. As the camera moves through the entire 5.875 seconds, the corrected roof edge and garden objects change perspective and occlusion normally; the large white smear never remains or reappears. Other structures (arched bridge, trimmed shrubs, pink flowering clusters, stones, bamboo perimeter fence, tall bamboo and weeping willow) retain <Video 1> locations, apparent sizes and daylight. No cuts, no added people.

overall_soundscape:
Quiet natural garden ambience.

non_diegetic_music:
N/A
'''
 assert '[video editing + reference generation]' in p
 w['5']['inputs']['prompt']=p
 w['15']['inputs']['filename_prefix']='WAR-108/V5-H3-qwen-guided/V5_H3_qwen_clean_target_seed34001'
 assert w['8']['inputs']['noise_seed']==34001 and w['10']['inputs']['steps']==8
 assert w['5']['inputs']['length']==141 and (w['5']['inputs']['width'],w['5']['inputs']['height'])==(1024,576)
 store('h3_prompt.txt.json',{'prompt':p})
 (R/'h3_prompt.txt').write_text(p)
 store('h3_workflow.json',w)
 client_id='war108-v5-h3-'+uuid.uuid4().hex
 store('h3_before_submit.json',{'at':now(),'clientId':client_id,'lease':lease,'queue':queue(),'workflowSHA':sha((R/'h3_workflow.json').read_bytes()),'promptSHA':sha(p.encode()),'pictureSHA':sha(pic.read_bytes()),'sourceVideoSHA':sha(video.read_bytes()),'submitIntent':'ONE_POST'})
 assert queue()==(0,0)
 print('V5_H3_POST',flush=True)
 try:
  rr=S.post(END+'/prompt',json={'prompt':w,'client_id':client_id},timeout=45);rr.raise_for_status();submit=rr.json()
 except BaseException as e:
  store('h3_submission_uncertain.json',{'at':now(),'error':repr(e),'status':'UNKNOWN_QUERY_QUEUE_AND_HISTORY_BEFORE_RETRY'})
  raise
 pid=submit['prompt_id'];store('h3_submission.json',{'at':now(),'prompt_id':pid,'response':submit,'clientId':client_id})
 start=time.monotonic();last=0;hist=None
 for tick in range(700):
  h=get('/history/'+pid)
  if pid in h:
   hist=h[pid];s=hist.get('status',{})
   if s.get('completed') or s.get('status_str') in ('success','error'):break
  if time.monotonic()-last>35:
   hb=cli('hive-resource','lease','heartbeat',lease,'--ttl','900000')
   if hb['code']!=0:print('H3_HEARTBEAT_WARNING',hb,flush=True)
   last=time.monotonic()
  time.sleep(2)
 assert hist is not None,'NO_TERMINAL_HISTORY'
 store('h3_history.json',hist)
 assert hist.get('status',{}).get('completed'),hist.get('status')
 outputs=hist['outputs']['15']['images']
 assert len(outputs)==1 and outputs[0].get('metadata',{}).get('kind')=='video'
 ref=outputs[0]
 rr=S.get(END+'/view',params={'filename':ref['filename'],'subfolder':ref.get('subfolder',''),'type':ref.get('type','output')},timeout=130)
 rr.raise_for_status();data=rr.content
 out=R/'h3_v5_output.mp4';assert not out.exists();out.write_bytes(data)
 result={'status':'SUCCESS','at':now(),'promptId':pid,'elapsedSeconds':round(time.monotonic()-start,2),
         'output':str(out),'outputSHA256':sha(data),'bytes':len(data),'comfyRef':ref,
         'videoSourceSHA256':sha(video.read_bytes()),'pictureSHA256':sha(pic.read_bytes()),'promptSHA256':sha(p.encode()),
         'parameters':{'seed':34001,'steps':8,'frames':141,'fps':24,'resolution':[1024,576]}}
 store('h3_outcome.json',result)
 print('V5_H3_SUCCESS',json.dumps({'sha256':sha(data),'elapsedSeconds':result['elapsedSeconds'],'pid':pid}),flush=True)
finally:
 if lease:
  qq=queue()
  if qq==(0,0):
   release=cli('hive-resource','lease','release',lease)
   store('h3_lease_final.json',{'at':now(),'release':release,'queue':qq,'occupancy':occ()})
   print('V5_H3_LEASE_RELEASED',release['code']==0,flush=True)
  else:
   store('h3_lease_final.json',{'released':False,'at':now(),'queue':qq})
   print('V5_H3_LEASE_RETAINED_QUEUE_ACTIVE',qq,flush=True)
