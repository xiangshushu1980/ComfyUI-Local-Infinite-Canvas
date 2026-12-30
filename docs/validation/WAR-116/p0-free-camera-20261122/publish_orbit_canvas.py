#!/usr/bin/env python3
"""WAR-116: publish rendered Studio11 orbit into a NEW connected Canvas project only.
Idempotent stable node IDs; validates projectId/clientId both before and after writing.
"""
from pathlib import Path
import json,hashlib,base64,time,requests
DOC=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-116/p0-free-camera-20261122")
MEDIA=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/render-orbit75-20261122")
ORIG=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-105/studio11-strong-edit-20261122/canvas_source.mp4")
PROJECT=json.loads((DOC/"canvas_bootstrap.json").read_text(encoding="utf-8"))["newProjectId"]
STAGE="WAR116-STUDIO11-AUTOCAM-ORBIT75-20261122"
conf=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text(encoding="utf-8"))
url=conf["url"].rstrip("/")+"/api/tools"
headers={"x-canvas-agent-token":conf["token"]}

def hashfile(path):
    h=hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda:fh.read(1024*1024),b""):h.update(chunk)
    return h.hexdigest()
def call(name,payload):
    r=requests.post(url,headers=headers,json={"name":name,"input":payload},timeout=100)
    r.raise_for_status()
    data=r.json()
    if not data.get("ok"):raise RuntimeError(name+": "+str(data.get("error"))[:350])
    return data.get("result") or {}
def state():
    s=call("canvas_get_state",{})
    assert s.get("hasCanvas") and s.get("projectId")==PROJECT and s.get("clientId"),"Canvas project/client mismatch; abort"
    return s
def txt(key,title,content,x,y,w,h,font=21):
    return {"type":"add_node","id":"war116-orbit75-"+key,"nodeType":"text","title":title,"x":x,"y":y,
      "width":w,"height":h,"metadata":{"content":content,"fontSize":font,"issueId":"WAR-116","stageId":STAGE}}
def media(key,title,path,kind,x,y,w,h,source):
    assert path.is_file(),path
    data=path.read_bytes()
    assert 1000<len(data)<8_000_000,(path,len(data))
    mime="video/mp4" if kind=="video" else "image/jpeg"
    return {"type":"add_node","nodeType":kind,"id":"war116-orbit75-"+key,"title":title,
      "x":x,"y":y,"width":w,"height":h,"metadata":{"content":"data:"+mime+";base64,"+base64.b64encode(data).decode(),
      "mimeType":mime,"naturalWidth":960 if key!="contact" else 2940,"naturalHeight":540 if key!="contact" else 536,
      "issueId":"WAR-116","stageId":STAGE,"sourceSha256":hashfile(path),"sourceOriginal":source}}
def main():
    s=state()
    assert s["projectId"] != "U9Eo7EWito0VsM0xKkhBR","MUST NOT touch WAR113"
    print("CONNECTED_PROJECT_OK",PROJECT,"title",s.get("title"),"nodes",len(s.get("nodes") or []),flush=True)
    ops=[
      txt("title","WAR-116 | Studio11 AutoCam 75° 室内环绕渲染",
      "【新画布 / 实验 116】Studio11 5M Gaussian → Blender 5.3 EEVEE → AutoCam Free 2.1.1 75°环绕 → 原生关键帧 Bake → 完整视频。\n【目标】判断现成摄影机插件能否用于真实高斯场景的镜头规划，重点看运镜平滑、构图、近景高斯光斑和穿墙。\n【原素材】Studio 11 / Goce Milanoski / CC BY 4.0 / https://superspl.at/scene/c37cb759。所有输出为 Blender 原生，不涉及 H3。",
      0,0,1890,255,24),
      media("before-video","A · WAR-105 原侧移 + 前推镜头",ORIG,"video",0,300,900,507,"WAR-105 StrongTruckDolly 141f"),
      media("orbit-video","B · WAR-116 AutoCam 75° 弧线环绕",MEDIA/"canvas_WAR116_Orbit75.mp4","video",970,300,900,507,"WAR-116 Studio11 Orbit75 141f"),
      txt("params","真实参数与可复现证据",
      "【插件】AutoCam Free 2.1.1 / Blender 5.3.0\n【相机】AutoCam_Rig01_Camera_Baked；22mm；目标(2.60,-1.32,1.47)；半径2.20；高度1.55\n【轨迹】+50°→−25°，弧度75°；Bézier路径8控制点；141帧，24 fps，960×540，5.875s。\n【运行】Blender EEVEE 141/141帧成功；渲染74.18秒，独立GPU租约已释放。\n【持久化】无插件重开后的逐帧相机参数141/141一致；未改变 WAR-105 源工程。\n【原生视频SHA256】76f5cadf127255a115546675726662dfcdd69bbf19fc3ec6336de414bdb05001",
      0,865,920,390),
      txt("review","视觉验收重点（请观看双视频）",
      "✓ 基础：视频帧数、分辨率、编码、镜头弧线符合预期。\n△ 画面：七时点抽帧可见明显环绕及视差；后半段靠近门洞/墙面，占画面比例升高，构图可能偏窄。\n? 高斯近景：光斑、漏面、树叶/细物体漂浮需逐帧审阅，当前不能保证无瑕疵。\n? 真实碰撞：5M Gaussian PointCloud 无 Mesh collider；抽帧未见整屏穿墙，不等于完成空间碰撞证明。\n建议：审阅 0s、2.9s、4.9s、5.8s，确认后再决定是否调整轨迹半径/终点角度。",
      970,865,900,390),
      media("key01","关键帧 · 01 / 开始",MEDIA/"qc/key_0001.jpg","image",0,1330,580,327,"WAR116 rendered frame 1"),
      media("key71","关键帧 · 71 / 中间",MEDIA/"qc/key_0071.jpg","image",635,1330,580,327,"WAR116 rendered frame 71"),
      media("key141","关键帧 · 141 / 结束",MEDIA/"qc/key_0141.jpg","image",1270,1330,580,327,"WAR116 rendered frame 141"),
      media("contact","七时间点镜头对照 · 上旧下新",MEDIA/"qc/studio11_source_vs_orbit_7times.jpg","image",0,1730,1870,455,"WAR105 vs WAR116 7 timestamps"),
    ]
    # Natural dimensions from the actual comparison contact image
    ops[-1]["metadata"]["naturalWidth"]=2940
    ops[-1]["metadata"]["naturalHeight"]=536
    existing={n["id"] for n in (s.get("nodes") or [])}
    missing=[op for op in ops if op["id"] not in existing]
    if missing:
        call("canvas_apply_ops",{"ops":missing+[{"type":"set_viewport","viewport":{"x":30,"y":10,"k":0.5}}]})
    after=state()
    actual={n["id"]:n for n in (after.get("nodes") or [])}
    assert all(op["id"] in actual for op in ops),"Missing published node ID"
    assert len(actual)>=len(ops)
    # protect old original: verify current new id; old project read-only through list API only
    info={"at":time.time(),"projectId":PROJECT,"url":"http://canvas.localhost/canvas/"+PROJECT,
          "canvasTitle":after.get("title"),"addedNodeIds":[x["id"] for x in missing],
          "allRequiredNodeIds":[x["id"] for x in ops],"nodeCount":len(actual),
          "connectedClientConfirmed":bool(after.get("clientId")),"status":"PASS_READBACK"}
    (DOC/"canvas_publish_receipt.json").write_text(json.dumps(info,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("PUBLISH_PASS",json.dumps(info,ensure_ascii=False),flush=True)
if __name__=="__main__":main()
