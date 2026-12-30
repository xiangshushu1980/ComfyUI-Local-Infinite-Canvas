"""Publish existing Blender 5.3 native Gaussian renders to the currently connected Canvas Lab project.

Uses Canvas Agent formal API; independent WAR-104 section in current canvas.
Source PNG and .blend remain preserved in experiment evidence directory and I: drive.
"""
import base64, hashlib, io, json, time
from pathlib import Path
import requests
from PIL import Image

HERE=Path(__file__).resolve().parent
PROJECT="coD6mFizSohl4Bl0sx_mm"
IDS={
 "header":"war104-20261120-blender53-gs-header",
 "camera1":"war104-20261120-blender53-gs-yard-original",
 "camera2":"war104-20261120-blender53-gs-yard-side",
 "summary":"war104-20261120-blender53-gs-summary",
}
config=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
session=requests.Session()
session.headers.update({"x-canvas-agent-token":config["token"]})
url=config["url"].rstrip("/")
def api(name,payload):
    res=session.post(url+"/api/tools",json={"name":name,"input":payload},timeout=90)
    res.raise_for_status()
    d=res.json()
    if not d.get("ok"): raise RuntimeError(str(d.get("error"))[:400])
    return d.get("result") or {}
def get_state():
    state=api("canvas_get_state",{})
    assert state["projectId"]==PROJECT, "Wrong canvas project"
    return state
def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def text_node(node_id,title,body,x,y,width,height):
    return {"type":"add_node","nodeType":"text","id":node_id,
            "title":title,"x":x,"y":y,"width":width,"height":height,
            "metadata":{"content":body,"fontSize":18,"status":"success",
                        "issueId":"WAR-104","stageId":"Blender53_Gaussian_Native"}}
def image_node(node_id,title,path,x,y):
    pic=Image.open(path).convert("RGB")
    assert pic.size==(960,540), pic.size
    buf=io.BytesIO();pic.save(buf,"JPEG",quality=93,optimize=True,subsampling=0)
    preview=buf.getvalue()
    print("PREVIEW",title,"bytes",len(preview),"PNGbytes",path.stat().st_size,flush=True)
    return {"type":"add_node","nodeType":"image","id":node_id,"title":title,
            "x":x,"y":y,"width":1350,"height":760,
            "metadata":{"content":"data:image/jpeg;base64,"+base64.b64encode(preview).decode(),
                        "mimeType":"image/jpeg","naturalWidth":pic.width,"naturalHeight":pic.height,
                        "status":"success","issueId":"WAR-104",
                        "sourcePath":str(path),"sourceSha256":sha(path),
                        "previewSha256":hashlib.sha256(preview).hexdigest(),
                        "renderer":"Blender 5.3.0 native Gaussian Splat, EEVEE"}}
def main():
    before=get_state()
    existing={n["id"] for n in before["nodes"]}
    assert not any(i in existing for i in IDS.values()), "Already published: do not duplicate"
    assert len(before["nodes"])>=42
    assert before.get("hasCanvas") and before.get("clientId"),"No connected canvas"
    header = """# WAR-104｜Blender 5.3 原生高斯泼溅｜真实渲染效果

**正式版 Blender 5.3.0 + 内置 PLY 导入 + EEVEE 渲染（不使用 KIRI 插件）。**
2026-11-20 / Eric ｜测试场景：原庭院 scene.ply，1,801,850 个 Gaussian。

两张图为**同一个高斯场景的真实 Blender 原生渲染**，分别使用旧庭院实验的两个机位。点击图片放大看竹篱、石桥、植被、屋檐等区域。"""
    summary = """## 测试记录（WAR-104 · 已完成）
| 项目 | 第一张：原庭院机位 | 第二张：侧移机位 |
| --- | --- | --- |
| 相机位置 (XYZ) | (2,-2,1.65) | (2.5,-2.8,1.8) |
| 目标位置 (XYZ) | (-3,1.5,0) | (-3,1.5,0) |
| 焦距 | 28mm | 26mm |
| 渲染分辨率 | 960×540 | 960×540 |
| EEVEE 渲染时间 | **1.074秒** | **0.457秒** |

- **无 KIRI**：原生 POINTCLOUD，包含位置、radiance、scale、rotation；导入 1,801,850 Gaussian 约 0.16–0.31 秒。
- 原生高斯与普通 Blender Mesh 同场景渲染成功；场景保存、在新进程重开成功。
- 图像显示旧输入的天空缺失/扫描异常，与自动生成完整 Mesh、Game-ready 不等价。
- **原始 PNG、源码、SHA、执行日志**：Eric `docs/validation/blender53-gaussian-native-20261120/`
- **可打开 .blend**：`I:\\BlenderAssets\\Incoming\\blender53-native-gaussian-20261120\\native_gaussian_yard_camera.blend`
- **Linear**：WAR-104 (Done)。未升级默认 Blender MCP 5.2.3。
"""
    ops=[
      text_node(IDS["header"],"WAR-104｜原生 Gaussian Splat 对照",header,41200,-300,2770,370),
      image_node(IDS["camera1"],"Blender 5.3｜机位 A：庭院原机位",HERE/"yard_cam_original.png",41200,170),
      image_node(IDS["camera2"],"Blender 5.3｜机位 B：侧移视角",HERE/"yard_cam_side.png",42620,170),
      text_node(IDS["summary"],"WAR-104｜机位、耗时与结论",summary,41200,1000,2770,850),
      {"type":"update_node","id":IDS["header"],"patch":{"type":"markdown:doc"}},
      {"type":"update_node","id":IDS["summary"],"patch":{"type":"markdown:doc"}},
      {"type":"connect_nodes","fromNodeId":IDS["header"],"toNodeId":IDS["camera1"]},
      {"type":"connect_nodes","fromNodeId":IDS["camera1"],"toNodeId":IDS["camera2"]},
      {"type":"connect_nodes","fromNodeId":IDS["camera2"],"toNodeId":IDS["summary"]},
      {"type":"set_viewport","viewport":{"x":-20550,"y":190,"k":0.5}},
      {"type":"select_nodes","ids":[IDS["camera1"]]},
    ]
    intent={"status":"before_publish","expectedProject":PROJECT,
           "beforeNodes":len(before["nodes"]),
           "beforeConnections":len(before["connections"]),
           "newIds":IDS,"sourceSHA":[sha(HERE/"yard_cam_original.png"),sha(HERE/"yard_cam_side.png")]}
    (HERE/"canvas-intent.json").write_text(json.dumps(intent,ensure_ascii=False,indent=2)+"\n")
    t=time.perf_counter()
    result=api("canvas_apply_ops",{"ops":ops})
    print("API_APPLY",str(result)[:500],flush=True)
    after=get_state()
    expected=set(IDS.values())
    actual={n["id"] for n in after["nodes"]}
    assert expected<=actual, "Some nodes missing after published"
    assert len(after["nodes"])==len(before["nodes"])+4
    assert len(after["connections"])>=len(before["connections"])+3
    for label in ["camera1","camera2"]:
        n=next(n for n in after["nodes"] if n["id"]==IDS[label])
        assert n["type"]=="image" and str(n.get("metadata",{}).get("content","")).startswith("data:image/")
    receipt={"status":"published_and_read_back","projectId":after["projectId"],
             "nodeCountBefore":len(before["nodes"]),"nodeCountAfter":len(after["nodes"]),
             "connectionsBefore":len(before["connections"]),
             "connectionsAfter":len(after["connections"]),
             "newIds":IDS,"viewport":after["viewport"],"timeSeconds":round(time.perf_counter()-t,3)}
    (HERE/"canvas-receipt.json").write_text(json.dumps(receipt,indent=2,ensure_ascii=False)+"\n")
    print("PUBLISHED_OK",json.dumps(receipt,ensure_ascii=False),flush=True)
if __name__=="__main__":main()
