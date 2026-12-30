#!/home/sean/projects/ComfyUI/venv/bin/python
"""One-shot C11, white floor and two landmarks, same C2 proxy positions, Canvas prompt first, Hive lease then one /prompt."""
from pathlib import Path
import requests,json,hashlib,time,uuid,subprocess,base64,traceback
BASE=Path(__file__).resolve().parent
ROOT=BASE.parent
INPUT=Path("/home/sean/projects/ComfyUI/input")
COMFY="http://127.0.0.1:8188"
HIVE="/home/sean/projects/canvas-lab/docs/agent/scripts/hive_comfyui_dcr.py"
LEASE=BASE/"lease_C11_once"
def sha(p):
 h=hashlib.sha256()
 with open(p,"rb") as f:
  for x in iter(lambda:f.read(1048576),b""):h.update(x)
 return h.hexdigest()
def write(name,obj):
 p=BASE/name
 temp=p.with_suffix(p.suffix+".tmp")
 temp.write_text(json.dumps(obj,ensure_ascii=False,indent=2))
 temp.replace(p)
def cmd(*args):
 p=subprocess.run(args,capture_output=True,text=True,timeout=50)
 if p.returncode:raise RuntimeError("CMD failed "+str(args[:3])+" "+p.stderr[-900:])
 return p.stdout
def log(*items):print(time.strftime("%H:%M:%S"),*items,flush=True)
def get(path):r=requests.get(COMFY+path,timeout=30);r.raise_for_status();return r.json()
def queue():
 j=get("/queue");return (len(j["queue_running"]),len(j["queue_pending"]))
wf= json.loads((BASE/"workflow_execution.json").read_text())
prompt=(BASE/"prompt.txt").read_text()
assert wf["5"]["inputs"]["prompt"]==prompt
assert "ref_images.ref_image_2" not in wf["5"]["inputs"] and "18" not in wf
assert wf["5"]["inputs"]["ref_videos.ref_video_0"]==["20",0]
assert wf["8"]["inputs"]["noise_seed"]==34001 and wf["10"]["inputs"]["steps"]==8
assert wf["5"]["inputs"]["length"]==141
ref_paths=[INPUT/wf[n]["inputs"][key] for n,key in [("16","image"),("17","image"),("19","file")]]
refs=[{"path":str(p),"sha256":sha(p)} for p in ref_paths]
assert refs[0]["path"].endswith("WAR105_S6_20261121_picture1_woman_lead.png")
assert refs[1]["path"].endswith("WAR105_S6_20261121_picture2_man_follow.png")
assert refs[2]["path"].endswith("WAR105_S6_C11_video1_white_floor_two_landmarks_141f_24fps.mp4")
write("execution_freeze.json",{"status":"READY","workflowSha256":sha(BASE/"workflow_execution.json"),"promptSha256":sha(BASE/"prompt.txt"),"refPaths":refs,"seed":34001,"steps":8,"frames":141,"fps":24,"resolution":[1024,576],"picture3":"REMOVED","change":"C2 grey human proxy and camera trajectories, simplified white floor with two fixed marker columns"})
# Canvas C6 actual prompt / parameters before generation
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
session=requests.Session();session.headers["x-canvas-agent-token"]=cfg["token"]
API=cfg["url"].rstrip("/")+"/api/tools"
PROJECT="0IUCMQLGZknVwSKr2durI"
def call(name, inp):
 r=session.post(API,json={"name":name,"input":inp},timeout=130);r.raise_for_status()
 j=r.json()
 if not j.get("ok"):raise RuntimeError("Canvas API "+str(j.get("error"))[:450])
 return j.get("result") or {}
def state():
 a=call("canvas_get_state",{})
 if a.get("projectId")!=PROJECT or not a.get("hasCanvas") or not a.get("clientId"):raise RuntimeError("Canvas project not connected")
 return a
def text_node(id,title,body,x,y,w,h):
 return {"type":"add_node","nodeType":"text","id":id,"title":title,"x":x,"y":y,"width":w,"height":h,"metadata":{"content":body,"fontSize":18,"issueId":"WAR-105","stageId":"S6-C11"}}
prefix="war105-s6-c11-20261121-"
intro="WAR-105 S6-C11 | C2 原灰色人形代理 + 纯白地面/红黄两个固定空间参照物\nC2 原灰人形代理的全部运动及 36mm 摄影机不变。移除 3DGS 场景与 Picture3；Video1 改为白色地板、红黄静止立柱的 Blender 预演。\n人物两张参考图保留原 C2 版本。H3 141f/24fps/1024×576、8steps、seed34001。\n本轮验证两人的位置/路径相对于固定参照物是否稳定；摄影机仅弱参考。"
intro=intro.replace("\\n","\n")
a=state(); ids={n["id"] for n in a["nodes"]}
proposed=[
 text_node(prefix+"intro","C11｜输入与关键参数",intro,0,27500,1450,430),
 text_node(prefix+"prompt","C11｜实际提交 H3 Prompt · Shot Guidance",prompt,1560,27500,1840,1900)]
missing=[n for n in proposed if n["id"] not in ids]
if missing:
 call("canvas_apply_ops",{"ops":missing+[{"type":"set_viewport","viewport":{"x":120,"y":27450,"k":0.43}}]})
state2=state()
assert all(n["id"] in {v["id"] for v in state2["nodes"]} for n in proposed)
write("canvas_prompt_receipt.json",{"status":"PASS","project":PROJECT,"nodesBefore":len(ids),"nodesAfter":len(state2["nodes"]),"ids":[n["id"] for n in proposed]})
log("CANVAS_PROMPT_PASS",len(ids),len(state2["nodes"]))
# Hive safety
check=json.loads(cmd("python3",HIVE,"check"))
assert check["readiness"]=="eligible" and queue()==(0,0),"ComfyUI not eligible/queue occupied"
if LEASE.exists():raise RuntimeError("Lease evidence path already exists; reconcile before any retry")
lease=None;job=None;done=False
try:
 cmd("python3",HIVE,"acquire","--task","WAR-105-S6-C11","--run-dir",str(LEASE),"--ttl","3600000")
 lease=json.loads((LEASE/"hive-dcr-lease.json").read_text())
 occupancy=json.loads(cmd("hive-resource","occupancy","--json"))
 assert occupancy.get("leases",{}).get(lease["lease_id"],{}).get("owner")==lease["owner"]
 assert queue()==(0,0)
 log("LEASE",lease["lease_id"])
 request={"client_id":str(uuid.uuid4()),"prompt":wf}
 write("before_submit.json",{"when":time.time(),"lease":lease["lease_id"],"workflowSHA256":sha(BASE/"workflow_execution.json"),"refs":refs,"seed":34001,"intent":"ONE SUBMISSION ONLY"})
 response=requests.post(COMFY+"/prompt",json=request,timeout=55)
 payload=response.json()
 if not response.ok or payload.get("error"):raise RuntimeError("Comfy rejected "+str(payload)[:700])
 job=payload["prompt_id"]
 write("submit_receipt.json",{"promptId":job,"response":payload,"at":time.time()})
 log("SUBMITTED",job)
 start=time.monotonic();heartbeat=start
 record=None
 while time.monotonic()-start<2650:
  history=get("/history/"+job)
  if job in history:
   record=history[job];write("history.json",record)
   st=record.get("status",{})
   if st.get("completed") or st.get("status_str")=="error":break
  if time.monotonic()-heartbeat>85:
   cmd("python3",HIVE,"heartbeat","--run-dir",str(LEASE),"--ttl","3600000")
   heartbeat=time.monotonic()
  time.sleep(12)
 else:raise TimeoutError("H3 still executing; do not resubmit")
 if record["status"].get("status_str")!="success" or not record["status"].get("completed"):
  raise RuntimeError("H3 history failure")
 outputs=record["outputs"].get("15")
 assert outputs,"SaveVideo node 15 absent"
 files=[v for arr in outputs.values() if isinstance(arr,list) for v in arr if isinstance(v,dict) and v.get("filename","").endswith(".mp4")]
 assert files,"No SaveVideo MP4"
 ent=files[0]
 video=Path("/home/sean/projects/ComfyUI/output")/ent.get("subfolder","")/ent["filename"]
 assert video.is_file()
 write("outcome.json",{"status":"SUCCESS_HISTORY","promptId":job,"video":str(video),"sha256":sha(video),"elapsedSeconds":round(time.monotonic()-start,1)})
 log("H3_COMPLETE",video,sha(video))
 done=True
except Exception:
 write("execution_error.json",{"at":time.time(),"traceback":traceback.format_exc(),"job":job,"warning":"Check queue/history before any retry or lease release"})
 log("ERROR",traceback.format_exc()[-1500:])
 raise
finally:
 if lease and done and queue()==(0,0):
  cmd("python3",HIVE,"release","--run-dir",str(LEASE))
  log("LEASE_RELEASED")
 elif lease:log("LEASE_RETAINED_UNCERTAIN_OR_ACTIVE")
# Verified video and original Blender video side by side
blender=INPUT/"WAR105_S6_C11_video1_white_floor_two_landmarks_141f_24fps.mp4"
def video_node(key,title,p,x,y):
 target=BASE/(key+"_canvas.mp4")
 subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(p),"-an","-vf","scale=800:-2","-c:v","libx264","-preset","veryfast","-crf","31","-pix_fmt","yuv420p","-movflags","+faststart",str(target)],check=True)
 b=target.read_bytes();assert len(b)<3000000
 return {"type":"add_node","nodeType":"video","id":prefix+key,"title":title,"x":x,"y":y,"width":1300,"height":745,
         "metadata":{"content":"data:video/mp4;base64,"+base64.b64encode(b).decode(),"naturalWidth":800,"naturalHeight":450,"mimeType":"video/mp4","sourceSha256":sha(p),"issueId":"WAR-105","stageId":"S6-C11"}}
new=[video_node("blender","C11｜Blender Video 1 原始镜头",blender,0,29800),video_node("h3","C11｜H3 实际生成视频",video,1450,29800)]
a=state();current={n["id"] for n in a["nodes"]}
missing=[n for n in new if n["id"] not in current]
if missing:call("canvas_apply_ops",{"ops":missing+[{"type":"set_viewport","viewport":{"x":120,"y":27500,"k":0.39}}]})
after=state()
assert all(n["id"] in {v["id"] for v in after["nodes"]} for n in new)
write("canvas_video_receipt.json",{"status":"PASS_READBACK","projectId":PROJECT,"before":len(current),"after":len(after["nodes"]),"ids":[n["id"] for n in new]})
log("CANVAS_VIDEO_PASS",len(current),len(after["nodes"]))
