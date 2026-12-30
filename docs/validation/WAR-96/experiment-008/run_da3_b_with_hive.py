#!/usr/bin/env python3
"""008 DA3 one-shot wrapper: verified Hive lease -> one native Comfy submit -> verified terminal -> release."""
import subprocess,sys,json,time,datetime,hashlib
from pathlib import Path
R=Path(__file__).resolve().parent
PROJECT=R.parents[3]
helper=PROJECT/'docs/agent/scripts/hive_comfyui_dcr.py'
lease_dir=R/'da3-b-lease'
run_dir=R/'da3_b_run_01'
assert not lease_dir.exists() and not run_dir.exists(),'Existing DA3 run or lease: reconcile, do not retry'
def utc():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
start=utc();t0=time.perf_counter_ns()
lease=None;status='FAIL_BEFORE_SUBMIT';exitCode=None;stdout='';stderr=''
try:
 a=subprocess.run([sys.executable,str(helper),'acquire','--task','WAR96-008-DA3-B','--run-dir',str(lease_dir)],capture_output=True,text=True,timeout=80)
 (R/'da3-acquire-command.json').write_text(json.dumps({'stdout':a.stdout,'stderr':a.stderr,'exitCode':a.returncode,'atUtc':utc()},ensure_ascii=False,indent=2))
 assert a.returncode==0,'Hive acquire failed'
 receipt=json.loads((lease_dir/'hive-dcr-lease.json').read_text())
 lease=receipt['lease_id']
 print('DA3_008_LEASE_ACQUIRED',lease,flush=True)
 p=subprocess.run([sys.executable,str(R/'run_da3_b_once.py'),'--lease-id',lease],capture_output=True,text=True,timeout=900)
 stdout=p.stdout;stderr=p.stderr;exitCode=p.returncode
 (R/'da3-stdout.log').write_text(stdout)
 (R/'da3-stderr.log').write_text(stderr)
 print(stdout[-3000:],flush=True)
 if p.returncode:print('DA3_008_EXIT_NONZERO',p.returncode,stderr[-1000:],flush=True)
 else:print('DA3_008_RUN_DONE',flush=True)
 assert p.returncode==0,'DA3 script failed, see logs'
 h=json.loads((run_dir/'history.json').read_text())
 assert h.get('status',{}).get('completed') and h.get('status',{}).get('status_str')=='success'
 assert (run_dir/'result.json').exists()
 status='SUCCESS'
finally:
 try:
  if lease and (run_dir/'history.json').exists():
   h=json.loads((run_dir/'history.json').read_text())
   if h.get('status',{}).get('completed') or h.get('status',{}).get('status_str') in ('success','error'):
    result=subprocess.run([sys.executable,str(helper),'release','--run-dir',str(lease_dir)],capture_output=True,text=True,timeout=60)
    (R/'da3-release-command.json').write_text(json.dumps({'atUtc':utc(),'stdout':result.stdout,'stderr':result.stderr,'exitCode':result.returncode},ensure_ascii=False,indent=2))
    print('DA3_008_RELEASE',result.returncode,result.stdout[:500],flush=True)
  elif lease and not (run_dir/'submission_intent.json').exists() and not (run_dir/'submission_unknown.json').exists():
   result=subprocess.run([sys.executable,str(helper),'release','--run-dir',str(lease_dir)],capture_output=True,text=True,timeout=60)
   print('DA3_008_PRESUBMIT_RELEASE',result.returncode,flush=True)
 except Exception as e:print('DA3_008_RELEASE_RECONCILE_REQUIRED',repr(e),flush=True)
 end=utc();duration=round((time.perf_counter_ns()-t0)/1e6)
 outputs=[{'path':str(f.relative_to(R)),'sha256':sha(f)} for f in [run_dir/'depth.png',run_dir/'confidence.png',run_dir/'surface.glb',run_dir/'workflow.json',run_dir/'history.json'] if f.exists()]
 event={'experimentNo':8,'stageId':'02_da3_qwen_b','attemptNo':1,'event':'real_da3_single_image_mono_and_glb','startedAtUtc':start,'endedAtUtc':end,'wallDurationMs':duration,'status':status,'inputPathsWithSha256':[{'path':'qwen_b_run_01/output-00.png','sha256':sha(R/'qwen_b_run_01/output-00.png')}],'outputPathsWithSha256':outputs,'toolOrModel':'DA3 Base mono fp16 504 + Hive GPU lease','queueWaitMs':None,'gpuInferenceMs':None,'toolExecutionMs':None,'agentThinkingMs':None,'renderMs':None,'notes':'Total includes Hive acquire, model load/inference, mesh export, ComfyUI wait and final lease release; GPU-only breakdown UNKNOWN'}
 with (R/'stage-events.jsonl').open('a') as f:f.write(json.dumps(event,ensure_ascii=False)+'\n')
 print('DA3_008_FINAL',json.dumps({'status':status,'wallDurationMs':duration,'files':outputs},ensure_ascii=False),flush=True)
