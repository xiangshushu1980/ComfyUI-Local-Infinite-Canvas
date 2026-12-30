"""Publish S11 anchor-stability evidence to the existing WAR-101 canvas only."""
from pathlib import Path
import importlib.util,json,hashlib,time
H=Path(__file__).resolve().parent
P=H.parents[0]/"canvas-presentation-20261120"/"publish.py"
sp=importlib.util.spec_from_file_location("pub",P)
m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
assert m.PROJECT=="coD6mFizSohl4Bl0sx_mm"
s=m.state()
assert len(s["nodes"])==37 and len(s["connections"])==33,(len(s["nodes"]),len(s["connections"]))
prefix="war101-20261120-s11-"
ids=[prefix+"anchor-stability",prefix+"conclusion"]
assert set(ids).isdisjoint({n["id"] for n in s["nodes"]})
note="""# WAR-101｜S11：DA3 是否足以确定椅子姿态？

**诊断答案：还不稳定。** 这是对既有 S9 椅子白模的 DA3 锚点敏感性复查，不是新 3D 重建。所有试验使用同一冻结 Qwen 原图、YOLO 椅子可见 Mask、DA3 自洽相机和地面、同一规则化椅子先验；三点均为人工认定的 DA3 近似锚点（非独立真实 3D GT）。

- S9 只用轮廓 A：IoU 0.835，三个锚点 RMSE 0.0731，yaw -45.9°。
- S9 加三个 DA3 锚点 B：IoU 0.814，锚点 RMSE 0.0397，yaw -44.5°。
- S11 留一验证：分别只保留 2/3 椅背锚点，第三点不参与拟合。去掉横梁锚点 yaw -44.4°、去掉**左立柱** yaw **-79.3°**、去掉右立柱 yaw -44.8°。三组 yaw 相差最多约 35°；IoU 0.807–0.822。

**因此：** DA3 提供地面/桌面及可靠可见结构的局部空间信息，但目前无法独立给出完整椅子的可信根位置、米制大小和朝向。用作**软空间锚点**，并以 YOLO 可见轮廓 + 几何结构约束共同确定完整白模，保留不同可能解。这里的留一锚点仍同源 DA3，不能当独立真实精度验证。

青色半透明为规则白模投影，黄色是 YOLO 可见轮廓；这张五组叠图**不是 Blender 渲染**。上一轮真实 Blender 原相机/斜视图仍在 S9 节点。完整脚本、JSON 和限制：
`docs/validation/WAR-101/da3-chair-da3-anchor-holdout-20261120/README.md`
"""
def save(fn,obj):
 p=H/fn
 assert not p.exists()
 p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n")
save("canvas-publish-intent.json",{"status":"BEFORE_WRITE","projectId":m.PROJECT,"nodesBefore":37,"connectionsBefore":33,"ids":ids,"imageSHA256":m.sha(H/"comparison-five-variants.png"),"utc":m.now()})
ops=[m.image_node(ids[0],"S11｜五组椅子位姿叠图（锚点留一）",H/"comparison-five-variants.png",25500,0,"S11_LOO"),
     m.markdown(ids[1],"S11｜DA3 锚点敏感性结论",note,26550,1450),
     {"type":"update_node","id":ids[1],"patch":{"type":"markdown:doc"}},
     {"type":"connect_nodes","fromNodeId":"war101-20261120-s10-conclusion","toNodeId":ids[0]},
     {"type":"connect_nodes","fromNodeId":ids[0],"toNodeId":ids[1]}]
t=time.perf_counter()
m.api("canvas_apply_ops",{"ops":ops})
after=m.state()
assert len(after["nodes"])==39 and len(after["connections"])==35
assert set(ids)<={n["id"] for n in after["nodes"]}
save("canvas-publish-receipt.json",{"status":"PUBLISHED_AND_READ_BACK","projectId":m.PROJECT,"nodes":39,"connections":35,"ids":ids,"seconds":round(time.perf_counter()-t,2),"utc":m.now()})
print("WAR101_S11_PUBLISHED 39 nodes 35 connections",flush=True)
