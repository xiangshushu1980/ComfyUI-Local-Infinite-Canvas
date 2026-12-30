import json,time,sys,subprocess,hashlib,uuid,datetime,threading,os
from pathlib import Path
import requests,psutil,websocket
root=Path.cwd()
base=root/'docs/validation/WAR-186/r2f-prep'
original=root/'docs/validation/WAR-186/r2d-run/B0/output-9-0.png'
projection=base/'cpu-check/cutout.png'
out=root/'docs/validation/WAR-186/r2f-run'
api='http://127.0.0.1:8188'
hive=str(Path.home()/'.pi/agent/bin/hive-resource')
lid=json.loads((out/'hive-dcr-lease.json').read_text())['lease_id']
owner='canvas-lab-chatgpt-dcr-WAR-186-R2f'
def stamp(): return datetime.datetime.now(datetime.timezone.utc).isoformat()
def save(p,x): p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def get(path): return requests.get(api+path,timeout=15).json()
def lease():
 d=json.loads(subprocess.check_output([hive,'occupancy','--json'],text=True))
 assert d['leases'][lid]['owner']==owner and 'gpu:0' in d['leases'][lid]['resources']
def idle():
 q=get('/queue'); assert q['queue_running']==q['queue_pending']==[],q
def heartbeat(): subprocess.run([hive,'lease','heartbeat',lid,'--ttl','900000'],check=True,capture_output=True)
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def sample():
 try:
  gpu=subprocess.check_output(['nvidia-smi','--query-gpu=memory.used,utilization.gpu','--format=csv,noheader,nounits'],text=True,timeout=5).strip().split(',')
  m=psutil.virtual_memory(); s=psutil.swap_memory()
  return {'at':stamp(),'gpu_mib':int(gpu[0]),'gpu_pct':int(gpu[1]),'ram_used_mib':(m.total-m.available)//1048576,'ram_available_mib':m.available//1048576,'swap_used_mib':s.used//1048576}
 except Exception as e:return {'at':stamp(),'error':str(e)}
def upload(p):
 with p.open('rb') as f:
  r=requests.post(api+'/upload/image',files={'image':(p.name,f,'image/png')},data={'subfolder':'WAR-186/r2f','type':'input','overwrite':'false'},timeout=45)
 r.raise_for_status(); j=r.json(); save(out/(p.stem+'-upload.json'),j)
 return j['subfolder']+'/'+j['name'] if j['subfolder'] else j['name']
uncertain=False
current=None
hb_stop=threading.Event(); hb_failed=threading.Event()
def hb_loop():
 while not hb_stop.wait(60):
  try: heartbeat()
  except Exception as e:
   (out/'heartbeat-error.txt').write_text(str(e));hb_failed.set();return
heartbeat();lease()
threading.Thread(target=hb_loop,daemon=True).start()
try:
 idle()
 groups=sys.argv[1:]
 assert groups in (['D0','D1','D2'],['D3'])
 if groups==['D3']: assert (out/'D3-parent.json').exists()
 schema=get('/object_info')
 for a in groups:
  current=a; d=out/a; d.mkdir()
  lease(); idle()
  if hb_failed.is_set(): raise RuntimeError('heartbeat failed')
  g=json.loads((base/(a+'-workflow-template.json')).read_text())
  inp=None if a=='D0' else (out/'D3-input/cutout.png' if a=='D3' else base/(a+'-cpu')/'cutout.png')
  if inp is not None: g['ref_0']['inputs']['image']=upload(inp)
  for n in g.values():
   assert n['class_type'] in schema
   for k,v in n['inputs'].items():
    if k in ('unet_name','clip_name','vae_name','lora_name'): assert v in schema[n['class_type']]['input']['required'][k][0]
  g['9']['inputs']['filename_prefix']='WAR-186/r2f/'+a
  client=str(uuid.uuid4())
  req={'prompt':g,'client_id':client}
  save(d/'workflow.json',g);save(d/'request.json',req)
  save(d/'before-submit.json',{'at':stamp(),'lease':lid,'input_sha256':digest(inp) if inp else None,'seed':g['7']['inputs']['seed']})
  stop=threading.Event(); samples=[]; events=[]
  def monitor():
   while not stop.is_set():
    z=sample();samples.append(z)
    with (d/'metrics.jsonl').open('a') as f:f.write(json.dumps(z)+'\n')
    stop.wait(1)
  def wslog():
   try:
    ws=websocket.create_connection('ws://127.0.0.1:8188/ws?clientId='+client,timeout=2)
    while not stop.is_set():
     try: raw=ws.recv()
     except websocket.WebSocketTimeoutException: continue
     if isinstance(raw,str):
      j=json.loads(raw)
      if j.get('type') in ('execution_start','executing','execution_cached','execution_success','execution_error','execution_interrupted'):
       e={'at':stamp(),'event':j};events.append(e)
       with (d/'events.jsonl').open('a') as f:f.write(json.dumps(e)+'\n')
    ws.close()
   except Exception as e:(d/'ws-error.txt').write_text(str(e))
  t=threading.Thread(target=monitor,daemon=True);t.start()
  w=threading.Thread(target=wslog,daemon=True);w.start()
  start=time.monotonic()
  try:
   uncertain=True
   r=requests.post(api+'/prompt',json=req,timeout=45)
   save(d/'submit-response.json',{'status_code':r.status_code,'response':r.text})
   if r.status_code==400: uncertain=False;raise RuntimeError('graph rejected: '+r.text[:1000])
   r.raise_for_status();pid=r.json()['prompt_id'];save(d/'receipt.json',{'prompt_id':pid,'at':stamp()})
   print(a,'SUBMITTED',pid,flush=True)
   while True:
    if time.monotonic()-start>240: raise RuntimeError('history unresolved at 240s; reconcile before release')
    try: hist=get('/history/'+pid).get(pid)
    except Exception: time.sleep(3);continue
    if hist:
     save(d/'history.json',hist)
     if hist.get('status',{}).get('completed') or hist.get('status',{}).get('status_str') in ('error','success'):
      uncertain=False;break
    time.sleep(2)
   elapsed=time.monotonic()-start
  finally:
   stop.set();t.join(timeout=8);w.join(timeout=4)
  ok=hist.get('status',{}).get('status_str')=='success'
  files=[]
  if ok:
   for n,v in hist.get('outputs',{}).items():
    for i,x in enumerate(v.get('images',[])):
     rr=requests.get(api+'/view',params={'filename':x['filename'],'subfolder':x.get('subfolder',''),'type':x.get('type','output')},timeout=45);rr.raise_for_status()
     p=d/('output-'+str(n)+'-'+str(i)+'.png');p.write_bytes(rr.content)
     files.append({'file':p.name,'sha256':digest(p)})
   assert files,'no output'
  valid=[s for s in samples if 'gpu_mib' in s]
  report={'group':a,'success':ok,'seconds_submit_to_history':elapsed,'sampled_peak_gpu_mib':max((x['gpu_mib'] for x in valid),default=None),'sampled_peak_wsl_ram_mib':max((x['ram_used_mib'] for x in valid),default=None),'sampled_peak_swap_mib':max((x['swap_used_mib'] for x in valid),default=None),'samples':len(valid),'output':files}
  save(d/'result.json',report); print(json.dumps(report),flush=True)
  if not ok:
   msg=json.dumps(hist.get('status',{})).lower()
   if a=='D0' and ('circular' in msg or 'pe_embedder' in msg) and not any(x in msg for x in ('out of memory','cuda error','allocation')):
    idle(); print('D0 compatibility failure; continue independent groups',flush=True); continue
   raise RuntimeError(a+' execution failed; no subsequent group')
  if hb_failed.is_set(): raise RuntimeError('heartbeat failed')
  if any(x.get('ram_available_mib',99999)<2048 for x in valid):raise RuntimeError('memory pressure; stop subsequent groups')
  idle()
except Exception as e:
 save(out/'batch-error.json',{'at':stamp(),'group':current,'uncertain_submission':uncertain,'error':str(e)})
 print('STOP',str(e),flush=True)
finally:
 if not uncertain and (current=='D3' or (out/'batch-error.json').exists()):
  try:
   idle();time.sleep(2);idle();lease()
   r=subprocess.run([hive,'lease','release',lid],check=True,capture_output=True,text=True)
   save(out/'release.json',{'at':stamp(),'stdout':r.stdout,'occupancy':json.loads(subprocess.check_output([hive,'occupancy','--json'],text=True))})
   print('LEASE RELEASED',flush=True)
  except Exception as e: print('RELEASE BLOCKED',str(e),flush=True)
 elif uncertain: print('UNRESOLVED: do not retry or release; inspect lease and queue',flush=True)
 else: print('D0-D2 complete, lease retained for immediate D2 visual gate',flush=True)
 hb_stop.set()
