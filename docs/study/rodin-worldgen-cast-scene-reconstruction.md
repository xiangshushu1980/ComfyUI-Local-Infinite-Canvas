# WAR-101｜Rodin WorldGen / CAST：单图拆物体与可编辑场景忠实重建评估

日期：2026-11-20｜机器：Eric｜项目：Canvas Lab｜状态：**已完成 S6 DA3 原生可见 Mesh → Blender 原位独立拆分/简化/重开实验；完整语义分割、整椅/原 Agent A/B 仍未证明**
Linear：https://linear.app/xiangshushu/issue/WAR-101
边界：没有安装模型、下载权重、启动 GPU/ComfyUI、调用云端生成、上传场景图、充值/使用付费积分、修改生产代码；只读核验文件和公开资料。
证据级别：**O** 官方论文/官网/当前公开接口；**U** 社区用户陈述，未有同图可复现样本；**I** 我方推断/方案；**?** 尚未证实。

## 2026-11-20 新执行边界：只考虑 Eric 本地方案（取代下方在线试验建议）

用户明确本轮仅考虑本地可执行的单图忠实 3D 重建，不使用 Rodin WorldGen 在线服务或其他云端生成，即使存在免费额度也不作为本轮路线；不登录、不上传参考图、不付费或领取免费生成额度、不测试 WorldGen 导出。此前“路线 A 在线对照优先／低成本试用”“路线 C 单件 Rodin 云生成”均**暂停、不执行**，留为历史桌面研究而非当前下一步。WorldGen 只保留其公开架构与对象级处理思路作为参考，不能声称已在 Eric 本地验证它的生成质量。

**当前首选（以紧随其后的「DA3 原位可见网格 → Blender」新决策为准）**：复用现成 Qwen 冻结图、DA3 深度/置信/可见网格，首先确认原坐标/相机下的 Blender 导入、分件编辑及图像忠实度；CAST 分割、6D 配准和形态补全仅为证据显示有必要后的候选分支。正式 CAST ObjectGen/AlignGen 权重/代码尚未证实开放，不以“部署 CAST”作为可执行前提，非官方 POC 只能分模块审计、不得当完整复现。优先设计 CPU/已安装工具能够运行的原图三椅餐厅可复现对照，新增开源模型安装/GPU/代码修改仍需独立授权。WAR-96、WAR-102 的广义目标不变。

## 2026-11-20 路线调整｜DA3 原位可见网格 → Blender（执行前冻结方案，S6 已实测）

**触发原因与决策（来自本次用户讨论）**：前五轮用 DA3 局部点云分割并拟合代理椅子，反复遇到座面污染与不可信几何。新路线先回答一个更直接的问题：**DA3 已输出的同坐标系可见表面，是否能保留相对位置，直接在 Blender 形成可分件编辑且原视角基本忠实的场景？** 暂停把“整椅 6D 配准/语义模型安装/CAST 借鉴”当成下一步前置条件；只有直接网格路线不满足验收时才有针对性恢复。原五轮结果维持冻结，不算已验证新路线。

- **复用材料**：WAR-96 012/014 冻结餐厅原图、DA3 的 depth/confidence/`surface.glb`、已生成 PLY/OBJ、现有 Blender 与原 Agent 简模基线；源文件只读，不修改 WAR-96。特别注意：`surface.glb` 可能**已包含可见表面三角网格和 UV**，先查 mesh primitive、面片、纹理/坐标和相机信息，**不要无谓重做点云→Mesh**。014 已导入 GLB 但沿 X 轴移 9 个单位放在 `ACTUAL_DA3_VISIBLE_ONLY_UNREGISTERED`，因此之前的导入展示**不能作为原位可编辑场景成功证据**。
- **第一步：CPU 原位导入/可回读**：在 WAR-101 独立工作目录新建 Blender `.blend`，保持 DA3 原始坐标及必要的相机转换；检查原图相机到网格的重投影/姿态，核对 mesh 是否只有单视角表面或带背景大面片。先验证完整表面本身；暂不下载新模型。
- **第二步：分件可编辑**：尝试 Blender 既有功能/材质/几何邻接与人工掩码把桌、前左椅、其余可见椅及地面拆成独立 Mesh，保留世界坐标；测试单独移动/隐藏一个对象时其他物体变换不变、保存重开仍可编辑。必要时检查社区 DA3-Blender 插件对导入/分割的支持及版本/依赖，但**插件效果不等于已经实测**，不可默认需安装权重或运行 GPU。
- **第三步：量化质量并决定分支**：在相同源相机下比较图像重投影/物体轮廓/遮挡与原图；从侧面检查破洞、拉伸、浮动层、不可见背面；记录对象数（原图可证实三椅）、相对坐标是否保留、对象独立性、操作时长和失败图。若直接网格提供合理原位编辑骨架，Agent 只做语义修正和缺失面/资产替换；若网格不可分、表面畸变或相机不自洽，再以证据决定恢复语义分割、简模配准或 CAST 类方法。
- **边界与产物**：纯本地优先 CPU；普通 Python 库可安装，**新模型权重、GPU、云端调用及生产代码修改仍须单独批准**；不重跑 DA3、不修改 WAR-96/016、不覆盖冻结输入。将脚本、Blender 文件、原图 A/B、结果、局限及粗略时长写入 WAR-101 新验证目录；更新本研究 Markdown 和 Linear 当前状态；向 WAR-101 独立画布 `coD6mFizSohl4Bl0sx_mm` 发布对照。此处是 S6 执行前的冻结方案；**后续已按约束完成本地原位分件和简化验证，实测结果见下一节**。

## 2026-11-20 S6 实测｜DA3 原位可见 Mesh → Blender 分件/简化/编辑闭环

- **真实执行**：复用 WAR-96 012 冻结 DA3 `surface.glb` 的 **132,307 顶点、257,148 三角面**，在 Blender 5.2.3 以单一固定坐标基 `Blender(X,Y,Z)=(DA3.x,-DA3.z,DA3.y)` 保留全局相对位置；完整源可见面留在独立、默认隐藏的原始集合，所有被拆对象 **无额外平移/旋转/缩放**。未重跑 DA3，也未调用 CAST/SAM/GPU/云端。
- **按已有手绘区域分件，不是语义实例分割**：前左椅六块手工可见候选区域 **5,827 面→1,456 面（75.0% 简化）**，左后椅三块上部候选 **2,425→605 面（75.1%）**；floor seed 9,243 面、剩余 other 239,653 面保留。原 Mesh 与简化版分别可编辑；简化误差为本地 DA3 相对单位的表面偏差，不代表原图实例正确或真实尺度。
- **源相机内自洽和持久化通过**：使用 DA3 UV/XYZ 内部拟合相机，刷新 Blender depsgraph 后对源 GLB 的平均/最大投影误差 **0.218/0.439 px**（不是物体真实轮廓准确率）；新 Blender 进程重开主 `.blend` 校验源面数、两个分件与副本、共同 Transform 与 SHA **PASS**；另存独立测试版本仅平移 near 简化对象 X+0.10，其他 6 个 Mesh 变换不变，再重开 **PASS**。第一次运行因相机矩阵未刷新产生的错误投影检查值和 .blend 均保留，不当作成功。
- **画布证据**：原独立画布 `coD6mFizSohl4Bl0sx_mm` 以正式 API 追加 UV 源图 overlay、CPU 斜向 3D 视图、Markdown 结论，**12/8→15 节点/11 连线**并回读。斜视图不是 Blender 渲染截图。原 WAR-96 共用画布未改。
- **当前结论**：**DA3 已有可见表面可直接以原始相对坐标进入 Blender 做人工区域可编辑分件与简化，不需 Agent 重新猜这批点的位置**；但表面仍不是完整椅子实例，物体归属、遮挡背面、可拍摄/游戏级网格、与 014 Agent 白模房间的米制配准、三椅/桌严格同相机几何忠实度仍 UNKNOWN。故此轮只能判定 **原位可见 Mesh 处理 PASS / 自动对象级忠实重建未通过**，不因此宣布整体 WAR-101 目标完成。
- **唯一详细实验证据入口**：`docs/validation/WAR-101/da3-blender-native-segmentation-20261120/README.md`、`result-v2.json`、`reopen-audit.json`、`isolation-result.json`、`DA3_visible_mesh_manual_parts_simplified_v2.blend` 和 Canvas 发布回执。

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

## 2026-11-20｜阶段切换：S6–S12 证据收口，转向 CAST 原理研究（现行）

**用户反馈与目标变更**：S12 的规则化椅子外形相对源图并不吻合；相机 FOV/内参可能也参与偏差。用户判断 DA3 相关多轮试验已经获得足够经验，**停止继续调这张椅子的 DA3 白模**，接下来聚焦 CAST 技术机制、实现可得性和对 Canvas Lab 的迁移价值。此处**不是**授权部署正式 CAST、重跑 GPU 推理、云端上传或对 WAR-96/生产代码作修改。原 S6–S12 证据冻结，不再以其内部拟合精度作为完整 3D 恢复成功指标。

### 现有本地观察（O）及用户提出的可能原因（未实测）

- S12 已在 Blender 5.2.3 生成完整可编辑规则化椅子并双机位渲染、重开通过，详见 `docs/validation/WAR-101/da3-chair-rule-proxy-variants-20261120/README.md`。但座面、腿、椅背形态是**人为固定的几何先验**，未由参考图反求；“封闭低模”和“忠实的椅子形状”不是一回事。
- S9/S11 用同一 DA3 GLB 自洽相机/地面，实验并未对独立相机 FOV/焦距进行真值检验。用户观察到的视角失配**可能**来自 FOV，也可能来自形状先验、局部锚点语义对应、相机坐标变换和遮挡；目前**没有控制变量证明 FOV 就是主因**。
- 透视几何中投影宽度近似满足 `u_width ≈ f_x * object_world_width / Z`。焦距、距离、物体尺度与形状同时未知时，同一 2D 轮廓存在多种三维解释。即使 Mask IoU 较高，根位置、尺度、yaw 未必正确。S11 留一锚点致 yaw 跳变约 35° 证实此类欠约束存在。

### CAST 官方方法的关键区别（论文/官网 O，实际未部署）

官方项目 https://sites.google.com/view/cast4 、论文 https://arxiv.org/abs/2502.12894 （v2 2025-05-13）；截至本次查看项目页仍写 `Code(Coming Soon)`，**尚无已核实的官方可运行完整源码/权重**。

1. **Scene analysis**：Florence-2、GPT-4v 过滤/语义分析、Grounded-SAMv2 实例分割；单目 MoGe 给**相机参数与实例像素对应的可见部分点云**；记录可见面与遮挡，而不是凭深度虚构背面。
2. **ObjectGen**：逐物体补全完整几何；在几何 VAE + 潜变量扩散的生成框架内使用图像/DINOv2 MAE 遮挡提示及部分点云条件。这意味着**物体形态本身**接受可见证据和遮挡先验，而不是把一套固定规则椅子当已知真形状。
3. **AlignGen**：把场景坐标中的部分点云与规范物体空间的几何隐变量共同作为条件，通过生成对应的部分点集再恢复相似变换（Umeyama，旋转/尺度/平移）。它不是“直接读取深度图就知道整把椅子位置”；复杂场景下兼顾异常点、对称性、尺度。**ObjectGen ↔ AlignGen 迭代**修正形态与配准，避免完全独立的先成形后定姿态。
4. **Physics-aware correction**：用对象关系图表达接触、支撑、堆叠、靠放等，通过 SDF/约束优化处理悬浮、穿插与接触。它可能修正位置，但**物理合理不代表输入原图的真实不可见结构已被证实**。
5. **相机边界**：论文先用 MoGe 提供部分点与全局相机参数；是否在 ObjectGen/AlignGen 中进一步**联合优化相机内参**，不能仅凭简介宣称。对于 Canvas Lab，FOV 应是独立的、可校验且带不确定性的输入，不应让拟合程序暗中以模型尺度代偿。

CAST 学术摘要及项目页给的是算法设计与论文实验，不表示 Eric 已有模型权重、官方工作流或可在 RTX 4090 上落地。

### GitHub 非官方 CAST（U：公开仓库作者自述；非官方成果）

https://github.com/FishWoWater/CAST 作者明确定位为非官方简化 POC，**不含论文自己训练的遮挡感知物体生成模型、迭代生成对齐模型**。其替代流程使用 RAM/Qwen-VL/Grounded-SAM、MoGe v2、图像修补 + Tripo3D/TRELLIS、Render-and-Compare + OrientAnything、Chamfer 尺度/位移拟合。作者 README 标注 Scene Graph + SDF 后处理 `TO BE DONE`，并承认很多组件基于 Replicate/Qwen/Tripo 服务端；**不能把它当本地正式 CAST 运行环境或当 S12 的升级版本**。README 声称 Grounded-SAM 的 GPU 至少 12GB，**不意味着整套流程已证明 RTX 4090 全本地可运行**。

### CAST 借鉴优先级（I：设计建议，未实施）

| 机制 | 对当前失败的潜在帮助 | 本地可行性判断 |
| --- | --- | --- |
| 相机/FOV 与形状/尺度联合考虑 | 防止相机误差被 Root Z、对象尺寸、yaw 吸收 | 最先设计独立合成 GT；现有 DA3 FOV 仍未验证 |
| 对象的完整几何生成/候选库 | 消除规则化椅子形状与源图不匹配导致的姿态补偿 | 可选用本地已有/库存 Mesh；不能称为官方 ObjectGen |
| 遮挡感知的局部点云与完整物体对应关系 | 比 S11 手工三锚点更稳健 | 可设计规范空间↔场景空间对应规则，完整官方 AlignGen 不可用 |
| 形态与姿态交替收敛 | 避免先冻结错误椅子形状再硬性配准 | 可小范围 CPU 多候选/轮廓与几何交替优化 POC |
| SDF/scene graph 的支撑约束 | 排除穿桌、飘椅等低级错误 | Blender 本地可实现轻量接触/支持约束，别当真实照片 GT |

**新研究的首个可审阅成果**：先完成 CAST 模块依赖及训练权重开源状态的源码级审计；检查论文确切 FOV/相机契约、ObjectGen/AlignGen 迭代和对齐算法、物理关系约束中的前提，然后拟一份“可纯本地迁移最小机制”提案。**这一阶段只读研究**，不另建任务（同 WAR-101 单图忠实重建研究目标）。以后若独立实现模块才依规则拆子 Issue；未经用户批准不开始新增模型/GPU/付费实验。

研究日期 2026-11-20，来源：
- CAST 原论文/项目：https://arxiv.org/abs/2502.12894；https://sites.google.com/view/cast4
- 论文 v2 技术阅读导览（第三方生成内容仅作辅助，非原文替代）：https://www.alphaxiv.org/abs/2502.12894
- 非官方 GitHub POC：https://github.com/FishWoWater/CAST


---

## 2026-11-20｜CAST 深入论文与源码审计：相机、ObjectGen/AlignGen、SDF 及 4090 最小迁移提案（待评审，未实施）

> 范围：仅 WAR-101 单张输入图 **可见证据忠实重建**；S6–S12 保持冻结。不运行模型、GPU、云端、Blender 生成或生产代码。本节由原始 arXiv v2 HTML 全文（不是第三方摘要）、作者项目页和公开仓库实际源码核验而来。来源标记：**P**=论文原文，**G**=公开源码/项目页，**L**=Eric 已完成本地实验，**D**=本项目待审设计推论，**U**=尚未知/未验证。研究日期 2026-11-20。

### 1. 审计范围、结论与边界

**结论 D1：不要把 CAST 当成“DA3 点云 + 好一点的 Mesh 拟合”。** CAST 的真正增量有三层：(a) 对遮挡后完整形状的生成式先验；(b) 生成物体形状和规范↔场景位姿的交替推断；(c) 通过对象关系图及 SDF 纠正可见投影以外的物理问题。当前 S12 则是固定形状先验的四组椅子姿态拟合。改进相机、换更逼真的椅子候选和加入迭代可能互补，但没有论文权重就不是 CAST 正式复现。（P：§3–5；L：S11/S12）

**结论 D2：目前不具备“下载官方 CAST 在 Eric RTX 4090 跑起来”的可验证前提。** 官方项目网站仍写 **Code(Coming Soon)**，未发现可核验的官方完整 ObjectGen/AlignGen 代码与预训练权重。论文披露训练规模和 A6000 单对象耗时，但没有 RTX 4090 全流水线配置、峰值显存或可复现实测。**开源 MoGe ≠ 开源 CAST**；FishWoWater/CAST ≠ CAST 作者代码。（P §6.1；G 官方项目页、MoGe 仓库、FishWoWater 仓库）

**结论 D3：最小迁移先做不需重新训练的“显式相机契约 → 多候选形状/位姿 → 交替重投影校验 → 支撑图”离线 CPU 方法。** 对局部点云要求同一相机同一坐标，不将预测深度当形状真值，不将看不到的椅背/椅腿当可证实事实。GPU 模型替代仅作为以后独立授权的选项；第一阶段不跑新实验。（D）

### 2. 相机内参、FOV 与 MoGe 的部分点云（P §3, §4.1；G Microsoft/MoGe）

**原文确认**：CAST 先用 Florence-2 检测、GPT-4v 筛选、GroundedSAM-v2 获取实例及遮挡 mask，再用 **MoGe 输出 pixel-aligned partial point clouds q_i 与一个全局相机参数**。论文明确描述 **相机是前处理产生的输入**；§4.2 AlignGen 的条件是 q、几何潜变量 Z，输出规范空间对应点 p；§5 物理优化对象位姿。**全文未给出 ObjectGen/AlignGen 联合学习、直接反向优化 FOV/焦距或畸变参数的可核验算法；不能把这种能力算作 CAST 已证明功能**。（P）

**明确相机契约**（D，非论文给定代码）：
- K_px 为 3×3 像素内参，记录 fx、fy、cx、cy、图像宽高 W/H、裁剪/缩放历史、坐标系（OpenCV 右/下/前 vs Blender）、版本与来源；FOVx=2 atan(W/(2 fx))，FOVy=2 atan(H/(2 fy))，不把 Blender sensor width/focal length 单字段视为完整 K。
- MoGe 官方公开输出 points、depth、intrinsics、mask。现版 MoGe README 明确 **intrinsics 为 normalized camera intrinsics**，投影到 Blender 前要换算像素焦距和主点；可选指定已知 --fov_x，否则模型预测。论文 2025 处理的是 MoGe 时代版本，**不要用 2026 新版 MoGe-2/3 的 metric 叙述回填论文原始结果**。
- 像素的可见点由 q(u,v)=Z(u,v)·K^-1·[u,v,1]^T 给出，实例局部点仅在有效像素、可见 mask、合适的点云置信/有效位范围内选择；q_i 不是整件物体的封闭点云。遮挡区域应保留 unknown 标记。
- 在单视图中图像物宽约 fx·物宽/Z；FOV、深度、物体缩放和形状可互相补偿。**单视角轮廓 IoU 高，不证明真实根位置、yaw、尺度**。采用统一相机假设（带误差条），不让每个对象独立改相机，也不把深度的相对单位静默称为米。
- **先证相机，再证物体**：准备以后测试的 Blender *已知 GT* 合成图，不用 DA3 结果反过来当“真实内参”；独立更改 FOV，保持相同物体与相机外参，观察可见 Mask 投影/深度残差，且记录世界尺度 gauge。只有外部标定/已知物体才可以提升米制可信度。

**需要澄清的历史推断**：S9–S12 是相同 DA3 内部自洽参考相机，而非独立真相机。外形先验与椅背三点近似对应也可能主导误差；**FOV 是待辨识变量，尚未证明它是主要成因**。（L）

### 3. ObjectGen：真正的形状补全与遮挡感知（P §4.1, §6.1）

**输入/结构**：每个对象的部分图像 I、可见/遮挡 mask M 经 DINOv2 图像编码；论文使用 MAE 式 masked token 条件 c_m，不等于直接给图“修复可见像素”。VAE 将完整几何表面点编码为潜变量 Z、通过 SDF 查询和 marching cubes 解码 Mesh；几何潜变量的 LDM/DiT 在图像特征与 **规范空间 partial points p** 条件下采样。遮挡的完整几何来自 **训练所得的类物体形状先验**，不是 MoGe 猜到了物体背面。（P）

**训练细节**：24 层 Transformer 结构，ObjectGen VAE+LDM 论文称总约 **1.5B** 参数；Objaverse 筛选约 **500K** 资产预训练。点云条件模型在 **200K** 筛选资产上训练，训练资产每件 32 视角，MoGe/Metric3D 模拟估计深度，归一化至 canonical [-1,1]^3；2048 个 FPS 采样点；以估计点与真值点插值，随机遮挡圆形/矩形区域。论文给出 64×A800 约 1 周训练；A6000 每对象几何约 7 秒、纹理约 10 秒，仅为作者条件，不推出 4090 性能。（P）

**关键技术启示**：
- 训练时必须维持 partial points 与完整形状对齐，不做任意破坏对应的缩放/旋转数据增强；估计点的偏差用已对齐的噪声混合模拟。
- 被遮挡椅腿不可能由 2D/DA3 唯一确定。可用多个形状候选（已存在资产或程序化族）记录形状后验及假设；仅在有足够可见投影证据后选一个作为工作代理。未知不等于自动失败，也不等于“真实补全”。
- Canvas Lab 第一版 **不移植 ObjectGen 权重训练**；以 **可交换的 GeometryCandidate** 加多方案可见 Mask 投影对照替代，形状/姿态不可互相无记录代偿。复杂物体优先采用许可清晰的离线已有完整 Mesh；不默认云端单件生成。（D）

### 4. AlignGen 与 ObjectGen 的实际迭代（P §4.2–4.3）

**AlignGen 条件/输出**：场景坐标的部分点集 q∈R^(N×3) 与 ObjectGen 的规范空间几何潜变量 Z。一个 **约 150M 参数、24 层、宽度 512 的点云扩散 Transformer** 生成 **与 q 逐点对应**的规范空间部分点集 p。q 和扩散样本特征拼接，Z 通过 cross-attention 注入；多次采样处理对称/多解，再用 **Umeyama 相似变换（s,R,t）** 从对应点 q/p 求规范→场景的缩放、旋转、平移。论文给出 2048 点、200K 资产、64×A800 约 2 天训练、A6000 对齐约 1 秒/对象。**逐点对应是模型学出来的；不能直接把两个互不配对的最近邻点云交给 Umeyama 并称为 AlignGen**。（P）

**论文外循环的精确顺序**：
1. k=0：规范部分点尚未知；设置 p^(0)=q，**条件权重 beta^(0)=0**，ObjectGen 只看有 mask 的图像，得到首次几何 z^(0)。
2. 用 AlignGen(q,z^(k)) 生成 p^(k+1)，由 {q,p} 恢复相似变换 T^(k+1)。
3. 将规范部分点 p^(k+1) 反馈到下一轮 ObjectGen；**beta^(k) 从 0 逐渐增加至 1**，使可见几何约束逐步增强，而非初始将未经变换的世界点云硬塞到规范模型。
4. 变换收敛或最大迭代次数停；多种对称候选可以共存。**论文本体并未把渲染对比当作正式 AlignGen 神经网络**。（P）

**Canvas 低成本替代**（D，不能冠名官方 AlignGen）：ShapeCandidate A/B/C × Yaw/尺度/平移多初始值，固定 K 和统一场景 gauge，在同一源机位交替执行：(a) 用可见轮廓、图像边缘/显著点、有效 partial q 的鲁棒损失拟合位姿；(b) 针对拟合失败检查/替换形状候选；(c) 对 top-K 保留可见证据、投影、遮挡次序、接触和不确定性。只有具有可信 **配对**锚点时使用 Umeyama；无对应时用鲁棒 Chamfer/轮廓配准与候选搜索，不声称数学上等价。保留对称 yaw 多解，避免 S11 三点剧烈跳转造成的虚假唯一解。

### 5. Scene Relation Graph 与 SDF 物理校正（P §5）

**关系识别**：论文用 GPT-4v + Set-of-Mark（多次随机颜色/编号，超过半数投票）生成 Stack、Lean、Hang、Clamped、Contained、Edge/Point 六种细关系，再映射为有向 **Support** 或双向 **Contact**；不是全场景所有对象两两盲目碰撞。关系来自单图 VLM 的推断，也会错，必须保留置信和人工复核入口。（P）

**约束与物理含义**：
- Contact：对 i 与 j **双向**计算表面点对另一 Mesh 的 SDF；负数表示穿插，正数表示间隔，惩罚穿透并拉近到至少一个接触点。论文 Eq.9 包含双向的侵入平均值与最小正间距项。
- Support：i 支撑 j 时固定 i、优化 j 的位姿，使用 min SDF 的绝对值引导贴合；地板/墙等平面有局部 SDF 正则（论文 Eq.10–11）。
- §5 明确 **这是旋转/平移的静态约束优化，而不是完整动力学仿真**；不做稳定性、摩擦/载荷的完整可证保证。SDF 用 Open3D 采样，PyTorch 微分优化；模型太薄、缺面、初始穿透、比例不准会使约束失真。（P）

**Canvas 边界**（D）：第一轮只表达有证据的 floor→chair、table→cup、chair→floor 等 contact/support 图，先用平面支持距离、AABB/粗代理的非穿透检查；Mesh 闭合可靠之后才可选 SDF。优化以原图重投影得分为硬门槛/正则，禁止“为物理合理”悄悄改掉明显可见位置。单图不能证明脚架背面无碰撞，也不证明生成 Mesh 可直接用于游戏刚体碰撞。

### 6. 官方开放性 / 非官方仓库静态源码审计（G）

**官方 CAST**：作者项目 https://sites.google.com/view/cast4 于 2026-11-20 可见“Code(Coming Soon)”，官方完成流水线源码、ObjectGen/AlignGen 训练权重、完整本地运行指引 **未核实**。论文属于研究方法而非发布过的 pip 包。完整复现：**当前不可计划为可执行的 4090 开箱部署**。

**MoGe 官方可用，但需独立授权使用**：https://github.com/microsoft/MoGe （此次审计 main commit 74fbce054ebed49800de42d0ad0e83495065719a，2026-08-19）。代码公开、README 提供 MoGe-1/2/3 预训练模型与点图、深度、normalized K、FOV 接口；MoGe-1 无 metric scale，MoGe-2/3 提供 metric 输出（模型“metric”不等于单张任意生成图的真实世界标定）。该仓库与 CAST 训练权重独立；先不下载/不运行。（G）

**非官方** https://github.com/FishWoWater/CAST （静态审计 main commit 45cefa44bc2742b14173f45faf00e0534e26dbef，2025-11-09）：
- README 明示 POC，未训练/提供 CAST 正式 ObjectGen、AlignGen；检测 RAM+Qwen-VL+Grounded SAM，深度 MoGe-2，遮挡图像用 Qwen/Kontext 生成，Mesh 可选 Tripo/TRELLIS/Hunyuan，位姿为 Render-and-Compare + OrientAnything / PyTorch Chamfer；若干路径依赖第三方 API 与本地服务，不是纯离线复制。（G README、cast/core/pipeline.py、cast/modules/depth_estimation.py）
- **源码与 README 的细节差异**：README 把 Scene Graph + SDF 标为 “TO BE DONE”，但仓库已有 cast/modules/scene_graph_optimization.py 和 cast/utils/open3d_sdf.py，包括图识别、网格 SDF 栅格与 pose loss；pipeline.py 的 CASTPipeline(enable_scene_graph_opt=False) 默认不启用，create_pipeline 工厂没有暴露这个参数，CLI 也无同名选项，**不能仅凭源码存在就称端到端可运行/通过验证**。（G）
- 源码中 pose_optimizer.py 的 pytorch3d.loss.chamfer_distance 导入失败处理只打印 fallback 提示、已审路径仍直接使用同名函数，表明鲁棒性仍有待检查；SDF 的水密性、变换/单位及可微损失未进行实测，不宜直接并入 Canvas。README“12GB”是 Grounded SAM 部分路径设备要求，**不是 4090 可运行整套论文算法的证明**。（G）
- 复用价值：**接口分层、debug intermediate、mask/深度/候选位姿文件组织**有启发；**不采用它的服务器依赖作为第一轮本地原型**。是否另行调查第三方模型应拆独立受限任务。（D）

### 7. 最小迁移方案 v0（待用户审阅；没有执行）

| 优先级 | 机制 / 输出契约 | 不需新模型的实现设想 | 验收/停止判断 |
| --- | --- | --- | --- |
| P0 | **CameraEvidence**：原始图 W/H、像素/归一化 K、FOV、crop、坐标约定、相机/深度来源、gauge | 先只设计显式数据结构/Blender K 转换审计；以后独立 synthetic GT FOV 灵敏度 A/B | 无同一相机可复投影，不推进任何姿态精度声明 |
| P1 | **InstanceObservation**：对象 ID、可见 Mask、遮挡分层、实例点 q、有效性/置信、观察/假设区分 | 复用 S7 YOLO Mask、S6 DA3 已有数据；人工修正小道具可见区域，绝不把全形状自动当已知 | 可见对象数量及掩码来源清楚；分割不可靠即保留 UNKNOWN |
| P2 | **GeometryCandidate + PoseCandidate**：完整 Mesh 候选、出处/许可/假设、s/R/t 多解、原视角叠图/损失 | Blender CPU 已有 Mesh / 可替换椅子原型、固定 K 的多候选鲁棒投影优化；交替替换形态和姿态，top-K 保留 | 需要同机位可见轮廓/遮挡改善且 side-view 结构可解释；仅高 IoU 不算 3D GT |
| P3 | **SupportRelation**：support/contact、有向性、置信、原图投影安全栅栏 | 静态 floor/table 支撑面和非穿插检查；可靠水密网格后才评估精细 SDF | 不允许穿透，也不允许明显破坏已确认原图投影 |
| 条件 | Object-level neural generation / officially trained AlignGen | 不在 v0：权重未开放；另案先查许可/算力/真实效果 | 只有经独立授权及可重复 4090 资源证据才准入 |

**提议的首个（未来、未执行）控制实验**：
1. **输入**：保存的 S7 原图/Mask/DA3/K 与一个新建 **Blender 已知相机 GT 的小合成桌椅图**。两组明确分开；S6–S12 冻结数据只读，**不再围绕旧椅子调参**。
2. **自变量只改一个**：在 synthetic 图分别用真 K、故意偏小/偏大 FOV，Mesh 与外参固定；记录重投影 IoU、边缘误差、接触、姿态真值误差。原图无 GT 只报告投影残差和多解，不写“恢复真实朝向”。
3. **随后比较**固定单形状优化 vs 多形状候选+位姿交替；以及无/有轻量支持关系。反例包括椅子对称朝向、桌面杯子、小物件遮挡，绝不凭图片增添第四把椅子。
4. **输出**：各版本 CameraEvidence / InstanceObservation / GeometryCandidate / PoseCandidate / SupportRelation、可见 overlay、独立斜视检查、未知列表及 CPU 时间。对比 S9–S12 时限定“不同任务阶段的定性经验”，不把旧锚点误差当新实验真值。
5. **Gate**：P0→P1→P2→P3，任何阶段若仅在原视角掩饰形状失真或需未授权 GPU/云调用则停止并先评审。若不能改善源图忠实度，转而将 CAST 思路仅保留为未来资产工作流。

**建议当前决策**：通过论文/源码阶段评审后，可将 **P0 相机契约 + P2 多形状候选迭代**作为下一次独立 CPU 技术验证候选；P1 可复用现有 YOLO/DA3 证据；P3 保持后置。**本节是研究方案，不代表用户已经批准测试。** 保留 WAR-101 In Progress，待用户审阅是否进入后续实施阶段；不新建 Issue、不修改 WAR-96/102/生产代码/任何运行中的服务。（D）

### 8. 证据、可复核入口与未解问题

主要一手资料（已读取正文，不引用第三方“论文讲解”替代）：
- CAST 论文 arXiv HTML v2，2025-05-13： https://arxiv.org/html/2502.12894v2 （§3 预处理、§4.1 ObjectGen、§4.2 AlignGen、§4.3 β 迭代、§5 SDF、§6.1 参数和实验、§7 局限）。https://arxiv.org/abs/2502.12894
- 作者项目： https://sites.google.com/view/cast4 （代码发布提示）
- MoGe 正式仓库： https://github.com/microsoft/MoGe （2026-11-20 已核对 README，当前新版本并非论文中直接实验条件）
- FishWoWater 静态源： https://github.com/FishWoWater/CAST/tree/45cefa44bc2742b14173f45faf00e0534e26dbef/cast ，重点 core/pipeline.py、modules/depth_estimation.py、pose_estimation.py、pose_optimizer.py、scene_graph_optimization.py、utils/open3d_sdf.py
- Eric 冻结反例： docs/validation/WAR-101/da3-chair-da3-anchor-holdout-20261120/README.md；docs/validation/WAR-101/da3-chair-rule-proxy-variants-20261120/README.md
- 注意：先前论文 PDF 体积限制导致此轮**采用 arxiv 官方 HTML 正文逐节核验**；未声称做了 PDF 逐页截图或运行作者代码。官方/非官方 4090 峰值显存、训练权重未来是否开放、相机畸变与新图上极端遮挡的可靠性 **U**。论文作者自己承认细节精度、透明/布料/玻璃仍有局限（§7）。

**交接状态**：文献与源码 **只读审计已完成**；v0 方案 **待评审**；任何 CPU 验证、模型下载、GPU/云推理、生产修改均未授权，也均未实施。下一步是用户选择是否批准严格隔离的 CPU 最小验证，而非继续同一 DA3 椅子调参。


---

## 2026-11-20｜S13 受控 CPU 合成实验：P0 FOV × P2 几何候选/位姿交替（已执行，待复核）

- **范围/O**：用户批准推进上一轮的下一步，在 Eric 独立新建 `docs/validation/WAR-101/cast-camera-shape-cpu-20261120/`；仅 numpy + Pillow 自制合成盒状椅子、前景桌子近似遮挡及针孔透视可见 Mask，**不是 Blender 渲染、官方 CAST、深度模型或真实照片测试**，没有 GPU、云端调用、生产代码修改。S6–S12 证据不变。本轮以固定可重建的 **合成 GT** 测试相机/形态/位姿耦合；原图真实尺寸/背面依旧 UNKNOWN。
- **P0 同 Mesh/同 Pose，只变相机**：水平 FOV 真值 58°，另设 46°/52°/64°/70°，源机位可见轮廓 IoU 分别 **0.2924 / 0.5185 / 0.5338 / 0.3293**，真值 FOV=58° 时 **1.0000**（程序内自洽检查，非真实相机误差验证）。当错误 FOV=46° 并允许优化 x/z/yaw/scale，同形状源图 IoU 能回升至 **0.8392**，却产生 z **0.57 合成单位**、scale **0.152** 的 GT 误差；证明这个合成例里 **错误内参可以被位姿部分代偿**，单图分数不足以保证 3D 真值。
- **P2 同相机/同 GT Pose，只换几何**：真形状 `slats` / 错形状 `panel` / `low`，同位姿 IoU **1.0000 / 0.8109 / 0.7020**。控制初始 pose、4 层坐标下降预算相同：一直使用错误 `panel` IoU **0.7896**，允许在三种 GeometryCandidate 间改选后用 `slats` 获得 **0.9304**；**正确 Mesh 的 oracle 单次配准也为 0.9304**，因此**“多形状候选”有价值，但不能宣称交替迭代优于已知真形状的单轮拟合，更不能宣称是 CAST 正式 ObjectGen↔AlignGen**。恢复的 pose 对合成 GT 接近（yaw 29.375° vs GT 30°）。
- **效率/边界**：共 1,183 次软件投影 IoU 目标求值，纯 CPU 脚本计时 **0.87 秒**（非端到端 Qwen/DA3/Blender/CAST）；粗糙离散局部优化存在局部极值；桌面遮挡为固定屏幕 Mask（非逐三角精确深度缓存）。任何真值与米制仅由合成输入自定义，真实图上仍需独立实验。
- **文件入口**：`docs/validation/WAR-101/cast-camera-shape-cpu-20261120/README.md`，同目录 `run_cpu.py`、`result.json`、输入/遮挡 Mask、消融叠图、`sha256.json`。关键标准：`P0_SYNTHETIC_COUPLING_PASS / P2_CANDIDATE_VALUE_PASS / ALTERNATION_BEYOND_ORACLE_NOT_PROVEN / REAL_3D_RECONSTRUCTION_UNKNOWN`。
- **下一关（未实施）**：为验证可迁移至 Canvas Lab，做 Blender **真实 Mesh + CPU 渲染** 已知 K 的 GT 测试，再用冻结参考图（只有 2D/DA3 辅助、无真实 3D GT）进行同图验证；优先找出错误 FOV、形状与尺度如何互相补偿。P3 Support/SDF 继续后置。没有进一步 GPU、云端、生产代码授权；此阶段只证明“合成简化 P0/P2 思想”，不是产品闭环。


---

## 2026-11-20｜S14 Blender 5.2.3 实 Mesh / Cycles CPU 相机 GT 复核（已执行，阶段收口）

**本节接续 S13；前文 S13 的“下一关尚未实施”是历史时间快照，不是当前未做任务。** S14 独立报告与全部脚本证据见 Eric `docs/validation/WAR-101/cast-blender-cpu-camera-pose-s14-20261120/README.md`，以及同目录 `S14_camera_mesh_gt.blend`、5 张真正 Blender Cycles CPU 参考图、`blender_manifest.json`、`mesh_{slats,panel,low}.json`、`result.json`、6 张审阅拼版、`reopen-audit.json`、失败试验副本和 `sha256.json`。**未运行 CAST/MoGe/DA3/YOLO/GPU/云服务，未修改生产代码；WAR-96/102 及 S6–S13 冻结证据不变。**

- **原生 Blender 输入/O**：构造一个支撑地面的盒面/圆柱/bevel 组合完整椅子，三套候选 `slats` 12 部件/664 三角、`panel` 8 部件/448 三角、`low` 8 部件/448 三角，桌面遮挡与地面有独立 Mesh。已知原相机 640×480、水平 FOV=58°、已知 root `x=-0.32,y=0.32,yaw=25°,scale=1`。五张独立 Cycles **CPU** 图覆盖有/无遮桌、不同相机、yaw=-35°、真面板形态。第二个 Blender 进程重新打开 `.blend`：**REOPEN_PASS**，只有目标 slats 12 个子 Mesh 可见，相机、Mesh 数量及 CPU 配置保持。
- **P0 CAMERA/OBSERVE**：用官方 Blender `world_to_camera_view` 与独立 `K×inverse(camera.matrix_world)` 透视投影在四个锚点比较，最大像素误差 **1.30×10^-5 px**。独立 CPU 顶点/三角片栅格与 Blender Cycles 实际参考轮廓主机位 IoU **0.9070 有遮挡／0.9136 无遮挡**，通过预置 0.90 校验；独立斜视 **0.8625**、yaw=-35° **0.8781** 低于 0.90，反映 Pillow 与 Blender 不同深度/抗锯齿/固定遮挡处理，**必须保留为评测误差风险**。原相机只改 FOV 为 46/52/58/64/70° 的冻结 pose IoU **0.3117/0.4441/0.9070/0.4838/0.3410**。
- **K 与位姿代偿/O**：错误 FOV=46° 经通用 3×3 多起点的 x/y/yaw/scale 优化后单图 IoU 可达 **0.910**，但相对独立 Blender GT **深度 y 偏差 0.42、scale 偏差 0.170**；错误 70° 的 IoU **0.884**，深度偏差 **0.40**、scale 偏差 **0.1625**。真 K 58° 的相同局部优化仅 **0.815**（未找到真实 GT 位姿，存在局部极值），**绝不解读为“错误相机比真相机更准确”**。这正是单视图 IoU 无法代表 3D 真值、算法可能用位姿补偿相机 FOV 的受控证据。
- **P2 形态替换/O**：真 K、同源 mask、同 initial pose 与 4 层优化预算，固定错误 panel IoU **0.7409**，候选自动选对 slats 再拟合 **0.9176**（+0.1767）；已知真 slats Mesh oracle 也为 **0.9176**。因此形状候选比固定错形状有效，但**没证明交替迭代比正确完整 Mesh 的一次配准更好**。独立侧视 holdout 中错误 panel **0.6640**、选对 slats **0.8129**，都低于真实几何的独立近似投影基准 **0.8625**，不得宣称真实多视角恢复。
- **新增控制样本/O**：slats 真 yaw=-35° 的三候选里 slats 最优 IoU **0.8922**（真 Mesh 本身与 Blender 独立栅格 IoU 0.8781）；真 panel 背板样本里 panel 最优 **0.9416**（真 Mesh 栅格基准 0.9501）。说明不同朝向与候选真形状可被区分，但仍仅是相近合成模型的局部验证，不能外推游戏资产重建。
- **失败保存/O**：`pilot_visibility_fail/` 记录 Blender 父 Empty 设置 `hide_render` 不能保证每个子 Mesh 不渲染，导致错误 panel 曾在错 GT 画面得分更高、主机位真 Mesh IoU 不到 0.90；逐子 Mesh 显式隐藏后重跑通过。另留 `pilot_cam_distance_6p5/` 初始取景过小、`pilot_optimizer_3yaw/` 简单初值局部极值版本，不能静默覆盖失败经验。
- **成本/O**：小合成场景五图 + .blend 的 Blender 脚本内约 **2.00 s**；独立 numpy/Pillow 评估约 **12.29 s／7,543 次目标求值**；不含研究、人工检查、跨设备通讯/工程生产流程，**不能称真实 CAST、DA3 或完整 Canvas 生成耗时**。
- **发布/状态**：Canvas Agent 此轮 `hasCanvas=false,clients=0`，没有可写的目标网页，**未发布任何 S14/S13 节点**，不擅自重启/切换或影响其他任务。完整本地 PNG/脚本可审阅。SHA 校验：S14 报告 `c678f2ac2a5d053132890a13ef56c48b30fd00fbc317ec8b384fd14c9e01cc59`；主 `.blend` `2dcd91977ddca453075a4ff707304aed319317e1eb4800dab8a24cc372aa1345`；S14 `sha256.json` 本身 SHA `7d0e32ae0027bd7afc48739706b12cb957bae944df31e532537d9748e3ec68c4`。Git 冻结在独立 S14 分支，未推送远端（提交号见 Linear）。

**阶段 Gate：`P0_BLENDER_K_PASS / MAIN_VIEW_MESH_REPROJECTION_PASS / SHAPE_CANDIDATE_GAIN_PASS / SIDE_VIEW_RASTER_LT_THRESHOLD / ALTERNATION_VS_ORACLE_NOT_PROVEN / NATURAL_IMAGE_3D_GT_UNKNOWN`。下一步推荐 S15：先修独立栅格与深度遮挡的基准差异，再只读复用冻结餐厅图/已有 YOLO-DA3 的可见 Mask 做同图 2D 验证，保留物体形状未知和单图真实尺度/方向未知；不要再对 S12 椅子做同源锚点硬拟合。P3 Support/SDF 后置，任何 GPU/新权重/付费服务/生产代码仍需另行授权。**


---

## 2026-11-20｜S15 CAST 思想从 Blender 合成 GT 转向冻结 Qwen 图片（已执行）

**现行研究状态**：S15a 已修正已知 Blender Mesh 的 CPU Z-buffer 深度/遮挡评测误差；S15b/c 已对已有 Qwen 餐厅参考图 **前左单椅** 进行四形态候选 + 位姿拟合及真正 Blender CPU Mesh 渲染和可编辑 `.blend` 交付。**这不是 CAST ObjectGen/AlignGen 正式代码或训练权重，未运行新的 YOLO/DA3/GPU/云端推理、未改生产代码及历史冻结数据。** 详细权威报告与所有参数、可重跑脚本/失败证据在 `docs/validation/WAR-101/cast-real-image-cpu-s15-20261120/README.md`；该文件 SHA256 `32eb4cfa87033b3d04088ba99b0bb412061b8cd9e7562f7d0cd2ab9b8fea947a`，独立研究清单 `sha256.json` SHA256 `af0406a068276461c2d4cb878c78e9eb1dc24b769977471ebebce5839f78a50d`。可编辑工程 `S15_4_candidate_poses_editable.blend` SHA256 `35cc71423fe5b348f9060ecb95ef29d3043b8e221fcb44b13eb1e25f696bbc2c`（四候选是**一把椅子的互斥假设**，默认只显示 slats 12 个 Mesh，第二 Blender 进程重开 PASS）。

- **S15a 真 Blender GT 独立再审**：对桌面/桌腿和椅子的真实三角网格做 CPU 透视正确 `1/Z` 插值、最近可见物体判定，五组 S14 CPU Cycles 合成图的可见轮廓 IoU 从旧方法 **0.907/0.914/0.862/0.878/0.950** 提升到 **0.957/0.959/0.922/0.967/0.972**；五项均超过 0.90。此项测的是**已知构造几何**与参考渲染的一致性，不是图像重建质量。
- **S15b/c 原 Qwen 样本与同图对照**：复用 WAR-96 012 冻结 **1024×576** Qwen 餐厅图、WAR-101 S7 YOLO11m 冻结 **3 椅 1 桌**、S9 DA3 **自估计相机 K/地面 frame**，只研究 **前左椅 chair_01**，不加第四椅；比较 S9 既有 12部件白模 vs S14 Blender 完整 slats/panel/low Mesh 候选。完全相同的源图、DA3 K、YOLO Mask、优化预算与 Blender Cycles CPU 实渲染下，原分辨率 IoU **0.8308 / 0.8650 / 0.8434 / 0.8245**；最佳 slats 相对原白模 **+0.0342 IoU**。不同形状和根变换都是资产先验/候选假设，**没有独立真实 3D GT 或真实相机标定**。
- **工程闭环**：已交付含 4 个互斥候选 Collection/PoseRoot、可移动 Mesh、DA3 估计原机位与 side-view、打包 Qwen 图的可编辑 Blender 工程；重新打开核验 PASS。Blender 原机位 P0 数值核对与 DA3 K 差约 **0.27–0.69 px**（未精确实现非中央主点/像素纵横比的亚像素差异），不意味着 DA3 自标定相机是真值。
- **失败/风险与画布**：第一次 Blender `world_to_camera_view` 在新建 camera 后未更新 depsgraph，异常巨大投影误差；留 `pilot_stale_camera_projection/`，修正后重跑。Canvas Agent 起初连接 WAR-101 项目，但发布 S15 新图时出现 **版本冲突：客户端版本 268，最新 270**，正式 API 拒绝保存；回读 **52 节点/46 连线，零 S15 节点**。为防旧页面覆盖，**未绕过 WAR-98 版本保护，也未重启/刷新其他连接页面**。图片/叠图及待安全重试的 add-only 发布脚本只保存在 Eric。本轮文档/Git 证据不应描述成「已发布画布」。
- **S15 判定**：`ZBUFFER_GT_PASS / QWEN_SAME_MASK_FIT_GAIN / BLENDER_EDITABLE_PASS / METRIC_3D_GT_UNKNOWN / CAMERA_TRUE_K_UNKNOWN / CANVAS_CONFLICT_NO_WRITE`。**下一步 S16**：先让 WAR-101 画布客户端版本安全对齐后按需发布；在已有 S7 另外两椅/桌上复用当前共享 K、形态假设与遮挡证据进行对象关系检验，不能只以源图分割 IoU 推断物理空间正确；P3 Support/Contact/SDF 后置，任何新权重/GPU/云/生产改动另行授权。WAR-101 整体保持 In Progress。


---

## 2026-11-20｜S16 三椅一桌共享相机 + Blender 联合遮挡验证（已执行；新浏览器画布待创建）

**用户决定展示分离**：S15/S16 后续内容应放到**独立的新 Canvas Lab 画布章节**，不再追加节点到包含 WAR-101/104/105 混合内容的旧画布。Canvas Lab 新画布从标准 Origin `http://canvas.localhost/canvas?mode=new` 由浏览器客户端创建，正式 Canvas Agent API 无创建 project 功能；远程尝试打开客户端浏览器受操作权限拦截，**未绕过、未写 IndexedDB、未建新项目，Agent 当前仍指向旧画布**。已制作 `docs/validation/WAR-101/cast-multiobject-cpu-s16-20261120/new_canvas_chapter.md`（摘要/图顺序/限制）和 `publish_new_canvas_chapter.py`（需核验真实新 projectId、空白项目、正式 API add-only、回读，非当前已执行），另有 `chapter_s16_six_panel_review.png`、联合源图和侧视。用户打开新画布后才可发布并把实际 URL 写入 Linear；**不能提前声称发布成功**。

- **范围和输入（O）**：S16 不重新运行 GPU/DA3/YOLO/云模型，不改 WAR-96、WAR-102、S7–S15 原始证据，也不修改生产代码。只读复用 Qwen 1024×576 冻结图、S7 高置信 **3 把椅子 1 张桌子**（chair_00、chair_01、chair_05、dining_table_02；排除低置信 chair_06）、S9 DA3 自估计的单一共享 K 和 ground frame、S14 Blender 几何形态先验、S15 前左椅 root 参数。
- **S16 CPU 形态/姿态独立匹配（O）**：固定全局 DA3 自估计 K，后两椅分别在 S9 proxy/slats/panel/low 四候选中按相同优化预算拟合；桌子在 bare/tablecloth 两种人为完整规则白模中拟合；S15 前左椅不重跑。原图 1024×576 CPU 投影与冻结 YOLO Mask IoU：**前左 slats 0.8672／前右 slats 0.8947／后左 panel 0.8598／桌布桌 0.7972**。都是**同图模型伪标签**、没有外部 3D GT，形状先验/隐藏椅腿不代表图像真值。
- **Blender 5.2.3 Cycles CPU 真 Mesh（O）**：从 4 个实际不同物体创建 **前左椅 12 Mesh + 前右椅 12 Mesh + 后左椅 8 Mesh + 桌子 6 Mesh = 38 Mesh**，同一个相机 root 和可编辑物体各自 root；6 张真实 Blender CPU PNG（四对象隔离、联合源机位、联合侧视），工程 `S16_three_chairs_one_table_editable.blend`。共享 DA3 相机数学投影与 Blender 视图锚点的像素差约 **0.28–0.65px**（非照片标定），**第二独立 Blender 进程 REOPEN_PASS**。
- **联合遮挡对照（O）**：真正 Blender 原分辨率 CPU RGBA 隔离与联合源机位渲染，统一保持**排除桌子 YOLO Mask 的椅子计分策略**（这是“假定不可见区域排除”，不代表深度真值）。每个对象“单独/联合” IoU 分别：前左 **0.8648/0.8687**；前右 **0.8850/0.8849**；后左 **0.8545/0.8545**；桌子 **0.7962/0.7879**。后左椅若完全不排除桌子预测区域，联合 IoU 仅 **0.7528**，说明模型与遮挡假设强烈耦合。四个独立 CPU 代理原图投影有 **14,954 重叠像素**，实际 Blender 四对象隔离 Alpha 重叠 **14,266 像素**（定义/渲染误差不同，不能将差异说成性能提升）；后左椅与桌子候选重叠约 **9,903 像素**，但 YOLO 两个实例 Mask 重合 **3 像素**，联合 Blender 使后左椅约 **9,540 像素**被其他物体遮挡。**这些只是当前根位姿、先验几何下的模拟空间遮挡，真实前后关系、接触穿透/米制、背面几何仍 UNKNOWN**。
- **成本（O）**：S16 四对象 CPU 2D 候选拟合脚本内部约 **8.18 s**，Blender 6 张真实图+工程的脚本内约 **3.5 s**，均不是全部 Agent 工程耗时、也非 CAST 官方运行耗时。
- **唯一详细资料和复核入口**：Eric `docs/validation/WAR-101/cast-multiobject-cpu-s16-20261120/README.md` SHA256 **`44aa7a51f721a07cf7a99f6628d982019ea9ec7de0cb6842bd9e5e74bdd583c8`**；主 `.blend` SHA256 **`9048c1a3177ee5f7b370fdf2f3e2f1e03b7ebd9e635623a64b610a2a40f175a7`**；`new_canvas_chapter.md` SHA256 **`2a3430663e7bb607f1709bd7ab9c91f0279bbce9b6761fe42cb638897e575455`**；`sha256.json` 清单本身 SHA256 **`bf11a01508a4c3d4b2207d9ebc8dc2cb2f22669b0b291137c9db1f6c7817d819`**。共 32 个原始输出/脚本/日志等证据文件，在独立 S16 Git 分支冻结后回读校验，提交号见 Linear。
- **Gate/后续**：`SHARED_K_4_OBJECT_CPU_TEST_PASS / BLENDER_EDITABLE_38_MESH_PASS / SAME_YOLO_MASK_FIT_ONLY / INTEROBJECT_OCCLUSION_UNRESOLVED / REAL_3D_GT_UNKNOWN / NEW_CANVAS_PENDING_CLIENT_CREATION`。下一步 **S17** 优先独立审阅桌子/后左椅几何与物体接触、相机 K/尺度/形状歧义；没有可靠外部证据不得宣称 Game-ready。若用户新画布打开并绑定，才执行 add-only 展示，不能破坏旧画布或 WAR-98 的版本保护。GPU、新模型、付费/云调用及生产修改另需授权。WAR-101 保持 In Progress。
