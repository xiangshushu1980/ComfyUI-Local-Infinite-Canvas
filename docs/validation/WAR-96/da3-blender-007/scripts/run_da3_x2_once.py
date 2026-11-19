"""WAR-96 007/X3, one pre-existing ComfyUI Depth Anything 3 Base mono image->GLB call.
No new weights, no retries, no writes outside this task + owned ComfyUI input/output.
ChatGPT DCR must acquire a genuine Hive gpu:0 lease with task-specific owner.
"""
import hashlib, json, os, sys, time, uuid, argparse
from pathlib import Path
from urllib.parse import urlencode
import requests

ROOT=Path(__file__).resolve().parents[1]
RUN=ROOT/"native_run_01"
SOURCE=ROOT.parent/"controlled-x2/native_run_01/output-00.png"
ENDPOINT="http://127.0.0.1:8188"
SOURCE_SHA="f1d7904f099b0d711d27d8c8566f04a61841a8e3bec07921c37e29087267e5f5"
UPLOAD_NAME="WAR96_007_X2_reference_"+SOURCE_SHA[:12]+".png"
PREFIX="war96/007_da3_x2_single_image_20261119"
def sha(b):return hashlib.sha256(b).hexdigest()
def store(fname,v):
    p=RUN/fname
    if p.exists():raise FileExistsError("Refusing to overwrite "+str(p))
    p.write_text(json.dumps(v,ensure_ascii=False,indent=2,sort_keys=True)+"\n",encoding="utf-8")
def get_json(s,path,timeout=20):
    r=s.get(ENDPOINT+path,timeout=timeout);r.raise_for_status();return r.json()

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--lease-id",required=True)
    a=parser.parse_args()
    assert not RUN.exists(),"Immutable 007 native_run_01 exists. Investigate receipt; never resubmit."
    assert SOURCE.exists() and sha(SOURCE.read_bytes())==SOURCE_SHA
    assert len(a.lease_id)>10
    import subprocess
    receipt=json.loads((ROOT/"hive-dcr-lease.json").read_text())
    assert receipt["lease_id"]==a.lease_id
    assert receipt["owner"]=="canvas-lab-chatgpt-dcr-WAR96-007"
    assert receipt["hostIdentity"].startswith("ChatGPT")
    occupancy=json.loads(subprocess.check_output(["hive-resource","occupancy","--json"],text=True,timeout=18))
    lease=occupancy.get("leases",{}).get(a.lease_id)
    assert lease and "gpu:0" in lease.get("resources",[])
    assert lease.get("owner")==receipt["owner"], "Hive lease must be owned by this DCR task"
    s=requests.Session()
    info=get_json(s,"/system_stats")
    queue=get_json(s,"/queue")
    assert not queue.get("queue_running") and not queue.get("queue_pending"),"ComfyUI busy; do not submit"
    for node in ["LoadDA3Model","DA3Inference","DA3Render","DA3GeometryToMesh","SaveGLB","SaveImage","LoadImage"]:
        j=get_json(s,"/object_info/"+node)
        assert node in j, "Missing ComfyUI node: "+node
    assert "depth_anything_3_base.safetensors" in get_json(s,"/object_info/LoadDA3Model")["LoadDA3Model"]["input"]["required"]["model_name"][1]["options"]
    RUN.mkdir(parents=True)
    store("preflight.json",{"source_sha":SOURCE_SHA,"lease_id":a.lease_id,
             "comfyui_version":info["system"]["comfyui_version"],
             "available_vram_bytes":info["devices"][0]["vram_free"],
             "queue_running":0,"queue_pending":0,
             "model":"depth_anything_3_base.safetensors","mode":"mono","resolution":504,
             "input_source":str(SOURCE),"scope":"single_image_not_metric_not_multiview"})
    with SOURCE.open("rb") as f:
        uploaded=s.post(ENDPOINT+"/upload/image",files={"image":(UPLOAD_NAME,f,"image/png")},
                        data={"type":"input","overwrite":"false"},timeout=45)
    uploaded.raise_for_status()
    upload=uploaded.json()
    assert upload.get("name")==UPLOAD_NAME and upload.get("type") in ("input",None)
    location=upload.get("subfolder","")
    from urllib.parse import quote
    view=s.get(ENDPOINT+"/view",params={"filename":UPLOAD_NAME,"subfolder":location,"type":"input"},timeout=30)
    view.raise_for_status()
    assert sha(view.content)==SOURCE_SHA
    store("upload.json",{"filename":UPLOAD_NAME,"subfolder":location,"type":"input",
                         "server_verified_sha256":SOURCE_SHA,"route":"ComfyUI /upload/image & /view"})
    source_ref=f"{location}/{UPLOAD_NAME}" if location else UPLOAD_NAME
    workflow={
        "1":{"class_type":"LoadImage","inputs":{"image":source_ref}},
        "6":{"class_type":"LoadDA3Model","inputs":{"model_name":"depth_anything_3_base.safetensors","weight_dtype":"fp16"}},
        "7":{"class_type":"DA3Inference","inputs":{"da3_model":["6",0],"image":["1",0],
                      "resolution":504,"resize_method":"upper_bound_resize","mode":"mono"}},
        "8":{"class_type":"DA3Render","inputs":{"da3_geometry":["7",0],
                      "output":"depth","output.normalization":"v2_style","output.apply_sky_clip":False}},
        "9":{"class_type":"SaveImage","inputs":{"images":["8",0],"filename_prefix":PREFIX+"/depth"}},
        "10":{"class_type":"DA3Render","inputs":{"da3_geometry":["7",0],"output":"confidence","output.colored":False}},
        "11":{"class_type":"SaveImage","inputs":{"images":["10",0],"filename_prefix":PREFIX+"/confidence"}},
        "20":{"class_type":"DA3GeometryToMesh","inputs":{"da3_geometry":["7",0],"batch_index":0,
                   "decimation":2,"discontinuity_threshold":0.04,"confidence_threshold":0.1,
                   "use_sky_mask":False,"texture":True}},
        "30":{"class_type":"SaveGLB","inputs":{"mesh":["20",0],"filename_prefix":PREFIX+"/surface"}}
    }
    store("workflow.json",workflow)
    client="war96-x1-"+uuid.uuid4().hex
    payload={"prompt":workflow,"client_id":client}
    store("submission_intent.json",{"status":"about_to_post_once","client_id":client,"lease_id":a.lease_id,
          "workflow_sha256":sha((RUN/"workflow.json").read_bytes()),"upload_sha256":SOURCE_SHA})
    # One single POST, no retries even if timeout. Preserve evidence and STOP on uncertainty.
    try:
        resp=s.post(ENDPOINT+"/prompt",json=payload,timeout=45)
        resp.raise_for_status()
        submitted=resp.json()
    except BaseException as e:
        store("submission_unknown.json",{"status":"UNKNOWN_POST_OUTCOME","client_id":client,
               "error_type":type(e).__name__,"error":str(e)[:600],
               "recovery":"Inspect /queue and history before any new POST; do not automatically release lease."})
        raise
    assert submitted.get("prompt_id"),f"Response missing prompt ID: {str(submitted)[:600]}"
    prompt_id=submitted["prompt_id"]
    store("submission.json",{"client_id":client,"prompt_id":prompt_id,"status":"confirmed_submitted",
                             "number":submitted.get("number")})
    start=time.monotonic()
    history=None
    for tick in range(450):
        h=get_json(s,"/history/"+prompt_id,timeout=30)
        if h.get(prompt_id):
            history=h[prompt_id]
            status=history.get("status",{})
            if status.get("completed") or status.get("status_str") in ("error","success"):
                break
        if tick%6==0:
            print("DA3_007_RUNNING",tick,flush=True)
            subprocess.run(["hive-resource","lease","heartbeat",a.lease_id,"--ttl","600000"],
                           stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=15)
        time.sleep(2)
    if history is None:
        store("unresolved.json",{"status":"UNRESOLVED_TIMEOUT","prompt_id":prompt_id})
        raise RuntimeError("Unknown status after timeout; do not resubmit or release lease without checking")
    store("history.json",history)
    assert history.get("status",{}).get("status_str")!="error", "ComfyUI terminal ERROR; inspect history"
    outputs=history.get("outputs",{})
    files=[]
    for node,expect_ext in [("9",".png"),("11",".png"),("30",".glb")]:
        o=outputs.get(node,{})
        candidates=[]
        for key,val in o.items():
            if isinstance(val,list):
                candidates += [x for x in val if isinstance(x,dict) and str(x.get("filename","")).lower().endswith(expect_ext)]
        assert len(candidates)==1, f"Missing/duplicate {expect_ext} for node {node}: {o}"
        ref=candidates[0]
        data=s.get(ENDPOINT+"/view",params={"filename":ref["filename"],"subfolder":ref.get("subfolder",""),
                                           "type":ref.get("type","output")},timeout=90)
        data.raise_for_status()
        out_name={"9":"depth.png","11":"confidence.png","30":"surface.glb"}[node]
        final=RUN/out_name
        assert not final.exists()
        final.write_bytes(data.content)
        files.append({"path":out_name,"node":node,"bytes":len(data.content),"sha256":sha(data.content),
                      "comfy_filename":ref["filename"],"subfolder":ref.get("subfolder","")})
    store("result.json",{"status":"COMPLETED_MONO_DA3_ONE_IMAGE","prompt_id":prompt_id,
                         "source_png_sha256":SOURCE_SHA,"model":"DA3 Base fp16","resolution":504,
                         "mesh":"2.5d_single_view_visible_surface_not_complete_room",
                         "output_files":files,"lease_release_responsibility":"DCR caller",
                         "limitations":["Model units are not meters","Unseen surfaces have no evidence",
                         "GLB is only projected visible surface geometry; not functional full room",
                         "No independent camera pose calibration or image-to-room object boxes"]})
    print("DA3_007_COMPLETED",json.dumps(files),flush=True)

if __name__=="__main__":
    main()
