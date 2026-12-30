"""WAR-105 S3: publish actual Blender scale comparisons, non-metric landmark tests to live Canvas Lab."""
import base64,hashlib,io,json,time
from pathlib import Path
import requests
from PIL import Image

ROOT=Path(__file__).resolve().parent
PROJECT="coD6mFizSohl4Bl0sx_mm"
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
ses=requests.Session()
ses.headers["x-canvas-agent-token"]=cfg["token"]
url=cfg["url"].rstrip("/")
def api(name,payload):
 r=ses.post(url+"/api/tools",json={"name":name,"input":payload},timeout=110)
 r.raise_for_status()
 j=r.json()
 if not j.get("ok"):raise RuntimeError(str(j.get("error"))[:350])
 return j.get("result") or {}
def state():
 s=api("canvas_get_state",{})
 assert s.get("projectId")==PROJECT and s.get("hasCanvas") and s.get("clientId"),"Incorrect/disconnected canvas"
 return s
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def note(id,title,body,x,y,w,h):
 return {"type":"add_node","id":id,"nodeType":"text","title":title,"x":x,"y":y,"width":w,"height":h,
         "metadata":{"content":body,"fontSize":18,"status":"success","issueId":"WAR-105","stageId":"S3-scale-calibration"}}
def image(id,title,path,x,y,w,h):
 im=Image.open(path).convert("RGB")
 im.thumbnail((1750,1050),Image.Resampling.LANCZOS)
 stream=io.BytesIO()
 im.save(stream,"JPEG",quality=85,optimize=True)
 raw=stream.getvalue()
 print("PREVIEW",path.name,len(raw),flush=True)
 return {"type":"add_node","id":id,"nodeType":"image","title":title,"x":x,"y":y,"width":w,"height":h,
         "metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(raw).decode(),
                     "mimeType":"image/jpeg","naturalWidth":im.width,"naturalHeight":im.height,
                     "status":"success","issueId":"WAR-105","stageId":"S3-scale-calibration",
                     "sourcePath":str(path),"sourceSha256":sha(path)}}
ids={k:"war105-s3-20261120-"+k for k in ("header","landmarks","compare_left","compare_right","before_after","summary")}
title="""# WAR-105｜S3｜3DGS 场景尺度校准：建筑测量 → 人物代理对比

此处所有数值先是 Blender 场景单位，不是已证实的真实米制。

冻结 A 机位，回投 1,801,850 个 Gaussian，测竹篱三处与一处石灯；桥柱前后景混杂作为失败证据保留。

真实 Blender 5.3 EEVEE 共渲染 16 张：2 个站位 × 2 个机位 × 4 档人物尺寸。

人物改为 Principled PBR 灰色材质加柔和补光（前次彩色人物使用 Emission 发光），但还不是完整的接触阴影与光照匹配测试。
"""
summary="""# S3 结论｜Agent 的场景尺度

## 三维可见点测量（BU）
- 竹篱左/中/右：0.799 / 0.676 / 0.615。
- 石灯：0.517。
- 桥柱：表观 0.128，但上下采样点水平位置差 0.89 BU，属于前后景混杂，剔除。

## 真实尺寸得到证实了吗？
没有。原始 PLY 不含米制标定；两张 7680×3840 PNG 没有 EXIF/真实尺寸信息。

竹篱高 1.4–2.2 m、石灯高 0.8–1.5 m 只是用于研究的宽松尺寸先验。交集约为 0.35–0.48 BU/m，非现场测量真值。

## 1.73m 人物对照
- 候选 A：0.35 BU/m → 0.606 BU
- 候选 B：0.45 BU/m → 0.779 BU（推荐先人工审阅，未批准）
- 候选 C：0.55 BU/m → 0.952 BU
- 旧版：1.00 BU/m → 1.730 BU（在候选 B 里等价身高约 3.84 m，放大 2.22 倍）。

## 限制与决策
请审阅对照板，确定视觉比例；不能把 0.45 说成实际米制已校准。
地面接触、碰撞及阴影需要独立验证。
保持原 7s Camera Shot 和原始 3DGS 坐标不变，新人物/道具在其上叠加已审阅比例。

## 保存入口
Eric：docs/validation/WAR-105/s3-scale-calibration-20261120/
候选 Blender：I:/BlenderAssets/Incoming/WAR105-s3-scale-calibration-20261120/WAR105_S3_scale_0p45_UNAPPROVED.blend
"""
pre=state()
assert len(pre["nodes"])==52 and len(pre["connections"])==46,(len(pre["nodes"]),len(pre["connections"]))
assert all(v not in {n["id"] for n in pre["nodes"]} for v in ids.values())
(ROOT/"canvas-intent.json").write_text(json.dumps({"beforeNodes":52,"beforeEdges":46,"ids":ids,"project":PROJECT},ensure_ascii=False,indent=2))
ops=[
 note(ids["header"],"WAR-105｜S3 场景测量与人物代理尺寸",title,51100,-340,5400,510),
 image(ids["landmarks"],"S3｜竹篱、石灯三维测量（桥栏杆异常保留）",ROOT/"landmark_annotated.png",51100,280,1290,790),
 image(ids["compare_left"],"S3｜站位 L：A/B 两个机位 × 四档人物高度",ROOT/"compare_left_A_B.jpg",52520,280,1950,830),
 image(ids["compare_right"],"S3｜站位 R：A/B 两个机位 × 四档人物高度",ROOT/"compare_right_A_B.jpg",51100,1190,1950,830),
 image(ids["before_after"],"S3｜对照放大：0.45 BU/m vs 旧版 1.00 BU/m",ROOT/"old_vs_candidate_left.jpg",53180,1190,1680,1080),
 note(ids["summary"],"WAR-105｜S3：单位换算与下一步审阅",summary,54990,250,2020,2200),
 {"type":"update_node","id":ids["header"],"patch":{"type":"markdown:doc"}},
 {"type":"update_node","id":ids["summary"],"patch":{"type":"markdown:doc"}}
]
for x,y in zip(("header","landmarks","compare_left","compare_right","before_after"),("landmarks","compare_left","compare_right","before_after","summary")):
 ops.append({"type":"connect_nodes","fromNodeId":ids[x],"toNodeId":ids[y]})
ops.extend([{"type":"set_viewport","viewport":{"x":-26350,"y":130,"k":0.5}},
            {"type":"select_nodes","ids":[ids["before_after"]]}])
ts=time.perf_counter()
api("canvas_apply_ops",{"ops":ops})
post=state()
assert len(post["nodes"])==58 and len(post["connections"])==51,(len(post["nodes"]),len(post["connections"]))
ns={o["id"]:o for o in post["nodes"]}
assert all(v in ns for v in ids.values())
assert ns[ids["header"]]["type"]=="markdown:doc"
assert ns[ids["summary"]]["type"]=="markdown:doc"
assert ns[ids["before_after"]]["type"]=="image"
receipt={"status":"PUBLISHED_AND_READ_BACK","project":PROJECT,"beforeNodes":52,"afterNodes":58,
         "beforeEdges":46,"afterEdges":51,"ids":ids,"viewport":post["viewport"],
         "elapsedSeconds":round(time.perf_counter()-ts,3)}
(ROOT/"canvas-receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
print("S3_CANVAS_PUBLISHED",json.dumps(receipt,ensure_ascii=False),flush=True)
