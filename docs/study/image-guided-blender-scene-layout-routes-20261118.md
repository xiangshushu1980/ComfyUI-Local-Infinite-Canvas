# Canvas Lab｜图像引导的 Blender Scene Layout 技术路线（讨论草案）

日期：2026-11-18。设备：Eric。状态：**只读资料核对与路线比较；未批准选型、未运行实验**。本文件是本次讨论的研究结论初稿，而非生产设计决策。没有改动 Canvas/Blender/Director Skill 生产代码，没有运行 H3、图像模型或 GPU。

## 1. 问题与已有事实

- WAR-42 R2 四镜：一个 Blender 场景、15 张 Workbench 关键帧；Shot02 视觉 K 的旧版失败到 v0.2 射线 0/12（显露）和 9/12（由蓝夹遮挡）。几何结果不代表真实支撑、自然人体比例/动作或观众识别；专业审阅 **Not Accepted**。
- WAR-95：Agent↔Blender MCP / bpy 与独立场景构建已验证，已有池与版本；角色 Rig/动作资产历史局部验证，**不是任意动作自然成立**。不要重新建 MCP 或以旧八镜替代四镜 R2。
- 独立 Eric 3D 工程：`/home/sean/projects/3d/docs/plans/scene-layout-study/` 在 2026-10 完成 3 场景×4 路线试验；关系编译、真实网格接触、净空/通路、角色/物件身份链与看图后冻结场景已有能力。Qwen 2.1 Turbo 配置下 12 张严格身份目标图全部未通过；**不代表所有视觉模型无效**。
- `docs/plans/scale-space-execution-repair-20261017/autonomous-reference-validation.md`：无尺寸说明时 Agent 自选锚点→生成 Qwen 参考→灰盒匹配，单个自行车维修站案例主要相对布局近似可读，但**只有一张参考图**；设计阶段缺少已核查的一致多视角。用户已明确要求以后优先开放/无顶场景，不能把 Blender 建成后的顶视图冒充前置多视角输入。
- `docs/plans/reference-to-blender-2026-10-17/README.md`：已写两条图/资产先后顺序、Hunyuan3D 与多帧拟合计划；状态“计划中，未启动”。其中 H3 视频环绕依赖本轮明确禁止的 H3，不列为当前验证前提。
- Canvas Lab `docs/study/web3d-blocking-workbench-survey-20261117.md` 已查多个浏览器导演台（CozyClay、Kunpeng 等），未证实可零集成使用。本轮研究 Scene Layout 算法与输入，不重复 Web3D UI 选型。

**缺口：** 目前可追踪几何是否合法，却缺少对“从图像识别合理物件关系、体积/比例、支撑并视觉闭环”的成熟技术选择。**人物与代理由后续 Blocking 引入**，不是本阶段生成范围。要以可编辑、稳定 ID 的 Blender 场景作为实际 Scene 状态源。

## 2. 外部方案（截至 2026-11-18，公开资料核对；未本机运行）

### 路线 A：视觉先验作为布局提案 + 资产库 + 约束编译与 Blender 反馈（优先）

输入：剧本/空间功能→先生成 **待审场景参考图**（不把图直接视为米制真值）→ VLM/分割+可选深度、法线与目标区域 → 物件清单、scene graph（left-of, front-of, supports, faces, accessible-from）、遮挡和可信度 → 锚点与资产真实尺寸（本机批准模型/Asset Browser/Poly Haven/既有标准人体）→ 3D 仓库既有 relation-layout 编译 → Blender 正投/透视/人物尺度/支撑检查和多视角渲染 → Agent **实际看渲染与原图** 并只修改场景布局候选。

参考：Microsoft Research HoloCode（NeurIPS 2026）采用 Arranger Agent 产出 Blender Python 布局、Modeler Asset Retrieval/物体生成、Refiner 看渲染修代码，**本轮只验证论文主页，未确认公开可运行代码**。SceneSmith (ICML 2026) 文本到可分离、可模拟室内场景有完整代码，但对本案图像忠实度并非同一任务。
外部资料：
- https://www.microsoft.com/en-us/research/publication/holocode-a-code-centric-multi-agent-framework-for-image-to-3d-scene-generation/
- https://github.com/nepfaff/scenesmith
- https://github.com/apple/ml-depth-pro （单图 metric depth 候选；估计仍需尺度锚点）
- https://polyhaven.com/license （CC0 材产可按需使用；现有 Eric 3D 资料已有库）

成熟性：**组件高、端到端新组合中**；自动化：可基于现有 Blender/bpy 与关系编译自动化；运行成本：低～中（VLM/可选视觉模型、CPU Blender），但未做实际计时；集成：低～中；精度：真实尺寸锚点、场景结构与接触可独立测，图像反推隐藏面/绝对尺度无保证。这里所谓低成本是相比多模型全场景生成，不是量化实测。

### 路线 B：单图 → 结构化 3D 场景完整重建（Diorama / Mira-Scene / SceneRig）

- Diorama（ICCV 2025, GitHub MIT）具体流程：开放物件检测与分割 + Metric3D v2 深度和法线 + LMM 场景图 + CAD 检索 + 9DoF 位姿 + 布局优化。输出是可分离、可编辑的简化场景，比直接单张图变一整个浮雕网格更符合 Agent 修改。本机未运行；仓库需要多个模型/权重、PyTorch3D/FAISS GPU 等，示例运行使用 API key；不假定一键本地部署。
  https://3dlg-hcvc.github.io/diorama/ ; https://github.com/3dlg-hcvc/diorama
- Mira-Scene（2026-09 开源，代码 MIT）以分割、深度、canonical coordinates、voxel 与物件 mesh 将单图像素对齐到 3D 实例，提供完整推理管线与 checkpoint；但多个第三方模型/环境，部署与版本整合复杂。论文/官方示例准确率不等于本案角色-桌-道具精度。
  https://github.com/VAST-AI-Research/Mira-Scene
- SceneRig（2026-10 开源，代码 MIT）输出 Blender 场景与物理 settling，能处理支撑/相互关系；官方要求 Linux/CUDA 12.6+、约 150GB 环境与权重、多 Python/PyTorch 环境、默认 Claude API，运行门槛明显更高。
  https://github.com/Red-Fairy/SceneRig

成熟性：Diorama 有论文与代码但工程研究性质；Mira-Scene 有推理代码和权重但较新；SceneRig 更重。自动化可高，部署复杂度中～很高，计算/存储中～高；**都未证实可无改造生成与 R2 对白/道具/人体语义完全一致的 Blender 场景**。优点是未来可直接利用已计算的布局；风险是单图深度不适定、遮挡隐藏物、相机拟合、资产错配、人体/桌面功能关系。

### 路线 C：多视角一致性/视觉几何 → Layout 校准（作为补强，而非首个唯一主线）

先获场景图与物件身份→取得两张以上**同一静态场景真实一致**且相机关系可核对的视图→ VGGT 推断相机、depth/point maps/3D points（或 COLMAP 系列）→再将对象实例、真实尺寸与资产映射到可编辑 Blender Scene → 显式关系及重渲染检查。VGGT 输出的是摄影机/几何点，不自动给稳定可编辑物体实例，更不证明隐藏支撑或动作接触。**从图像生成器分别出多个视角并不保证它们对应同一 3D 世界**；不合格的合成视图只能作为提案，不能混入几何真值。
https://github.com/facebookresearch/vggt

成熟性：几何研究与代码较高，语义实体场景组装仍需工程；自动化中等；运行开销依赖多视图数量/分辨率；集成中等偏高。更适合先验证 A/B 输出的视角一致性，或未来确有一致视频/实拍时提升为主线。

## 3. 推荐顺序及各自解决的问题

**首选讨论 A，B 做现成端到端技术对照，C 做几何核对备选。** 不是先安装三套。先审 Diorama/Mira 的真实结果与输出数据契约，看是否能替代 A 的感知+摆放部分；如果项目部署困难或单图语义缺失，则复用 Eric 3D 已完成的 relation-layout/尺寸合同。

- Scene Layout：只生成建筑环境及可分离物件，检查空间合理性、物件比例/支撑、通道与可用净空；**不生成真实人物或人物代理**。审定后成为供后续 Blocking 使用的共享 Scene 版本。
- Blocking：在共享 Scene 上加入人物 Rig、角色站位、动作、接触、轨迹，**不是 Scene Layout 模型自动解答**；采用已有 Quaternius 同骨架动作候选或其他标准代理，逐帧/连续相位评估。
- Camera / Shot：在前两者基础上选择相机、遮挡与关键视觉信息；射线合格需与实际人物/物件视觉可读性、跨镜连续性区分。允许 Scene/Blocking 发现的失败反馈上游，但不为了某一镜偷偷改已冻结共享布局。

## 4. 未来最小验证设计（**仅待讨论，不启动**）

固定《错过的钥匙》R2 的空间关系和重要对象清单，仅**静态环境及物件布局**：北墙长桌、东门、纸叠、蓝夹、钥匙等。**不在本阶段生成林/周或人物代理**。Agent 无须用户先给坐标，主动提出桌椅/门等物件的合理尺寸与支持面、净空/通道等约束；关键细小道具以轮廓/支撑事实为主，不追求逼真材质。后续 Blocking 才向冻结场景中添加已有代理人物，测试站位、尺度与动作可及性。

比较：1）已有规则/LLM Scene Layout 基线（固定旧失败证据，不覆盖）；2）A 图像约束 + 资产组合候选；3）若 B 环境可行，SceneRig/Mira-Scene 一个分支导入对象实例。采用相同语义约束和同一多视图评估：主参考/相反视角/可见无屋顶顶视、桌/门/道具真实相对比例、支撑面/道具接触、通道净空、相机画面与实际世界几何的差异。严格区分“参考图像构图差”和“世界坐标/物理不合理”。**人物比例、Rig、手部传递、Shot 剪辑等全部排除本阶段**。

可讨论的进入 Blocking 门槛：环境与物件实例身份和数量、独立编辑和保存重开、无漂浮/严重穿插、家具本身尺寸与功能合理性、物件通路与净空、跨视角无重大矛盾、实际渲染视觉复核；缺陷/不确定性明示并由用户审定，不能靠数值 PASS 替代视觉决定。所有候选保留来源图 SHA、对象实例/资产 ID、Camera/Scale 假设、render 与 check 版本、原图和重新渲染图。

## 5. 开放问题（等待用户决定）

1. “场景参考图”是整场唯一视觉目标，还是允许 Agent 用它作布局候选、并以家具/环境资产的合理比例、支撑与通道可行性纠偏？推荐**后者**，否则不合理的 AI 图片容易把错误永久冻结。
2. 第一轮更看重**可编辑的空间/比例可信度**，还是**像素级匹配参考图**？推荐前者，构图相似仍须报告。
3. 仅在讨论决定后，才设计小型运行验证与 GPU/API/资产下载预算；本轮不下载安装，不运行 H3。

## 6. 内部权威资料入口

- Canvas Lab: `docs/validation/WAR-42/r2-four-shot-visual-run-20261118/README.md`、`visual-review-findings.md`
- Canvas Lab: `docs/planning/WAR-95/blender-agent-blocking-v0-proposal.md`
- Canvas Lab: `docs/study/web3d-blocking-workbench-survey-20261117.md`
- Eric 3D: `/home/sean/projects/3d/docs/plans/scene-layout-study/{results,adoption}.md`
- Eric 3D: `/home/sean/projects/3d/docs/plans/scale-space-execution-repair-20261017/autonomous-reference-validation.md`
- Eric 3D: `/home/sean/projects/3d/docs/plans/reference-to-blender-2026-10-17/README.md`
- Eric 3D: `/home/sean/projects/3d/docs/asset-library-workflow.md`

## 7. 补充比较：SceneRig vs Mira-Scene vs Diorama vs SceneSmith（2026-11-18）

用户纠正：SceneRig README 所需约 150GB 为安装环境/模型**硬盘占用**，非显存；不能由此直接视为关键淘汰理由。它真正的运行门槛是 Linux/CUDA 12.6+，多个隔离模型环境、HF gated SAM3/SAM3D 权重和默认 Claude API；是否适合 Eric 现有 4090 运行需实测，不根据容量数字推断 GPU OOM。未安装或运行。

- **SceneRig：图片 → 可编辑 Blender 场景 → 物理反馈修正**。单 RGB（可选 metric depth/intrinsics），识别实例和支持面并产出 scene graph；重建实例 mesh，初始化带度量尺度的场景；按支持依赖顺序进行 physics settle；Agent 识别需要修正的对象/姿态维度，后端有界搜索候选，结合几何对齐和物理模拟评估；构建/检验 Blender 场景，并导出 USD（网格、材质、相机、物理属性等）。论文/项目报告在 44 个 simulation-grounded 场景中与 VIGA 比：实例 ARI 0.878 vs 0.283、OSPA@5 2.4cm vs 4.9cm；80 个场景以 5 秒内物体移动 <50mm 为稳定条件，100% vs 10%。**这些是作者设定测试/基线，不能等同任意室内、人物与家具的通用厘米级精度**。该系统确实比简单脚本 Agent 更完整地将“视觉重建 + 支撑拓扑 + 有界 pose refinement + simulation check”放在一条闭环。
  官方：https://red-fairy.github.io/SceneRig/ ; https://github.com/Red-Fairy/SceneRig ; https://arxiv.org/abs/2610.28585
- **Mira-Scene：图片 → 更精确的物体及图像像素对应布局**。SAM3 分割/深度、canonical coordinate map / point cloud map 的密集对应、mesh、对象装配；实际 `infer_scripts/README.md` **也明确有 gravity/support-aware placement 与 `hangs_from` 语义**，不能把它描述为完全没有支撑功能。作者公布：与 SAM3D 基线 3D-IoU 0.727 vs 0.520、2D-IoU 0.783 vs 0.672（作者测试集），不与 SceneRig 的 OSPA/稳定性直接横向比。完整 inference/checkpoints 已发布；图像精确对齐最值得参考。
  官方：https://github.com/VAST-AI-Research/Mira-Scene ; https://arxiv.org/abs/2609.23796
- **Diorama：最清晰的模块化场景理解 + 语义约束优化**。开放类别实例识别、深度/法线、LMM Scene Graph、墙面平面、CAD 形状检索、9DoF pose 与 semantics-aware layout optimization；更易分别学习“场景理解”和“空间优化”算法，但没有与 SceneRig 同层级的完整仿真稳定验证链。ICCV 2025，有公开阶段运行代码。
  官方：https://3dlg-hcvc.github.io/diorama/ ; https://github.com/3dlg-hcvc/diorama
- **SceneSmith：文字 → 场景的 Agent 规划更强**。设计者/批评者/调度者的多层级建筑布局→家具→小道具，自动补全文本未提及却合乎场景常识的物件，给资产估计物理属性，生成可模拟、可分离物件。ICML 2026 作者报告 <2% inter-object collisions、96% stability 和盲测对基线的高胜率。它的任务起点主要是**文字场景设计**，不是严格还原指定的一张参考图。因此可作为 Canvas Lab 初始 scene design 的另一候选，不应被 Diorama 的“图像重建”选型框架遗漏。
  官方：https://github.com/nepfaff/scenesmith ; https://proceedings.mlr.press/v306/pfaff26a.html
- **VGGT**：高流行度的几何恢复基础模型，Camera/Depth/Point/Track 不是物体语义、真实支撑或可编辑 Scene Layout 的替代品。**HoloCode**（NeurIPS 2026）：论文显示 Blender Python Arranger/Modeler/Refiner 设计很有启发，但尚未据此证实完整开源代码。
  官方：https://github.com/facebookresearch/vggt ; https://www.microsoft.com/en-us/research/publication/holocode-a-code-centric-multi-agent-framework-for-image-to-3d-scene-generation/

### GitHub 当前关注度（2026-11-18 经 GitHub 仓库 API 核对）

VGGT 14645 stars；SceneSmith 656；Mira-Scene 231；Diorama 68；SceneRig 26。不同任务与发布时间，不可将 Star 排名直接当精度或成熟度排名；SceneRig 是 2026-09-28 建仓，Mira-Scene 是 2026-09-20 建仓。SceneRig 论文仅 2026-10-20 发布，在社区层面较新。

### 讨论建议（非批准）

如果首要目标是从**参考图得到可编辑且避免悬空/失稳的 Blender 实例场景**，先深读 **SceneRig** 的 scene graph、support-ordered settle、Agent pose refinement、verifier 及与真实 bpy/Isaac 的接口；并用 **Mira-Scene** 作为图像布局精度对照。**Diorama** 作为模块化感知和语义布局优化的可复用参考，**SceneSmith** 作为文本自主构景的强备选。不要按 150 GB 磁盘量或 GitHub Star 简单决策。所有论文数字不可跨不同评价数据集作胜负推断。当前尚无 R2 实测，不能确定哪条真实最好。

## 8. WAR-96 源码/社区预筛补记（2026-11-18）

**范围**：只评估建筑环境、家具与可编辑道具，不生成人物、代理、Rig 或动作。本阶段仅公共资料/代码静态核验，未装模型权重、未启动推理/GPU、未做 Blender 场景测试。GitHub 仓库通过轻量 `git clone --depth 1 --filter=blob:none` 检出到 Eric `/tmp/war96-source/`，不改变 Canvas Lab 生产仓库。

### 8.1 源码版本与可证实机制

| 项目 | 检出的 Commit | 静态审查结果 |
| --- | --- | --- |
| SceneRig | `2defb4b112d5abce28ab1f2bea8aac014b31533e` | `lib/agents/root.py` 定义 initializer、texture、lighting、composition 和 final settle repair；`lib/tools/geometry/scene_graph.py` 包含支持/父子关系判定；`lib/tools/geometry/initializer_physics.py` 处理物理 settling；`lib/tools/blender/exec.py` 的 `investigate_objects`、`move`、`edit_object_poses`、`check_rules_enforced` 等为 Agent 的闭环接口。生成 .blend。|
| Mira-Scene | `ddfe6de1d2ed1d23745b8852d70fcd515693d856` | `infer_scripts/pipeline.py` 按 stage/manifest 增量运行；`infer_scripts/5_construct_scene.py` 导出 `scene_initial.glb`、`scene.glb`、`scene_with_floor.glb` 及 `scene_optimization.json`；`infer_scripts/README.md` 有可审阅对象 mask、身份和支撑图；GLB 可导入 Blender，但**不是原生 .blend**。 |
| SceneSmith | `67cc408fd38334b4a926efef45e284302ed5055b` | `scenesmith/furniture_agents`、`scenesmith/manipuland_agents`、`scenesmith/agent_utils/physics_validation.py` 有分层物件摆放、渲染与物理复核机制；可研究其 Agent/Critic 和场景设计思想，无需先运行整套模型。 |

### 8.2 官方/复现证据与实际成本

- **SceneRig PR #2**：公开的 H100（driver 580）烟测中，安装约 **19 min**；一张桌面图片 **11 类对象/13 个实例，`--preprocess-only` 约 27 min**；20-step Qwen/LanPaint inpaint 在 sequential CPU offload 下约 **8 min**。**这些不是 RTX 4090 耗时，且 27 min 不包括后续完整 Agent 构景与修正**。同 PR 记录 diffusers 版本不兼容导致原先修补失败，已 pin 0.37.1；结论须绑定 `2defb4b` 及依赖配置。出处：https://github.com/Red-Fairy/SceneRig/pull/2 。
- **SceneRig 调用上界**：`lib/agents/root.py` 的 composition generator 动态预算为 `min(70, 8 + 5*n_objects)` 个工具回合，initializer 默认 20 回合、appearance 各 10 回合；并有 final physics settle repair 上界 16（这些都是预算/上限，**非实测每次都走满**）。因此不宜直接假设实时交互；可以复用独立布局优化/物理验证方法。
- **SceneRig 运行依赖**：官方 README 需要 Linux、CUDA driver 12.6+、多套隔离模型环境、SAM3/SAM3D 访问授权、默认 Claude API；150 GB 是环境/权重磁盘，不是显存。暂未找到 SceneRig **相同预处理任务在 RTX 4090 上**的公开可靠计时，不能按 H100 简单换算。
- **Mira-Scene Issue #5**：复现者报告官方默认 `https://lumina.tripo3d.com/v1` 的 API key 外部获取不明确；`infer_scripts/core/config.py` 确认对 segmentation/environment 和 floor 纹理生成有 `CODEX_API_KEY`/`LUMINA_API_KEY` preflight 校验。完整默认流水线不宜无条件部署。可研究省略 environment/texture 和替换 VLM 后的局部阶段，但**尚未验证可替代运行**。出处：https://github.com/VAST-AI-Research/Mira-Scene/issues/5 。
- **Diorama Issues #3/#4**：复现者称依赖的 CAD 库、检索 embedding、预渲染图、部分权重/数据准备指南尚缺；完整公开仓库不等于可直接复现。先读场景图/9DoF 布局优化，避免安装。出处：https://github.com/3dlg-hcvc/diorama/issues/3 ; https://github.com/3dlg-hcvc/diorama/issues/4 。
- **SceneSmith README**：SAM3D 资产生成要求 32 GB GPU，Hunyuan3D-2 24 GB 但作者明确认为质量较差；完整论文配置建议 45 GB 以上显存。支持从 HSSD 库检索而不生成模型（另需模型库授权/数据）；不要把其完整生成效果等同本机低成本。GitHub Issue #7 中复现者报告桌面小物件阶段未成功（作者追查 Azure API 兼容问题；不能宣称核心布局算法本身必然失败）。出处：https://github.com/nepfaff/scenesmith/issues/7 ; https://github.com/nepfaff/scenesmith 。
- **社区信号**：截至本轮，SceneRig GitHub stars 26，仅 PR #1/#2 两条公开讨论（都属于代码整合/安装修复，不能视为充分第三方独立复现）；Mira-Scene 有推理代码与权重但 API 疑点；SceneSmith 研究成熟度较高、第三方问题更多，但整套管线昂贵；Diorama 缺少关键公开数据。应分别判断「研究方法价值」「端到端能复现」「能集成到 Canvas Lab」，而非同一排名。

### 8.3 Eric 实机只读检查

- WSL2，`Ubuntu 24.04.4 LTS`；`/usr/lib/wsl/lib/nvidia-smi` 检测到 `NVIDIA GeForce RTX 4090`、`24564 MiB`、driver `621.24`；裸 `nvidia-smi` 不在 shell `PATH`。仅确认驱动/GPU 枚举，不等于已验证 CUDA/PyTorch/Isaac 能运行。
- Linux 根文件系统 `/` 尚余约 **28 GB**，挂载盘 `/mnt/i` 尚余约 **277 GB**。SceneRig 默认安装按源码树写入大量环境，**若决定部署必须先设计持久缓存与模型路径**，不可直接在当前根分区安装。
- 当前无 RTX 4090 的 SceneRig 端到端计时；不能推断 H100 27min 对应 4090 多少分钟，也不能把 CPU offload 的 8min 简单按 GPU 比例缩放。

### 8.4 本轮建议（仍待用户决定）

1. **SceneRig：优先研究模块与控制闭环，而不是整包部署**；其单图预处理 H100 27min 已说明不应默认视为快速交互式 Scene Layout 工具。重点提取对象支持 DAG、物理 settle、Agent `investigate→move→rule check` 及 transaction/undo 的实际接入接口。
2. **Mira-Scene：仅研究输入分割与稠密对应生成、可编辑 GLB、gravity/support-aware placement**，确认绕过受限 API 与 mesh 阶段的可能性后再讨论局部部署。
3. **SceneSmith：只读学习分层 Agent/Critic 设计与低成本检索资产路线**；不在 Eric 24GB 4090 上启动官方整套 SAM3D。
4. **Diorama：不部署**，直到关键 CAD/权重/metadata 供应方式核实；可参考 scene graph 与布局优化思路。
5. 当前 **无需用户另开并行 Chat**；3 套仓库已并行完成初步源码检索。下一次决策应先明确是否把 H100 预处理约 27min 的级别视为不可接受，以及是否只运行分段轻量资产/布局测试。本轮任何部署/耗时测试都尚未执行。


## 9. 扩展开源生态：透视参考图 → 俯视图/结构化 plan → Blender 代码（2026-11-18）

**触发**：用户明确不追求细节网格与最终资产，而是辅助影视预演；希望研究成熟工具/Skill，不从零做「一张图→正反打→深度/轮廓→程序化白模」。本节是 GitHub 官方 README、公开项目页和 Issues 的**资料筛选**，未执行任何新项目推理；不把项目宣传示例当独立验收。

### 9.1 直接命中的可复用项目（按作用分组）

| 项目（GitHub） | 公开关注度与证据 | 真实输入 → 输出／可复用组件 | 验证门槛与限制 | 本案建议 |
| --- | --- | --- | --- | --- |
| **YxuanAr/Code-as-Room** | 264 stars；2026 论文 arXiv:2605.18451；Apache-2.0 | **俯视房间图 → scene semantic + relation graph → Blender Python**；Stage 0–12（空间语义、图、房壳代码、大小物体、材质、灯光），有布局规则/代码执行/修复、memory、复跑。另有生成顶视参考图提示词工具。 | 支持矩形/近矩形单间最成熟；资产检索权重/数据、WebUI、benchmark 未公开完备；MLLM/VLM API 调用的延时和费用**尚未实测**；不等于从透视图直接推俯视。 | **首选审查程序化场景编译器与最小裁剪**（可关注 Stage 1–4/7，跳过精细几何/材质）。 https://github.com/YxuanAr/Code-as-Room |
| **EdwinZDZ/scene-view-planner** | 1 star；MIT；标准 Agent `SKILL.md`+Python scripts，2026-09 | 透视图 → **Agent 人工/视觉推断的 plan JSON** → `floorplan.py` 出 PNG/SVG 黑白俯视图 → 指定反打/侧视机位 → 由图生图产生新的视角参考 → `make_grid.py` 四宫格回看。方位严格由 JSON/脚本给出。 | **不是从图像直接测得真实米制/隐藏几何**；反打图片仍由图像生成器猜测，只是规则和核对提示约束，并非三维证明；极少社区验证。 | **可低成本复用 Skill 的任务拆解、plan JSON、俯视绘图、机位语义**，不能当精确自动逆向 3D。 https://github.com/EdwinZDZ/scene-view-planner |
| **Rumeasiyan/roomsmith** | 21 stars，MIT，2026-08 | 房间照片/测量 → 单一 room model → Python 绘制**带尺寸平面、立面、轴测**，再让图像模型生成多个真实观感机位；Agents 分测量/设计/审阅，支持批准与成本上限。 | 主要生成室内设计文档/图像，**不是 Blender 可编辑 mesh 输出**；几何测量不能由单图凭空保证。 | **借“配置为真值，图片只是呈现”策略与审阅门控**。 https://github.com/Rumeasiyan/roomsmith |
| **kobinkempe/floorplan-agent-skill** | 1 star；源码自带 schema/validator | 文字/参考图 → Agent 估计墙、门窗、家具 JSON → deterministic validation、SVG preview、**Sweet Home 3D 可编辑项目**。 | 非 Blender，单图尺度为推测。 | 可借规范与校验，不直接整体引入。 https://github.com/kobinkempe/floorplan-agent-skill |
| **jhkim0759/SceneConductor** | 33 stars，2026 论文与 Skills；GitHub license 检索无 SPDX | 图片 → masks + SAM3D + GALP → Agent 设计矩形房间 → Blender `.blend` 和 5 视角 → relation graph + island refiner。 | 官方 README **约 30 GiB GPU VRAM 峰值、约 50GB 磁盘**，超过 Eric 24 GB；默认 Claude Opus 等成本；尚未 4090 可复现。 | **仅学习 5 视角与局部修订接口**，不先装全套。 https://github.com/jhkim0759/SceneConductor |
| **starryark/ref2scene** | 2 stars，MIT，2026-10 | 参考相片→inventory JSON→物体四视图 prompt→人工 GPT Image 生成+Tripo 3D→拟合 reference camera→headless Blender `.blend`→分阶段 IoU/QC 检验。 | **大量人工浏览器操作和外部 Tripo**，生成物件 mesh 过度；不是一键正反打空间重建。 | 可借**相机拟合、镜头投影核对、图片/物件 identity QA**。 https://github.com/starryark/ref2scene |
| **AdamRolander/WorldBuilder** | 9 stars，2026-11 仍维护，源码 MIT/Blender 插件 GPL | 普通照片→Qwen3-VL/SAM3/SAM3D/MoGe→独立对象+支持/房壳→GLB/Blender/网页 viewer；CPU stage4 可重复优化，独立于 GPU 重建。 | 作者 RTX **5090 32GB** 上约 7min 场景；官方 `docs/HARDWARE.md` 实测 12 图、对象 4–77 时总 70–870s、SAM3D 中位 4.5–6.7s/对象；**24GB 4090「应可运行，但未测试」**，peak allocated ~19–20GB，可能遇到显存碎片；需要 gated 权重/约60GB 磁盘。 | 如果以后要**真正自动图→实例 mesh**，比 150GB/多 Agent 的 SceneRig 更值得列为 4090 候选，但本轮不优先下载。可先研究 CPU stage4 的**支持/摆放**模块。 https://github.com/AdamRolander/WorldBuilder |
| **wangpuyi/SceneCode** | 64 stars，MIT，2026-05 | 文本要求 → 房间 floor_plan + 逐物件 **程序化 Blender 代码** + critic/修复/状态注册，输出可编辑/物理资产。 | 主要 text-to-scene、真实物件生成和物理功能，非图片驱动；复杂程度高于白模需求。 | 学资产级分层代码与 registry，不先全跑。 https://github.com/wangpuyi/SceneCode |
| **shefq/blendrelay-mcp** | 35 stars，MIT，2026-11 活跃 | 把参考图、viewport sketches、局部选区和约束交给 Codex/Claude 驱动 Blender，支持代码编辑、render、场景修改。 | 是 Agent↔Blender **操作工具**，非自动图片→几何；Canvas Lab **已有 MCP/Canvas Agent**，不应重复搭第二套，除非缺明确功能。 | 只对照可复用的参考图/sketch feedback 交互。 https://github.com/shefq/blendrelay-mcp |

### 9.2 图像解析/控制信号：成熟、相对轻量的组件

- 官方 **Depth Anything V2**：普通 RGB→每像素相对深度图。Small Apache-2.0，Base/Large/Giant 非商用 CC-BY-NC-4.0；不能自动输出房间/家具语义图，也不一定米制。https://github.com/DepthAnything/Depth-Anything-V2
- **Microsoft MoGe-2**：RGB→更丰富的 point map/metric depth/法线/相机视角估计，适合补空间前后、地面/墙体推定；尺度仍有误差，不用一张图当完整真实空间。https://github.com/microsoft/MoGe
- **Meta SAM 2**：prompt 或自动 masks，给墙/桌/门/蓝夹等独立区域；需 VLM/标签映射物件身份。https://github.com/facebookresearch/sam2
- **OpenCV Canny/Sobel**：轮廓/边缘可免费从任意图算出（但不自动区分物件/遮挡）；Blender 本身可从**已经生成的确定性白模**输出真实深度 Z、Normal、Object ID、Silhouette/线框，因此**不必对每张 Blender 反打图重新跑深度估计模型**。
- **360°/多图→俯视**类 HorizonNet、SfM/点云融合适用全景或真实重叠视角，不等于任意一张图片能无歧义反推出背后。

### 9.3 推荐两种流程，不应混淆

**A：一张视觉参考（创意意图）优先**：图 → Agent 提取事实/假设与 scene graph → plan JSON（以已知剧本空间关系与真实家具尺寸修正）→ deterministic floorplan PNG/SVG → Blender 程序化白模 → 固定摄影机渲染主视/反打/斜俯视；可用 RGB 参考的 MoGe2/SAM2 作辅助。依赖 Code-as-Room + scene-view-planner/Roomsmith 的核心模式。真正背后的未知信息需明确用户决策/Agent 有标记假设。

**B：结构化 scene plan 优先（空间真值）**：剧本与用户约束 → plan JSON → Blender 灰盒（已有 Eric relation-layout 编译器）→ **由同一 .blend 的真实摄像机**出主/反打/俯视，并可无模型直接渲染深度、法线、mask、轮廓 → 若需要美术感，图像模型在这些严格 control maps 上渲染参考风格；所有视觉效果不反向篡改统一几何。这个流程更快、绝对多视角一致，但从零定义布局时需要 VLM/Agent 的创意先验；适合导演预演。

**关键逻辑**：主视 + 反打 + 俯视若是「分别由图片生成模型独立生成」，**并非同一 3D 几何的可验证证据**；分别生成深度图也无法消除矛盾。应该**先形成共享 scene plan / 简单 3D graybox**，再生成可验证的一致视角；参考图片作为创意提案、不是隐藏面或米制真值。

### 9.4 初步筛选与下一步

1. **优先深入 Code-as-Room 原生 Stage1→4/7 的 schema、输出 Blender code、约束与 repair；对照 Eric 3D 现有 compiler，防止重复造轮子。** 只做代码/README 级比较，不立刻跑整套 13 stage。
2. **对照 scene-view-planner 的 plan JSON/机位几何和 roomsmith 的 single source of truth。** 这些适合直接变成轻量 Agent Skill 子能力，是否需要引入运行时代码视接口契合而定。
3. 轻量观测可选 **MoGe2 + SAM2 + OpenCV**；优先查询 Eric 现有 ComfyUI/缓存是否已有这些模型，不重复下载。
4. WorldBuilder 是将来自动 mesh 的备选（目前官方仅证实 RTX5090/32GB，4090 不实测），SceneConductor / SceneRig / Diorama / 全流程 SceneSmith 暂不列第一批本地部署。
5. 最小实验设计仍以《错过的钥匙》**只建房间/家具/道具**、用户不预填所有坐标、多视角一致为验收，角色/代理稍后 Blocking 阶段才加入。本节仅研究，未经批准不装模型、不跑 GPU/画布/制作视频。

## 10. WAR-96 三项目深入源码审查（2026-11-18，本轮只读）

**审查方式与冻结边界**：Eric `/tmp/war96-source/{Code-as-Room,scene-view-planner,roomsmith}` 均以 GitHub 浅克隆/稀疏检出供静态阅读；无权重/API 调用、无 Blender 场景执行、无生产代码修改。以下「源码确认」仅表示读取代码和样例，**不表示在 Eric 验证可运行或达到作者效果**。外部源码提交分别为：
- Code-as-Room `33e3bfed081dfafa91b9432d1fb7eec7b23b50b3`，Apache-2.0；https://github.com/YxuanAr/Code-as-Room/tree/33e3bfed081dfafa91b9432d1fb7eec7b23b50b3
- scene-view-planner `8e739d8a5c6b5e542c657427b17766a1c1353902`，MIT；https://github.com/EdwinZDZ/scene-view-planner/tree/8e739d8a5c6b5e542c657427b17766a1c1353902
- roomsmith `0e1c042cab0301d270e77575aa2dfbb028a5dab1`，MIT；https://github.com/Rumeasiyan/roomsmith/tree/0e1c042cab0301d270e77575aa2dfbb028a5dab1

### 10.1 Code-as-Room：实际执行路径、输入输出与可裁剪性

| 阶段 | 真实入口/依据（均相对仓库） | 输入 → 输出 / 机制 | 对本案的判断 |
| --- | --- | --- | --- |
| 0（可选） | `run_pipeline.py`, `agent_utils/stage_scene_classifier.py` | 图像场景分类，切换 lab / residential 等 prompt；可强制指定类型 | 非必须；「房间」已由剧本给出 |
| 1 | `agent_utils/stage1/run_stage1.py`; `agent_prompt/Stage1_task`; `agent_utils/validators.py:validate_stage1_schema`; `example/.../stage1/stage1_output.json` | 顶视图 + VLM API → `input_summary`、`scene_scale_understanding.estimated_dimensions`、`decoupled_zones[]`（`object_hierarchy`, major/minor, placement_type, parent）及 `architectural_features[]`；JSON 校验后反馈修正 | **方法可适配**：物体清单/锚点/房壳/「观察 vs 推断」；估计尺寸不是测量真值；不直接支持从透视图计算俯视几何 |
| 2 | `agent_utils/stage2/run_stage2.py:_build_node_skeleton/_merge_skeleton_with_llm/_derive_wall_edges`; `agent_utils/validators.py:validate_stage2_object_centric_schema`; `example/.../stage2/stage2_output.json` | Stage1 → 主图 `nodes[]/edges[]/zone_graphs/global_graph`；小物件在 `minor_objects` sidecar。对象节点有稳定 `id`、`zone_id`、`geometry_hint`；边含 `relation`, `relation_category`, `spatial_signature`, `visual_reasoning`；程序为墙/角附加部分边并校验节点/关系一致性 | **方法高价值、代码需适配**：可采「主要对象/小道具分层、可溯源图」；原图 `centroid` 阈值 `0.22` 推 `against_wall` 是启发式，非米制/支撑验证；80 条边的例图对我们小场景过重 |
| 3 | **主线实际调用** `run_pipeline.py:run_stage3` → `agent_utils/stage3/run_stage3.py:Stage3Runner`；`example/.../stage3/stage3_output.py` | Stage1+2+顶视参考 → VLM 生成独立 `bpy` 代码 → Blender `render_topdown.png` → VLM 分析并改代码、迭代；结果为 `stage3_output.py`、渲染及评分 | **不直接复用执行器**：已存在 Eric 关系布局编译；原生成代码需复查，不应任意直接执行。作者视觉评分不等于支撑/通道/稳定尺度通过 |
| 4 | `agent_utils/stage4/run_stage4.py:Stage4Runner`; `agent_prompt/Stage4_task`, `Stage4_phase_b_task` | Stage3 代码 + Stage1/2 + 图 → Phase A 墙上对象、旋转纠偏；Phase B 重要小物件粗占位、部分 AABB 碰撞调整；输出 `stage4_output.py`、`wall_objects.json`、`stage4_minor_placed.json` | **小道具粗占位思想可适配**；没有理由将墙面装饰等额外需求纳入第一版；静态示例的小物件 sidecar 有记录但放置结果可能为空，不能据输出宣称所有小道具可自动摆对 |
| 5/6 | `agent_utils/stage5_describe.py`, `stage6_geometry.py` | major 描述、细分构件和 `stage6_geometry/geometry_progress.json`、`geometry_output.py` | 为轻量白模**应跳过**，但这影响 7 的直接可用性 |
| 7 | `agent_utils/stage7_small_objects.py:StageSmallObjectsRunner._load_geometry/_load_base_code/PlaneFinder/_resolve_single_item`; `run_pipeline.py:run_stage7` | 依赖 Stage6 的 `geometry_progress.json` detailed_objects / parts（或显式替代同形输入）才能推台面、搁板、椅面，附加小道具；写 `planes.json`、`small_objects.json`、`small_objects_output.py`；按面与占用做纠正 | **不能直接从 Stage4 跳到 7**；要重建 Stage6 格式的简化支持面输入或直接使用 Eric 已有 asset/profile anchor；建议后一种，免克隆复杂流水线 |
| 8–12 | README、`run_pipeline.py`、`agent_utils/stage8_*`–`stage12_*` | 小物件精建模、材质、贴图、灯光与最终渲染 | 第一版不采用；不需要 GPU 资产生成 |

**容易误判的两点**：
1. 仓库还有 `agent_utils/stage3/pipeline.py:Stage3Pipeline` / `validator.py:CodeValidator`，但本轮核对的 **`run_pipeline.py` 主调用是 `Stage3Runner`**，不能把备用实现的检查能力自动归给主执行路径。即使单独检查 `CodeValidator`，尺寸次序/组合相邻等以 warnings 呈现，`is_valid` 主要取决于语法 errors，不是物理验收。
2. 根目录 `IncrementalLayoutEngine.py` 有 `check_overlap`、`find_valid_position`、`add_furniture`：可进行 2D 旋转 AABB 近似碰撞、墙边移动、螺旋搜索，找不到则最多尝试缩小 XY 至约 50%。但在 `run_pipeline.py` 和 `agent_utils/*.py` 中**未发现直接导入该类的调用**；不能说主线默认采用此独立引擎。无论如何，「为了消碰撞悄悄缩小桌子」与我们需保存尺寸/证据的契约冲突，应改为候选差异 + 审阅，而非无条件自动修复。

**真实增量与重复部分**：较 Eric `production/layout.py` / `production/blender/geometry_checks.py`，真正可借的是 (i) 图像→物件语义/主次对象、(ii) VLM 的几何提示/关系生成、(iii) 顶视图反馈与分阶段修正、(iv) 依据表面摆放小物件的 Agent 提示。**已有**的位置求解、真实 mesh 支撑接触、循环检查、`faces` 与矩形通道净空、实例身份/版本追踪不应重写。Code-as-Room 的约束多为程序近似/视觉规则，不证明优于 Eric 真实 mesh 的检验。

**运行成本与社区**：README 明确 Stage1–4 需 OpenAI-compatible text/VLM API、Python3.10+、Blender3.6+/4.x；图像纹理生成另外依赖 API，但本案可不走。Stage3 是多轮 Blender 渲染 + VLM 分析/修复，Stage1/2 也可能 JSON 修复重试，**成本由所选 API、回合数与图片大小决定；无可靠 RTX4090、单场景延迟实测**，不能将「跳过材质」等同零 API 延迟。GitHub issue #1 作者公开确认主要先放代码/Blender 生成流水线，benchmark 数据与检索 checkpoints 尚待后发；当前 issue 列表仅这一条公开议题（另两条为 PR），不能称为充分第三方复现。依据：https://github.com/YxuanAr/Code-as-Room/issues/1 ; https://github.com/YxuanAr/Code-as-Room 。

### 10.2 scene-view-planner：Agent 推断与确定性绘制的分界

- `SKILL.md`、`references/scene_inference.md`：A0 先辨认场所/画面内事实与画面外猜测，对重要未知方向取得人类确认；Agent 才把图像转换为 plan。**这一步没有自动 CV 测量算法。**
- `references/cad_symbols.md`：示例 plan 有 `room.bounds` 或 `room.outline`、`openings[{wall,at,width,kind,hinge}]`、`elements[{type,x,y,w,d,orient}]`、`camera[{x,y,facing}]`。其 `x=东、y=北`，单位可为相对比例，不自动保证米制，且只有二维图块而非 z/支持面/资产 ID/真实房壳。
- `scripts/floorplan.py:draw_room/_draw_opening_symbol/draw_camera/render`：将**已经写好的** plan 绘为 PNG/SVG（含门洞/开门符号与箭头），以 matplotlib 为主；没有透视逆投影、深度估计或房间三维重建器。输入 plan 的正确性依赖 Agent/用户。
- `references/camera_geometry.md`：给了反打、左/右相机方向、箭头解释、左右交换与可见对象提示，**属于 Agent 阅读的推演规则**；不是 3D 遮挡/相机投影求解器。新机位图片来自后续图生图，不能保证像素级几何一致。`scripts/make_grid.py` 是**拼图**而非定量一致性测试。
- **可复用**：将 A0 的「观察/推断/待核」模板和 plan→俯视图脚本改造成 Scene Layout 子技能/草图 QA；相机方向规则可作为 Agent 提示，但正式机位姿态应由 Blender 同一场景决定。完全导入其二维 plan 作为最终合同会丢失米制、Z、稳定资产标识和支撑关系。GitHub 此提交尚无公开 issue，缺少独立反打正确率与耗时证据。https://github.com/EdwinZDZ/scene-view-planner 。

### 10.3 roomsmith：单一空间源与审阅门控，而非真正 3D 多视角

- `engine/room.py:Wall/Opening/Feature/Room.from_config`：以米制墙段、开口 `wall+pos+width+sill+head`、房间形状（矩形、凹室或多边形）为源，`opening_plan_segment`、`nearest_wall` 从墙参数派生；`tests/test_config.py` 覆盖轮廓面积、门洞、立面误归属（角点触碰）；**有实际二维几何代码**。
- `config/templates/room.yml`、`engine/drawings.py`：从同一房间配置绘制平面、立面、轴测示意。`engine/prompts.py` / `engine/render.py` 把图与相机叙述喂给图像生成 backend；输出写实图仍是概率生成，不是同一 Blender 模型真实相机渲染，生成图可能改变门窗或空间。
- `engine/project.py:GATES/Project.approve/require`、`engine/render.py:dry_run/choose_backend/spent`：审批 `brief → room-model → direction-set → pilot → spend → report`；首个 direction 先审再批量，付费 API 有额度上限、账本/明确 gate；`STATE.json` 留审批记录。这是本案**最值得借的交互治理设计**，但 Canvas/Director 已有 Review/候选差异机制，不应引入第二套有冲突的状态系统。
- **取舍**：只借单一空间模型的墙/门表达及分级审阅经验；不复制整套室内设计 Agent、真实感渲染/报告、付费图片调用。当前提交无公开 GitHub issue，官方示例与宣称不等于第三方独立一致性证据。https://github.com/Rumeasiyan/roomsmith 。

### 10.4 对照分级（直接可用 / 适配后使用 / 只借思想）

| 部件 | 级别 | 原因与接入位置 |
| --- | --- | --- |
| Eric `production/layout.py` + `geometry_checks.py` + 现有 Blender/MCP | **直接复用现有能力** | 真正的关系定位、实际网格接触/通路与版本证据；不在 WAR-96 另建引擎 |
| scene-view-planner `scripts/floorplan.py` | **可直接试作独立预览工具；正式集成需适配** | 仅依赖 Matplotlib 的 plan PNG/SVG；需从我们的 canonical 坐标/对象生成其输入，不把其 plan 反向当唯一真值 |
| scene-view-planner `SKILL.md`、`references/*.md` | **轻量适配/择要借鉴** | Agent 冷启动空间推断、机位语义、观察与假设分离；避免逐字拼一套互相冲突的控制规则 |
| Code-as-Room Stage1/2 的 prompt + node/edge schema | **借思路与部分字段，需适配** | 最匹配的语义提案能力，但原 VLM 预期**顶视图**，坐标归一化、关系枚举和 Eric 现有契约不同 |
| Code-as-Room Stage3/4 生成代码及修复 | **只借思路，不整体导入** | 由现有 Blender 编译/QA 替代；尺寸/关系违规必须返回待审差异 |
| Code-as-Room Stage7 代码 | **不直接复用；参考表面/占用算法** | 强依赖 Stage6 detailed parts；Eric 原生 support anchors 更经济 |
| roomsmith `engine/room.py` 与审批门控 | **空间契约/审阅借鉴** | 房壳参数与独立确认有用，但非 Blender 场景引擎；避免复制现有 Review 系统 |
| 独立 AI 正反打、深度估计 | **仅作参考候选，不作一致性证据** | 同图生成器多次采样不保证共用一套隐藏三维几何 |

## 11. A/B 路线判定与第一版推荐（设计候选，尚未批准）

| 比较 | A 图片优先：RGB→语义→plan→Blender | B 布局优先：文本/约束→plan→Blender |
| --- | --- | --- |
| 初始视觉合理性 | 通常更易给出符合美学与生活经验的摆设提案；但隐藏面、遮挡、尺寸由模型猜 | Agent 起稿更依赖知识/提示；可把参考图用于**提案前**的观察或**提案后**的视觉评审 |
| 空间/尺度可信度 | 最终**必须**回到同一个几何 plan 与 Blender 检验，不能信图像深度 | 更容易从一开始建立硬约束与度量锚点；模型的布局常识仍要审阅 |
| 多视图一致性 | 独立 AI 图片不保证，编译成同一 .blend 后才能核对 | **强项**：从同一 .blend 摄像机导出 RGB/Z/normal/ID-mask/edge |
| 自治性/成本 | 可能需要先生成图 + VLM 分析 + 多轮修复，API 成本/速度未知 | 最小版只需 Agent 出结构化布局 + 本机 CPU Blender；若额外图像生成属独立可选成本 |
| 局部修订 | 原图重新反推可能改变无关对象，需靠稳定 ID 锁定 | 只改特定实例/墙段/关系，容易 diff / candidate / revert |
| 对当前基础重复 | Code-as-Room 整体编译器与本机重叠大 | 复用最多，新增面积最小 |

**建议第一版选择「B 为几何主线、A 作为可选视觉提案」的混合架构**，不是禁用图片：
```text
剧本空间约束 + [可选一张 AI 场景参考图]
          ↓ Agent（观察/推断/约束，语义 Scene Graph）
Layout Proposal（版本化对象 ID、米制假设、墙/门、支撑/相对关系）
          ↓ 单一 source-of-truth + 用户确认必要假设
Eric 现有 relation-layout compiler + 最薄 room-shell / primitive 适配
          ↓
可编辑的冻结 .blend + 几何/支撑/通路检查
          ↓ 同一 .blend 真实相机/同一 scene_version
俯视 / 主视 / 反打 / 斜轴测 + Z、Normal、Object Mask、轮廓
          ↓
Agent 看图 + 人工确认 → 局部 Proposal 修改 → 重编译/复核
```
**正确区分真值**：在规划时 Proposal 是提案的结构化单一源；冻结后 Blender 场景的**实际 mesh/transform 是运行时几何事实**，需留下 proposal→compiler→.blend→render 的版本链。不能让修改后的 plan 与用户手动编辑的 .blend 同时成为两个互相竞争的真值，检测到差异应通过修订/重新采纳解决。

**最小新数据层（暂不定生产 Schema）**：`scene_id`, `revision`, `source_refs`（剧本/图片 SHA）, `axes`（X 东/Y 北/Z 上、米）, `room`（四壁/高度/墙厚）, `openings`（门与墙/沿墙位置/净空）, `objects`（稳定 ID、类别、`size_m`、形状/资产引用）, `relations`（support_on、relative_to、faces 等映射）, `assumptions`（observed/inferred/user_fixed、置信和待确认）, `views`（3 个候选复核相机）。这是**Agent 提案接口**而非代替 `/home/sean/projects/3d/docs/examples/scene-layout/layout.json` 的现有执行合同；适配器把被认可的内容编译为已有 manifest/profile/relation 结构。

**已有充分部分**：Eric `production/layout.py` 和回读几何验证已有实例相对关系、支撑 anchor、朝向、矩形 lane、循环检查；`docs/plans/scene-layout-study/adoption.md` 有 W04 已验收案例；Canvas Lab WAR-72/WAR-42 已有白模渲染/多视角证据。**不应先重写 Blender MCP、放置求解器、支撑/碰撞检查或 Review 管线。**

**需要先核实是否有现成接线，再决定开发的最小薄层**：(a) Scene Proposal→现有 manifest/profile/layout 的 ID/单位映射；(b) 参数化四壁、东门洞与可隐藏顶面（旧 WAR-72 已有场景脚本，优先提取能力而非重做）；(c) 3–4 台固定预览相机及 depth/normal/mask/outline 输出的组合调用（Blender 原生能力，未证明 Canvas Lab 已封装为一键工具）；(d) 把几何违规/图像差异定位成 object-level 候选修改而不是全场景重生；(e) 平面图预览/假设门控 Agent 指令。**目前不授权实现**。

## 12. 《错过的钥匙》最小静态实验方案（仅计划，未经批准不得运行）

**冻结范围**：同一单间，北墙长桌、东墙门、桌面纸叠、蓝色文件夹、钥匙；地面/四壁。**没有林、周、人物 proxy、Rig、动作、手部接触、Shot Plan 改动**。没有美术材质、精细建模或模型下载。所有数值先作 `proposal assumptions`，用户批准前不固化为剧本事实。

- **场景候选尺度**（待复核）：房间东西 5.0m、南北 4.0m、高 2.8m；长桌约 2.0×0.8×0.75m，靠北墙；东墙门洞宽约 0.9m，位置允许通向桌前通路。默认 X 东/Y 北/Z 上，原点房间中心。墙厚、门铰方向和门扇是否需要实体先标为假设。
- **独立稳定 ID**：`room_shell`、`east_door`、`north_table`、`paper_stack`、`blue_folder`、`key_K`。纸、文件夹、钥匙均按桌面支持关系，位置独立，K 不因视角变化而移动。只要求轮廓/接触/比例可读，不追求复杂 key mesh。
- **最小路线**：先 A0 读剧本事实/空间冻结说明→Agent 不要求用户填写每个坐标，给一次候选 plan、可解释位置与尺寸假设→执行之前的人类 review gate。获批准后才由既有编译器+薄适配输出灰盒，做 3 个相机视图（主参考方向、180° 反打、正俯视；可选斜轴测），所有视角引用同一 `.blend` 和同一实例 ID。可导出真实 Z/Normal/Object ID/轮廓来查几何；单独图像模型渲染**不参与几何证据**。
- **可选对照 A**：如果经用户同意且有合规的单张场景参考图，再做一次 VLM 的图像语义提案，将**同一批对象**提取到候选 plan；与 B 仅比较布局合理性/需要人工修订量。不为了对照额外训练或安装重型图像模型。不要将图片优先视为已经选定。
- **验收表**：①实例 ID、类别和数量/开口墙面正确；②尺寸/桌高/门宽符合已确认约束；③实际网格支撑、无严重穿插/漂浮、门-桌通道仍通；④能在 Blender 选择/移动单个物件并恢复，保存重开后 ID 不漂移；⑤相机视角关系、门桌位置、物件身份均来自同一三维模型；⑥三视图经 Agent 和人类审阅，明确记录可辨识性、估计尺寸及隐藏面假设；⑦修改文件夹/门的位置时能给出清楚 diff，原版可保留。精确数值容差和视觉 PASS 阈值在执行前定，不继承未经本案验证的其它项目指标。
- **证据设计**：正式运行时才创建单独版本目录（建议 `docs/validation/WAR-96/` 或现有约定位置），保留 brief/冻结约束、参考图 SHA、proposal JSON、asset/manifest/profile/hash、编译代码与参数、Blender 版本、`.blend`、同场景 views 与 pass、检查输出、Agent 与用户审阅差异、耗时/API 用量；大型图片/.blend 遵守仓库二进制忽略规则。失败也留独立证据，不覆盖先前 WAR-42/WAR-72。

**预先排除**：不运行 Code-as-Room 1–12 全链，不直连 Stage7（缺 Stage6），不安装 SceneRig/Mira/WorldBuilder/权重，不运行 H3、ComfyUI、GPU；不改 WAR-35/37/42 或 Canvas Agent 生产代码；不建人物/代理。未核验是否有可直接复用的房壳/视图导出包装器之前，不能承诺「零新代码」；但**新增范围应仅是适配与 Agent 决策层，而非重建布局引擎**。

**当前建议待用户审阅的决策**：
1. 接受「结构化 Plan 优先，图片可作为一张创意种子/视觉提案，不作几何真值」？
2. 首个实验是否只做 B 的四壁+门+桌面静物，待基线验证通过再决定是否增加 A 单图提案对照？
3. 视觉输出先选 3 个同场景视角 + 物体 mask/轮廓（depth/normal 按需），不先开发风格化正反打图片生成？


## 13. 用户路线确认与 B0/B1 静态基线实测（2026-11-18）

用户确认采用 §11–12 的三项推荐：结构化 B 为几何主线，AI 单张场景图仅为可选创意提案；先单独做《错过的钥匙》无人物静态 B 基线，再决定 A 的单图对照；使用同一 .blend 导出主视/反打/俯视及语义色块遮罩/轮廓，depth/normal 按需。本节更新上文“尚未批准”描述：**B 路线选择和有界最小实验现已批准并执行；A 对照尚未批准。**

**实验权威报告（Eric）：**docs/validation/WAR-96/README.md。保存两轮 .blend 和完整输入、工具脚本、哈希、三视 × RGB/色块遮罩/二维轮廓、MCP 日志。B0 RGB 因严重过曝判 FAIL；B1 仅改灯光/曝光与反打机位，保留所有实际 mesh、变换和编译源不变。B1 在已限定的低模/包围盒/接触关系/单 MCP 会话重开层面完成技术基线；视觉分辨率为 640×400，Cycles CPU 每 RGB 仅 5 samples，仍有明显噪声。两次池清理报告 PowerShell SIGTERM 告警，MCP 生命周期不算完全通过。

**特定边界与未证项：**调用了现有关系编译器的 Python 接口，但本轮使用的程序化 proxy manifest/profile **不是正式 ready manifest 或基于真实 prepared mesh 测量的资产记录**；房壳/门洞由隔离薄适配器生成；支持与 lane 目前只有有限 AABB/尺寸审计，不等于整个 full-mesh 接触、物理稳定或完整通道证明；色块遮罩不是精确整数 Object-ID AOV；仅在同一 MCP 会话重开，未用独立新进程复核；未作人体 Blocking、A 图片提案对照、真实观众视觉测试或正式制作集成。

冻结 B1 工程 SHA-256：4f1379486f678a5017a11ef0ca029f37ae6285f340a4830e14a575e626f72aa3；九图拼图 run2/contact-sheet.png SHA-256：7669e1c846ae1325289853bc9255319b8ae63bea9c6a5a81f320a0cc02a9049e。下一门控为用户审阅九图场景比例/布局/反打；B 基线验证通过不等于自动批准 A 或生产代码修改。Eric 工作区有其他任务在途变更，本次未提交 Git/未 push，PNG/blend 保存在本机并经该目录 .gitignore 排除提交。


## 14. A1 图片引导的第一轮真实实测（2026-11-18）

因用户确认下一轮研究重点为「图片→Scene Proposal」，在 Eric 上仅生成**一张 Qwen Image 2.1 Turbo INT8 场景图**（1024×576 / 8 steps / seed 96111802），保存原 PNG、工作流 receipt 和 GPU 租约释放证据。原图 SHA `ee02e80157f45940b6825a2c1ce89b3a13981095bc13ac9a47cf943e888846ca`。独立 Codex 视觉 Agent **只收到 PNG，不收到剧本和原图 prompt**，识别 7 类对象、8 条候选关系；原始视觉观察 SHA `ad2a11835d42f7b3231e8032485e87a56ef7c14c637b6507e1ed0de22d1810eb`。

正例：一张概念图可提供比现有低模更自然的家具比例/组合，识别到桌椅、储物柜、搁板、文件、蓝夹等。负例：图像将门和桌表现为同一面后墙，**不满足**冻结的「北墙长桌/东墙门」；不能可靠看出银色钥匙 K；从单图无法确定绝对方位/未见墙面的准确尺寸。盲提取还出现一条桌椅前后关系可能反向的候选，8 条关系不能直接视作 8 条有效规则。**A1 只可作 composition-only 提案，未获批准转 Blender**；没有运行 A1 Blender 或触发 H3/人物代理。完整实验与源路径：`docs/validation/WAR-96/image-guided-a1/README.md`、`scene-proposal-a1.json`、`comparison-a1.json`。

已在真实 Canvas Lab 画布（项目 `BjDW-xgNb_3E5WpH1QZj3`）追加 **1 张图片、2 个文本节点**（旧 23→新 26，旧节点全保留）。发布证据 `docs/validation/WAR-96/image-guided-a1/canvas-publication-a1.json`，SHA `9c4e593a972d3774c0c854a2041cd35c482cb4d04b65f3c528a5d48747a45673`。下一步应在用户审阅后在**定向改参考图（检验生成图可满足空间硬约束）**与**保留图像美学建议、由剧本结构化纠偏（快速融合，但不称图片还原）**之间选一个，不默认训练/安装重建模型，也不重做旧 B 证明。研究证据仍只在 Eric 工作树，未 Git commit/push。


## 15. 方案 X：单张图片 → 一致性参考体 → Blender（X1 初次执行，跨 2026-11-18／19）

用户明确：**目标不是把 AI 自动重建结果直接作为 Blender 生产模型**，而是以粗三维模型为位置/比例的**一致性参考**，让 Blender Agent 自行摆模型；模型可从任意机位渲染深度图，但未见面的几何必须标明推测。明确停止“三张独立生图＋抽卡”作为主线，转为“单张概念图 → 空间参考/深度 → 冻结剧本纠偏 → Blender 白模与多角度验证”。

Eric 实际发现已安装 DA3 Base（517MB）、ComfyUI DA3 mono/multiview/GLB 原生节点，以及既有 **`3d/.agents/skills/depth-guided-scene-layout`**，无需新建同质 Skill。正式 DA3 mono 504px / fp16 一次执行准备已冻结，但本轮实际 ComfyUI GPU 空闲只有约 7.9GiB，未达到保守的 15GB 准入门限；**在获取租约/提交前终止，未得到 DA3 深度、置信图或 GLB**。旧技能的已有历史证据也不是对本次办公室的验证，不能混用。

为提供可审阅工作成果，在**不使用 GPU**条件下从 A1 真图的独立 VLM 观察、人工近似像素 ROI 和假设尺寸生成**两版明确是 Agent 估计的盒体参考模型**：

- 图像忠实版：后墙长桌与同墙门，纸、蓝夹、椅、柜、搁板；图中不能辨认 K，故不伪造 K。
- 剧本融合版：保留图片的家具组合/比例建议，但由用户冻结剧本决定北桌、东墙门和唯一 K。修改来源单独标识。

两版均导出 `OBJ/MTL/JSON`，用独立 CPU NumPy 射线-包围盒渲染器产生正/反（剖切）/俯/侧 RGB、8-bit/16-bit 深度，4 机位共享一套几何，证明**所构建的粗体块本身**具备多机位一致深度，不证明模型从图像自主恢复了空间真值。首次俯视机位方向旋转问题保留为 R1 失败证据；R2 已修正。拟通过既有隔离 Blender MCP 建场，但真实执行遭遇 Blender 5.2 compositing API（`Scene.node_tree`、旧 `CompositorNodeMapRange` 已移除）和 MCP 初始化连续超时，**本轮没有可验收的 Blender 原生 depth 或 .blend**，失败原件保留。

已通过正式 Canvas Agent API 把两版四机位对照、俯视及融合深度上到当前 WAR-96 画布，旧 26 节点不变，新增 4 图 + 1 TXT（26→31）。权威详细结果：`docs/validation/WAR-96/consistency-x1/README.md`（包含 ROI/假设、真正的生成方法、固定深度量程、未验收项及失败证据）。待后续资源/Blender MCP 稳定，再完成真正的“DA3 模型输出→Blender Agent 量化摆位→与纯文字基线比较”，**X1 不是最终端到端 PASS**。

## 16. X2：结构化布局控制参考→单张 Qwen 办公室（2026-11-19，已执行）

用户明确授权在已有 B/X1 参考上测试 **“先控布局，Qwen 只负责真实比例、美学和细节”**。本轮复用 X1 剧本融合版的同一结构化场景假设（北墙长桌、东墙门、纸叠/蓝文件夹/唯一 K、西侧柜/架、桌前椅），CPU 生成俯视与主透视两种视觉约束参考，**未重新运行 B/X1、未改生产代码或重建 Skill**。

Eric 本机 `qwen-image-v1/general` 预检确认两份 PNG 真实接入 `TextEncodeQwenImage21.images.image_1/2`，而非未生效的文字描述；但 Qwen 图像条件不是几何强锁，是否保持拓扑只能看真实输出。真实 Qwen 2.1 Turbo INT8、1024×576、8 steps、seed `96111802`，GPU Hive 独立租约保护下原生 ComfyUI `/prompt` **实际仅提交一次**，输出 SHA-256 `f1d7904f099b0d711d27d8c8566f04a61841a8e3bec07921c37e29087267e5f5`。原 Workflow Skill runner 因无真实 Codex host ID，在提交前失败；已保留失败证据，随后直接走同一已验证的 ComfyUI 节点图，不冒用身份。模型缓存由官方空闲 `/free` 释放，不杀进程，最终租约释放。

**图像级有限结论**：X2 图能看到背面北墙桌、正交东墙单门、白纸/蓝夹/银钥匙 K，空椅/西侧柜架及门到桌前空地；改善 A1 自由生图的同墙门和 K 不可辨问题。X2 风格略像 CG 白模，A1 照片质感更强；关键物体可辨不等于真实比例/隐藏面/正反打准确。相同 seed、但 prompt 与 reference 都变化，因此不是隔离参考图贡献的严格因果实验。**X2 的单图可见约束有限 PASS；DA3/Blender 真三维一致性和用户审阅仍 UNKNOWN。**

同一原 Canvas Lab 画布追加 X2 控制图及文本 **31→37**、真实生成图/A1 对照及说明 **37→41**，原旧节点及连线回读未变；只追加、未覆盖。详细权威报告、原始 prompt/预检工作流/真实执行 workflow/PNG、完整模型 SHA、失败记录、GPU lease/history、Canvas node receipt 位于 Eric `docs/validation/WAR-96/controlled-x2/README.md`。未 Git commit/push，无异机备份。本步骤完成不意味着 WAR-96 总任务 Done。

## §16｜007 / X3：DA3 单图真实深度、GLB 与 Blender（2026-11-19）

复用 X2 冻结场景图，在 Eric RTX 4090/Hive 真实独占 gpu:0 租约下运行 **一次** DA3 Base fp16 mono 504px，真实获得归一化深度图、相对置信图与 2.5D GLB；Comfy history `success`，租约已释放。单视 GLB 的手工 ROI 顶点平面拟合：地板/北墙约 86.64°、地板/东墙 89.74°、北墙/东墙 88.42°、桌面/地板 4.17°，说明模型保留了可见办公室结构的近正交关系；但模型无可用相机标定和米制尺度，也没有隐藏面的可靠真值。

经现有 Blender MCP 独立实例直接导入原 GLB，与**冻结 X1 剧本融合脚本白模**在同一 `.blend` 分离集合，生成双方各三视。正视中的主要家具能识别，反打出现 2.5D 表面缺失/褶皱；白模北桌/东门/纸蓝夹唯一 K 的多视角关系来自冻结脚本而非 DA3 自动恢复。因此**数据传递与正面结构诊断可用；DA3→可编辑米制 Blender 房间的自动配准、门洞/钥匙语义、隐藏反打一致性尚不通过**。以 DA3 作为视觉参考和几何异常提示，保留 Scene Proposal/Blender compiler 管拓扑与约束，更适合现阶段。

权威详细实验记录：`docs/validation/WAR-96/da3-blender-007/README.md`。Canvas Lab 追加 007 六图，旧节点保留；主 Markdown 由 Canvas Agent schema 不支持，未额外创建 TXT。下一个实验号 008。所有媒体及 .blend 仅存 Eric；无 H3、无生产修改。WAR-96 保持 In Progress。
