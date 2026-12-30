import json,time,hashlib,urllib.request,datetime,subprocess
from pathlib import Path
o=Path('/home/sean/projects/canvas-lab/docs/validation/XIA-59-shotplan/p2/e3-handoff-20261107')
mf=o/'MANIFEST.json';base='http://127.0.0.1:8188'
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(m):mf.write_text(json.dumps(m,indent=2,ensure_ascii=False)+'\n')
def get(url,timeout=7):return json.load(urllib.request.urlopen(base+url,timeout=timeout))
def submit(k):
 m=json.loads(mf.read_text());assert not m['runs'][k]['submitted']
 q=get('/queue');assert not q['queue_running'] and not q['queue_pending'],'STOP: another job already running'
 # This GPU has existing single-process model cache; do not unload or restart services.
 g=subprocess.run(['/usr/lib/wsl/lib/nvidia-smi','--query-gpu=memory.used,memory.free,utilization.gpu','--format=csv,noheader'],capture_output=True,text=True)
 if g.returncode:raise RuntimeError('GPU status unavailable')
 used,free,load=[int(x.strip().split()[0]) for x in g.stdout.strip().split(',')]
 print('PRE_SUBMIT_GPU',k,used,free,load,flush=True)
 if load>5 or free<3000: raise RuntimeError('GPU is busy or insufficient available VRAM')
 api_path=o/f'{k}-api.json'
 assert sha(api_path)==m['runs'][k]['api_sha256']
 api=json.loads(api_path.read_text())
 req=urllib.request.Request(base+'/prompt',data=json.dumps({'prompt':api,'client_id':'xia59-e3-handoff'}).encode(),headers={'Content-Type':'application/json'})
 try:res=json.load(urllib.request.urlopen(req,timeout=15))
 except Exception as e:
  (o/f'{k}-submit-error.txt').write_text(repr(e)+'\n');raise
 (o/f'{k}-submit-response.json').write_text(json.dumps(res,indent=2))
 m['runs'][k].update({'submitted':True,'submitted_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'submit_response':res,'gpu_before':{'used_mib':used,'free_mib':free}});save(m)
 print('SUBMITTED',k,res,flush=True)
 return res['prompt_id']
def watch(k,pid):
 for tick in range(200):
  try: resp=get('/history/'+pid,timeout=6)
  except Exception as e:
   print('POLL_UNAVAILABLE',k,type(e).__name__,flush=True);time.sleep(3);continue
  if pid in resp:
   h=resp[pid];hf=o/f'{k}-history.json';hf.write_text(json.dumps(h,ensure_ascii=False,indent=2)+'\n')
   m=json.loads(mf.read_text());r=m['runs'][k];r['history_sha256']=sha(hf);r['history_status']=h.get('status',{})
   desc=[v for n in h.get('outputs',{}).values() for arr in n.values() if isinstance(arr,list) for v in arr if isinstance(v,dict) and 'filename' in v]
   r['outputs']=desc;videos=[]
   for obj in desc:
    p=Path('/home/sean/projects/ComfyUI/output')/obj.get('subfolder','')/obj['filename']
    if p.exists() and p.suffix.lower()=='.mp4':
     probe=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration,size:stream=index,codec_type,codec_name,width,height,r_frame_rate,nb_frames','-of','json',str(p)],capture_output=True,text=True)
     videos.append({'path':str(p),'sha256':sha(p),'bytes':p.stat().st_size,'ffprobe':json.loads(probe.stdout) if probe.returncode==0 else probe.stderr})
   r['videos']=videos
   times=[x[1]['timestamp'] for x in h.get('status',{}).get('messages',[]) if isinstance(x,list) and x[0] in ('execution_start','execution_success')]
   if len(times)==2:r['gpu_seconds']=round((times[-1]-times[0])/1000,3)
   r['result']='success' if h.get('status',{}).get('status_str')=='success' and videos else 'failed'
   save(m);print('COMPLETED',k,r['result'],'videos',len(videos), 'seconds',r.get('gpu_seconds'),flush=True)
   return r['result']=='success'
  if tick%10==0: print('PENDING',k,tick*3,flush=True)
  time.sleep(3)
 print('POLL_TIMEOUT',k,flush=True);return False
if __name__=='__main__':
 import sys
 k=sys.argv[1];assert k in ('E3-D','E3-M')
 pid=submit(k)
 if not watch(k,pid):raise SystemExit(2)
