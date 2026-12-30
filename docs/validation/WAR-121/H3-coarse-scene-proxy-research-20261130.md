# WAR-121 · H3 粗白模场景理解与空间代理研究（R1/R2，2026-11-30）

## 研究目标与用户约束

用户明确：现有 Gaussian 场景视觉质量已经很高；H3 视频参考通常只需要粗糙白模/简模，不追求完整几何还原。场景资料的目标是让 Agent 知道主要物件、空间关系、通路和遮挡，避免逐件手工摆放或长时间 LLM/Blender 往返。

因此不再以 Game-ready Mesh、完整物件重建或物理级碰撞为目标。优先产物是 2.5D/粗 3D 空间代理和可供 H3/Director 使用的结构化 Scene Package。

## R1 · 本地既有成果与输入核查

1. WAR-126 已完成限定 SceneMap 研究：Florence-2 + SAM2.1 Tiny + segment-3gs 多视角 mask lift/关联；Studio11、旧庭院、Capitoline 三场景；累计 41 个语义候选。已有对象查询、中心/观察证据和有限关系信息。R3c8 明确不认证完整物理几何、全局 NavMesh、任意绕行或完整自动导演。
2. WAR-121 P1–P5 已覆盖 Studio11：桌面、宽门洞、人物胶囊、AutoCam、椅子候选与多视角可见性。P4 仅餐椅 A 达到有限 Collider 条件；P5 证明现有补充视角仍不能可靠恢复椅 B/沙发。失败原因包括裁切、地面支持不足、实例串联和留出视角 IoU 下降。不要继续把“每个家具都必须得到可靠 Collider”当作前置条件。
3. WAR-116 P10 已运行 PlayCanvas SplatTransform 3.12.0：Studio11 500 万 Gaussian 每 10 点抽样为 500k，voxel-size 0.15 BU，生成闭合 Mesh（6320 顶点/12760 三角面），51.040s；9 个连通区域中两块巨大主体，不能按 Loose Parts 识别家具。该次只运行 voxelization + collision-mesh，没有运行 external-fill、floor-fill 或 carve。
4. 输入可复用：`I:/Splat/Studio 11.zip` 仅含 `scene.ply` 与 license，无原始训练图片/COLMAP；Blender 5M Gaussian 工程、相机路径和既有渲染帧仍可用。500k 世界坐标样本位于 `I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply`。
5. PLY Header 已只读核验：binary_little_endian，字段为 x/y/z、nx/ny/nz、f_dc_0..2、opacity、scale_0..2、rot_0..3；与 INRIA 3DGS 常见布局一致。样本为 Blender 世界坐标 Z-up，单位是 BU，不能未经标定称为米。

## R2 · 技术路线调查

### A. 已有 SceneMap 继续承担语义层

WAR-126 的 Florence-2 / SAM2.1 Tiny / segment-3gs 已经提供对象候选和多视角身份线索。它比重新部署 ReLaGS 更贴合现有数据与资源。Scene Graph 是对象与关系的语义层，不等于几何/碰撞；不应期待它单独解决通行。

### B. SplatTransform：优先验证未尝试的 fill/carve

本机缓存已有 `@playcanvas/splat-transform@3.12.0`。本地 `--help` 确认支持：
- 室内：`--voxel-external-fill [size]`，封闭外壳后填外部空间；
- 室外：`--voxel-floor-fill [size]`，从底部填充地面体积；
- `--voxel-carve [h,r]`，从指定 seed 对人物胶囊可达空间做 flood carve；
- 可选 `--collision-mesh` 输出 Blender 可导入的粗 Mesh。

官方说明：室内 fill 若墙体有洞会泄漏；carve 需要正确 seed 和合适胶囊尺寸。P10 未运行这些步骤，因此它们仍是未验证候选。文档：https://developer.playcanvas.com/user-manual/splat-transform/collision/

### C. 直接 Gaussian 占用图：比完整 Mesh 更符合粗白模需求

Splat-Nav 的核心思路是从 Gaussian 椭球直接构建二/三维 occupancy，再用 A* 找候选路径；不必先得到完整 Mesh。完整项目依赖 Nerfstudio、训练模型和 ROS/定位组件，不应整套搬入 Canvas Lab；只借鉴其 Gaussian ellipsoid → occupancy 的几何方法。项目：https://github.com/chengine/splatnav ，论文：https://arxiv.org/abs/2403.02751

另一个轻量参考 `splat-navmap`（MIT）提供 CPU footprint accumulation：将 Gaussian 的协方差、opacity 和指定高度带投影到俯视网格。其 PLY reader 与 Studio11 样本字段兼容性初判为高；但其公开评估只使用合成 Gaussian flats，没有真实训练场景验证。样本单位需按 BU 处理并重新选择 grid resolution / height band，不能照抄“米”参数。项目：https://github.com/guilhem0908/splat-navmap

该研究特别提醒：中心点计数容易被 floaters 堵住门洞；footprint accumulation 对合成场景更稳，但仍受模糊表面、洞、弱区域、阈值和高度带影响。其合成测试不能当作真实 Studio11 精度保证。

### D. ReLaGS / 完整对象级重训练：不作为当前主线

ReLaGS 确实能生成开放词汇 3D Scene Graph，但官方安装要求 >20GB VRAM，输入需要多视角图片与 COLMAP，完整流程包含 2DGS 30,000 iterations、CLIP/SAM 特征；许可证 AGPL-3.0。Studio11 ZIP 没有训练图片/COLMAP，4090 24GB 当前还承担桌面显示，显存余量不适合把它作为日常方案。代码：https://github.com/dfki-av/ReLaGS

结论：保留 ReLaGS 作为技术对照，不安装、不重训、不替换已有 SceneMap。

## 当前推荐架构：SceneMap + 2.5D Occupancy + 粗对象代理

1. **语义层**：复用 WAR-126 SceneMap。节点记录对象类别、短 ID、中心、观察视角、mask/高斯支持、置信度；边记录 next-to / on / against-wall / doorway-between 等可由几何与视觉证据支持的关系。
2. **空间层**：优先从 Gaussian ellipsoid 构建地面高度带 occupancy（而非完整 Mesh）。区分地面、墙/大型障碍和可通行空白；按人物高度与半径膨胀障碍，得到粗通路。门洞保留为连通缺口，不要求恢复精确墙体拓扑。
3. **对象代理层**：对 SceneMap 已识别的关键对象，用多视角 mask + Gaussian 支持估计粗中心、朝向、宽深高；生成 Box / capsule / 简化轮廓。低置信对象允许只做视觉占位，不强行作为碰撞障碍。
4. **摄影机层**：通路用 occupancy；遮挡优先使用原 Gaussian 渲染深度和对象 mask 的视线测试，粗 Proxy 仅用于快速候选筛选。不要让一个粗碰撞盒同时承担全部视觉遮挡判断。
5. **Blender/H3 输出**：用一次性 Python 批量编译生成地板、墙、门洞、家具简模、人物路线和摄影机标记；LLM 只生成/修订 ScenePlan，不逐件调用 Blender。Gaussian 保留为高质量视觉层，白模作为 H3 的空间参考层。
6. **资产库**：当前不作为前置。白模先用原生 primitives；只有需要限制关键外形时才从免费资产库补模型。

## 本轮本地资源核查

- Eric 在线，DCR kshell 账号有效。
- NVIDIA RTX 4090 24GB（24564 MiB）；检查时显存使用约 4213 MiB，GPU 利用率 0%，无计算进程。此为状态快照，不是 GPU 租约或推理授权。
- SplatTransform 3.12.0 已在隔离 cache；没有全局安装。
- 本轮没有 GPU 推理、模型下载、服务修改、生产代码修改或 Blender 源场景修改。

## R3a · CPU-only 真实 Gaussian 占用图初测（2026-11-30）

### 执行与输入

- 使用 Studio11 现有 500k 世界坐标 PLY，SHA256 `397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba`；没有重训、没有重新导出原始 5M Gaussian。
- 使用 MIT `splat-navmap` commit `e52c2d5a754e9410f5ff2b593c7c7585468ce8dd`，在 `/tmp` 隔离 venv 中安装 SciPy/Pillow；PLY parser 实际成功读取 500k Gaussian。检查确认 opacity 为 logit、scale 为 log-scale、quaternion 已归一化，字段与 INRIA layout 相符。
- 输入坐标 Z-up、单位 BU；本轮沿用 P3 的 floor z≈0 和 capsule 高度 1.70 作为初始假设，不把 BU 误称为独立标定的米。
- 五组 footprint extraction（15cm/10cm、tau 0.3/0.5/0.7、min-component 1/4）批次总耗时 8.27s CPU；另完成 centres 方法三组阈值对照。无 GPU、无 Blender、无 H3 生成。

### 结果

| 方法 | 网格 | 参数 | 占用格 |
|---|---:|---:|---:|
| footprint | 15cm | tau 0.3 | 1378 / 3268 |
| footprint | 15cm | tau 0.5 | 1321 / 3268 |
| footprint | 15cm | tau 0.7 | 1279 / 3268 |
| footprint | 10cm | tau 0.5 | 2552 / 7345 |
| centres | 15cm | tau 0.3 / 0.5 / 0.7 | 1173 / 1145 / 1119 |

P3 原路线实际起点 `(3.6,-1.0)`、终点 `(-0.5,-1.6)`。在 15cm footprint/centres 地图上，人体半径 0.15m 或 0.28m 膨胀后均无法连通；radius=0 时存在 4.09m 路径。P3 原代理路线的 table proxy 最小净距只有 0.00865m，且只建模桌子和门洞局部墙段，未覆盖全部家具/墙体。因此当前 occupancy map 可能揭示旧代理漏掉的障碍，也可能有 Gaussian 浮点/模糊表面造成的假占用；**必须先与真实 Gaussian 视图核对，不能直接认定地图或旧路线哪一个是真值。**

15cm tau=0.5 地图在半径 0.28m 膨胀后有 11 个 free-space components，最大 461 cells；最大连通区内算法选取的两点可规划 4.76m Theta* 路径。这只证明 occupancy + planner 可运行，不是已验证的 H3 人物路线。

### 证据保存

- 临时代码/环境：`/tmp/war121-splat-navmap-src-20261130`、`/tmp/war121-splat-navmap-venv2-20261130`。
- 持久输出：`I:/BlenderAssets/Incoming/WAR121-R3-cpu-occupancy-20261130/`，包含 PGM/YAML、阈值对照、P3 路线叠加图、最大自由连通区路径图和 `summary.json`。
- 主图 SHA256：PGM `769839ce226d37ae204bb7b4738ce8a4dbb490b3321398efa82f7b60d1336cb7`；P3 overlay `398e15029286af666e858395791cb3da833990e1ff7827f15330b350b936c0e4`；summary `1e1d09a98806c312a829b08b70872c315c773abcd07f0e06b5b3aeb591bbc0df`。

### 限定结论

CPU footprint 路线已证明能低成本读取现有 Gaussian 并生成粗 2D occupancy；但原 P3 起终点被判为不可达，说明当前阈值/高度带/旧路线至少有一处需要复核。当前不接入生产，不把地图当作可信导航结果。

## R3b 执行前计划（已完成；本节保留原计划边界）

1. 先用已有 Studio11 Gaussian 视图/相机核对 P3 起终点、门洞和占用块，区分真实墙体/家具与 floaters/模糊表面。
2. 经单独 GPU 资源/租约授权后，对同一 500k 样本执行一次 SplatTransform indoor external-fill + capsule-carve；使用经视图确认的室内 seed，不自动重试，不改原始数据。
3. 对比 CPU 2.5D occupancy 与 GPU 3D voxel/carve 的通路和封堵，再决定是否批量编译 Blender 白模并接入 SceneMap。
4. 只有低成本路线不足以提供 H3 所需的粗空间信息时，再考虑 2DGS / SDF / ObjectGS 等重型路线。

验收以 H3 是否获得足够的主要对象关系、空间布局、通路和遮挡线索为准；不要求完整还原、准确物理碰撞或 Game-ready Mesh。

[状态] R1/R2 静态调查完成；R3a CPU occupancy 已执行但路径验收未通过；R3b GPU fill/carve 已执行，空间范围验收未通过；下一步 R3c CPU/视觉审阅。
## R3b · SplatTransform GPU indoor fill + capsule carve（2026-11-30）

### 执行门禁与单次运行

- Eric / DCR kshell 账号有效，Eric 在线。
- 运行前 Hive occupancy leases 为空；ComfyUI queue running/pending 均为 0，ComfyUI service 为 inactive（本实验不是 ComfyUI workflow，未启动服务）。
- 8 次 RTX 4090 采样：GPU 利用率最高 5%，显存最高 4042 MiB，温度最高 37.25°C。
- 获取并验证唯一 Hive gpu:0 lease：eea567d0-44ad-40ca-9045-19e7785cfc03，owner canvas-lab-chatgpt-dcr-WAR-121-R3b-splat-transform，TTL 600000ms。
- 输入仍为 Studio11 500k PLY，SHA256 397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba；SplatTransform v3.12.0 (5d5be2b)。
- 重要坐标修正：SplatTransform carve 使用 Y 轴 capsule 高度（实现中 yHalfExtent），而源 PLY 为 Blender Z-up。运行前通过 --rotate -90,0,0 将场景转到 PlayCanvas Y-up；原 Blender seed (0.1,-0.6,0.85) 同步转为 (0.1,0.85,0.6)。种子取自 P3 内部路线 waypoint，向上取 capsule 中心；本轮没有在启动 GPU 前完成独立的 Gaussian 视觉确认，故 seed 仅有 P3 路径证据、没有视觉确认。
- 唯一命令参数：--voxel-size 0.15 --voxel-opacity 0.1 --voxel-external-fill 1.6 --voxel-carve 1.7,0.28 --collision-mesh smooth --gpu 0。没有 --filter-cluster，没有重试。

### 运行结果

- SplatTransform 内部 exit code 0；总耗时 53.737s；峰值 CPU 576.9MB、GPU 42.6MB。
- Voxelization 49.503s；Fill exterior dilation 0.222s + 0.006s；Carve dilation 0.004s + BFS 0.000s + dilation 0.004s。
- 日志没有出现 seed reachable from outside, skipping exterior fill 或 seed blocked 警告；但 BFS 极短，必须结合空间范围审阅，不将命令成功等同于导航验收。
- 输出：Studio11_500k_R3b.voxel.json 641B、.voxel.bin 1,584B、.collision.glb 3,224B。
- Voxel metadata：version 1.1，resolution 0.15，treeDepth 3，57 interior nodes，53 mixed leaves。
- GLB：75 vertices、142 triangles。Y-up bounds min [-3.075,-0.675,-1.875] max [1.125,3.525,1.125]。反变换回 Blender Z-up 后约为 X [-3.075,1.125]、Y [-1.125,1.875]、Z [-0.675,3.525]。
- 该 crop 包含 carve seed，但没有覆盖 P3 目标点 (-0.5,-1.6) 及桌子中心 (1.124,-1.575)。这可能表示 external-fill/carve 只保留 seed 所在的封闭子空间、P3 旧路线跨出了该空间；也可能涉及当前 seed、坐标/场景关系或 Gaussian 表面封闭问题。当前不能把它称为 P3 全路线通过，也不能把小 GLB 直接接入产品。
- GPU 运行后温度 36.91°C，显存约 4032MiB；Hive release receipt 确认该 lease 已释放，最终 occupancy leases/occupied 均为空。

### 证据与限定结论

- 运行目录：docs/validation/WAR-121/R3b-splat-transform-20261130/，含 preflight、before-submit、lease、stdout、metadata、SHA 与 release receipts。
- 输出目录：I:/BlenderAssets/Incoming/WAR121-R3b-splat-transform-20261130/。
- JSON SHA256 6f747fa7d5cb092504dfe186f63d4a01f7a48a924546a275386ddcefa7c26004；BIN SHA256 6a9b2c348a50eb34fa81c216b2549ab18078f7fdf3072ba3b51e18445ffe7c8d；GLB SHA256 91a9abb456ce8c3edf2e9161e54dff225d464fbc260c24d370e31e6f55d58737。
- 外层 Desktop Commander shell 最终报告 exit code 1，与内层 SplatTransform exit code 0、完整三文件输出及成功 lease release 不一致；保留该执行器状态差异，不自动重跑。
- 没有 H3 生成、没有重训、没有修改源 PLY、原 Blender 工程、生产代码或服务。

限定结论：GPU voxel/fill/carve pipeline 已真实运行并产出可解析的稀疏体素与 GLB；空间范围/导航正确性尚未通过。下一步为 R3c CPU/视觉审阅：把 GLB 反变换回 Blender Z-up，与原 Gaussian、CPU occupancy、P3 桌子/门洞/路线叠加核对，解释为何桌子和 P3 终点不在 carve crop 内；同时复核本轮未经视觉确认的 seed 是否落在目标房间。审阅通过前不再调用 GPU、不接入产品。


## R3c · CPU / visual audit（2026-11-30）

R3c 完成 CPU/源码/坐标叠加审阅。**根因已定位：R3b 的 --voxel-external-fill 1.6 在 15cm voxel 下换算为 11 voxels = 1.65m 三轴膨胀。fillExterior 先用该半径膨胀 grid 做外部 BFS，再把外部 visited 区域用同一半径膨胀并 OR 回原 grid；1.45m 自动门洞在临时图中被封闭，外部填充带随后侵入门洞/室内，形成阻断。** R3b crop max X=1.2m 与墙平面 X=2.599m 向负 X 膨胀约 1.65m 后的边界 X≈0.874m 相符（约0.326m差异处于 voxel/block 对齐与 capsule crop 影响范围）。

统一到 P3 最终 169 帧人物路线后，R3b crop 只包含 64/169 个路径点；第 1–105 帧及第 18–25 帧门洞穿越均在 crop 外。seed (0.1,-0.6) 在 crop 内、接近最终路线末端；目前无证据证明 seed 错误。桌子中心在 crop 外符合障碍物不属于导航空腔的预期，不能据此判错。

详细报告：docs/validation/WAR-121/R3c-cpu-visual-audit-20261130/R3c-cpu-visual-audit-20261130.md；可复现叠加脚本与指标同目录。输出图：I:/BlenderAssets/Incoming/WAR121-R3c-cpu-visual-audit-20261130/。

**下一步 R3d：先 CPU-only 比较 0.15/0.30/0.45m external-fill dilation 对 1.45m 门洞的保留与墙体小孔封堵；0.30m 是候选而非批准参数。确认后再单独申请 GPU 对照，不自动重跑、不接入生产。**


## R3d · CPU 参数敏感性分析（2026-12-01）

R3d 完成 CPU-only 2D 代理分析，未调用 GPU、未申请 Hive 租约、未运行 Blender/H3、未修改源场景或生产。输入 R3a 15cm t05_r015 footprint map（76×43，1321 occupied / 1947 free），使用 P3 最终 169 帧路径、自动门洞/桌面和 R3b crop。

对 fillExterior 的方形膨胀→边界 flood→seed 判断→外部 visited 再膨胀并 OR 回原图进行 2D 对应模拟：

| radius | halfExtent | 外部 flood cells | 新增填充 cells | 填充后自由分量 | 目标门洞 free cells |
|---:|---:|---:|---:|---:|---:|
| 0.15m | 1 | 703 | 892 | 20 | 7/10 |
| 0.30m | 2 | 528 | 756 | 17 | 7/10 |
| 0.45m | 3 | 429 | 678 | 15 | 7/10 |
| 0.60m | 4 | 358 | 678 | 15 | 7/10 |

0.45m 是候选集合中最小的 2D 结果平台：与 0.60m 相同；相比 0.30m，少新增 78 个填充 cell、自由分量少 2 个。1.45m 目标门洞在四组参数下均未被 external fill 写入。**0.45m 仅为后续 3D 对照的首选候选，不是已批准参数**；其它 ≤0.90m 开口是否应保留仍无语义真值。

R3d 同时纠正 carve 形状认知：SplatTransform carve.ts 将 radius 0.28m 量化为 kernelR=2 voxels，再交给 gpuDilate3 的 separable X/Z/Y box passes；高度1.70m 则为 yHalfExtent=6 voxels=0.90m。它不是精确圆形/胶囊核。2D PGM 投影中 source box kernel 使 169 帧 P3 路线中 29 个采样点被阻断；假设水平圆形 0.28m footprint 则 8 个被阻断，最小投影欧氏 clearance 0.212m（第47–54帧）。这些是 2D 高度折叠对照，不是 3D 碰撞验收。

权威报告：docs/validation/WAR-121/R3d-cpu-parameter-sweep-20261201/R3d-cpu-parameter-sweep-20261201.md；复现脚本与指标同目录。输出：I:/BlenderAssets/Incoming/WAR121-R3d-cpu-parameter-sweep-20261201/。

**下一步 R3e：先查明 R3b 实际命令/完整参数及原始 3D voxel 输入能否恢复；如不能，准备独立 3D CPU 参考模型并记录与 SplatTransform GPU voxelization 的差异。之后再决定是否做一次 0.30m vs 0.45m GPU 对照，须另行授权。**


## R3e · 三维 CPU 参考模型与 carve 根因（2026-12-01）

R3e 完成。原始500K Gaussian PLY完整保留；原始 GPU voxel 中间网格未单独持久化。CPU C++ 按 SplatTransform v3.12.0 WGSL Gaussian extinction 公式重建602,112个 voxel（704,210 Gaussian/block候选对），原始占用16,327，block cleanup后16,344。独立解码 R3b v1.1 sparse octree后与 CPU 按实际 R3b 参数重建的最终 grid逐 voxel比较：15,680/15,680一致、0 mismatch、IoU=1.0；最终 occupied 13,894。CPU voxelization耗时0.199s。

**坐标校正：** read-ply.ts的Transform.PLY=Rz(180)，process.ts对CLI Rx(-90)左乘，source→PC映射为(-x,z,y)。P3 seed (0.1,-0.6,0.85)正确PC坐标应为(-0.1,0.85,-0.6)；R3b实际(0.1,0.85,0.6)逆映射到source为(-0.1,0.6,0.85)。R3c旧GLB overlay漏掉PLY变换，错误地把door判为crop外；正确source crop XY [-1.2,-1.8]至[3.0,1.2]包含门洞及169/169路径点。详见R3e坐标审计。

**真正失败阶段：** 1.6m external-fill后，P3路径169/169采样仍free、door90/110 free；carve使用radius0.28m→kernelR2、height1.70m→yHalfExtent6后，路线0/169可达、door4/110 free。仅垂直halfExtent6膨胀就阻断全部路线；仅水平box时仍有156/169路线点free。fill半径0.15/0.30/0.45/0.60m的3D CPU比较均在fill后保留169/169路径free，但经过当前carve后均为0/169。因此R3d的0.45m仅是2D proxy平台，不再被推荐为当前通行失败的解决参数。

Clearance拆解显示，fill crop地面高度附近PC-Y layers7/8/9分别有4,421/4,641/3,359个occupied voxels。全局删除该三层（仅诊断）后，真实capsule kernel可恢复169/169路径连通；但会同时删除桌腿/椅腿等低障碍，不能作为产品修复。下一步R3f应研究floor-support surface mask与真实capsule clearance，保留低矮障碍；仍先CPU-only，不调用GPU。

权威报告：docs/validation/WAR-121/R3e-cpu-3d-reference-20261201/R3e-cpu-3d-reference-20261201.md；复现脚本、坐标审计、parity与axis-clearance JSON同目录。I盘输出：I:/BlenderAssets/Incoming/WAR121-R3e-cpu-3d-reference-20261201/。

## R3f · CPU-only local floor-support mask（2026-12-01）

R3f CPU-only limited PASS。基于原500K Gaussian PLY的高度带、quaternion变换后的最小尺度轴方向和planarity筛选，构建局部floor-support平面；1,696个XY列有支撑，169个P3路径帧全部位于同一连通支撑区。局部平面RMSE p95为0.01037 BU。

拒绝简单的floor/non-floor Gaussian拆分：两者过滤后2,873个voxel重叠，floor-exclusive仅98个，且独立cleanup后的并集还漏掉原filtered的4个voxel。最终候选方案改为局部平面±0.15 BU mask，并保护在source Z 0.30–1.05 BU仍有non-floor occupancy的竖直列；总共移除2,096个filled obstacle voxels，不再全局删除layers 7/8/9。

P3现有代理路线：基线337/337个0.01 BU直接capsule-AABB样本发生碰撞；应用mask后0/337。中心采样grid BFS 169/169可达；更保守的voxel-cube grid BFS为165/169，保留该离散化差异。第二套独立实现再次确认基线337/337碰撞、mask后0/337。表格与P4 Chair 1候选区域保留检查通过限定指标，但P4家具体积仍非ground truth。

报告与证据：docs/validation/WAR-121/R3f-cpu-floor-support-20261201/。Linear WAR-121 已记录。所有距离均为未物理标定的Blender BU。R3f结果仅为单个Studio11样本和单条P3 proxy route的CPU实验；不代表GPU raw voxel parity、物理导航或生产可用。没有GPU/Hive、ComfyUI、Blender、H3或生产代码操作。

**下一步：** 不接入生产。先取得Astra P3/P4及Sol blind P2最终审查，再决定是否对第二条独立路线和更可靠的家具/地面几何继续验证。当前R3e不标记Ready。
