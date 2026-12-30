# WAR-121 R3e · 审查基线（P0）

## 1. 目标与验收

对 2026-12-01 完成的 R3e 三维 CPU 复现、坐标校正和 carve 根因分析进行独立技术审查，为 R3f CPU-only 研究提供可靠依据。

审查问题：
1. Gaussian 数学模型、Quaternion、3-sigma AABB、坐标变换与 seed/crop 校正是否正确。
2. CPU C++ voxelization 是否忠实复现 SplatTransform 3.12.0 的 GPU/WGSL 算法；逐项区分数学等价、实现近似和未覆盖路径。
3. 15,680/15,680 parity 是否证明范围准确；检查数据来源、比较方式、量化/边界/浮点处理，以及是否存在共同错误或循环验证。
4. External-fill、carve、box/capsule clearance 与 floor-support 冲突的根因是否由现有证据支持。
5. R3f floor-support mask + capsule clearance 方案是否合理，提出最小且可验证的 CPU-only 验收。

最终结论采用 `accept / targeted-revision / block / unknown`；区分事实、推断、未证事项。每项发现必须给出文件、函数/行号、证据、严重度、建议和验证边界。

## 2. 固定输入与来源

- Linear：WAR-121，当前 In Progress；项目 Canvas Lab · AI Video Director。
- R3e 权威报告：`docs/validation/WAR-121/R3e-cpu-3d-reference-20261201/R3e-cpu-3d-reference-20261201.md`
- R3e 代码/证据目录：`docs/validation/WAR-121/R3e-cpu-3d-reference-20261201/`
- R3b GPU 运行证据：`docs/validation/WAR-121/R3b-splat-transform-20261130/`
- 坐标审计：`docs/validation/WAR-121/R3e-coordinate-audit-20261201/`
- SplatTransform：版本 3.12.0；报告引用源码提交 `5d5be2b1733b807a2a30a213cc677ce82a4c41ce`。Eric 本地安装包位于 `/home/sean/.cache/war116-splat-transform/node_modules/@playcanvas/splat-transform`，其 `dist/index.mjs.map` 含 188 个 source/sourceContent 条目，可作为本地源码证据；须核实其与引用提交的对应关系，不能仅凭版本号推定 SHA 一致。
- 原始 PLY：`/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply`，34,000,527 bytes，SHA-256 `397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba`；执行前已在 Eric 上确认文件可访问。
- R3b 输出 voxel JSON SHA-256：`6f747fa7d5cb092504dfe186f63d4a01f7a48a924546a275386ddcefa7c26004`
- R3b 输出 voxel BIN SHA-256：`6a9b2c348a50eb34fa81c216b2549ab18078f7fdf3072ba3b51e18445ffe7c8d`
- R3b GLB SHA-256：`91a9abb456ce8c3edf2e9161e54dff225d464fbc260c24d370e31e6f55d58737`

## 3. 关键报告结论（待独立核证，不是审查答案）

R3e 报告声称：
- 从 500,000 Gaussian 重建 112×64×84 网格（602,112 voxels）；CPU voxelization 0.199s。
- 与 R3b 最终 sparse octree 解码结果逐 voxel 比较：15,680/15,680 一致、0 mismatch、IoU=1.0；两边 SHA-256 相同。
- source→PlayCanvas 变换为 `(x_PC,y_PC,z_PC)=(-x_source,z_source,y_source)`；报告将此归因于 PLY Reader 的 `Rz(180°)` 与 CLI `Rx(-90°)) 左乘组合。
- R3b seed 遗漏 PLY transform；R3c GLB overlay 同样遗漏逆变换，旧“门洞在 crop 外”结论撤销。
- fill 后路径 169/169 free、门洞 90/110 free；carve 后路径 0/169 reachable、门洞 4/110 free。
- 仅垂直 halfExtent=6 的 dilation 即阻断全部路径；仅水平 box 时仍有 156/169 可用。
- 全局删除地面附近三层仅作诊断，不是可接受生产修复；R3f 应研究 floor-support mask 并保留桌腿/椅腿等低矮障碍。

以上必须作为待验证主张处理，不能直接当作正确答案。

## 4. 已核对的文件 SHA-256

以下 SHA 在 P0 建立时从 Eric 本机实际计算：

| 文件 | SHA-256 |
|---|---|
| R3e 报告 | `834e2f1c552dea3b3ea23bcaf61880cdff30f658e6cb1fbb36e0b46f25f5e1b1` |
| `voxelize_cpu.cpp` | `4a9af859f7810abbd1823972c57a50bfb5ec87f590fe7508b6b8514ac21a4914` |
| `analyze_3d_cpu_reference.py` | `a86341c2e99f5e3c7e099fe12060a5e5153c69ecc44364410d35aa9994872c19` |
| `decode_r3b_sparse_octree.py` | `9bc3096033ce21e90ba12f778d6b778713c2550d1e6790cd1db9a5321e739c40` |
| `analyze-carve-clearance.py` | `077e37e1203c1eba7bd9b7aec1cc8df2c3d1cc6086128302f56623b999a397e3` |
| `r3e-cpu-3d-analysis.json` | `0bbc2454f6e3139e49f0e6ddebdc961ae0cf71c5744601e2c322e8c60e6eb95f` |
| `r3e-carve-axis-clearance.json` | `14097a2da59bc376fd90b4440b8789e5b40c03a8fd5144cede9137bb85d62765` |
| `r3e-final-parity.json` | `d78ded921ebae7a620a2305505975ef16533dee2175540db364f5e89af157e59` |
| `actual-r3b-decoded-grid-meta.json` | `59997a5a2352c52f8d9bac958e972bfd85af516ed40fd8e79a441d3659526c59` |

原始证据清单：R3e `r3e-evidence-sha256.txt`；R3b `input-sha256.txt` 与 `output-sha256.txt`。R3e 清单中 I 盘 raw/filtered u8 数据及 R3b 原始 PLY/voxel/GLB 均需按实际可访问性核对。

## 5. 审查边界

- 只读：允许读取报告、源码、脚本、JSON、日志和原始数据。
- 不允许：修改应用代码、脚本、原始输入/输出；运行大型重建/全量实验；GPU、Hive 租约、ComfyUI 提交、Blender、H3；生产服务操作。
- 允许：静态代码阅读、数学推导、读取既有二进制/元数据、必要的轻量只读检查。
- 唯一写入位置：本目录。
- 主仓库在审查开始前存在大量未提交/未跟踪内容；本次不得清理、暂存、提交或覆盖它们。审查报告留作本地未提交资料，除非用户另行要求。

## 6. 独立审查组织

- 主审：`gpt-6.2-astra` / High，负责逐阶段审查、争议裁定和最终结论。
- 一个隔离 Reviewer：`gpt-6.2-sol` / Medium，在 P2 后独立复核 voxelization/parity 关键证据；不读取 Astra 意见。
- 不启动第二个 Astra High，不并行启动审查会话。主审必须读取独立 Reviewer 原始报告并说明采纳/不采纳理由。
