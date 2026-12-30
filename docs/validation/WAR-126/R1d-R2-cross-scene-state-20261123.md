# WAR-126 · R1d 稳定 Object ID / 增量持久化 + R2 第二场景基础迁移（2026-11-23）

## 0. 分层结论

- **R1d：CPU 原型验收通过（限 Eric 单机离线文件状态库）。** 同一 Studio11 SceneMap 按既有视角增量更新，稳定 Object ID、嵌入压缩后的 Gaussian 索引证据、写入时 revision CAS+flock、重复输入幂等及两个并发写入者冲突重试均有真实运行收据。**没有 Canvas Lab/Blender Agent API 多客户端集成**。
- **R2：第二场景输入兼容/空间索引/相机元数据自洽 + 基于旧人工标记的跨场景 SceneMap 查询原型通过；独立场景的自动语义分割/实例融合仍未通过。** 第二场景使用真正独立的旧庭院1.8M Gaussian，不把 Studio11 其它镜头当新场景；其历史 S3 人工/视觉定位的围墙/石灯笼锚点仅为已有手工语义，不是本轮自动分割。
- 两阶段均 **未启动或使用 GPU、未下载新模型、未新渲染、未运行 Blender、未启动/重启 Canvas/Agent 服务；原 PLY、Blend、WAR-105/121 文档与证据均只读**。所有本轮代码与可复现日志放在 `docs/validation/WAR-126/`。

## 1. R1d：稳定实例 ID 与持久证据库

运行 `r1d_scenemap_store.py` + `r1d_store_validation.py`。这是 **WAR-126 独立离线研究层**，不是修改上游 segment-3gs 的 Registry，也没有发布生产 SceneMap 服务。

输入：Studio11 冻结 500k splat PLY（SHA-256 `397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba`）和 R1c **不含 P4对象Oracle ID** 的20条 score≥0.5已计算 Gaussian Mask 回投证据。关联条件仍为 `depthBand=0.75m`、`XY≤0.45m`、`minCoverage≥0.55`（仅 Studio11 校准候选，不作通用默认）。

### 真实增量运行

| 版本 | 增量 camera frame | 累计观测 | 当前对象 | 结果 |
| ---: | --- | ---: | ---: | --- |
| 1 | 1 | 4 | 4 | 新建 4 个稳定 ID |
| 2 | 24、48 | 12 | 4 | 原对象 ID 保留 |
| 3 | 71 | 16 | 5 | 新视角发现单帧未证椅候选 |
| 4 | 94、141 | 20 | 5 | 原 ID 全保留；分组与 R1c 全量一致 |

- 当前结果 `r1d-scenemap-state-v1.json`，schema `WAR126/SceneMap-State-v0.2`，revision=4；5个 `obj-0001…obj-0005` 本次生命周期稳定。**不承诺跨场景相同对象能够认出为同一 ID**；尚未经过各种对象拆分/合并的复杂后处理全回归。
- 每条观察在 JSON 内保存 **zlib + base64 压缩后的 splat indices**、原始 Mask SHA、source frame、bbox、类名/模型分数、中心等。实际回读在不再依赖 R1c `/tmp` 中间索引的情况下重建同组划分；外部原 PLY 仍是再次计算精确中心的基础，需要验证 source SHA。
- 用 **单文件原子重命名 + 同机 `flock` + expected revision CAS** 实际验证两个写入者：一个 version 1→2 SUCCESS，另一个旧版本立即 `CAS_CONFLICT`，之后按新版本重试成功、两条观察未丢。此机制只代表 Linux/WSL 这一路径下测试通过，**不是跨 Canvas Client 的网络 CAS**。
- 同一输入重复导入不增加版本；相同 observation ID 若内容变更会拒绝；同帧同 Mask 改名重放拒绝；同帧另一个不同 mask 即使点集完全重合也不可与原实例合并。旧对象已有 ID 在上述四轮补视角中没有变化。
- 运行时间仅验证脚本总计约 **0.32 秒**，CPU，不包含早前 R1c 预计算/YOLO/渲染。完整验收 JSON：`r1d-state-validation.json`，自包含最终状态 SHA-256 `655dd687b4a5871cd6bd6ebcfb1ac1911d44ebdbd0512ba6e25aade88243b1a3`。
- **未通过范围**：复杂分裂/合并 ID 延续策略的长期回归、多进程异机共享分布式写入、实际 Canvas Agent/Blender Agent 集成、权威 Room/Floor/Portal 和物理碰撞体。

## 2. R2：独立旧庭院的真实 PLY 与 Camera 迁移

权威输入：`/mnt/c/Users/xiang/Pictures/360/scene.ply`（原 `C:/Users/xiang/Pictures/360/scene.ply`）。源数据已有 WAR-105 / WAR-104 历史；**本轮只读**。

| 验证项 | 实测 | 不可扩展解释 |
| --- | --- | --- |
| 原 PLY SHA-256 | `58a7d31de8557dbea2c38f43da9a14ce4359425712bc0c815b1c048d3a86ee58`，与历史一致 | 不等于用户确认可商用许可 |
| PLY 属性 | 14 个标准 Gaussian float 属性，1,801,850 splats，100,903,963 bytes | 不等于真实对象 Mesh |
| PlayCanvas 原始 `PlyParser.load` | CPU **134.87ms**，截获 `load:data` 以免初始化 GPU | **真实 PLY 解码**，非 WebGL 图像显示 |
| 原版 `SplatGrid.fromSplatEntity` | 每10点取1，共180,185点；cell=0.22 **BU**；索引约 **16.79ms** | cell大小为该场景实验参数，不是米 |
| 既有锚点近邻索引 | WAR-105 S3 围墙左/中/右、石灯笼、低置信桥柱5/5均有附近原始采样高斯点 | 锚点原本经人选像素/几何量测，**非新的语义检测** |
| Blender相机元数据 | WAR-105 S4 A推/B拉/C摇/D移 4镜头，每镜 frame1/72/144 合计12次，中心瞄准投影最大残差约 **0.00014px** | **相机 quat/aim 自一致性**，非实际 PNG landmark reprojection accuracy |

S4 已有四套144帧 PNG及镜头位置/四元数 `A_push_trajectory.json` 等；本轮没有重新渲染。该旧庭院原场景单位是 **BU（尚未校准真实米制）**，必须在后续 `SceneMap.coordinateSystem` 显式标识，不得直接使用 Studio11 的米制阈值或 Collider。

**原生3DGS 渲染质量、文字/物体语义 Mask 生成、遮挡、同类物体相邻分离、第二场景自动实例追踪仍未实测。** 当前已有截图和相机，但没有已核实的同帧独立对象 Mask 作为 R2 语义评估基准；不能把 A场景高分或 S3 旧人工标签当成 B 场景自动泛化。

## 3. SceneMap 证据来源分级 + 跨场景查询

通过 `r2_scenemap_cross_scene_query.py` 做同一查询 Contract 的 **离线 Python smoke（不是 Blender Agent API）**：

- Studio11 从 **R1d 自动多视角实例关联状态**读取：5个对象候选、3个椅子；对象中心及近邻计算均标记仅供暂定位置查询；没有真实 Room/Floor/Portal/Collider。
- OldCourtyard-HY 从 **WAR-105 S3 历史人工/视觉标注的5个语义锚点**读取：fence_left / fence_center / fence_right / stone_lantern / bridge_post（桥柱低置信）；**自动语义对象关联=false**，单位=BU，不以5个锚点冒充5个自动恢复的完整对象。
- 8次离线查询 smoke 实测通过，包括 Studio11 `find chair` / `nearest chair to dining table`、旧庭院 `find lantern` / `find fence` / `nearest fence to lantern`、以及 `camera-target lantern`（**仅生成候选 target XYZ，没有实际运镜**）。请求 `navigation` 明确返回 `UNKNOWN_NOT_VERIFIED`，未知 `door` 返回空集合。
- 同一 Schema 的 `sourceEvidence` / `semanticConfidence` / `positionConfidence` / `geometryCertified` 和 `collider` 区分 *自动多视角证据* 与 *人工既有锚点*；两者都不能提升为真实物理尺寸或自动可导航地图。

原始结果：`r2-courtyard-input-compat.json`、`r2-courtyard-index-pose-compat.json`、`r2-courtyard-anchored-scenemap.json`、`r2-cross-scene-query-smoke.json`；对应源码和 stdout 日志亦在本目录。

## 4. 可复现命令

```bash
R=/home/sean/projects/canvas-lab/docs/validation/WAR-126

# R1d Studio11 稳定 ID、4批增量与两个进程 CAS 竞争验收（只写本 Issue 导出、/tmp 测试）
python3 "$R/r1d_store_validation.py"

# R2 旧庭院原始 PlyParser 解码
node "$R/r2_parse_courtyard.mjs"

# R2 真正调用 segment-3gs SplatGrid，读取现有 WAR-105 S4 Camera，并只做数学投影检验
cd /tmp/war126-segment-3gs
./node_modules/.bin/esbuild "$R/r2_courtyard_grid_pose.ts" --bundle --platform=node --format=esm --outfile=/tmp/war126-r2-courtyard-grid-pose.mjs
node /tmp/war126-r2-courtyard-grid-pose.mjs

# 双场景 provenance-aware SceneMap 只读查询
python3 "$R/r2_scenemap_cross_scene_query.py"
```

## 5. 下一阶段 / 阻塞与执行纪律

- **R2 下一关键缺口：第二场景独立的多视角语义 Mask + 可检查的实例对应真值**。可使用已有 S4 PNG/Cameras 先做语义类别与遮挡基线（CPU现成模型若可用，或小批量标注），然后对可能匹配的实体独立测试关联；不虚构复杂分割或把“分割mask不存在”当“精度0”。无需在此刻下载大模型或跑GPU。
- **真实 SceneMap**：从来源可信的 Floor/Portal/Room 拓扑逐步补齐，分离物体语义与真实 Occupancy/Collider，不应用于自动摄影机穿墙避障。
- **Blender Agent/Canvas Agent**：当前是 Python 离线查询原型，进入实际只读 Agent 查询时按 Eric 最新 `docs/agent/canvas-agent-remote-control.md` 确认客户端/目标/服务，再设计正式 API；**未经下一轮确认不得因此重启生产服务或改动活跃画布**。
- **工作树边界**：仓库共享 WAR-35 分支尚有其它 Issue 未提交代码；这轮只在 WAR-126 目录写研究材料和临时测试，不做 Git commit，不宣称 Git 远端备份。用户授权的是推进研究/本轮 CPU 实验，不自动授权以后昂贵GPU生成/下载大模型。

**当前 Stage 判定：R1d PASS；R2 input/index/camera/offline query PARTIAL PASS；R2 independent automatic semantic map NOT YET VERIFIED。**
