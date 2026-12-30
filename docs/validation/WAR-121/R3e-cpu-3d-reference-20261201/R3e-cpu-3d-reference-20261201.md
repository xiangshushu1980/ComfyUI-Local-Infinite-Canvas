# WAR-121 · R3e 三维 CPU 复现、坐标校正与 carve 根因分析（2026-12-01）

## 结论摘要

R3e 已完成。原始 500K Gaussian PLY 完整保留；原始 GPU voxel 中间网格未单独持久化。CPU C++ 从 PLY 重建三维 occupancy，并与 R3b 实际最终 voxel.bin 解码结果逐 voxel 比较，15,680/15,680 完全一致（0 mismatch，IoU=1.0）。

本轮没有调用 GPU、没有申请 Hive 租约、没有运行 Blender/H3、没有修改原始 Gaussian/Blender 场景、没有修改生产代码或服务。

1. R3b seed 坐标漏掉了 PLY Reader 的隐式坐标变换；原配置与 P3 预期位置不一致。R3c 的 GLB 逆变换也漏掉了该变换，导致“门洞在 crop 外”的判断错误。
2. 真实 3D CPU 复现显示，R3b external-fill 后 P3 的 169/169 路径采样仍为空闲，门洞截面 90/110 采样为空闲；随后 carve 的 clearance 将路径降为 0/169、门洞降为 4/110。
3. 根因重点从 external-fill 半径转向 floor-support 与人物 clearance 的冲突。仅垂直 yHalfExtent=6 的膨胀就阻断 169/169 路径采样；水平 box 单独作用时仍有 156/169 可用。
4. 全局删除地面高度带只是诊断，不是可接受方案。下一阶段应研究 floor support mask 与真实 capsule clearance，保留桌腿、椅腿等低矮障碍。

## 1. 环境、输入与 R3b 证据

- 工作机器：Eric；DCR 当前绑定 kshell@live.cn。
- SplatTransform：v3.12.0，源码提交 5d5be2b1733b807a2a30a213cc677ce82a4c41ce。
- 原始输入：I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply
- Gaussian 数：500,000；PLY 34,000,527 bytes；SHA256：397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba。
- R3b 输出 voxel.bin SHA256：6a9b2c348a50eb34fa81c216b2549ab18078f7fdf3072ba3b51e18445ffe7c8d。
- R3b metadata：gridBounds PC [-3,-0.6,-1.8] 至 [1.2,3.6,1.2]；15cm voxel；leafSize4；treeDepth3；nodeCount290；leafDataCount106。
- 原始 GPU 中间 occupancy 没有持久化；voxel.bin 是 fill/carve 后最终 sparse octree，不是原始 voxel grid。R3e 从保留的 PLY 重建原始 occupancy。

## 2. 坐标系纠错

源码核验：

- read-ply.ts 将 PLY 数据源的 Transform.PLY 设为 Z 轴 180° 旋转。
- process.ts 对 --rotate=-90,0,0 使用左乘旋转。
- 因而 R3b 的 source-to-PlayCanvas 组合关系为：

\[
(x_{PC},y_{PC},z_{PC})=(-x_{source},z_{source},y_{source})
\]

逆变换：

\[
(x_{source},y_{source},z_{source})=(-x_{PC},z_{PC},y_{PC})
\]

从原始 PLY 独立重算 Gaussian 3-sigma AABB 后，变换得到的 sceneBounds 与 R3b metadata 最大误差 4.76837158e-7m，验证了该映射。

### Seed 错误

P3 预期 source/Blender seed：(0.1,-0.6,0.85)。

正确 PC seed 应为：(-0.1,0.85,-0.6)。

R3b 实际 CLI 传入：(0.1,0.85,0.6)；CLI 将 navSeed 直接作为 voxel-grid 世界坐标使用，不会自动套用 PLY transform。实际 seed 逆变换回 source 是 (-0.1,0.6,0.85)，相对预期差 (-0.2,+1.2,0)m。

这是配置错误，但不是本次通行失败的唯一原因：CPU 模拟中 actual seed 与 corrected seed 均被 carve clearance 阻断并 snap；二者分别在 shell 7 和 shell 2 找到自由 voxel，均得到90个可达 free voxel。两者的最终 bounds 与 occupied 数量相同；与真实 R3b voxel.bin 的逐 voxel parity 仅对 actual seed / R3b 原参数进行了验证。

### R3c crop 判断更正

R3c 旧 overlay 只逆转了 CLI Rx(-90)，遗漏 Transform.PLY。旧 crop XY [-3,-1.2] 至 [1.2,1.8] 只有 64/169 个 P3 路径点在内，且把门洞误判为 crop 外。

正确逆变换后的 source/Blender crop XY 为 [-1.2,-1.8] 至 [3.0,1.2]：169/169 路径点在内，自动门洞也在 crop 内。R3b GLB 正确逆变换后的顶点 bounds 为 [-1.125,-1.875,-0.675] 至 [3.075,1.125,3.525]，75 vertices / 142 triangles。

因此，R3c“门洞位于最终 crop 外”的结论已撤销；应以本报告的坐标审计为准。

## 3. CPU 3D voxelization 复现

CPU C++ 实现按 v3.12.0 WGSL 的 Gaussian extinction 公式工作：

- 500,000 个 Gaussian；
- 每个 Gaussian 计算归一化 quaternion、指数 scale、3-sigma rotated AABB；
- BVH broad-phase 用等价的 4×4×4 block AABB 候选表；
- 每 voxel 按 Gaussian closest-point、inverse quaternion、Mahalanobis distance、opacity sigmoid 与 Beer-Lambert extinction 累积；
- opacity cutoff 0.1；
- 随后按 filterAndFillBlocks 的六邻接规则清理孤立 voxel。

结果：

| 指标 | CPU 结果 |
|---|---:|
| 网格 | 112×64×84 |
| voxel 总数 | 602,112 |
| 4³ block | 28×16×21 = 9,408 |
| Gaussian/block 候选对 | 704,210 |
| 原始 occupied voxel | 16,327 |
| cleanup 后 occupied voxel | 16,344 |
| cleanup 移除 / 填充 | 6 / 23 |
| Gaussian AABB bounds 与 R3b metadata 最大误差 | 0.000000477m |
| CPU voxelization 耗时 | 0.199s |

R3a 2D footprint map 与 CPU 3D occupancy 的投影比较：CPU projection 2,330 occupied、R3a 1,321 occupied；TP=1,290、FP=1,040、FN=31、IoU=0.546。两者算法不同（2D ray/footprint 与 3D Gaussian-to-voxel extinction），此项只作投影 sanity check，不作为 GPU parity 门。

## 4. 与真实 R3b 最终 sparse octree 的逐 voxel 交叉验证

R3e 解码 R3b v1.1 sparse octree（290 nodes + 106 leafData words，treeDepth3）为 28×28×20 的 dense grid，并与 CPU 按实际 R3b 参数重建的最终 carve grid 比较：

| 指标 | 结果 |
|---|---:|
| 实际最终 voxel 总数 | 15,680 |
| 实际 occupied voxel | 13,894 |
| CPU occupied voxel | 13,894 |
| 不同 voxel | **0** |
| Match fraction | **1.000000** |
| IoU | **1.000000** |
| 两边 dense grid SHA256 | 7e8b370e6cdba2dee64d6228ad6ceff6c97241a1f8eb82d27f3a77ed77259fd2 |

这验证了本次 CPU 参考模型能够精确复现该 R3b 数据集与参数下的最终结果。候选 Gaussian 的累计顺序与 GPU BVH 顺序可能不同，因此不宣称对任意数据集/版本都具备 bitwise 等价保证；本次最终网格则是完全一致。

## 5. 3D External-fill 与 carve 分段结果

### 5.1 R3b 实际 1.6m external-fill

R3b 实际 seed (0.1,0.85,0.6)，radius1.6m，halfExtent11：

- 新增 exterior fill：556,788 voxels。
- seed 未从外边界 flood 到达，因此执行 fill。
- fill 后 P3 路线中心采样：169/169 free。
- 门洞截面：90/110 free。

也就是说，external-fill 后路线与目标门洞仍然存在空闲空间。

### 5.2 carve 后

carve 参数：radius0.28m → kernelR=2；height1.70m → yHalfExtent=6。

- seed 被 clearance 阻断；actual seed 在 shell7 snap，corrected seed 在 shell2 snap。
- 从 snap seed 得到的可达 free voxel：90。
- P3 路线：0/169 reachable。
- 门洞截面：4/110 free after clearance，0/110 reachable from seed。
- 最终 gridBounds 与 R3b metadata 完全一致。
- 最终 occupied voxel 13,894，与真实 voxel.bin 解码完全一致。

### 5.3 External-fill 半径敏感性（正确 seed 的 3D CPU 模拟）

| radius | 新增填充 voxel | fill 后 P3 路线 free | fill 后门洞 free | carve 后 P3 路线 reachable |
|---:|---:|---:|---:|---:|
| 0.15m | 560,268 | 169/169 | 90/110 | 0/169 |
| 0.30m | 559,591 | 169/169 | 90/110 | 0/169 |
| 0.45m | 558,909 | 169/169 | 90/110 | 0/169 |
| 0.60m | 558,502 | 169/169 | 90/110 | 0/169 |
| 1.60m | 556,788 | 169/169 | 90/110 | 0/169 |

这表明 0.45m 在 R3d 的 2D proxy 中是一个结果平台候选，但在本次真实 3D CPU 模拟里，它没有改善 carve 后的通行结果。撤销“0.45m 为当前首选生产参数”的暗示；目前没有证据支持仅靠 external-fill radius 修复本次失败。

## 6. Clearance 轴向拆解：floor support 是首要问题

R3b 1.6m fill 后的 3D grid，不同膨胀维度结果：

| Clearance 模型 | P3 路线 free | 门洞截面 free |
|---|---:|---:|
| 无 clearance | 169/169 | 90/110 |
| 仅水平 box（X/Z radius2） | 156/169 | 47/110 |
| 仅垂直 box（Y halfExtent6） | **0/169** | 9/110 |
| 当前完整 box（2,6,2） | 0/169 | 4/110 |
| 水平 disk + 垂直 box6 | 0/169 | 6/110 |
| 真正 capsule（r0.28m，h1.70m） | 0/169 | 18/110 |

当前 3D fill crop 的地面高度附近 PC-Y layers 7/8/9 分别有 4,421 / 4,641 / 3,359 个 occupied voxels，世界中心约 -0.075m / 0.075m / 0.225m。人物中心路径高度约0.85m；仅垂直 halfExtent6 的 dilation 就会阻断全部路线采样。

把人物中心临时上移到1.10m，156/169路线点可通过；但这意味着脚底离地约0.25m，不是可接受的地面行走方案。

作为仅诊断，全局删除地面附近三层 occupancy，再使用真正 capsule kernel：
- actual seed snap shell6；corrected P3 seed 无需 snap；
- 两者均能连通 P3 路线169/169；
- reachable free voxels 5,426；
- 门洞截面30/110 reachable。

这证明 floor-support voxels 是当前垂直 clearance 的主要阻塞源；但全局删除三层会同时移除桌腿、椅腿及其他低矮障碍，绝不能作为生产修复。

## 7. R3e 结论

1. 原始3D voxel 中间结果没有保留，但原始500K PLY完整；CPU 3D 参考模型已经完成，并对 R3b 最终 sparse octree 达成 100% voxel parity。
2. R3b seed 配置漏掉 PLY Reader 的 Transform.PLY；R3c GLB overlay 也漏掉同一变换。相关 crop 与门洞结论已更正。
3. 本次通行失败不是 external-fill 半径主导：fill 后路线169/169 free；carve 后0/169 reachable。
4. 当前 carve 的轴对齐 box kernel 并非真实 capsule；但只替换水平 kernel仍不足以解决 floor contact。
5. 首要问题是把地面 support surface 当作有厚度的障碍体，随后用 ±0.9m 垂直 dilation 阻断正常站立高度。需要 floor-aware support mask，同时保留低矮家具障碍。

## 8. 下一步建议：R3f（仍为 CPU-only）

1. 从 3D Gaussian occupancy 中识别连续 floor support surface，不能简单按全局 Z 高度删除三层。
2. 将 floor support 与 obstacle occupancy 分离；保留桌腿、椅腿、桌面和其他低矮障碍。
3. 对比真实 capsule distance kernel、当前 box kernel，以及 floor-contact-aware clearance。
4. 使用 corrected P3 seed (-0.1,0.85,-0.6)，验收 P3 169/169 路线连通、门洞截面和最终 collision bounds。
5. 只有 CPU 结果通过后，再讨论一次性 GPU 对照；本轮没有授权 GPU，不自动进入 GPU 实验。

## 9. 复现文件与输出

文档与脚本：
- R3e-coordinate-audit-20261201/：坐标审计、修正 GLB overlay。
- R3e-cpu-3d-reference-20261201/voxelize_cpu.cpp：CPU Gaussian-to-voxel 实现。
- R3e-cpu-3d-reference-20261201/analyze_3d_cpu_reference.py：3D fill/carve 参数复现。
- R3e-cpu-3d-reference-20261201/decode_r3b_sparse_octree.py：R3b 实际 sparse octree 解码。
- R3e-cpu-3d-reference-20261201/analyze-carve-clearance.py：clearance 轴向与 floor-support 诊断。
- R3e-cpu-3d-reference-20261201/r3e-cpu-3d-analysis.json、r3e-carve-axis-clearance.json、r3e-final-parity.json：结构化证据。
- I盘 CPU 数据：I:/BlenderAssets/Incoming/WAR121-R3e-cpu-3d-reference-20261201/
- I盘坐标审计图：I:/BlenderAssets/Incoming/WAR121-R3e-coordinate-audit-20261201/r3e-corrected-coordinate-overlay.png

源码依据（v3.12.0 / 5d5be2b）：
- [read-ply.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/readers/read-ply.ts)
- [process.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/process.ts)
- [write-voxel.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/writers/write-voxel.ts)
- [gpu-voxelization.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/gpu/gpu-voxelization.ts)
- [fill-exterior.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/voxel/fill-exterior.ts)
- [carve.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/voxel/carve.ts)
- [block-cleanup.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/voxel/block-cleanup.ts)
- [flood-fill.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/voxel/flood-fill.ts)
- [sparse-octree.ts](https://github.com/playcanvas/splat-transform/blob/5d5be2b1733b807a2a30a213cc677ce82a4c41ce/src/lib/voxel/sparse-octree.ts)
