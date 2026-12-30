"""Publish verified WAR-105 S6 motion/H3 results into current connected Canvas Lab.
Does not claim missing branches completed. Safe one-shot per id, readback verification.
"""
import base64,hashlib,io,json,subprocess,time,sys
from pathlib import Path
import requests
from PIL import Image
BASE=Path(__file__).resolve().parent
ID_PREFIX="war105-s6-20261121-"
project="coD6mFizSohl4Bl0sx_mm"
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
session=requests.Session()
session.headers["x-canvas-agent-token"]=cfg["token"]
endpoint=cfg["url"].rstrip("/")+"/api/tools"
def call(name,inp):
 r=session.post(endpoint,json={"name":name,"input":inp},timeout=135)
 r.raise_for_status();o=r.json()
 if not o.get("ok"):raise RuntimeError(str(o.get("error"))[:400])
 return o.get("result") or {}
def get_state():
 s=call("canvas_get_state",{})
 assert s.get("projectId")==project and s.get("hasCanvas") and s.get("clientId")
 return s
def sha(p):
 return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def mktext(id,title,body,x,y,w,h):
 return {"type":"add_node","nodeType":"text","id":id,"title":title,
 "x":x,"y":y,"width":w,"height":h,"metadata":{"content":body,"fontSize":20,
 "issueId":"WAR-105","stageId":"S6-H3-AB-C","status":"success"}}
def mkimage(id,title,path,x,y,w,h):
 src=Path(path);im=Image.open(src).convert("RGB");im.thumbnail((1800,1000))
 buff=io.BytesIO();im.save(buff,"JPEG",quality=87,optimize=True)
 return {"type":"add_node","nodeType":"image","id":id,"title":title,"x":x,"y":y,
         "width":w,"height":h,
         "metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(buff.getvalue()).decode(),
           "naturalWidth":im.width,"naturalHeight":im.height,"mimeType":"image/jpeg",
           "sourceSha256":sha(src),"issueId":"WAR-105","stageId":"S6-H3-AB-C","status":"success"}}
def mkvideo(id,title,path,x,y):
 src=Path(path);data=src.read_bytes()
 assert len(data)<3_000_000,(path,len(data))
 return {"type":"add_node","nodeType":"video","id":id,"title":title,"x":x,"y":y,"width":1220,"height":715,
         "metadata":{"content":"data:video/mp4;base64,"+base64.b64encode(data).decode(),
           "naturalWidth":800,"naturalHeight":450,"mimeType":"video/mp4",
           "sourceSha256":hashlib.sha256(data).hexdigest(),
           "issueId":"WAR-105","stageId":"S6-H3-AB-C","status":"success"}}
idmain=ID_PREFIX+"intro"
headline="""# WAR-105 · S6｜现成 3DGS + Blender 双人走位 → H3 对照

已确认：P0→P5 小路；B 速度 0.20 BU/s；相机 36mm 轻推跟拍。
高斯 Blender 输入：6 秒/24fps，原始 144 帧；H3 Video 1 输入为对齐 17n+5 的 141 帧。
人物：Picture 1 卷发女性/绿开衫走在前，Picture 2 短发男性/深蓝外套跟随后。
Picture 3：同机位无人物庭院图。Video 1：低模人物双人 Blocking、节奏、弱镜头参考；不是摄像机轨迹硬控制。
A：仅人物图、场景图、文字；B：加运动视频；C：同 B 输入，强化提示词职责。
**请比较：人物身份、前后站位、路径与跟拍感、场景相似、白洞和灰模代理外观是否渗透。**
参阅 Eric docs/validation/WAR-105/s6-h3-handoff-20261121/README.md；机器成功≠人工视觉通过。
"""
state=get_state()
existing={n["id"] for n in state["nodes"]}
ops=[];newnodes=[]
def add(n):
 if n["id"] in existing:return
 ops.append(n);newnodes.append(n["id"])
X=73500
add(mktext(idmain,"S6｜高斯庭院 → H3 对照",headline,X,-420,5340,700))
scene=BASE/"cleanplate_frame_0001.png"
add(mkimage(ID_PREFIX+"scene","H3 场景参考｜庭院 clean plate",scene,X,410,1300,770))
formal=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s6-formal-h3-handoff-20261121/WAR105_S6_B_FORMAL_144f_6s_960x540.mp4")
blender=BASE/"S6_Blender_B_canvas.mp4"
if not blender.exists():
 subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(formal),
                 "-an","-vf","scale=800:-2","-c:v","libx264","-preset","veryfast","-crf","30",
                 "-pix_fmt","yuv420p","-movflags","+faststart",str(blender)],check=True)
add(mkvideo(ID_PREFIX+"blender","Blender 原始双人跟拍预演｜已确认 B",blender,X+1410,410))
refdir=Path("/home/sean/projects/ComfyUI/input")
add(mkimage(ID_PREFIX+"woman-ref","H3 人物参考 Picture 1｜女主（前方）",refdir/"WAR105_S6_20261121_picture1_woman_lead.png",X+2720,410,1000,770))
add(mkimage(ID_PREFIX+"man-ref","H3 人物参考 Picture 2｜男主（后方）",refdir/"WAR105_S6_20261121_picture2_man_follow.png",X+3820,410,1000,770))
summary=[]
for i,v in enumerate(("A","B","C")):
 folder=BASE/("h3_run_"+v)
 rp=folder/"postprocess_receipt.json"
 if not rp.exists():
  summary.append(v+": not yet verified")
  continue
 receipt=json.loads(rp.read_text())
 if receipt.get("status")!="H3_GENERATED_ASSETS_VERIFIED":continue
 summary.append(v+": history successful; QC not yet approved")
 x=X+1360*i
 add(mkvideo(ID_PREFIX+v+"-video","H3 "+v+"｜真实生成结果",receipt["canvasPreview"],x,1460))
 add(mkimage(ID_PREFIX+v+"-film","H3 "+v+"｜首中尾实际帧",receipt["filmstrip"],x,2310,1280,310))
caption="## 运行分支状态\n\n"+"\n".join("- "+a for a in summary)+"\n\n本区只展示实际完成、历史验真并保存 SHA 的视频。结果需要用户观看评审。"
add(mktext(ID_PREFIX+"results","S6｜真实结果状态和判断",caption,X,2760,4100,550))
if len(ops)==0:
 print("S6_NO_NEW_NODES",flush=True);sys.exit(0)
ops.append({"type":"set_viewport","viewport":{"x":-34700,"y":-170,"k":0.45}})
before={"nodes":len(state["nodes"]),"edges":len(state.get("connections",[])),"newIds":newnodes}
(BASE/"publish_intent.json").write_text(json.dumps(before,ensure_ascii=False,indent=2))
call("canvas_apply_ops",{"ops":ops})
final=get_state()
present={n["id"] for n in final["nodes"]}
assert all(n in present for n in newnodes)
assert len(final["nodes"])==len(state["nodes"])+len(newnodes)
result={"status":"CANVAS_PUBLISHED_READBACK","newNodeIds":newnodes,
        "projectId":project,"before":len(state["nodes"]),"after":len(final["nodes"])}
(BASE/"publish_receipt.json").write_text(json.dumps(result,ensure_ascii=False,indent=2))
print("S6_CANVAS_PASS",json.dumps(result,ensure_ascii=False),flush=True)
