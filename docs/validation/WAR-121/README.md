# WAR-121｜3DGS 场景空间代理与 H3 粗白模

## 当前目标调整（2026-11-30）

当前不追求完整 Mesh/家具 Collider 还原。保留 Gaussian 高质量视觉层，复用 WAR-126 SceneMap，优先恢复 H3 所需的粗空间占用、主要对象代理、人物通路和摄影机遮挡。

R1/R2 静态研究完成；R3a CPU occupancy、R3b GPU fill/carve、R3c 视觉审阅、R3d 2D CPU参数代理、R3e 3D CPU参考模型与真实voxel.bin parity均完成。R3e确认R3b seed漏掉PLY Reader Transform.PLY，R3c旧crop判断已校正；CPU重建最终grid与R3b实际15,680 voxels完全一致。通行失败主要发生在carve垂直clearance与floor-support冲突，不是external-fill radius。下一步R3f研究floor-support mask与真实capsule clearance，先CPU-only；GPU对照须另行授权。权威报告：R3e-cpu-3d-reference-20261201/R3e-cpu-3d-reference-20261201.md。研究报告：[H3 粗白模场景理解与空间代理研究](H3-coarse-scene-proxy-research-20261130.md)，R3c 详细报告：[R3c CPU/视觉审阅](R3c-cpu-visual-audit-20261130/R3c-cpu-visual-audit-20261130.md)。输出分别保存在 I:/BlenderAssets/Incoming/WAR121-R3-cpu-occupancy-20261130/、WAR121-R3b-splat-transform-20261130/、WAR121-R3c-cpu-visual-audit-20261130/、WAR121-R3d-cpu-parameter-sweep-20261201/ 和 WAR121-R3e-cpu-3d-reference-20261201/。

## P1–P3 阶段交接入口（2026-11-23）

新对话讨论 WAR-121 的 P1–P3 路线、验证结果和方法时，**先读 [P1–P3 阶段总结](P1-P3-stage-handoff-20261123.md)**；它区分 P1/R1 的 A/B（人工语义作为基准）、P2/R2 的 YOLO+Gaussian 自动桌面/几何门洞、P3 的 A* 人物胶囊与 AutoCam 跟拍。三段真实 Blender 冻结工程的SHA、失败对照、原始JSON与复现脚本均在该索引中，详细结论仍归各自原始文档。P1–P3 是 Studio11 的**限定小样本闭环**，不是跨场景全量Room/Object/Collider与Bullet动态碰撞已完成；WAR-121 仍为 In Progress。P4/P5 后续证据不并入这次阶段验收。

## 结论

已在 Eric 的 Windows Blender 5.3.0 实际保存、重开一份独立 Studio11 A/B 工程。A 路线自动分离整体粗 Mesh 的几何面片，并生成 1 个 Convex Hull Collider；B 路线通过人工三视角桌面掩膜 + 高斯空间回投、人工多视角门洞角点，生成 2 个语义根对象及 6 个 Box Collider。最终共 **7 个真实 Blender Passive RigidBody Collider，重开验证 PASS**。

**边界：B 本轮没有调用 SAM/Qwen 进行自动分割，不得称为自动语义分割 PASS。两路线桌面中心接近，但角度相差约 32°；桌子朝向与真实尺度尚无独立真值，未通过绝对精度验收。**

## 输入及隔离

- Studio11 视觉场景：Blender 原生 5,000,000 Gaussian，原始 PointCloud 和相机留存。
- A 网格沿用 WAR-116 P10：PlayCanvas splat-transform 3.12.0 对每 10 点取 1 点的 500k splats 生成体素 0.15m 的 12,760 三角面闭合粗碰撞 Mesh，不运行新的 GPU 生成。
- B 输入同一 500k 标准 Gaussian PLY，以及 WAR-116 P2 原来真实渲染的 1920×1080 七帧，分析时缩到 960×540；桌面人工 polygon 来自帧 1/71/94，门洞人工上沿端点来自帧 1/71/94/118/141。选中的是客厅到餐区的**宽门洞**，不是后面的玻璃门。
- 运行设备：Eric DCR Hotmail；Windows Blender 5.3.0，WSL Python 3.12 / NumPy 2.5.3 / Pillow 12.3.0；没有新的 GPU 推理、下载模型或改生产服务。
- 冻结 PLY SHA256：397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba。
- P10 源 Blend 本轮**当前实际读取** SHA256：abe51b4ad11be86440406b2615a685ca9706858476fd070bf412868295c001ae。它与 WAR-116 文档之前记载的 9e4cbfff... 不同，本轮未修改该源；差异原因未追溯，不能视为同一份冻结字节证据。

## 路线 A：整体 Mesh → 独立几何 Mesh

**A1 无语义 Loose Parts 实际运行：** 9 个区域，其中两块巨型连通域顶点数 3781 和 2451，另七块分别 22、12、12、12、10、10、10。不能直接以连通域作为独立桌子/门洞，也没有语义。

**A2 规则几何分割实际运行：** 在原粗 Mesh 上以面中心高 0.6~1.1m、朝上法向 z≥0.75、共享顶点连通进行聚类，123 个合格面、17 个面片。最大面片 42 faces / 42 vertices、面积约 1.823m²，面中心约 (1.073,-1.631,0.825)m，和参考桌面一致。该选择没有使用 B 的语义 ROI。提取为真正独立 WAR121_A_HorizontalSurface_01_Visual Mesh，复制后 Solidify 0.06m，创建 WAR121_A_HorizontalSurface_01_Collider，RigidBody PASSIVE / CONVEX_HULL。只标记 unlabeled_horizontal_surface；“桌子”是事后的人工识别，不是算法自动分类。

42 面片按顶点算的均值 (1.0464,-1.6571,0.825)m，与 B 桌面中心相差约 0.074m；按面中心约 0.055m。原片 bbox：x[0.15,1.95]、y[-2.4,-0.75]，有明显粗网格边缘干扰。面片点集的 PCA 主轴角 **−26.954°**，因此当前 A 不能证明桌面朝向准确；也未分离出完整桌腿。

**A3 门洞**：在假定墙 x≈2.61 附近，用 4×4＝16 条 x 向短射线检查：1 条在 (2.755,-1.52,0.35)m 命中粗网格，另外 15 条未命中近墙面。这是局部假封堵/网格干扰候选，既不是整堵墙拓扑确认，也不是胶囊通行通过。原粗 Mesh 无门洞语义身份。

## 路线 B：人工视觉语义 → 高斯回投 → 独立代理

先观察到直接在 500k PLY 回投 2D 多边形会选中被遮挡背景点，因此采用三视图多边形 + z 平面投影交集，属于人工语义输入和 CPU 几何估计，不是自动 SAM 分割。

**B 桌面**：高斯点高度主峰 0.83m；平面投影交集得到中心 (1.045866,-1.583299,0.830)m，约 1.915×0.884m，世界 Z 轴 yaw **+5.134°**；在相应有向盒的 z±0.055m 内观察到约 4132 个采样 Gaussian 点。实际创建独立桌面 Box Mesh Collider 1 个（厚 0.07m）及支撑柱 Box Collider 2 个。支撑尺寸/坐标是**人工几何估计，不是物体识别或重建真值**。

**B 宽门洞**：五视角人工角点三角定位，顶部左 (2.608,-1.748,2.146)m，右 (2.612,-0.256,2.131)m，净宽约 1.492m，顶高约 2.14m，墙约 x=2.61，门洞法向 ±X。右上点第 1 帧观测有 27.1px 的异常残差；剔除第 1 帧后再拟合右点 (2.630,-0.257,2.141)m，剩余四视角最大误差约 1.4px。**当前已保存 B 工程仍使用首轮五视角参数**，需要下轮用异常点剔除版重新验证。真实地面 z 现暂按 0m，墙厚暂按 0.15m，二者未经标定。

实际创建语义根 WAR121_B_Door_Passage_01（Empty）和 3 个 Box Collider：左门柱、右门柱、上横梁；**门洞中心不设实体碰撞体**。测试射线：门洞中间不命中 B 的门框 Collider，左门柱命中 Left，上梁命中 Lintel；桌面竖直下降命中 Top。这只是代理碰撞几何 QA，不能代替 Studio11 原始视觉位置/真实人物通行核验。

## A/B 对照与判断

| 项目 | A 纯 Mesh 几何规则 | B 人工语义回投 |
| --- | --- | --- |
| 命名语义 | 自动无，事后识别桌面候选 | 人工 table / doorway 标签 |
| 桌面中心 | 面中心 (1.073,-1.631,0.825)m | (1.046,-1.583,0.830)m |
| 尺寸 | 粗面片面积 1.823m²；bbox 偏大 | 桌面投影盒 1.915×0.884m |
| 角度 | 顶点 PCA −26.95° | 掩膜轮廓 +5.13° |
| 门洞 | 原粗 Mesh 有局部疑似假封堵 | 可生成空洞+门框，但门框尺寸为近似 |
| 独立 Mesh | 42 面平面提取，真实保存 | 语义结构的代理 Box Mesh |
| Blender Collider | 1×PASSIVE Convex Hull | 6×PASSIVE Box |
| 未通过 | 对象分类、桌腿/边界、姿态、门洞 | 自动语义分割、真实墙厚/地面、姿态真值 |

**推荐下一轮采用混合方案：整体 Mesh 的几何面片优先，自动语义分割负责给面片命名、分开家具与门洞；针对代理自动建 Collider。** B 的人工标签先作为此小样本对照基准。

## 文件、回读与可复现证据

最终可打开工程（保留原始 Gaussian 5M）：

I:\BlenderAssets\Incoming\WAR121-first-round-20261123\WAR121_R1_Studio11_AB_SurfaceAndSemanticColliders.blend

SHA256：2076ffb2fa67437bb97b202811732e2d527bbe550115623dbc72ad0d537043f8；约 137 MB。前一稿 WAR121_R1_Studio11_Table_Door_Proxies.blend 保留作冻结对照，**不覆盖**。

最终 Blender 5.3 后台真实重开：5,000,000 Gaussian、42 面 A 独立 Mesh、A ConvexHull + B 六个 Box，共 7 个 RigidBody，RC=0。重开证据：本目录 r1-final-reopen.log；B 射线回读日志 r1-blender-reopen.log；A 原生几何聚类日志 r1-a-patches.log 与 r1-a-refine.log。实际输入/输出/JSON/截图集中存于 I 盘同实验目录，主要文件有 r1_a_geometric_patches.json、r1_a_mesh_surface_candidate.json、b_semantic_proxy.json、r1_blender_build_report.json、r1_reopen_audit.json、b_table_proxy_0001.jpg 与 b_table_proxy_0071.jpg。

仓库本目录保存主文档、r1_cpu_analysis.py、r1_semantic_proxy.py 及 scripts/ 下四个 Blender 复现实验脚本。I 盘脚本是执行快照；研究权威正文为本 README。

## 后续动作与边界

1. 自动 SAM3 多视角取代手工 ROI，冻结现有人工标注的 A/B 对照，验证“table”实例分割的召回/误分割、3D OBB、原始 5M 点映射。不可将人工 mask 标为自动效果。
2. A 比较高分辨率 Mesh 的面片边界和旋转，考虑用独立对象化的面片加 Collider；不把 0.055m 中心接近推断为“完整物体恢复成功”。
3. 门洞先完成地面/墙厚/角点异常校正，检查粗 Mesh 假封堵，再验收人员胶囊通过和 AutoCam 摄影机路径。
4. 不运行新的昂贵 GPU 推理或全量 5M 重建，未经 Hive Resource 资源和当轮实验授权不申请 GPU。没有独立真值时继续以“估算/交叉一致”标记。

社区候选核实：PlayCanvas splat-transform 官方 collision 文档 https://developer.playcanvas.com/user-manual/splat-transform/collision/；Muse Harness SAM3.1 对原生 Blender 5.3 PointCloud 做多视角分割但依赖 Meta API https://github.com/biomathcode/meta_blender_ai_plugin；Blender ComfyUI SAM3 Bridge 针对 Mesh / 5.3 未证 https://github.com/chrisrogers3d/sam3_3d_blender；auto-splat-seg Qwen+SAM3 更重 https://github.com/alexmoed/auto-splat-seg；Carveout 可输出 OBB 和实例，但官方注明 WSL 不支持、需 gated SAM 3 权重 https://github.com/smallfly/Carveout 。均未在本轮安装或运行。

**WAR-121 保持进行中。** 本轮没有自动分割、Game-ready、真实导航通行、GPU 推理和 Unity 集成的成功结论。

## R2 更新 · 2026-11-23

**R2 已完成小样本实验（整体 WAR-121 仍进行中）。** 使用本机 YOLO11m-seg 在 CPU 上自动识别 Studio11 餐桌（7/7 帧），通过多视图 Gaussian 投影生成独立桌面；再从自动桌面中心扫描邻近墙面 Gaussian 密度，自动恢复宽门洞几何空缺并在 Blender 生成可编辑 Collider。实际保存并重开 5M Gaussian 的独立新工程，4 个 R2 Collider PASS，10 个旧版 Collider 保留但已在新派生版禁用。SAM3/任意场景语义门洞识别和人物/镜头真实路径导航仍未验收。详细参数、像素掩膜、误差、SHA、脚本和文件位置只维护在同目录的 [R2 实测报告](R2-studio11-auto-mask-and-geometry-20261123.md)。

## P3 更新 · 2026-11-23

**Studio11 单场景限定导航与 AutoCam 跟拍原型已完成实测**：实际 Blender 5.3 中创建人物 Active/Kinematic CAPSULE（r0.28m、h1.70m），用 500k Gaussian 地面支持、R2 YOLO 桌面/几何门洞 Collider 和 P10 15cm 整体粗 Mesh 进行 A* 与逐帧 BVH 检查；169帧/24fps人物绕桌并穿门，AutoCam Free 7个Bezier控制点、169帧Bake、动态Aim到人物头部，Rig/Bake 位置误差0。独立场景最终重开，5M Gaussian保留；人物碰撞体 vs 粗 Mesh 的三角面测试（排除 z≤0.45m 原网格低层面片）0/169，视线遮挡0/169，FOV目标越界0/169，人物/相机距离足够，**在限定几何验证下通过**。不是完整房间级物理导航/动态Bullet碰撞/多场景泛化；低矮家具和画质需继续核验。P3 失败基线、修订路径、真实参数、Blender保存回执、SHA与未证部分统一见 [P3实测报告](P3-studio11-navigation-follow-20261123.md)。最终工程：`I:/BlenderAssets/Incoming/WAR121-P3-20261123/WAR121_P3_Studio11_FollowActor_AutoCam_CoarseConstrained.blend`（SHA256 `04bd528df0462353360a295627389eb5905ecb4e0e82c8b4a8ba166b8314cb8e`）。WAR-121 继续 In Progress。

## P4 更新 · 2026-11-23

**P4 家具小样本测试已完成，整体 WAR-121 仍 In Progress。** Eric本机YOLO11m-seg CPU复用七视图，生成49份chair/couch掩膜，自动合并四组家具候选，仅一把餐椅达到用于实验Collider的当前筛选条件；对该椅子进行多视角 Box 拟合（训练框IoU中位数0.908，但后期遮挡视角留出IoU 0.122，仍不是可靠真实3D真值），生成独立0.665×0.470×0.95m Blender RigidBody Box。另3个未经充分证明的椅/沙发只记录Empty，不参与碰撞。最初过宽Box保留禁用。原P3 169帧动画不变，新椅和人物0帧相交，Blender 5.3重新打开通过，原5M Gaussian仍在。低层原粗Mesh重新只排除371个平坦地面面片，保留3871个Z≤0.45m低处面片，人物与保留粗网格0/169三角面相交。若启用原15cm整体粗Mesh，新增椅子并未增加额外封锁栅格单元（语义代理单独使用时新增44个）。完整实验记录、原始/失败/修订数据和未证结论见 [P4独立报告](P4-studio11-furniture-low-obstacles-20261123.md)。最终工程：`I:/BlenderAssets/Incoming/WAR121-P4-20261123/WAR121_P4_Studio11_Chair01Multiview_ColliderNavigation.blend`（SHA256 `d68844ff2ebcd7e3c34e675871521fa2a46af1c647f8a5bafb032bf005af23a4`）。

## P5 更新 · 2026-11-23

**P5 已完成已有素材的多视角补查，但未通过餐椅B/沙发完整Collider验收。** Eric CPU 复用真实已渲染的 WAR-116 75° Orbit 13帧及 WAR-105 StrongTruckDolly 13帧，无GPU渲染/新模型：餐椅 A 的位置与 P4 差约0.004m；餐椅 B 新角度与P4差约0.105m，但75°有10/13帧裁切和0.541m地面候选跳变，不能认定正确实例/尺寸；沙发视角仍始终裁切，没有可靠地面支持。已做严格跨视角验收与原始失败证据归档；**没有再增加激活的Collider**。新派生 Blender 证据工程增加8个来源标记、保留P4全部9个RigidBody、5M Gaussian、169帧AutoCam，保存重开通过。最终工程 `I:/BlenderAssets/Incoming/WAR121-P5-20261123/WAR121_P5_Studio11_FurnitureVisibilityEvidence_NoNewColliders.blend`，SHA256 `2b37eae2b34c1f6fd86e16b2e0837826bb140e7eb08b0d146b7a46cc6bb6c75e`。详细参数、素材、比较和下一步见 [P5实验报告](P5-studio11-existing-multiview-20261123.md)。WAR-121仍In Progress。
