# WAR-121｜P1–P3 阶段结论与新对话交接（2026-11-23）

> **交接说明**：本文件为 P1–P3 的**跨阶段索引和研究判断**，不是覆盖原始实验数据的新版记录。具体运行参数、错误、原始测量与证据，仍以本仓库 [R1/原始 P1 对照](README.md)、[R2/P2 自动对象化](R2-studio11-auto-mask-and-geometry-20261123.md)、[P3 导航](P3-studio11-navigation-follow-20261123.md) 以及 Eric I 盘冻结输出为准。任务状态为 **WAR-121 / In Progress**；P4–P5 为之后的家具扩展实验，不属于本次 P1–P3 验收。

## 1. 任务范围和编号关系

- 工作机器：**Eric**（DCR 当前连接 Hotmail，操作前重新检查在线）；研究仓库 `/home/sean/projects/canvas-lab`；Blender **5.3.0**；对象为 Studio11 原始 **5M Gaussian**，几何证据来自既有 500k splat PLY 及 PlayCanvas SplatTransform v3.12.0 以 **0.15m 体素**输出的粗碰撞 Mesh（**6320 顶点 / 12760 面**）。
- **P1 = 两条路线比较**：早期执行文件和文档叫 **R1**，包括 A「整体 Mesh → 分割」和 B「人工视觉标注 → 回投代理」的对照。
- **P2 = 自动对象化与 Blender Collider 验证**：早期 R1 已分别生成 Collider，后来 **R2** 才引入 YOLO 自动桌子分割与点云几何门洞检测。**不能把 R1 的人工 B 路线称为自动 SAM 分割。**
- **P3 = 基于恢复对象导航人物与摄影机**：保留 P3-v0/v1 失败对照，最终以 P3-v2 胶囊人物 + AutoCam Free 跟拍的独立 Blender 工程为限定样本验收。
- WAR-116 提供初始摄像机、Gaussian和整体粗 Mesh；WAR-121 本身负责语义对象/空间几何/碰撞体/可导航表示；本轮没有进行 Unity NavMesh、全部家具恢复、5M 全量高精 Mesh重建、GPU视频或 ComfyUI新生成。

## 2. P1：整体 Mesh 与语义优先，两路线真实对照

| 维度 | A 整体 Mesh → 规则分割 | B 视觉语义 → 空间回投（R1 人工先导） |
| --- | --- | --- |
| 方法 | 500k Gaussian → SplatTransform 0.15m 粗 Mesh → Loose Parts / 朝上面片聚类 | 人工三视图桌面 polygon 和门洞角点 → Camera + 500k Gaussian 回投 → Box 代理 |
| 独立对象 | Loose Parts **9连通域**，两块巨型为主，不能直接拆成椅、桌、墙；后用水平面规则筛出 **17面片**，最大42面 ≈1.823m² | 桌面+门洞语义根，基于人工已知类别创建 Box |
| 桌面定位 | 面中心约 **(1.073,-1.631,0.825)m**；顶点 PCA yaw **−26.95°** | 人工约束桌面中心 **(1.046,-1.583,0.830)m**、尺寸 **1.915×0.884m**、yaw **+5.13°** |
| 门洞 | 粗 Mesh 可能局部假封堵；没有对象标签 | 人工角点重建开口宽≈**1.492m**，墙 x≈2.61、顶≈2.14m |
| Blender 输出 | 1个 Passive Convex Hull Collider | 6个 Passive Box Collider（桌面+估计支撑2，门柱/横梁3） |
| 已验收 | 最大面片真实拆分、Blender 保存重开 | 人工语义根、门框/桌面代理和射线局部QA |
| 未验收 | 真正分类家具、桌腿/精确尺度/朝向、墙/门拓扑 | 自动视觉识别、真实墙厚/地面、独立尺寸真值 |

**结论**：A 保留实际整体几何的通行与墙面证据，但 Loose Parts 不能获得语义；B 能直观创建能被 Agent 命名的独立对象，但 R1 需要人工输入且有遮挡偏差。**两者应组合**，不以“将点云/粗Mesh分割成物理块”直接等同于家具识别。R1 最终 Blender **7个**活动 Passive Collider，重开通过。

**异常/修正**：R1 门洞右上角帧1存在大重投影残差（R2 后用 RANSAC 排除并校正）；R1 第一版工程仍使用首轮角点，不要默认为已经替换。P10 源 Blend 本轮曾记录 SHA 与更早 WAR-116 文档不一致，缘由尚未追查，冻结原证据不能混为同一版本。

## 3. P2：自动桌面分割 + 几何门洞 → Blender Collider

**真实执行输入**：既有七帧 Studio11 P2 画面（960×540）+ 正确141帧原始相机参数 + 500k Gaussian PLY。Eric 本机 `YOLO11m-seg`（ultralytics 8.4.120）**CPU** 使用 COCO `dining table`；未安装/推理 SAM3，没有用 Qwen 运行新的自动图像生成。

- **桌面**：在 conf≥0.10 下 **7/7** 帧检测到 dining table（conf≥0.25为 6/7）；7帧加载+模型推理约 **4.632s**。YOLO 的分割是整张桌子而非单独桌面，需把不同视角投影到 Gaussian 桌面高度进行多数票，筛选最大连通区域。
- 自动桌面中心 **(1.123944,-1.574955,0.825)m**，XY尺寸 **1.580×0.911m**、PCA yaw **−4.23°**；与 R1 人工先导的中心差 **0.07868m**，长边比其短 **0.335m**，相对人工方向差约 **9.37°**。**不能根据两者接近就认定真实尺度/方向已精确恢复。**
- **门洞**：不是 YOLO/SAM 的文字 door 分类。仅从自动桌面位置指定“邻近墙”搜索范围，取墙点云密度峰与上下高度密度差，找出几何空缺候选：墙面 **x≈2.599m**，开口 **宽1.450m**，顶高 **2.149m**；对后验 R1 经异常剔除的人工参考差约墙面 **2.0cm**、宽 **4.1cm**、顶高 **0.6cm**。三种取样墙厚0.09/0.13/0.18m结果相近。**该场景中的开口支持几何候选，不代表自动识别任意方向墙和任何房间。**
- **Blender**：R2 独立工程保存后重新打开，原5M Gaussian 保留，活动 Collider **4个**（自动桌面Top1、门洞左右柱及横梁3），原 R1/R2 比较用 Collider **10个禁用**；5条局部射线几何断言通过。
- 尚未验证：真正的桌腿形状、物理墙体厚度、低矮家具和全场景对象分类、完整NavMesh；局部射线不等同人物可通行。

**P2关键技术决定**：在 Studio11 的轻量空间构建中，自动**语义识别提供“对象身份”**，Gaussian/粗Mesh**提供“空间定位与实体几何”**，Blender代理**提供“可交互 Collider”**；对几何空洞、未知体积和人工假设要分别标记来源与置信度。

## 4. P3：从对象+Collider到人物和摄影机

- **输入**：复用 R2 自动餐桌/几何门洞、原 P10 15cm 粗 Mesh、500k Gaussian 的局部地面采样支持，0.1m二维 A*；人物建模为 Blender **ACTIVE/KINEMATIC CAPSULE**，半径 **0.28m**，高度 **1.70m**，没有真实 Bullet 碰撞响应驱动。
- **P3-v0 失败**：只检查 R2/局部墙体+地面代理，路径没有代理碰撞；但与原整体粗 Mesh 比较，人物 **122/169帧**、摄像机 **19/169帧**出现低于半径的表面距离记录，故不能说真实通行成功。
- **P3-v1 失败**：将粗 Mesh 的 BVH 距离格、局部地面支持引入 A* 后，人物和摄影机静态避障得到更严格候选；但相机一直看桌面中心，粗 Mesh 的**169/169帧视线遮挡**，且人物/摄影机间距过近。
- **P3-v2 限定通过**：改摄影机跟随人物头部并将 AutoCam Free 真正执行 Camera→Curve→Rig→Bake（**7个Bezier控制点、169帧/24fps约7秒**），用 Bake 后的真实位置重新复核。人物路线长 **3.307m**，穿过候选门洞、沿餐桌一侧移动。人物对局部Collider净距最低 **0.1147m**；P10粗 Mesh最近表面距离人物 **0.3592m**、相机 **0.425m**；人物与相机最小水平距离 **0.6493m**；目标头部遮挡**0/169帧**、FOV越界**0/169帧**，Rig→Bake 位移差 **0**。工程重开采样位置差 **0**。
- **验收边界**：当时人物三角面相交检查**排除了源Mesh全部低于或等于z0.45m的面片**，并不是全物体碰撞或地面物理证明；P4 后续才对这一点做严格化，不得把P4结果无说明地回填为P3原验收。相机对粗Mesh射线无提前遮挡，不意味着最终Gaussian视觉无瑕疵。P3 **没有实际动态 Bullet、多人避障、全房间导航或独立构图审美验收**。
- **工程**：源R2保存不改；派生 P3 共有 **8个活动RigidBody**（R2 4 + P3墙2/地面1/人物1），原10个比对Collider留存禁用，真重开通过。P3-v0、v1的失败工程和JSON均保留在P3输出目录，不能覆盖。

## 5. 冻结成果与源码/数据入口

| 阶段 | Eric 原始 Blender 工程 | 实测 SHA-256 |
| --- | --- | --- |
| P1 / R1 A/B | `I:/BlenderAssets/Incoming/WAR121-first-round-20261123/WAR121_R1_Studio11_AB_SurfaceAndSemanticColliders.blend` | `2076ffb2fa67437bb97b202811732e2d527bbe550115623dbc72ad0d537043f8` |
| P2 / R2 自动桌面+门洞 | `I:/BlenderAssets/Incoming/WAR121-second-round-20261123/WAR121_R2_Studio11_AutoTable_AutoGeometryPassage.blend` | `d5d88cc47be601071da274e4e3b022293e4f0299496ca56c060f2e9c0dfefa7d` |
| P3 人物/AutoCam | `I:/BlenderAssets/Incoming/WAR121-P3-20261123/WAR121_P3_Studio11_FollowActor_AutoCam_CoarseConstrained.blend` | `04bd528df0462353360a295627389eb5905ecb4e0e82c8b4a8ba166b8314cb8e` |

- **原始高斯几何**：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply`，SHA256 `397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba`。
- R1 初轮原始 `r1_a_geometric_patches.json` / `b_semantic_proxy.json` / `r1_reopen_audit.json` 在 `I:/BlenderAssets/Incoming/WAR121-first-round-20261123/`；复现源码 `docs/validation/WAR-121/r1_cpu_analysis.py`、`r1_semantic_proxy.py` 及 `scripts/`。
- R2 自动分割 `yolo_cpu_detection.json` / `r2_auto_segmentation_3d.json` / `r2_geometry_opening.json` / `r2_autogeometry_blender_receipt.json` 在 R2 I盘目录；源码 `r2_*.py` 与日志在本仓库本任务目录。
- P3 粗Mesh加约束路径 `p3_coarse_constrained_routes.json`、动画 `p3_blender_report_follow.json`、视线/三角形 `p3_follow_true_mesh_view_qa.json`、重开 `p3_final_reopen_receipt.json` 在 P3 I盘目录；源码 `p3_*.py`、`p3-*.log` 在本仓库本目录。
- 上述三个 SHA 于 **2026-11-23 本轮交接时在 Eric 重新计算确认一致**。本汇总不是替代原记录，也未重新跑实验或 GPU。

## 6. 对新对话的交接结论/讨论议题

**已经可以讨论的决策**：Studio11 验证了「粗网格/点云几何 + 自动图像语义 + 独立 Collider + A* + AutoCam」可构成低成本小样本导演空间闭环，不需要先全量重建高精 Game-ready 视觉Mesh。**优先设计面向 Agent 的结构化场景对象契约**：`Room / Object / Portal / Floor / Collider / Route`，每个实体要存原始视觉源、世界坐标、置信度/未证、可编辑Collider/代理、与摄影机/动作路线的关系。

**不能当作已完成**：任意对象自然语言定位和任意场景泛化、准确3D尺寸及朝向、房间完整分区/门洞多方向发现、动态物理、真实行走地面与所有低障碍、全房间NavMesh、独立成片构图与H3生成。P4/P5补充实验说明其余家具与遮挡仍是难点，但不能改写P1–P3初轮原始验收。

**新对话建议起点**：先读 [Linear WAR-121](https://linear.app/xiangshushu/issue/WAR-121) 和本文件，按需再钻 R1/R2/P3 某一独立实测文档。在新对话**只讨论/评审**时不要自动运行GPU、改生产工程或启动新实验。目标可讨论是否建立并推广 Room/Object/Portal/Floor/Collider/Route JSON Schema；怎样区分“可命名对象”与“可信碰撞体”，以及优先处理低矮遮挡家具还是继续场景泛化。

**任务整体保持 In Progress；该 P1–P3 小样本阶段总结可直接作为新 Chat 的交接入口。**
