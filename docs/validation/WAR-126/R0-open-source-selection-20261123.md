# WAR-126 · R0 开源 3DGS 多视角语义融合框架选型与风险（本地接续版，2026-11-23）

> **来源与完整性说明**：这是依据 WAR-126 Issue、2026-11-23 R0 评论和原 Linear Document 的可访问摘要，并对官方开源仓库重新核对后整理的本地研究正文，**不是声称逐字完整迁移旧 Linear Document**。Linear `get_document` 本轮返回空对象、`list_documents` 的 content 被服务端截断，无法校验原文全量或 SHA；保留旧文档不删，待能完整导出时做原文对照。本文件记录本轮实际可核实的决策和源链接，后续发现差异须原位修订。

- Linear Issue: https://linear.app/xiangshushu/issue/WAR-126
- R0 原 Linear Document（历史资料保留）: https://linear.app/xiangshushu/document/war-126-r03dgs-多视角语义融合框架选型与风险-fde2b4d62d89
- 工作机器 Eric；仓库 `/home/sean/projects/canvas-lab`；应用目标 Blender 5.3 / Studio11
- WAR-121 实测交接: `docs/validation/WAR-121/P1-P3-stage-handoff-20261123.md`；P5 缺失与遮挡证据: `docs/validation/WAR-121/P5-studio11-existing-multiview-20261123.md`

## 目标（用户确认方案 A）

优先建立**完整的空间语义地图 SceneMap**，帮助 Blender Agent 在已有 3DGS 视觉场景中查找房间、家具、墙面、门洞、空间关系，供后续 AutoCam 摄影机动画规划。几何可信时输出简化 Collider；不以完整 Game-ready Mesh 或所有对象 Collider 为阶段前置条件。

- 输入：已有 3DGS Gaussian PLY、相机内/外参、可选粗 Mesh、已有多视角图像及 YOLO 类别实例掩膜。
- 输出方向：`Room / Object / Floor / Portal / Bounds / Confidence / Evidence / Optional Collider`，支持离线预处理、保存、增量视角更新、Blender Agent 查询。
- 区分：二维可识别、三维对象身份、三维空间范围、真实可碰撞几何的不同证据级别。

## R0 框架结论（静态选型，不等于 Eric 运行通过）

| 框架 | 角色 | 已核实要点 | 主要风险与下一步 |
| --- | --- | --- | --- |
| segment-3gs | **主线** | MIT 仓库；PlayCanvas viewer，SAM 接口，多视角扫描，2D mask→Gaussian 空间回投与投票融合；Mock 可不依赖模型。 | 演示工程非 SDK；默认从 SpAItial PLY 和固定中心 16 视角启动，必须实测 Studio11 输入、坐标、相机、实例 ID/持久化数据。 |
| FlashSplat | **精度研究对照** | 利用 splat 的 2D 渲染贡献做 3D 标签求解，无须重训 Gaussian；官方发布 ECCV2024 代码。 | 原始 3DGS 派生研究代码许可约束，官网 TODO 仍列 SAM2 多视角实例关联、其它 3DGS 变体；不得假设开箱即用或可产品化复用。 |
| SAGS/SAGD | 候选备选 | 提供 Gaussian 分割与 3D 语义方案。 | 依赖训练或专用渲染流程的兼容性应按源码核实，当前没有 Eric 可运行证据。 |
| SAGA / Gaussian Grouping | 暂缓 | 基于学习的 3DGS 分组方案。 | 当前目标是复用已有 PLY、低成本离线一次性处理；额外训练成本优先级低。 |

### 官方源码与使用边界

- segment-3gs: https://github.com/risenW/segment-3gs ; README 说明 Node18+，Python3.11+；本机可仅运行 viewer/mock。安装依赖、真实渲染及真实分割仍需执行验收。
- FlashSplat: https://github.com/florinshen/FlashSplat ; LICENSE.md/衍生许可须在任何拷贝进产品前单独审查。
- PlayCanvas 标准 PLY: https://developer.playcanvas.com/user-manual/gaussian-splatting/formats/ply/ ；实际 PLY 是否可以 PlayCanvas 加载要做运行实验。
- Gaussian 专用模型与权重的许可不因主仓库 MIT 而继承 MIT；SAM3 有 gated 权重与额外授权，默认不下载。
- R0 文档与框架描述是静态源码核查，不表示已经运行 SAM3、FlashSplat 或真实 3DGS 语义推理。

## WAR-121 提供的已验证基线（不能覆盖原始证据）

- Studio11 5M Gaussian 视觉场景，500k 采样 Gaussian PLY 与 0.15m 粗 Mesh。
- R2/P2：七视图 YOLO11m-seg CPU 提取 dining table mask + Camera→Gaussian 投影，自动桌面中心约 (1.124,-1.575,0.825)m；验证仅为 **小样本对象定位**。
- P3：简化几何 + 独立 Collider + A* + AutoCam 在 169 帧跟拍中限定 QA 通过；非 Bullet 动态物理或通用语义理解。
- P5：现有另两组视角不能可靠恢复第二把餐椅和沙发的完整碰撞体，遮挡/裁切导致三维尺度与实例对应不可信。高 YOLO confidence 不等于三维真值。

## R1a 阶段验收边界

1. 核实 Eric 上实际输入文件、PLY 结构、相机基准和数据冻结来源；保留 SHA/版本。
2. 固定一个 segment-3gs 开源版本，核实其读取 PLY 的硬性字段、坐标系统、可调用最小入口、Mock/已有 mask 适配的成本。
3. 在**无昂贵 GPU、无大模型下载、无修改原 Blend/PLY**的前提下验证最低限度可运行性。将「PLY header 可解析」「PlayCanvas 真加载」「mask→3D 回投实测」「端到端 SAM 实测」分别标记，不以单项代替其它。
4. 后续 R1b 才比较多视角实例融合准确率/运行成本，优先复用 WAR-121 已冻结的输入和 mask。

## 待决事项与风险

- 实际空间单位/坐标轴/相机矩阵（Blender Camera −Z、PlayCanvas 浏览器空间）需通过已知投影对照检验。
- 500k PLY 为每十个原始 splat 取一、世界坐标已应用，不能直接代表 5M 全质量或完整拓扑。
- segment-3gs 当前面向单个画面 concept/按视角归并；跨空间重复的“椅子A/B”实例身份不保证自动解决，须加多视角数据关联 QA。
- 构造“Room”和“Portal”不能仅依赖 COCO 物体标签；需要与结构几何/自由空间拓扑结合。
- 此阶段不改生产服务、不擅自用 GPU/下载大模型。不要清理其他 Issue 未提交更改。

## 决策记录

- 2026-11-23 用户确认 **A：语义空间地图优先**，执行顺序：R0 本地文档同步 → R1a 输入兼容性与最小验证 → R1b 小样本多视角对照。
- R0 当前是独立选型记录；R1a 原始数据与运行日志应另记本目录，不回写冻结 WAR-121 证据。
