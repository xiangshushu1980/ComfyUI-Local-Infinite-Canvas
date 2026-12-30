"""Publish new C3 inputs and output to the existing verified project."""
import base64,hashlib,io,json,subprocess
from pathlib import Path
import requests
from PIL import Image,ImageDraw
BASE=Path(__file__).resolve().parent
S6=BASE.parent/"s6-h3-handoff-20261121"
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
PROJECT="0IUCMQLGZknVwSKr2durI"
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
         "metadata":{"content":body,"fontSize":20,"issueId":"WAR-105","stageId":"S6-C4","status":"review_pending"}}
def pic(id,title,p,x,y,w,h):
 p=Path(p);im=Image.open(p).convert("RGB");im.thumbnail((1600,900))
 buff=io.BytesIO();im.save(buff,"JPEG",quality=86,optimize=True)
 return {"type":"add_node","nodeType":"image","id":id,"title":title,"x":x,"y":y,"width":w,"height":h,
         "metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(buff.getvalue()).decode(),
           "naturalWidth":im.width,"naturalHeight":im.height,"mimeType":"image/jpeg",
           "sourceSha256":sha(p),"issueId":"WAR-105","stageId":"S6-C4","status":"review_pending"}}
def vid(id,title,p,x,y):
 p=Path(p);v=p.read_bytes();assert len(v)<3000000,(p,len(v))
 return {"type":"add_node","nodeType":"video","id":id,"title":title,"x":x,"y":y,"width":1350,"height":760,
         "metadata":{"content":"data:video/mp4;base64,"+base64.b64encode(v).decode(),
           "naturalWidth":800,"naturalHeight":450,"mimeType":"video/mp4",
           "sourceSha256":sha(p),"issueId":"WAR-105","stageId":"S6-C4","status":"review_pending"}}
def checked(run):
 j=json.loads(Path(run).read_text())
 assert j["status"]=="H3_GENERATED_ASSETS_VERIFIED"
 assert "SaveVideo" in j["original"] and sha(j["original"])==j["originalSHA256"]
 return j


now=checked(BASE/"h3_run_C4/postprocess_receipt.json")
man=json.loads((BASE/"input_manifest.json").read_text())
full=Path(man["fullPreview"]["path"])
assert sha(full)==man["fullPreview"]["sha256"]
blender=BASE/"C4_blender_canvas_800.mp4"
if not blender.exists():
 subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(full),"-an",
    "-vf","scale=800:-2","-c:v","libx264","-preset","veryfast","-crf","30",
    "-pix_fmt","yuv420p","-movflags","+faststart",str(blender)],check=True)
assert blender.stat().st_size<3000000
frames=Image.new("RGB",(3*640,360+40),"#20242c")
draw=ImageDraw.Draw(frames)
for i,f in enumerate((1,72,141)):
 source=BASE/"preflight"/("C4_"+str(f).zfill(4)+".png")
 im=Image.open(source).convert("RGB").resize((640,360))
 frames.paste(im,(640*i,40))
 draw.text((640*i+12,12),"C4 Blender | frame "+str(f),fill="white")
contact=BASE/"C4_proxy_preflight_contact.jpg"
if not contact.exists():frames.save(contact,quality=86,optimize=True)
prefix="war105-s6-c4-20261121-"
header="""# WAR-105 · S6-C4 | 固定身高完整简模 → H3 一次验证
场景: 原冻结 3DGS 庭院，没有新门、建筑或场景元素。
女主 1.62m → 0.729 BU（领先）；男主 1.76m → 0.792 BU（跟随）。0.45 BU/m 是本阶段已知的视觉尺度候选，不是场景实测真实米制。
代理几何: 每人完整身高的简模（头 + 躯干 + 小圆形朝向提示），脚底锚定根节点，无腿/手臂动画。
冻结: 原 P0→P5 原始路线，B=0.20 BU/s，36mm 相机轨迹；Picture 1/2 人物、Picture 3 原庭院 Ref，seed34001、141帧、24fps。
H3 只产生 1 条。核心验收: 生成真人是否符合代理高度和人景比例、女前男后、移动路线和连续自然行走；是否凭空产生门框和建筑。
机器执行成功不等于视觉验收通过。历史 S6/C2/C3 在旧画布保持不变。
证据: docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121/README.md
"""
review="""# 审阅顺序
先看左侧 Blender 代理预演，再看右侧 H3 真正生成。
1. 人物相对石板路、竹篱、桥的高度与两人身高比例是否一致？
2. 女主是否从头到尾领先、男主跟随，路径是否对应 Blender P0→P5？
3. 2.5 秒以后能否持续前进、自然迈步、无脚滑或静止？
4. 庭院是否出现原参考不存在的门、建筑、道路或其他幻想细节？
若固定尺寸仍不能引导空间运动，就停止弱参考的反复微调并记录限制。
"""
items=[
 text(prefix+"intro","C4｜固定尺度人形代理实验",header,0,0,3200,780),
 vid(prefix+"blender","C4｜Blender 空间运动参考",blender,0,850),
 vid(prefix+"h3","C4｜H3 真实生成",now["canvasPreview"],1510,850),
 pic(prefix+"blenderstrip","C4｜Blender 首中尾",contact,0,1750,1420,350),
 pic(prefix+"h3strip","C4｜H3 首中尾",now["filmstrip"],1510,1750,1420,350),
 text(prefix+"review","C4｜空间运动人工验收",review,0,2200,3200,690)
]
before=state();ids={n["id"] for n in before["nodes"]}
assert all(n["id"] not in ids for n in items)
assert len(ids)==0,("New C4 canvas must be empty",len(ids))
(BASE/"canvas_intent.json").write_text(json.dumps({"projectId":PROJECT,"nodesBefore":len(ids),"ids":[n["id"] for n in items]},indent=2))
call("canvas_apply_ops",{"ops":items+[{"type":"set_viewport","viewport":{"x":150,"y":100,"k":.5}}]})
after=state()
assert len(after["nodes"])==len(ids)+len(items)
assert all(n["id"] in {v["id"] for v in after["nodes"]} for n in items)
receipt={"status":"PASS_READBACK","projectId":PROJECT,"nodesBefore":len(ids),"nodesAfter":len(after["nodes"]),"ids":[n["id"] for n in items]}
(BASE/"canvas_receipt.json").write_text(json.dumps(receipt,indent=2))
print("C4_PUBLISH_PASS",json.dumps(receipt,ensure_ascii=False),flush=True)
