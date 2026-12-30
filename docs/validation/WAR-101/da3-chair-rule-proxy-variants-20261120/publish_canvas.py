"""S12 official Canvas Agent API publish, same WAR-101 canvas and readback."""
from pathlib import Path
import json,hashlib,importlib.util,time
H=Path(__file__).resolve().parent
source=H.parent/"canvas-presentation-20261120/publish.py"
sp=importlib.util.spec_from_file_location("war101pub",source)
m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
assert m.PROJECT=="coD6mFizSohl4Bl0sx_mm"
a=m.state()
assert (len(a["nodes"]),len(a["connections"]))==(39,35),(len(a["nodes"]),len(a["connections"]))
J=json.loads((H/"blender-result.json").read_text())
R=json.loads((H/"reopen-result.json").read_text())
assert R["status"]=="REOPEN_PASS" and J["status"]=="BLENDER_FOUR_CLEAN_PROXY_CANDIDATES_PASS"
prefix="war101-20261120-s12-"
ids=[prefix+"original",prefix+"side",prefix+"conclusion"]
assert set(ids).isdisjoint({n["id"] for n in a["nodes"]})
note="""# WAR-101｜S12 规则化完整椅子白模｜四组同机位 Blender 实拍

**与 S7 破损 DA3 可见面不同：** 本轮用同一套手工结构先验建立每椅 12 个封闭可编辑部件（座面、4 腿、2 椅背立柱、2 横梁、3 竖条）；共 4 个独立候选 Collection、48 个 Mesh。已真实使用 Blender Workbench 从**同一源相机与同一斜视相机**分别渲染 8 张图并合为两张对照；新 Blender 进程重开工程 **PASS**。所有部件都是规则盒状 Mesh，非生成的真实几何，也不是自动完成的 Game-ready 资产。

**参数来源：** A 使用 YOLO 可见轮廓拟合（仍依赖同一 DA3 相机/地面）；B 再加全部 3 个 DA3 椅背近似锚点；C 用横梁+左立柱；D 用横梁+右立柱。原图只可见部分结构，隐藏面由相同椅子先验假定。

| 版本 | 可见 YOLO 轮廓 IoU | yaw | 解释 |
| --- | ---: | ---: | --- |
| A | 0.835 | −45.9° | 以原图轮廓为主 |
| B | 0.814 | −44.5° | 三个 DA3 锚点 |
| C | 0.822 | −44.8° | 两锚点候选，邻近 B |
| D | 0.807 | **−79.3°** | 两锚点候选，姿态发生跃迁 |

**关键判断：** 规则化白模能够替换破损薄片，让椅背/座面/椅腿成为可编辑的完整部件；但其 3D 结构与绝对尺寸仍来自先验，而非 DA3 实测。现有 DA3 高置信支撑平面/局部空间约束有用，少量手选点不足以保证 yaw 唯一正确。以上 IoU 只是与同源 YOLO 可见 Mask 的内部比较，不是独立真实 3D 精度。

画面说明：两张大图都是真实 Blender Workbench 渲染拼接，**不是 CPU 点云示意**。每个版本一张源相机图、一张统一斜视图；原图轮廓叠图仍可参考前面的 S11 节点。

权威证据：Eric `docs/validation/WAR-101/da3-chair-rule-proxy-variants-20261120/README.md`，Blender `WAR101_S12_four_full_proxy_candidates.blend`。保留所有参数/脚本/SHA；不重跑 DA3/YOLO、不使用 GPU/云端、不改 WAR-96 和生产代码。
"""
data={"status":"BEFORE_WRITE","projectId":m.PROJECT,"beforeNodes":39,"beforeConnections":35,"newIds":ids,"blenderSha256":J["blendSHA256"],"sourceImages":{n:m.sha(H/n) for n in ["four_candidates_original_actual_blender.png","four_candidates_side_actual_blender.png"]}}
p=H/"canvas-publish-intent.json";assert not p.exists();p.write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n")
ops=[m.image_node(ids[0],"S12｜四把椅子候选：同源相机 Blender 真实渲染",H/"four_candidates_original_actual_blender.png",27700,0,"S12_ORIGINAL"),
     m.image_node(ids[1],"S12｜相同斜视机位：四组完整椅子白模",H/"four_candidates_side_actual_blender.png",27700,690,"S12_SIDE"),
     m.markdown(ids[2],"S12｜深度约束 + 结构先验的真实 Blender 对照",note,28750,1500),
     {"type":"update_node","id":ids[2],"patch":{"type":"markdown:doc"}},
     {"type":"connect_nodes","fromNodeId":"war101-20261120-s11-conclusion","toNodeId":ids[0]},
     {"type":"connect_nodes","fromNodeId":ids[0],"toNodeId":ids[1]},
     {"type":"connect_nodes","fromNodeId":ids[1],"toNodeId":ids[2]}]
t=time.perf_counter();m.api("canvas_apply_ops",{"ops":ops})
s=m.state()
assert (len(s["nodes"]),len(s["connections"]))==(42,38)
assert set(ids)<={n["id"] for n in s["nodes"]}
r={"status":"PUBLISHED_AND_READ_BACK","projectId":m.PROJECT,"nodes":42,"connections":38,"ids":ids,"elapsedSeconds":round(time.perf_counter()-t,3)}
f=H/"canvas-publish-receipt.json";assert not f.exists();f.write_text(json.dumps(r,indent=2)+"\n")
print("WAR101_S12_CANVAS_PUBLISHED_42_NODES_38_CONNECTIONS",flush=True)
