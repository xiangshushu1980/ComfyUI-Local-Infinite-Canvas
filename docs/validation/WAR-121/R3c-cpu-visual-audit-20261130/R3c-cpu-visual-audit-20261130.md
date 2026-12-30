# WAR-121 · R3c CPU / visual audit（2026-11-30）

## 范围与输入

本阶段只做 CPU、源码和坐标叠加审阅；**没有调用 GPU、没有获取 Hive 租约、没有运行 H3、没有重训、没有修改源 Gaussian/Blender 工程或生产服务**。

- 源：Studio11 500k world Gaussian PLY，SHA256 397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba。
- CPU 占用图：R3a t05_r015，15cm、tau=0.5，来自同一 500k PLY。
- P3 最终人物路径：p3_blender_report_follow.json 的 169 个 actorPaths 样本；最终起点约 (3.0,-0.8)，终点约 (0.0,-0.4)。
- 自动门洞：p3_cpu_routes_v2.json / r2_geometry_opening.json；墙平面 X=2.5989435，开口 Y=[-1.7249553,-0.2749553]，宽 1.45，开口顶约 Z=2.1494。
- 自动桌面：中心约 (1.12394,-1.57496,0.825)，平面尺寸 1.5800 × 0.9113，PCA yaw -4.231°。
- R3b 输出：SplatTransform 3.12.0 voxel JSON/BIN/GLB；GLB SHA256 91a9abb456ce8c3edf2e9161e54dff225d464fbc260c24d370e31e6f55d58737。

## 坐标核验

R3b 输入通过 --rotate=-90,0,0 从 Blender Z-up 转到 PlayCanvas Y-up。GLB 节点无额外 matrix/translation/rotation/scale。反变换使用：

Blender (x,y,z) = PlayCanvas (x,-z,y)

反变换后的 GLB 投影 bounds 与 metadata gridBounds 一致：X [-3.075,1.125]、Y [-1.125,1.875]；75 vertices、142 triangles。R3b crop 的 Blender XY bounds 为 [-3.0,-1.2] 至 [1.2,1.8]。

## 主要发现：external-fill 1.6m 把 1.45m 门洞封死

R3b 实际参数 --voxel-external-fill 1.6。SplatTransform v3.12.0 源码中，fillExterior 先计算：

halfExtent = ceil(dilation / voxelResolution)

随后将该 halfExtent 同时传入 gpuDilate3 的 XZ 与 Y 膨胀。更关键的是，fillExterior 不只用它膨胀原始 grid 来做边界 BFS；还会把 BFS 得到的外部 visited 区域再用同一 halfExtent 膨胀一次，并 OR 回原始 grid。因此大半径既会在临时外部连通图中封住门洞，也会把外部填充带向门洞/室内扩张，最终在原 grid 中形成实体阻断。gpuDilate3 对三个轴执行 separable dilation，并将请求的 half-extent 直接交给 shader。

本轮 voxelResolution=0.15，所以：

- ceil(1.6 / 0.15) = 11 voxels
- 实际膨胀半范围 11 × 0.15 = 1.65m
- 门洞原宽 1.45m；两侧墙端各向开口膨胀 1.65m，重叠 1.85m
- 膨胀后剩余开口宽度为 0

P3 门洞左右墙段原始 Y 范围分别为 [-3.0,-1.72496] 与 [-0.27496,0.6]。按 1.65m 膨胀后，两段 Y 范围重叠 [-1.92496,-0.07496]，完全覆盖人物经过的 y≈-0.8。墙平面 X=2.59894，厚度约 0.15m；向负 X 膨胀后的左边缘约 X=0.87394。R3b crop max X=1.2，差约 0.326m；该偏差与 4-voxel block 对齐、capsule dilation 和 crop margin 的量级相符。

这解释了 R3b 为什么保留 seed 一侧的局部空间，却没有保留门洞及 P3 起始侧路线：外部 BFS 在被大半径膨胀封住的门洞处停止，随后外部 visited 再膨胀 1.65m 并被写回原 grid，形成约从 X=0.95m 起的阻断带。**当前最有证据的根因是 external-fill dilation 过大，不是已证明 seed 错误。**

源码依据（固定到 v3.12.0 对应仓库提交 6e2895741141993653ea674269ecd1fdd2375088）：
- src/lib/voxel/fill-exterior.ts：halfExtent 与 fill dilation 调用。
- src/lib/voxel/dilation.ts：gpuDilate3 的 XZ/Y half-extent 和三轴 separable dilation。
- src/lib/voxel/carve.ts：capsule kernelR / yHalfExtent 与 BFS carve。

## P3 最终路径与输出范围

- 最终 P3 人物路线为 169 帧，从 (3.0,-0.8) 到 (0.0,-0.4)。
- 门洞穿越发生在第 18–25 帧，人物 X 约从 2.665 降至 2.527，Y 约为 -0.8。
- R3b crop 仅包含 64/169 个最终路径点；第 1–105 帧在 crop 外，第 106 帧起进入 crop。
- 门洞平面 X=2.599，明显在 crop max X=1.2 之外。
- seed (0.1,-0.6) 位于 R3b crop 内，且在最终 P3 路径末端附近；目前没有证据表明它选错了房间。它在 R3b 执行前未做独立彩色 Gaussian GUI 审阅，仍保留该限制。
- 桌子中心 Y≈-1.575 在 crop min Y=-1.2 之外；其北侧角点约 Y=-1.062，靠近 crop 下边界。这与桌面作为障碍、导航空间只保留桌子北侧通道相容，不能把桌子中心不在 crop 内单独判错。
- GLB 是 seed 一侧可导航空腔的边界代理，不是全场景 Mesh，也不包含完整桌椅对象语义。R3d 后续源码审阅补充：carve 的 capsuleRadius 参数实际进入 separable X/Z/Y box dilation，并非真实圆形/胶囊距离核；因此简单计算 1.45-2×0.30=0.85m 只能作为几何上界，不能当作实际算法输出。详见 R3d 报告。

## 审阅图与机器证据

- 叠加图：I:/BlenderAssets/Incoming/WAR121-R3c-cpu-visual-audit-20261130/r3c-gaussian-occupancy-p3-route-glb-overlay.png
- 结构化指标：I:/BlenderAssets/Incoming/WAR121-R3c-cpu-visual-audit-20261130/r3c-audit-metrics.json
- 可复现脚本：本目录 build-r3c-overlay.py
- 叠加图 SHA256 记录在 output-sha256.txt；指标文件保留源 PLY、R3a PGM、R3b GLB 的 SHA。

## 限定结论与下一步

**R3c 完成：已用最终 P3 路线、自动门洞/桌面、R3a Gaussian-derived occupancy、R3b GLB 与 v3.12.0 源码交叉核验，定位到 1.6m external-fill dilation 会封闭 1.45m 门洞。**

下一步建议 R3d（先 CPU-only，不执行 GPU）：用实际 15cm voxel 量化规则比较 0.15/0.30/0.45m 等候选 dilation 对门洞保留宽度与墙体小孔封堵的影响；0.30m 仅是候选（有效半范围 0.30m，理论剩余门洞约 0.85m），不是已批准参数。还需确认外墙是否仍能封闭、内部门洞是否保持连通，以及 seed 是否仍处于封闭室内。只有 CPU 方案和风险边界确认后，再单独请求一次 GPU 租约与真实对照；**本阶段不自动发起第二次 GPU 运行**。


## R3d 后续源码校正（2026-12-01）

R3d 确认 carve.ts 的 capsuleRadius=0.28m 在 15cm voxel 下得到 kernelR=2；随后 gpuDilate3 使用 separable X/Z/Y box dilation，垂直半范围另为 ceil(1.70/(2×0.15))=6 voxels=0.90m。它不是精确圆形水平截面 capsule。此前 0.85m 的剩余门洞宽度只是理想圆形/几何估算，不能作为实际 SplatTransform 输出结论。2D 投影比较中，source box kernel 后门洞平面剩 3/10 free cells，假设圆形 0.28m footprint 则为 5/10；这仍是高度折叠代理，不能替代 3D 结果。


## R3e 坐标变换与 crop 结论校正（2026-12-01；以下内容 supersedes 本报告旧 crop/seed 解释）

本报告旧 GLB overlay 仅逆转 CLI Rx(-90)，遗漏 PLY Reader Transform.PLY=Rz(180)。v3.12.0 的 process.ts 将 CLI rotation 左乘到 source transform，故 R3b 完整 source-to-PC 映射为 (-x_source,z_source,y_source)，逆映射为 (-x_PC,z_PC,y_PC)。

因此正确 source/Blender crop XY 是 [-1.2,-1.8] 至 [3.0,1.2]，P3 169/169 路径采样及自动门洞均在 crop 内。旧报告使用的 [-3,-1.2] 至 [1.2,1.8] 只包含64/169路径点，并错误地把门洞判在 crop 外。R3e 已用原始 PLY sceneBounds 与 R3b metadata 交叉验证该坐标映射，误差小于 4.77e-7m。

P3 seed source (0.1,-0.6,0.85) 的正确 PC 坐标为 (-0.1,0.85,-0.6)；R3b 实际 seed (0.1,0.85,0.6) 逆映射为 source (-0.1,0.6,0.85)。旧报告中“seed 正确”的判断撤销。完整 3D CPU 复现及实际 voxel.bin parity 见 R3e-cpu-3d-reference-20261201/R3e-cpu-3d-reference-20261201.md。
