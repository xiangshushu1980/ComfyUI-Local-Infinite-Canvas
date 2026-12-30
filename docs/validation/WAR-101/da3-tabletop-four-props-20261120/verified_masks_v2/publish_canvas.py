"""WAR101 S10: publish verified 4-tabletop-props evidence to existing isolated Canvas.
No overwrite, exact project and node count assertions, API readback required.
"""
from pathlib import Path
import importlib.util,json,hashlib,time
H=Path(__file__).resolve().parent
P=H.parents[1]/"canvas-presentation-20261120"/"publish.py"
sp=importlib.util.spec_from_file_location("pub",P)
m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
assert m.PROJECT=="coD6mFizSohl4Bl0sx_mm"
inspect=json.loads((H/"inspect-result.json").read_text())
pars=json.loads((H/"compare-result.json").read_text())
eval=json.loads((H/"evaluation.json").read_text())
blender=json.loads((H/"blender-result.json").read_text())
audit=json.loads((H/"reopen-result.json").read_text())
assert blender["status"]=="BLENDER_FOUR_PROPS_PASS"
assert audit["status"]=="REOPEN_PASS"
assert eval["status"]=="S10_VISUAL_DIAGNOSTIC_COMPLETE"
status=m.state()
assert status.get("projectId")==m.PROJECT
assert len(status["nodes"])==30 and len(status["connections"])==26
prefix="war101-20261120-s10-"
ids=[prefix+x for x in ("annotated","AB-overlay","A-source","B-source","A-side","B-side","conclusion")]
assert set(ids).isdisjoint({n["id"] for n in status["nodes"]})
def val(mode,k):return eval["objects"][mode][k]["pseudoIoUAgainstManualMask"]
def delta(k):return val("B_plus_DA3",k)-val("A_2D_on_table",k)
table=inspect["tablePlane"]
note=f"""# WAR-101｜S10 桌面四物件 A/B｜只读复用现成 DA3
**物件：红餐巾、白盘、叉子、玻璃杯。** 以前 YOLO11m 已识别叉子（置信 0.935）与杯子（0.901）；盘子和餐巾不在保留检测结果中。本轮为保证四项可比，**四者均采用手工校对轮廓**（杯/叉以原 YOLO 框确认目标），**不是四个自动 YOLO 实例 Mask**。初版盘/餐巾标注偏低，已留失败记录；以下只用修正 v2。
A/B 均沿用同一个 DA3 自洽原相机和一张由 DA3 估计的桌面平面；因此 **A 不是完全无 DA3**。
- **A：** 用图片轮廓反投影到同一个桌面；盘/餐巾/叉的厚度采用极薄常规假定，杯高由图像上下边缘拟合。
- **B：** 保持 A 的**XY 位置、朝向、宽深和相机不变**，仅将物体的垂直高度替换成该物体 DA3 表面采样的 P90 高度。比较的是「额外使用 DA3 物体高度」是否改善，**本轮不独立检验 DA3 对 XY/朝向的改善**。

## 桌面空间信息
DA3 原生 GLB 已有 257,148 三角面。本轮在桌面候选 {table["samples"]:,} 个三角面中心中，{table["inliers"]:,} 个进入固定相对阈值 {table["thresholdRelative"]:.3f} 的平面内点集；桌面法线与之前地面法线点积 **{table["dotFloorNormal"]:.4f}**。
这说明可从现有 DA3 识别大致桌面平面，但不是米制真实几何标定。

## 结果（同源相机，白模 vs 手工轮廓）
| 物件 | A 近似轮廓 IoU | B 近似轮廓 IoU | B-A | DA3 表面 P90 高于桌面 |
| --- | ---: | ---: | ---: | ---: |
| 餐巾 | {val("A_2D_on_table","napkin"):.3f} | {val("B_plus_DA3","napkin"):.3f} | {delta("napkin"):+.3f} | {pars["objects"]["napkin"]["poses"]["B_plus_DA3"]["heightDA3Relative"]:.4f} |
| 盘子 | {val("A_2D_on_table","plate"):.3f} | {val("B_plus_DA3","plate"):.3f} | {delta("plate"):+.3f} | {pars["objects"]["plate"]["poses"]["B_plus_DA3"]["heightDA3Relative"]:.4f} |
| 叉子 | {val("A_2D_on_table","fork"):.3f} | {val("B_plus_DA3","fork"):.3f} | {delta("fork"):+.3f} | {pars["objects"]["fork"]["poses"]["B_plus_DA3"]["heightDA3Relative"]:.4f} |
| 杯子 | {val("A_2D_on_table","cup"):.3f} | {val("B_plus_DA3","cup"):.3f} | {delta("cup"):+.3f} | {pars["objects"]["cup"]["poses"]["B_plus_DA3"]["heightDA3Relative"]:.4f} |

杯子从图片推断高度 {pars["objects"]["cup"]["poses"]["A_2D_on_table"]["heightDA3Relative"]:.4f}，DA3 表面 P90 {pars["objects"]["cup"]["poses"]["B_plus_DA3"]["heightDA3Relative"]:.4f}（**都不是米**）。投影杯顶与人工像素位置偏差：A {eval["cupTopPixelResidualA"]:.1f}px，B {eval["cupTopPixelResidualB"]:.1f}px。

**结论：** DA3 能提供桌面平面与「杯子明显高于桌面」的空间层次线索；但其单体表面 P90 不能简单当作真实高度，四个 B 的原视角轮廓均未改善。所有 IoU 均对照粗人工轮廓 + 既定简单资产几何，非独立 GT，更不是完整物体 3D 精度。图形仅是简化 Blender 白模，不是生成模型。建议后续将 DA3 用于桌面/地面支撑和粗前后层次，而非直接决定对象高度。

Blender 5.2.3 白模两个版本每组 4 个可编辑 Mesh、同一源相机和斜视相机；**新进程重开 PASS**。S10 未重跑 DA3、YOLO、GPU、云端；没更改 WAR-96 或生产代码。所有原始证据和失败初版留在 Eric：
`docs/validation/WAR-101/da3-tabletop-four-props-20261120/verified_masks_v2/`
"""
def save(path,obj):
 f=H/path
 assert not f.exists()
 f.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+"\n")
items=[
 ("四物件｜手工核对轮廓（杯叉由 YOLO 定位）","four_proposals_overlay.png",21200,0,"S10_masks"),
 ("四物件｜A/B 原图投影对照","four_props_AB_source_contact_sheet.png",21200,690,"S10_original_AB"),
 ("A｜图片轮廓+同一桌面","A_2D_on_table_source.png",22250,0,"S10_A_original"),
 ("B｜再加 DA3 高度","B_plus_DA3_source.png",22250,690,"S10_B_original"),
 ("A｜同机位 Blender 斜视","A_2D_on_table_side.png",23300,0,"S10_A_side"),
 ("B｜同机位 Blender 斜视","B_plus_DA3_side.png",23300,690,"S10_B_side")]
save("canvas-publish-intent.json",{
  "status":"BEFORE_WRITE","projectId":m.PROJECT,"beforeNodes":30,"beforeConnections":26,
  "newIDs":ids,"pictureHashes":{fn:m.sha(H/fn) for _,fn,*_ in items},
  "blenderSHA":audit["sourceSHA256"],"utc":m.now()})
ops=[m.image_node(ids[i],title,H/fname,x,y,kind) for i,(title,fname,x,y,kind) in enumerate(items)]
ops.extend([m.markdown(ids[6],"S10｜四件桌面道具：DA3 深度值不宜直接作为高度",note,24350,1500),
  {"type":"update_node","id":ids[6],"patch":{"type":"markdown:doc"}}])
link_from=["war101-20261120-s9-note",*ids[:6]]
ops.extend({"type":"connect_nodes","fromNodeId":a,"toNodeId":b} for a,b in zip(link_from,ids))
t=time.perf_counter();m.api("canvas_apply_ops",{"ops":ops})
after=m.state()
assert after["projectId"]==m.PROJECT
assert len(after["nodes"])==37 and len(after["connections"])==33
assert set(ids)<={n["id"] for n in after["nodes"]}
assert next(n for n in after["nodes"] if n["id"]==ids[-1])["type"]=="markdown:doc"
save("canvas-publish-receipt.json",{"status":"PUBLISHED_AND_READ_BACK","projectId":m.PROJECT,
 "nodes":37,"connections":33,"ids":ids,"seconds":round(time.perf_counter()-t,3),"utc":m.now()})
print("WAR101_S10_CANVAS_PUBLISHED_AND_READ_BACK 37 nodes 33 connections",flush=True)
