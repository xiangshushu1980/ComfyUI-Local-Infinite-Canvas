#!/usr/bin/env python3
"""Publish WAR116 post-settings 10-frame samples to the existing dedicated WAR116 Canvas only."""
import json,hashlib,base64,time
from pathlib import Path
import requests
from PIL import Image
DOC=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-116/p0-free-camera-20261122")
OUT=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/render-10frames-after-settings-20261122")
PROJECT="agT7vpK6byyrnTd4jI1ps"
STAGE="WAR116-10F-POST-SETTINGS-20261122"
c=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text(encoding="utf-8"))
API=c["url"].rstrip("/")+"/api/tools";HEAD={"x-canvas-agent-token":c["token"]}
def call(name,payload):
    r=requests.post(API,headers=HEAD,json={"name":name,"input":payload},timeout=110)
    r.raise_for_status()
    j=r.json()
    if not j.get("ok"): raise RuntimeError(f'{name} failed: {str(j.get("error"))[:500]}')
    return j.get("result") or {}
def getstate():
    s=call("canvas_get_state",{})
    assert s.get("hasCanvas") and s.get("clientId") and s.get("projectId")==PROJECT,"WRONG CANVAS PROJECT, ABORT"
    return s
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def imgnode(id_,title,path,x,y,w,h):
    assert path.is_file()
    b=path.read_bytes()
    assert 1000<len(b)<1_000_000
    with Image.open(path) as im: iw,ih=im.size
    return {"type":"add_node","nodeType":"image","id":"war116-10frame-"+id_,"title":title,
            "x":x,"y":y,"width":w,"height":h,
            "metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(b).decode(),
                        "mimeType":"image/jpeg","naturalWidth":iw,"naturalHeight":ih,
                        "issueId":"WAR-116","stageId":STAGE,"sourceSha256":digest(path)}}
def textnode(id_,title,body,x,y,w,h,font=20):
    return {"type":"add_node","nodeType":"text","id":"war116-10frame-"+id_,"title":title,
            "x":x,"y":y,"width":w,"height":h,
            "metadata":{"content":body,"fontSize":font,"issueId":"WAR-116","stageId":STAGE}}
def main():
    receipt=json.loads((OUT/"comparison_receipt.json").read_text(encoding="utf-8"))
    assert receipt["status"]=="RENDER_PASS" and receipt["pixelChangeCount"]==0
    frames=receipt["framesRequested"]
    assert len(frames)==10
    before=getstate()
    original_ids={n["id"] for n in (before.get("nodes") or [])}
    assert "war116-orbit75-title" in original_ids and "war116-orbit75-orbit-video" in original_ids
    print("WAR116_TARGET",PROJECT,"existingNodes",len(original_ids),flush=True)
    ops=[textnode("title","WAR-116 · Blender 更新设置后的 10 帧重渲染",
       "【操作】用户在 18:15 保存 Blender Preferences 后，重新启动 Blender 5.3.0 后台渲染；使用同一 Studio11 75° AutoCam Baked Camera 和未改动的 .blend。\n"
       "【10帧序列】1, 17, 32, 48, 63, 79, 94, 110, 125, 141（24fps，覆盖全程）。\n"
       "【实测】960×540 / EEVEE Vulkan / 10/10 帧成功 / 8.464s Blender 渲染过程，GPU 租约已释放。\n"
       "【结论】十帧与 17:47 旧版逐像素比较：RGBA 误差=0，像素完全一致。Cycles GPU 设置为 RTX 4090 OptiX；但当前项目是 EEVEE，因此不能假定更改 Cycles 设置会影响 EEVEE 成像。",
       0,2390,1980,260,23)]
    for i,f in enumerate(frames):
        col=i%5; row=i//5
        x=col*395;y=2710+row*415
        ops.append(imgnode(f"frame-{f:04d}",f"NEW · Frame {f:04d} / {(f-1)/24:.2f}s",
                           OUT/f"canvas_after_{f:04d}.jpg",x,y,377,212))
    ops.append(imgnode("new-contact","新版：10 帧概览（连续跨时间采样）",
                       OUT/"contact_10_new.jpg",0,3620,1960,510))
    ops.append(imgnode("ab-contact","旧版（上）/新设置（下） · 10 帧严格 A/B",
                       OUT/"contact_10_AB.jpg",0,4180,1960,1019))
    ops.append(textnode("assessment","像素差异与设置边界",
       "【严格 A/B 结果】10 / 10 帧解码 RGBA 完全一致，所有像素绝对误差=0；各帧 PNG SHA 可以因编码元信息不同而变化，不是画质变化。\n"
       "【生效设置】Blender User Preferences 于 18:15 更新；当前 Vulkan；Cycles OPTIX: RTX4090 已启用，CPU 没启用。\n"
       "【与前轮对齐】源 .blend 仍是17:22 保存版本，EEVEE、960×540、24fps、AutoCam Bake 相机均保持一致。\n"
       "【进一步对照】若你修改的是 Blender 界面里未保存的场景材质、灯光、相机或 Render 属性，请先另存 .blend 副本；后台加载旧 .blend 不会带入未保存的 UI 场景状态。\n"
       "【证据】Eric I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/render-10frames-after-settings-20261122/receipt.json 与 comparison_receipt.json。",
       0,5270,1960,315))
    expected_ids={x["id"] for x in ops}
    missing=[x for x in ops if x["id"] not in original_ids]
    if missing:
        getstate()
        result=call("canvas_apply_ops",{"ops":missing+[{"type":"set_viewport","viewport":{"x":24,"y":-1050,"k":0.46}}]})
        print("APPLIED",len(missing),"nodes",str(result)[:200],flush=True)
    after=getstate()
    final={n["id"]:n for n in (after.get("nodes") or [])}
    assert expected_ids.issubset(final), "Missing newly published nodes"
    assert original_ids.issubset(final),"Existing WAR116 nodes missing"
    assert sum(1 for n in final.values() if n["id"].startswith("war116-10frame-"))==14
    out={"at":time.time(),"projectId":PROJECT,"url":"http://canvas.localhost/canvas/"+PROJECT,
         "previousNodeCount":len(original_ids),"nodeCount":len(final),
         "addedNodeIds":[x["id"] for x in missing],"publishedIds":sorted(expected_ids),
         "pixelChangeCount":0,"status":"PASS_READBACK"}
    (DOC/"canvas_10frame_receipt.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("WAR116_10_CANVAS_PASS",json.dumps(out,ensure_ascii=False),flush=True)
if __name__=="__main__":main()
