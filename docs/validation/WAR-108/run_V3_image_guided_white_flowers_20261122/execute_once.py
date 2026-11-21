#!/home/sean/projects/ComfyUI/venv/bin/python
"""WAR-108 V3: exactly one authorized H3 video-edit experiment; preserve frozen G1."""
from pathlib import Path
import json,hashlib,time,uuid,subprocess,traceback
import requests
BASE=Path(__file__).resolve().parent
ROOT=Path('/home/sean/projects/canvas-lab')
HIVE=ROOT/'docs/agent/scripts/hive_comfyui_dcr.py'
INPUT=Path('/home/sean/projects/ComfyUI/input')
URL='http://127.0.0.1:8188'
LEASE=BASE/'lease_once'
def sha(p):
    h=hashlib.sha256()
    with Path(p).open('rb') as f:
        for b in iter(lambda:f.read(1048576),b''):h.update(b)
    return h.hexdigest()
def save(n,v):
    p=BASE/n;tmp=p.with_name(p.name+'.tmp');tmp.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');tmp.replace(p)
def cmd(*args):
    p=subprocess.run(args,capture_output=True,text=True,timeout=60)
    if p.returncode:raise RuntimeError('command '+str(args[:3])+' failed: '+p.stderr[-500:])
    return p.stdout
def get(route):
    r=requests.get(URL+route,timeout=30);r.raise_for_status();return r.json()
def idle():
    q=get('/queue')
    return len(q['queue_running'])==0 and len(q['queue_pending'])==0
def log(*a):print(time.strftime('%Y-%m-%dT%H:%M:%S'),*a,flush=True)
if (BASE/'submit_receipt.json').exists() or LEASE.exists():
    raise RuntimeError('Prior submission or lease exists; do not resubmit')
freeze=json.loads((BASE/'execution_freeze.json').read_text())
wf=json.loads((BASE/'workflow_execution.json').read_text())
assert sha(BASE/'prompt.txt')==freeze['promptSha256']
assert sha(BASE/'workflow_execution.json')==freeze['workflowSha256']
assert sha(INPUT/wf['19']['inputs']['file'])==freeze['sourceSha256']
assert wf['5']['inputs']['prompt']==(BASE/'prompt.txt').read_text()
assert '[video editing + reference generation]' in wf['5']['inputs']['prompt']
assert wf['5']['inputs']['ref_videos.ref_video_0']==['20',0]
assert wf['5']['inputs']['ref_images.ref_image_0']==['16',0]
assert sha(INPUT/wf['16']['inputs']['image'])==freeze['styleImageSha256']
assert wf['5']['inputs']['length']==141 and wf['8']['inputs']['noise_seed']==34001
check=json.loads(cmd('python3',str(HIVE),'check'))
assert check['readiness']=='eligible' and check['queue']=='idle',check
assert idle(), 'queue unexpectedly active'
lease=None;job=None;completed=False
log('PREFLIGHT_PASS')
try:
    cmd('python3',str(HIVE),'acquire','--task','WAR-108-V3-IMAGE-GUIDED-FLOWER','--run-dir',str(LEASE),'--ttl','3600000')
    lease=json.loads((LEASE/'hive-dcr-lease.json').read_text())
    occ=json.loads(cmd('hive-resource','occupancy','--json'))
    assert occ.get('leases',{}).get(lease['lease_id'],{}).get('owner')==lease['owner']
    assert idle()
    req={'client_id':str(uuid.uuid4()),'prompt':wf}
    save('request.json',req)
    save('before_submit.json',{'at':time.time(),'leaseId':lease['lease_id'],'sourceSha256':freeze['sourceSha256'],'promptSha256':freeze['promptSha256'],'workflowSha256':freeze['workflowSha256'],'intent':'exactly one POST'})
    log('LEASE_ACQUIRED',lease['lease_id'])
    resp=requests.post(URL+'/prompt',json=req,timeout=60)
    body=resp.json()
    if not resp.ok or body.get('error'):raise RuntimeError('ComfyUI rejected '+str(body)[:700])
    job=body['prompt_id']
    save('submit_receipt.json',{'promptId':job,'response':body,'at':time.time()})
    log('SUBMITTED',job)
    started=time.monotonic();beat=started;rec=None
    while time.monotonic()-started<2600:
        history=get('/history/'+job)
        if job in history:
            rec=history[job];save('history.json',rec)
            if rec.get('status',{}).get('completed') or rec.get('status',{}).get('status_str')=='error':break
        if time.monotonic()-beat>90:
            cmd('python3',str(HIVE),'heartbeat','--run-dir',str(LEASE),'--ttl','3600000')
            beat=time.monotonic();log('HEARTBEAT')
        time.sleep(9)
    else:raise TimeoutError('history not terminal; do not resubmit')
    assert rec and rec['status'].get('status_str')=='success' and rec['status'].get('completed'),rec.get('status') if rec else 'no history'
    output=rec['outputs'].get('15',{})
    files=[v for arr in output.values() if isinstance(arr,list) for v in arr if isinstance(v,dict) and v.get('filename','').endswith('.mp4')]
    assert files,'SaveVideo Node15 no output'
    v=files[0]
    movie=Path('/home/sean/projects/ComfyUI/output')/v.get('subfolder','')/v['filename']
    assert movie.is_file()
    save('outcome.json',{'status':'SUCCESS_HISTORY','promptId':job,'video':str(movie),'sha256':sha(movie),'elapsedSeconds':round(time.monotonic()-started,1)})
    log('SUCCESS',str(movie),'sha',sha(movie))
    completed=True
except BaseException:
    save('execution_error.json',{'job':job,'at':time.time(),'traceback':traceback.format_exc(),'note':'Check job history/queue before retry'})
    log('ERROR',traceback.format_exc()[-1300:])
    raise
finally:
    if lease and completed and idle():
        cmd('python3',str(HIVE),'release','--run-dir',str(LEASE))
        log('LEASE_RELEASED')
    elif lease:
        log('LEASE_RETAINED_TO_PROTECT_ACTIVE_OR_UNCERTAIN_JOB')
