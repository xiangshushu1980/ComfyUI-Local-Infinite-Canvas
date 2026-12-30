"""Publish S5 candidate path + 3 walking speed videos for human review; no H3 submission."""
import base64,hashlib,io,json,time
from pathlib import Path
import requests
from PIL import Image
BASE=Path(__file__).resolve().parent
PROJECT="coD6mFizSohl4Bl0sx_mm"
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
ses=requests.Session();ses.headers["x-canvas-agent-token"]=cfg["token"]
api_url=cfg["url"].rstrip("/")+"/api/tools"
def call(name,payload):
 r=ses.post(api_url,json={"name":name,"input":payload},timeout=140);r.raise_for_status()
 j=r.json()
 if not j.get("ok"):raise RuntimeError(str(j.get("error"))[:300])
 return j.get("result") or {}
def state():
 s=call("canvas_get_state",{})
 assert s.get("projectId")==PROJECT and s.get("hasCanvas") and s.get("clientId"),"Wrong or disconnected Canvas"
 return s
def sha(data):return hashlib.sha256(data).hexdigest()
def note(nodeid,title,text,x,y,w,h):
 return {"type":"add_node","nodeType":"text","id":nodeid,"title":title,"x":x,"y":y,"width":w,"height":h,
         "metadata":{"content":text,"fontSize":18,"status":"success",
                     "issueId":"WAR-105","stageId":"S5-two-person-review"}}
def picture(nodeid,title,p,x,y,w,h,maxpixels=(1700,1000)):
 src=Path(p);im=Image.open(src).convert("RGB");im.thumbnail(maxpixels,Image.Resampling.LANCZOS)
 buf=io.BytesIO();im.save(buf,"JPEG",quality=88,optimize=True)
 data=buf.getvalue()
 return {"type":"add_node","nodeType":"image","id":nodeid,"title":title,"x":x,"y":y,"width":w,"height":h,
         "metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(data).decode(),
                     "mimeType":"image/jpeg","naturalWidth":im.width,"naturalHeight":im.height,
                     "sourcePath":str(src),"sourceSha256":sha(src.read_bytes()),
                     "issueId":"WAR-105","stageId":"S5-two-person-review","status":"success"}}
def video(nodeid,title,p,x,y):
 src=Path(p);data=src.read_bytes()
 assert len(data)<2*1024*1024,src
 print("S5_CANVAS_VIDEO",title,len(data),flush=True)
 return {"type":"add_node","nodeType":"video","id":nodeid,"title":title,"x":x,"y":y,"width":1270,"height":730,
         "metadata":{"content":"data:video/mp4;base64,"+base64.b64encode(data).decode(),
                     "mimeType":"video/mp4","naturalWidth":640,"naturalHeight":360,"durationMs":6000,
                     "issueId":"WAR-105","stageId":"S5-two-person-review",
                     "sourcePath":str(src),"sourceSha256":sha(data),"status":"success"}}
intro="""# WAR-105 · S5｜双人沿小路行走 + 镜头跟拍（先选路线与速度）

**当前是未批准的 Blender 预演，不是 H3 视频！** 原生混元庭院 3DGS + 两个简化人物（棕色先行、青绿色随后），镜头轻微推进，并动态指向两人。

**路径图**：原庭院 A 机位画面中黄色 P0→P5 是人工标出的石板路候选。根据高斯可见点回投得到相应 Blender XYZ；共约 1.90 BU。未验证物理可走性、地面碰撞或尺度。

**请特别确认**：①这条路线是否真是你想走的小路？②慢、中、快三档速度哪个最好？③人物间距、两人是否清晰可见？④镜头是否足够接近/白色缺失是否明显？

所有速度为场景单位 BU/s；暂不使用真实米/秒解释，原先 0.45 BU/m 仍未获人工确认。
"""
conclusion="""# S5｜供用户审批的三个参数

## 1 路径（未批准）
- 原相机静帧标注 P0→P5，经过石板步道、靠后侧进入竹篱附近。
- 路径按高斯前层点中心得到 6 个三维点；不是 Blender NavMesh，也不是碰撞/地面真实测量。
- 若发现石板没对齐、人物穿花丛、脚底漂浮，请指出路径图中的 P 点或视频时间位置。

## 2 速度（均为真实 Blender 动画对照）
| 档位 | 人物前行（BU/s） | 6 秒行进（BU） |
| --- | ---: | ---: |
| **A 慢** | 0.16 | 0.96 |
| **B 中** | 0.20 | 1.20 |
| **C 快** | 0.24 | 1.44 |

前后距离约 **0.45 BU**，后方人物轻微偏移约 **0.19 BU**，避免两人从镜头完全重叠。灰模身高约 0.779 BU，源自 *未获批准的* 0.45 BU/m 视觉比例。

## 3 跟拍（未批准）
- Blender 透视 36mm，24 fps，6 秒；镜头从 (1.88,-1.82,1.56) 轻推至 (1.43,-1.38,1.51)。
- Look-at 跟着两人的平均位置移动。两人有简单摆臂/摆腿示意，**非骨骼动捕、非物理准确步行**。
- 此处画布预览是 **640×360** 实际 Blender EEVEE MP4，不是正式 768p H3 输入。
- 白色天空/植被飞点问题没有修复，采用降低仰角、收紧构图予以规避。

## 回答方式
请直接告诉我：**路径 P0→P5 是否接受？选速度 A/B/C？镜头需不需要更近？**

## 下一步（需审阅）
定下路线/速度/站位后，制作 6s 24fps 高质量 Blender 预演、首中尾及完整 H3 参考资产包。然后独立确认 H3 实际支持哪种运动控制输入格式与 GPU 资源租约，再测试是否能复现人物关系和跟拍轨迹；不预设 H3 可直接读取任意 MP4。
"""
manifest=json.loads((BASE/"preview_manifest.json").read_text())
assert manifest["status"]=="PASS_PREVIEW_NOT_H3"
idp="war105-s5-20261121-"
ids={"header":idp+"header","path":idp+"path","matrix":idp+"speed-matrix","summary":idp+"summary"}
for k in ("slow","normal","brisk"):
 ids[k+"_video"]=idp+k+"-video"
 ids[k+"_film"]=idp+k+"-filmstrip"
pre=state()
existing={n["id"] for n in pre["nodes"]}
assert all(v not in existing for v in ids.values()), "S5 already published"
(BASE/"canvas_intent.json").write_text(json.dumps({"beforeNodes":len(pre["nodes"]),"beforeEdges":len(pre["connections"]),"ids":ids},ensure_ascii=False,indent=2))
ops=[note(ids["header"],"S5｜双人步行与镜头跟拍：待确认",intro,66500,-400,5200,520),
 picture(ids["path"],"S5｜标注石板路 P0→P5（未核实可走性）",BASE/"S5_route_A_camera_overlay.png",66500,270,1330,770),
 picture(ids["matrix"],"S5｜三档速度的首中尾帧对照",BASE/"S5_speed_preflight_contact_v1.jpg",67980,270,2100,950)]
for i,k in enumerate(("slow","normal","brisk")):
 x=66500+1440*i
 label={"slow":"A 慢 0.16 BU/s","normal":"B 中 0.20 BU/s","brisk":"C 快 0.24 BU/s"}[k]
 ops.append(video(ids[k+"_video"],"S5｜"+label+"｜真实 Blender 预览",manifest["shots"][k]["canvasVideo"],x,1390))
 ops.append(picture(ids[k+"_film"],"S5｜"+label+"｜首中尾",manifest["shots"][k]["filmstrip"],x,2220,1280,270))
ops.append(note(ids["summary"],"S5｜路线、速度、跟拍审批说明",conclusion,66500,2690,4330,1370))
ops.extend([
 {"type":"update_node","id":ids["header"],"patch":{"type":"markdown:doc"}},
 {"type":"update_node","id":ids["summary"],"patch":{"type":"markdown:doc"}},
 {"type":"connect_nodes","fromNodeId":ids["header"],"toNodeId":ids["path"]},
 {"type":"connect_nodes","fromNodeId":ids["path"],"toNodeId":ids["matrix"]},
])
for k in ("slow","normal","brisk"):
 ops.append({"type":"connect_nodes","fromNodeId":ids["matrix"],"toNodeId":ids[k+"_video"]})
 ops.append({"type":"connect_nodes","fromNodeId":ids[k+"_video"],"toNodeId":ids[k+"_film"]})
ops.extend([{"type":"connect_nodes","fromNodeId":ids["brisk_film"],"toNodeId":ids["summary"]},
            {"type":"set_viewport","viewport":{"x":-28760,"y":80,"k":0.42}},
            {"type":"select_nodes","ids":[ids["normal_video"]]}])
start=time.perf_counter()
call("canvas_apply_ops",{"ops":ops})
post=state()
expected={v for v in ids.values()}
actual={n["id"] for n in post["nodes"]}
assert expected <= actual
assert len(post["nodes"])==len(pre["nodes"])+10
assert len(post["connections"])>=len(pre["connections"])+9
nodemap={n["id"]:n for n in post["nodes"]}
assert all(nodemap[ids[k+"_video"]]["type"]=="video" for k in ("slow","normal","brisk"))
receipt={"status":"PUBLISHED_AND_READ_BACK","projectId":PROJECT,
         "beforeNodes":len(pre["nodes"]),"afterNodes":len(post["nodes"]),
         "beforeEdges":len(pre["connections"]),"afterEdges":len(post["connections"]),
         "ids":ids,"elapsedSeconds":round(time.perf_counter()-start,3),"viewport":post.get("viewport")}
(BASE/"canvas_receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
print("S5_CANVAS_PASS",json.dumps(receipt,ensure_ascii=False),flush=True)
