"""Publish C2 visual comparisons. Only after validated H3 SaveVideo result."""
import base64,hashlib,io,json,subprocess
from pathlib import Path
import requests
from PIL import Image,ImageDraw
BASE=Path(__file__).resolve().parent
S6=BASE.parent/"s6-h3-handoff-20261121"
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
PROJECT="coD6mFizSohl4Bl0sx_mm"
s=requests.Session();s.headers["x-canvas-agent-token"]=cfg["token"]
API=cfg["url"].rstrip("/")+"/api/tools"
def call(name,input):
 r=s.post(API,json={"name":name,"input":input},timeout=140);r.raise_for_status()
 j=r.json()
 if not j.get("ok"):raise RuntimeError(str(j.get("error"))[:250])
 return j.get("result") or {}
def state():
 j=call("canvas_get_state",{})
 assert j.get("projectId")==PROJECT and j.get("hasCanvas") and j.get("clientId"),"Wrong canvas"
 return j
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def text(id,title,body,x,y,w,h):
 return {"type":"add_node","nodeType":"text","id":id,"title":title,"x":x,"y":y,"width":w,"height":h,
         "metadata":{"content":body,"fontSize":20,"issueId":"WAR-105","stageId":"S6-C2","status":"success"}}
def pic(id,title,p,x,y,w,h):
 p=Path(p);im=Image.open(p).convert("RGB");im.thumbnail((1600,900))
 buff=io.BytesIO();im.save(buff,"JPEG",quality=86,optimize=True)
 return {"type":"add_node","nodeType":"image","id":id,"title":title,"x":x,"y":y,"width":w,"height":h,
         "metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(buff.getvalue()).decode(),
           "naturalWidth":im.width,"naturalHeight":im.height,"mimeType":"image/jpeg",
           "sourceSha256":sha(p),"issueId":"WAR-105","stageId":"S6-C2","status":"success"}}
def vid(id,title,p,x,y):
 p=Path(p);v=p.read_bytes();assert len(v)<3000000,(p,len(v))
 return {"type":"add_node","nodeType":"video","id":id,"title":title,"x":x,"y":y,"width":1350,"height":760,
         "metadata":{"content":"data:video/mp4;base64,"+base64.b64encode(v).decode(),
           "naturalWidth":800,"naturalHeight":450,"mimeType":"video/mp4",
           "sourceSha256":sha(p),"issueId":"WAR-105","stageId":"S6-C2","status":"success"}}
def checked(run):
 j=json.loads(Path(run).read_text())
 assert j["status"]=="H3_GENERATED_ASSETS_VERIFIED"
 assert "SaveVideo" in j["original"] and sha(j["original"])==j["originalSHA256"]
 return j
c=checked(S6/"h3_run_C/postprocess_receipt.json")
c2=checked(BASE/"h3_run_C2/postprocess_receipt.json")
man=json.loads((BASE/"input_manifest.json").read_text())
full=Path(man["fullPreview"]["path"])
assert sha(full)==man["fullPreview"]["sha256"]
blender=BASE/"C2_blender_canvas_800.mp4"
if not blender.exists():
 subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(full),"-an",
    "-vf","scale=800:-2","-c:v","libx264","-preset","veryfast","-crf","30",
    "-pix_fmt","yuv420p","-movflags","+faststart",str(blender)],check=True)
assert blender.stat().st_size<3000000
frames=Image.new("RGB",(3*640,360+40),"#20242c")
draw=ImageDraw.Draw(frames)
for i,f in enumerate((1,72,141)):
 source=BASE/"preflight"/("C2_"+str(f).zfill(4)+".png")
 image=Image.open(source).convert("RGB").resize((640,360))
 frames.paste(image,(640*i,40))
 draw.text((640*i+12,12),"C2 Blender | frame "+str(f),fill="white")
contact=BASE/"C2_proxy_preflight_contact.jpg"
if not contact.exists():frames.save(contact,quality=86,optimize=True)
X=82500
prefix="war105-s6-c2-20261121-"
header="""# WAR-105 · C2 重做：精确人物身高 + 中性代理 + 弱运动参考
采用用户确认的 P0-P5 路线、B 中速 0.20 BU/s、原始跟拍 Camera。
女主代理（前方）1.62m / 0.729 BU；男主代理（后方）1.76m / 0.792 BU。
两人均为相同中性灰材质，所有肢体动画关键帧取消；视频只希望 H3 参考人物相对场景大小、前后关系、面向、速度和弱镜头推进，不复制代理刚性动作。
Picture 1 女主、Picture 2 男主、Picture 3 高斯庭院未改变，seed 34001，8 steps，141 帧/24fps。
注意：人物设定身高已明确，但原始庭院 0.45 BU/m 仅为视觉假设、不是物理校准。
C2 同时调整代理外观/比例/肢体和提示词，是联合修改，不属于单一变量消融。
请对比：旧 C H3、C2 H3、C2 Blender 代理，重点观察身高、僵硬、后段穿帮、女前男后、庭院与摄像机保持。"""
footer="""# C2 观看判定
1. 女主绿衣短卷发是否在前、男主深蓝外套是否在后？
2. 相比旧 C，人物大小和场景环境比例是否改善？
3. 是否出现动作僵硬、滑脚、穿腿、最后几帧突然变形？
4. 庭院石板路、桥、竹篱、粉色花丛及摄像机跟随是否保留？
5. 是否出现白色高斯空洞或不应有的新建筑？
机器生成成功只代表执行成功；画面质量待用户在此直接审阅。
Eric 权威入口：docs/validation/WAR-105/s6-c2-weak-proxy-20261121/README.md"""
items=[
 text(prefix+"intro","C2｜中性代理与弱约束",header,X,-450,5000,760),
 vid(prefix+"old-C","旧 C｜H3 原始生成",c["canvasPreview"],X,500),
 vid(prefix+"C2","新 C2｜H3 实际生成",c2["canvasPreview"],X+1480,500),
 vid(prefix+"proxy","C2｜Blender 代理视频",blender,X+2960,500),
 pic(prefix+"old-C-frames","旧 C｜首中尾",c["filmstrip"],X,1390,1340,335),
 pic(prefix+"C2-frames","C2｜首中尾",c2["filmstrip"],X+1480,1390,1340,335),
 pic(prefix+"proxy-frames","C2 代理｜首中尾",contact,X+2960,1390,1340,335),
 text(prefix+"review","C2｜人工审阅要点",footer,X,1890,4350,1020)]
before=state();present={n["id"] for n in before["nodes"]}
assert all(n["id"] not in present for n in items),"Already published, skip duplicate"
ops=items+[{"type":"set_viewport","viewport":{"x":-31250,"y":170,"k":0.38}}]
(BASE/"canvas_intent.json").write_text(json.dumps({"beforeNodes":len(before["nodes"]),"ids":[n["id"] for n in items]},indent=2))
call("canvas_apply_ops",{"ops":ops})
after=state()
assert len(after["nodes"])==len(before["nodes"])+len(items)
assert all(n["id"] in {v["id"] for v in after["nodes"]} for n in items)
receipt={"status":"PASS_READBACK","projectId":PROJECT,"nodesBefore":len(before["nodes"]),
 "nodesAfter":len(after["nodes"]),"ids":[n["id"] for n in items]}
(BASE/"canvas_receipt.json").write_text(json.dumps(receipt,indent=2))
print("C2_PUBLISH_PASS",json.dumps(receipt,ensure_ascii=False),flush=True)
