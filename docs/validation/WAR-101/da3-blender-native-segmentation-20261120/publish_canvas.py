"""Publish CPU proof and Blender audit to the existing isolated WAR-101 Canvas project."""
import importlib.util,hashlib,json,time
from pathlib import Path
H=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("war101pub",H.parent/"canvas-presentation-20261120/publish.py")
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
report=json.loads((H/"result-v2.json").read_text())
audit=json.loads((H/"reopen-audit.json").read_text())
assert audit["status"]=="REOPEN_PASS" and report["sameSourceCameraProjectionMeanErrorPx"]<1
prefix="war101-20261120-blender"
old=m.state()
assert old["projectId"]==m.PROJECT and len(old["nodes"])==12 and len(old["connections"])==8
newIDs=[prefix+"-uv",prefix+"-oblique",prefix+"-note"]
assert all(n["id"] not in newIDs for n in old["nodes"])
note="""# WAR-101 · S6 DA3 原位 Mesh → Blender｜实测

**状态：原位可编辑 Mesh / 简化通过；自动完整对象分割没有通过。**

## 本次实际执行
- 冻结 012 DA3 surface.glb：**132,307 顶点 / 257,148 三角面**，没有重做 DA3/Qwen/H3。
- 在 Blender 5.2.3 以固定基变换导入 DA3 自身坐标：**Blender (X,Y,Z) = DA3 (x,-z,y)**。没有给任何拆分对象补位置、旋转或缩放。完整原始表面留在只读对照集合。
- **人工已有多边形区**按 UV 三角中心拆分，不是 SAM/CAST、不是自动语义实例分割：
  - 前左椅候选可见部分 **5,827 → 1,456 三角面（-75.0%）**；
  - 远左椅上半部候选 **2,425 → 605 三角面（-75.1%）**；
  - 地面人工种子 **9,243**，未归类表面 **239,653** 三角面仍保留。
- 独立对象在 Blender 修改网格可编辑，并且原/简化对象 Transform 完全相同。简化对采样表面点的平均距离约 **0.000096 / 0.000173 DA3 相对单位**（不代表真实米制、物体尺寸或贴图准确度）。
- DA3 原生 UV 与导入同源相机投影的内部平均误差 **0.22 像素**；**仅是同一资产内部自洽，不是与真实世界的配准结果**。
- 新进程重开 .blend：**PASS**（源面数、Mesh、Transform、相机与文件 SHA 核对）。

## 关键判断
**已证实：DA3 的 GLB 可在 Blender 中直接保留相对空间，拆成独立 Mesh 并简化；不必让 Agent 重新估计这批可见点的位置。**

**尚未证实：**桌椅自动完整实例分割、遮挡背面补全、干净的模型拓扑/贴图、原 014 白模房间坐标配准、游戏级资产。人工区域可能含非目标面；25% 保留比例只是可见局部网格简化，不是完整椅子压缩率。

图一是 CPU 绘制在原图上的原生 UV 标注；图二是 CPU 根据同一 GLB 点云做的斜视角观察，**不是 Blender 渲染截图**。

## Eric 权威证据
docs/validation/WAR-101/da3-blender-native-segmentation-20261120/
- DA3_visible_mesh_manual_parts_simplified_v2.blend
- result-v2.json / reopen-audit.json
- run_blender_v2.py / make_cpu_previews.py / publish_canvas.py
- proof-over-source.png / proof-oblique-3d.png

首次 Blender 相机矩阵未刷新导致错误检查值，保留 v1 失败记录，修正为 v2；不覆盖。下一步若要完整椅子，需真正可靠实例掩码和独立形状先验，而不是继续试同一组点云颜色/阈值。
"""
def save_unique(name,obj):
 p=H/name;assert not p.exists();p.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+"\n")
save_unique("canvas-publish-intent.json",{"canvas":m.PROJECT,"beforeNodes":12,"beforeEdges":8,
  "blenderSha":audit["sha256"],"noteSha256":hashlib.sha256(note.encode()).hexdigest(),"utc":m.now()})
ops=[
 m.image_node(newIDs[0],"S6/A｜DA3 原位 UV 可见区域",H/"proof-over-source.png",8700,0,"S6_Blender_native_UV"),
 m.image_node(newIDs[1],"S6/B｜DA3 斜视角点云（CPU）",H/"proof-oblique-3d.png",8700,660,"S6_Blender_native_3D"),
 m.markdown(newIDs[2],"S6｜Blender 原位拆分与简化",note,9750,1400),
 {"type":"update_node","id":newIDs[2],"patch":{"type":"markdown:doc"}},
 {"type":"connect_nodes","fromNodeId":m.PRE+"-depth-guided","toNodeId":newIDs[0]},
 {"type":"connect_nodes","fromNodeId":newIDs[0],"toNodeId":newIDs[1]},
 {"type":"connect_nodes","fromNodeId":newIDs[1],"toNodeId":newIDs[2]},
]
tic=time.perf_counter()
m.api("canvas_apply_ops",{"ops":ops})
after=m.state()
assert after["projectId"]==m.PROJECT
assert len(after["nodes"])==15 and len(after["connections"])==11
assert all(n in {x["id"] for x in after["nodes"]} for n in newIDs)
assert next(x for x in after["nodes"] if x["id"]==newIDs[2])["type"]=="markdown:doc"
save_unique("canvas-publish-receipt.json",{"status":"PUBLISHED_AND_READ_BACK","canvas":m.PROJECT,
 "afterNodes":15,"afterEdges":11,"newNodeIDs":newIDs,"elapsedSec":round(time.perf_counter()-tic,2),"utc":m.now()})
print("WAR101_CANVAS_S6_PASS",len(after["nodes"]),len(after["connections"]))
