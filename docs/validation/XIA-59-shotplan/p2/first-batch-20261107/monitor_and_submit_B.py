import json,time,hashlib,urllib.request,urllib.error,datetime,subprocess,os
from pathlib import Path
root=Path('/home/sean/projects/canvas-lab/docs/validation/XIA-59-shotplan/p2/first-batch-20261107')
manifest_path=root/'MANIFEST.json'
url='http://127.0.0.1:8188'
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def get(s):return json.load(urllib.request.urlopen(url+s,timeout=10))
def save_manifest(m):manifest_path.write_text(json.dumps(m,indent=2,ensure_ascii=False)+'\n')
def watch(k,id):
 print('WATCH',k,id,flush=True)
 for n in range(180):
  try: h=get('/history/'+id)
  except Exception as e:
   print('HISTORY_POLL_ERROR',k,type(e).__name__,flush=True)
   time.sleep(3); continue
  if id in h:
   h=h[id]; (root/(k+'-history.json')).write_text(json.dumps(h,indent=2,ensure_ascii=False)+'\n')
   st=h.get('status',{});print('HISTORY_STATUS',k,st,flush=True)
   m=json.loads(manifest_path.read_text());m['runs'][k]['history_sha256']=sha(root/(k+'-history.json'));m['runs'][k]['history_status']=st
   outputs=h.get('outputs',{})
   files=[v for n in outputs.values() for lst in n.values() if isinstance(lst,list) for v in lst if isinstance(v,dict) and 'filename' in v]
   m['runs'][k]['output_descriptors']=files
   videos=[]
   for v in files:
    p=Path('/home/sean/projects/ComfyUI/output')/v.get('subfolder','')/v['filename']
    if p.exists() and p.suffix.lower() in ('.mp4','.webm','.mov'):
     item={'path':str(p),'sha256':sha(p),'bytes':p.stat().st_size}
     probe=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration,size:stream=index,codec_type,codec_name,width,height,r_frame_rate,nb_frames','-of','json',str(p)],capture_output=True,text=True)
     item['ffprobe']=json.loads(probe.stdout) if probe.returncode==0 else {'error':probe.stderr}
     videos.append(item)
   m['runs'][k]['videos']=videos
   if not videos or st.get('status_str')!='success':
    m['runs'][k]['outcome']='failed_or_missing_video';save_manifest(m);print('STOP',k,'failure',flush=True);return False
   m['runs'][k]['outcome']='generated';m['runs'][k]['done_utc']=datetime.datetime.now(datetime.timezone.utc).isoformat();save_manifest(m)
   print('COMPLETE',k,json.dumps(videos)[:2000],flush=True)
   return True
  if n%6==0: print('STILL_RUNNING',k,n*3,flush=True)
  time.sleep(3)
 print('WATCH_TIMEOUT',k,flush=True);return False
m=json.loads(manifest_path.read_text())
id=m['runs']['E2-A']['submit_response']['prompt_id']
if not watch('E2-A',id):raise SystemExit(1)
q=get('/queue')
if q['queue_running'] or q['queue_pending']:
 print('STOP_NONEMPTY_QUEUE',flush=True);raise SystemExit(2)
m=json.loads(manifest_path.read_text())
assert not m['runs']['E2-B']['submitted']
api=json.loads((root/'E2-B-api.json').read_text())
req=urllib.request.Request(url+'/prompt',data=json.dumps({'prompt':api,'client_id':'xia59-p2-first-batch'}).encode(),headers={'Content-Type':'application/json'})
try:
 result=json.load(urllib.request.urlopen(req,timeout=30))
except Exception as e:
 (root/'E2-B-submit-error.txt').write_text(repr(e)+'\n');raise
(root/'E2-B-submit-response.json').write_text(json.dumps(result,indent=2))
m['runs']['E2-B'].update({'submitted':True,'submit_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'submit_response':result})
save_manifest(m);print('SUBMITTED_E2_B',result,flush=True)
if not watch('E2-B',result['prompt_id']):raise SystemExit(3)
print('BOTH_GENERATED',flush=True)
