# WAR-126 · R1b｜Studio11 已有 7 视角语义融合、实例混合与深度筛选验证（2026-11-23）

## 0. 执行边界、核心结果

**R1b CPU 基线与缺口核验已完成；自动实体身份恢复和可信三维几何尚未通过。** 用户明确授权进入下一阶段，本轮实际只复用 Eric 已冻结的 WAR-121 Studio11 500k Gaussian PLY、7 个真实 Blender Camera 位姿、7 张餐桌 Mask 和 21 张家具 Mask；未重新调用 YOLO/SAM，没有 GPU 推理/渲染、没有模型下载、没有 Canvas 服务/生产代码或 Blender 工程修改。

核心判断：
1. `segment-3gs` 的**原始** `SplatGrid / liftMask / SegmentationRegistry.upsert` 可在 CPU 上处理真实多视角输入，7 视角实验不是只读源码的设想。
2. **原版 registry 没有独立家具实例安全边界**：`findMergeTarget` 先按完整 label 匹配，再考虑 Gaussian 重叠。7 帧中来自 WAR-121 三个不同椅子候选的 17 次观察在深度 0.75m / score≥0 条件下全部并入一个 `chair` 对象；score≥0.5 仍是 **11 次 chair 观察 / 5 个不同帧 → 1 个 chair 对象**。原版的 `sourceViews` 因而不是唯一相机帧数，且允许**同一帧不同 chair 检测**分别增加票数。
3. 采用仓库原版的默认 `depthBand=2.5` 米时，深度污染导致 `chair` mask 有时被合并到 `dining table`：**score≥0.5 有 3/20 条观察跨类别归并**；score≥0 为 5/28。固定桌子 + 相机校准输入下 0.75m 能避免本轮这种跨类别归并，但不能证明通用。
4. 餐桌类别可通过 **6 个 score≥0.5 的视角**在 `depthBand=0.75` 下得到 3,256 个 Gaussian，3D splat 中心距 WAR-121 R2 桌面代理中心约 **0.114m**；若采用默认 2.5m，则为 9,190 点、**0.859m**。这些是**对旧估算代理的差异，不是真实几何尺寸误差**。
5. 通过已知身份（**来自 WAR-121 P4 候选关联，不是上游自动实例匹配**）给不同椅子分别建立 `SegmentationRegistry`，能得到互不主动合并的语义候选；不过椅B/沙发依旧裁切，**不能成为可信 Collider**。

## 1. 冻结输入、环境与实际源码

- 研究机器 Eric / DCR Hotmail，代码 `/home/sean/projects/canvas-lab/docs/validation/WAR-126/`。
- 上游 segment-3gs SHA `d5b6e67d7610473d532f4a866fe4009806732e43`，临时 checkout `/tmp/war126-segment-3gs`，使用 PlayCanvas 2.19.0，Node 24.18.0；使用上游源码的 `SplatGrid.fromSplatEntity`、`liftMask`、`SegmentationRegistry.upsert`，未直接修改原库。
- 冻结 500k PLY：`/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply`，原始 SHA-256 `397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba`。7 视角原 Camera JSON：`/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json`。
- R2 table：`/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123/` 的 `yolo_cpu_detection.json` + 二值 PNG，frame = **1,24,48,71,94,118,141**，每帧取现成最高 conf 的 dining table。
- P4 家具：`/mnt/i/BlenderAssets/Incoming/WAR121-P4-20261123/` 的 `p4_multiview_furniture_candidates.json` + 对应原始 chair/couch PNG。**现成四组关联**为 chair01(7视图)、chair02(6)、couch03(4)、chair04(4)。
- 总计 **28 张已有 Mask**：table 7 + chair 17 + couch 4。保持所有 source Mask 不变，临时转换成 960×540 二值 uint8 供 CPU Harness 使用。score≥0.5 原版批处理门槛保留 **20 个观测**，其余 8 个只在无门槛对照出现。
- 坐标变换沿用 R1a 的已校验 Blender `(x,y,z)`→PlayCanvas `(x,z,-y)`，Camera quat/fov 配套转换；未使用 upstream viewer 默认示例 Z 轴 180° 翻转来误解释 Studio11。

## 2. 同源 A/B 与深度敏感性

在每一 depthBand 使用原上游的 lift 和 registry 做两条对照：
- **A 原版**：按 label upsert，观察不同家具是否被当作同一对象、是否跨类别混合。原库对已存在 label 的匹配优先级高于空间不相交。
- **B 已知实例身份隔离**：每个 P4 候选单独建立一个原生 registry，只验证 **给定已知关联后**该算法能否稳定融合；**不是**自动从 RGB 中判定 chairA/B 的能力。此方案故意避免把跨对象污染作为良好匹配。

| score 门槛 | 深度带 m | 餐桌最终Gaussian数 (B) | B 餐桌中心与 R2 代理距离 m | A 跨类别错误 upsert |
| ---: | ---: | ---: | ---: | ---: |
| ≥0.5 | 0.35 | 2,115 | 0.270 | 0/20 |
| ≥0.5 | **0.75** | **3,256** | **0.114** | **0/20** |
| ≥0.5 | 1.25 | 4,973 | 0.219 | 0/20 |
| ≥0.5 | **2.50（上游默认）** | 9,190 | **0.859** | **3/20** |
| ≥0（只做对照） | 0.35 | 2,115 | 0.270 | 0/28 |
| ≥0（只做对照） | 0.75 | 3,256 | 0.114 | 0/28 |
| ≥0（只做对照） | 1.25 | 4,973 | 0.219 | 0/28 |
| ≥0（只做对照） | 2.50 | 9,190 | 0.859 | 5/28 |

- 上游默认 2.5m 并非任何规模场景均正确。这里选出的 0.75m 是 **Studio11 的研究候选值**；应改为与目标尺寸/距离/相机覆盖关联的自适应/可评估参数，不能盲目设为生产默认。
- 以较宽深度带产生的跨类别污染为例，A 的 2.5m/score≥0.5 里 **frame71/94 的 chair01** 和 **frame71 的 chair04** 被注册到 dining table，属上游 `findMergeTarget` 的跨 label overlap fallback 行为，不是模型对 mask 预测错误。
- score≥0.5 / 0.75m 时 A 的 1 个 `chair` 接受 **11 次观测，来自 chair01/chair02/chair04 三个候选，只有5个不同 frame**。若用它的 `sourceViews` 当作独立视角支持强度，会高估真实性。
- 仅从 Gaussian 子集的 centroid 估计物体位置会偏向可见面/遮挡面；无需创建全几何模型，但几何未知应当进入 `Confidence/Evidence` 层。

## 3. 留出视角稳定性（LOO）

**固定 score≥0.5**，只拿其余视角融合，每次留出一个输入 frame。结果是已知身份单候选轨迹，不做模型推理。

| 对象 / 深度带 | LOO次数 | 三维融合中心离各自 LOO 平均中心最大距离 |
| --- | ---: | ---: |
| table，0.75m | 6 | **0.0237m** |
| table，2.5m | 6 | 0.0365m |
| chair01，0.75m | 5 | **0.0444m** |
| chair01，2.5m | 5 | 0.0822m |
| chair02，0.75m | 5 | **0.0481m** |
| chair02，2.5m | 5 | 0.1039m |

- Table 0.75m 的六个留一实验相对 WAR-121 R2 代理中心距离 **0.112–0.139m**；默认2.5m 是 **0.797–0.846m**。
- **中心稳定 ≠ 正确的物体身份/体积**，LOO 输入仍然全部来自原同源 3DGS，相机覆盖与遮挡相关；对椅B和沙发的强裁切问题没有修复。
- 观察到 chair01 与 chair04 在独立分组后仍有 Gaussian 选区交集（0.75m/score≥0.5 的详细数值见 JSON），因此跨实例 mask 的空间互斥、重复成员惩罚也是后续必要规则。

## 4. 运行性能与代码复现

- 构建一次 `SplatGrid`（500k splats、网格 cell=0.25m）：约 **39.929ms**（单次实验现场测量）。
- **8 组组合（score 0/0.5 × depthBand 0.35/0.75/1.25/2.5）**的核心 CPU 融合 Harness 完成约 **1,662.85ms**（不包括 npm 安装 / Mask PNG 预处理 / IO 准备）。
- 加上追踪和 **32 组 LOO** 的二次 QA Harness 完成约 **2,852.28ms**。数字来自上游函数调用结合本任务 Harness 的整轮 wall-clock；不等于渲染、SAM 端到端时长。
- 冻结结果：
  - `r1b-multiview-results.json`、`r1b-multiview.log`：第一轮原始对照，不覆盖；
  - `r1b-multiview-qa-results.json`、`r1b-qa.log`：实际 upstream registry assignment、LOO/混合跨类别追踪，独立保留。
  - `r1b-provisional-scenemap.json`：**仅供研究查看的未证 SceneMap 候选**，5个对象全部 `safeForAutomaticNavigation=false`、`collider=null`，没有凭空制造 Room、Portal 或 Floor；没有自动完成实例身份识别。
  - 源码 `r1b_prepare_existing_masks.py`、`r1b_multiview_fusion.ts`、`r1b_multiview_qa.ts`、`r1b_export_provisional_scenemap.py`，中间 PNG→Mask 在 `/tmp/war126-r1b-masks/` 可由脚本再生。

复现关键命令：

```bash
python3 /home/sean/projects/canvas-lab/docs/validation/WAR-126/r1b_prepare_existing_masks.py
cd /tmp/war126-segment-3gs
./node_modules/.bin/esbuild /home/sean/projects/canvas-lab/docs/validation/WAR-126/r1b_multiview_fusion.ts --bundle --platform=node --format=esm --outfile=/tmp/war126-r1b-multiview-fusion.mjs
node /tmp/war126-r1b-multiview-fusion.mjs
./node_modules/.bin/esbuild /home/sean/projects/canvas-lab/docs/validation/WAR-126/r1b_multiview_qa.ts --bundle --platform=node --format=esm --outfile=/tmp/war126-r1b-multiview-qa.mjs
node /tmp/war126-r1b-multiview-qa.mjs
python3 /home/sean/projects/canvas-lab/docs/validation/WAR-126/r1b_export_provisional_scenemap.py
```

## 5. R1b 验收与下一任务建议

**本轮验证通过：** 开源原始模块在现有 Studio11 真数据上的多视角融合可运行；重建空间朝向与 Camera 已适配；量化默认深度失准和同类/跨类错误合并；同源留出视角显示选区中心稳定性改善。各项均有脚本与 JSON。

**未通过/不得宣称完成：** 自动多实例关联、无真值的真实物体尺寸/方向、沙发/椅B 完整可见性、遮挡与裁切下的实例修复、完整房间/门洞语义拓扑、最终 Collider 准确度、浏览器 3D 视觉渲染、第二场景迁移、Agent 通过自然语言执行动画。尤其**不能把5个预览对象写成5个已验证物理对象**。

**下一小步建议 R1c（延续 WAR-126，不新建 Issue）**：
1. 在独立适配层替换上游简单 label 合并策略：`ObjectId = class + instance-evidence`；禁止跨类别兜底合并；同一 frame 不得重复计为不同视角的 vote。
2. 采用现有视觉多视角证据、距离/重投影/排他与遮挡约束，逐步从 oracle/P4 已知实例关联过渡到**自动身份追踪**；评价 chair01、chair02、chair04 区分效果与反例，不使用 P4 id 作为算法特权输入。
3. 定义 `SceneMap` 的 Evidence/Confidence 分级：`semantic only`、`3D position tentative`、`geometry verified`、`collider certified`。对象语义可先查询，但不可越级作为通行障碍。
4. 然后再用目标相机有效视角进行少量补充/第二场景验证；任何 GPU/新渲染另行确认资源租约。

本轮仓库存在其他 Issue 的未提交改动，**只写当前 WAR-126 子目录，未提交 Git，不声明异机备份**。原 WAR-121 文件、冻结 Blend、历史证据均保持原样。
