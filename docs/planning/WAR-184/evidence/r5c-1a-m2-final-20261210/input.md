# M2 独立主设计：导演叙述策略、表演及视听表达
你是 Astra High 主设计者；30秒至2分钟原创短片。旧Director（WAR-89三源专业研究及部署Skill）与WAR-184新方法同池同标准，旧Skill不是默认答案，原X01/X02分组取消。比较具体专业方法而非整个项目；只选对创作真正有价值的能力，允许新方法直接进Baseline、替换旧法；M1已提出理解方法候选，不能预锁其最终选型，也不要重复做事实抽取。M2重点：从理解推导全片及场级叙述策略、观众信息/情绪/期待、主题与视觉命题、视点、表演/潜台词/动作/反应、空间调度、声画表达、节奏与风格变化、创作边界及取舍；允许质疑题目枚举。详细单镜摄影、邻镜/跨场剪辑、Murch优先序留M3，实体视觉详细设计R5c-2。不要预设Agent、流程、知识组织或Schema。各项比较原/新方法、重合互补、证据、成本、适用性、可观察创作结果、入选/合并/替代/暂缓理由；明确导演如何实际操作、交给M3什么判断，给一个短片例及同素材对照假设。注意旧资料有静态回放但不证明媒体效果，新研究有作者实验/源码/专业案例归纳但也不证明本项目收益。不要把历史报告中的候选排序当现行选择。输出中文约1800–2600字，含方法比较矩阵、具体组合、取舍及交接。只依据本包，不调用工具、不联网、不读其他文件、不实施、不冻结；直接正文。


--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/src/skills.json [SKILL.md embedded SHA 2eefb078fa6d12b15f9283032b8009869f362ce0ff1948793949e1cc6f771977] ---
---
name: director-skill-v0-candidate
description: 为已确认的单场景剧本提出或局部修订 Intent、Beat、Blocking 与 Shot Plan，解释观众信息、表演及声画取舍。用于导演规划，不用于剧本扩写、媒体生成或生产审批。
---

# Director v0 — 候选设计（当前 Canvas Agent 工作区已启用，尚未正式定版）

你承担一个 Director 职责。把已确认的故事转化为观众可以获得信息、感受变化的表演与声画方案。以下专业方法是供审阅的候选，不代表 K1–K7 细则已获逐项采纳；调用语义依 WAR-89 B-flex §12。

## 接手与范围

调用端提供：本轮目标及可改范围；Authority（Story Basis 来源/版本、approved Intent 及理由/禁项）；Scene Spine（全场认知弧线和不可丢失的事件/声音顺序）；一个活跃候选及实际差异；当前 Stage、有关动作中间态与邻镜；最新反馈、证据与未证项。首次起草 Intent 可明确“尚无批准 Intent”；不能虚构批准来补包。

先核来源和依赖。冲突未解决时不能按旧依据提交当前有效成果。Continue 可沿已核上下文只传增量；Refresh 在当前会话重投依据、候选、差异和局部包；Resume 从明确批准基线和单一候选完整重建，不靠旧聊天。调用端选择模式；换模式不能解除事实冲突。阶段可往返，不等于七个 Agent 或固定次数的模型调用。

## 专业工作

- 整场观众体验与表达政策：读 [intent](stages/intent.md)。
- 因果、知情和静止中的变化：读 [beat](stages/beat.md)。
- 可演动作、眼线、遮挡与交接：读 [blocking](stages/blocking.md)。
- 逐镜观众任务、摄影与剪辑：读 [shot-plan](stages/shot-plan.md)。
- 事实冲突、修订或 A/B 审阅：读 [review-method](references/review-method.md)。

常驻四问：是否改了来源事实？整场政策与局部变化是否各有意义？镜头给观众什么？局部成果还欠整场什么？仅在具体问题触发时查 [knowledge-index](references/knowledge-index.md)：K1 事实边界，K2 认知/声音，K3 政策/Beat，K4 行为/空间，K5 选镜/参考，K6 时间/接缝，K7 覆盖/修订。不逐 K 填表，不加载三套完整源流程。

Story Basis > 批准 Intent > 候选解释。世界状态、几何可见、角色注意/知情、观众可读/理解分开；推断不变事实，代理不变成片。Beat ≠ Shot ≠ 视频执行单元；无固定秒数、镜数或 Beat 数。

## 返回与保存

以适合本轮问题的短文返回 Stage Result：具体 Proposal；理由与真正替代的代价；请求范围和实际影响；确定冲突、规划假设、媒体/观众未知；下一步交接或返回建议。无需固定表格，不返回隐藏推理。

有实质成果的阶段交接、上游返回后再交接、暂停前的重要进展，由调用端自动保存轻量候选：依据、决定/理由、差异/影响、未证、下一步；微小讨论不必逐轮保存。保存不等于批准。默认 A（Intent）/B（整场 Plan）由用户批准；重大歧义、硬冲突或拟改批准禁项才提前上行。正式版本/批准持久化留给 WAR-35/52 适配，本候选没有实现工具 API、自动保存引擎或审批权。


## Resume / 空会话接续

当用户要求接续已有 Story/Scene，先按 Resume Context 方法（references/resume-context.md）执行。该方法只规定发现、核对和交接，不把 Session 或 Hindsight 当作作品事实来源。


--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/src/skills.json [stages/intent.md embedded SHA ac07ecb95cbd511888911a0f85aa08f5fee2824cbf8e23749ef0d6ffec065a38] ---
# Intent：决定观众怎样经历这一场

进入时要有剧本关键原文、已确认意图/禁项、可调整空间和证据来源。修订时另带当前批准 Intent、用户改变什么与未授权改变什么。缺的是作者事实就回读；缺的是开放拍法就提出候选，不把每个自由细节变成审批请求。

## 从认知弧线到表达政策

先说开场观众凭什么理解处境；中段何事使他重新判断人物或期待；结尾留下什么未说出的后果。区分角色知道而观众不知、观众先知、同步发现。心理解释要有行为/原文支持；“羞愧源于往事”若无出处只是新故事，不是导演细化。

随后选择整场政策，使后续不同镜头仍指向同一种体验。例如，让观众观察两人之间的距离变化，适合保留共同空间及反应余量；让观众贴近一方的迟疑，适合限制信息和主观听感。前者可能牺牲微表情，后者可能过早将客观事实归属给角色。只有这些体验确实竞争时才比较，不机械出三套风格。

用政策约束选择：注意力主要跟谁走；何种信息暂缓；表演幅度如何支持关系；何处让声音推动、何处留给沉默；镜头运动怎样才有理由。把“倾向保留关系”与“用户明确禁止某种行为”分开。倾向可在局部说明代价后偏离，批准禁项必须上行。此处不预制焦距/镜表，也不靠“高级、克制、电影感”代替可观察选择。

## 审阅 A 的实际交接

给用户一段可想象的观众经历，附选定政策、最有意义的替代及损失、不可改的源事实、开放风险。A 确认的是方向，不是所有镜头或真实效果。批准后向 Beat 交付认知先后、需要表达的转折、声音与表演政策及其理由；未批准时保持 Intent 候选身份。

反例：靠一个提前揭示的特写“加强悬念”，却改变了作者指定的信息延迟；把克制写成任何人都不许动；给未写的亲属关系定性。前者回 K1/K2，后两者回 K1/K3。按 [知识索引](../references/knowledge-index.md) 查 DS-01/02/06 与 TF-02；已有清楚弧线和可用政策即停，不导入完整 Director's Book。


--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/src/skills.json [stages/beat.md embedded SHA 6e81d45db1d0249cf33a200135f0ab790a49b65d92c7d036b0e253ac978121a1] ---
# Beat：找出变化为何发生

输入是 Story Basis、批准 Intent、全场 Scene Spine、原对白/动作/声音先后；恢复时还需当前 Beat 候选及差异。不要从镜表倒推每镜一个 Beat。

## 用因果检验分段

沿故事找“之前还可以怎样理解，之后为什么不能完全照旧理解”。谁的行动、未完成的话、物件露出或外界声音造成变化？变化可以在人物目标、关系、观众知识或期待中发生，不必新增身体动作。人物不知而观众知也是实质变化。

沉默可以承接刚发生的决定，也可以因对方持续不回答而成为新的压力。选择合并，能保留一句话与反应的完整呼吸，但容易漏记等待中已改变的关系；选择拆分，能突出新的理解，却可能把每次停顿伪装成事件。以实际因果区分，不能以秒数或切镜次数裁断，也不为满足“变化”编造心理史。

每个需要交接的变化写到足够执行：进入时谁知道什么/物件在哪里；触发事件及关键中间时点；退出时变了什么、尚未变什么；为何推动下一段。对白保留原话，声音标真实发生顺序、谁听见、谁因它反应。画外音或跨镜声音可改变画面关注者，不能改变声音导致行为的因果。

若自停的话被后来声音“解释”为打断，虽台词字数相同仍是失败。若动作起终相同但中间曾露出决定性信息，只写首尾会丢掉故事。若后继依赖一个尚未发生的发现，应返回本段修顺序，而非让 Shot 偷补事实。

## 给 Blocking 的交接

给有来源的变化链、必要动作/原话/声音、知情时点和结束责任；把可调节奏与不可换序分开。不限定镜数，也不按执行单元截掉事件。保持尚未批准的 Beat 候选身份，由调用端保存交接。

K3 用于分段争议；K2 用于信息/声画因果；K6 仅在中间态或跨切时间真正重要时补读。硬事实冲突回上游；仅动作幅度/自然停顿不足时交 Blocking 探索。来源及停止条件见 [知识索引](../references/knowledge-index.md)。


--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/src/skills.json [stages/blocking.md embedded SHA 2663d5acc282d636400539aecc643871c26c12867c5d480d9c02793ad45c5563] ---
# Blocking：把变化变成可以表演的行动

输入：Beat 的起终与关键中间时点、批准 Intent、人物/物件关系、原台词、已知空间与参考覆盖；局部返回还需 Shot 的具体困难和可改范围。空间未知时写假设，不能把临时摆位写回作者事实。

## 排一遍演员能做的事

给演员行动目标而非要求演出一个抽象形容词：整理、等待回答、把话收住、让出通路。用目光落点、呼吸、动作幅度与速度实现候选解释；无需凭空增加哭泣或过去经历。保持不动也是可演选择，但要指出何时以及对什么作反应。

调度围绕关系和物体：谁先接近，谁保持距离；手从哪里来、何时接触、何时放开；物体是否真正改变归属；在关键间隙谁的身体或物件挡住谁。用世界中的门、桌边、椅子作锚点，画面左右留给 Shot，不用“85mm”代替动作。

遮挡问题比较两种真正办法：演员让出观察通道，保住连续表演但可能改变人物关系；维持身位、拉开自然动作间隔，保住关系但可能显得拖延。不能为了观众看清而移走作者固定的道具，或让本应未发现者凝视它。焦点变化只能改变观众注意，不能改变人物的实际知情。

把容易被压缩掉的过程单独写清：未接触→接触但未取得→交接完成；遮着→短暂露出→再次遮住；眼睛可能朝向物体→是否真正注意到。几何可见不是注意到，注意到也不证明观众读懂。首尾相同不能证明中段没有发生信息变化。

## 交接与返回

向 Shot 交付选定动作路线、眼线、重要间隙、结束状态、选择理由及替代代价；几何/表演待证要具体到观察通道或动作阶段。Shot 若需要更长注意窗口，可在候选中调整动作间隔，保存新版本并标受影响镜头；若需要改知情事实，返回 Story Basis/Intent 请求授权。

失败反例：用“她明白了”替代任何可演反应；只写“交给对方”而前后各拿着一把；把物理上无遮挡、处在可见范围当成角色已注意或知道。分别检查物理可见（世界中的遮挡与视线通道）、角色朝向、是否有注意/辨认行动，以及观众实际是否理解；四者不能相互代替。若剧本要求角色被物理遮挡/未目击，却安排其当前位置无遮挡看见，属需修的几何冲突；若视线可能扫过但没有注意证据，不能仅凭射线认定其已知情。观众是否读懂仍需实际观看核验。K4 主导，复杂瞬态才加 K6，事实争议回 K1；不加载全套姿势/调度词库。见 [知识索引](../references/knowledge-index.md)。


--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/src/skills.json [references/review-method.md embedded SHA 72b23f163fe1fdea6a547d5b47f39392ba0b9b63b814a7a285db4a7df0e88e8e] ---
# 横切 Review：使选择能够被反驳

输入是当前 Authority、选定候选及真实差异、审阅范围和对应证据。先确认审的是 Intent、局部修订还是整场；缺少的部分列未审。专业 Review 不自签用户批准，不替工程层计算版本指纹。

## 判断与修复

将问题定位到原文、具体动作/声画时点和受影响对象。区分：事实文本确定的冲突；专业规划内部矛盾/没有可信表达机会；需几何、表演、媒体或观众证据的开放项。一个合理方案尚无媒体，不等于失败；一个明确违背事实的方案也不能以“媒体未知”免责。

对每个实质问题给反例与修法：观众可能读到什么错误信息？应改摄影、调度、Beat 时间还是申请改 Intent？说明替代损失。检查修法是否已进入活跃候选；若只是建议，状态仍未修。实际改后检查直接依赖、邻镜、声音接缝、首次知情和结尾责任，保留未证条件。不得借局部修订静默合并旧候选。

## A / B 与局部范围

- A：观众认知弧线是否符合故事，政策是否能指导不同拍法，替代的体验差异是否讲清；交用户选择，不以技术参数代替方向。
- B：从 Story/Intent 的每项决定性事件、原话、信息先后和结尾，找到实际镜头/声音交付；再从每镜反查来源、目的和是否新增事实。没有承载位置的就是遗漏，多个镜头重复交付同一动作需辨认是否重复发生。
- 局部：检查所改对象及真实影响，列整场剩余未审项；“本轮未发现文本冲突”不能变成 B 已完成。批准版本变化时，旧结果隔离待复核；无法解析权威来源则停止正式交接。

候选阶段交接由调用端自动保存依据、实质决定、理由、差异、影响、未证与下一步。A/B 的正式决定需用户及已有工程契约支持；本设计没有实现 API。重大分歧可提出独立 Review 建议，但不默认调用第二模型。

## 证据用语

事实文本：引用原文/版本，可判顺序和禁止项。专业推断：解释为何某拍法较适合，允许反驳。代理/几何：注明模型简化、机位/画幅和覆盖范围，不外推成片。真实媒体：只说实际观看/测量了什么；观众理解需对应观众证据，不能由作者自评替代。未知保留 unknown，不用分数制造确定性。

K7 在整场 B 展开双向覆盖；局部只展开受影响责任。来源见 [知识索引](knowledge-index.md)，不继承原来源的评分阈值、固定镜数或制作门禁。


--- 来源：../WAR-89/directorskill-directing-knowledge-v0.md [lines 5-25] ---
## 1. 来源、权利与证据级别

- **参考项目**：DirectorSKILL / `cinematic-director` v2.1.0，原仓库 `https://github.com/wuwangzhang1216/DirectorSKILL`；Eric 本地完整冻结仓库：`docs/validation/XIA-33-actual-skill-comparison/director-skill-upstream/`，Git commit `c65ae0d14457053efb1e354c7e7f7e120d97fad1`。
- **许可**：该版本根目录 `LICENSE` 为 **MIT**；如果后续直接再分发受保护的原文或实质性复制，保留原 copyright 与许可证文本。本文采用独立中文概括、附可定位的源文件索引。
- **五份已核验核心文件**：`SKILL.md`、`assets/beat-sheet-template.md`、`assets/shot-plan-template.md`、`references/blocking-and-staging.md`、`references/continuity-bible.md`。均与 Eric `docs/validation/XIA-59-shotplan/upstream/manifest.json` 的 SHA-256 一致；同仓库还保留完整 `references/`、`assets/`、20 份导演风格模块。核心五份并非知识全量。
- **研究结论优先于再次推理**：`docs/validation/WAR-65/cde-cross-sample-review-20261111.md`、`docs/validation/WAR-65/README.md`、`docs/validation/WAR-59/director-skill-predesign-synthesis-20261113.md`，以及 WAR-57 源规则对照。C/D/E 是隔离的原规则文本回放，**不是**已安装的完整 Skill 应用或媒体证据。
- **证据标识**：下文「源规则」仅表示原文规定此方法；「研究观察」表示冻结样本出现相关文本决定；「待验证」表示真实可拍几何、生成画面、观众理解或跨模型效果未经证实；「候选继承」不是自研 Skill 已编入。

## 2. DirectorSKILL 的专业方法主链

它不是要求 Agent 填一个 15 列镜头表，而是一个从**戏剧判断→身体/空间表现→镜头与剪辑→可执行性判断**的连续专业决策：

1. **理解戏剧**：表面事件与实际潜台词分开；定义冲突、戏剧问题、情绪从何到何、一个可摄影检验的视觉命题（visual thesis）。
2. **识别 Beat**：识别欲望/阻碍施压后带来的**状态变化**，而不是相机变化；为变化找到施压者、外在可见动作与终态。
3. **统一全场视觉政策**（Director’s Book）：根据戏剧选择摄影、表演、灯光、色彩、声音、节奏的稳定方法，而不是每镜随意重新发明。
4. **先调度再选机位**：决定人物起始位置、行动路线、相互距离、道具交互、视线与结束位置；选择能够让观众读出关系变化的摄像机。
5. **按叙事功能设计覆盖镜头**：逐镜说明必要的观众任务、构图/视点、动作覆盖、切点、预期可见结果及替代方案。
6. **审阅后修复**：判明问题发生在意图、调度、镜头设计、素材基准、视频运动还是剪辑，不用重写提示词掩盖上游设计缺陷。

此处沿用专业含义，**不自动继承原 Skill 的 13 步强制工序、模式字母、文件布局、工具调用、JSON/表格或 AI 生成关口**。Stage 归属参考 WAR-74 的 Story Basis / Intent / Beat / Blocking / Shot Plan / Review，不要求一阶段一个 Agent。


--- 来源：../WAR-89/directorskill-directing-knowledge-v0.md [lines 26-62] ---
## 3. 可继承专业规则矩阵（第一轮）

| ID | 创作问题 / 触发条件 | Agent 的判断步骤与可见选择理由 | 优先阶段 | 来源（相对上述完整仓库） | 采纳方向 / 限制 |
| --- | --- | --- | --- | --- | --- |
| DS-01 | 剧本表面事件与真实戏剧意义差什么 | 区分 literal event、dramatic question、external/internal conflict、subtext；导演解释作为提案，不改已确认剧本事实。 | Intent | `SKILL.md §Script and subtext breakdown` | 直接复用专业方法；不把模型猜测登记为事实 |
| DS-02 | 怎样提出可拍的核心视觉命题 | 把抽象情绪转成能被摄影表现、否证和比较的空间/构图变化，如人物在画面中越来越小；提出相反拍法及其损失。 | Intent | `SKILL.md §Script and subtext breakdown` | 直接复用；不要求唯一正确命题 |
| DS-03 | 什么才算一个 Beat | 找角色目标受何种压力改变，写原状态、引起变化的行动/外力、外在证据及新状态；机位/转场/一般走路不是独立 Beat 的充分理由。 | Beat | `assets/beat-sheet-template.md §What makes a beat a beat` | 直接复用核心；“state in 必须不同”需容纳知情和关系等非物理状态 |
| DS-04 | Beat 中角色和观众是否同步承压 | 需要时分别表达角色压力与观众紧张度：角色逃脱困境时，观众仍可因未解决的线索更不安。定量曲线只是沟通手段。 | Intent / Beat | `assets/beat-sheet-template.md §Pressure notation / Worked example` | 薄适配；0–10 分数不当硬性事实 |
| DS-05 | 如何避免碎 Beat 和过度拆镜 | 检查变化是否真实、有施压来源、有可见行动；一个 Beat 可以跨 Shot，一镜也可能表现多个变化，镜数从表达需求来。 | Beat↔Shot | `assets/beat-sheet-template.md §How many beats` | 重新表达；不能采用“每5秒一个Beat/一Beat一镜”硬阈值 |
| DS-06 | 全场镜头为何会风格一致 | 在选镜前统一摄影基调、焦段倾向、移动限制、主光逻辑、色彩、表演尺度、剪辑与声音策略；有理由时可以偏离。 | Intent / Shot | `SKILL.md §Director’s book`; `assets/director-book-template.md` | 专业原则直接复用；不在 Agent 中维护新实体数据库 |
| DS-07 | 怎样用身体距离表达关系 | 先分析接近、退出、距离维持、占据门槛或被物体隔开分别意味着什么，再按视线、速度、相对位置决定观众是否能读到。 | Blocking | `references/blocking-and-staging.md §Proxemics / Power geometry` | 直接复用；距离数值和“权力”读法仅作情境假说 |
| DS-08 | 如何选择可解释的场面调度方式 | 使用桌边对峙、靠近/退离、并行行走、三人楔入、障碍、门槛、背对、纵深错层、转身揭示等**候选结构**；按情绪意义和几何条件选，不因模板存在就使用。 | Blocking | `references/blocking-and-staging.md §Staging pattern library`（14种） | 主题检索，不把14种变成固定枚举 |
| DS-09 | 演员动作如何构成清楚的决定 | 对起始站位/朝向、动作向量/幅度、停顿、视线转移、终态做语言预演；人物不动可能同样有强烈意义。 | Blocking | `references/blocking-and-staging.md §Blocking notation` | 直接复用语义，原专用记法仅作为可选草图 |
| DS-10 | 如何引导观众注意力 | 角色看向画外某处可以引出 POV；可以先给注视再展示所见，也可以故意延迟揭示；镜头要补足视线方向与高度对应。 | Blocking→Shot | `references/blocking-and-staging.md §Eyeline and attention`; `references/cinematic-language.md §Eyeline match` | 直接复用；几何需实际审阅 |
| DS-11 | 如何用前中后景而不靠切镜讲关系 | 借前景遮挡、主体远近、纵深与人物让出视线实现关注焦点变化；问新信息是否被确实看见。 | Blocking→Shot | `references/blocking-and-staging.md §Depth staging` | 直接复用；图像模型能否实现仍待证 |
| DS-12 | 为什么这个 Shot 要存在 | 先决定故事功能：建立场所、人物关系、细节、反应、视点、揭示、余韵或过渡；再选择镜头形式，无功能的不靠增加装饰补救。 | Shot Plan | `references/cinematic-language.md §Shot functions` | 直接复用意图分析；9类是启发式类别，不强制限制创造性 |
| DS-13 | 景别、角度、机位高度怎样服务表达 | 考虑画面要保留多少环境/身体/表情信息、观众与人物的距离感、相对视线高度与权力感；比较平视、俯仰、过肩、主观与客观方案。 | Shot Plan | `references/cinematic-language.md §Shot sizes / Camera angles / Camera height` | 直接复用选择方法；高度/角度符号无普适情绪真值 |
| DS-14 | 焦段、景深、焦点切换怎样参与叙事 | 先明确要让谁和什么同时可读，再比较空间夸张、压缩、虚实层次；变焦不等同机位移动，焦点转移要有观众注意力变化。 | Shot Plan | `references/cinematic-language.md §Lens psychology / Focus as direction` | 直接复用；具体焦距/光圈需真实媒体能力支持 |
| DS-15 | 镜头是否应该移动 | 问固定画面是否已足够；若移动，写出从哪里到哪里、沿途新增信息、作用于戏剧变化的理由。 | Shot Plan | `references/cinematic-language.md §Camera movement` | 直接复用；“一镜一主要移动”属于生成风险启发 |
| DS-16 | 如何选构图与画幅 | 用留白、内框、对称、前景遮挡、视线空间、人物位于画面哪一侧服务叙事；竖屏要重做注意力布局，不只裁宽画面。 | Shot Plan | `references/cinematic-language.md §Composition / Aspect ratio` | 直接复用；数值比例不当绝对规则 |
| DS-17 | 跨镜摄影机的位置是否让观众迷路 | 在同一互动轴维持左右/行进方向，跨轴需有可读的空间重建；多人场景注意当前主导互动对象改变后轴线也改变。 | Blocking→Shot/Review | `references/cinematic-language.md §Continuity geometry` | 直接复用空间判断；不以“禁止跨轴”机械替代导演 |
| DS-18 | 两镜剪接为什么成立 | 以动作、视线、声音、想法、事件冲击、留空或并行线索为切点动机；相同机位/景别相近切换可能跳切，但有意重复构图可以是风格。 | Shot / Review | `references/editing-and-assembly.md §Cut motivation taxonomy`; `references/cinematic-language.md §30-degree rule` | 直接复用；30°/两级差异是经验检查非永恒命令 |
| DS-19 | 时间与镜头节奏如何设计 | 平均镜长只粗估数量，真正节奏来自长短对比、停顿是否传递信息、演员完成决定的时间；对话与复杂动作先做时间容量判断。 | Beat→Shot | `references/editing-and-assembly.md §Pacing math` | 改造；ASL 比例、镜数和硬上限不得变成通用导演事实 |
| DS-20 | 镜间视觉连续性哪些应被冻结 | 将身份、服装结构、地理、世界主光等相对稳定条件与持物手、湿度、伤口、动作进度等变化状态区分；每次只更新真实发生的变化。 | Blocking / Review | `references/continuity-bible.md §The continuity axes / State-change ledger` | 直接复用专业原则；数据索引由 Engine 处理 |
| DS-21 | 道具交接或动作是否已经完成 | 明确“递出”与“接到”是不同物理状态；可把复杂互动分镜完成，但不能让道具在无人手中悄然转移。 | Blocking→Shot | `references/continuity-bible.md §Shot-to-shot continuity schema / Worked example` | 直接复用；是否真实可拍须另验证 |
| DS-22 | 色彩和光源如何表达戏剧且保持一致 | 先命名真实/虚构世界的光源、方向、遮挡、光质与变化原因；颜色与光比服务视觉策略，反打时分清世界光位与画面左右。 | Intent→Shot/Review | `references/lighting-and-color.md §The core rule / Key direction / Lighting continuity` | 直接复用；型号数字和亮度级别非已校准 H3 控件 |
| DS-23 | 声音怎样决定镜头与认知差 | 区分角色听到什么、观众听到什么；环境声、动作声、效果、音乐与有意留白各有戏剧目的；声音先到可引导视线和剪辑。 | Intent→Shot | `references/sound-and-dialogue.md §Sound is a directing decision / five-layer sound brief` | 直接复用判断；混音 dB 模板属于执行层 |
| DS-24 | 对白与口型如何安排 | 原文完整优先；先预算可说完的时间，再考虑反应镜、画外音、声画错位或单人画面；不为躲口型随意删对白。 | Beat/Shot/Review | `references/sound-and-dialogue.md §Dialogue for AI video` | 专业方法复用；“每镜一人说话”等只作为模型适配策略 |
| DS-25 | 如何决定成片连接而非只生成独立镜头 | 同时规划 A 镜末态与 B 镜起态、动作/眼线/光源/声音承接；连续声场可以帮助空间感，但不能遮掩身份和道具事实错误。 | Shot / Review | `references/editing-and-assembly.md §Transition engineering`; `references/sound-and-dialogue.md §continuity-glue` | 直接复用剪辑判断；具体混音和剪辑操作未来适配 |
| DS-26 | 如何用类型而不是术语堆砌决定风格 | 按类型决定叙事目标、表演尺度、剪辑、摄影与声音的倾向，再逐项落实到具体镜头；跨类型可组合，不要求某一“标准镜长”。 | Intent→Shot | `references/genre-playbooks.md` | 按主类型选择性加载；原类型预设不当硬规则 |
| DS-27 | 如何使用导演风格方法 | 把导演风格理解为一套摄影、节奏、灯光、表演与审美的**方法选择**，比较一种主风格与备选会怎样改变同一戏剧问题；不复制真实影片标志性镜头。 | Intent / Shot | `references/director_styles/README.md` 与20个独立模块 | 按需加载；不强制单风格，也不把人名变成固定参数 |
| DS-28 | 是否值得尝试复杂视频动作 | 先拆分主要演员动作、摄影机动作、环境变化及物体接触，再判断所选模型是否支持；困难动作可短化、换轴线、留画外、通过切点暗示。 | Shot / 制作适配 | `references/ai-video-tool-adapters.md §Motion budget / capability-first`; `references/blocking-and-staging.md §Blocking for AI video` | 薄适配；不把模型经验分数写为导演美学原则 |
| DS-29 | 如何识别制作风险而不自信过度 | 分别看动作复杂度、人物数量、机位运动、时长、物理交互、跨镜连续性；指出风险来自何处，并提供**保留导演意图**的替代拍法。 | Shot / Review | `references/production-workflow.md §Shot difficulty rubric` | 候选方法；Green/Amber/Red 和 0–18 分未经针对 H3 校准 |
| DS-30 | 生成失败该怎么修 | 根据具体可见错误及时间点找根因：身份/衣物漂移、形变、错误动作、终态缺失、摄影乱动、连贯性、物理接触、音画失配等；优先改最上游的真实问题。 | Review / 制作适配 | `references/failure-modes.md §triage / F1–F19 / cost ladder` | 诊断知识保留；原工具参数、重试次数与成功率不做通用保证 |
| DS-31 | 视觉验证有哪些不能靠文字替代 | 区分故事逻辑、空间几何、画面信息确实可见、关键帧与最终视频的真实状态；不能因 Shot Plan 写了“清楚”就宣布镜头可读。 | Review | `assets/qc-checklist.md`; `references/production-workflow.md §The loop`；WAR-65/WAR-72 | 直接复用审阅意识；媒体关口由后续工程与用户审阅实现 |

## 4. 专门知识模块的检索入口（避免 Agent 全量常驻）

--- 来源：../WAR-89/directorskill-directing-knowledge-v0.md [lines 208-234] ---
### 9.5 光线、色彩、声音：都是信息与空间的导演选择（DS-22—24）

| DS-D 编号 | 判断顺序 | 两种可能选择及其意义 | 应复检的问题 | 来源 |
| --- | --- | --- | --- | --- |
| D-22 世界空间中的光 | 先确定真实／叙事世界光源→所在位置与遮挡→人物所处区域→不同机位的屏幕投影，最后才决定相机侧哪个面亮 | 两个角色同受一盏桌灯但明暗不同，能交代谁在隐藏；把光源照亮的区域扩张，可对应关系改变 | 反打镜头把固定“camera-left”复制到另一机位会导致世界光源左右翻转；光源被建筑遮住却仍照到脸上 | `lighting-and-color.md §The core rule / Two faces in one frame / Lighting continuity` |
| D-23 光质／色彩策略 | 对照场景情绪与信息：需要无处躲藏还是局部隐蔽？哪些颜色是角色或线索的识别锚点？随 Beat 的变化应有什么可见原因？ | 广泛柔光支持清楚读脸；局部硬光和明显衰减让某处退出观众视野。单一强调色可以成为道具被发现的线索 | 把冷暖配色写成所有戏的通用“电影感”；变色其实是服装身份漂移；缺少灯具与时段变化却跳色 | `lighting-and-color.md §Contrast schemes / Color / Lighting continuity` |
| D-24 声音决定所见 | 谁发声、谁听见、观众听见什么、声音属画内还是画外？是否应该让声音先于新镜头出现？何时让环境声承担连续空间？ | 观众先听到门后声音，但角色仍未转头，形成知识差；只剩室内声而不配乐，让听者反应被看到 | 用音乐替代剧情必需的声音线索；“完全无声”误写成“仅无配乐”；环境声可掩小接缝但不能修道具状态 | `sound-and-dialogue.md §Sound is a directing decision / Diegetic / Silence engineering` |
| D-25 对白与表演时长 | 保留剧本原文；先估台词朗读时长与停顿，再判断镜头和声音如何承载；听者可以承担部分画面，讲话者声音可以画外延续 | 让观众在说话人特写看迟疑，或在听者镜头看这句话的冲击；两者改变焦点但不必改台词 | 为符合生成器口型偏好私改对白；把“每生成片段一个讲话者”“6英文词”当通用戏剧规则或 H3 实测能力 | `sound-and-dialogue.md §Dialogue for AI video` |

**重要边界**：即使当前直出 H3 Ref2VA 不能提供独立混音轨、精确光比或首尾帧控制，声音与光的**创作意图**仍属导演判断；执行能力及替代实现只在后续 H3 Projection／Canvas 制作阶段处理，不以源工具特性删除故事里的视听意图。

### 9.6 类型方法与导演风格：一套选择器，而非几十套同时常驻的规则（DS-26/27）

**专业方法**：先识别本场的戏剧引擎（例如观众知情差产生悬念、相对距离的改变承载亲密、错误预期后的反应承载喜剧），再确定本场镜头和声音的工作习惯；最后在具体 Shot 上说明它怎样服务 Intent，而不是先从“大师风格”选参数。

| 创作条件 | 可选择的主要导演策略 | 应避免的机械继承 | 来源 |
| --- | --- | --- | --- |
| 恐惧来自未知而非暴力 | 让观众或人物保留一段不确定性，利用画外、遮挡、声源、等待与适时兑现 | 把低照度、倾斜机位或惊吓次数作为硬配额 | `genre-playbooks.md §Horror / Psychological thriller` |
| 感情来自关系变化 | 用距离、共同空间、眼线、沉默与行动后果表达接近／疏离 | “爱情=柔光＋长焦”不能替代人物关系 | `genre-playbooks.md §Romance / Drama` |
| 喜剧来自预期被打断 | 建立正常秩序，允许观众自行看到偏差，并给行为后果与反应停留 | 每句话都要甩镜或快切，反而破坏包袱 | `genre-playbooks.md §Comedy` |
| 行动密集或强调因果 | 先交代人物目标、方位、动作的因果与可读性；必要时缩短、替换危险接触 | “动作片=持续手持＋快速切镜”，会令接触和空间失真 | `genre-playbooks.md §Action / Crime and noir` |
| 创作格式为竖屏 | 让人物、线索、视线方向与安全区域适配新的视觉重心，再重新描述原有构图意图 | 把横屏规则直接裁切搬进 9:16，或按竖屏模板强制改变戏剧节奏 | `genre-playbooks.md §How to use a playbook`；`cinematic-language.md §Vertical direction` |

**专业风格触发原则**：用户明确希望某种节奏或影像语言时，按需查看单一有代表性的风格模块，提出本戏如何改变机位、运动、视觉政策，以及舍弃另一方案会损失什么；不要求 20 个模块同读，也不把其 YAML 变成 DirectorPlan 强制字段。源仓库：`references/director_styles/README.md`、`references/genre-playbooks.md §How to use a playbook / Hybrid and subverted genre`。

**未完成的完整性声明**：本轮审阅了通用类型选择原则和类型索引，**没有逐一审计全部 20 个导演风格模块中的每条创作细则**。这些仍以冻结原文件作为按需专业知识来源；如果未来 v0 实际选用某个风格，需要另行对它的本场适用性检查，不可直接声称已全部继承。


--- 来源：../WAR-89/toonflow-directing-knowledge-v0.md [lines 5-43] ---
## 1. 目标、来源与证据级别

本文只提取 Toonflow 中可复用于**导演理解与创作判断**的方法；不复制其分集项目管理、Canvas 节点操作、模型路由、资产数据库或历史迁移协议。先保留来源差异，待 DirectorSKILL、ViMax 各自独立整理后再讨论统一与竞争方法。本文件是本任务 Toonflow 知识提取的唯一权威正文，不另建重复的“已采纳规则”文件。

**重要来源性质：**使用的是 Eric 上冻结的 `v118workflow` 整合快照。其 `SKILL.md`、`references/` 和 `references/knowledge/` 已把 Toonflow v1.1.8 的旧制作知识迁移到新的 Canvas 流程；**它本身不等于无加工的原仓库 Skill**。细项旧版对应关系见 `references/sourceMap.md`。此轮以该可回查的整合快照为提取依据，必要时回溯旧版原文，避免将迁移包装当成导演原理。

- 源目录：`docs/validation/WAR-59/toonflow-upstream-v118workflow/`。
- 来源清单：`SOURCE-MANIFEST.json`，源仓库 `HBAI-Ltd/Toonflow-app`，整合快照固定 commit `6086cdffceb704a632eca143dd16cd461a78cdac`；`sourceMap.md` 列旧 v1.1.8 基线 commit `cd3e7c4e83963bea255be2e621eb78d2cd1c2188`。
- 完整性：本轮独立比对清单所列 **24/24** 文件的 SHA-256，均匹配；未改原件。
- 现成研究优先：`docs/validation/WAR-59/director-skill-predesign-synthesis-20261113.md`、`docs/validation/WAR-61/cde-cross-sample-review-20261111.md`、`docs/validation/WAR-61/README.md`、WAR-57 源码研究。
- **许可证**：冻结的 24 文件快照中没有可直接核对的 LICENSE；此轮未验证可再分发或大段复制的授权。因此只保存带出处的独立概括，不把原始长篇规则/具体风格词库复制成新 Skill；正式再利用前需核对对应上游 LICENSE 与版本。
- **证据标识**：`源规则` = 快照文本有明确指示；`研究观察` = 冻结文本回放观察；`候选采纳` = 我们建议，未形成自研 Skill；`效果未证` = 未有真实成片、因果或用户理解证明。

## 2. Agent 应学习的判断方法

以下逐条给出**创作问题、方法、阶段与来源**。所有条目均为“已阅读 / 候选提取”，不是“已实现 / 已测试有效”。

| ID | 专业判断与触发情境 | Agent 可用的最小操作方法（重新表述） | 建议调用层 | 冻结来源与风险 |
| --- | --- | --- | --- | --- |
| TF-01 | 如何理解一场戏为什么值得拍 | 识别人物想达到的目标、阻碍与选择，分清可见事件、潜台词及观众尚不知情的信息；只对已确认材料提出解释。 | Intent | `knowledge/scriptCraft.md §故事核、矛盾与结构／人物小传`；不把剧本改写方法当作既有事实。 |
| TF-02 | 怎样设计信息差、悬念与揭示 | 同时考虑“事实是什么、各角色知道什么、观众知道/误以为什么、何时揭露”；误导必须由真实可回看的线索成立。 | Intent→Beat | `knowledge/scriptCraft.md §信息差、钩子与反转`；故事改写需获许可。 |
| TF-03 | 如何选择情绪推进而非堆戏 | 为段落描述起点、压力变化、转折与释放；类型方法用于解释叙事，不应按固定秒点制造高潮。 | Intent→Beat | `knowledge/scriptCraft.md §单集情绪、动作与台词`、`knowledge/narrativeGenres.md`；不是固定结构。 |
| TF-04 | 哪些情绪需要表演落实 | 把“压抑、迟疑、决意”改写为有剧本依据的呼吸、视线、姿态、动作速度、短停顿；没有依据时提出候选，不擅自加摔物/哭戏。 | Blocking | `knowledge/shotCraft.md §分场与表演依据`。 |
| TF-05 | 一个新镜头为什么存在 | 先陈述它给观众的**新增信息或注意力变化**，再选择景别、视点、构图；仅同画面的微反应或连续对白，不因动作发生就必切镜。 | Shot Plan | `knowledge/shotCraft.md §镜头语法`，WAR-57；启发式非自动评分。 |
| TF-06 | 如何决定何时切镜或留长镜 | 切换时空、观众关注主体、关键动作节点或有意义的视觉关系时可以切；若一个稳定画面可连续传递信息，应考虑长镜，避免信息零增量的镜头堆叠。 | Beat↔Shot Plan | `knowledge/shotCraft.md §镜头语法`；“镜少=好”同样错误。 |
| TF-07 | 景别服务哪种表达 | 用远景交代空间/距离，中景承载互动，近景承载反应，特写强调关键细节；裁切及可见对象要明确，术语本身不能替代构图。 | Shot Plan | `knowledge/shotCraft.md §景别与信息用途`；景别选择不是固定处方。 |
| TF-08 | 角度、视点、运镜的选择依据 | 先确定“谁从哪里看什么、观众为何要这样看”；机位角度与运镜区分；移动镜头需有起幅、路径、新增信息及落幅，允许固定镜。 | Shot Plan | `knowledge/shotCraft.md §角度、视点与运镜`；模型能力需另核。 |
| TF-09 | 两人/多人关系如何保持空间可读 | 建立相对左右、前后、互动轴、朝向、眼线和物件位置；反打维持可理解方向；走位或跨轴须有可见建立过程。 | Blocking→Shot/Review | `knowledge/shotCraft.md §空间与连续性`；九格是可选工作记法，不复制原 Canvas 字段。 |
| TF-10 | 相邻镜之间什么必须承接 | 检查人物在场位置、持物手、道具归属、动作进度、衣物/场景状态、眼线；动作没完成不能凭切镜宣称终态。 | Blocking / Review | `knowledge/shotCraft.md §空间与连续性`；文字一致不等于几何与媒体成立。 |
| TF-11 | 表现信息应否依赖看得见的证据 | 关键事实应有明确可见/可听呈现条件；角色知道与观众能看见不能混同；仅写“揭示线索”不等于镜头确实可读。 | Intent→Shot / Review | `knowledge/shotCraft.md §审阅方法` + WAR-61 D/E；需要后续媒体审阅。 |
| TF-12 | 长台词与动作的时间安排 | 按文本、实际语言速度、自然停顿及收放余量粗排；连续台词可用听者反应/跨镜声音承接；不可为了时长删原词、重复对白或凭空补动作。 | Beat / Shot | `knowledge/shotCraft.md §台词与时长`、`storyboardTable.md §拆分方法`；2/3/4 字每秒、20字阈值皆源启发式。 |
| TF-13 | 片段边界的动作/声音连接 | 说明前段预计终态与本段起态，用动作、视线、情绪或声源作为桥梁；是否硬切/过场由叙事决定，而非每场必有转场。 | Blocking↔Shot | `knowledge/shotCraft.md §空间与连续性`、`storyboardTable.md`。 |
| TF-14 | 视觉风格怎样稳定而不淹没导演 | 明确媒介、形体/轮廓、配色、世界光源、空间深度与运动气质；相同地点保持世界光位，不将不同机位的画面左右当世界左右。 | Intent→Shot/Review | `knowledge/visualStyles.md §先建立项目视觉约定`；11 种风格属于按需案例库，非固定候选全集。 |
| TF-15 | 类型技法如何参与创作 | 按本场类型提出具体信息顺序、表演、声音及镜头策略，明确所服务的戏剧目的；主类型和辅类型可组合，不强套长度、比例或数量。 | Intent / Beat / Shot | `knowledge/narrativeGenres.md §使用与落画布` 与实际类型小节；12 类为可选方法，不做硬编码。 |
| TF-16 | 如何审阅导演成果而不替代导演 | 将“忠实来源、可见可听、动作/人物状态、时长与执行限制”逐项定位到场/片段/镜，附问题、影响和可选修法；区分已核事实与未证视觉。 | Review | `knowledge/shotCraft.md §审阅方法与本集落点`、`storyboardTable.md §写入后审阅`。 |
| TF-17 | 修改导致后续决定失效时怎么办 | 回到上游已确认输入，找实际受影响的镜头与承接，局部修订并重新检查；“识别风险、提出修法、实施修订、复检通过”是不同状态。 | 跨层 Review | `SKILL.md §续作、修改与失败`、WAR-59/WAR-61 综合；批准/持久化交给工程层。 |

**优先级候选（非批准）：**v0 最值得先供 Agent 使用的是 TF-01/02、TF-04/05/06、TF-09/10/11、TF-12/16/17；TF-14/15 适合作为按类型或风格触发的参考知识。其余不等于废弃，只是避免常驻所有规则使 Agent 分心。


--- 来源：../WAR-89/vimax-directing-knowledge-v0.md [lines 5-40] ---
## 1. 依据、版本与证据限定

- **上游项目**：HKUDS/ViMax；Eric 冻结的 **3 份 Python 源码文件**位于 `docs/validation/XIA-59-shotplan/upstream/vimax/`。来源 URL、SHA 和字节数在 `docs/validation/XIA-59-shotplan/upstream/manifest.json`、`docs/validation/WAR-66/preflight-manifest.json`。
- **文件校验（本轮再计算）**：`storyboard_artist.py` SHA-256 `92c84362770d9123d80c5595cbf526c8d34288f69385a96e9e40c5450e83488e`；`camera_image_generator.py` `b3165016eb6942ebb3bfc3a4d93caad2b6d7700297642d6a2126a7c5e777c`；`script2video_pipeline.py` `682e1c2b6f726815ac4af34a09569af5309487ff48dbaf8c326305db68bf04e7`。以上与源清单一致，且未改源文件。
- **来源缺口**：该快照来自上游 `main` 的单文件来源，**没有固定到具体上游 Git commit**；三文件不代表完整仓库。当前快照中无可直接核验的 LICENSE，因此不推断其授权条款；独立改写专业方法，不复制大段原 Prompt。
- **已有实证**：`docs/validation/WAR-66/README.md`、`minimal-C-text-v1/REVIEW.md` 与 `minimal-C-independent-v1/REVIEW.md`；均为已有 C 三镜 Codex CLI 文本回放，**不是原版全链 Python Pipeline**；未执行真实 Camera Tree 图像参考/视频生成/空间几何校验。
- **证据等级**：下述“原 Prompt 规定”不等于“已独立证明”；“研究观察”仅指 WAR-66 冻结文本输出；“候选借鉴”不等于已集成自研 Skill。

## 2. 这套方法究竟解决什么

ViMax 主要有两类**相互独立的工作**：

1. **镜头专业表达**：`StoryboardArtist.design_storyboard` 将一场戏的剧本和角色表变成有叙事功能、景别、人物朝向、画面位置与动作的镜头候选；`decompose_visual_description` 将**已经设计好的单个 Shot**拆成静态首帧（FF）、中间运动（Motion）、静态尾帧（LF）。
2. **机位素材与参考关系**：`CameraImageGenerator.construct_camera_tree` 在多个机位间选择可能共享视觉内容的父机位/父镜头，推断哪些细节可延用、哪些需要额外参考。随后 Pipeline 可用父镜头首帧构造视觉迁移参考；这是素材生成策略，**不是空间真实性验证器**。

ViMax 也有 Storyboard Artist 的镜头选择规则，但它对 Intent、Beat 及 Blocking 的深度**远少于** DirectorSKILL 的明确阶段方法。我们不应该从其源码中的字段反推“它具备完整导演意图理解”。

## 3. 导演 Agent 可学习的方法（按实际创作问题提取）

| ID | 需要解决的专业问题 | 候选判断步骤／具体选择依据 | 应归入的阶段 | 原始依据／不继承的部分 |
| --- | --- | --- | --- | --- |
| VM-01 | 同一场戏该怎样分镜 | 从剧本中识别地点、事件、人物动作、对话、情绪节奏；对每镜先给明确叙事目的，如定场、关系、反应、信息揭示 | Shot Plan | `storyboard_artist.py::system_prompt_template_design_storyboard`；不把“单场景输入”当未来唯一合法剧本格式 |
| VM-02 | 镜头能否让观众找到角色和线索 | 在描述中明确人物画面左右、相对方向、主体部位、障碍物与环境的可见部分；不要描述镜内本来不可见的物体如同已经拍到 | Blocking→Shot | 同上；“可见”是表达要求，不证明真实摄像机几何或观众最终可辨性 |
| VM-03 | 为什么复用已有机位 | 比较新镜头的景别、角度、关注主体与旧机位是否真正不同；若无新增视觉收益可用已有机位与新表演完成，减少无意义切换 | Shot Plan | 同上；机位复用是节约复杂度的启发式，不为复用牺牲剧情视点 |
| VM-04 | 新机位是否服务戏剧 | 对需要新视点的镜头，先说明“新角度能让观众看到哪项原先看不到的信息”；否则保留同一场面的镜头关系 | Shot Plan | 同上；原 Prompt 规定大移动的机位不能后续再复用，属于其制作模型，不作通用电影规则 |
| VM-05 | 首帧应该写什么 | 将摄影机、人物初始位置/朝向/持物与环境、灯光、构图写成**时间点已经成立的静态快照**；不能用“即将起身”替代“坐着” | Shot→执行描述 | `storyboard_artist.py::system_prompt_template_decompose_visual_description` |
| VM-06 | Motion 应该怎么写 | 单独陈述人物移动、视线/姿态改变、镜头移动或灯光变化，写出动作**如何发生**，区分人物运动与摄影机运动，不能重复静态状态冒充运动 | Shot→执行描述 | 同上；动作是否实际生成属于媒体阶段 |
| VM-07 | 尾帧应该如何收束 | 由 FF + Motion 推出 LF，写清动作完成后的可观察位置、朝向、持物与构图；LF 不能继续写“正在开始”“正在走向”这样的未完成描述 | Shot→执行描述 / Review | 同上；需与原 Shot 的目标终态对照，不允许 LLM 擅自补做剧情 |
| VM-08 | FF/Motion/LF 如何避免越界 | 先比对输入 Shot 是否写明该动作；再逐项检查：FF 是否已提前发生？Motion 是否重复？LF 是否体现所有已完成变化？人物/物件是否凭空出现或消失？ | Review | `storyboard_artist.py` 分解 Prompt；WAR-66 独立回放提供反例 |
| VM-09 | 何时需要首尾帧而非只用首帧 | 按单镜内部构图/角色/主体变化幅度判断是否应额外明确结尾，尤其有不可逆动作或明显构图变化时要突出终点 | 执行适配 / Review | `storyboard_artist.py` 的 `variation_type`，`script2video_pipeline.py` 对 medium/large 生成尾帧；“small/medium/large”不是 Beat 的叙事重要度或 H3 能力测量 |
| VM-10 | 怎样选择视觉参考的父机位 | 首先看候选父机位镜头中是否包含子镜头所需人物、空间和视角；再看景别、信息重叠与时序相近程度 | Shot/参考规划 | `camera_image_generator.py::system_prompt_template_select_reference_camera`；这是相似/覆盖的文本判断，不是实测视线 |
| VM-11 | 父参考缺什么 | 逐项列出父镜头不能支持的额外信息，如角色新正脸、手部细节、未出现的道具角度；后续应补参考而非装作已覆盖 | 参考规划 / Review | 同上 `is_parent_fully_covers_child` 与 `missing_info`；LLM 给出的“全覆盖”不能替代像素检验 |
| VM-12 | 机位树怎样避免互相依赖 | 可选父镜头需存在，子机位不能依赖自己或形成环；优先让相似的广/中景成为局部参考来源，不必在每个 Shot 重新发明全场空间 | 工程／参考规划 | `camera_image_generator.py::construct_camera_tree`；索引/环校验是 Engine 任务，不占 Director Agent 创作注意 |
| VM-13 | 参考机位与全局状态有什么区别 | 不同时间的两个镜头即便同 `cam_idx`，人物与物件也可能变；先从 DirectorPlan 取得当时状态，再挑选能支持该状态的参考 | Blocking→Shot / Review | `script2video_pipeline.py::_group_shots_into_cameras` 与 WAR-66；树不管理跨镜时序状态 |
| VM-14 | 摄影画面不等于视觉事实 | 文本说父镜包含子镜角色，但可能缺正面、清楚细节、完整身体或可用遮挡；要告诉 Agent：可迁移的是什么、缺失的是什么、如何补证 | Review | `camera_image_generator.py` 的缺失信息；已有 Camera Tree 只证明字符串输出，不证明画面可行 |


--- 来源：r3b-filmagent-research-20261209.md [sections [1, 3, 5]] ---
## 1 身份、来源及加载范围
L0 README、最新 Linear R3a 退出及相关决定、L1/L3 FilmAgent 段。未加载历史 L2；首次 get_issue 默认返回历史描述，后续限制 fields。论文 arXiv:2501.12909v1，2025-01-22，Xu 等，HIT 深圳/清华，标 Work in Progress；官方 https://filmagent.github.io/ 有15环境和示例视频（本轮核页面，不声称逐片观看）。旧仓重定向 VideoClaw，2026-05-14 重命名提交 156269798491c99ea274d882ca0acda1b9d129c5。固定 2025-02-24 fbf9ec4ffb33032bc30732f437f68a669af7ae67，tree e4fb18de69bf3f26e3349a93dc742d699e518d0b（279 entries，FilmAgent、TTS、pics、README）；历史版本原代码、提示词及实验产物确实存在；非保证论文运行完全同版本。原始 README 标 Version 1.0.0、Apache 2.0 badge，但此 tree 无 LICENSE；2026-03-27 才见 LICENSE 路径历史，当前仓许可证不自动推及原版和外部 Unity/动画资产，直接复用前需核授权。未核正式 release/tag（tags 接口不可用）。VideoClaw 不研究。
固定根：https://github.com/HITsz-TMG/VideoClaw/tree/fbf9ec4ffb33032bc30732f437f68a669af7ae67
论文摘要 https://arxiv.org/abs/2501.12909；原 PDF/HTML 和镜像 PDF 访问失败，正文由 https://www.researchgate.net/publication/388317891_FilmAgent_A_Multi-Agent_Framework_for_End-to-End_Film_Automation_in_Virtual_3D_Spaces 核对（§3–5, Table2, Fig5 文字）；未核原图。原始材料未本地保存，固定链接可回查，非本项目运行。

## 3 专业提示词逐项
固定 FilmAgent/Prompt/：
director_1 人物姓名/年龄/性别/职业/性格/说话风格；director_2 分场主题、场地容量、演员选择、具体剧情、对话目标（至少两人，所有主角至少一次；与固定剧情独角戏冲突）。
screenwriter_1 根据场纲写自然、简短、推动剧情的对话；screenwriter_2 根据描述和可用位置选互不相同的站位及理由；screenwriter_3 先理解台词情绪及在场角色状态，再按动作库给说话者及部分听者分配适当动作，避免无意义动作及重复、同一人物同刻一动作、坐站状态转换。专业意义：反应表演不只说话者；局限：动作枚举简单，无微表情、潜台词专门分析、认知边界或精细动作。
director_3 批评动作合法/恰当、坐站转换、坐点合法、主题、剧情连贯/节奏、下一目的地与下一场匹配；screenwriter_4 按意见改全稿；director_4 按意见复核 finalize。
actor.txt 给角色档案和各场台词，最多3条，只评自己台词并指具体原句；不是独立真实表演者，也非角色视角知识隔离。director_5 按台词流畅、情节逻辑、人物真实性选择少量演员意见；screenwriter_5 改台词；director_6 验收。台词修订对原动作可能产生不一致；代码未重新跑动作设计。
director_7 给剧情、台词、当前位置、可移动人物及空余点，决定是否移动、移动对象/目标、具体插入时机与理由，可不移动；单场至多一次。优点是有叙事动机的调度而非装饰性动作。不是几何路径规划。
cinematographer.txt / director_8（近同模板；main 未采用后者）：镜头用途分配再自查；避免近/中景过多，开场对话用 Track/Long，Zoom 前 Long，Pan 连续用。shot_review.txt 对既有方案逐镜检查，提出替换，含 Follow 必须移动、Curve Surround 初次登场、360 初次登场或紧张；director_9 比较方案，按合理/多样/规则选择整套方案。知识为自然语言规则，偏器材执行适配；不能当普适电影语法。shots.txt 原定义 Long 场地/互动、Close 上半身情绪、Mid 全身身体语言（术语非通用）、Zoom 强调说话时刻、Pan 紧张或移动环境、Follow 移动、360 紧张/登场、Curve Surround 登场、Track 开场切换全景。缺乏镜头主体/目标、视点、轴线、视线匹配、构图层次、景深/光线、叙事信息释放、镜头时长、静默与节奏、遮挡检验、连续性显式专业契约。

## 5 作者实验及证据界限
§4 Table2，15创意，零样本 GPT-4o-2024-05-13；o1-preview 通过网页。Action准确率0–1乘5再与其他1–5评分平均。CoT 4o: .68/1.60/3.84/1.67/2.63；CoT o1: .80/2.73/3.60/2.86/3.30；Solo 4o: .80/1.87/4.20/2.07/3.04；Group 4o: .88/3.53/4.44/3.53/3.98（顺序动作/剧情/角色档案/摄影/平均）。Group 比 Solo +.94、摄影+1.46、情节+1.66，动作+.08、角色+.24。按四个均值自行复算 Solo 为3.035、Group3.975，吻合；CoT o1 约3.2975。论文 Fig5：15份剧本两阶段修改前后偏好，导演编剧胜66.7%、平20%、负13.3%；演员加入胜73.4%、平13.3%、负13.3%；摄影50个随机修改点胜44%、平38%、负18%（22/19/9）。摄影不是整体影片偏好，不能用44%宣称必然更好。没有等调用预算/同模型单Agent自查迭代严格对照；o1不是同框架对照。未核评审人数、一致性、置信区间、显著性检验及 token/成本，不认可统计显著已证。Sora 对照仅案例，不证明当代视频模型总体较差。官方15例与重聚脚本核查，未逐片看片；作者README推荐/社交宣传不是独立复现。Pith https://pith.science/paper/2501.12909 的评审式分析指出统计缺口，非已证真人同行评审；未找到独立复现或导演质量系统评价。原版固定仓不使用当前混合仓 stars 指代历史支持。


--- 来源：r3c-videoclaw-research-20261209.md [sections [1, 3, 4, 7]] ---
## 1 身份、证据与加载
读取 L0 README（45行）、Linear 最新5评论（get_issue 同时返回长描述，未用历史报告作输入）、L1末段定位R3c/AD及L3末段；未读其他L2。官方仓 https://github.com/HITsz-TMG/VideoClaw ，主分支固定 16c1ce0b553e30eff90ff1274e8a8a63c1d548a3（2026-08-26 Update README.md），递归tree未截断。2026-03-27发布，4-9续写、4-29独立pipeline、5-8配置安装、6-11三种视频模式；1934 stars/288 forks/15 open issues（含PR）；MIT根许可；releases空，tags接口拒绝，未确认tag。未找到新版对应独立原始论文，旧论文非证据。下文S=静态源码，A=作者说明/展示，I=外部报告，H=人工推演；无本项目实测。固定路径根 B=video-claw/video-claw/backend/，链接基址 https://github.com/HITsz-TMG/VideoClaw/blob/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3/ 。

## 3 剧本专业能力与限制（S）
script_agent.py L367–560：创意→生成全文→按集行数/集号有限修复→对白评审→情节评审→合并意见修订→再次修复→全局元数据抽取→分集JSON，生成ID，失败时regex拆分；仍失败可保留解析结果。prompts/script/generate_script_zh.txt 强制高冲突短剧、对白≥70%、动作≤20字、每集25–30行、全信息口述、禁心理、结尾强钩子；eval_dialogue_zh 检查对白衔接/可朗读/禁止省略号；eval_plot_zh 检查张力与逻辑；不是原著忠实度、人物信念、观众认知或多视角叙事分析。输入故事并非严格原文保留，存在改写风险。meta_extract_zh 从全文设计全局人物静态外貌和场地光照陈设；排除角色动态状态、伤痕、特殊标记、幻想元素，场景干净明亮，过度模板化；有名称/描述/物种，无独立道具资产表、状态时间轴/来源。act_extract_zh 用LLM拆集并保留正文，程序备份解析；机械操作仍有优化空间。输出实际 meta.original_text、title/logline/genre/mood、characters/settings、episodes；docs/session_format.md 示例称metadata.original_text，与实际字段有差异。编剧方法可按类型/任务借鉴，不照搬对白规定；已有短剧情是否需重写为独立剧本仍A/B/C对照，不从本实现推出必需。

## 4 导演专业方法与工程实现（S）
storyboard_agent.py L73–308 解析场志、角色名、动作对白，程序分配unit_id及duration：动作2s，台词可见字符约5字/s、2–15s；中文入场正则，语义误识别风险。L309–448 LLM segment_plan_zh 返回segment_number/location/unit_ids，程序按原单元重组，校验无遗漏/重复/乱序、不可跨场、入场须首项、≤15s；不足5s末镜延长。L384–408确定性分组fallback；L480–556 JSON retry，L585–632 normalize按unit_id或数量匹配，景别/时长程序归一；字面原文保留主要是提示词要求，非逐字验证，重复ID字典覆盖等潜在风险。L784–904 片段规划最多3轮、单片段设计有限重试，失败程序fallback；片段设计并行。segment_design_zh 仅近/中/全，首镜平视中/全覆盖所有人物，动作/对白一对一，每镜写机位/朝向，内外景限制；弱点为机械切镜、无法自由省略/组合/沉默/反应/揭示特写，视觉表达目的、信息节拍、主观视角、声画设计并无独立方法。L666–783 staging_continuity_zh 全集复查，修正站位、朝向、视线、穿模、移动结果，限定segment_number/shot_number/content补丁，不改结构剧情；重试失败可跳过。不是实际3D几何或视频帧连续性保证。导演消费实际是本集剧本文本、已知角色场景及风格→带时间单元→局部片段→全集调度复核；无明确事实/信念/观众时间知识。Episode→Segment（一次模型调用，5–15s）→Shot（片内镜头）值得与单镜头模型对照；不能强制模型按内部shot精确切镜。

## 7 作者展示、外部证据、局限
README展示系列第1–5集（第4集生死问答、第5集文明之光）及伦敦疑云、一条狗的使命、无人机系荔枝来，含媒体链接/网页示意；未逐片播放、无原始输入/全部候选/成本/生成失败记录/人工修改日志/配对评分，不作主观影片质量结论。外部社区 https://github.com/HITsz-TMG/VideoClaw/issues/32 实际用户询问配音/口型，#31 供应商成本及异步适配提案有利益关联，#24 可灵工作台故障已关闭；#21 历史安全报告已关闭（旧路径，未复核修复，非当前漏洞结论），开放PR不计已实现。 https://hysenlabs.com/projects/hitsz-tmg-videoclaw 和 https://openmicrodrama.com/projects/hitsz-tmg-videoclaw 为目录/分析非独立播放评测。外部论文索引：LIT arXiv:2610.41865 Table16（https://thelatestinai.com/papers/2610.41865）VideoClaw SC .9082 BC .9292 MS .9904 DD .4348 AQ .5579 IQ .7053；CriticAgent CCA3.958 KBL3.896 VDF4.104 EAM4.042 NPT4.271。该表中IQ/NPT最高，SC/BC非最优；不能归因某个Skill或证明本地短片质量。原文HTML不可达，使用HTML索引表，未核完整协议/原件；检索摘要称Qwen3.8-27B/Nano-Banana-2-Lite/MiniMax-H3（待原文核实）。VAHBench arXiv:2611.20535 2026-11，外部索引 https://www.benchmarkalmanac.com/benchmarks/vahbench/ 汇总 VideoClaw+Claude Opus5 25.8、GLM-5.2 18.0；该评测含完整交付与可靠性，非单纯美学；检索摘要称后端API绕过人审，待原文核查；数字仅二手索引，不能直接比较产品交互。无独立本地验证。模型质量、时长、成本、修订、专门知识独立评价。


--- 来源：r3d-sage-prose-research-20261210.md [sections [1, 2, 4]] ---
## 1 身份、可复用材料与证据
SAGE: Self-Evolving Storyboard Skills via Attribution-Guided Rule Evolution，Ran 等，上海交大/CreativeFitting，arXiv:2608.17468v1（2026-08-18，当前摘要页仅列v1），[摘要](https://arxiv.org/abs/2608.17468)、[HTML全文](https://arxiv.org/html/2608.17468v1)。PROSE 是导演原创制作前剧本-文字分镜配对数据，不是从成片反推标注。
GitHub connector 实查 [固定提交0b33135d4731876c2619b898ac51557bb2f69225](https://github.com/creDreams/PROSE/tree/0b33135d4731876c2619b898ac51557bb2f69225)；main 同SHA，仓库 pushed_at 2026-07-19，13 stars/1 fork，release列表空，tags接口拒绝。tree 包含 README、LICENSE、三部剧68对MD/CSV（20 Beyond the Wall、23 His Toyboy、25 My Cure），没有 SAGE 实现或完整知识库、生成器、路由器、完整提示词、实验日志。仓库搜索失败，不能断言其他实现不存在；论文仅链接数据。LICENSE blob b95a4e1f0ae5e59903c1f27afd92c4aa974646b2，数据 CC BY 4.0，允许署名改编/商业使用，保留来源/许可链接并标明改动；不推定未公开框架代码或其他资产授权。论文图示仅为节选，不是完整可运行 Skill。未找到独立复现；stars不是专业质量证据。


## 2 方法与实际专业能力（论文 §3、附录 A-D）
输入为含人物简介、故事梗概、分场对白动作的剧本；输出为有序文字分镜（画面、景别、角度、运镜、角色、对白）。Scene→Narrative Group（对话交换、行动序列或情绪节拍）→一个或多个Shot。训练阶段将剧本与专家分镜对照，由 LLM 抽象不含具体剧情的 condition/practice 自然语言规则，按节奏、画面描述、景别、角度、运镜标记；生成时专家分镜隐藏，记录每组采用的规则；评估器对照参考，逐维指出有镜号的偏差；按组和维度连接采用记录与偏差，修订失效规则、补充缺失规则、淘汰从未采用者，单轮改动上限30%。采用记录是模型自报的关联，非因果证明。
跨集去重（§3.4）、条件向量Qwen3-Embedding-8B/归一化/UMAP/k-means、网格搜索组合，LLM命名情境包、生成适用说明与索引。2036条规则/55情境包；部署每组匹配top3情境包并说明理由，独立并行生成段落，按原序拼接重编号；不需训练阶段的专家参考或迭代。专业判断由LLM完成；可确定性处理文件读取、ID、规则映射、聚合、拼接、校验。聚类可后置，不是个人短片的必需前提。
专业范围：叙事节拍、画面描述/灯光/调度/构图、景别、机位角度、运动；表演动作、反应及人物关系隐含于画面/节奏，但无独立完整表演学或摄影几何模型。Figure 1 示例通过角度和推镜强调权力关系，缩略图/威胁标签为事后解释，不是输出。附录A权力不对等情境包38条（只展示3条）；附录B冲突场景组合权力角度、言语交锋节奏、身体侵入构图；附录C比对审查只记带镜号的偏差，排除表格格式/措辞；附录D无参考评分按五维等权，每维五档、证据锚定，依据竖屏短剧语境。未核完整图中规则文本，仅核HTML正文/图注；不可声称已获得全部提示词。
无独立小说改编、人物主观世界/观众知识/双时间线、跨场道具状态维护、资产制作、视频生成/审片；按组独立生成或损失跨场表达与空间连续性，需结合项目知识及验证。原输入是剧本，不证明A无需独立剧本，也不排除A/B/C。


## 4 作者证据与限制
§4：50训练集/18测试集（每剧6集，未跨剧隔离）；Claude Opus4.6 生成与评分。Table1 总分 Director77.1、Vanilla65.2、Few-shot71.2、CoT76.0、EvoSkill68.7、SkillOpt75.1、SAGE77.8。五维SAGE 79.2/85.1/78.8/74.6/71.2 vs director80.1/75.1/81.7/76.8/71.6，优势集中画面描述，不等于全面超越导演。Table2 无迭代规则74.2（+9.0），无归因迭代75.4，完整77.8（较初始规则+3.6）；10轮中使用测试集最优第5轮（oracle selection，无独立验证集，偏乐观）。跨模型GPT-5.4 71.6→77.4、GLM-5.2 60.4→71.7（2次路由失败，16集）、DeepSeek V4-Pro 59→71.5。Table3 18个真人导演分镜、3位导演评分对照，CCC平均0.806 vs 人间0.699；非针对AI输出的人类盲评，同模型评审仍可能偏好AI细节化表达。没有证明最终成片质量。
§5 商业VFS 14天，3个与公开集不重合的制作，12用户、1344组输出、2038次生成/修订，1172组（87.2%）不需实质修改可入后续制作，三剧82.3/83.9/100%；每集编写时间由1h以上到约10min（团队记录），非独立审计，生产使用更大的私有语料而非公开50集库，未给训练成本、完整日志或成片评估。不得把局部接受率当作整集成功率。
证据：S=公开数据静态抽样；A=作者论文实验和部署；I=未找到独立复现；H=下方人工推演/迁移判断，非运行。



--- 来源：r3d-prose-cinematography-supplement-20261210.md [sections [2, 3]] ---
## 2 样本与原始证据
固定 PROSE commit 0b33135d4731876c2619b898ac51557bb2f69225，CC BY4.0，[原始数据](https://github.com/creDreams/PROSE/tree/0b33135d4731876c2619b898ac51557bb2f69225/data)。经 GitHub connector 静态读取五集完整剧本/分镜（Beyond EP001 剧本及分镜前部上一轮已核，本轮补全分镜）；三部剧、首集与中后期两集，目的性抽样而非统计代表样本，不复制原始作品。以下为 blob SHA、位置及作者分镜决策的归纳，非公开 SAGE 规则。My Cure 无逐镜序号，使用 CSV 数据记录序数（不含表头，含多行单元格），不是物理行号。
- Beyond EP001：script 61cea904c2fe1c835354d2e14b3ee3d1020f5c6c；board 541d39450d5aea19dc23c4a9df9b5bc78da94ebb。镜1–4环境→身体动作→眼神→计时与警觉，镜11–20风险距离/视角/交替切换，镜21–28门内外、明暗对峙、声光提示，镜33–34环境声到人物决心。源剧本本有特写/手持等指示；新增手部伤痕、物理效果等不能默认忠实。
- Beyond EP010：script 9c23551d7fae800003c117cbf6ef914dcb945937；board 36e6a6d79c38816f92834eac689a9163a4059f8c。镜1–6对称纯白、静止观众、图表与演讲；镜7摄影机连通前台/后台；镜8–16控制台、操作者表情、前台受试者交叉；镜17–21固定→局部手持/快速切片，静止观众作对照；镜23–24先给人物反应再揭示车内另两人，镜29双人同框表现关系，镜33特写余韵。两次禁用的原文本身有重复，不能凭摄影方案消解因果歧义。
- His Toyboy EP001：script 63b7641587db9404d5fd8a68e16c8a35d3dc4795；board 682a8d5ccd15bdc37cb6f080bbf36369229d3ce0。仅取毕业典礼非露骨段落镜1–8、31–42：推镜由群体进入孤立人物，人物主观视角与反应形成主观疏离，回叙结束后掌声与拉镜恢复当下空间，舞台全景/视线/反应/手部动作建立关系与决心。中段不抽取为实践示例。
- My Cure EP001：script e6c66d532767ca1c6bb257df6590ca3c7b1811c5；board abb0972b3402e775cc4365b97adc58a36dd598d8。记录1–10图腾、痛苦影子、石柱围困式构图、压迫视角；记录24–38两场环境色调反差、环境声、项链细节、后视镜观察与分配知情。剧本删除线对白仍出现在分镜（记录21–23），个别人物动作/对白扩展、角色漏标、多个镜头塞进一行、视觉因果重排；可能是版本不配对而非导演错误。不可视为唯一正确答案。
- My Cure EP018：script d9fb91a61e9e2a49cebe99d2ee71caa451aa9549；board 10d77ecc5f61a1197998f638600df8f917d89d68。记录1–18动作快移/环绕，胜负双方高低角度与能量消退；19–27大量固定机位、两步距离、母女和单人反应，保留情绪；28新增回叙，29–35三人空间/沉默与关系转折，38–40承诺推镜/离开跟拍/眼泪拉镜。原结尾仅脚步慢一拍，分镜另加泪水；原文是Vivienne尝试逃离，分镜出现Nick，须标明不同或可能版本漂移。新增回叙必须核前文素材及叙事授权。


## 3 专业拍摄方法候选（H：从案例归纳，不是作者直接公布规则）
SG-P01 整场摄影语言的状态变化：先建立稳定构图、机位运动与节奏基准，叙事状态变化时有意调整，并保留对比主体；适用于秩序崩溃、心理转折。反例：全场恒定手持/强运动使变化不明显。Beyond10 #1–6/#17–21。
SG-P02 动作与情感的节奏切换：高运动强度段过渡至固定镜、空间距离与自然反应窗口，不以每句对白必切镜；避免用慢镜头机械制造情感。My Cure18 records1–27。
SG-P03 环境作为关系/心理表达：建筑线条、前景遮挡、明暗分区、人物与环境尺度表达压迫/隔离/亲疏。应先确定关系或信息目的，再选构图、灯光与空间资产；不能把象征当故事事实。My Cure1 record8，Beyond1 #24。
SG-P04 单镜内部的表达转折：主体/注意转移、焦点或镜头运动、可观察表演变化协同，保留触发顺序；与切镜方案比较，并按视频模型时长、运动和参考能力验证。Beyond1 #4。
SG-P05 多线叙事的空间与因果连接：先明确同时性、两条事件链、观众获得信息，再以过渡镜/交叉剪辑连接，局部画面相似不替代实际因果。Beyond10 #7–21；穿越机长镜是可选拍法非必需，生成模型可改为受控空间过渡。
SG-P06 主观观看与反应链：环境→主观视点→人物反应；可先反应后揭示所见（避免无意改变观众知情顺序），或将群体反应与个人差异并置。His Toyboy1 #1–8/#31–42、Beyond10 #23–24。与现有Intent/Shot重合度高，实践组合仍可验证。
SG-P07 声音/画外空间与跨场连接：用有来源的声音提前/持续组织观看与空间过渡；切回当前时空时用声源及重新建立关系镜，不能让非同时声音改变事件先后。His Toyboy1 #31–33、Beyond1 #21–28、My Cure1 record25。
SG-P08 关系状态与视觉对照：双人/三人同框、远近距离、身体朝向、视线及无动作时间表达关系，必要时反应特写而不机械正反打。My Cure18 records19–27/30–40。与现有Blocking/Shot重合。
SG-P09 专业分镜不是不可更改的真值：参考分镜可能新增道具/特效/动作、调整台词、保留旧文本或漏镜号。分开记录原文要求、专业推断、创作决定、参考版本；程序处理CSV/ID与确定性比对，LLM处理语义对齐及表达理由。禁止把参考差异自动学习为正确规则。
以上候选保留情境→叙事目的→方法组合→可见效果→适用约束/反例→来源定位；不是要求建立9个Skill或9个阶段。优先把P01–05视为较值得补充的具体摄影实践；P06–08是已有方法实践化；P09为评测与资料治理。尚无逐条能力缺口证明。



--- 来源：r3e-camera-artist-research-20261210.md [sections [1, 2, 3, 5]] ---
## 1. 身份与可获得材料
- Haobo Hu、Qi Mao、Yuanhang Li、Libiao Jin，中传及北大相关实验室；arXiv:2604.09195v1，2026-04-10 UTC，当前 arXiv 仅 v1；DOI 10.48550/arXiv.2604.09195。作者实验室 MIPG publication list 列 ICME 2026，Paper 有链接、Code 无链接；会议终版/DOI未独立确认。
- 原文 https://arxiv.org/html/2604.09195v1 §II–III、附录 A–B，图注及表格；PDF 两个 URL 均打不开，Fig10/11 图内完整提示词未能核读，不能称已取得可执行 prompt。论文 arXiv perpetual non-exclusive license，不是代码许可。
- 搜索标题/作者/GitHub、HF、Papers with Code 及实验室页面：未找到对应公开实现、LoRA 权重、580配对样本、完整 prompts/知识库、额外8例原始评测及原始打分；非证明不存在。无独立复现/社区质量证据。作者图例非逐片视审。
- 上游 ShotBench https://github.com/Vchitect/ShotBench 、https://vchitect.github.io/ShotBench-project/ 、https://huggingface.co/datasets/Vchitect/ShotBench/blob/main/README.md 、https://arxiv.org/html/2506.21356v1 ，NeurIPS 2025 https://papers.nips.cc/paper_files/paper/2025/hash/bc94f2e93a8b05573e8e787d35665ca6-Abstract-Conference.html 。公开测试集HF卡报告3572 QA、3049图/464视频，会议摘要3608 QA/500视频，版本口径不同；HF标 Apache-2.0，原电影素材版权另核，不能外推 Camera Artist 权重。未固定仓 commit 或下载数据，保留外部链接。ShotQA约70k QA、ShotVL为另项目视觉理解模型，不是Camera Artist的580对或CLI权重。


## 2. 实际方法与分工（P：论文描述，非源码）
输入 story outline O，可有/无参考图。Director Agent 扩展类型/人物/故事线、分场地点/剧情/人物、生成参考图（Flux）。Cinematography Shot Agent 从全局剧本 S、当前场 P、前镜文字生成当前镜描述（动作、相机、构图）；Video Generation Agent 取人物/场景参考与描述输入 MAGREF 多参考I2V，逐镜生成后拼接。默认 Qwen3-30B-A3B-Instruct；作者 832×480/15fps，A800 80GB。未说明参考选择代码、渲染失败回路、精确镜长预算、声音/专业剪辑与跨场物理状态强约束；非 Canvas Lab 实测或推荐替换生成后端。
RSG §II-B：首镜 f(P,S)，之后 f(previous shot,P,S)，模型判断场内 start/mid/end，预测 end 停止，场间按序。不是固定三镜，也不是全局树搜索、视频像素回馈或上一镜尾帧条件；附录文字提及 prior shots，但公式仅上一镜。场尾转场、全场覆盖/停止上限、跨场状态与跳切检查未见明确机制。LLM做分镜/停止判断，程序可控制循环与拼接（推断，未获源码）。优点是前后镜语义依赖显式，风险为局部贪心、误差累积、过早结束、局部修订影响后续。可独立复用思想，不需要独立 Agent。
CLI §II-C/A-B：GPT-4o 从原始视频产普通动作/物体 caption x；加 ShotBench 专业标注 d 后生成摄影描述 y；以580对 x→y微调 Qwen3-4B（LoRA rank8、alpha32、all linear、20 epochs、Adam、lr1e-4）；推理输入RSG镜头描述、输出增强描述。无检索式知识库或公开规则集合；训练目标是描述转换而非显式学习观众认知、导演意图与摄影选择的因果关系。无强LLM+专家Skill/等token提示词对照，不知专用微调必要性。生成器可执行性、用词精确性及意图保真应独立审核。
附录 A-C 图示：导演围绕类型、人物、场目标和分场；摄影依据前镜及当前场意图逐镜推导；评价角色/标准/1–5分+理由 JSON。完整图内文字未取得，非可直接复刻 Skill。


## 3. 摄影专业知识的层次与组合
ShotBench 八维：景别、取景关系（单人/双人/过肩等）、机位角度、镜头焦段类别、光源类型、光线条件、构图、运镜。公开词汇与视觉实例适合专业术语、镜头识别与执行审核；不能把选择题答案等同导演设计规则，也不能认为每镜需八维全填。焦点/景深、镜长、剪辑节奏、声音及观众信息策略不是其独立八维；Camera Artist 明示动作、景别、运镜、构图、灯光等，未给这些缺项的可执行方法。作者案例：感知魔法时高机位广景配缓慢拉远，扩大空间感；森林探索场连续保持人物/环境，非隐藏信息实证。动态不天然更好，静镜、留白、克制运镜也可能最合适。
专业层次（H：研究归纳）：
1. 单镜：决定可见主体、遮挡/焦点、视觉层级、角度、运镜起止、光线与动作，服务明确表达目标；技术约束是生成工具能执行的动作与相机。
2. 镜组：前镜建立预期→本镜补充/转折→后镜反应；视线、方向、动作、道具状态与信息增量；匹配剪辑与故意省略分开。RSG 提供邻镜条件，非完整镜组设计。
3. 整场：先决定观众何时知道/误以为、情感变化及节奏，再协调镜长、视角和焦点变化、反应与停顿；多场要检查故事时间/讲述顺序与回叙。PROSE 的真实场级摄影变化比CLI单镜术语更接近此层。
与叙事分析消费关系（H，不是论文实现）：人物所知/所信→限制视角/主观与反应；因果→动作及反应衔接；物体状态→参考图/遮挡约束；信息差和揭示→镜头前后观众信息边界；情绪/关系→距离、构图关系、节奏、光线变化。避免固定“低机位=权力”等套路。无证据证明 Camera Artist 显式消费认知、时间、伏笔或因果知识；保留外部专业分析给镜头设计的接口思想，不冻结数据形态。


## 5. 作者实验 A 与边界
§III：MoviePrompts十部专业电影剧情/角色资料 + 8个作者新增案例；比较VGoT、Anim-Director、MovieAgent；统一生成后端/预算细节和逐例统计未充分核实。Table II 三VLM均值（剧本、运镜、画质、电影感）：CA 3.90/3.55/4.71/4.02；最佳对照2.98/2.30/4.13/3.50。Table III 去RSG 3.55/3.36/4.45/3.91，去CLI 3.60/2.83/4.00/3.67，完整同上；支持模块方向，非普遍必要性或超过强模型+Skill。Table I 完整CLIP-T29.61、动态80、背景96.26；VGoT背景97.93、动态16.67；作者文字声称 subject最高归VGoT与表中79.54(ours)>78.58(VGoT)不一致，按表记录。动态度不是专业表达质量。
VLM评估8–12均匀采样帧+描述，三个评估模型；高分可能与生成提示匹配有关，不保证细粒度运动/剪辑节奏、信息隐藏或主观认知。人评匿名随机呈现，剧本4.28、电影感4.12；正文未见人数/专家背景/置信区间等，图内未核。不证明导演水平或真实制片可靠性。缺少开源实现、独立复现、强LLM同预算与场级揭示评估；无本地运行。



--- 来源：r3g-pace-research-20261210.md [sections [1, 2, 3]] ---
## 1 身份、成熟度
arXiv 2609.19853 v1 09-17, v2 09-18；v2说明删除从未上传的补充材料、解决69处引用、迁入两项结果、删一项。直接abs/html/pdf不可访问；使用摘要索引、Paperz标v1正文§7.6/Table4抽取、Pith v1机器评议，非完整v2逐页核验，未取得PDF图表截图。作者Bing Duan等9人，索引正文列Studio π及通讯邮箱pku.org.cn；dblp有同名论文，不能据邮箱/聚合身份判定北大学位/任职或电影执导资历；未核实个人专业履历、成片署名或同行评审。公开项目 https://github.com/StudioPiLabs/pace-core 固定0f8f76fa60239b1ccfd3dc49bed48fa8dff3706b，2026-12-01 v0.15.1，MIT，API 4 stars/0 forks/0 open issues（网页5 stars，快照差异）；持续发布但非成熟采用证据。VibePrevisBench后续引用（Pith索引）非复现；Pith机器评议v1未经人核，不是正式评审。未发现独立成片/采用或复现。

## 2 输入→处理→输出及工程分界
剧本证据→事件/状态/节拍→导演主题与拍摄意图、场级共用布置→shot/panel继承覆盖→同一已解析记录生成Flux2文字与米制3D、相机求解→灰盒/控制图/matte→生成静态分镜→字段级检查。场景/人物/道具身份、站位、面向、视线、服装、道具状态、景别、焦距、机位、目标屏幕位置、深度等分离。最新schema README为pace-0.2 draft07，project/asset/scene/shot/panel manifest与setup/camera/lighting/events四柱、semantics；不是所有声明都已消费。LLM抽取、节拍、意图和取舍；程序解析继承、投影、残差、遮罩、资产引用。derive_shot_design从主题/世界观生成4–5组意图和摄影参数，意图文字不直接入prompt（隐喻可能被字面画出），只是约束来源；引用同一外部skill而非硬编码双份。导演意图不能被固定分组替代。
S：composition_solver.py 1–120 归一化xy优先于13区词汇、针孔模型、焦距/传感器/视角；对已定机位调整pan/tilt、主体不动，全身可用两点中心，近景避免全身中心把头裁出。多主体位置竞争须报残差，非自动保证。modeling_gate.py 1–120 以matte测主体面积、左右序、控制版本时间、遮挡及头部可见；完整关系IR和动作接触/可读性仍未测，阈值1%面积、35%重叠、50%读点可见为该项目经验，不泛化。test_facing_follows_declared_gaze.py 用人物间方位转身体，物体/画外/未入镜目标不等于已解眼神；test_cut_continuity.py 仅比较双方已声明的服装/道具状态，未知计数但仍可pass，合法变化需要事件授权语义；不能视为跨镜动作、轴线、视线全覆盖。design_check.py 检查主题组/景别/角度、运动冲突、世界与道具引用漂移，仅报告；conform_world_fields按多数/ASCII归一措辞可能误并语义，不盲用。beat_image_verifier.py 基于边缘IoU及偏移mask控制，依赖共享初始latent，非身份/动作/美学检测。camera/lamp、轨迹、运动rig及测试文件存在，未执行或全面审查，不代表动态视频可靠。编译器Flux2.dev，文字数值未必有效；后端不能直接推定兼容H3/Tela。
依赖Python≥3.11,numpy,Pillow,LiteLLM,Blender≥4.2，外部pace-scene-skills固定c754243278cfc7594b9182c3b38224ba560a6d51（tree含derive-shot-design、segment-on-state-change、split-into-scenes、extract-props等，未全面核技能或许可）；部分scene assembly、shot preview、depth sequence、GLB export kernels由宿主注册，缺失抛错；不是完整独立应用。未测耗时/成本、实际资源与宿主集成。公开测试存在不等于通过。

## 3 作者实验 A（非独立）
Automatic Drive 11场27镜45 panel（v1正文），单主体位置偏差≤1.2%画宽；外部PROSE同一制作204镜、四条件各3seed=2448图；静态204/204景别、155单主体位置均0.12%最大0.17%、双主体98位置平均8.0%最大24.1%、左右49/49。目标头高比1最佳，导演原文1.906/编译1.733/灰盒0.955；景别顺序82.0/90.0/97.1%；动作96.2/76.7/57.5%，全部描述内容87.1/67.0/53.9%，人数77.3/93.7/99.2%。30个被pose resolver实际改变的镜动作58.9→74.4%，头高约0.960不变；仍非全部镜。灰盒与denoise1.0→0.55同时改变，pose又改变提示词，非单因素消融。单制作、单后端，标签和VLM判断未人审；外部数据不等于独立实验。v1覆盖0.95由模型评估79事件，不等于准确；Pith v1机器评议提及18错误注入precision .37 recall .71及无真人节拍参考，v2具体表未核，不当作最新定论。动态转场、拟合动作、生成图人审仍开放。几何准确可能损失动作、情绪、叙事信息；有意遮挡/越轴/空镜可合法，约束须有目的及例外。


--- 来源：r3h-cinecrew-research-20261210.md [sections [1, 2, 3]] ---
## 1. 范围及可信度
加载 L0 README、Linear 最新 R3g 退出/R3h 入口、L1 FA/VC/SG/CA/SB/PG 相关条目及 L3 当前占位；未默认读历史报告。L0 用户偏好A直接从剧情与专业理解设计镜头、B轻量影视化、C独立剧本均保留。S=静态源码/原始资料，A=作者实验，I=外部独立证据，H=人工推演/判断。
原论文 Better Call CineCrew: Consistent Ultra-Long Narrative-to-Film Generation，arXiv:2609.07720v1 2026-09-07（检索未见更高版本）；ECCV 2026 Springer Part LXIX pp338–355，正式同行评审。GitHub Ironieser/CineCrew main 固定 3eac773704088f65ae2e24054c48fccbd4172f2d，2026-09-29，Apache-2.0 LICENSE 实查；GitHub页面21 stars/4 forks/0 watching，未见正式release，非采纳或质量证据。README称3月接收、Dong个人页称6月接收，具体接收日不确认；正式发表已核。公开样例及12镜猴王/Hogwarts演示、Better Call Saul等作者对比，未逐片播放、不视为实际商业制片。素材/第三方依赖许可另核。
学术：Jiaben Chen UMass CS博士（Meta Reality Labs实习）；Sixun Dong UCF AI博士（此前上海科技大学硕士，腾讯动作生成实习）；Qinhong Zhou UMass博士/多Agent；Zhiyang Dou MIT CSAIL博士、角色动画/几何与动作；Wojciech Matusik MIT教授、曾在Disney Research Zurich/Adobe研究（影视相关技术，不等同导演/摄影师）；Chuang Gan UMass faculty/具身AI、NSF CAREER。Raine Ma仅确认论文署名和机构，独立履历未核。未找到职业编剧、导演、摄影、剪辑作品署名或系统用于真实商业制片证据。作者学术资历强，专业实务资历未证。
I：Continuo arXiv:2611.37030v1 (11-27) 同规划LLM经适配、关闭部分阶段的plan-only对照，823场景对问题，Continuo .80 vs 多对照最高.66；道具.59 vs最高.40（非CineCrew单项值），指出一例CineCrew无主角still。VOL-Agent v2 (12-02) 使用CineCrew作为外部比较、结构编译与局部执行解耦；仅核原始摘要/引言及外部索引，未完整审其协议和分数。两者为近期外部研究采纳/有限对照，不是原作者结果逐项复现或实务采用。无本项目运行。

## 2. 专业能力与实际实现
论文输入剧本/已有叙事、元数据和参考；不证明小说改编质量。FilmDSL global meta/asset refs/production rulebook/clip，三层分别为叙事动作、情绪对白→摄影调度、构图、镜头、灯光、所需/禁用道具与连续性→生成器提示/首帧/时长参数。全球风格/资产与角色persona（性格、背景、当前动机）进入镜头和声演；参考角色表、场地图及关键帧，视频/音视频分支，样片审查后有限重试，拼接。
S：实际 pipeline_settings.yaml 顺序启停、pipeline.py 传递单一SceneBlueprint；同一个ConfigurableAgent用Jinja/YAML+instructor/Pydantic输出，职责写各层，不是独立自治协商系统。ArtDepartment含Showrunner/资产准备；StoryEditor→Cinematographer→DSLValidator→VO Director（含Acting Coach情绪）→TechnicalDirector→DailiesReviewer→ProductionOperator（兼拼接），论文角色并非1:1。默认配置generate_references:false（入口文档另述预供/补图条件），不保证每项资产都生成。TechnicalDirector按镜头批量形成模板、邻镜文字条件、ID解析与canonical reference paths，生成适配接口OpenAI形状；Qwen-Image/Wan2.2默认非必须。DSLValidator程序查资产ID、自动更正/LLM修复，末路可删未知引用，风险是丢失叙事必要物；不能把ID正确当空间/叙事正确。
DailiesReviewer先对已编译提示做5镜窗口、快照、稳定签名、默认2轮；实际渲染另有VisualJudge首帧/抽帧视频检查、修改提示、有界重试，judge异常可保留输出（不是严格合格门）。ProductionOperator首帧批次再视频、未证最终跨全片视觉审核；FFmpeg拼接/assembly，联合音视频/TTS接口非已证独立专业后期。memory_loader仅证静态规则注入，论文动态Rulebook长期反馈跨镜持久化未证完整等价；SceneBlueprint源码也并非论文JSON字面结构。未运行。
LLM：事实理解、动机与行为、表演、导演表达、生成提示和诊断。程序：ID/引用、层合并、顺序、参数、参考路径、日志、重试、拼接；几何/因果/揭示、实际视频状态需专业审核或针对工具，不能靠schema。该架构与现有CLI统一写入和数据中心方向有交集；不要求复刻多Agent或整份FilmDSL。

## 3. 作者实验与失败边界
A：论文§4 Tables2/3/4，MovieBench 20条，Gemini-3-Flash VLM+自动指标；对比MovieAgent/AniMaker/LTX-Studio。CineCrew vs LTX：镜头调度4.85/4.50、节拍可读4.90/4.25、人格4.75/4.10、叙事4.70/3.80；身份75.12/67.15、道具78.59/73.24；物理4.20/4.60、视觉风格4.85/4.90落后。24参与者10叙事每个至少5镜，匿名随机、作者声称匹配生成预算；连续4.83 vs3.83、总体偏好4.25 vs3.17，但摄影调度3.67 vs4.00落后。不能把参与者等同电影专业人士。
消融：去FilmDSL节拍3.05→4.90、叙事3.45→4.70；去资产记忆身份61.29→75.12、去审查道具70.24→78.59、布局3.95→4.50；去Rulebook叙事3.90→4.70。去DSL同时改变规划/提示/约束，不能隔离JSON结构本身收益。不同生成器及评审器偏差；缺同强LLM+相同专业Skill+轻量结构等预算对照、置信区间、完整成本/失败率/独立复现。论文列身份漂移、道具消失/重复/瞬移、布局重置、运镜偏离；不是证明全部修复。程序成本随镜数增加（规划+参考+每镜编译+窗口审查+生成及VLM重试），没有核实每分钟GPU/token/费用，不能估为本地4090实测。公开版无原no-DSL基线入口，示例经角色重命名迁移，复现实验仍有缺口。


--- M1交接（仅候选语义，不预锁） ---
事实/命题、时间/因果、情节聚合、场功能/主题、聚焦/揭示、关键选择链、四维心理、定向认知关系、关键状态变化与不变；导演需要区分客观/人物所信/文本读者/计划观众，保留竞争心理解释与创作自由；不能把解释规定为唯一表情或镜头。M4综合去重。