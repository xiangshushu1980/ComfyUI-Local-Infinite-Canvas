"""Publish new C3 inputs and output to the existing verified project."""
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
         "metadata":{"content":body,"fontSize":20,"issueId":"WAR-105","stageId":"S6-C3","status":"success"}}
def pic(id,title,p,x,y,w,h):
 p=Path(p);im=Image.open(p).convert("RGB");im.thumbnail((1600,900))
 buff=io.BytesIO();im.save(buff,"JPEG",quality=86,optimize=True)
 return {"type":"add_node","nodeType":"image","id":id,"title":title,"x":x,"y":y,"width":w,"height":h,
         "metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(buff.getvalue()).decode(),
           "naturalWidth":im.width,"naturalHeight":im.height,"mimeType":"image/jpeg",
           "sourceSha256":sha(p),"issueId":"WAR-105","stageId":"S6-C3","status":"success"}}
def vid(id,title,p,x,y):
 p=Path(p);v=p.read_bytes();assert len(v)<3000000,(p,len(v))
 return {"type":"add_node","nodeType":"video","id":id,"title":title,"x":x,"y":y,"width":1350,"height":760,
         "metadata":{"content":"data:video/mp4;base64,"+base64.b64encode(v).decode(),
           "naturalWidth":800,"naturalHeight":450,"mimeType":"video/mp4",
           "sourceSha256":sha(p),"issueId":"WAR-105","stageId":"S6-C3","status":"success"}}
def checked(run):
 j=json.loads(Path(run).read_text())
 assert j["status"]=="H3_GENERATED_ASSETS_VERIFIED"
 assert "SaveVideo" in j["original"] and sha(j["original"])==j["originalSHA256"]
 return j
C2=BASE.parent/"s6-c2-weak-proxy-20261121"
prior=checked(C2/"h3_run_C2/postprocess_receipt.json")
now=checked(BASE/"h3_run_C3/postprocess_receipt.json")
man=json.loads((BASE/"input_manifest.json").read_text())
full=Path(man["fullPreview"]["path"])
assert sha(full)==man["fullPreview"]["sha256"]
blender=BASE/"C3_blender_canvas_800.mp4"
if not blender.exists():
 subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(full),"-an",
    "-vf","scale=800:-2","-c:v","libx264","-preset","veryfast","-crf","30",
    "-pix_fmt","yuv420p","-movflags","+faststart",str(blender)],check=True)
assert blender.stat().st_size<3000000
frames=Image.new("RGB",(3*640,360+40),"#20242c")
draw=ImageDraw.Draw(frames)
for i,f in enumerate((1,72,141)):
 source=BASE/"preflight"/("C3_"+str(f).zfill(4)+".png")
 im=Image.open(source).convert("RGB").resize((640,360))
 frames.paste(im,(640*i,40))
 draw.text((640*i+12,12),"C3 Blender | frame "+str(f),fill="white")
contact=BASE/"C3_proxy_preflight_contact.jpg"
if not contact.exists():frames.save(contact,quality=86,optimize=True)
X=89200
prefix="war105-s6-c3-20261121-"
header="""# WAR-105 · S6-C3 头部 + 面向极简代理
女主 1.62m / 头部锚点 0.68526 BU；男主 1.76m / 头部锚点 0.74448 BU。每人一个中性头部位置符号与面向楔形，绝非真人头部或真实身高实体。
原 P0→P5 路线、B=0.20 BU/s、相机轨迹均冻结不动。Picture 1 女主 / Picture 2 男主 / Picture 3 庭院不变。
Video 1 只提示沿路位置、面向、前后、步速及弱摄影机趋势；H3 必须自己生成自然持续的完整身体步态，不能在后段冻结，也不能复制浮动标记造型。
模型与 seed34001/8step/141f/1024×576 保持与 C2 一致。这是弱视频运动参考，不是硬路径控制。对照 C2 路线偏差、走位交换、后段停顿、穿帮与动作自然度。"""
review="""# C3 审阅
请依次观看 C2 H3 → C3 Blender 极简运动参考 → C3 H3。
重点：0-2s、2-4s、4-5.875s，两人是否始终前后正确？连续前行，还是原地踏步、冻结、穿插/换位？是否遵循原 P0→P5？自然重心和脚步如何？
只将编码/模型任务 success 记为机器成功，人物路径/动作仍待人工导演验收。
权威资料：docs/validation/WAR-105/s6-c3-head-facing-20261121/README.md"""
items=[
 text(prefix+"intro","S6-C3｜头部 + 面向代理",header,X,-450,4400,720),
 vid(prefix+"C2-reference","C2｜H3 对照",prior["canvasPreview"],X,450),
 vid(prefix+"C3-proxy","C3｜Blender 极简代理",blender,X+1480,450),
 vid(prefix+"C3-H3","C3｜H3 真实生成",now["canvasPreview"],X+2960,450),
 pic(prefix+"C2-strip","C2｜首中尾",prior["filmstrip"],X,1340,1340,335),
 pic(prefix+"C3-proxy-strip","C3｜代理首中尾",contact,X+1480,1340,1340,335),
 pic(prefix+"C3-H3-strip","C3｜H3 首中尾",now["filmstrip"],X+2960,1340,1340,335),
 text(prefix+"review","C3｜人工验收清单",review,X,1860,4400,820)]
before=state()
ids={n["id"] for n in before["nodes"]}
assert all(n["id"] not in ids for n in items),"Already published"
(BASE/"canvas_intent.json").write_text(json.dumps({"projectId":PROJECT,"nodesBefore":len(ids),"ids":[n["id"] for n in items]},indent=2))
call("canvas_apply_ops",{"ops":items+[{"type":"set_viewport","viewport":{"x":-33800,"y":180,"k":0.38}}]})
after=state()
assert len(after["nodes"])==len(ids)+len(items)
assert all(n["id"] in {v["id"] for v in after["nodes"]} for n in items)
receipt={"status":"PASS_READBACK","projectId":PROJECT,"nodesBefore":len(ids),"nodesAfter":len(after["nodes"]),"ids":[n["id"] for n in items]}
(BASE/"canvas_receipt.json").write_text(json.dumps(receipt,indent=2))
print("C3_PUBLISH_PASS",json.dumps(receipt,ensure_ascii=False),flush=True)
