"""WAR-96 A1: publish locally-generated Qwen image + blind findings as native Canvas nodes.
Append-only; original WAR-37/42/96 B nodes unchanged. No image generation.
"""
import base64
import hashlib
import io
import json
from pathlib import Path

import requests
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
A=ROOT/"image-guided-a1"
IMAGE=A/"execution_01/output-00.png"
RECEIPT=A/"execution_01/receipt.json"
VISION=A/"vision-only-observations.json"
COMPARISON=A/"comparison-a1.json"
PROPOSAL=A/"scene-proposal-a1.json"
MANIFEST=A/"canvas-publication-a1.json"
PROJECT="BjDW-xgNb_3E5WpH1QZj3"
PREFIX="war96-a1-review-20261118"
assert not MANIFEST.exists()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
rec,ob,comparison,proposal=(json.loads(p.read_text(encoding="utf8")) for p in [RECEIPT,VISION,COMPARISON,PROPOSAL])
assert rec["status"]=="completed" and rec["outputs"][0]["sha256"]==sha(IMAGE)
assert comparison["status"]=="A1_IMAGE_STAGE_FAILS_REQUIRED_STORY_CONSTRAINTS"
assert len(ob["objects"])==7 and len(ob["spatial_relations"])==8
assert ob["visible_wall_openings"]["door_wall_relative_to_desk"]=="same_visible_wall"
assert all(o["category"]!="key" for o in ob["objects"])

with Image.open(IMAGE) as im:
    assert im.size==(1024,576)
    b=io.BytesIO()
    im.convert("RGB").save(b,format="JPEG",quality=86,optimize=True)
    jpeg=b.getvalue()
assert len(jpeg)<300000,len(jpeg)
url="data:image/jpeg;base64,"+base64.b64encode(jpeg).decode("ascii")
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
session=requests.Session();session.headers["x-canvas-agent-token"]=cfg["token"]
base=cfg["url"].rstrip("/")
def call(name,data):
    res=session.post(base+"/api/tools",json={"name":name,"input":data},timeout=50)
    res.raise_for_status()
    v=res.json()
    if not v.get("ok"):raise RuntimeError(f"{name}: {str(v.get('error'))[:300]}")
    return v["result"]
health=session.get(base+"/health",timeout=10).json()
assert health.get("ok") and health.get("hasCanvas") and health.get("clients")==1 and not health.get("codexBusy")
before=call("canvas_get_state",{})
assert before.get("projectId")==PROJECT and before.get("clientId")
old={n["id"]:n for n in before["nodes"]}
assert len(old)==len(before["nodes"]) and len(old)>=23
assert "war96-b1-review-20261118-rgb-main" in old
assert not any(x.startswith(PREFIX) for x in old)
key=PREFIX+"-concept"
obsid=PREFIX+"-observations"
reviewid=PREFIX+"-review"
summary=(
    "WAR-96 / A1｜单张 Qwen 场景图 → 盲视觉提案（NOT ACCEPTED）\n"
    "这张图来自 Eric 本机 Qwen Image 2.1/general，1024×576，seed 96111802；"
    "不是由 Blender 输出，也不是 Blender 可编辑几何。\n"
    "独立视觉 Agent 只收到 PNG，不看原 prompt / 剧本，识别 7 类对象："
    "门、长桌、椅子、柜子、搁板、文件纸叠、蓝色扁平物。生成 8 条候选关系，其中至少 1 条前后方向可能反了。\n"
    "图像可见：真实比例感较好、有桌椅柜与空地；但门被识别为与桌同一面后墙，"
    "而剧本冻结的是北墙长桌 + 东墙门。钥匙 K 未能从图片可靠识别。\n"
    "单图无法直接知道绝对东西南北、房间米制尺寸或隐藏面，不允许用剧本文字冒充图片观察。"
)
decision=(
    "A/B 结论与下一步（保留失败证据）\n"
    "B：原有文字关系→Blender；有明确北桌、东门和 K 的结构化约束，但画面简单。\n"
    "A1：更自然的室内家具比例与构图；未满足两项核心场景要求（东门墙面、可辨认 K）。\n"
    "当前状态：仅作视觉构思参考，**不自动进入 Blender 编译/三视反打/正式 Director Plan**。\n"
    "需要用户审阅：选择针对门/钥匙修一张参考图，或由剧本约束纠正 Scene Proposal，"
    "保留图片中椅柜等非核心空间建议。后者不能称为‘忠实还原图片’。\n"
    "证据：docs/validation/WAR-96/image-guided-a1/README.md\n"
    "结构化提案：scene-proposal-a1.json；对照：comparison-a1.json"
)
ops=[
{"type":"add_node","id":key,"nodeType":"image","title":"WAR-96 · A1 Qwen 原始场景图｜待审",
 "position":{"x":4940,"y":530},"width":840,"height":503,
 "metadata":{"content":url,"status":"success","mimeType":"image/jpeg","naturalWidth":1024,
             "naturalHeight":576,"bytes":len(jpeg),"war96Study":"A1-single-image-to-layout",
             "studyOnly":True,"formalApproval":False,"candidateVerdict":"NOT_ACCEPTED",
             "sourceImageSha256":sha(IMAGE),"sourceImagePath":"docs/validation/WAR-96/image-guided-a1/execution_01/output-00.png",
             "previewJpegSha256":hashlib.sha256(jpeg).hexdigest(),
             "seed":96111802,"provider":"Eric local Qwen Image 2.1",
             "source":"AI_GENERATED_IMAGE_NOT_BLENDER"}},
{"type":"add_node","id":obsid,"nodeType":"text","title":"WAR-96 · A1 只看图片的提取结果",
 "position":{"x":4940,"y":75},"width":840,"height":405,
 "metadata":{"content":summary,"status":"success","fontSize":15,
             "studyOnly":True,"formalApproval":False,
             "war96Study":"A1-single-image-to-layout","candidateVerdict":"NOT_ACCEPTED",
             "visionSha256":sha(VISION)}},
{"type":"add_node","id":reviewid,"nodeType":"text","title":"WAR-96 · A/B 约束检查及门控",
 "position":{"x":5810,"y":75},"width":510,"height":425,
 "metadata":{"content":decision,"status":"success","fontSize":14,
             "studyOnly":True,"formalApproval":False,
             "war96Study":"A1-single-image-to-layout","candidateVerdict":"NOT_ACCEPTED",
             "comparisonSha256":sha(COMPARISON)}}
]
call("canvas_apply_ops",{"ops":ops})
after=call("canvas_get_state",{})
assert after["projectId"]==PROJECT and after["clientId"]==before["clientId"]
new={n["id"]:n for n in after["nodes"]}
assert len(new)==len(old)+3
assert len(after.get("connections",[]))==len(before.get("connections",[]))
for id_,n in old.items():
    now=new[id_]
    for field in ("type","title","position","metadata"):
        assert now[field]==n[field],f"old node field changed {id_}.{field}"
assert new[key]["type"]=="image" and new[key]["metadata"]["sourceImageSha256"]==sha(IMAGE)
assert new[key]["metadata"]["content"].startswith("data:image/jpeg;base64,")
assert new[obsid]["type"]=="text" and new[reviewid]["type"]=="text"
assert all(new[i]["metadata"]["formalApproval"] is False for i in [key,obsid,reviewid])
# Bring the newly inserted A1 image and summary to view; no existing node transforms touched.
call("canvas_set_viewport",{"viewport":{"x":-2470,"y":0,"k":0.55}})
final=call("canvas_get_state",{})
assert final["projectId"]==PROJECT and len(final["nodes"])==len(after["nodes"])
record={
    "status":"A1_PUBLISHED_IMAGE_AND_TEXT_NATIVE_NOT_ACCEPTED",
    "projectId":PROJECT,"beforeNodes":len(old),"afterNodes":len(new),
    "imageNodeId":key,"observationNodeId":obsid,"reviewNodeId":reviewid,
    "originalNodesPreserved":True,
    "originalConnectionsPreserved":True,
    "imageSourceSha256":sha(IMAGE),
    "jpegPreviewSha256":hashlib.sha256(jpeg).hexdigest(),
    "visionSha256":sha(VISION),
    "comparisonSha256":sha(COMPARISON),
    "browserPixelsIndependentlyVerified":False,
    "canvasGetStateCompactsImageContent":True,
    "viewport":final.get("viewport"),
    "scope":"one true Qwen image + two explanatory text nodes, no production node mutation"
}
MANIFEST.write_text(json.dumps(record,ensure_ascii=False,sort_keys=True,indent=2)+"\n",encoding="utf8")
print("WAR96_A1_CANVAS_PUBLISHED",json.dumps({"project":PROJECT,"before":len(old),"after":len(new),
     "imageSha":sha(IMAGE),"manifestSha":sha(MANIFEST)},ensure_ascii=False))
