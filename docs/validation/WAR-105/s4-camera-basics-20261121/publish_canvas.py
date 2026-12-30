"""Publish WAR-105 S4 four H.264 video previews and their genuine Blender filmstrips to Canvas."""
import io,json,base64,hashlib,time
from pathlib import Path
import requests
from PIL import Image
BASE=Path(__file__).resolve().parent
PROJECT="coD6mFizSohl4Bl0sx_mm"
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
ses=requests.Session();ses.headers["x-canvas-agent-token"]=cfg["token"]
def api(name,payload):
 r=ses.post(cfg["url"].rstrip("/")+"/api/tools",json={"name":name,"input":payload},timeout=140)
 r.raise_for_status();d=r.json()
 if not d.get("ok"):raise RuntimeError(str(d.get("error"))[:350])
 return d.get("result") or {}
def state():
 s=api("canvas_get_state",{})
 assert s.get("projectId")==PROJECT and s.get("hasCanvas") and s.get("clientId"),"No expected live Canvas project"
 return s
def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def note(ident,title,txt,x,y,w,h):
 return {"type":"add_node","nodeType":"text","id":ident,"title":title,"x":x,"y":y,"width":w,"height":h,
         "metadata":{"content":txt,"status":"success","fontSize":18,"stageId":"S4-camera-moves","issueId":"WAR-105"}}
def video(ident,title,path,x,y):
 p=Path(path);raw=p.read_bytes()
 assert len(raw)<2000000
 print("VIDEO",title,len(raw),flush=True)
 return {"type":"add_node","nodeType":"video","id":ident,"title":title,"x":x,"y":y,"width":1550,"height":850,
         "metadata":{"content":"data:video/mp4;base64,"+base64.b64encode(raw).decode(),
                     "mimeType":"video/mp4","naturalWidth":800,"naturalHeight":450,"durationMs":6000,
                     "sourcePath":str(p),"sourceSha256":sha(p),"status":"success",
                     "stageId":"S4-camera-moves","issueId":"WAR-105"}}
def image(ident,title,path,x,y):
 p=Path(path);im=Image.open(p).convert("RGB");im.thumbnail((1760,540),Image.Resampling.LANCZOS)
 b=io.BytesIO();im.save(b,"JPEG",quality=88,optimize=True)
 raw=b.getvalue()
 return {"type":"add_node","nodeType":"image","id":ident,"title":title,"x":x,"y":y,"width":1550,"height":385,
         "metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(raw).decode(),
                     "mimeType":"image/jpeg","naturalWidth":im.width,"naturalHeight":im.height,
                     "sourcePath":str(p),"sourceSha256":sha(p),"status":"success",
                     "stageId":"S4-camera-moves","issueId":"WAR-105"}}
header="""# WAR-105 S4｜高斯庭院四种基础运镜：推、拉、摇、移

**每条视频均为真实 Blender 5.3 原生高斯渲染，6秒 / 24fps / 144帧 / 960×540。**
点击各视频节点的播放键观看，下方对应首中尾帧，方便对照空间变化。

A 推 Dolly In：向庭院前推、轻微构图调整。
B 拉 Dolly Out：沿同一路径反向后拉。
C 摇 Pan：机位不动，水平改变观看方向。
D 移 Truck：摄影机横向平移，重点看近远景视差。

只有现成 3DGS 场景；未调用 H3/Qwen，人物代理隐藏。
"""
endnote="""# S4｜对比与交付说明

**已输出**：4条 6s H.264 MP4；576张原始 PNG；4套可编辑 Blender 摄影机动画场景；4组首中尾帧；4套逐帧 camera XYZ/Quaternion/Look-at JSON。

推/拉：同一个路线双向，容易看庭院空间视差。
摇：原地旋转，注意构图和高斯天空/屋顶缺失。
移：平移，注意遮挡、浮点和左右边缘欠覆盖。

**本轮仅是场景 clean plate 与 Blender 运镜验收。**
尚未验证动态演员、米制、碰撞、接触阴影及视频模型对相机姿态的忠实度。
Canvas 预览为 800×450 压缩版；保留的原版每条 960×540，完整 PNG 和 Blender 场景存 Eric I盘。

原始素材：I:/BlenderAssets/Incoming/WAR105-s4-camera-basics-20261121/
权威记录：/home/sean/projects/canvas-lab/docs/validation/WAR-105/s4-camera-basics-20261121/README.md
"""
manifest=json.loads((BASE/"postprocess_manifest.json").read_text())
assert manifest["status"]=="PASS"
shots=[("A_push","推 Dolly In",59000,130),("B_pull","拉 Dolly Out",60850,130),
       ("C_pan","摇 Pan",59000,1770),("D_truck","移 Truck",60850,1770)]
ids={"header":"war105-s4-20261121-header","summary":"war105-s4-20261121-summary"}
for n,_,_,_ in shots:
 ids[n+"_video"]="war105-s4-20261121-"+n+"-video"
 ids[n+"_film"]="war105-s4-20261121-"+n+"-filmstrip"
before=state()
assert not any(v in {o["id"] for o in before["nodes"]} for v in ids.values()),"Already published"
(BASE/"canvas_intent.json").write_text(json.dumps({"beforeNodes":len(before["nodes"]),"beforeEdges":len(before["connections"]),"nodeIds":ids},ensure_ascii=False,indent=2))
ops=[note(ids["header"],"S4｜推拉摇移四种镜头（视频可播放）",header,59000,-490,3550,500)]
for key,cn,x,y in shots:
 data=manifest["shotResults"][key]
 ops.append(video(ids[key+"_video"],"S4｜"+cn+"｜6秒真实运镜",data["previewMP4"]["path"],x,y))
 ops.append(image(ids[key+"_film"],"S4｜"+cn+"｜首中尾",data["filmstrip"]["path"],x,y+920))
ops.append(note(ids["summary"],"S4｜四种运镜对比、限制和原始资料",endnote,59000,3370,3650,960))
ops.extend([{"type":"update_node","id":ids["header"],"patch":{"type":"markdown:doc"}},
            {"type":"update_node","id":ids["summary"],"patch":{"type":"markdown:doc"}}])
for key,_,_,_ in shots:
 ops.append({"type":"connect_nodes","fromNodeId":ids[key+"_video"],"toNodeId":ids[key+"_film"]})
 ops.append({"type":"connect_nodes","fromNodeId":ids["header"],"toNodeId":ids[key+"_video"]})
ops.append({"type":"connect_nodes","fromNodeId":ids["D_truck_film"],"toNodeId":ids["summary"]})
ops.append({"type":"set_viewport","viewport":{"x":-21180,"y":100,"k":0.36}})
ops.append({"type":"select_nodes","ids":[ids["A_push_video"]]})
t=time.perf_counter()
api("canvas_apply_ops",{"ops":ops})
after=state()
assert len(after["nodes"])==len(before["nodes"])+10
assert len(after["connections"])>=len(before["connections"])+9
found={x["id"]:x for x in after["nodes"] if x["id"] in ids.values()}
assert len(found)==10
assert all(found[ids[n+"_video"]]["type"]=="video" for n,_,_,_ in shots)
assert all(found[ids[n+"_film"]]["type"]=="image" for n,_,_,_ in shots)
receipt={"status":"PUBLISHED_AND_READ_BACK","projectId":PROJECT,
         "beforeNodes":len(before["nodes"]),"afterNodes":len(after["nodes"]),
         "beforeEdges":len(before["connections"]),"afterEdges":len(after["connections"]),
         "videoNodes":4,"filmstripNodes":4,"markdownNodes":2,"elapsedSeconds":round(time.perf_counter()-t,3),
         "viewport":after.get("viewport"),"ids":ids}
(BASE/"canvas_receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
print("S4_CANVAS_PUBLISHED",json.dumps(receipt,ensure_ascii=False),flush=True)
