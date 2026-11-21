#!/home/sean/projects/ComfyUI/venv/bin/python
"""WAR-108: one authorized G2w weak-background reinterpretation on frozen G1 inputs."""
from pathlib import Path
import json,hashlib,time,uuid,subprocess,traceback,copy
import requests
BASE=Path(__file__).resolve().parent
ROOT=Path("/home/sean/projects/canvas-lab")
C2=ROOT/"docs/validation/WAR-105/s6-c2-weak-proxy-20261121/h3_run_C2"
HIVE=ROOT/"docs/agent/scripts/hive_comfyui_dcr.py"
INPUT=Path("/home/sean/projects/ComfyUI/input")
COMFY="http://127.0.0.1:8188"
LEASE=BASE/"lease_once"
def sha(path):
    h=hashlib.sha256()
    with open(path,"rb") as f:
        for block in iter(lambda:f.read(1024*1024),b""): h.update(block)
    return h.hexdigest()
def write(name,item):
    path=BASE/name
    tmp=path.with_suffix(path.suffix+".tmp")
    tmp.write_text(json.dumps(item,ensure_ascii=False,indent=2))
    tmp.replace(path)
def cmd(*args):
    p=subprocess.run(args,capture_output=True,text=True,timeout=50)
    if p.returncode: raise RuntimeError("command failure: "+str(args[:3])+" "+p.stderr[-400:])
    return p.stdout
def log(*args): print(time.strftime("%H:%M:%S"),*args,flush=True)
def get(s):
    r=requests.get(COMFY+s,timeout=30)
    r.raise_for_status()
    return r.json()
def queue():
    q=get("/queue")
    return len(q["queue_running"]),len(q["queue_pending"])
if (BASE/"submit_receipt.json").exists() or LEASE.exists():
    raise RuntimeError("Prior execution evidence exists. DO NOT resubmit.")
basewf=json.loads((C2/"workflow.json").read_text())
source_manifest=json.loads((C2/"preflight.json").read_text())
prompt=(BASE/"prompt.txt").read_text()
assert prompt.count("subject_definitions:")==1 and prompt.count("retention_analysis:")==1
assert basewf["5"]["inputs"]["prompt"]==(C2/"prompt.txt").read_text()
wf=copy.deepcopy(basewf)
wf["5"]["inputs"]["prompt"]=prompt
wf["15"]["inputs"]["filename_prefix"]="WAR-108/G2w-weak-background/G2w_weakbg_seed34001"
assert basewf["8"]["inputs"]["noise_seed"]==wf["8"]["inputs"]["noise_seed"]==34001
assert wf["10"]["inputs"]["steps"]==8 and wf["5"]["inputs"]["length"]==141
assert wf["5"]["inputs"]["width"]==1024 and wf["5"]["inputs"]["height"]==576
assert wf["5"]["inputs"]["ref_videos.ref_video_0"]==["20",0]
assert wf["5"]["inputs"]["ref_images.ref_image_0"]==["16",0] and wf["5"]["inputs"]["ref_images.ref_image_1"]==["17",0] and wf["5"]["inputs"]["ref_images.ref_image_2"]==["18",0]
for idx,node,key in [(0,"16","image"),(1,"17","image"),(2,"18","image"),(3,"19","file")]:
    p=INPUT/wf[node]["inputs"][key]
    assert str(p)==source_manifest["reference"][idx]["path"],("path drift",p)
    assert sha(p)==source_manifest["reference"][idx]["sha256"],("input drift",p)
write("workflow_execution.json",wf)
write("execution_freeze.json",{"baseline":"WAR-108 G1 Golden Baseline (same G1/C2 inputs)","baselineWorkflowSha256":sha(C2/"workflow.json"),
        "promptSha256":sha(BASE/"prompt.txt"),"workflowSha256":sha(BASE/"workflow_execution.json"),
        "refPaths":source_manifest["reference"],"seed":34001,"steps":8,"frames":141,"fps":24,
        "resolution":[1024,576],"change":"Only environment reference roles in the six-part prompt and unique SaveVideo prefix changed. C2 3 images plus video unchanged",
        "approval":"User explicitly authorized G2w one H3 generation in current conversation (2026-11-21)."})
check=json.loads(cmd("python3",str(HIVE),"check"))
assert check["readiness"]=="eligible" and check["queue"]=="idle",check
assert queue()==(0,0), "Comfy queue not idle"
log("PREFLIGHT_PASS","promptSHA",sha(BASE/"prompt.txt"))
lease=None
job=None
done=False
try:
    cmd("python3",str(HIVE),"acquire","--task","WAR-108-G2W-WEAK-BACKGROUND","--run-dir",str(LEASE),"--ttl","3600000")
    lease=json.loads((LEASE/"hive-dcr-lease.json").read_text())
    occupancy=json.loads(cmd("hive-resource","occupancy","--json"))
    assert occupancy.get("leases",{}).get(lease["lease_id"],{}).get("owner")==lease["owner"]
    assert queue()==(0,0)
    request={"client_id":str(uuid.uuid4()),"prompt":wf}
    write("request.json",request)
    write("before_submit.json",{"at":time.time(),"lease":lease["lease_id"],"promptSha256":sha(BASE/"prompt.txt"),
        "workflowSha256":sha(BASE/"workflow_execution.json"),"refPaths":source_manifest["reference"],"intent":"one POST only"})
    log("LEASE_ACQUIRED",lease["lease_id"])
    response=requests.post(COMFY+"/prompt",json=request,timeout=55)
    body=response.json()
    if not response.ok or body.get("error"): raise RuntimeError("Comfy rejected "+str(body)[:700])
    job=body["prompt_id"]
    write("submit_receipt.json",{"promptId":job,"response":body,"at":time.time()})
    log("SUBMITTED",job)
    start=time.monotonic()
    beat=start
    record=None
    while time.monotonic()-start<2500:
        history=get("/history/"+job)
        if job in history:
            record=history[job]
            write("history.json",record)
            st=record.get("status",{})
            if st.get("completed") or st.get("status_str")=="error": break
        if time.monotonic()-beat>90:
            cmd("python3",str(HIVE),"heartbeat","--run-dir",str(LEASE),"--ttl","3600000")
            beat=time.monotonic()
            log("HEARTBEAT")
        time.sleep(10)
    else:
        raise TimeoutError("Job still running. Do not automatically resubmit.")
    assert record and record["status"].get("status_str")=="success" and record["status"].get("completed"),"H3 history not successful"
    output=record["outputs"].get("15")
    assert output,"SaveVideo node 15 missing"
    files=[v for arr in output.values() if isinstance(arr,list) for v in arr if isinstance(v,dict) and v.get("filename","").endswith(".mp4")]
    assert files, "No SaveVideo MP4"
    v=files[0]
    video=Path("/home/sean/projects/ComfyUI/output")/v.get("subfolder","")/v["filename"]
    assert video.is_file()
    info={"status":"SUCCESS_HISTORY","promptId":job,"video":str(video),
          "sha256":sha(video),"elapsedSeconds":round(time.monotonic()-start,1)}
    write("outcome.json",info)
    log("H3_SUCCESS",str(video),info["sha256"],info["elapsedSeconds"])
    done=True
except Exception:
    write("execution_error.json",{"at":time.time(),"job":job,"traceback":traceback.format_exc(),
                                  "warning":"Do not resubmit without checking queue/history."})
    log("ERROR",traceback.format_exc()[-1000:])
    raise
finally:
    if lease and done and queue()==(0,0):
        cmd("python3",str(HIVE),"release","--run-dir",str(LEASE))
        log("LEASE_RELEASED")
    elif lease:log("LEASE_RETAINED_UNCERTAIN_OR_ACTIVE")
