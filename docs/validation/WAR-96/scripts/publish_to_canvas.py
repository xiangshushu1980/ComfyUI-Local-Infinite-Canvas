"""Publish WAR-96 B1 true-Blender stills as native image/text nodes via Canvas Agent.
Writes only to the active known WAR-37 review canvas, preserving all existing nodes.
No image generation, no Canvas source/config modifications, no production approvals.
"""
import base64
import hashlib
import io
import json
from pathlib import Path

import requests
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
RUN=ROOT/"run2"
REPORT=json.loads((RUN/"scene-report.json").read_text(encoding="utf8"))
PROPOSAL=json.loads((ROOT/"run1/proposal.json").read_text(encoding="utf8"))
PROJECT="BjDW-xgNb_3E5WpH1QZj3"
PREFIX="war96-b1-review-20261118"
MANIFEST=ROOT/"canvas-publication.json"
assert REPORT["status"]=="B1_RENDERED_REOPENED"
assert REPORT["geometry_unchanged"] is True
assert REPORT["layout_compiler_transform_unchanged"] is True
assert REPORT["blend_sha256"]==hashlib.sha256((RUN/"scene.blend").read_bytes()).hexdigest()
assert REPORT["input_blend_sha256"]==hashlib.sha256((ROOT/"run1/scene.blend").read_bytes()).hexdigest()
assert PROPOSAL["revision"]=="B0-provisional"
assert len(REPORT["images"])==6
assert not MANIFEST.exists(), "Publication record already exists: inspect rather than overwrite"

config=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
s=requests.Session()
s.headers["x-canvas-agent-token"]=config["token"]
URL=config["url"].rstrip("/")

def call(name, payload):
    res=s.post(URL+"/api/tools",json={"name":name,"input":payload},timeout=55)
    res.raise_for_status()
    body=res.json()
    if not body.get("ok"):
        raise RuntimeError(name+" failed: "+str(body.get("error"))[:220])
    return body["result"]

health=s.get(URL+"/health",timeout=10).json()
assert health.get("ok") and health.get("hasCanvas") and health.get("clients")==1 and not health.get("codexBusy"), "Canvas Agent is not in a safe connected idle state"
pre=call("canvas_get_state",{})
assert pre.get("projectId")==PROJECT and pre.get("clientId"),"Wrong or disconnected canvas project"
original={n["id"]:n for n in pre["nodes"]}
assert len(original)==len(pre["nodes"]),"Existing node IDs ambiguous"
assert all(not i.startswith(PREFIX) for i in original),"WAR96 nodes already exist; don't duplicate"
assert len(original)>=12, "Expected existing WAR37/WAR42 review material not visible"
assert any(i.startswith("war37-normal-") for i in original),"Not on the expected review canvas"
assert all(isinstance(n.get("position"),dict) for n in original.values())

SOURCE_PREFIX="docs/validation/WAR-96/run2/"
x0=3180
gapx=560
image_y={"rgb":515,"semantic_color_mask":930,"outline":1345}
image_cols=["main","reverse","top"]
label={"main":"正向·主视","reverse":"反向·反打","top":"正俯视"}
tags={"rgb":"Blender RGB","semantic_color_mask":"分类颜色遮罩","outline":"二维可见轮廓"}
ops=[]
node_ids=[]
files=[]
for typ in ["rgb","semantic_color_mask","outline"]:
    for col,view in enumerate(image_cols):
        filename=view+("-mask" if typ=="semantic_color_mask" else "-outline" if typ=="outline" else "")+".png"
        path=RUN/filename
        assert path.is_file() and path.stat().st_size>250
        original_sha=hashlib.sha256(path.read_bytes()).hexdigest()
        with Image.open(path) as im:
            assert im.size==(640,400)
            out=io.BytesIO()
            im.convert("RGB").save(out,format="JPEG",quality=83 if typ=="rgb" else 91,optimize=True)
            jpeg=out.getvalue()
        assert len(jpeg)<180000,(filename,len(jpeg))
        data_url="data:image/jpeg;base64,"+base64.b64encode(jpeg).decode("ascii")
        id_=f"{PREFIX}-{typ}-{view}"
        meta={
            "content":data_url,"status":"success",
            "mimeType":"image/jpeg","naturalWidth":640,"naturalHeight":400,
            "bytes":len(jpeg),
            "war96Study":"structured-layout-B1-static-review",
            "studyOnly":True,"formalApproval":False,
            "candidateVerdict":"REVIEW_PENDING",
            "sceneId":PROPOSAL["scene_id"],
            "route":"B_structured_proposal_to_existing_compiler_to_Blender",
            "blenderSource":"single_shared_scene.blend",
            "sceneBlendSha256":REPORT["blend_sha256"],
            "sourcePngPath":SOURCE_PREFIX+filename,
            "sourcePngSha256":original_sha,
            "previewJpegSha256":hashlib.sha256(jpeg).hexdigest(),
            "renderMode":typ,
            "cameraView":view,
            "limit":"mask=semantic-color-preview, outline=visible-2D-edges; not true integer mask or hidden geometry",
        }
        ops.append({"type":"add_node","id":id_,"nodeType":"image",
                    "title":f"WAR-96｜{tags[typ]} · {label[view]}",
                    "position":{"x":x0+col*gapx,"y":image_y[typ]},
                    "width":525,"height":344,"metadata":meta})
        node_ids.append(id_)
        files.append({"nodeId":id_,"filename":filename,"kind":typ,
                      "sourceSha256":original_sha,"previewSha256":meta["previewJpegSha256"],
                      "bytes":len(jpeg)})

summary=(
    "WAR-96｜《错过的钥匙》Scene Layout · B1 静态白模基线（待审）\n"
    "几何主线：结构化 Proposal → Eric 现有 relation-layout compiler → 同一 Blender .blend。"
    " AI 单张图片提案 A 尚未做。\n"
    "场景：5×4×2.8 m（暂定）、北墙长桌 2.0×0.8×0.75 m、东门洞净宽 0.90 m；"
    " 桌上纸叠 / 蓝夹 / 钥匙 K 三个独立 ID。没有人物、人物代理或动作。\n"
    "九张图：第一行真实 Blender RGB（主视／反打／俯视）；第二行分类颜色遮罩；"
    "第三行由遮罩导出的二维轮廓。均与同一份 B1 .blend 对应。\n"
    "局部工程检查：桌面三件静物 AABB 底部与桌面高度差 0 m、桌子地面接触 0 m、"
    "已声明矩形 lane 与桌边相距 0.10 m；非 full-mesh 碰撞或完整通道证明。\n"
    "B0 因过曝失败，B1 仅修灯光／曝光／反打机位，全部 mesh 保持不变。"
    " B1 RGB 仅 5 samples，有明显噪声；视觉质量未正式验收。\n"
    "请先判断场景比例、道具布置、正反打中的钥匙辨识度及东门方位。"
)
limits=(
    "状态：REVIEW PENDING｜非 DirectorPlan 批准\n"
    "• 图像来自 Blender Cycles CPU，不是 AI 正反打生成。\n"
    "• 房间和门洞由研究用程序化适配器建立。\n"
    "• 物体 proxy manifest 不是生产 ready manifest；support/lane 检查只有限成立。\n"
    "• 彩色 mask 不是精确 Object-ID；outline 不是隐藏面线框。\n"
    "• 在同一 MCP 会话重开成功；未独立新进程重开。\n"
    "• 研究报告：docs/validation/WAR-96/README.md\n"
    "• Blender：docs/validation/WAR-96/run2/scene.blend\n"
    "• 九图拼图：docs/validation/WAR-96/run2/contact-sheet.png\n"
    "• A 单张场景图片对照未授权，未执行。"
)
summary_id=PREFIX+"-summary"
limits_id=PREFIX+"-limits"
ops+=[
    {"type":"add_node","id":summary_id,"nodeType":"text",
     "title":"WAR-96 · 静态 Scene Layout｜观察与审阅",
     "position":{"x":x0,"y":75},"width":1080,"height":375,
     "metadata":{"content":summary,"status":"success","fontSize":15,
                 "war96Study":"structured-layout-B1-static-review","studyOnly":True,
                 "formalApproval":False,"sceneBlendSha256":REPORT["blend_sha256"],
                 "candidateVerdict":"REVIEW_PENDING"}},
    {"type":"add_node","id":limits_id,"nodeType":"text",
     "title":"WAR-96 · 证据边界／待确认",
     "position":{"x":x0+1120,"y":75},"width":530,"height":375,
     "metadata":{"content":limits,"status":"success","fontSize":14,
                 "war96Study":"structured-layout-B1-static-review","studyOnly":True,
                 "formalApproval":False,"candidateVerdict":"REVIEW_PENDING"}}
]
node_ids.extend([summary_id,limits_id])
assert len(ops)==11 and len(set(node_ids))==len(node_ids)
# One batch of native add_node ops: do not update/delete previous WAR37/WAR42 nodes.
response=call("canvas_apply_ops",{"ops":ops})
post=call("canvas_get_state",{})
assert post["projectId"]==PROJECT and post["clientId"]==pre["clientId"],"Canvas switched during write"
nodes={n["id"]:n for n in post["nodes"]}
assert len(nodes)==len(original)+len(node_ids),(len(nodes),len(original),len(node_ids))
assert len(post.get("connections",[]))==len(pre.get("connections",[]))
for id_,node in original.items():
    got=nodes[id_]
    assert got["title"]==node["title"] and got["type"]==node["type"]
    assert got["position"]==node["position"] and got["metadata"]==node["metadata"],"Existing node changed: "+id_
for item in files:
    got=nodes[item["nodeId"]]
    md=got["metadata"]
    assert got["type"]=="image" and md["sourcePngSha256"]==item["sourceSha256"]
    assert md["previewJpegSha256"]==item["previewSha256"]
    assert md["sceneBlendSha256"]==REPORT["blend_sha256"]
    assert md["formalApproval"] is False
    assert md["content"].startswith("data:image/jpeg;base64,")
    assert md["content"].endswith("..."),"Expected compact image metadata readback"
for id_ in [summary_id,limits_id]:
    assert nodes[id_]["type"]=="text"
    assert nodes[id_]["metadata"]["formalApproval"] is False

# User requested visible canvas placement. Bring newly created section into view,
# leaving all existing nodes and edges untouched.
view_result=call("canvas_set_viewport",{"viewport":{"x":-1400,"y":-15,"k":0.55}})
final=call("canvas_get_state",{})
assert final["projectId"]==PROJECT and len(final["nodes"])==len(post["nodes"])
manifest={
    "status":"CANVAS_PUBLISHED_NATIVE_IMAGE_TEXT_NODES_REVIEW_PENDING",
    "projectId":PROJECT,"clientIdPrefix":str(post["clientId"])[:8],
    "beforeNodes":len(original),"afterNodes":len(nodes),
    "allOriginalNodesPreserved":True,"originalConnections":len(pre["connections"]),
    "newNodes":node_ids,"images":files,
    "sceneBlendSha256":REPORT["blend_sha256"],
    "summaryNodeId":summary_id,"limitsNodeId":limits_id,
    "viewport":final.get("viewport"),
    "browserDisplayIndependentlyPixelVerified":False,
    "notes":[
        "Canvas Agent successfully accepted new native image and text node operations.",
        "API get_state compacts image content; image bytes not independently recovered from UI.",
        "Original .blend/PNGs are Eric-local; JPEG previews are stored in canvas nodes.",
        "No formal approval, no generator or H3/ComfyUI calls, no mutation of existing nodes."
    ],
}
MANIFEST.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print("WAR96_CANVAS_PUBLISHED",json.dumps({
    "projectId":PROJECT,"images":len(files),"text":2,"originalNodes":len(original),
    "newTotal":len(nodes),"preserved":True,"manifestSha256":hashlib.sha256(MANIFEST.read_bytes()).hexdigest()
},ensure_ascii=False))
