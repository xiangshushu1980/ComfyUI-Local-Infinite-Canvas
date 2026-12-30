"""Publish S8 same-camera evidence, append-only, to WAR-101 existing canvas."""
import importlib.util, json, hashlib, time
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
src=ROOT/"docs/validation/WAR-101/canvas-presentation-20261120/publish.py"
spec=importlib.util.spec_from_file_location("war101_canvas_publish",src)
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
assert m.PROJECT=="coD6mFizSohl4Bl0sx_mm"
res=json.loads((HERE/"result.json").read_text())
assert res["status"]=="SAME_CAMERA_COMPARISON_PASS" and res["sameCameraForAllThree"]
before=m.state()
assert before["projectId"]==m.PROJECT
assert len(before["nodes"])==20 and len(before["connections"])==16
ids=["war101-20261120-s8-original","war101-20261120-s8-exact",
     "war101-20261120-s8-decimated","war101-20261120-s8-note"]
assert not set(ids).intersection({n["id"] for n in before["nodes"]})
note="""# WAR-101 · S8 同视角严格对照
**结论：关掉减面并未明显改善几何失真；主要缺陷在源 DA3 单视角可见表面。**

三幅图均为 Blender 5.2.3 真渲染，同一正交斜上方相机
CAM_SIDE_GEOMETRY_AUDIT，参数与画面尺寸完全一致；不重新运行 DA3 / YOLO。
- **A｜完整 DA3 原生可见表面**：257,148 面，**包含背景/墙/未归属区域**。
- **B｜YOLO 选中三椅一桌，原位未减面**：96,862 面，完全来自 A 的原顶点/原三角面，非重建。
- **C｜同样四个对象，减面约 75%**：24,213 面。
B、C 的结构基本一致，椅背横梁粘连/扭曲、斜视桌面和椅腿破损都保留；减面仅造成少量局部表面差异，不是主要问题。
独立对象面心到减面表面平均距离（DA3 相对单位）：
前右椅 0.0000639；前左椅 0.0000665；左后椅 0.000184；桌 0.0000269。
这些是 **B 与 C 的内部变化量**，不是 3D 真值误差、真实尺度或原图还原准确率。

**重要限制**：A 包含背景，B/C 仅显示 4 个对象，所以 A 的遮挡轮廓不可直接与 B/C 当作相同对象比较。单图 DA3 的背侧和遮挡表面没有恢复保证。YOLO 分件可编辑 PASS，但形态完整/游戏资产 FAIL-TO-PROVE。

**建议**：停止调减面比例；保留 DA3 相对空间坐标和 Mask 作锚点，下一步以规则椅子/桌子形态先验拟合干净低模，并检查同源相机轮廓和支撑关系。桌面小物品暂不纳入此判断。

**本地权威证据**：
docs/validation/WAR-101/da3-yolo-mesh-samecamera-audit-20261120/
result.json / same_camera_render_v2.py / blender-run-v2.log / 3 × PNG / audit .blend。
"""
def save(n,obj):
  p=HERE/n
  assert not p.exists(),"No overwrite "+str(p)
  p.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+"\n")
save("canvas-publish-intent.json",{"status":"BEFORE_WRITE","project":m.PROJECT,
 "previous":{"nodes":20,"connections":16},"newIDs":ids,
 "sameCamera":res["camera"],"noteSHA":hashlib.sha256(note.encode()).hexdigest(),
 "renderHashes":{k:v["sha256"] for k,v in res["renderings"].items()},"utc":m.now()})
ops=[
 m.image_node(ids[0],"S8/A｜DA3 原始可见网格（含背景）",HERE/"01_all_DA3_original_v2.png",13800,0,"S8_original"),
 m.image_node(ids[1],"S8/B｜同机位三椅一桌未减面",HERE/"02_YOLO_exact_unreduced_v2.png",13800,690,"S8_exact"),
 m.image_node(ids[2],"S8/C｜同机位减少75%面",HERE/"03_YOLO_decimated_75pct_v2.png",14850,0,"S8_decimated"),
 m.markdown(ids[3],"S8｜减面不是椅子畸变主因",note,15900,1160),
 {"type":"update_node","id":ids[3],"patch":{"type":"markdown:doc"}},
 {"type":"connect_nodes","fromNodeId":"war101-20261120-yolo-note","toNodeId":ids[0]},
 {"type":"connect_nodes","fromNodeId":ids[0],"toNodeId":ids[1]},
 {"type":"connect_nodes","fromNodeId":ids[1],"toNodeId":ids[2]},
 {"type":"connect_nodes","fromNodeId":ids[2],"toNodeId":ids[3]}
]
start=time.perf_counter()
m.api("canvas_apply_ops",{"ops":ops})
after=m.state()
assert after["projectId"]==m.PROJECT
assert len(after["nodes"])==24 and len(after["connections"])==20
assert all(i in {n["id"] for n in after["nodes"]} for i in ids)
assert next(n for n in after["nodes"] if n["id"]==ids[3])["type"]=="markdown:doc"
save("canvas-publish-receipt.json",{"status":"PUBLISHED_AND_READ_BACK",
 "project":m.PROJECT,"nodes":24,"connections":20,"ids":ids,
 "timeSec":round(time.perf_counter()-start,2),"utc":m.now()})
print("WAR101_S8_PUBLISHED_AND_READ_BACK",24,20,flush=True)
