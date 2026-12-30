# WAR-121 · R3d CPU 参数敏感性分析（2026-12-01）

## 范围与证据

本阶段只运行 CPU 2D 代理分析；**没有调用 GPU、没有申请 Hive 租约、没有执行 Blender、没有生成 H3、没有修改原始 Gaussian/Blender 工程或生产服务**。

输入为 R3a 的 Studio11 500k Gaussian 2D footprint map：t05_r015.pgm，15cm 分辨率、z 投影带 0.05–1.70 BU，地图 76×43，1321 occupied / 1947 free。原始 PLY SHA256 为 397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba。P3 最终路径使用 169 个 actorPaths 样本；门洞与桌面使用 P3 自动几何结果。

**重要限制：** PGM 是把 0.05–1.70 BU 高度范围投影到 XY 的 2D 图，丢失 Z 高度、上下层和局部表面关系。因此这轮是对 fillExterior 算法形态与平面占用图的 CPU 敏感性测试，不是对原 3D SparseVoxelGrid / GPU 结果的等价重跑。结论只用于缩小参数候选和定位算法问题。

## CPU 代理算法

按 fill-exterior.ts 的控制流程，在 2D 平面做对应运算：

1. 按 halfExtent=ceil(radius/0.15) 对 occupied 做方形（Chebyshev）膨胀；
2. 从地图边界对自由 cell 做 4 邻接 flood；
3. 若 seed 可从外部到达，则跳过 fill；否则将 exterior visited 再按同一半径膨胀，并 OR 回原始 occupancy；
4. 独立模拟 carve 的水平 clearance，分别比较源码方形 kernel 与理论圆形 footprint。

gpuDilate3 在源码中是分离 X/Z/Y 三轴 dilation pass，半范围精确传入 shader；chunk halo 对齐到 4 voxel 只影响读取边界，不额外增加实际 kernel 半径。

## External-fill 参数结果

| external-fill | halfExtent | 外部 flood cells | 新增填充 cells | 填充后自由连通分量 | 目标门洞填充后自由 cells |
|---:|---:|---:|---:|---:|---:|
| 0.15m | 1 | 703 | 892 | 20 | 7/10 |
| 0.30m | 2 | 528 | 756 | 17 | 7/10 |
| 0.45m | 3 | 429 | 678 | 15 | 7/10 |
| 0.60m | 4 | 358 | 678 | 15 | 7/10 |

- seed 在四组参数下都没有从地图边界被 flood 到达，因此 fill 均执行；fill 后 seed 的 2D cell 仍 free。
- 目标门洞（X=2.599，Y=[-1.725,-0.275]，自动宽度 1.45m）在四组参数下均未被 external fill 写入；原图与填充后均为 7/10 个 free cells。
- 0.15m 时新增填充 892 cells、自由分量 20；0.30m 时新增 756 cells、自由分量 17；0.45m 时新增 678 cells、自由分量 15。
- 0.60m 与 0.45m 在这张 2D 图上得到相同的填充结果（678 cells、15 个分量）。因此 **0.45m 是本轮候选集合中最小的“结果平台”参数**；它比 0.30m 少 78 个新增填充 cell，并减少 2 个自由分量。
- 新增填充 cell 数随着 radius 增大而下降，不是因为膨胀变弱，而是较大的预膨胀先阻断了更多外部泄漏通道，使 flood 不再进入内部空间；这正是 fillExterior 的目的。不能把新增填充 cell 数简单理解为“墙变厚多少”。

**限定建议：** 在当前 2D proxy 上，0.45m 优于 0.30m，作为后续 3D 对照的首选候选；但它会在 flood 判定阶段封闭宽度不超过约 0.90m 的通道。其他小门洞/开口是否应保留尚无语义真值，因此 0.45m 不是已批准生产参数，也不能据此直接重跑 GPU。

## 目标门洞与人物通行

- 自动门洞宽 1.45m；2D PGM 在门洞平面采样 10 个 cell，其中原始 map 7 个 free。
- 四组 external-fill 结果对该门洞均无影响，说明在这张高度投影图中，门洞不是外部 flood 的泄漏通道。
- 对人物半径 0.28m，源码 carve.ts 计算 kernelR=ceil(0.28/0.15)=2。源码随后调用 gpuDilate3(gridA,kernelR,yHalfExtent)；该算子为 X/Z/Y 分离 box dilation，不是球形/胶囊距离核。
- 在 2D map 上，源码 box kernel 使门洞平面只剩 3/10 个 free cells；假设改成真正 0.28m 圆形 footprint，则为 5/10。这是 2D 代理的对照，不是建议直接改源码。
- P3 最终路线 169 帧在原始 map 中全部位于 free cells。External-fill 后四组均仍为 169/169；但水平 box clearance 后只有 140/169 个采样点 free，圆形 footprint 对照为 161/169。
- 最终路线与原始投影 occupancy 的最小欧氏距离为 0.212m；低于 0.28m 的帧数为 8，低于 0.30m 的帧数为 8。box kernel 额外排除的点来自方形/离散 voxel 余量，不能等同于真实圆形胶囊碰撞。

**第二项算法问题：** 当前 capsuleRadius 参数名容易让人误以为是真正 capsule。实现实际是水平 X/Z 方形半范围 2 voxels（0.30m）与垂直半范围 ceil(1.70/(2×0.15))=6 voxels（0.90m）的轴对齐 box dilation。它在斜向通道可能比圆形半径 0.28m 更保守。应单独评估圆形/球形距离核或真实 capsule clearance，不要与 external-fill 参数同时改动。

## 结论与下一步

1. **R3d CPU 代理分析完成。** 0.45m 是 0.15/0.30/0.45m 中最小的 2D 稳定平台候选；目标 1.45m 门洞在该代理中未被外部填充封闭。
2. 不应把此前的“0.30m 后理论剩余 0.85m 胶囊中心通道”当成实际 SplatTransform 输出：external-fill 不是简单缩窄最终门洞；carve 也不是圆形 capsule，而是 box dilation。
3. 2D 投影仍不能证明真实 3D seed、门洞高度、外墙孔洞和 1.70m 人体净空。尤其 PGM 把桌面、墙面及其他高度的 Gaussian 投影到同一平面，可能过度阻塞地面路径。
4. 下一步应先做 **R3e 3D 证据准备**：确认 R3b 的实际命令/全部参数和原始 3D voxel 输入能否恢复；若无法恢复，准备一次独立 3D CPU 重建/参考模型，至少明确与 SplatTransform GPU voxelization 的差异。随后再决定是否做单次 GPU 对照（0.30m vs 0.45m），需另行授权。**本阶段未授权 GPU 重跑，不接入生产、不生成 H3。**

## 源码依据

- [fill-exterior.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/voxel/fill-exterior.ts)
- [dilation.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/voxel/dilation.ts)
- [carve.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/voxel/carve.ts)
- [gpu-dilation.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/gpu/gpu-dilation.ts)

## 复现与输出

- 脚本：本目录 run-r3d-cpu-sweep.py
- 结构化结果：I:/BlenderAssets/Incoming/WAR121-R3d-cpu-parameter-sweep-20261201/r3d-cpu-metrics.json
- 叠加图：I:/BlenderAssets/Incoming/WAR121-R3d-cpu-parameter-sweep-20261201/r3d-fill-sweep-and-carve-shape.png
- 本报告：docs/validation/WAR-121/R3d-cpu-parameter-sweep-20261201/R3d-cpu-parameter-sweep-20261201.md


## R3e 后续校正：2D 候选不能作为 3D 参数选择（2026-12-01）

R3d 的0.45m只是在 R3a 高度折叠 2D PGM 上相对于0.30m形成的结果平台，且使用的是 P3 预期 seed；它没有验证 R3b 的真实 3D occupancy 与 carve。

R3e 已从原始500K PLY 重建完整3D occupancy，并与 R3b 最终 sparse octree 解码结果逐 voxel 完全一致（15,680/15,680，0 mismatch，IoU=1.0）。在正确 P3 seed 下，0.15/0.30/0.45/0.60m 四组3D fill 后均保留 P3 路线169/169 free、门洞90/110 free；但经过现有 carve box clearance 后均为0/169路线可达、门洞4/110 free。因此0.45m不再被推荐为解决当前通行问题的首选参数；目前没有证据支持仅靠 external-fill radius 修复本次失败。

R3e 还发现 R3c/R3d 使用的 GLB/seed 坐标逆变换漏掉了 PLY Reader 的 Transform.PLY，相关结论以 R3e 为准。下一步重点改为 floor-support 与真实 capsule clearance 的 CPU-only 研究。
