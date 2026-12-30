from pathlib import Path
import requests,json,base64,hashlib
from PIL import Image
PROJECT="agT7vpK6byyrnTd4jI1ps"
D=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-116/p0-free-camera-20261122/p2-camera-motion-20261122")
P=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p5-safe-orbit25-20261122/p5-7frames-contact.jpg")
c=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text());url=c["url"].rstrip("/")
head={"x-canvas-agent-token":c["token"]}
matches=[x for x in requests.get(url+"/api/canvases",headers=head,timeout=10).json()["canvases"] if x["projectId"]==PROJECT]
assert len(matches)==1
target=matches[0]
def call(name,input):
 r=requests.post(url+"/api/tools",headers=head,json={"name":name,"input":input,"target":target},timeout=90);r.raise_for_status()
 j=r.json();assert j.get("ok"),j.get("error")
 return j.get("result") or {}
def state():
 s=call("canvas_get_state",{})
 assert s.get("projectId")==PROJECT and s.get("clientId")==target["clientId"]
 return s
s=state();old={n["id"] for n in s["nodes"]}
assert "war116-p234-heading" in old
b=P.read_bytes()
with Image.open(P) as im:width,height=im.size
ops=[{"type":"add_node","id":"war116-p5-title","nodeType":"text","title":"WAR-116 · P5 安全角度优先的 25° Orbit",
"x":0,"y":5840,"width":1930,"height":255,
"metadata":{"content":"【P5】AutoCam 2.1.1 / Studio11 5M Gaussian / Blender5.3 EEVEE 16 Render Samples / 1920×1080 / 24fps。Orbit角度 +50°→+25°，141帧，原目标点不变，Rig→Bake成功；独立工程已保存。7个全片关键帧真实渲染5.552s。对比P2/P3，后半段未再出现白墙占据大面积画面，餐桌更完整，代价是角度幅度仅25°。这是构图安全候选，不代表几何碰撞/整片闪烁已验证；后续需与其他镜头组合。","fontSize":22,"issueId":"WAR-116","stageId":"WAR116-P5-20261122"}},
{"type":"add_node","id":"war116-p5-sevenframes","nodeType":"image","title":"P5 · +50°→+25° / 七时点 1080p",
"x":0,"y":6150,"width":1930,"height":1020,"metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(b).decode(),"mimeType":"image/jpeg","naturalWidth":width,"naturalHeight":height,"sourceSha256":hashlib.sha256(b).hexdigest(),"issueId":"WAR-116","stageId":"WAR116-P5-20261122"}}]
missing=[x for x in ops if x["id"] not in old]
if missing:call("canvas_apply_ops",{"ops":missing})
after=state();ids={n["id"] for n in after["nodes"]}
assert old.issubset(ids) and all(x["id"] in ids for x in ops)
receipt={"status":"PASS","target":target,"before":len(old),"after":len(ids),"added":[x["id"] for x in missing]}
(D/"canvas_p5_publish_receipt.json").write_text(json.dumps(receipt,indent=2,ensure_ascii=False))
print("P5_PUBLISH_PASS",json.dumps(receipt,ensure_ascii=False))
