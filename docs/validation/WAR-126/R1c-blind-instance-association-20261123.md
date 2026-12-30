# WAR-126 · R1c｜无预设对象 ID 的多视角实例关联与 SceneMap 证据层（2026-11-23）

## 1. 结论与验收边界

**R1c 的 Studio11 单场景 CPU 自动实例关联小样本验收通过，空间语义地图的跨场景完整性、真实几何与 Agent 集成尚未通过。**

沿用 R1b 已固定的 segment-3gs `SplatGrid / liftMask` 核心，额外做了独立的、未修改上游库的 **instance-evidence 关联层**。在遮蔽 WAR-121 预先推定的对象分组 ID 后，算法仅根据每条分割 Mask 的类别、相机帧、已有 500k Gaussian 选区交集与空间位置，对 20 条高置信度观测自动分为 **5 个候选语义对象**：3 把椅子、1 张沙发、1 张餐桌。

**分组评分严格与预测隔离**：运行自动算法时不加载 `r1c-evaluation-reference.json`，预测完成后才用单独的 `r1c_posthoc_evaluate.py` 与 WAR-121 P4/R2 **既有推断分组（非人工独立 3D 真值）**对照：`20/20` 观测组一致、Pairwise P/R/F1 = **1.000/1.000/1.000**，Adjusted Rand Index **ARI=1.000**（TP=38、FP=0、FN=0、TN=152）；按相机 frame 完整留一时 **19 次可分配且与旧分组一致、0 次错误、1 次主动 abstain**。这个成绩只证明与 P4 的现有实例关联一致；不是独立三维标签 benchmark，不证明不同场景泛化。

**安全边界**：仍不生成 Collider、实际 Door/Floor/Room、完整三维形体和真实导航，未操作 Blender/Canvas Agent，所有 5 个 Candidate 都 `mayUseForNavigation=false`，单视角椅子标记 insufficient。

## 2. 输入、机器与数据泄露防线

- Eric（Hotmail DCR 已核实在线），仓库 `/home/sean/projects/canvas-lab`，仅新写 `docs/validation/WAR-126/`，不修改 WAR-121 任何原始证据，不改生产服务、不启动 GPU/YOLO/SAM/新渲染。
- 上游 segment-3gs 固定 `d5b6e67d7610473d532f4a866fe4009806732e43`，PlayCanvas 2.19.0。
- Studio11 冻结 500k PLY 原始路径 `/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply`，SHA-256 `397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba`，本轮回读仍一致。
- 7个 Camera 帧：1、24、48、71、94、118、141；已有餐桌Mask 7、家具Mask 21，共28个，score≥0.5 后20个入模；无需重跑检测模型。
- `r1c_make_blind_manifest.py` 将28条观察拆为 `r1c-observations-blind.json`（算法可见：类名/帧号/2D Mask/2D Box/score及缓存路径）与 `r1c-evaluation-reference.json`（只给**后验评分器**读取的先验 P4/R2 分组）。自动实例关联程序只接收 `r1c-features.json`，该文件由盲输入和真实 3D lift 核心产生、**不含对象分组**。
- Python `r1c_generate_features.py` 利用 R1b 已冻结的 CPU Camera/PLY Harness 生成 `r1c_features.ts`，逐观测缓存四档深度 `0.35/0.75/1.25/2.5m` 选出的 Gaussian 索引至 `/tmp/war126-r1c-lifts/`（可重新运行生成）；算出3D中心、分位数、近地足点，只有语义关联评价时才使用P4/R2分组。

## 3. 关联算法与验收约束

本轮 `r1c_auto_instances.py` 是 **对原开源 lift 的隔离适配层**，不声称其已贡献给 segment-3gs 上游，也不改变上游 Registry：

1. **类别硬约束**：不同 label 不可关联；不保留 R1b 中“有重叠就把 chair 合并为 table”的跨类别回退。
2. **同帧身份互斥**：同一 Camera frame 的两个不同 Mask 不能进入同一个 Object；同一 frame 不能多次累加相同对象的“独立视角”票数。
3. **跨帧 3D 证据**：同类 Mask Gaussian 索引交集/较小集合覆盖率（`minSplatCoverage≥0.55`）加 XY 中心距离（`≤0.45m`，此为 Studio11 当前研究候选阈值）共同准入。
4. **完整连接/完全链约束**：候选两个分组的**所有跨分组观察配对**也必须满足条件，禁止 A↔B、B↔C 的链式连接将空间不连续的同类对象串联。
5. **基于类+空间排序的暂时 ID**：`candidate-chair-01/02/03` 等仅对**当前快照局部有效**；跨视角新补采、重排或第二场景的持久稳定 Object ID 仍待 R2。
6. **信息不足主动不确定**：score≥0.5 仅1帧的椅子04单独保留，不把“无更多视角”当成“已验证独立实体完整几何”；其 `twoViewVotedCount=0`、`spatialConfidence=insufficient`。

本轮原 R1b 的类别 Registry 在 score≥0.5 时曾把三个椅子候选的11个观察并为一个类对象（而且只来自5个独立相机帧）；R1c 实例层将其分成独立对象，记录真正唯一 frame 的视图数。

## 4. Studio11 自动对象输出（Blender 右手 Z-up，米）

下列为 **500k Gaussian 可见点投票得到的中心估计**，不是 Object Mesh 几何真值。

| 自动生成临时 ID | 类别 | 有效视角数 | 高斯点 ≥2 视角投票 | 候选中心 XYZ（米） | 几何/使用判定 |
| --- | --- | ---: | ---: | --- | --- |
| `candidate-chair-01` | chair | 1 | 0 | (0.856,−2.430,0.688) | **证据不足**、单独保留 |
| `candidate-chair-02` | chair | 5 | 1679 | (1.307,−1.024,0.505) | 空间候选，尺寸未证 |
| `candidate-chair-03` | chair | 5 | 1063 | (1.413,−2.345,0.520) | 空间候选，尺寸未证 |
| `candidate-couch-01` | couch | 3 | 2678 | (3.217,−2.219,0.555) | 可见面候选，完整体积未证 |
| `candidate-dining-table-01` | dining table | 6 | 3256 | (1.205,−1.586,0.746) | 空间候选，桌腿/支撑未证 |

本轮 `r1c-scenemap-evidence-v1.json` 实际给出 `Room/Object/Floor/Portal/Bounds/Confidence/Evidence/Optional Collider` 的**局部候选结构**，其中 `rooms=[]`、`floors=[]`、`portals=[]`（**未恢复**），`objects=5`、位置相对关系10条。每个 Object 分别包含：
- `confidence.semantic`：Mask 类别分数、独立相机视角数、是否单视角未确认；
- `confidence.position`：三维候选中心/每帧散度、图像边界裁切证据与未知遮挡；
- `confidence.geometry`：**not-verified**，Visible Splat Bounds 不等于物体真实尺寸；
- `confidence.collider`：**none**，不通过导航可信度或物理认证；
- `Evidence`：source Mask、frame、原分数、投票 Gaussian 数目、深度范围，支持回溯。

**图像边界裁切 ≠ 物体遮挡**：独立的简单 Mask Box 与画面边缘接触检测不能发现桌椅/墙体对目标的内层遮挡；即使 `allMasksTouchImageEdge=false` 仍**不得**视为“全物体可见”。WAR-121 P4 对第二椅和沙发的遮挡警告优先；此阶段没有解决对象完整几何。

## 5. 稳定性与后验评分

- **64 次输入随机重排**：自动分组集合完全一致。
- **两项强制负控**：相同类别同一 frame 的完全复制高斯观测不得合并；不同类别即使 Gaussian 几何完全相同也不得合并，两个单位检查均通过。
- **7 组 Camera frame 留一**：重新以其余 Camera 建立候选组，再把该 frame 的 Mask 关联到已有对象；20条有效观测中19条匹配且与 P4 参考一致，**0 错配、1 拒绝认领**。拒绝项是 `f0071-chair-01`，仅 frame71 有此椅的高置信观察，训练集缺乏同实例支持；这不意味着模型已识别其完整几何。
- 单组自动关联计算+置换+留出测试约 **328.23ms CPU**；R1c 20条Mask ×4深度 band 原始特征抽取约 **774.52ms CPU**，网格初始化约 **40.53ms**；均为本轮 Eric 实测，不含 R1a npm、原始YOLO、浏览器渲染、文件系统外延迟或任何 GPU。
- **10组参数压力测试**（每组预测后才读 P4 参考）：有 **5组**和旧分组完全一致。基准 `depth=0.75m, XY≤0.45m, coverage≥0.55` 为5组/Pairwise F1=1.000。固定 depth0.75，coverage≥0.70、或XY≤0.30 会拆成6组（F1≈0.914），XY门限0.35/0.55/0.65且coverage0.55保持5组。固定XY 0.45/cov0.55时 depth0.35 分成6组（F1≈0.930），depth1.25分6组（F1≈0.914），depth2.5分8组（F1≈0.754）。10组观测 **FP均为0、失败主要是欠合并 FN**，不代表其它场景无误合并。
- 所有阈值与实体聚类距离均来自**这一个 Studio11 场景**的研究性观察；没有外部数据集调参保留集，**不能宣称通用参数**。

## 6. 空间查询最低限度 Smoke（不是 Blender Agent 接口）

单独 `r1c_export_scenemap_evidence.py` 对该候选 SceneMap 做纯本地内存查询（输出 `r1c-offline-query-smoke.json`）：

- “查找全部椅子”→3个候选；
- “查找餐桌旁距离最近的椅子”→按两个估算中心 XY 距离排序：`candidate-chair-02` 约 **0.572m**，`candidate-chair-03` **0.786m**，`candidate-chair-01` **0.913m**。
- 查询状态是 `TENTATIVE_RANKING_REQUIRES_REVIEW`，所有 `safeForNavigation=false`；**这不是 Blender/Canvas Agent 真连通的 API 功能，更不是可通行走廊验证。**

## 7. 原始证据、复现入口与边界

Eric 唯一新增工作目录：`docs/validation/WAR-126/`。

- **正文**：`R1c-blind-instance-association-20261123.md`（本文件）。
- **输入防泄漏**：`r1c_make_blind_manifest.py`、`r1c-observations-blind.json`、`r1c-evaluation-reference.json`。
- **真实上游 3D 特征**：`r1c_generate_features.py`、`r1c_features.ts`、`r1c-features.json`、`r1c-features-stdout.log`；索引原始二进制在 `/tmp/war126-r1c-lifts/`，可重生成。
- **无 oracle 的自动实例关联**：`r1c_auto_instances.py`、`r1c-auto-associations.json`、`r1c-auto.log`；仅用上游真实 lifts。
- **独立评分与压力测试**：`r1c_posthoc_evaluate.py`、`r1c-posthoc-evaluation.json`、`r1c-posthoc.log`，`r1c_parameter_stress.py`、`r1c-parameter-stress.json`、`r1c-parameter-stress.log`；参数变体在 `/tmp/war126-r1c-stress/` 复现。
- **SceneMap 证据与离线查询**：`r1c_export_scenemap_evidence.py`、`r1c-scenemap-evidence-v1.json`、`r1c-offline-query-smoke.json`、`r1c-evidence-map-final.log`。
- **失败/修复记录**：初版独立评分与 SceneMap exporter 误将包含 28 个源记录的 manifest 和 20 个有效 score 记录直接要求键集相等，分别在 `r1c-posthoc-initial-error.log` 和 `r1c-evidence-map-initial-error.log` 保留。后针对 score≥0.5 过滤集明确修复并独立重跑 PASS，没有遮盖失败。

完整顺序（运行前检查 `/tmp/war126-segment-3gs` 已固定源码版本及 npm 安装，且不会覆盖冻结 WAR-121）：

```bash
R=/home/sean/projects/canvas-lab/docs/validation/WAR-126
python3 "$R/r1c_make_blind_manifest.py"
python3 "$R/r1c_generate_features.py"
cd /tmp/war126-segment-3gs
./node_modules/.bin/esbuild "$R/r1c_features.ts" --bundle --platform=node --format=esm --outfile=/tmp/war126-r1c-features.mjs
node /tmp/war126-r1c-features.mjs
python3 "$R/r1c_auto_instances.py"
python3 "$R/r1c_posthoc_evaluate.py"
python3 "$R/r1c_parameter_stress.py"
python3 "$R/r1c_export_scenemap_evidence.py"
```

## 8. 阶段决策与后续推进

**R1c 本轮小样本范围可阶段收口**，不需要在这一轮新增模型或 GPU 推理，不需让其它 Agent 重复做相同事情。

建议 WAR-126 **R1d → R2**：
1. 持久 Object ID + 增量补视角的 evidence 更新、严格同帧去重、几何/语义分级、查询返回不确定性，避免当前快照重排导致 Object ID 改变；
2. 在不同 3DGS 场景做独立迁移（包括多个相邻同类物体/遮挡反例），评估关联召回、误合并和门槛参数是否通用；**默认深度 0.75m 仅为 Studio11 候选**；
3. Room、Floor、Portal 拓扑补充需粗 Mesh/空间占据/摄像机可见区域证据，不能仅靠 COCO 类别和单对象投影；首次通过后再关联 WAR-116 AutoCam/Blender Agent 真实查询；
4. 若需要额外渲染、模型下载或 GPU，另按 Hive Resource 检查并获得当轮授权，不因本次 R1c CPU 执行默认继承。

仓库当前为其它任务共享的 `war-35-schema-freeze-review-20261114` 分支，存在大量非本 Issue 工作树改动；**未做 Git commit**，不宣称外部备份，原始 Studio11 PLY、冻结 Blend、Canvas Lab 服务未变更。
