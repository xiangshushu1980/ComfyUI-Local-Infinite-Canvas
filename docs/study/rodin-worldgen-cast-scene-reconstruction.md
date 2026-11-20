# WAR-101｜Rodin WorldGen / CAST：单图拆物体与可编辑场景忠实重建评估

日期：2026-11-20｜机器：Eric｜项目：Canvas Lab｜状态：**已完成五轮本地 CPU 局部实验；已发布独立研究画布，实例分割与整椅配准/原 Agent A/B 仍未证明**
Linear：https://linear.app/xiangshushu/issue/WAR-101
边界：没有安装模型、下载权重、启动 GPU/ComfyUI、调用云端生成、上传场景图、充值/使用付费积分、修改生产代码；只读核验文件和公开资料。
证据级别：**O** 官方论文/官网/当前公开接口；**U** 社区用户陈述，未有同图可复现样本；**I** 我方推断/方案；**?** 尚未证实。

## 2026-11-20 新执行边界：只考虑 Eric 本地方案（取代下方在线试验建议）

用户明确本轮仅考虑本地可执行的单图忠实 3D 重建，不使用 Rodin WorldGen 在线服务或其他云端生成，即使存在免费额度也不作为本轮路线；不登录、不上传参考图、不付费或领取免费生成额度、不测试 WorldGen 导出。此前“路线 A 在线对照优先／低成本试用”“路线 C 单件 Rodin 云生成”均**暂停、不执行**，留为历史桌面研究而非当前下一步。WorldGen 只保留其公开架构与对象级处理思路作为参考，不能声称已在 Eric 本地验证它的生成质量。

**当前首选（以紧随其后的「DA3 原位可见网格 → Blender」新决策为准）**：复用现成 Qwen 冻结图、DA3 深度/置信/可见网格，首先确认原坐标/相机下的 Blender 导入、分件编辑及图像忠实度；CAST 分割、6D 配准和形态补全仅为证据显示有必要后的候选分支。正式 CAST ObjectGen/AlignGen 权重/代码尚未证实开放，不以“部署 CAST”作为可执行前提，非官方 POC 只能分模块审计、不得当完整复现。优先设计 CPU/已安装工具能够运行的原图三椅餐厅可复现对照，新增开源模型安装/GPU/代码修改仍需独立授权。WAR-96、WAR-102 的广义目标不变。

## 2026-11-20 路线调整｜优先验证 DA3 原位可见网格 → Blender 独立可编辑场景（待执行）

**触发原因与决策（来自本次用户讨论）**：前五轮用 DA3 局部点云分割并拟合代理椅子，反复遇到座面污染与不可信几何。新路线先回答一个更直接的问题：**DA3 已输出的同坐标系可见表面，是否能保留相对位置，直接在 Blender 形成可分件编辑且原视角基本忠实的场景？** 暂停把“整椅 6D 配准/语义模型安装/CAST 借鉴”当成下一步前置条件；只有直接网格路线不满足验收时才有针对性恢复。原五轮结果维持冻结，不算已验证新路线。

- **复用材料**：WAR-96 012/014 冻结餐厅原图、DA3 的 depth/confidence/`surface.glb`、已生成 PLY/OBJ、现有 Blender 与原 Agent 简模基线；源文件只读，不修改 WAR-96。特别注意：`surface.glb` 可能**已包含可见表面三角网格和 UV**，先查 mesh primitive、面片、纹理/坐标和相机信息，**不要无谓重做点云→Mesh**。014 已导入 GLB 但沿 X 轴移 9 个单位放在 `ACTUAL_DA3_VISIBLE_ONLY_UNREGISTERED`，因此之前的导入展示**不能作为原位可编辑场景成功证据**。
- **第一步：CPU 原位导入/可回读**：在 WAR-101 独立工作目录新建 Blender `.blend`，保持 DA3 原始坐标及必要的相机转换；检查原图相机到网格的重投影/姿态，核对 mesh 是否只有单视角表面或带背景大面片。先验证完整表面本身；暂不下载新模型。
- **第二步：分件可编辑**：尝试 Blender 既有功能/材质/几何邻接与人工掩码把桌、前左椅、其余可见椅及地面拆成独立 Mesh，保留世界坐标；测试单独移动/隐藏一个对象时其他物体变换不变、保存重开仍可编辑。必要时检查社区 DA3-Blender 插件对导入/分割的支持及版本/依赖，但**插件效果不等于已经实测**，不可默认需安装权重或运行 GPU。
- **第三步：量化质量并决定分支**：在相同源相机下比较图像重投影/物体轮廓/遮挡与原图；从侧面检查破洞、拉伸、浮动层、不可见背面；记录对象数（原图可证实三椅）、相对坐标是否保留、对象独立性、操作时长和失败图。若直接网格提供合理原位编辑骨架，Agent 只做语义修正和缺失面/资产替换；若网格不可分、表面畸变或相机不自洽，再以证据决定恢复语义分割、简模配准或 CAST 类方法。
- **边界与产物**：纯本地优先 CPU；普通 Python 库可安装，**新模型权重、GPU、云端调用及生产代码修改仍须单独批准**；不重跑 DA3、不修改 WAR-96/016、不覆盖冻结输入。将脚本、Blender 文件、原图 A/B、结果、局限及粗略时长写入 WAR-101 新验证目录；更新本研究 Markdown 和 Linear 当前状态；向 WAR-101 独立画布 `coD6mFizSohl4Bl0sx_mm` 发布对照。此处为已确定的**下一轮执行方案**，**尚未执行导入/分件/对照**。

## 2026-11-20｜WAR-101 后续本地 CPU 证据（实验事实优先于早期“未执行”历史说明）

- 第一轮 CPU 实验已从 012 餐厅 DA3 GLB 的 132,307 个可见顶点中按图像 UV 提取左后椅背横木 **980 点**，显示图像像素与该 GLB 内部相对几何可对应；**不是**整椅姿态恢复或白模 A/B 改善。入口：`docs/validation/WAR-101/da3-local-chair-spike-20261120/README.md`。
- 第二轮纯 CPU 实际提取同椅背多部件 **1,428 个候选可见点**，以及较少遮挡的前左椅子四部分 **2,960 个候选可见点**；用两块地面候选 ROI 的 DA3 相对坐标拟合平面，**4,714 / 4,797 点**在固定阈值 0.008 内，内点 98.27%，RMS 0.00173 相对单位。ROI 为人工粗掩码，可能混入其他木质家具；座面法线与地面法线的绝对点积仅 0.769，另一组竖条方向也不稳定，故**整椅 6D 位姿、原图真实精度、相机/Blender 房间配准及优于 Agent 基线均尚未证明**。详细结果、脚本、叠图与局部 PLY：`docs/validation/WAR-101/da3-local-chair-extension-20261120/README.md`。
- 第三轮独立 CPU 实验已尝试更窄的手工可见部件 ROI、局部 3D 异常点过滤、地面-立柱几何约束，以及**与现有 014 结构/尺寸相同的单椅简模**局部 A/B。前左椅候选点从 2,960 收紧为 2,807，左后从 1,428 收紧为 1,118（不等于严格实例分割成功）；前左椅背柱方向与地面法线绝对点积 **0.989 / 0.993**，横木方向与地面法线约 **0.047**，但座面法线对地面只有 **0.759**。座面候选 1,182 点只有 **304（25.7%）** 落在 ±0.006 DA3 单位的最佳地面平行高度带，且自由 RANSAC 主平面与地面法线绝对点积仅 **0.145**。由此可见**可见椅背线索好于座面/遮挡区域的三维一致性**。
- 同图 CPU 简模自洽比较：A 横木/立柱初始化、B 三锚点拟合，内部 3D 锚点 RMS **0.02101 → 0.01812 DA3 相对单位**（仅改善约 13.7%），未参与拟合的部分座面 patch 相对于简模中心投影距离仍约 **85.2 → 79.7 px**；叠图明确显示**整椅座面不贴合源图**，且原 014 Agent 的 Blender 房间坐标/自定镜头尚未与 DA3 源图机位标定，**不是“优于原 Agent”的 A/B**，不能宣称整体姿态恢复成功。已有 OBJ 六个具名代理部件，但未在 Blender 重开测试。资料：`docs/validation/WAR-101/da3-chair-mask-pose-cpu-20261120/README.md`（程序、参数、JSON、PLY、OBJ、四宫格）。**本轮无 GPU、云调用、依赖安装或 WAR-96/生产文件变更**。
- 第四轮利用 Eric 已装 **OpenCV 5.0.0 GrabCut（CPU，7 次迭代）**，以前左椅六块可见人工核心作前景、手工明确桌面排除区：人工核心 **16,886 像素**，GrabCut 输出 **53,213 像素**，新增 **36,523 像素**大量误选桌下阴影/空隙；源 GLB 反投影得到 11,312 候选点，不可视作真实椅子实例。座面法线对地面绝对点积仍约 **0.7563 → 0.7563**，最佳水平高度带占比约 **25.90% → 25.91%**。人工桌面硬排除区零误选是**强制规则结果而非独立分割准确率**。证明此种木色相近、遮挡严重的图像中，简单颜色前景扩张**没有修复实例语义或 DA3 座面三维扭曲**。入口：`docs/validation/WAR-101/da3-grabcut-mask-cpu-20261120/README.md`（失败叠图、二值 mask、污染点云 PLY、脚本/参数/JSON）。没有新模型/依赖安装、GPU、云端或生产修改。
- **第五轮（新增）纯 CPU DA3 三维邻接引导 mask**：对第四轮污染的 GrabCut 候选加第三轮人工椅子核心 + DA3 GLB 512×288 有效可见表面 + 局部 3D 距离连续性门限；strict/balanced/loose 三组可见点数分别 **6,601 / 7,525 / 8,401**，可减少大块桌下误选但**不能获得可靠实例边界**。三组座面局部拟合对地面法线绝对点积均约 **0.7695**、水平带约 **26.1%**，**没有修复座面几何一致性**。这些阈值未经 mask GT 验证，不可将点数下降当成实例分割准确率提升。0.8s 仅是脚本 CPU 时间。证据：`docs/validation/WAR-101/da3-depth-guided-mask-cpu-20261120/README.md`，源图叠图及 JSON 均在本地。
- **独立新画布（2026-11-20）**：为避免原 189 节点共用画布继续堆内容，经正式 Canvas Agent API 新建空项目 `coD6mFizSohl4Bl0sx_mm`，网址 `http://canvas.localhost/canvas/coD6mFizSohl4Bl0sx_mm`；发布冻结源图、DA3、局部几何、简模 A/B、座面/GrabCut/深度连续性失败叠图和两张 Markdown 总览。最终 **12 节点 / 8 条连接**，调用后回读、切到列表再重新打开时仍保持；原 WAR-96/WAR-37 项目及生产代码均未修改。浏览器像素排版未独立截图；画布为展示副本，Eric Markdown/原始证据为权威。发布脚本、阶段时间与回执：`docs/validation/WAR-101/canvas-presentation-20261120/README.md`。
- **历史第五轮收口建议（现已被上方 DA3 原位 Mesh 实验计划调整）**：当时建议从**具备对象语义的实例 mask、桌椅遮挡分层和完整资产形态先验**切入，停止重复 RGB 区域扩张和纯点云阈值搜索；当前不将新语义模型作为直接导入/分件实验的前置条件。Eric 现有常用缓存未发现可以直接复用的 SAM/GroundingDINO/YOLO 分割权重；普通 Python 库安装已获许可，**新增模型权重、GPU 或云端推理仍未授权**。只有可靠实例/相机标定后才做正式原 Agent 同机位 A/B；仍不改 WAR-96/016。CAST 正式 ObjectGen/AlignGen 未运行，不能宣称已经正式用 CAST 矫正画面。

## 2026-11-20 技术增补｜DA3 可见几何 → 对象级配准 → 原视角校验（方案冻结，未执行）

### A. 当前实现的真实边界（Eric 代码核对）

- **已实际使用 DA3 的环节**：WAR-96 012 生成 `depth.png`、`confidence.png` 和 `surface.glb`；014 复用这些产物并将相对深度/置信图发布画布，`build_014_initial.py` / `docs/validation/WAR-96/scripts/blender_build_layered_from_proposal.py` 将 DA3 的可见表面 GLB 导入 Blender 供参考和证据追踪。GLB 是带几何的可见表面表示，不能不加检查就等同于独立、已分割且可编辑的对象点云。
- **尚未实现的关键功能**：014 Blender 脚本将导入的 GLB 放在 `ACTUAL_DA3_VISIBLE_ONLY_UNREGISTERED` 集合，沿 X 轴移开 9 个单位；它与 Agent 生成的白模房间**没有配准**。脚本明确写 `metricRecoveredFromImageOrDa3=False`、`da3MetricRegistration=False`；桌椅的 `centerAssumed`、`headingDegAssumed`、`sizeAssumed` 都来自语义观察/Scene Proposal 的 Agent 假设，Python/Blender 按数值创建 Mesh。当前 014 **没有**使用 DA3 点云直接回归独立椅子的真实姿态/尺寸，更没有完成原图轮廓/深度的自动误差最小化。不要表述成“DA3/点云完全没用”；它们已被生成、展示、导入和保留，但**没有用于主白模的对象级几何优化**。
- **不要混淆**：DA3 深度图每像素给出估计的深度/距离线索，结合正确内参及坐标系可反投影成**可见表面局部点云**；这既不是从视觉生成全新物体 Mesh，也不保证绝对米制、不可见背面或正确实例分割。Blender 不会自动把深度图语义化成“第几把椅子 + 朝向”，仍需掩码、相机、约束和程序配准。

### B. CAST 真正可迁移的差异与工程分工

- 论文 CAST 用实例 mask 分离对象，单目深度/相机推局部点云，专用 ObjectGen 重建每件完整 Mesh，AlignGen 通过局部几何预测与对齐迭代恢复姿态/尺度，再做 scene relation / SDF 等关系物理校正；**局部点云主要用于几何约束和姿态/尺度对齐，不是“额外点云帮助把白模渲染精美”**。最终渲染仍依赖 Mesh/材质/灯光或其他渲染表示。
- 本地不追求完整复现 CAST：官方 ObjectGen/AlignGen 未确认开源；非官方 FishWoWater/CAST 的 render-and-compare、姿态/Chamfer 对齐是替代性的 POC，不等于原论文的训练模型。选用已安装的 Blender Mesh/库存资产与 CPU 代价函数，而非引入云端 Tripo/Rodin/Replicate。
- **Agent 工作**：解读图像/语义，帮助提供可见实例分割或人工修正掩码、提出房间/物体候选和必要的接触关系，标记未知与证据来源；**几何程序工作**：相机/坐标对齐、反投影、候选位置/旋转/尺度搜索、按原图 2D 投影和局部深度优化；**Blender 工作**：输出独立 Mesh、可重复渲染与重开、记录版本/差异与独立可编辑性。

### C. 本地可复现最小验证（优先 CPU / 已有资产，不与 WAR-96 的 016 重复执行）

1. **冻结同图基线**：复用 WAR-96 的 012→014 餐厅源 PNG、DA3 `depth.png/confidence.png/surface.glb`、`scene-proposal-v1-support-corrected.json`、014 初始 Blender 与真实渲染；逐文件校验 SHA。标注**仅三把像素可确证椅子**、桌、门和关键小道具。现有第四椅为 C+A 剧情假设，不得进入“重建正确对象数”的目标/得分。
2. **核实相机/空间契约（先决条件）**：查 DA3 GLB 的坐标定义/scale、内外参、图像像素到其几何的一致性及可用置信度；先在 CPU 上抽样把可见点投影回原图验证。若缺少可信相机信息，先冻结若干候选并以图中可见平面/投影标定，记录相机歧义；**未成功配准不得进行假精度优化**。
3. **独立实例 mask**：对 3 椅、桌与重点小件生成/人工确认可见 mask/bbox/类别；从同一深度和相机反投影获得每个物体**局部可见点集**（带 confidence/occlusion 标记）；缺测不填虚假点；初期手工 mask 可避开新增模型安装/GPU。
4. **几何对齐一把椅子**：固定已知/候选原图相机，复用 014 的可编辑椅子 proxy，枚举粗 yaw/XY/尺度再局部优化，要求支撑在地面。代价由**可见轮廓或 bbox 重投影误差、投影中心、可靠局部深度点到模型可见表面距离、遮挡顺序及接触关系**构成，按可信度加权；保存多解、退化/左右镜像歧义，不宣称单张图唯一解。评估 Camera 和 Object 联合误差，不把硬编码的 014 `main` Camera 误认成源图真实机位。
5. **闭环**：Blender 同一原视角渲染 ↔ 原图，对比优化前/后的可见 mask IoU、中心/轮廓误差、角度估计、深度一致性及时间成本，保留失败例。三椅及桌/小道具逐步扩展，独立移动餐巾确认其他 Mesh/矩阵不变；原始数据/基础白模不可覆盖。
6. **验收与停止**：先证明相机/局部点云是否具有**增量信息**，再判断是否值得集成。成功至少应证明三椅数不虚构、至少一把椅子相对 014 Agent baseline 的可见投影或遮挡出现可追溯改善、独立 Mesh 编辑通过，说明代价与误差；没有提升/数据坐标不兼容/丢失关键对象则记录 FAIL/UNKNOWN 并停止。未进行本地 3D 资产高质量生成、游戏拓扑/UV/PBR、美术风格或导演 Blocking 验收。

**当前执行状态**：只做本地技术设计与证据审计；没有运行优化、Blender 重建、GPU、云端生成、安装依赖或生产代码修改。本节仅归 WAR-101 专项；WAR-96/102 的总体目标和 016 的独立执行计划不变。

## 1. 执行结论与推荐

**建议优先路线 B（借鉴 CAST 的“分割—局部深度—物体配准—关系约束—重投影”结构，强化既有 Qwen→DA3→Blender Agent），以路线 A（WorldGen 在线同图盲测）作为待授权的外部基准；路线 C（仅关键资产单独 Rodin 图生 3D）作为条件分支。**不建议下载或尝试本地部署 CAST 正式模型，因为官方项目页仍显示 Code Coming Soon，无可信官方仓库/权重及 4090 运行证明。

核心问题不是“是否能生成漂亮可漫游场景”，而是：对 014 冻结图，是否正确保留三椅、餐桌/门/小道具的真实可见数量、投影、朝向、遮挡和相互接触，并允许独立移动道具。Scene Graph/可编辑 Mesh 与 3DGS 全景不是等价成果。单图遮挡后侧是生成性假设，**不得视作被照片证实的三维真值**。

### 2026-11-20 用户确认的主目标与评价隔离

**WAR-101 本次 CAST / WorldGen 单图→3D 专项验证，以忠实还原给定参考图为主验收目标**，不评价依据剧情改变布局或导演可拍摄性的能力；该决策不重新定义 WAR-96、WAR-102 等其他任务的总体目标。参考图是本阶段图像证据基准：可见物体数量、投影位置、方向、尺度比例、遮挡/接触关系与可编辑对象应尽可能一致；被遮挡或超出视野的几何只能推断，明确记为 `assumption/unknown`，不得宣称单图证实了米制与背面结构。若 Qwen 原图未满足剧本（如仅能确认三椅），重建环节**不能静默补第四椅**；这种剧本冲突应归上游 Qwen 控制（WAR-102）或后续 Agent/Director 场景修订，不计入忠实恢复分数。物理合理性只作为有证据的约束或偏差提示，不能以合理性覆盖原图观察；源机位投影比镜头可拍性优先。恢复基准冻结后，若需要演员 Blocking、镜头、第四椅等修改，另建版本并记录差异，由 Agent/Director 阶段验收，不与本轮恢复 PASS 混算。WAR-101 只研究可迁移方法与同图外部基准；与 WAR-96 的 016 复用统一同图指标、不重复运行，且不改变 WAR-96 现有更广的场景研究职责。现有关联不改成父子关系，待用户单独确定组织结构。

推荐节奏：立即可做（另行授权后）的 GPU-free 元数据契约、人工掩码与原图投影指标设计；若以后允许云端上传及额度消费，先用同一张 014 图试 WorldGen 的低成本路径，导出 Blender 工程检查；如果明显不能忠实还原，停止继续高价增强。WAR-96 016 专注本链路忠实恢复，WAR-101 不重复它的推理和渲染。

## 2. Rodin WorldGen：官网可证实的服务/开源/模式

- **O**：WorldGen 是 Hyper3D Rodin Workspace 的场景工作流，不等于单个 Rodin 图生 3D。2026-08-15 private beta、2026-08-29 全量发布、2026-09-13 增强场景撤销/缩放/下载；2026-09-24 官网另发布 Rodin Agentic Mode。官方更新日志：https://hyper3d.ai/changelog/type/feature
- **O**：Complete Scene、Generate Objects、Build Myself；Auto Extract 自动检测、人工选取/区域选择；可独立移动/旋转/缩放/替换/细化对象。背景通过 FastGen/MaxGen 3DGS，物件为单独 Rodin Mesh；支持物体被遮挡部分补全、Support/Contact、Phys Correction，估计碰撞体/质量/摩擦/弹性。产品页：https://hyper3d.ai/features/worldgen
- **O**：2026-10-29 产品说明新增 Manual、Auto、Agentic Mode，明确提醒“完整场景”不等于“一组独立生产级 Mesh”，严重遮挡、强畸变与暗部会降低准确性。https://hyper3d.ai/help/articles/create-editable-scenes-with-hyper3d-worldgen
- **U / ?**：2026-10-29 Reddit 一帖声称 WorldGen Agentic 可以“整个房间都是 Mesh”，但**官网同日说明仍描述传统 Mesh+3DGS 混合**；Agentic 模式最终对象树、背景是否全 Mesh、价目和可追溯导出契约必须在真实导出文件中逐项核验，不能将第三方说法当作普遍功能。
- **O**：官网列的 WorldGen 可选导出：完整场景或独立物件 OBJ / FBX / GLB / USDZ，Shaded 或 PBR；3DGS 背景 SPZ / PLY；可以下载包含场景的 Blender 工程；Sim-Ready 的 USDZ 可携带碰撞/质量/摩擦等元数据，但实际 Blender 读入能否保留元数据、各物体 pivot、父级层次、尺度与可交互状态尚不明。https://hyper3d.ai/features/worldgen
- **O / ?**：正式公开可见的是云端 Workspace 和 Rodin 的单资产/API；已查的 Rodin Agentic API 文档描述“生成单件 3D 资产”、高/低 poly 路由与 GLB/FBX/USDZ/STL，**不能当作 WorldGen 场景级 API**。WorldGen 完整服务端算法、权重、部署接口/许可证尚未核实为公开开源。https://docs.hyper3d.ai/en/api-specification/rodin-agentic
- **O**：物理属性是**估计值**，并不意味着密集场景所有遮挡、贴合、米制、可游戏发布质量已被验证；传统 3DGS 背景不能直接充当普通可编辑墙/门实体。

### 2.1 费用、权益及未证事项（2026-11-20 公开页面）

| 页面/项目 | 官网公开价格 | 边界 |
| --- | ---: | --- |
| Build Myself | 免费预览 | 不等于免费生成/下载 |
| Generate Objects | 2 credits | 官网措辞是该功能价格；计费粒度及被选物件数上限待界面验证 |
| 3DGS FastGen | +1 credit | 可选 |
| 3DGS MaxGen | +4 credits | 可选 |
| 单物件 Refine | 0.5 credit | 是否按件/次和失败扣款待 UI 核对 |
| Free 计划 | $0 / 月 | 有 Pay-by-result；不能假设免费 WorldGen 次数或私有导出权 |
| Creator | $30 / 月或 $280 / 年 | 包含功能/额度以实际页面为准，不代表不限场景 |
| Business | $120 / 月或 $1,152 / 年 | 同上 |
| 直接购入 credits | $1.50 / credit | 按当前帮助页公开价，税费/地区/折扣未计 |
| Rodin Agentic 单资产 API | basic 0.5 / standard 1 / pro 2 credits | **不是 WorldGen 场景价格**；API 示例耗时 3/5/10 分钟也不是 WorldGen 耗时 |

只有在“Generate Objects 的 2 credits 是该次场景总价且没有额外计费”的条件成立时，2+1=3 credits 对应直接购点标价 $4.50、2+4=6 credits 对应 $9；**不当成确认的整场景报价或预算承诺**。要在点击提交之前截图真实报价、余量、扣费粒度、重试/失败规则、导出权限；没有免费权益或另行预算批准则立即停止。

来源：https://hyper3d.ai/features/worldgen 、https://hyper3d.ai/help/articles/how-much-do-hyper3d-plans-cost 、https://hyper3d.ai/pricing 、https://docs.hyper3d.ai/en/api-specification/rodin-agentic

## 3. CAST 论文分解、源码开放和可迁移程度

官方项目（2026-11-20）：https://sites.google.com/view/cast4 ，仍标注 **Code(Coming Soon)**；论文：https://arxiv.org/abs/2502.12894 （SIGGRAPH 2025，作者来自上海科技大学、Deemos 等）。正式的 ObjectGen/AlignGen 训练权重、整套代码与 4090 可运行性**未证实**。以下为论文/项目给出的方法构造，不等于可直接复用其预训练模块。

| 论文环节 | 已报道方法 | Canvas Lab 可迁移的设计 / 具体限制 |
| --- | --- | --- |
| 物体发现/过滤 | Florence-2 检测 + GPT-4V 过滤；Grounded-SAM 物体掩码、可见遮挡 | 优先对 Qwen 图生成 Object Registry：id、bbox、mask、可见性、来源和置信度，保留人工纠错机制；小叉子/餐巾需单独人工 ROI |
| 共同相机与局部几何 | MoGe 单目深度与相机估计，实例局部点云 | 可先复用 DA3 的 depth/confidence/GLB；用相机锚点与投影校准，**相对深度不等于绝对米制** |
| 遮挡感知独立 Mesh | 论文训练的 ObjectGen 使用 MAE/DINOv2 特征、局部点云、扩散生成完整几何 | 第一版不需要新训练：Blender 基础 Mesh/库存资产优先；遮挡补全用“假设”标签，与观察分开；选关键道具才考虑单件图生 3D |
| 6D 位姿/尺度匹配 | AlignGen 生成局部点云并用 Umeyama 求相似变换；ObjectGen 与 AlignGen 迭代 | 先做**已知 Mesh → 原视角投影优化**：bbox/mask/点云最近邻、旋转候选、尺度/平移搜索；不承诺等价于 AlignGen |
| 空间关系 | GPT-4V + Set-of-Mark 标注 Stack、Lean、Hang、Clamped、Contained、Edge/Point Contact 等 | 构造有向支持/接触/包含/前后遮挡图，所有边有 source/confidence；误识别可撤销 |
| 物理合理性 | Relation Graph → constraints；SDF/contact/support 位姿纠正 | Blender CPU 上可先做 AABB、支撑高度、间隙和碰撞候选，再升级细粒度 SDF；**物理纠正不得静默破坏原视角吻合** |

相关算法关键词：Open-vocabulary Detection、Grounded SAM、Masked Occlusion、Scene-space / Canonical-space partial point clouds、ObjectGen ↔ AlignGen、Umeyama similarity、Scene Relation Graph、Signed Distance Field (SDF) collision/contact/support。论文结果只说明研究基准中方法有优势，**不保证复杂餐厅物件的可靠度**；论文对细物、透明材质、复杂布局、背景/光照建模亦有局限。

非官方实现：https://github.com/FishWoWater/CAST 。作者明确称简化 POC，并未训练论文版遮挡感知生成与迭代配准；改为 RAM + Qwen-VL + Grounded-SAM，Qwen/Kontext 补图 + Tripo/TRELLIS 独立模型，Render-and-Compare + OrientAnything 推旋转，Chamfer 近似修尺度/平移；Scene Graph + SDF 物理后处理仍为 TODO。README 曾报告多种姿态方案“不工作”，属于宝贵失败证据但**不能当成论文 CAST 的复现实验**。其自述 Grounded-SAM 需约 12GB VRAM，不意味着整套论文训练推理仅需 12GB。

## 4. 用户测试与反例：证据权重

1. **U（值得保留的反例）**：2026-11-08 r/hyper3d_rodin 用户称 WorldGen 将若干对象合并、另一些遗漏，并询问非等轴视角/高角度照片的识别表现。符合我们最关心的计数与分割失败，但没有附同图资产/版本/可量化对照；只能列为风险线索。https://www.reddit.com/r/hyper3d_rodin/comments/1xnn9a3/an_entire_3d_scene_from_just_one_image/
2. **U（有限正向）**：2026-10-26 另一用户称物体能单独移动/旋转/缩放，同时指出 Mesh 仍需清理；不是餐厅严格投影测量。https://www.reddit.com/r/hyper3d_rodin/comments/1xfz665/3d_worldgen_changed_how_i_think_about_scene/
3. **U（Agentic 推介/未审计）**：2026-10-29 r/TopologyAI 帖称 Agentic 可出完整 Mesh 房间，但明确说只见演示、每场景消耗不明；与官网混合模式描述存在需要验证的差异。https://www.reddit.com/r/TopologyAI/comments/1xiq8m7/single_image_agentic_mode_a_fully_meshed_3d_scene/
4. **U（非同一方案）**：用户在 Blender 分件组装单资产的例子仅证明“可编辑生产工作流有用”，不能证明单图 Scene-to-3D 的布局正确。https://www.reddit.com/r/hyper3d_rodin/comments/1wkagl0/turning_a_2d_concept_into_a_3d_scene/
5. **?**：截至本次检索**未找到可靠公开的、同一图同时测 WorldGen vs Qwen→DA3→Blender 的原视角 mask/位置误差、可编辑对象树和实际费用实测**。厂商视频/用户截图不能替代 Blender 导出和源图侧写。

## 5. WAR-96 冻结餐厅基线和对照规则

- 014 记录：docs/validation/WAR-96/experiment-014-dining-props/README.md；014 输入：docs/validation/WAR-96/experiment-014-dining-props/qwen_source.png（SHA-256 **88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28**，本次 Eric 实际核验）；DA3：同目录 da3_run_01/。
- 014 Blender 初版：blender_run/14_initial.blend（SHA-256 **209558924e7b380ec2e99b36dd1c152588b145d1268fe47f4f1e87ca9c9258ef**，本次核验）；独立 napkin 移动版 14_moved.blend 有检验结果；不覆盖上述冻结内容。
- **O（本地）**：014 原图可确证**三把椅子**。第四把 chair_right_far 是 C（剧情）+ A（Agent），不是图像还原；014 状态 **LIMITED_PROXY_PASS_WITH_IMAGE_CONFLICT**，未证明原图相机投影匹配、绝对米制/完整遮挡关系，也未获导演审批。报告不得将测试中的第四椅记成 WorldGen/CAST 的“图像漏检”。
- 016 原图忠实重建计划：docs/validation/WAR-96/experiment-016-reference-fidelity-plan.md；仍 **PLAN ONLY**，实验编号由 WAR-96 规则分配；WAR-101 **不占用/重跑 016**，未来只做并列对照。
- 比较单位是“同一图 + 同一可见物体定义 + 同一原视角投影”，不使用新 Qwen 图、不允许新增导演物件让结果显得更加完整。

### 5.1 计划中的判分与独立编辑检查（非实测指标）

| 一级指标 | 采集/判定方法 | 必须公开的歧义 |
| --- | --- | --- |
| 物体计数与识别 | 三把可见餐椅、桌、门；杯/盘/叉/餐巾按可识别范围标注 TP/FP/FN；不得强行第 4 椅 | 遮挡不可辨的局部标 unknown |
| 屏幕位置/轮廓 | 用相同源摄像机回投，归一化中心误差、可见 mask IoU、bbox IoU；保存对齐叠图 | 相机解/透视不可靠时只做相对/有条件比较 |
| 朝向/比例 | 桌边方向、椅子朝桌、门相对桌；有可信锚点才给米制 | 不能用人类“看着差不多”代替准确测量 |
| 空间关系 | 桌面道具 support、遮挡前后、墙/桌/椅碰撞间隙、穿模/漂浮 | SDF 不应悄悄将位置移离源图 |
| 结构可编辑性 | Blender Outliner 的逐件 Mesh、独立 Transform/pivot；只移动 napkin，验证 plate/glass/fork Mesh 与 Transform 不变 | 3DGS/整场景 mesh 不是等价的对象级编辑 |
| 跨视角 | 原视角和两个 Blender 新视角审阅遮挡/背面与拓扑连续性 | 新视角几何是推断，非原图 GT |
| 资源与过程 | 生成次数、失败次数、实际 credits、模型版本、时间/导出/清理耗时 | 与历史 014 生成不混算；人工 Review 另记 |

优先硬闸门：**3 椅可见且不臆造第 4 椅、桌面 4 种关键道具可辨与独立编辑、能固定源相机回投、整包可在 Blender 重开**。仅满足前两项但背景只能 3DGS，则标“局部 Mesh + 外观参考”，不宣布可编辑整房间。图像冲突时报告为 failure/unknown，不应以物理“合理”覆盖源图。

## 6. 冻结验证方案（只设计，不执行）

**阶段 0｜纯检查**：确认 014 图和原版 SHA（已完成），准备对象标注 schema：object_id、类别、bbox/mask、source=[O,C,A]、visibility=[visible/occluded/unknown]、DA3 confidence、support/contact、相机候选、物件 transform、重投影误差；冻结标注与来源。检查账户价格/上传条款及出价，**不登录/不上传/不生成也能停在此**。

**阶段 1｜A：WorldGen 同图对照（需单独授权上传/消费额度）**：先 Build Myself 免费预览与人工对象选择，观察能否锁定 3 椅、桌面小件；若可免费且允许，优先低成本 Generate Objects，不先购点/不启用 MaxGen。截图扣费信息及单次设置；导出 Blender 项目、独立 Mesh 和对象树、如有 SPZ/PLY/USDZ，一一记录文件散列。若 Agentic 支持全 Mesh，单独作第二模式测试，**不默认两模式相同/免费**。

**阶段 2｜结构验证**：无需再生成：导出后 Blender Outliner 列表审计，source-cam 回投/可见 mask IoU，source 对象计数与投影位置、独立 move-napkin 操作、原始模型与移动模型 SHA，碰撞/接触，跨视角观察；同图与 014 Blender 初版/将来 016 恢复版分栏对照。单次失败仍保留原始输出和具体原因。

**阶段 3｜B：借鉴 CAST 改进 Blender Agent（未来实现，非本任务编码）**：先添加 Obj Registry、可见 mask、来自 DA3 的局部点云、参考相机优化与分级来源；再优化对象姿态与 support 关系，保留“不确定”并禁止无记录补物件；最初 Blender CPU 白模+渲染即可测试。对关键可见性/遮挡物件尝试对象级独立 Mesh；若可见投影吻合但某件结构复杂，才进入 C：单件 Rodin/TRELLIS 等可授权的付费或本地资产生成。

**停止条件（预先冻结）**：(a) 需要未授权付费、上传敏感图或不确定导出许可；(b) 丢掉/合并任何关键可见椅子或关键道具且无法人工选回；(c) 没有可用 Blender 独立对象或无法源相机对齐；(d) 费用/重试/人工清理超过用户先批准的上限；(e) 导出项目不能重开、物件不可独立编辑或修复收益低于 014 基线。停止时保存失败证据，不自动增配、重复消费。

**成功标准（同图对照）**：比 014 少虚构物件、关键物件数量正确，且在原相机下 mask/中心/朝向/接触指标明显改善；独立移动餐巾仍通过；费用与人工校正时间合理。分为“忠实重建 PASS / 预演可用 / 部分可编辑 / 游戏可交付”四个独立结论，**不预设本轮达到任何 PASS**。Game-ready 需另验 UV/PBR/拓扑/LOD、引擎碰撞导航/性能，不是本次验收。

### 6.1 对比路线与适用界限

| 路线 | 推荐程度 | 最大收益 | 限制 |
| --- | --- | --- | --- |
| A：WorldGen 在线全场景 | **外部基准，待授权少量尝试** | 可快速得到逐物体 Mesh 与自动位姿/物理，可能降低 Agent 拼装成本 | 黑盒、成本/导出差异、漏物件/错相机、3DGS 背景、版权/上传 |
| B：CAST 思想+现有 DA3/Blender Agent | **首选长期可控路线** | 保留可编辑来源、原图准确性评审、低成本迭代、导演修订分支 | 需工程投入，基础白模/姿态优化未必覆盖遮挡后侧 |
| C：关键单物体 Rodin 生成后 Agent 组装 | **条件补充** | 为关键杯/家具提供更好的完整 Mesh | 各物件重新配准容易漂，按件成本变高，单图姿态仍难 |

与 WAR-100 HY-World 比：后者更偏整体世界外观、漫游/3DGS/碰撞网格；WorldGen 的对象级 Mesh/Transform 显然更贴近剧情关键道具，但二者均没有被 014 输入证明 Game-ready 或绝对忠实。共同采用同图相机/数量/对象可编辑门槛；不要把 HY-World SPZ/PLY 的漫游质量等同于逐件独立家具。

## 7. 未决与后续授权门槛

- WorldGen 当前登录账号是否拥有无需付费的**真实场景生成与导出**；2 credits 是整批还是每件、Agentic 模式定价、每次对象数/尺寸限制、重试/失败扣款、税费和退款：**?**
- Agentic “整屋全 Mesh”的官方证据、背景/墙是否具有真实物件分层、USDZ 中实际 physics properties、Blender importer 中的 parent/pivot/scale：**?**
- CASТ 正式代码/权重仍 Coming Soon；论文的训练规模、VRAM 和是否能在单卡 4090 复现：**?**；第三方 POC 的 12GB 指其局部分割阶段，非论文整套。
- 上传 Qwen 参考图前检查 WorldGen 服务条款、数据保留/训练、商业用途与导出权限；图片许可和游戏后续使用单独核对，当前未上传。
- 需要用户另行授权：云端上传、扣取免费/付费积分、购买、任何 GPU 推理、安装模型、生产代码改造。**本文件仅冻结研究与拟试方案，不代表这些行为已获批准**。

## 8. 资料与可追溯性

**官方/一手**：
1. WorldGen 产品、导出与公开 credits：https://hyper3d.ai/features/worldgen
2. 2026-10-29 WorldGen 使用说明（模式/限制）：https://hyper3d.ai/help/articles/create-editable-scenes-with-hyper3d-worldgen
3. 更新日志：https://hyper3d.ai/changelog/type/feature
4. 官方发布新闻（2026-09-09）：https://www.prnewswire.com/news-releases/hyper3d-launches-worldgen-to-turn-single-images-into-editable-3d-scenes-302873750.html
5. 公开定价：https://hyper3d.ai/help/articles/how-much-do-hyper3d-plans-cost
6. 单资产 Rodin Agentic API（非场景 API）：https://docs.hyper3d.ai/en/api-specification/rodin-agentic
7. CAST 作者项目页（含 Code Coming Soon）：https://sites.google.com/view/cast4
8. CAST 原论文：https://arxiv.org/abs/2502.12894

**辅助（不可当独立复现）**：
9. CAST 方法说明与论文指标摘录：https://www.alphaxiv.org/abs/2502.12894v2 （第三方论文阅读层；具体指标未直接从 PDF 复核，不用作本项目数值结论）
10. 非官方 CAST POC：https://github.com/FishWoWater/CAST
11. 用户漏分/合并反例：https://www.reddit.com/r/hyper3d_rodin/comments/1xnn9a3/an_entire_3d_scene_from_just_one_image/
12. 用户可编辑正例：https://www.reddit.com/r/hyper3d_rodin/comments/1xfz665/3d_worldgen_changed_how_i_think_about_scene/
13. Agentic 模式未经官方确认的新声称：https://www.reddit.com/r/TopologyAI/comments/1xiq8m7/single_image_agentic_mode_a_fully_meshed_3d_scene/

**本地关联文件**：docs/validation/WAR-96/experiment-014-dining-props/README.md、docs/validation/WAR-96/experiment-016-reference-fidelity-plan.md、docs/study/hy-world-2-local-feasibility.md。
**来源保真**：本次文献阅读通过 HTML 的产品页、CAST 作者项目页与论文摘要/第三方正文阅读工具完成；原文 PDF 接口当前无法获取完整正文，因此论文量化数值未独立复核，未伪称已逐页 PDF 校验。所有“建议阈值/评分标准”均属我们的待审实验方案，不是既有实测。
