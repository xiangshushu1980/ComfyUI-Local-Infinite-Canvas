#!/usr/bin/env python3
"""Publish white-floor and (when ready) Gaussian H3 comparisons to the newly created WAR-108 canvas only."""
from pathlib import Path
import requests, json, hashlib, time, uuid, base64, subprocess, sys
ROOT=Path("/home/sean/projects/canvas-lab")
BASE=ROOT/"docs/validation/WAR-108/run_gaussian_official_six_part_20261121"
CANVAS_ID="xLMUasAgHWezkFDYIm0_2"
CONFIG=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
API=CONFIG["url"].rstrip("/")+"/api/tools"
HEAD={"x-canvas-agent-token":CONFIG["token"]}
def call(name,data):
    r=requests.post(API,headers=HEAD,json={"name":name,"input":data},timeout=120)
    r.raise_for_status()
    val=r.json()
    if not val.get("ok"):raise RuntimeError(f"Canvas {name}: {val.get('error')}")
    return val.get("result") or {}
def state():
    s=call("canvas_get_state",{})
    if s.get("projectId")!=CANVAS_ID or not s.get("hasCanvas") or not s.get("clientId"):
        raise RuntimeError("WRONG OR DISCONNECTED CANVAS: "+str(s.get("projectId")))
    return s
def sha(path):
    h=hashlib.sha256()
    with open(path,"rb") as f:
        for b in iter(lambda:f.read(1024*1024),b""):h.update(b)
    return h.hexdigest()
def text_node(suffix,title,text,x,y,w=1700,h=280,size=24):
    return {"type":"add_node","nodeType":"text","id":"war108-showcase-"+suffix,"title":title,
    "x":x,"y":y,"width":w,"height":h,"metadata":{"content":text,"fontSize":size,"issueId":"WAR-108","stageId":"GAUSSIAN-AND-WHITEFLOOR"}}
def video_node(suffix,title,path,x,y):
    assert path.is_file(),str(path)
    out=BASE/("canvas_"+suffix+".mp4")
    if not out.exists():
        subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(path),
                        "-an","-vf","scale=800:-2","-c:v","libx264","-preset","veryfast",
                        "-crf","31","-pix_fmt","yuv420p","-movflags","+faststart",str(out)],check=True,timeout=60)
    b=out.read_bytes()
    assert len(b)<5_000_000,(out,len(b))
    return {"type":"add_node","nodeType":"video","id":"war108-showcase-"+suffix,"title":title,
    "x":x,"y":y,"width":650,"height":366,
    "metadata":{"content":"data:video/mp4;base64,"+base64.b64encode(b).decode(),
                "naturalWidth":800,"naturalHeight":450,"mimeType":"video/mp4","sourceSha256":sha(path),"issueId":"WAR-108","stageId":"GAUSSIAN-AND-WHITEFLOOR"}}
def run(group):
    s=state()
    current={v["id"] for v in s.get("nodes") or []}
    pos = [(0,0), (670,0), (1340,0)]
    if group=="white":
        title=text_node("white-title","WAR-108｜白地板 · 已获用户认可",
            "白地板双人路线：Blender 原视频 → 官方六段式 H3 成片 → 左右同步对照。\n人物图：绿衣女性、蓝衣男性；141帧/24fps，8steps，seed34001。\n本次为成功基线，灰代理不残留、两人转向远处行走。",0,0,2000,340)
        assets=[
            ("white-blender","① 白地板｜Blender 白模参考",Path("/home/sean/projects/ComfyUI/input/WAR105_S6_C11_video1_white_floor_two_landmarks_141f_24fps.mp4")),
            ("white-h3","② 白地板｜官方六段式 H3 成片",Path("/home/sean/projects/ComfyUI/output/WAR-108/official-six-part/C12_official_six_part_seed34001_00001_.mp4")),
            ("white-compare","③ 白地板｜Blender vs H3 同步对照",Path("/home/sean/projects/ComfyUI/output/WAR-108/official-six-part/C12_official_vs_Blender.mp4"))]
        y=400
    elif group=="gaussian":
        title=text_node("gaussian-title","WAR-108｜高斯庭院 · 官方六段式对照",
            "场景：WAR-105 C2 日式庭院 3D Gaussian Splat。左：Blender 灰色代理及高斯预演；中：新的 H3 真人片；右：同步对照。\n人物来源仍为 Picture1/2，庭院外观 Picture3；参考视频保留两人的行走路线和摄影。141帧、8steps、seed34001。",0,1500,2000,320)
        assets=[
            ("gaussian-blender","④ 高斯庭院｜Blender 3DGS 白模参考",Path("/home/sean/projects/ComfyUI/input/WAR105_S6_C2_video1_neutral_141f_24fps.mp4")),
            ("gaussian-h3","⑤ 高斯庭院｜官方六段式 H3 新成片",Path("/home/sean/projects/ComfyUI/output/WAR-108/gaussian-official-six-part/G1_gaussian_official_seed34001_00001_.mp4")),
            ("gaussian-compare","⑥ 高斯庭院｜Blender vs H3 同步对照",Path("/home/sean/projects/ComfyUI/output/WAR-108/gaussian-official-six-part/G1_gaussian_vs_Blender.mp4"))]
        y=1900
    else:raise ValueError(group)
    missing=[]
    if title["id"] not in current:missing.append(title)
    for (suffix,name,path),(x,_) in zip(assets,pos):
        id="war108-showcase-"+suffix
        if id not in current:missing.append(video_node(suffix,name,path,x,y))
    if missing:
        viewport={"x":120,"y":0 if group=="white" else 1450,"k":0.65}
        result=call("canvas_apply_ops",{"ops":missing+[{"type":"set_viewport","viewport":viewport}]})
    new=state()
    allids={v["id"] for v in new.get("nodes") or []}
    expected=[title["id"]]+["war108-showcase-"+suffix for suffix,_,_ in assets]
    assert all(k in allids for k in expected),("missing",expected,allids)
    summary={"group":group,"projectId":CANVAS_ID,"before":len(current),"after":len(allids),
            "nodes":expected,"status":"PASS_READBACK","at":time.time()}
    (BASE/("canvas_"+group+"_receipt.json")).write_text(json.dumps(summary,ensure_ascii=False,indent=2))
    print(json.dumps(summary,ensure_ascii=False))
if __name__=="__main__":run(sys.argv[1])
