# WAR-121 · P3｜Studio11 人物胶囊与 AutoCam 跟拍的真实场景空间导航（2026-11-23）

## 结论及验收边界

**Studio11 特定起终点的 P3 导航与跟拍原型已完成并通过限定几何验收。** Eric Windows Blender **5.3.0** 在保留原 **5,000,000 Gaussian** 的独立派生工程中，创建实际的 Kinematic RigidBody **CAPSULE** 人物（半径 **0.28 m**、高 **1.70 m**）与 AutoCam Free Rig → Bezier Curve → **169 帧 Bake**（24fps，7秒），通过自动门洞并绕过餐桌一侧。真实保存重开后，多帧路径位置相差 **0**；无需 GPU 推理和渲染。

与 R2 的自动桌面、自动空间开口和已有 **15 cm PlayCanvas 整体粗 Mesh** 共同进行 A* 搜索与碰撞测试后，最终限定样本达到：
- 人物路线总长 **3.3071 m**；169 帧中人物与代理碰撞体**0 次**，最近代理碰撞体到胶囊外壳的水平距离 **0.1147 m**。
- 摄影机原粗 Mesh 最近表面距离 **0.425 m**（相机球半径0.20 m），人物最小表面距离 **0.3592 m**（胶囊半径0.28 m）；逐帧采样没有低于半径的记录；补充的三角面 BVH 重叠测试 **0/169 帧**。
- 采用相机相对人物位置约 (+0.8 m, −0.5 m)、眼高1.6m，跟随头部约 z1.45m。AutoCam 7 个 Bezier 控制点，Rig→Bake **最大位置误差0**，相机与人物最小水平间距 **0.6493 m**（要求≥0.55），无摄像机/人物互相碰撞的近距离告警。视线到人物头部 **169/169 帧无粗 Mesh 提前遮挡**；人物头部目标**0/169 帧超出相机水平FOV**。镜头审美和最终成片构图仍需GUI审阅。
- 局部 Gaussian 地面支撑：取 500k PLY 中 z∈[−0.04,0.075]m 的点，每段路径半径 0.23m 内数量≥18。粗 Mesh 的 z低于0.45m 面片作为地面/低家具混合区域**在重叠测试中被排除**，低矮家具碰撞、真实地面接触仍未充分验收。

**重要区分**：这是基于 Studio11 实际采样 3DGS、原生 Blender Collider 与粗 Mesh 的限定路径几何验证，**不是完整 Room/Chair/Sofa 自动分类、全局 NavMesh 或 Bullet 动态碰撞响应证明**。Blender 胶囊设为 ACTIVE/KINEMATIC 并按轨迹逐帧移动，碰撞由独立几何/BVH测试验证。不得据此宣称任意复杂场景可自动安全行走。

## 输入与不修改保证

- 机器：**Eric**，DCR Hotmail，Blender 5.3.0；仓库 `/home/sean/projects/canvas-lab`，本记录权威 `docs/validation/WAR-121/P3-studio11-navigation-follow-20261123.md`。
- R2 冻结源 Blender：`I:/BlenderAssets/Incoming/WAR121-second-round-20261123/WAR121_R2_Studio11_AutoTable_AutoGeometryPassage.blend`；执行后 SHA256 **d5d88cc47be601071da274e4e3b022293e4f0299496ca56c060f2e9c0dfefa7d**，未修改。
- P10 旧输入：原始 500k Gaussian PLY、经对齐的 **6320 顶点/12760 面**整体 Mesh；本轮使用旧数据，没有再跑 SplatTransform，也没有改 Studio11 5M 源。
- R2 自动语义对象：`WAR121_R2_Auto_Table_01`（YOLO11m-seg 七帧 CPU）、`WAR121_R2_AutoGeometry_OpenPassage_01`（墙面 Gaussian 密度空缺，宽1.45m、高约2.149m，局部推定），均非人工P3固定坐标。
- 无 Hive/GPU租约、ComfyUI生成任务、渲染视频、模型下载、生产代码或服务启动/重启；所有新数据写独立新目录。

## 执行过程：保留失败证据，逐步修正

1. **P3-v0｜只用区域代理规划**。Gaussian 500k 地面点支撑、AutoTable+门洞四个 R2 代理和额外的局部墙/地面 Box。二维 A* 0.1m 网格，身体半径0.28m，连续路径0.035m抽样。代理路径没有碰撞，但对照旧粗 Mesh，人物约 **122/169 帧**、摄影机 **19/169 帧**存在距离低于各自半径的告警。原始中间输入/输出保存：`p3_cpu_routes_v2.json`、`WAR121_P3_Studio11_ActorCameraNav_ProxyVsCoarse.blend`、`p3_blender_report.json`。不把这个旧方案当成功。
2. **P3-v1｜加入原始粗 Mesh BVH**。在 Blender 计算原粗 Mesh 距离格 `p3_coarse_bvh_clearance_grid_abovefloor.npz`，取人物 z=.75/1.10/1.40、相机 z=1.60，以 `radius+0.04m` 重新 A*，同时要求局部地面高斯点支撑和门洞/桌面代理通行。考虑粗体素地面与原高斯地面有上下偏差，排除 z=.38 等被地面直接干扰的采样高度。新样本起点在门洞客厅侧相对空间，终点改成餐桌另一侧**可达的近侧**，不强迫进入粗 Mesh 禁止的墙区。输出 `p3_coarse_constrained_routes.json`，人物粗 Mesh 最小检测距离约0.358m，相机约0.375m。独立工程 `WAR121_P3_Studio11_ActorCameraNav_CoarseConstrained.blend`。然而固定注视桌面中心视线 **169 帧受粗 Mesh遮挡**，且最初相机-人物间距太近（最小0.283m）。这是导演/摄影机独立验证失败，原始结果保留：`p3_true_mesh_and_view_qa.json`。
3. **P3-v2｜改为跟拍人物（当前最终版）**。原人物 A* 绕桌路线不变；摄影机目标改为人物头部，平面世界偏移(+0.8,−0.5)m，高1.6m，摄像机关键帧与 AutoCam Aim 动画均跟随人物逐帧重建。依旧走 AutoCam Free正式转换 Camera→Curve→Rig→Bake，**7 Bezier点 / 169帧**，而不是自己绕过插件直接造一个伪Bake。实际相机路径可能被插件平滑，所以在 **Bake 后** 重新逐帧检验最小障碍距离、人物-摄影机互相间距与视线。所有限定QA通过，保存独立 `WAR121_P3_Studio11_FollowActor_AutoCam_CoarseConstrained.blend`。

### 最终验收口径与数据

| 检验 | 结果 |
| --- | --- |
| Blender原生胶囊形态 | Active/Kinematic Rigid Body，CAPSULE，r0.28m/h1.70m |
| 动画 | 169帧 / 24fps / 7秒 |
| 用户给定Studio11真实输入 | 5M Gaussian保留、500k来源Mesh/PLY复用 |
| 人物对局部物体/墙体Collider | 169帧 0碰撞，最小净距0.1147m |
| 摄影机对局部Collider | 169帧 0碰撞，最小净距0.2479m |
| 人物对 P10 整体Mesh BVH 表面 | 最近距离0.3592m（相对半径0.28m） |
| 摄影机对 P10 整体Mesh BVH 表面 | 最近距离0.425m（相对半径0.20m） |
| 人物三角面 vs 源Mesh 三角面相交 | **0/169帧**（源Mesh面完全低于z0.45m者排除） |
| 摄影机-人物最小XY间隔 | 0.6493m；0帧低于安全检查阈值0.55m |
| 摄影机朝人物头部的BVH视线遮挡 | 0/169帧 |
| 摄影机头部目标超出水平FOV | 0/169帧 |
| AutoCam rig ↔ baked相机位置偏差 | 最大0m |
| 保存后Blender再打开多帧位姿差 | 最大0m，读取通过 |

**不在此轮的证据**：对未分割椅子/沙发的独立 Collider、低于0.45m腿部家具碰撞、体积内外/密闭拓扑、地面材质高度真实碰撞（只有采样地面支持及区域平面代理）、实际刚体动力学、多人交会、镜头画质/渲染预览、任意场景的泛化、全房间名义理解及 H3 视频。摄像机“视线无遮挡”仅相对于旧粗 Mesh 检测；不等于最终Gaussian视觉图像不存在遮挡或高斯光斑。

## 可复查工程与证据

**最终推荐查看的 Blender 工程**：
`I:\BlenderAssets\Incoming\WAR121-P3-20261123\WAR121_P3_Studio11_FollowActor_AutoCam_CoarseConstrained.blend`

- SHA256 **04bd528df0462353360a295627389eb5905ecb4e0e82c8b4a8ba166b8314cb8e**。原始 R2 文件及所有P3旧版工程均保留且未覆盖。
- 保存/重开确认：活动 RigidBody **8个**（原R2：桌面1、门框3；P3：局部墙2、地面1、人物胶囊1），原有 **10个** R1/R2 Collider 在派生文件中保留但禁用。画布场景有独立P3语义锚点，`P3_Studio11_AutoCam_Baked` 是活动摄影机，`AutoCam_Rig01_Path` 为可编辑路径；第1/18/35/60/85/110/135/169帧重新加载位置与记录一致。
- 现场打开 Blender GUI 的启动结果：Windows Blender 5.3新进程 **PID26956**（GUI是否仍保持前台须以用户窗口为准）；时间轴播放169帧即7秒，没有进行GPU渲染。
- 完整原始证据目录：`I:/BlenderAssets/Incoming/WAR121-P3-20261123/`，重要文件：`p3_coarse_constrained_routes.json`、`p3_blender_report_follow.json`、`p3_follow_true_mesh_view_qa.json`、`p3_final_reopen_receipt.json`、`p3_follow_view_candidates.json`、`p3_coarse_conflict_segments.json`、`p3_path_topdown_proxy_v2.png`。
- 复现脚本与 stderr/stdout：同仓库目录 `docs/validation/WAR-121/p3_*.py`、`p3-*.log`。P3v0/v1失败日志保留，不覆盖；当前采用 `p3_coarse_constrained_search.py`、`p3_blender_build_follow.py`、`p3_follow_true_mesh_qa.py`、`p3_verify_reopen.py`。
- 冻结输入 SHA：R2 Blend d5d88cc47be601071da274e4e3b022293e4f0299496ca56c060f2e9c0dfefa7d；P10 500k Gaussian PLY 397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba。

## 对 Canvas Lab 的下一步判断

本任务证明可利用现成 YOLO → 局部3DGS几何 → 原生 Blender Mesh Collider → A* → AutoCam 导演跟拍构成**Studio11的最小几何可用闭环**。但不能把这一单场景、单人物、头部跟拍（非全身镜头）扩成“Agent已经理解所有房间，Game-ready 或任意路径通行”。

建议下一阶段**先加真实障碍物分割和地面/墙体统一 Collider**（重点餐椅、沙发、桌脚、低矮物，解决源Mesh低层排除项），然后对镜头视觉质量做 GUI 审阅与需要时轻量预览；最后把 `Room/Object/Portal/Floor/Collider/Route` 作为可复用结构化接口供 Canvas Agent，而非简单硬编码坐标。跨另一处真实场景（门方向/家具不同）再验证泛化，不立即做完整5M高精 Mesh重建。

**WAR-121 保持 In Progress；P3 的单场景限定验证通过，未证项目不收口。**
