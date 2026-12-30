# WAR-101 | S8 DA3 / YOLO exact / decimated 同机位几何审计（2026-11-20）

- 工作机器：Eric
- 状态：**SAME_CAMERA_COMPARISON_PASS / SOURCE_DEPTH_GEOMETRY_LIMITED / NO_3D_GT**
- 研究画布：<http://canvas.localhost/canvas/coD6mFizSohl4Bl0sx_mm>
- Canvas Agent 回读：**24 nodes / 20 connections**（S7 20/16 → S8 24/20），receipt: `canvas-publish-receipt.json`。
- WAR-101 仍在研究中，不将可见表面 Mesh 视为完整三维资产。

## 目的与输入

核对用户指出的椅背横梁被拉伸/粘连、椅腿不完整、桌面畸变，到底由原始 DA3、YOLO 分件还是后续减少 75% 面数导致。**不重复 DA3 推理或 YOLO 分割；不使用 GPU、不修改原项目代码。**

冻结的源 Blender：上一阶段 S7 的 `yolo11m-seg/da3-mapping/WAR101_YOLO11m_DA3_instances_visible_only.blend`。
原输入 DA3：WAR-96/012 `surface.glb`，132,307 顶点、257,148 三角面；S7 YOLO 高置信 3 椅 1 桌，96,862 三角面。

## 实际方法

Blender 5.2.3 后台 CPU 渲染，以同一正交斜上方相机 `CAM_SIDE_GEOMETRY_AUDIT`、同一位置、旋转、ortho_scale 和 1280×800 像素分辨率，依次显示：
1. `01_all_DA3_original_v2.png`：完整源可见 Mesh，257,148 面，含墙与未归属背景；因此不能和下两图在对象可见范围上直接作像素等价。
2. `02_YOLO_exact_unreduced_v2.png`：原位三椅一桌分件未减面，96,862 面，是 DA3 源 Mesh 的几何子集，不移动、不改变顶点位置。
3. `03_YOLO_decimated_75pct_v2.png`：同一对象减少 75% 面数后 24,213 面。

全部三图从独立 Blender 进程重新渲染；同时以每个 EXACT 面片中心采样，计算减面后的最近点距离，单位仅为 **DA3 相对空间单位**，不作米制或真实形状误差声明。

| 对象 | 未减面 → 减面 | 采样平均最近点距离 |
| --- | --- | ---: |
| 前右椅 | 25,358 → 6,338 | 0.0000639 |
| 前左椅 | 18,596 → 4,649 | 0.0000665 |
| 餐桌 | 49,453 → 12,363 | 0.0000269 |
| 左后椅 | 3,455 → 863 | 0.0001843 |

## 结果

- **原始 DA3 已具有破损/薄片/扭曲可见表面**。不仅是后续 Blender 简化导致的：未减面 B 与减面 C 在相同机位下形态几乎一致。减面有局部偏差，但不是这些宏观问题的主因。
- S7 的 YOLO Mask 拆出了独立对象，却不生成遮挡背面、封闭网格或拓扑合理的椅子。尤其横梁、座面、椅腿、桌面及杯子附近依然失真。
- 注意区分：这里证明的是源表面几何局限与减面影响有限；**没有可靠的实物 3D 真值**，不能数值证明 DA3 对真实对象的绝对深度误差。不能以原图单视角的视觉一致性替代真实尺度/背面验证。
- 当前只做了审计，未进行干净白模的椅子/桌子几何替换。原结果不是重建改进的验证。

## 操作证据

- 修正版脚本 `same_camera_render_v2.py`，输出 `result.json`、`blender-run-v2.log`、`WAR101_S8_synchronized_view_audit.blend` 与三张 `*_v2.png`。
- 首次 `same_camera_render.py` 因 Blender Python `bpy_prop_collection` 不支持步长切片，在成功生成三图后数值审计失败；保留 `blender-run.log` 和原三图，不覆盖；v2 修复为按索引采样。
- 画布发布：`publish_canvas.py`、`canvas-publish-intent.json`、`canvas-publish-receipt.json`。S8 新节点 ID 以 `war101-20261120-s8-` 开头，回读成功。
- 原 S7 证据、原 GLB、原 Agent 白模、WAR-96/016 和生产代码均未改动。

## 下一步建议

不要继续调 Decimate 比率。若以 DA3 几何作为空间参考，优先做 **规则化椅子/桌子低模代理与原相机投影约束**，把其可观测表面当锚点而非完整物体真值；封闭/隐藏面需要独立形态先验，后续同机位对照验收。桌上小道具应独立分割/重建，但不影响本轮减面根因判定。
