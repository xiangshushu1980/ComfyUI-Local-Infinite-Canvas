# WAR-102｜Qwen Image 场景空间控制与视觉合理化：只读研究与实验方案 v0.1

日期：2026-11-20。状态：只读研究结论 + 实验协议冻结待批；无新增 GPU、生成图、生产代码修改、Canvas 写入。WAR-102 属 Canvas Lab Rebuild，关联 WAR-96（其 016 仍是独立忠实恢复计划，不占用）。

## 目标及判断

Qwen 负责可感知的场景视觉设计、自然比例感、材质和局部视觉编辑；Scene Proposal/Blender Agent 负责对象实例数量、空间关系、接触/遮挡/通道约束、稳定对象 ID、可编辑几何、原机位重投影；Director 负责演员 Blocking、镜头空间、观众可见性。H3 可补材质、光影、运动和未指定细节，但不是剧情硬约束纠错器。视频目标 L2：涉及镜头与操作的结构/遮挡/通路必须可验证；Game-ready L3 延后。保留 Object ID、Mesh、单位与尺度假设、语义、变换矩阵、来源和版本，为未来游戏资产做准备。严禁将单图图片美感等同真实三维尺度。

## Eric 既有证据（历史事实）

- `docs/validation/WAR-96/experiment-008/main-markdown-source-v10.md`：LC1 同 prompt / seed 96111908 / 8steps / 1024×576：A纯Prompt、B白模+俯视、C抽象俯视、D抽象俯视+稀疏透视线。已有4张冻结输出；B出现CG/白模偏向，C可见四椅但方位不合，D仅明确三椅。视觉初评不是正式物体关系或导演 PASS。
- 同文件 LC2：同一会议室 P(无图)/C(抽象俯视)/D(俯视+稀疏透视)，seed 96111921/22/23，共九张原始生成有 SHA 和 workflow。已有13张组内对照，**不重跑**。三seed尚不足以声称跨场景泛化。
- `docs/validation/WAR-96/layered-recovery-011-012-review.md`：011 遥控器被生成在杂志上，不是要求的部分遮挡在杂志下；012 餐厅要求四把椅子，但原图仅能确认三把。
- `experiment-012-dining-props/README.md`：012 Qwen历史墙钟3.4秒、DA3 3.549秒，图像仅部分符合；DA3无保证独立桌面小物、绝对米制与隐藏面。
- `experiment-014-dining-props/README.md`：复用012，第四把椅子由剧情(C)+Agent假设(A)补建，绝非图片观测；独立 .blend/可编辑对象已确认，不等于视觉忠实恢复。
- `experiment-016-reference-fidelity-plan.md`：016 PLAN ONLY，拟忠实还原012→014并重投影、单独做导演修订。本研究不覆盖016。
- 仍缺统一的逐物体 ROI/朝向/遮挡量化与独立视觉审阅，故不能宣布哪种参考总体胜出。

## 2026-11-20 公开技术核查

- **Qwen-Image-2.1** 2026-09-20发布，统一文本生图+编辑，官方介绍圈选/标注/独立 mask、多图参考，ComfyUI原生提供生成和编辑及Turbo模板。官方 https://qwen.ai/blog?id=qwen-image-2.1 、代码 https://github.com/QwenLM/Qwen-Image-2.1 、ComfyUI指导 https://github.com/Comfy-Org/docs/blob/main/tutorials/image/qwen/qwen-image-2-1.mdx 。
- ComfyUI Text Encode Qwen Image 2.1 有16张图槽位，但官方示例编辑模板连接前10张；**节点槽数不代表控制效果已验证16张**。编辑的 image_1 为被编辑底图，image_2+ 为额外参考，顺序在 prompt 中以 <image1> 等指定；参考图不是深度几何真值。
- **Mask须区分两种途径**：ComfyUI 官方教程 Mask Editor 的 Paint Pen 实际把有颜色的涂画标记写入 RGB，prompt按区域颜色定位；这**不等于独立 mask tensor** 的硬边界。Qwen官方展示独立 Mask 输入，但 Eric 当前 ComfyUI workflow 对此具体连线、是否严格保持未编辑像素尚未核实，不可直接认定“局部硬锁”已具备。
- 官方 ComfyUI模板 `refine_prompt` 默认为off；启用 prompt enhancer 会修改实际输入内容，还涉及 thinking/max_length；A/B测量必须冻结该变量并保存真正送入模型的改写文本。
- 2026-10-17 社区对 Qwen Image 2.1 做8种编辑压力用例，含对象搬移和新视角；作者指出大幅视点变化需要猜测不可见区域，且每场景一图不能给稳定率。测试机A6000约45秒/图，不能换算为Eric 4090。来源 https://huggingface.co/blog/hexgridcloud/qwen-image-21-edit-8-real-world-image-editing-stre 。
- 社区自定义注意区域方案的报告提及角度/姿势变化的稳定性问题，尚属作者反馈而非可靠统计：https://www.reddit.com/r/StableDiffusion/comments/1wx6t0v/ 。
- Qwen-Image-Edit-2511仅作历史编辑基线；Qwen-Image-Layered 的2D层与3D Mesh不可混淆。新增 ControlNet/专用深度条件路线必须先找到确实受支持的模型/工作流，不能将“把深度图作为参考图上传”写成几何硬条件。

## 约束控制矩阵（假说、非实测排名）

| 路径 | 证据 | 风险 | 动作 |
| --- | --- | --- | --- |
| Prompt-only | 008 A/P, 011, 012 | 数量、遮挡和朝向违例 | 已有基线不重跑 |
| 白模+俯视 | 008 B | CG风格注入 | 重审已有图 |
| 弱俯视 | 008 C/LC2 C | 布局仍非严格 | 优先打分 |
| 弱俯视+稀疏透视 | 008 D/LC2 D | 仍会丢椅子 | 已有图打分 |
| DA3或透视/深度图直接条件 | 未证实Qwen原生精确接口 | 误认视觉参考为硬深度控制 | 核查源码后再决定 |
| 圈注RGB局部编辑 | 官方ComfyUI指南 | 涂画可能残留或整体漂移 | 未来实验组 |
| 独立Mask编辑 | 官方宣称，Eric连线未核 | 非目标区域是否锁住未知 | 先只读核查 |
| 多轮编辑 | 本地针对性证据未知 | 逐轮累积漂移 | 单轮过关后才增加 |

## 冻结最小实验计划（未经用户授权，不执行推理）

**Phase A（零GPU）**：读取008 LC1四图 + LC2九图，核对每张真实输入Prompt、seed、模型、steps、输入图列表、输出SHA。按单图记录门位（东墙）、中央桌、椅数及椅背朝向、唯一杯与笔、门口通道、物体大小相对合理性、照片真实感、导演构图。分开统计“剧情硬约束符合/不符/不可判定”“自然度主观分”“出处来源”，不得用同场景多个seed宣称跨场景通过；先形成哪几类弱参考有改善的初步排序。

**Phase B（待单独批准后，使用Hive真GPU租约）**：复用011原图修正杂志与遥控器上下遮挡；复用012餐厅图修正四椅数量/功能朝向/通道。先比较纯文字整图编辑 vs 彩色圈注RGB区域编辑；只有确认Eric可支持**真正独立 mask** 才加入原图+独立mask。严格保持原始输入、prompt内容、seed、采样步数/模型、参考序号、enhancer、分辨率一致，每个条件先一张；记住遮挡修好但其他关键物体坏掉仍为FAIL。评价：目标纠错、非目标位移和计数、ROI外变化、阴影/支撑连续、生活自然度；若首轮有效才增第二seed/第二轮编辑并追踪累积漂移。失败结果与参数均冻结，不静默抽卡挑成功。

**交接**：可行候选仅交给WAR-96做统一Scene Proposal/Blender同摄影机重渲染、关键遮挡与导演确认，不代替016。禁止把单张编辑图宣称为真实三维多视一致。

**停止条件**：mask没有真实可控接口、对照变量无法冻结、产生新的同级剧情硬约束违例、连续重绘明显漂移、Hive资源不可用、成本超预算，均停止新生成先报告。

**时间预估（非执行实测）**：Phase A 45–90分钟；Phase B 未来条件配置+少量图编辑及评估45–90分钟；结论/交接15–30分钟，总2–3.5小时，未含模型安装排错和用户等待。每阶段记录大约分钟、请求/输出SHA、prompt ID/版本、失败重试与总墙钟；历史生成本轮调用数为0。

## 后续门控

本轮只读研究及本地研究Markdown整理，不碰GPU、模型生成、新图、正式Canvas或生产代码。下一步完善已存在编辑模板的输入实际连线、Eric已有权重是否包括编辑可用配置，再做008图像标注（只读）。Phase B必须用户另行授权。WAR-96 SOP v0.2不因此自动升级。

### Eric workflow 的只读节点实证（2026-11-20）
读取 008/qwen_{a,b,c,d}_run_01/workflow.json：A 的 TextEncodeQwenImage21 无 image 输入；B 真实有 images.image_1/2 + 两个 LoadImage；C 真实有 image_1；D 真实有 image_1/2。这说明 008 的四种视觉参考条件**已进入编码器**，并非仅在 Canvas 展示。它仍不能证明参考图约束严格满足场景几何。当前这些 workflow 未看到独立 mask 编辑的输入，所以不能将 008 作为 mask 能力证据。

## 2026-11-20｜用户追加 GPU 授权后的真实实验（小样本，非整体通过）

用户在本对话中明确授权 GPU、ComfyUI 工作流修改及直接调用。执行者 ChatGPT→DCR→Eric，Hive readiness=eligible，服务 ComfyUI 0.44.0、4090，队列原为空。创建真实 gpu:0 lease `b9dbe8cc-3ff5-45f2-8ac9-b3f627b50b38`，heartbeat 成功；三次单次 POST 各有独立 prompt ID 与 /history 输出，最终队列空，lease 已释放且 occupancy 为空。**未修改 ComfyUI/Canvas/Agent 生产代码，没有运行 DA3/H3 或 Blender 生成。**研究脚本与输入/输出、workflow、history 均存本目录。

**B1 / 011 客厅遮挡**：直接以 011 冻结原图 SHA `1ac48c010c6924cc863b2ec87d97235767dac6d138c8b70d840e6c17fa0ff045` 作为 TextEncodeQwenImage21.images.image_1，复用原 Qwen Image 2.1 Turbo INT8 + Qwen3-VL encoder、8 steps / 1024×576、seed 10201101。
- `experiment-b1-011-text-edit/`：纯文字要求遥控器在杂志**下方**且只露一端，真实 prompt ID `f2e07bf4-4a7c-4903-9d67-8532f2bac71d`，GPU执行历史 start→success 约17.1秒（含首轮模型加载），输出SHA `676d7394e4ff809b4721ca8386c6083bc83b88c5cc665674c7216e02724158de`。**视觉 FAIL**：仍然是遥控器压在杂志之上/不具备杂志覆盖遥控器的可辨关系；其他房间大体保持。
- `experiment-b1-011-marked/`：原图另存加红色目标椭圆（由RGB标记，并非独立Mask），同 seed、模型、steps、分辨率，prompt 明确红圈区域编辑并移除圈线；prompt ID `58d1d7ac-b5ea-484a-8b27-dd8ab61fa2d3`，history 约3.9秒，输出SHA `06d255a67ba895d440523b9673eaec42d1e6df2fd285c7fe013f505a93ba6aa0`。**视觉 FAIL**：圈线消除，但遥控器仍压在杂志上方。两轮不满足硬约束；不继续盲目抽卡。
- 仅供全局漂移诊断，选原图与结果同位置固定 ROI(x425–625,y367–450)，之外 RGB 平均绝对误差 MAE 约5.81（文字）/5.58（圈注），像素均差超过20的比例约3.93%/3.39%；仅评估图像变化而非语义保持，不能因此判定编辑成功。

**B2 / 012 餐厅四椅**：冻结原图 SHA `88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28`，同 Qwen Turbo、8steps/1024×576、seed 10201201，原图作为 image_1，纯文字要求保留原有三椅并额外新增一把清楚可见的第四椅、保证朝桌和通道。prompt ID `ca5500fc-90b9-4461-b4dc-4e8193652ef9`，约3.75秒历史执行，输出SHA `c0bca6bcc0cf4a89a70db830ed6d9c33866bd14f8de1a8538112b846e78305da`。**视觉 FAIL**：仍仅三把清楚可辨的独立椅子，右侧已有椅子发生较大位移；模型似乎“搬动”现有椅子而非新增第四实例。其他餐具总体保留，不能判定原空间关系完全保持。

**Qwen 原生独立 Mask 可执行性核查**：Eric 当前 `GET /object_info` 的 `TextEncodeQwenImage21` 有 `images.image_1..16` 图槽而未列独立 Mask 输入；本机官方 `image_qwen_image_2_1_turbo_image_edit.json` subgraph 含 `LoadImage`、`TextEncodeQwenImage21`、`EmptyLatentImage` 等，没有独立 mask 节点。**只能证实当前官方模板没有硬 Mask 通道**；不能推断模型架构永远没有 mask 扩展，也不可把 RGB 圈注宣称像素硬冻结。若下一步要做真实 inpaint，须另核查专用 Mask 合成/重绘/约束路径，且以另一实验条件登记；暂不强行接入一个并不存在的输入。

**Phase A 历史图像复核**：将008 LC1四图与 LC2 P/C/D 三 seed 九图排成 `historical-008-contact-sheet.jpg`，原始生成未重跑。可直观看到 B 的白模+俯视风格渗透，其他组整体倾向逼真室内，但不同 seed/条件下椅位数与方位、门开口和机位变化明显；虽然部分弱控制组表现可用，仍不能说明严格位置/数量 PASS。完整逐物体标注与人工导演评估尚未完成，保留 UNKNOWN。

**阶段判断**：这三次生成证明 Qwen 2.1 Turbo 当前参考编辑 workflow 可用，且会改动指定图像；**不证明** 能可靠执行离散的遮挡顺序修正或在单视角中准确补齐椅子且保持空间。对 WAR-96 的意义是：剧情硬约束应始终由 Scene Proposal / Blender Agent 作为几何真值；Qwen 生图追求视觉合理，但不能直接将单图导入为准确场景事实。

**下一步**：优先设计「Blender 先改确定性几何/可见遮挡 → 渲染同机位参考 → Qwen仅负责视觉自然化」路线与目前「Qwen局部编辑硬纠错」对照；如引入专门 inpaint 模块，先严格确认模型/ComfyUI实现与影像非目标区的保护策略。后续执行前明确 GPU 新一轮上限与可检验标准，停止无门槛多 seed 抽卡。WAR-96 016 保持独立。

## 2026-11-20｜C1 四椅 Blender 结构参考 → Qwen 自然化（真实运行）

用户确认“试试”，按最小单样本对照执行，未创建新 Linear Issue、不占 WAR-96 的 016 Canvas 编号；**全程复用已冻结的 014 四椅 Blender .blend / 014 主机位白模图，不重新运行 Blender，不移动/添加任何网格、不覆盖 014**。视觉风格参考为 012 的原始三椅照片；参考图的机位与白模机位并不完全一致，要求 Qwen 优先保留白模空间、仅借用照片材质/自然光。此次测试的是 **Blender 已修正结构 → Qwen 合成自然视觉**，不是已证明 Blender 基于原图自动恢复成功或像素几何配准。

- 结构白模：`docs/validation/WAR-96/experiment-014-dining-props/blender_run/initial_main.png`，SHA `309b9832942ebbba821be3607e3fef2dea777f23641d9096c7b3d6b9381f2f3b`（注意 SHA 以 `experiment-c1-blender-guided/review.json` 的自动核算为准）。源 014 .blend SHA `209558924e7b380ec2e99b36dd1c152588b145d1268fe47f4f1e87ca9c9258ef`。白模为四把 chair 的程序化代理，尺寸来自 Assumption，不是图像真实公制。
- 视觉参考：`docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png`，SHA `88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28`（原图仅三把可确认椅子）。
- 输入与条件：Qwen Image 2.1 Turbo INT8 / Qwen3-VL 8B encoder，`TextEncodeQwenImage21.images.image_1`=Blender 白模结构，`images.image_2`=Qwen 012 自然照片，prompt 明确严格沿用 image1 的四椅/摄影机/门/桌，image2 仅材质/装修/生活化参考。seed `10202001`、8steps、1024×576；完整源输入 SHA、实际 prompt、workflow、upload、history 均存 `experiment-c1-blender-guided/`。
- **ComfyUI /prompt 成功一次**：prompt ID `3cca4b2b-fa77-4553-ab59-3d17870c83ef`，/history `success`，节点无校验错误，执行时间戳差 **10233ms**（不等于整轮墙钟），本轮仅一次 Qwen 调用；结果 `result-9-0.png`，SHA `9b415cfde109abfadb249c29d406af0e966ea32ca203751400bc43e7325b084d`。
- 视觉人工观察：新图具有自然木家具、木地板、白墙、光影与桌面餐具；**清晰能辨认四把椅子**，左右各两把，大致面向餐桌，较上一轮纯文本在三椅照片上尝试“新增第四把”失败是不同结果。右后方门洞仍在，但相对尺寸和位置有变动；桌椅形状、局部比例/物件投影并非逐像素固定。分级为 **FOUR_CHAIR_VISUAL_PASS + PHOTOREALISM_PASS / CAMERA_GEOMETRY_PARTIAL / METRIC_FIDELITY_UNKNOWN**。未进行三维投影几何量化、隐藏面和功能通路核对，不能宣称 L2 全面通过。
- 静态三联对照 `experiment-c1-blender-guided/structural-style-result-triptych.jpg`：左 014 Blender 结构，中 012 自然照片，右 C1 Qwen 输出。另有 `review.json` 和保存的实际 workflow、request、history、脚本。
- 资源：Hive inspect eligible、queue empty，gpu:0 真实 lease `d8f93692-decb-4658-97fe-f8181a7f1681`；任务完成后检查 queue running/pending 均空，release 成功，最终 occupancy 空。未安装模型、未修改生产服务、未运行 DA3/H3、未调用收费云模型。未写入正式共享 Canvas（待统一编号与 WAR-96 016 协调），本地原始结果未做异机备份。
- 限制：单 seed、单机位与不同构图双参考，不能推出稳定性或“几何精准传递”能力。下轮最有价值的门控为 (A) 白模单参考与双参考同 seed 比较，(B) 由 Blender 导出对象实例/方向的原视角 ID/语义轮廓，与输出图逐物体比较，(C) 必须精确保形时后期复合或可执行局部 mask，而不依赖纯图像模型自发保持；仅在有新证据时扩样本。

## 2026-11-20｜C1 正式 Canvas 补发（用户要求观看）

已经在项目 `BjDW-xgNb_3E5WpH1QZj3` 通过 Canvas Agent API 发布 5 节点和 5 连线：研究主 Markdown、014 四椅白模、012 真实感参考照片、Qwen 生成图和 A/B/C 三联对照。作为 `014` 的 WAR-102 补充资料，不新分配实验号、不会占用预留给 WAR-96 的 `016`。Canvas API 回读 184/90 → 189/95，旧节点逐条相等，旧连线子集完整，主节点类型 `markdown:doc`，编号 registry 文件未变化。已设置视口到新区域并回读目标坐标；独立浏览器像素核验仍未进行。原始发布意图、回执、视口回执见本目录 `canvas-publish-*` / `canvas-focus-receipt.json`；未运行新 GPU 或其他生成。

## 2026-11-20｜暂停决定与 WAR-101 接续边界（最新）

**用户决定：暂时停止 WAR-102 的新增实验，先推进 WAR-101；将下面的方案留档供之后继续。** 无须再跑 GPU、ComfyUI 或 Blender，也不改当前 Canvas 布局。未完成的构想只是候选，不代表已获实现批准。

### 用户反馈与核心问题
- 已看到 C1 四椅照片：Qwen 在保留 Blender 大体方位的同时改变了家具外观、视觉尺寸、局部位置/方向。这既受到 prompt 的“结构使用白模、材质使用原图”要求影响，也包含模型自行推断；未经尺寸/位姿估计，不应把某种变化直接归因为确定的 Prompt 参数或可量化设计能力。
- “先 Agent 在 Blender 生成控制图，再让 Qwen 美化”属于已做过的技术路线；可能把白模的僵硬构图传递给最终图片，**不能仅凭四椅计数及摄影质感提升认为达成「让 Agent 场景更自然、更合理、表达更好」的目标**。
- 用户提出新方向：**Agent 3D 场景 → Qwen 图像视觉方案 → Agent 对比原图与视觉方案并修改同一可编辑 3D 场景 → 新渲染 → Qwen 再提案**，多轮交互中实现视觉合理性对 3D 几何的反向优化；希望能用 Prompt 在视觉阶段持续表达生活自然性与导演意图。

### 待验证闭环（方案，不是已运行成果）
1. 冻结当前 Scene Proposal / .blend、Object ID、3D 约束、摄影机、原机位渲染和硬约束；Qwen 用该参考生成有更好比例感、生活化布局、摄影构图的 *candidate*。
2. 视觉 Agent 对比 Blender 原视角与 Qwen 候选，先将变更拆成物体身份对应 + 参数候选：缩放、XY位置、yaw、款式/替换模型、camera 调整、光线/材质改进；每项记录变化来源与置信度。**不能把二维屏幕面积变化直接解释成真实三维尺寸变化**：尺寸、距离、透视、外观、遮挡均可能混杂。
3. 将建议转为 Blender Agent 独立候选修订（不覆盖冻结基线），检查数量、碰撞/通道、触地与支持关系、遮挡/动作可拍摄性、同机位分割轮廓/投影；违反剧情硬约束则拒绝，含糊处交用户导演审阅。
4. 再渲染实际修订后的三维场景。**视觉提案阶段可以探索，几何收敛阶段必须冻结已认可的视觉目标**，不能让 Qwen 每轮全部重新设计造成目标来回漂移。通过或达到预算上限则停止。
5. 最小复现建议：复用 014 冻结 .blend、C1 Qwen 输出、原机位白模和对象映射；不先生成新图，让 Agent 只提出“椅子尺寸、位置、朝向”三类修改，记录 before/after transform 与原视角渲染，再按目标图检查。通过后才考虑第二轮 Qwen 或其他场景；是否可用 DA3/Mask/轮廓辅助逆推需与 WAR-101 的技术结果结合。

### 与 WAR-101 的明确分工及接续条件

- **WAR-101（当前优先）**：从**给定单张参考图**忠实构建可编辑 Blender 场景，以实例分割、DA3 深度/局部点云、相机与位姿配准、原视角遮挡和投影误差评估为核心；重建图上能证实的事实，未确证的第四把椅子不可擅自补全。不优化导演 Blocking、不用视觉改善掩盖原图忠实度错误。其权威资料：Eric `docs/study/rodin-worldgen-cast-scene-reconstruction.md`。
- **WAR-102（本任务暂缓）**：研究 Qwen 能提出怎样的视觉合理化与导演表达候选，以及这些候选能否反向驱动 Blender 修订。只有在 WAR-101 验证了可靠的“图像→3D 对象对应/位姿/投影误差”机制后，才有意义使用该基础实现视觉闭环；这不意味着 WAR-101 必须实现或等待 WAR-102。此处是技术协作与顺序建议，不设置硬性 blocks 关系。
- **WAR-96 / 016**：既有场景忠实恢复实验仍独立，避免重复。
- 重启 WAR-102 时先读取 WAR-101 最新结论和两任务权威 Markdown，再判断是否复用其单图重建/拟合方法，不重复实现；从“Qwen 候选→Blender 单次候选修改→同机位几何评分”小样本开始，用户确认后再扩展多轮生成。

**状态：PAUSED BY USER，未完成且不应标 Done。** 之前的 GPU B1/B2 失败与 C1 单样本视觉通过、Canvas 补发证据均保留原样。本条只新增研究决策记录，不运行新测试。
