from pathlib import Path
import json,requests,base64,hashlib
P="agT7vpK6byyrnTd4jI1ps"
base=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p7-full-video-20261122")
evidence=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-116/p0-free-camera-20261122/p2-camera-motion-20261122")
c=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
url=c["url"].rstrip("/")
headers={"x-canvas-agent-token":c["token"]}
targets=[x for x in requests.get(url+"/api/canvases",headers=headers,timeout=10).json()["canvases"] if x["projectId"]==P]
assert len(targets)==1,targets
target=targets[0]
def call(name,inp):
 r=requests.post(url+"/api/tools",headers=headers,json={"name":name,"input":inp,"target":target},timeout=90)
 r.raise_for_status()
 j=r.json()
 assert j.get("ok"),str(j.get("error"))[:350]
 return j.get("result") or {}
def state():
 s=call("canvas_get_state",{})
 assert s.get("projectId")==P and s.get("clientId")==target["clientId"]
 return s
import sys
names=sys.argv[1:] or ["orbit"]
ops=[]
for k in names:
 assert k in ("orbit","follow")
 filename="orbit25_canvas.mp4" if k=="orbit" else "follow_reframed_canvas.mp4"
 file=base/k/filename
 b=file.read_bytes()
 assert 1000<len(b)<8_000_000
 title="P7 视频 A｜25° Orbit · 5.875 秒" if k=="orbit" else "P7 视频 B｜Follow Reframed · 5.875 秒"
 x=0 if k=="orbit" else 1000
 ops.append({"type":"add_node","nodeType":"video","id":"war116-p7-video-"+k,"title":title,"x":x,"y":7710,"width":940,"height":529,
 "metadata":{"content":"data:video/mp4;base64,"+base64.b64encode(b).decode(),"mimeType":"video/mp4","naturalWidth":960,"naturalHeight":540,"issueId":"WAR-116","stageId":"WAR116-P7-VIDEO-20261122","sourceSha256":hashlib.sha256(b).hexdigest()}})
s=state();old={n["id"] for n in s.get("nodes") or []}
assert "war116-p6-follow-constraint" in old,sorted(old)[-3:]
missing=[o for o in ops if o["id"] not in old]
if missing:call("canvas_apply_ops",{"ops":missing})
after=state();ids={n["id"] for n in after.get("nodes") or []}
assert old.issubset(ids) and all(o["id"] in ids for o in ops)
receipt={"status":"PASS","target":target,"before":len(old),"after":len(ids),"added":[o["id"] for o in missing],"paths":[str(base/k/("orbit25_canvas.mp4" if k=="orbit" else "follow_reframed_canvas.mp4")) for k in names]}
(evidence/("p7_publish_"+"_".join(names)+".json")).write_text(json.dumps(receipt,indent=2,ensure_ascii=False))
print("P7_PUBLISH_PASS",json.dumps(receipt,ensure_ascii=False),flush=True)
