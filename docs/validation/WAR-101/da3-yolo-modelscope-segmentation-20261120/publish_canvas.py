"""Publish WAR-101 YOLO/Blender S7 proof to existing isolated canvas, no project switch."""
import importlib.util,json,hashlib,time
from pathlib import Path
H=Path(__file__).resolve().parent;D=H/"yolo11m-seg"/"da3-mapping"
s=importlib.util.spec_from_file_location("pub",H.parent/"canvas-presentation-20261120"/"publish.py")
m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
r=json.loads((D/"result.json").read_text());audit=json.loads((D/"reopen-audit.json").read_text())
assert r["assignedTriangles"]==audit["instanceExactTriangles"]==96862 and audit["status"]=="REOPEN_PASS"
before=m.state();assert before["projectId"]==m.PROJECT
assert len(before["nodes"])==15 and len(before["connections"])==11
prefix="war101-20261120-yolo";ids=[prefix+s for s in ("-n","-m","-exact","-side","-note")]
assert set(ids).isdisjoint({n["id"] for n in before["nodes"]})
assert "war101-20261120-blender-note" in {n["id"] for n in before["nodes"]}
note="""# WAR-101 · S7 YOLO11 → DA3 UV → Blender 实测

**自动实例 Mask → 原位独立可见 Mesh 已验证；完整椅子低模和 Game-ready 尚未验证。**

## 模型、输入与计数
- 魔搭 ModelScope AI-ModelScope/YOLO11：yolo11n-seg.pt（6.2 MB）和 yolo11m-seg.pt（45.4 MB），两份 SHA-256 已校验。
- 复用 WAR-96 012 冻结原图 1024×576 与 DA3 surface.glb，132,307 顶点 / 257,148 三角面；不重复 DA3。
- YOLO11n CPU 约 2.71 秒，报告 6 个椅子候选 +1 桌，不能理解为原图真有六椅。
- YOLO11m CPU 约 2.57 秒，报告 4 个椅子候选 +1 桌。阈值 confidence>=0.60 后保留三椅 0.9667/0.9583/0.8922 与一桌 0.9492；低置信 0.3719 椅子候选排除，保留原始结果供复核。
- YOLO 基于 ComfyUI 已装 Ultralytics 依赖直接 CPU 执行，**没有提交 ComfyUI 队列、没有启动 GPU、没有新下载 DA3**。

## Blender 实测
- 直接用 DA3 GLB 的原生 UV，把 3 把椅子与桌子 Mask 映射到三角面：椅子 25,358 / 18,596 / 3,455 面，餐桌 49,453 面；总计 96,862 面，未归属 160,286 面保留。Mask 三角面冲突 0；这不意味着真实语义 GT 无误。
- 保留原始源 Mesh 和四组 EXACT，创建四组独立 DECIMATED 复制品：96,862 → 24,213 三角面（-75%）。共用固定坐标基，不改任意对象位置/旋转/缩放。
- Blender 5.2.3 真正渲染原相机与斜向视角；新进程重开 .blend：**REOPEN_PASS**。
- 侧面显示椅背薄片、边缘撕裂、缺失背面；**减面不等于补全**，不是完整低模或 game-ready 场景。
- 还没有与 WAR-96 014 Agent 白模做相机配准 / A-B，也没有建立真实米制。

## 画布阅读顺序
A：YOLO11n 候选误检/重复。
B：YOLO11m 三椅一桌高置信 Mask。
C：Blender 原相机下的原始可见 Mesh。
D：Blender 斜向减面后的缺失表面。

## Eric 唯一权威原始证据
docs/validation/WAR-101/da3-yolo-modelscope-segmentation-20261120/
脚本：yolo_cpu.py / map_mask_to_da3.py / build_blender.py / audit_reopen.py
数据：yolo11n-seg/result.json / yolo11m-seg/result.json / yolo11m-seg/da3-mapping/result.json
Blender：yolo11m-seg/da3-mapping/WAR101_YOLO11m_DA3_instances_visible_only.blend
还有 Blender 重开 audit、两张 Blender 渲染、Mask 叠图及 SHA 检查。

**下一关：基于分件的可见几何，局部补全并替换干净的低模代理；保持原投影和位姿，而非单纯减面。**
"""
def save(n,o):
 p=H/n;assert not p.exists();p.write_text(json.dumps(o,ensure_ascii=False,indent=2)+"\n")
save("canvas-publish-intent.json",{"project":m.PROJECT,"beforeNodes":15,"beforeConnections":11,
"newIDs":ids,"blendSha":audit["sha256"],"noteSha":hashlib.sha256(note.encode()).hexdigest(),"utc":m.now()})
ops=[
m.image_node(ids[0],"S7/A｜YOLO11n 六椅候选（含重复）",H/"yolo11n-seg"/"source-mask-overlay.png",10600,0,"S7_n_raw"),
m.image_node(ids[1],"S7/B｜YOLO11m 3椅1桌 Mask",D/"3chairs-1table-mask-overlay.png",10600,690,"S7_m_mask"),
m.image_node(ids[2],"S7/C｜Blender 原视角实例 Mesh",D/"blender-original-view-exact.png",11650,0,"S7_blender_exact"),
m.image_node(ids[3],"S7/D｜Blender 斜视简化 Mesh 缺面",D/"blender-oblique-decimated.png",11650,690,"S7_blender_oblique"),
m.markdown(ids[4],"S7｜分割→原位 Mesh 的验证结论",note,12700,1160),
{"type":"update_node","id":ids[4],"patch":{"type":"markdown:doc"}},
{"type":"connect_nodes","fromNodeId":"war101-20261120-blender-note","toNodeId":ids[0]},
{"type":"connect_nodes","fromNodeId":ids[0],"toNodeId":ids[1]},
{"type":"connect_nodes","fromNodeId":ids[1],"toNodeId":ids[2]},
{"type":"connect_nodes","fromNodeId":ids[2],"toNodeId":ids[3]},
{"type":"connect_nodes","fromNodeId":ids[3],"toNodeId":ids[4]},
]
t0=time.perf_counter();m.api("canvas_apply_ops",{"ops":ops});after=m.state()
assert after["projectId"]==m.PROJECT and len(after["nodes"])==20 and len(after["connections"])==16
assert set(ids)<={x["id"] for x in after["nodes"]}
assert next(x for x in after["nodes"] if x["id"]==ids[4])["type"]=="markdown:doc"
save("canvas-publish-receipt.json",{"status":"PUBLISHED_AND_READ_BACK","project":m.PROJECT,
"nodes":20,"connections":16,"ids":ids,"seconds":round(time.perf_counter()-t0,2),"utc":m.now()})
print("WAR101_S7_CANVAS_PASS",len(after["nodes"]),len(after["connections"]))
