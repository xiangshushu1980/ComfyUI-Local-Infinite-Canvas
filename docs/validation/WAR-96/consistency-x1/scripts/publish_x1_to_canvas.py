"""WAR-96 X1 append-only Canvas publication of *heuristic CPU proxy* screenshots.
These are NOT DA3 depth outputs and NOT Blender renders; labeled accordingly.
"""
import base64,hashlib,io,json
from pathlib import Path
from PIL import Image
import requests
ROOT=Path(__file__).resolve().parents[1]
TARGET=ROOT/"canvas-publication-x1.json"
assert not TARGET.exists()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
IM=ROOT/"run2_cpu_image_r2"
FUS=ROOT/"run3_cpu_fused_r2"
im=json.loads((IM/"report.json").read_text())
fused=json.loads((FUS/"report.json").read_text())
assert im["status"]==fused["status"]=="CPU_HEURISTIC_PROXY_RENDERED"
assert im["fused_script"] is False and fused["fused_script"] is True
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
s=requests.Session();s.headers["x-canvas-agent-token"]=cfg["token"];BASE=cfg["url"].rstrip("/")
def call(name,payload):
    r=s.post(BASE+"/api/tools",json={"name":name,"input":payload},timeout=50);r.raise_for_status()
    v=r.json()
    if not v.get("ok"):raise RuntimeError(str(v.get("error"))[:300])
    return v["result"]
health=s.get(BASE+"/health",timeout=10).json()
assert health.get("ok") and health.get("hasCanvas") and health.get("clients")==1 and not health.get("codexBusy")
pre=call("canvas_get_state",{})
project="BjDW-xgNb_3E5WpH1QZj3"
assert pre["projectId"]==project and len(pre["nodes"])>=26
old={n["id"]:n for n in pre["nodes"]}
assert "war96-a1-review-20261118-concept" in old
prefix="war96-x1-consistency-20261118-"
assert not any(i.startswith(prefix) for i in old)
files=[
 ("image-comparison",IM/"contact-sheet.png","X1｜图像空间假设·四视图+深度","x1_image_guess",6500,525,1460,490),
 ("fused-comparison",FUS/"contact-sheet.png","X1｜剧本纠偏参考体·四视图+深度","x1_fused_guess",6500,1095,1460,490),
 ("fused-top",FUS/"top-rgb.png","X1｜剧本纠偏·北桌东门俯视","x1_fused_top",8010,525,560,370),
 ("fused-front-depth",FUS/"front-depth.png","X1｜纠偏体·正视深度(近白远黑)","x1_fused_depth",8010,1095,560,370),
]
ops=[]
manifest=[]
for code,path,title,route,x,y,w,h in files:
    assert path.exists()
    with Image.open(path) as imdata:
        pixel=imdata.size
        buf=io.BytesIO()
        imdata.convert("RGB").save(buf,"JPEG",quality=86 if "comparison" in code else 90,optimize=True)
        preview=buf.getvalue()
    assert len(preview)<350000,(path,len(preview))
    id_=prefix+code
    ops.append({"type":"add_node","id":id_,"nodeType":"image","title":title,
                "position":{"x":x,"y":y},"width":w,"height":h,
                "metadata":{
                    "content":"data:image/jpeg;base64,"+base64.b64encode(preview).decode(),
                    "mimeType":"image/jpeg","naturalWidth":pixel[0],"naturalHeight":pixel[1],
                    "status":"success","war96Study":"X1_proxy_heuristic_image_guided",
                    "candidateVerdict":"PROXY_ONLY_NOT_DA3_NOT_BLENDER","formalApproval":False,
                    "studyOnly":True,"dataSource":"manual_visible_ROIs_plus_VLM_semantics_and_agent_box_guesses",
                    "renderEngine":"NumPy_CPU_RAY_AABB_NOT_BLENDER",
                    "sourcePngPath":str(path.relative_to(ROOT)),
                    "sourcePngSha256":sha(path),
                    "previewJpegSha256":hashlib.sha256(preview).hexdigest(),
                    "route":route,
                    "depthContract":"0-12 assumed scene units. Camera ray depth, not measured monocular depth",
                }})
    manifest.append({"id":id_,"path":str(path),"sha256":sha(path)})
title_id=prefix+"notes"
text_content=(
    "WAR-96 · 方案 X｜空间一致性粗参考（有界成果）\n"
    "输入：上一轮 Qwen A1 实际图片；独立视觉 Agent 曾识别 7 类物体，但门与桌同后墙、钥匙不可识别。\n"
    "X1 图像假设模型：借助参考图中的家具组合与手工标记的粗图像区域，"
    "以标准门高/家具尺寸为尺度猜测建立可独立导入 OBJ 的体块。它不是 DA3 深度推理或真实单图 3D 重建。\n"
    "X1 剧本融合体：保留椅子、柜、搁板、长桌比例；按冻结剧本将门从后墙移至东墙、"
    "调整桌子靠北墙，再添加原图无法确认的唯一钥匙 K。所有纠偏来源必须保留。\n"
    "两套 OBJ 均能从任意虚拟机位进行一致的几何光线投射；这里使用 CPU NumPy 射线-包围盒渲染"
    "正视、反打（后墙检查用剖切）、俯视、侧视的 RGB 与深度(0–12 假设单位)。"
    "不同机位一致来自统一体块，不代表隐藏面是照片真值。\n"
    "注意：本机 DA3 Base 已存在，但 ComfyUI 运行时只有约 7.9GiB 空闲 VRAM，保守资源门限未达成，"
    "未提交 DA3；Blender MCP 本轮初始化间歇超时及 5.2 兼容节点失败，未验证 Blender 接收/重建。"
    "切不可写作“DA3 通过”或“Blender 场景已建立”。\n"
    "证据：docs/validation/WAR-96/consistency-x1/README.md；"
    "两版 OBJ/布局 JSON/深度图位于 run2_cpu_image_r2 和 run3_cpu_fused_r2。"
)
ops.append({"type":"add_node","id":title_id,"nodeType":"text",
            "title":"WAR-96｜方案 X 判定与使用边界",
            "position":{"x":6500,"y":75},"width":2070,"height":400,
            "metadata":{"content":text_content,"status":"success","fontSize":14,
                        "war96Study":"X1_proxy_heuristic_image_guided","formalApproval":False,
                        "candidateVerdict":"PARTIAL_DA3_AND_BLENDER_UNVERIFIED","studyOnly":True}})
call("canvas_apply_ops",{"ops":ops})
post=call("canvas_get_state",{})
assert post["projectId"]==project and post["clientId"]==pre["clientId"]
new={n["id"]:n for n in post["nodes"]}
assert len(new)==len(old)+len(ops)
assert len(post["connections"])==len(pre["connections"])
for id_,obj in old.items():
    x=new[id_]
    for key in ("type","title","position","metadata"):
        assert x[key]==obj[key],(id_,key)
for op in ops:
    assert new[op["id"]]["metadata"]["formalApproval"] is False
call("canvas_set_viewport",{"viewport":{"x":-2890,"y":-20,"k":0.46}})
done=call("canvas_get_state",{})
assert len(done["nodes"])==len(new)
output={
    "status":"PUBLISHED_CPU_HEURISTIC_ONLY","projectId":project,
    "oldNodes":len(old),"newNodes":len(new),
    "allExistingNodesPreserved":True,
    "existingConnectionsPreserved":True,
    "newIDs":[o["id"] for o in ops],
    "publishedImages":manifest,"viewport":done.get("viewport"),
    "browserPixelReadbackVerified":False,
    "truthfulness":"Proxy OBJ and NumPy rendered depth only; no DA3 model and no Blender verification"
}
TARGET.write_text(json.dumps(output,ensure_ascii=False,indent=2,sort_keys=True)+"\n")
print("WAR96_X1_CANVAS_OK",json.dumps({"old":len(old),"new":len(new),"images":len(manifest),
      "manifest_sha256":sha(TARGET)},ensure_ascii=False))
