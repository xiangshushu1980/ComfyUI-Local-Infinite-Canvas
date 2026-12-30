from pathlib import Path
import requests,json,base64,io,hashlib
from PIL import Image
P=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121")
ref=Path("/home/sean/projects/ComfyUI/input/WAR105_S6_20261121_picture3_courtyard_cleanplate.png")
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
s=requests.Session();s.headers["x-canvas-agent-token"]=cfg["token"]
api=cfg["url"].rstrip("/")+"/api/tools"
def call(name,arg):
 r=s.post(api,json={"name":name,"input":arg},timeout=110);r.raise_for_status()
 j=r.json()
 if not j.get("ok"):raise RuntimeError(str(j.get("error"))[:400])
 return j.get("result") or {}
a=call("canvas_get_state",{})
assert a["projectId"]=="0IUCMQLGZknVwSKr2durI" and a.get("hasCanvas") and a.get("clientId")
ids={v["id"] for v in a["nodes"]}
im=Image.open(ref).convert("RGB"); out=io.BytesIO();im.save(out,format="JPEG",quality=88,optimize=True)
pic={"type":"add_node","nodeType":"image","id":"war105-s6-c5-picture3-courtyard-20261121","title":"C5｜Picture 3 · 庭院环境参考（实际输入）","x":0,"y":5250,"width":1080,"height":610,"metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(out.getvalue()).decode(),"naturalWidth":im.width,"naturalHeight":im.height,"mimeType":"image/jpeg","sourceSha256":hashlib.sha256(ref.read_bytes()).hexdigest(),"issueId":"WAR-105","stageId":"S6-C5"}}
proposal="""# Shot Guidance（建议修订，未用于已生成 C5）
[Shot 1] One continuous rear-follow tracking shot in the courtyard shown in Picture 3. The two characters walk along the existing stone path, woman in green leading and man in blue following. Video 1 supplies the shot's visual staging: begin from its starting camera view, follow the same forward-moving viewpoint and approximate framing through the middle of the shot, and end with the view shown near the end of Video 1. Use Video 1 to guide the subjects' screen positions, apparent height against the garden, relative spacing, walking directions and camera movement over time. Characters walk naturally with relaxed footsteps and arm movement; preserve the reference courtyard atmosphere.

Reference roles: Pictures 1–2 = people; Picture 3 = environment; Video 1 = weak temporal blocking and camera guidance, not a frame-accurate constraint.

Frozen source: 141 frames / 5.875s, 24fps; original Blender P0→P5 route, 0.20 BU/s, 36mm follow camera. This is a proposal for any future test, NOT the actual C5 execution prompt."""
txt={"type":"add_node","nodeType":"text","id":"war105-s6-c5-shot-guidance-proposal-20261121","title":"C5 审阅补充｜Shot Guidance 提议（非实际使用）","x":1250,"y":5250,"width":1440,"height":840,"metadata":{"content":proposal,"fontSize":18,"issueId":"WAR-105","stageId":"S6-C5","status":"proposed_not_executed"}}
ops=[v for v in [pic,txt] if v["id"] not in ids]
if ops:call("canvas_apply_ops",{"ops":ops})
b=call("canvas_get_state",{})
assert all(x["id"] in {v["id"] for v in b["nodes"]} for x in (pic,txt))
receipt={"project":"0IUCMQLGZknVwSKr2durI","before":len(ids),"after":len(b["nodes"]),"picture3Sha":pic["metadata"]["sourceSha256"],"added":[x["id"] for x in ops],"actualC5PromptUnchanged":True}
(P/"h3_run_C5_cleanrefs"/"canvas_picture3_shot_receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
(P/"h3_run_C5_cleanrefs"/"shot_guidance_proposed.txt").write_text(proposal)
print(json.dumps(receipt,ensure_ascii=False))
