from pathlib import Path
import json,requests,hashlib,base64,time
from PIL import Image
ROOT=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-116/p0-free-camera-20261122/p2-camera-motion-20261122")
ASSET=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122")
PROJECT="agT7vpK6byyrnTd4jI1ps"
config=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
url=config["url"].rstrip("/")
headers={"x-canvas-agent-token":config["token"]}
def discover():
 r=requests.get(url+"/api/canvases",headers=headers,timeout=10);r.raise_for_status()
 candidates=[x for x in r.json().get("canvases",[]) if x["projectId"]==PROJECT]
 assert len(candidates)==1,candidates
 return {"projectId":PROJECT,"clientId":candidates[0]["clientId"]}
target=discover()
def call(name,inp):
 r=requests.post(url+"/api/tools",headers=headers,json={"name":name,"input":inp,"target":target},timeout=100)
 r.raise_for_status()
 j=r.json();assert j.get("ok"),str(j.get("error"))[:400]
 return j.get("result") or {}
def state():
 s=call("canvas_get_state",{})
 assert s.get("projectId")==PROJECT and s.get("clientId")==target["clientId"],"TARGET MISMATCH"
 return s
def txt(suffix,title,body,x,y,w=1920,h=250):
 return {"type":"add_node","id":"war116-p234-"+suffix,"nodeType":"text","title":title,"x":x,"y":y,"width":w,"height":h,
 "metadata":{"content":body,"fontSize":21,"issueId":"WAR-116","stageId":"WAR116-P234-20261122"}}
def imgnode(suffix,title,path,x,y,w=950,h=475):
 b=path.read_bytes()
 assert 1000<len(b)<2_000_000,(path,len(b))
 with Image.open(path) as im:iw,ih=im.size
 return {"type":"add_node","id":"war116-p234-"+suffix,"nodeType":"image","title":title,"x":x,"y":y,"width":w,"height":h,
 "metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(b).decode(),"mimeType":"image/jpeg",
 "naturalWidth":iw,"naturalHeight":ih,"sourceSha256":hashlib.sha256(b).hexdigest(),
 "issueId":"WAR-116","stageId":"WAR116-P234-20261122"}}
P2=ASSET/"p2-orbit45-20261122"
P3=ASSET/"p3-orbit45-shift-aim-20261122"
s=state();before=len(s.get("nodes") or [])
existing={n["id"] for n in s.get("nodes") or []}
assert "war116-orbit75-title" in existing and "war116-orbit75-orbit-video" in existing
ops=[
 txt("heading","WAR-116 · P2/P3 构图审阅 + P4 六类运镜机制",
 "【本轮标准】Blender 5.3 / Studio11 5M Gaussian / EEVEE 16 Render Samples / 1920×1080 / 24fps。P2/P3 各7帧关键帧真实渲染；P4为无GPU的机位机制验证，不是六段成片。所有原始 .blend、日志保存在Eric验证目录。",0,4100,1930,220),
 imgnode("p2-contact","P2 · 45°固定Aim · 七时点",P2/"review-7frames-contact.jpg",0,4370,950,485),
 imgnode("p2p3-compare","P2 vs P3 · 后半程构图 · 上P2下P3",P3/"p2-p3-comparison.jpg",990,4370,950,590),
 txt("p2p3-conclusion","P2/P3 · 为什么白墙仍然遮挡",
 "基线75° (+50°→−25°)：94–141帧近景白墙侵入。P2改为45°(+50°→+5°)，AutoCam Rig→Bake通过，仍有白墙遮挡。P3在P2上仅后半程逐渐移动Aim目标y +0.65，餐厅略有转移但白墙依然大面积入画，且近景植物更突出。故下一步需门框/墙体proxy约束，联合优化相机位置与Aim；P2/P3都不作为最终最佳镜头。GPU两个独立Hive租约均正常释放。",0,5015,1930,330),
 txt("p4-suite","P4 · Dolly / Truck / Pull / Pan-Tilt / Crane / Follow",
 "Blender5.3实测：Add Camera Rigs DOLLY位移0.70、CRANE位置变化0.743且升降1.70→2.38；Blender原生关键帧Truck 0.70、Pull 0.70、Pan/Tilt位移0且有转向、Follow 0.80。六类镜头已保存独立可编辑工程，--factory-startup无插件重开PASS。注意：Follow为镜头+目标双关键帧匹配，并非动态追踪约束；六种尚未逐段画面验收。Blender MCP live Operator尚未证实。证据：docs/validation/WAR-116/p0-free-camera-20261122/p2-camera-motion-20261122/README.md",0,5410,1930,350)
]
missing=[op for op in ops if op["id"] not in existing]
if missing:
 call("canvas_apply_ops",{"ops":missing})
after=state()
ids={n["id"] for n in after.get("nodes") or []}
assert all(op["id"] in ids for op in ops)
assert existing.issubset(ids),"existing nodes deleted"
receipt={"target":target,"before":before,"after":len(ids),"addedIds":[x["id"] for x in missing],
"verifiedIds":[x["id"] for x in ops],"publishedAt":time.time(),"status":"PASS"}
(ROOT/"canvas_p234_publish_receipt.json").write_text(json.dumps(receipt,indent=2,ensure_ascii=False)+"\n")
print("PUBLISH_PASS",json.dumps(receipt,ensure_ascii=False))
