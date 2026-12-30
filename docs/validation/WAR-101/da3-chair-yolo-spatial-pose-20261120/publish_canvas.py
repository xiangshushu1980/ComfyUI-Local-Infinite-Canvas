"""WAR-101 S9 append-only Canvas publication. Existing research project, no DA3 rerun."""
from pathlib import Path
import importlib.util, json, hashlib, time
H=Path(__file__).resolve().parent
base=H.parent/"canvas-presentation-20261120"/"publish.py"
sp=importlib.util.spec_from_file_location("war101_pub",base);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
assert m.PROJECT=="coD6mFizSohl4Bl0sx_mm"
R=json.loads((H/"result.json").read_text());B=json.loads((H/"blender-result.json").read_text())
assert R["status"]=="SINGLE_CHAIR_MASK_VS_MASK_PLUS_DA3_FIT" and B["status"]=="BLENDER_CLEAN_PROXY_PASS"
before=m.state()
assert before["projectId"]==m.PROJECT
nodes=before["nodes"];links=before["connections"]
assert len(nodes)==24 and len(links)==20
ids=["war101-20261120-s9-overlay","war101-20261120-s9-a-original",
     "war101-20261120-s9-b-original","war101-20261120-s9-a-side",
     "war101-20261120-s9-b-side","war101-20261120-s9-note"]
assert set(ids).isdisjoint({n["id"] for n in nodes})
a=R["fits"]["A_mask_only"];b=R["fits"]["B_mask_plus_DA3"]
note=f"""# WAR-101 · S9 只用 YOLO vs 增加 DA3 空间锚点
这次在 Eric 实际运行了 **CPU 参数搜索和 Blender 5.2.3 参数化白模渲染**，复用冻结 Qwen 原图、DA3 几何、YOLO11m 前左椅 Mask、既有地面平面和椅背局部锚点。**没有重新进行 DA3 / YOLO / GPU / 云推理**。

## 对照条件
A 仅用 YOLO 可见轮廓 + 同一 DA3 自洽相机/地面坐标；B 用相同条件，另外对 DA3 前左椅 3 个局部背部锚点增加软约束。两者使用同一个预先规定的 12 部件完整椅子简模（座面、椅腿、椅背柱/横梁/竖条），不是从破碎 Mesh 补洞。都在 DA3 **相对空间单位**，并无真实米制标定。

| 度量 | A 轮廓 | B 轮廓+DA3 |
| --- | ---: | ---: |
| YOLO 可见区域 IoU | {a["YOLOVisibleMaskIoU"]:.3f} | {b["YOLOVisibleMaskIoU"]:.3f} |
| 同一 3 个 DA3 局部锚点 RMSE（相对单位） | {a["DA3AnchorRMSERelativeUnits"]:.4f} | {b["DA3AnchorRMSERelativeUnits"]:.4f} |
| DA3 相对地面朝向 yaw | {a["pose"]["yawDeg"]:.1f}° | {b["pose"]["yawDeg"]:.1f}° |
| 假定简模高度 ×相对尺度 | {a["pose"]["chairDimensionsAssumed"][2]:.3f} | {b["pose"]["chairDimensionsAssumed"][2]:.3f} |

**实测结论：增加 DA3 锚点使位置/比例向 DA3 预测靠近，但可见轮廓 IoU 下降约 {a["YOLOVisibleMaskIoU"]-b["YOLOVisibleMaskIoU"]:.3f}。不能凭锚点自身误差降低证明更接近真实三维位置。** 源图并无真实 3D 位置/尺寸/背面 GT。即便 A 拟合度较高，也不意味着真实朝向可唯一恢复。

## 图片
1. A/B 原图 Mask 叠加；黄色 = YOLO 轮廓，青色 A / 紫红色 B = 参数化简模投影。
2. 两幅 Blender 同源相机白模（A、B）。
3. 两幅 Blender 同斜视相机白模（A、B），均为**完整参数化白模**，与 S8 的破碎 DA3 Mesh 不是一种几何。

下一阶段若继续，应在有独立结构/遮挡/地面约束后做同机位 A/B，并检查可见轮廓与第三方三维真值；仅让 DA3 约束权重变大不构成进步。

权威本地资料：docs/validation/WAR-101/da3-chair-yolo-spatial-pose-20261120/ ；含 fit.py, result.json, build_blender.py, blender-result.json, 可编辑 .blend 和所有原图/侧图。
"""
def save(name,obj):
    f=H/name
    assert not f.exists(),"refuse overwrite "+str(f)
    f.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+"\n")
pic=[
("A/B｜前左椅 YOLO 轮廓与白模叠加","A_vs_B_original_camera.png",16900,0,"S9_overlay"),
("A｜仅 YOLO 同源机位白模","A_mask_only_original_blender.png",18000,0,"S9_A_original"),
("B｜YOLO + DA3 同源机位白模","B_mask_plus_DA3_original_blender.png",18000,690,"S9_B_original"),
("A｜仅 YOLO 同斜视完整白模","A_mask_only_side_blender.png",19000,0,"S9_A_side"),
("B｜YOLO + DA3 同斜视完整白模","B_mask_plus_DA3_side_blender.png",19000,690,"S9_B_side")
]
save("canvas-publish-intent.json",{"status":"BEFORE_WRITE","projectId":m.PROJECT,
    "beforeNodes":24,"beforeConnections":20,"newIDs":ids,"utc":m.now(),
    "fileHashes":{fname:m.sha(H/fname) for _,fname,*_ in pic}})
ops=[m.image_node(ids[i],title,H/file,x,y,stage) for i,(title,file,x,y,stage) in enumerate(pic)]
ops.extend([m.markdown(ids[5],"S9｜单椅 A/B：DA3 锚点未证明改善真实位置",note,20000,1450),
            {"type":"update_node","id":ids[5],"patch":{"type":"markdown:doc"}}])
links_from=["war101-20261120-s8-note",*ids[:5]]
ops.extend({"type":"connect_nodes","fromNodeId":a,"toNodeId":b} for a,b in zip(links_from,ids))
t=time.perf_counter()
m.api("canvas_apply_ops",{"ops":ops})
after=m.state()
assert after["projectId"]==m.PROJECT
assert len(after["nodes"])==30 and len(after["connections"])==26
assert set(ids)<={n["id"] for n in after["nodes"]}
assert next(n for n in after["nodes"] if n["id"]==ids[5])["type"]=="markdown:doc"
save("canvas-publish-receipt.json",{"status":"PUBLISHED_AND_READ_BACK","projectId":m.PROJECT,
    "nodeCount":30,"connectionCount":26,"ids":ids,"seconds":round(time.perf_counter()-t,2),"utc":m.now()})
print("WAR101_S9_PUBLISHED_AND_READ_BACK 30 nodes 26 connections",flush=True)
