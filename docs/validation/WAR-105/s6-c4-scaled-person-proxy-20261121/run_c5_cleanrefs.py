#!/home/sean/projects/ComfyUI/venv/bin/python
import os,json,time,hashlib,uuid,subprocess,traceback,base64,io,math
from pathlib import Path
import cv2,numpy as np,requests
from PIL import Image
BASE=Path(__file__).resolve().parent
RUN=BASE/"h3_run_C5_cleanrefs"
RUN.mkdir(exist_ok=True)
INPUT=Path("/home/sean/projects/ComfyUI/input")
API="http://127.0.0.1:8188"
HIVE="/home/sean/projects/canvas-lab/docs/agent/scripts/hive_comfyui_dcr.py"
LEASE=RUN/"hive_lease_v2"

def sha(p):
 h=hashlib.sha256()
 with open(p,"rb") as f:
  for b in iter(lambda:f.read(1<<20),b""):h.update(b)
 return h.hexdigest()
def dump(name,obj):
 p=RUN/name
 tmp=p.with_suffix(p.suffix+".tmp")
 tmp.write_text(json.dumps(obj,ensure_ascii=False,indent=2))
 tmp.replace(p)
def cmd(*args):
 p=subprocess.run(args,capture_output=True,text=True,timeout=70)
 if p.returncode:raise RuntimeError("command error: "+p.stderr[-800:])
 return p.stdout
def queue():
 j=requests.get(API+"/queue",timeout=12).json()
 return len(j["queue_running"]),len(j["queue_pending"])
def log(*x):print(time.strftime("%H:%M:%S"),*x,flush=True)
sources=["WAR105_S6_20261121_picture1_woman_lead.png","WAR105_S6_20261121_picture2_man_follow.png"]
outs=[]
for idx,source in enumerate(sources,1):
 src=INPUT/source
 image=cv2.imread(str(src),cv2.IMREAD_COLOR)
 if image is None:raise RuntimeError("missing portrait "+str(src))
 h,w=image.shape[:2]
 mask=np.zeros((h,w),np.uint8)
 bg=np.zeros((1,65),np.float64);fg=np.zeros((1,65),np.float64)
 rect=(max(1,int(w*.035)),max(1,int(h*.025)),int(w*.93),int(h*.95))
 cv2.grabCut(image,mask,rect,bg,fg,7,cv2.GC_INIT_WITH_RECT)
 m=np.where((mask==2)|(mask==0),0,1).astype(np.uint8)
 n,lab,stats,cent=cv2.connectedComponentsWithStats(m,8)
 if n>1:
  largest=1+int(np.argmax(stats[1:,cv2.CC_STAT_AREA]))
  m=(lab==largest).astype(np.uint8)
 coverage=float(m.mean())
 if not (.10<coverage<.85):raise RuntimeError("unreliable grabcut mask "+str(coverage))
 soft=cv2.GaussianBlur(m.astype(np.float32),(5,5),1.1)[:,:,None]
 result=np.uint8(np.clip(image.astype(np.float32)*soft+np.full_like(image,215,dtype=np.float32)*(1-soft),0,255))
 fname=f"WAR105_S6_C5_clean_person_{idx}.png"
 dst=INPUT/fname
 if not dst.exists():cv2.imwrite(str(dst),result)
 outs.append({"role":f"Picture {idx} clean person","original":str(src),"originalSha":sha(src),"path":str(dst),"sha256":sha(dst),"resolution":[w,h],"grabcutCoverage":coverage,"method":"OpenCV GrabCut largest connected foreground, neutral grey"})
log("CLEAN_REFS",outs)
dump("clean_ref_manifest.json",outs)
wf=json.loads((BASE/"h3_run_C4/workflow.json").read_text())
wf["16"]["inputs"]["image"]=Path(outs[0]["path"]).name
wf["17"]["inputs"]["image"]=Path(outs[1]["path"]).name
wf["15"]["inputs"]["filename_prefix"]="WAR-105/S6-C5/C5_clean_person_refs_seed34001"
prompt="""subject_definitions:
<Subject 1> The woman in <Picture 1>, wearing a green cardigan, is 1.62 meters tall.
<Subject 2> The man in <Picture 2>, wearing a blue jacket, is 1.76 meters tall.
<Picture 3> The courtyard environment, garden stone path, bamboo fence and plants.
<Video 1> A weak visual reference for the relative height, positions, direction of movement, route, and camera movement of the two characters.

summary:
A continuous photorealistic tracking shot in the referenced courtyard. The woman walks ahead along the garden stone path; the man follows behind. Both walk forward naturally and continuously with relaxed footsteps and arm movement. The camera gently follows the two people, drawing spatial composition from Video 1.

reference_guidance:
Use Pictures 1 and 2 for the characters' facial appearance and clothing. Use Picture 3 for the garden environment. Use Video 1 as a weak reference for person-to-scene scale, relative positions, movement and camera framing. Render the characters as natural realistic people.

overall_soundscape:
Gentle garden ambience and footsteps."""
wf["5"]["inputs"]["prompt"]=prompt
assert wf["19"]["inputs"]["file"]=="WAR105_S6_C4_video1_scaled_person_proxy_141f_24fps.mp4"
assert wf["18"]["inputs"]["image"]=="WAR105_S6_20261121_picture3_courtyard_cleanplate.png"
assert wf["8"]["inputs"]["noise_seed"]==34001 and wf["10"]["inputs"]["steps"]==8
assert wf["5"]["inputs"]["length"]==141
(RUN/"prompt.txt").write_text(prompt)
dump("workflow.json",wf)
refpaths=[o["path"] for o in outs]+[str(INPUT/wf["18"]["inputs"]["image"]),str(INPUT/wf["19"]["inputs"]["file"])]
refs=[{"path":p,"sha256":sha(p)} for p in refpaths]
dump("preflight.json",{"stage":"C5-clean-person-refs","reference":refs,"workflowSha256":sha(RUN/"workflow.json"),"promptSha256":sha(RUN/"prompt.txt"),"seed":34001,"steps":8,"frames":141,"resolution":[1024,576],"fps":24,"change":"Picture 1/2 background cleanup and simplified positive prompt; not a strict single-variable test"})
check=json.loads(cmd("python3",HIVE,"check"))
if check.get("readiness")!="eligible" or queue()!=(0,0):raise RuntimeError("resources/queue unavailable")
log("RESOURCE_ELIGIBLE")
# Explicit genuine Hive lease for this DCR task
owner="canvas-lab-chatgpt-dcr-WAR-105-S6-C5"
lease=None; job=None; completed=False
try:
 cmd("python3",HIVE,"acquire","--task","WAR-105-S6-C5","--run-dir",str(LEASE),"--ttl","3600000")
 lease=json.loads((LEASE/"hive-dcr-lease.json").read_text())
 occupancy=json.loads(cmd("hive-resource","occupancy","--json"))
 assert occupancy.get("leases",{}).get(lease["lease_id"],{}).get("owner")==lease["owner"]
 assert queue()==(0,0)
 log("LEASE_ACQUIRED",lease["lease_id"])
 request={"client_id":str(uuid.uuid4()),"prompt":wf}
 dump("before_submit.json",{"intent":"EXACTLY_ONE_POST","lease":lease["lease_id"],"workflowSha":sha(RUN/"workflow.json"),"references":refs,"time":time.time()})
 response=requests.post(API+"/prompt",json=request,timeout=55)
 payload=response.json()
 if not response.ok or payload.get("error"):raise RuntimeError("Comfy rejected: "+repr(payload)[:700])
 job=payload["prompt_id"]
 dump("submit_receipt.json",{"prompt_id":job,"response":payload})
 log("H3_SUBMITTED",job)
 start=time.monotonic();last=start
 while time.monotonic()-start<2700:
  hist=requests.get(API+"/history/"+job,timeout=35).json()
  if job in hist:
   record=hist[job]
   dump("history.json",record)
   st=record.get("status",{})
   if st.get("completed") or st.get("status_str")=="error":break
  if time.monotonic()-last>85:
   cmd("python3",HIVE,"heartbeat","--run-dir",str(LEASE),"--ttl","3600000");last=time.monotonic()
  time.sleep(12)
 else:raise TimeoutError("No H3 terminal history; retain lease")
 if record["status"].get("status_str")!="success" or not record["status"].get("completed"):
  raise RuntimeError("H3 terminal failure")
 assert "15" in record["outputs"],"SaveVideo output missing"
 video_entries=[v for arr in record["outputs"]["15"].values() if isinstance(arr,list) for v in arr if isinstance(v,dict) and v.get("filename","").endswith(".mp4")]
 if not video_entries:raise RuntimeError("SaveVideo no MP4")
 ent=video_entries[0]
 output=Path("/home/sean/projects/ComfyUI/output")/ent.get("subfolder","")/ent["filename"]
 assert output.is_file()
 log("H3_OUTPUT",str(output),sha(output))
 dump("outcome.json",{"status":"SUCCESS_HISTORY","promptId":job,"output":str(output),"sha256":sha(output),"seconds":round(time.monotonic()-start,1)})
 completed=True
finally:
 if lease and completed and queue()==(0,0):
  cmd("python3",HIVE,"release","--run-dir",str(LEASE))
  log("LEASE_RELEASED")
 elif lease:log("LEASE_RETAINED_CHECK_QUEUE_AND_HISTORY")
if not completed:raise RuntimeError("H3 not completed")
# Publish with existing Canvas Agent official HTTP API and same C4 project
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
session=requests.Session();session.headers["x-canvas-agent-token"]=cfg["token"]
agentapi=cfg["url"].rstrip("/")+"/api/tools"
def call(name,input):
 r=session.post(agentapi,json={"name":name,"input":input},timeout=150);r.raise_for_status()
 j=r.json()
 if not j.get("ok"):raise RuntimeError(repr(j.get("error"))[:800])
 return j.get("result") or {}
state=call("canvas_get_state",{})
project="0IUCMQLGZknVwSKr2durI"
assert state.get("hasCanvas") and state.get("projectId")==project and state.get("clientId")
existing={n["id"] for n in state["nodes"]}
prefix="war105-s6-c5-20261121-"
def txt(key,title,body,x,y):
 lines=body.splitlines()
 maxlen=max((len(q) for q in lines),default=0)
 width=min(1500,max(540,round(maxlen*15+80,-1)))
 height=max(160,min(1300,100+len(lines)*30))
 return {"type":"add_node","nodeType":"text","id":prefix+key,"title":title,"x":x,"y":y,"width":width,"height":height,"metadata":{"content":body,"fontSize":18,"issueId":"WAR-105","stageId":"S6-C5"}}
def pic(key,title,path,x,y):
 im=Image.open(path).convert("RGB")
 buff=io.BytesIO();im.thumbnail((1000,1000));im.save(buff,"JPEG",quality=87)
 return {"type":"add_node","nodeType":"image","id":prefix+key,"title":title,"x":x,"y":y,"width":560,"height":540,"metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(buff.getvalue()).decode(),"naturalWidth":im.width,"naturalHeight":im.height,"mimeType":"image/jpeg","sourceSha256":sha(path)}}
def vid(key,title,path,x,y):
 temp=RUN/(key+"_canvas.mp4")
 subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(path),"-an","-vf","scale=800:-2","-c:v","libx264","-preset","veryfast","-crf","31","-pix_fmt","yuv420p","-movflags","+faststart",str(temp)],check=True)
 v=temp.read_bytes()
 assert len(v)<3000000,len(v)
 return {"type":"add_node","nodeType":"video","id":prefix+key,"title":title,"x":x,"y":y,"width":1260,"height":710,"metadata":{"content":"data:video/mp4;base64,"+base64.b64encode(v).decode(),"naturalWidth":800,"naturalHeight":450,"mimeType":"video/mp4","sourceSha256":sha(path)}}
intro="WAR-105 · S6-C5 | 清理人物背景再测 H3\n原图经前景分离，灰色中性背景；角色身份和服装以原图为准。\n场景、Blender 代理尺度与路线、摄影机、Picture 3 与 Video 1 均沿用 C4。\n女性 1.62m / 0.729 BU；男性 1.76m / 0.792 BU；0.45 BU/m 尚为视觉候选。\nP0→P5；0.20 BU/s；36mm；H3 1024×576，24fps，141f，8 steps，seed 34001。\n本次同时简化正向 Prompt，因此不是严格单变量因果实验。"
items=[
 txt("intro","S6-C5｜实验条件与变化",intro,0,2600),
 pic("female","C5｜女主干净参考 Picture 1",outs[0]["path"],0,3150),
 pic("male","C5｜男主干净参考 Picture 2",outs[1]["path"],650,3150),
 txt("prompt","C5｜实际完整 H3 Prompt",prompt,1350,3150),
 vid("blender","C5｜Blender 控制参考视频",BASE/"C4_blender_canvas_800.mp4",0,3800),
 vid("h3","C5｜H3 真实成片",output,1400,3800),
 txt("review","C5｜审阅要点","观察庭院是否仍出现室内结构；对比双人前后关系、身高和路径、摄影机运动、连续自然迈步，以及代理残影。\nH3 弱参考不能当作严格空间控制；生成成功不代表导演效果通过。",0,4600)
]
assert all(item["id"] not in existing for item in items)
dump("canvas_intent.json",{"projectId":project,"before":len(existing),"ids":[x["id"] for x in items]})
call("canvas_apply_ops",{"ops":items+[{"type":"set_viewport","viewport":{"x":120,"y":2590,"k":0.43}}]})
after=call("canvas_get_state",{})
assert all(x["id"] in {n["id"] for n in after["nodes"]} for x in items)
dump("canvas_receipt.json",{"status":"PASS_READBACK","projectId":project,"nodesBefore":len(existing),"nodesAfter":len(after["nodes"]),"ids":[x["id"] for x in items]})
log("CANVAS_PASS",project,len(existing),len(after["nodes"]))
