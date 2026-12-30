#!/usr/bin/env python3
"""WAR-105 S6 one-shot H3 run controller. Requires independently acquired Hive lease.
No retry of uncertain submissions. Monitors /history + queue and holds/heartbeats lease.
"""
import argparse,json,subprocess,hashlib,time,sys,os,uuid,traceback
from pathlib import Path
import requests
ROOT=Path("/home/sean/projects/canvas-lab")
BASE=ROOT/"docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121"
HIVE=ROOT/"docs/agent/scripts/hive_comfyui_dcr.py"
API="http://127.0.0.1:8188"
p=argparse.ArgumentParser();p.add_argument("variant",choices=["C4"]);p.add_argument("--lease-dir",required=True);args=p.parse_args()
RUN=BASE/("h3_run_"+args.variant)
LEASE=Path(args.lease_dir).resolve()
def sha(data):return hashlib.sha256(data).hexdigest()
def load_json(p):return json.loads(p.read_text())
def atomic_new(path,val):
 with path.open("x") as f:json.dump(val,f,ensure_ascii=False,indent=2)
def update_json(path,val):
 tmp=path.with_suffix(path.suffix+".partial")
 tmp.write_text(json.dumps(val,ensure_ascii=False,indent=2))
 tmp.replace(path)
def api_get(path,timeout=12):
 r=requests.get(API+path,timeout=timeout);r.raise_for_status();return r.json()
def cmd(*args,timeout=35):
 p=subprocess.run(args,capture_output=True,text=True,timeout=timeout)
 if p.returncode:raise RuntimeError("cmd failed "+str(args[:4])+" "+(p.stderr or p.stdout)[:400])
 return p.stdout
def log(event,**k):
 print(json.dumps({"event":event,"at":time.time(),**k},ensure_ascii=False),flush=True)
def safe_heartbeat():
 cmd("python3",str(HIVE),"heartbeat","--run-dir",str(LEASE),"--ttl","3600000")
wf_path=RUN/"workflow.json";wf=load_json(wf_path)
pre=load_json(RUN/"preflight.json")
lease=load_json(LEASE/"hive-dcr-lease.json")
assert lease["owner"]=="canvas-lab-chatgpt-dcr-WAR-105-S6-"+args.variant
assert pre["status"]=="CONDITIONAL_RESEARCH_USE_PREPARED"
assert sha(wf_path.read_bytes())==pre["workflowSha256"]
assert wf["5"]["inputs"]["length"]==141
assert wf["8"]["inputs"]["noise_seed"]==34001
assert wf["10"]["inputs"]["steps"]==8
assert (args.variant!="A")==("ref_videos.ref_video_0" in wf["5"]["inputs"])
for asset in pre["reference"]:
 assert sha(Path(asset["path"]).read_bytes())==asset["sha256"],str(asset["path"])
def queue_counts():
 q=api_get("/queue");return {"running":len(q["queue_running"]),"pending":len(q["queue_pending"])}
try:
 assert queue_counts()=={"running":0,"pending":0},"Queue not empty"
 import subprocess
 occupancy=json.loads(cmd("hive-resource","occupancy","--json"))
 assert occupancy.get("leases",{}).get(lease["lease_id"],{}).get("owner")==lease["owner"]
 request={"client_id":str(uuid.uuid4()),"prompt":wf}
 intent={"event":"BEFORE_SUBMIT","at":time.time(),"variant":args.variant,
         "workflowSHA256":pre["workflowSha256"],"inputs":pre["reference"],
         "seed":34001,"steps":8,"frames":141,"resolution":[1024,576],
         "leaseId":lease["lease_id"],"owner":lease["owner"],
         "requestDigest":sha(json.dumps(request,ensure_ascii=False,sort_keys=True).encode()),
         "retryPolicy":"EXACTLY_ONE_POST; uncertain outcome must query queue/history before any retry"}
 atomic_new(RUN/"before_submit.json",intent)
 log("BEFORE_SUBMIT",branch=args.variant)
 # Exactly one GPU submission
 try:
  resp=requests.post(API+"/prompt",json=request,timeout=50)
  payload=resp.json()
  if not resp.ok or payload.get("error"):
   update_json(RUN/"submit_rejected.json",{"status":resp.status_code,"data":payload})
   raise RuntimeError("Comfy rejected "+str(payload)[:1000])
 except requests.RequestException as e:
  update_json(RUN/"submit_uncertain.json",{"exception":repr(e),"queue":queue_counts()})
  raise
 job=payload.get("prompt_id")
 assert job, "Submission returned without prompt_id: must reconcile unknown"
 atomic_new(RUN/"submit_receipt.json",{"promptId":job,"status":"SUBMITTED",
  "clientId":request["client_id"],"response":payload,"time":time.time(),
  "workflowSHA256":pre["workflowSha256"]})
 log("SUBMITTED",promptId=job,branch=args.variant)
 started=time.monotonic();last_hb=started
 while True:
  elapsed=time.monotonic()-started
  if elapsed>2600:raise TimeoutError("Still running after 2600s; KEEP LEASE. No resubmit.")
  if time.monotonic()-last_hb>90:
   safe_heartbeat();last_hb=time.monotonic();log("HEARTBEAT",elapsedSeconds=int(elapsed))
  hist=api_get("/history/"+job,timeout=25)
  if job in hist:
   record=hist[job]
   update_json(RUN/"history.json",record)
   st=record.get("status",{})
   log("HISTORY",status=st.get("status_str"),completed=st.get("completed"))
   if st.get("completed") is True or st.get("status_str") in ("error","success"):
    break
  if int(elapsed)%40<11:log("RUNNING",elapsedSeconds=int(elapsed))
  time.sleep(11)
 st=record.get("status",{})
 if st.get("status_str")!="success" or not st.get("completed"):
  update_json(RUN/"outcome.json",{"status":"FAILED_COMFY_HISTORY","historyStatus":st})
  log("FAILED",comfyStatus=st)
 else:
  outputs=record.get("outputs",{})
  found=[]
  for node,data in outputs.items():
   for k,arr in data.items():
    if not isinstance(arr,list):continue
    for entry in arr:
     if not isinstance(entry,dict) or not entry.get("filename"):continue
     if not entry["filename"].lower().endswith((".mp4",".webm",".gif",".png")):continue
     subfolder=entry.get("subfolder","")
     type_=entry.get("type","output")
     root=Path("/home/sean/projects/ComfyUI")/type_
     if type_=="output":root=Path("/home/sean/projects/ComfyUI/output")
     file=root/subfolder/entry["filename"]
     if not file.exists():continue
     found.append({"node":node,"name":entry["filename"],"path":str(file),
                  "size":file.stat().st_size,"SHA256":sha(file.read_bytes())})
  result={"status":"SUCCESS_HISTORY","promptId":job,"outputs":found,
          "elapsedSeconds":round(time.monotonic()-started,1),
          "model":pre["model"],"seed":34001,"steps":8}
  update_json(RUN/"outcome.json",result)
  log("SUCCESS",outputs=found,elapsedSeconds=result["elapsedSeconds"])
 # Ensure no active queue and release safely
 if queue_counts()=={"running":0,"pending":0}:
  cmd("python3",str(HIVE),"release","--run-dir",str(LEASE))
  log("LEASE_RELEASED",branch=args.variant)
 else:
  log("LEASE_HELD_ACTIVE_QUEUE",queue=queue_counts())
except Exception:
 exc=traceback.format_exc()
 update_json(RUN/"run_error.json",{"traceback":exc,"at":time.time(),
   "notice":"Do not retry a possibly-submitted job without history and queue reconciliation"})
 log("RUN_ERROR",message=exc[-1500:])
 raise
