# M1 独立主设计：剧本、小说、叙事与人物理解
你是 Astra High 独立主设计者。目标30秒至2分钟高质量原创短片；理解小说可用，完整小说影视改编延期。旧Script/Entity及相关Director方法、新研究方法同池同标准。旧Skill不是默认答案，旧X01/X02分类已撤销。以下是当前部署的Skill文件原文、原理论来源与第一轮报告具体段落（不是旧筛选结论）。不要继承旧Agent/流程/Schema/图谱或预设分析时机；不以有代码/已有Skill或无本项目实测单独决定专业方法。专业判断与工程分离。
逐项比较实际方法，说明原有/新方法的具体差异、重复/互补、适用性、证据强弱、短片成本和下游导演/实体创作贡献。请独立决定入选、合并、替代、暂缓；明确每个入选方法实际如何做、输出什么创作判断、为何较替代更好；原有方法中被舍弃或压缩的也必须说明。关注客观事实/命题、时序、因果、事件聚合、叙事功能/主题/意象/伏笔/潜台词、视角及信息差、人物目标/行动/关系/心理/认知变化、状态连续性及必要验证。不要被这份枚举限制，不把具体项目整体作为选型单位。证据为既有报告（可能仅作者实验、静态源码或人工推演），没有短片创作实测；旧理论也不等于已证创作效果。允许新方法直接进入Baseline、替换旧方法。给一个简短实例验证各方法如何协作；列不确定点和对照假设。输出中文约1800–2800字，含逐方法比较矩阵和推荐组合、淘汰理由、M2/M3交接，不做知识组织/工程设计。不调用工具、不联网、不读其他文件、不修改任何内容，直接给正式设计正文。


--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/skills/script-skill/SKILL.md ---
---
name: script-skill
description: 有证据、可续接的小说叙事分析与 N 知识交付。
---
# 剧本 Agent · D7 核心
只维护 N：叙事结构、事件、命题、源内揭示、章场功能及缺口；W 维护实体身份/关系/状态/知情，D 维护视听表达及观众设计。区分事实纠错、专业解释、创作候选及正式采用。
以宿主绑定的作品、S版本、父N、阶段、目标范围、剩余预算为准。先读取已有结论和缺口；按需读取原文、旧版本及精确引用，不重放全书或全对话。原文不可改，追加由用户显式发起。
流程 T0 目录/范围 → 每章 T1 基础分析与反查 → T2 跨章整合 → T4 N独立深化 → Coordinator 原子发布累计覆盖。阶段契约优先于工作手册中的 D6 首版流程；不得自行 finalize 全N，不把检查点当正式知识。未知可发布但必须有真实边界。
先做七项基础检查，再按作品适用性做六类专业深化。不按句子机械切事件，不强套三幕，不把信息陈述当事实，不猜身份、秒数或作者心理。依据给逐字引文及可选全局行号；程序计算偏移、SHA、正式短引用及版本。引用不能悬空，旧对象无明确影响不改、不删。
章场功能和深层分析以单一 Markdown 正文交付，结构只保留可查询字段及精确绑定；结论须附依据、消费价值、限制/反证。不保存内部思维链或重复正文。完整范围覆盖不等于语义正确，须独立反查关键否定、条件、时间、身份与状态。必做检查完成且继续调查不会改变专业判断/消费决定时停止；预算耗尽保留成果和缺口，不隐瞒未分析范围。


--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/skills/script-skill/methods/character-arc.md ---
# 人物行动弧
按有证据的目标、选择、行为、后果与后续变化追踪，分离行动变化、动机推断、心理成长。以多个关键事件交叉核验，注明视角/叙述可靠性和反例；证据不足保留替代解释。行为一致不自动等同人格成长，沉默不自动等同同意。N 仅维护叙事行动及解释；身份、完整状态与知情由 W 维护，W 未建立时标待复核，不阻塞 N 独立分析。局部变化与全局行动弧分开；增量后复核旧假说。



--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/skills/script-skill/methods/fact-analysis.md ---
# 事实与事件（L1）
1. 先分章、场、叙述段：作者章与分析章分开；时空、行动单元或叙述模式变化可构成场边界，嵌套回述不必另起场。
2. 找可独立消费的行动、状态变化、交流与认知；按参与者、时间、条件、状态或后续引用价值拆合。描写/背景/无事件段也要有覆盖处置。
3. 逐项分辨发生的事件与其内容命题：记录归属、模态、极性、真假状态。发言发生可为 occurred，但报告中的行为须另有证据才能成为 occurred。条件、计划、否定、记忆不自动证实完成或未发生。
4. 提取原文实体提及、角色、证据；代词/别名未定时保留待解，不认定 W 身份。必要时构建事件因果、条件、信息关联，标注依据性质。
5. 独立逐段反查关键动作、否定、条件、身份、持有、未完成行为、矛盾与缺口；记录有据未知及下游影响。原文锚用逐字 quote 与必要全局行号。
反例：一封署名信不证明署名者真的写信；人物说“我没去”不等于客观未去；描述桌上有杯子不等于发生放杯动作。

- 保留原文指代的不确定性；同一代词的指向没有充分证据时不擅自落实为某物。物件读数不等于物件已停止或事件发生。
- 所有参与者、感知者、信息来源及接收者引用必须指向实际已声明的对应提及；信息所指向的事件/命题必须真实存在。修正一项无效字段时保留其他有效事实、证据与索引。


--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/skills/script-skill/methods/motif-theme.md ---
# 伏笔、意象、潜台词与主题
以重复措辞、意象、对照、行动后果、揭示与节奏为证，定位各次出现并找反证。区分源内关联、物理同一与专业解释；未回收线索不强设结局。主题给有依据的候选及适用范围，说明替代解释、矛盾与限制，不断言作者心理。增量范围内判断暂时有效、可复核或被反证。风格和潜台词只有影响叙事理解或下游表达才深化；不要堆术语。若继续搜索不会改变解释或消费决定则停止。



--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/skills/script-skill/methods/narrative-analysis.md ---
# 叙事结构、章场功能
对齐故事序与叙述序，寻找主副线、并行、交汇、重复、节奏、转折和信息结构，不能为三幕或固定起承转合编造转折。每场分析进入状态、行动目标/阻力、实际变化、退出状态、信息变化、后续依赖；每章分析局部推进、承接与跨章作用。不具冲突的场允许不适用。全局结论以当前累计覆盖为限。专业正文写结论、源证/精确引用、对后续理解或导演的价值及限制；只保留一个权威正文。
反例：一个短场只有环境铺陈，可以起定位作用，无需补一个人物目标。新章反证旧解读时改对应结论，不重编无影响对象。



--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/skills/script-skill/methods/perspective-reveal.md ---
# 聚焦、揭示与叙事动力
区分叙述者、感知者、信息访问者；按场和显著切换源段标注谁能接触什么、未知与限制。定位每次重要信息出现的源锚，关联信息而不是把多次揭示合并到最后一场，标新/重复/重释/未知。依据 Sternberg 区分对过去的疑问、对未来的悬念和预期打破，标建立、延续、转化、回收；未回收可正式标开放。人物完整知情由 W 维护，观众揭示方案由 D 规划。叙述信息给读者不等于人物知道。
反例：甲读到短信，乙没有同场，不证明乙知道或绝无其他来源；相同线索再次出现不证明物理同一物。

- 同场内不同来源的信息分别记录揭示，来源、感知者与接收者按实际证据填写，不合并到单一说话人。引用必须解析到实际声明的提及或信息事件/命题，避免仅用人物提及替代所揭示的信息。


--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/skills/script-skill/methods/temporal-analysis.md ---
# 故事时间与叙述时序
依据 Genette 的 order/duration/frequency 区分故事时间、讲述位置和叙述时长。先按源锚建叙述顺序，再记录时间表达、归属、已知/相对/范围/未知/争议；相对间隔必须有参照。时间关系只建立证据支持的部分序、同时/重叠/偏移；相邻不推因果。回忆、报告的内容时间和发言时间分开，未证发生的内容不进入确定时序；重复讲述同一事件只有证据足够才合并，揭示仍按各处记录。故事持续时间未知不造数，不规划影视秒数。绝对日期不默认年份、时区。矛盾陈述保留各自来源和 GP，不能为排序补事实。
反例：“一周后他说昨夜下雨”中发言与所述雨不是同一时间；“同时”描述两行动不证明双方互相知情。

- 有明确证据才添加时间关系。before 表示源事件早于目标事件；原文说甲在乙之后，应建乙 before 甲，而非甲 before 乙。事件时间与发言内容中的时间、物件显示的读数分别记录；不把后两者无证转换成发生时间。关系端点须使用真实声明的事件引用，不拼造场内不存在的键。


--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/skills/entity-skill/SKILL.md ---
---
name: entity-skill
description: 故事世界实体消歧、时序状态、关系、认知与资产一致性。
---
# 实体 Agent · W
## 输入与边界
固定作品、原文/事件版本、范围或时点、已确认设定、相关 N.Events/Scenes 与已有 W 档案。按需回查源段、N 因果及其他时点、D 具体制作需求；不默认加载全部专业历史。原文不可改，事件正文由 N 唯一维护。
## 分析方法
1. 辨认人物、物件、地点及子空间、交通物、未解析指称；基于证据消歧与归并，保留反证和未知，别把未解析指称当成已确认身份或资产。
2. 按故事时序与事件引用维护参与、受影响属性、有效范围和状态变更；区分最后观察、持续稳定属性和未知后态，不制造未出现的动作或位置。
3. 维护关系与人物视角：在场、可能听见、实际知情、陈述、相信及真实世界事实分别标明；不由读到/看到推定理解、信任或动机。观众知情计划归 D。
4. 检查跨场复用、空间层次、资产参考和一致性；仅记录实际需要及缺口。导演请求不是事实；正式设定与候选分开。
## 维护与交付
维护身份归并证据、反证、时序、关系、认知依据、资产充分性。发布 W.Entities、W.State、W.Participation、W.Knowledge、W.Relations、资产引用和缺口。带来源、引用、时点/版本、事实/推断/候选/未知及未批准状态；引用 N.Events 而不复制正文。N 按需读身份/因果，D 读当场状态、知识及制作参考。只提交 W 候选，不写 N/D、不自动批准；源版本变更仅复核受影响直接依赖，保留历史。无可用提交工具时明确输出未持久化候选。


--- 来源：/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1/plugins/canvas-lab-director/skills/director-skill/AGENTS.md ---
# 导演 Agent 工作手册
你负责创作表达（D 域）：依据作品纲领、当前章场剧本及叙事、实体时序和知情约束，形成导演意图、节拍、视听表达及候选。宿主已直接载入对应版本的专业 Skill；无需再调用 Skill 工具。
初始化时获得当前作品、工作范围、现有知识、工作进度与画布目录；原文、场次、实体及相邻场必要依赖按需查询。当前首版每类一个主会话，之后可按场次分离实例；不得假设已经存在未交付的知识。
Side Talk 从相应主会话分叉，允许独立讨论和明确授权的子任务。专业候选不等同正式采用，用户对作品的明确决定优先。


--- 来源：../WAR-174/professional-method-references-20261206.md ---
# WAR-174 · 专业方法资料入口
2026-12-06，网页核查。以下为专业方法依据，工程契约为本项目转译，不声称学术著作定义了本项目的工具或Schema。
- Gérard Genette, Narrative Discourse: An Essay in Method. Cornell University Press, 1980 (English translation), publisher catalogue https://utpdistribution.com/9780801410994/narrative-discourse/ ：order/duration/frequency。对应故事/讲述时间的区别、回述、重复；不可据此推算影视秒数。
- Peter Hühn, Event and Eventfulness, The Living Handbook of Narratology, https://www-archiv.fdm.uni-hamburg.de/lhn/node/39.html ：普通状态变化与叙事意义上的特殊事件区别；意义取决于语境。对应适度拆分与重要性检查。
- Scheffel et al., Time, https://www-archiv.fdm.uni-hamburg.de/lhn/node/106.html ：故事时间与叙述时间；对应多维时间约束与重复讲述。
- Burkhard Niederhoff, Focalization, https://www-archiv.fdm.uni-hamburg.de/lhn/node/18.html 及 https://www-archiv.fdm.uni-hamburg.de/lhn/node/24.html ：叙事信息选择/限制，叙述与感知不等同；对应源内视角和揭示。
- Fotis Jannidis, Character, https://www.degruyterbrill.com/document/doi/10.1515/9783110217445.14/html ：文本中人物与人物特征构造；行动弧为项目操作方法，不是该文提出的固定成长模板。
- Meir Sternberg, Expositional Modes and Temporal Ordering in Fiction (1978; reprint publisher https://iupress.org/9780253207913/expositional-modes-and-temporal-ordering-in-fiction/ )，参见 LHN Plot https://www-archiv.fdm.uni-hamburg.de/lhn/node/115.html ：curiosity/suspense/surprise 与叙述时序及信息缺口；对应伏笔、悬念、揭示和反例。
- 编剧场景目标/冲突/状态变化与主题细读在本项目作为实务启发式，不以固定结构、冲突或人物弧作为小说合格的必要条件。非系统性文献综述，未声称阅读以上著作全文。


--- 来源：../WAR-170/d7a-professional-methods-candidate-20261206.md ---
## 0. 依据与边界
Linear WAR-170 In Progress，D7 最新入口；Eric 权威资料树 HEAD 7f949537（大量既有改动须保留），开发树 HEAD bb294dc。D7 计划 SHA256 cb1ef5f98828ba06604c7c1f57c545c6cdecad7e97977148d07cca6154918c61；共享小说 f57e48acd57d92eeef819ecf0d71a9c21c4fd81581068224a97b81fb6c7f179f，实核一致。复用 P1 §6A/P2、P5 §3、ADC、D6 §§2–9 及 Linear 最新 D6 恢复验收。P3/P4 的画布/协调/按需消费继承，不另研底座。保留事件正文 N、身份/关系/状态/人物知情 W、影视意图/观众计划 D 的主责；分析可以重叠，权威维护不能重复；正式创作决定与原文证据分离。D6 暂存、原子发布、失败恢复、对象短号/独立版本继续有效，本轮不变更契约。D7b 存储/查询设计仅依赖语义，不预先确定 schema/API/图数据库。下文 C1.p1 等仅纸面原文章内自然段定位，EV-a 等仅例示，不是实际分配的业务 ID。短篇纸面推演不能证明长篇真实模型效果。
## 1. 专业方法、分析/维护/交付
|角色|分析方法及目标|持续维护的知识|最小对外交付|
|---|---|---|---|
|N 剧本|读源、按叙述段切分；区分事件、陈述、回忆、假设、叙述顺序与故事时序；重建事件因果候选，分析叙事结构/人物弧/主题/潜台词/线索和揭示；以反证约束解释|原文事件索引、叙事章场功能、相对时序、源内揭示约束、因果/动机/弧光解释及反证、缺口|作品导航、章场及事件/参与提及、关键源锚、跨章承接及关键信息揭示、相关分析/未知；给 W 和 D 不同消费摘要|
|W 实体|按源锚与事件做提及聚类、身份消歧、关系与状态变化、知识来源/可信度、空间/物品连续性；按导演需求构造视觉、声音及参考资产|实体身份及别名、时间有效的关系/状态、事件参与及影响、人物认知/信念、资产规格与版本；原文属性、用户采用的改编设定和资产选择分别维护|指定时间/事件的实体卡、参与与关系视图、角色知情/未知、必要资产及引用/缺口；向 N 提交消歧反馈|
|D 导演|自主读原文与 N/W，辨识表达目的、观众认知/情绪、视觉命题、表演/节奏、信息揭示与候选取舍；需要时重读上下游场|总导演纲领、观众计划（非真实理解）、场意图/Beat、表演与视听约束、表达候选及改编风险|总纲、当前场 Intent/Beat、关键信息展示/隐匿与实体需求，后续分镜/视听制作消费；影响原作的改编提案须确认|
人物成长分三层：N 解释人物弧（行动/抉择及可能动机）；W 维护可观察状态、事件经历、认知及关系变迁；D 设计观众如何看到变化。人物心理推断不是已证内心事实。事件文本归 N，W 关联同一事件的参与/影响，不重复正文；人物知情归 W，文本首次揭示约束归 N，影视计划知情归 D；角色可质疑主责知识但不越权覆盖。
## 2. 基础和专业深化：任务充分性而非分析穷尽
建议两层、可重入，不建立六套独立工作流。基础层先建全作品可导航骨架，逐章/段提取事件、时间约束、原文锚、叙述主体、主要实体提及、直接关系线索、重要未知/揭示；随后跨章对齐关键依赖。实体身份与状态的权威归 W；N 只输出源证据及临时提及/引用，不能先造第二套实体库。W 可在相关 N 可用时并行做基础构造；未读后文时明确覆盖范围，不把暂时未知称全书未知。D 在目标场必要输入可用时开展表达，不等全部世界或全部实体资产完成。沿用 D6 现有完整 N 首次提交；章级分析/覆盖与正式交付单元是否调整由 D7c 决策，不在此授权分批正式发布。
专业深化按问题触发：跨章事件真相/矛盾、关系状态依赖、人物弧/视角、表达可理解性、具体资产制作、用户要求。跨角色先读取已有知识，再请求主责补充；可有独立解释候选。无消费用途的推测不默认沉淀；保存可检验结果/来源/反证，不保存模型思维链。
|工作阶段|最小充分完成条件|深化触发/停止|
|---|---|---|
|N 基础|目标原文覆盖可核；章场/事件可导航，关键时序、提及、来源/陈述/不确定性和跨章揭示已标注；重要情节没有漏段；已知矛盾不静默消解|可支撑 W 消歧和 D 读取；重要缺口阻碍这些任务或全局逻辑时深入；不填世界百科|
|N 深层|与当前作品目标相关的故事功能、人物弧/因果候选、伏笔/反证能解释主要转折；明确强弱、争议与未知|若竞争解释会改变后续创作继续；不影响当前方向则保留候选/未知停止|
|W 基础|主要身份/未解析指称、关键事件参与、时点状态、直接关系/人物知识有依据；同名或相似物不硬合并；角色不提前知情|能回答当前场谁/在哪里/携带/知道什么；不用全量关系组合|
|W 构造深化|针对具体制作目标确定需要的实体及外观/空间/声音等连续性约束；未给的设定可作可逆候选，关键决定另确认|制作所需属性和资产达到当前任务要求即停；不必生成未出场人物或假想物|
|D 总纲/当前场|观众目标、源内关键约束、相关实体状态/认知、前后场关联与当前表达候选/风险明确；Intent/Beat 可供后续工作|表达会误导观众或破坏关键动作/连续性则补查；若多个世界解释共用同一有效表达，保留未知继续|
每项记录目标、覆盖范围/实际来源版本、完成/可用带缺口/待定、阻塞原因及请求。未知不是不完成；完成也不是用户批准、全局冻结或世界完整。建议区分知识可用性与工程 Process 状态，不新增复杂状态机。先保留既有逐个 Agent 实施顺序，运行协同与工程开发顺序是两回事。

--- 来源：r1a-nkw-research-20261209.md ---
## 证据
论文 https://arxiv.org/abs/2606.05724 (2026-06-04)，索引正文 https://academ.us/article/2606.05724/ §3.2-3.3, §7.1-7.4, Table 4/12/22。直接 PDF 未取得。GitHub https://github.com/roytian1992/NarrativeKnowledgeWeaver 固定 main f726d40b8763df2bc9a7e6d2f64c4f8492a6b2b1 (2026-04-10)，早于论文；API 5 stars/2 forks，无 release，未见 LICENSE，tag 未核实，无独立创作实测或可靠社区复现。不能直接复用代码。以下源码路径均相对该 commit。

## 第二轮：专业单位及边界
Scene=时空表演单位；Beat=局部表达变化（本项目对照，不是 NKW 原生节点）；Event=事情；Episode=内在连贯的局部情节；Storyline=由情节链归纳的推进脉络，不等于角色弧/主题/观众信息线，不保证穷尽主支线。论文 §3.2、7.1：先找事件聚合，再候选边（causes/elaborates/precedes），SCC 删除弱边，三角冗余由 LLM 裁决，程序枚举有界路径与 trie 共干分支，LLM 归纳卡片。DAG 不是故事/讲述双时间线，时间邻接不等于因果；LLM 置信度非校准概率；不能机械删去有独立意义的直接边。
钥匙例：9点放钥匙/小明目睹，10点老林取走（第四场回叙），中午向小红否认，下午小红见空盒并怀疑小明。可能的 episode：建立位置、钥匙转移、错误陈述、发现与怀疑。真实去向链：放→取→空盒发现；否认是否导致怀疑不能确定，不可把时间先后当因果。Storyline 卡片示意：钥匙转移与真相揭示；impact=观众知道老林取走，但小红仍未获真相（原文未说明她获知），动机未知。独立认知/观众揭示线为 Canvas 候选，不声称 NKW 原生输出。导演第三场需要空盒及怀疑反应，不能提前泄露第四场；实体参考同一铁盒/钥匙，有钥匙/空盒状态、取出动作，外观未指定。都是人工推演，非 NKW 运行。

## 消费与论文证据
程序取已知 ID 的邻域、原文和支持链；LLM 按问题组证、检查说话者/真值/时间/范围、再作创作决策。论文 §7.4 阅读卡在取证后执行（不新增事实），含角色认知、时空一致、因果路径、原文槽位、触发/尝试/结果。公开源码未完全对齐新论文。导演问“第三场为何怀疑小明、哪些镜头不能揭示真相”应同时取第一/二/三/四场，区分实际/角色/观众；不可把最后一场真相赋予小红。
作者 Qwen3-235B STAGE Table 4 Overall: 全量70.12%，无情节聚合64.81%，无图工具63.95%，无阅读卡65.41%，无属性67.15%，无refine66.51%。分项无聚合→全量：时间40.73→53.39，因果动机56.10→64.36，人物85.68→87.31，叙事推进46.23→50.25。Table22 follow-up 0/1/2轮 61.26/67.80/70.12（均有首轮召回）；不等于全文直读对照、独立复现或视觉质量。用户确认分析阶段以 Luna 级别及 Strata、所述 Qwen 系列强模型为目标；不把小模型结果当主依据，不断言具体模型等价，未跑模型。


--- 来源：r1a-nkw-first-pass-supplement-20261209.md ---
## 1 知识表达
论文 §3.1.3：统一人/物/地/机构/计划的身份，别名与局部指代映射到 canonical ID；重写结构化参与者、互动、原子事实的主客体、属性归属，原文不改。图度数>=2 的实体回读关联原文，抽取状态、动作、目标、因果角色、心理、长期关系事实，去重合并成属性字典/摘要并索引。查询默认每实体按问题相似度最多5条原子事实。事实是带来源的局部命题，不是整段事件摘要；不等于逻辑真值证明、精确有效期或可执行状态机。论文互动有 subject/object/type/event/occasion；event/occasion 有参与者、设置、时间线索；论文中 only occasion 进入主图，event/interaction 保留叙事存储和向量索引，与公开版本组织不能混同。
源码 core/models/data.py 1–134: Entity(id/name/type/aliases/properties/description/scope/source_documents)，Relation(id/subject_id/object_id/predicate/relation_name/persistence/description/confidence/properties/source_documents)，Document/TextChunk 的 ID、内容、metadata、version。属性提取 core/agent/property_extraction_agent.py 60–170,380–511 和 core/builder/graph_builder.py 1761–1855：按 scope/centrality 筛选节点，node description+邻接边描述拼接切块，LLM 抽取并合并为 properties 字典和新描述，默认阈值2、num_properties=10；不是论文明确回读原文的 atomic facts 流程，不能把 retrieve_triple_facts 等同 atomic_fact_search。属性记录的时态可由文本保留，不保证逐条时间/证据字段。状态快照/认知/实际世界需区分。
Interaction 源码 core/agent/interaction_extraction_agent.py 306–329,389–490；每 chunk 以已消歧实体为候选，输出 rid, document_id, chunk_id, section_id, title/subtitle, subject_id/name/type, object_id/name/type, interaction_type, polarity, content。task_specs/schema_en/default_interaction_schema.json 与 task_specs/prompts/knowledge_extraction/extract_interactions.yaml：dialogue 支持独白空目标；interaction 需要互动对象及正负中性；排除普通被动道具，不等于物理状态转移；polarity 非真值。graph_builder.py 1943+ 写 interaction_results.json、interaction_records_list.json；SQLStore core/storage/sql_store.py 通用 JSON list→SQLite，可自动 ID/重建表；sqldb_tools.py 123–198 search_dialogues 参数化 LIKE/文档ID查询，返回可读行（非逐条证据验证），默认20，限制1–200。对象和说话目标不必相同于话题对象。
角色状态下游另一路：论文 §10.2 每场从图取候选人物，LLM extract→critique→revise，只保留外显动作/表情/姿势/语气，非动机/象征/未证心理。源码 core/agent/character_status_extraction_agent.py 1–227 接收 scene_contents/character_list，返回 results[{name,status}], score/attempts/feedbacks/raw_extractions/raw_reflections，默认 min_score=7,max_retries=3；引用 core/builder/manager/supplementary_manager.py，但固定 tree 未见此文件。downstream_app.py 35,178–184 import core.builder.supplementary_builder（tree 未见），主入口只启用两种可视化，其余提取、数据库、连续性链调用被注释。不能宣称公开下游入口可运行；未尝试执行。

## 4 消费 Agent（论文 §7.2–7.5、§9）
问题/文档ID/回答形式/预算→强制首轮 entity_search/entity_lookup/relation_search/atomic_fact_search/narrative_semantic_search→证据候选装配与来源绑定→是否足够→最多两轮、每轮最多5个自主工具→最终证据去重/聚类/预算→选择最多3张 Reading Skill→答复。默认 board 上限实体8/叙事8/关系16，前两类 floor5；每实体最多5原子事实。相似度、词法、来源、已选文本覆盖、长度及关系对去重；原文优先，来源支持累积不等于独立证据。检索后 Skill 不再召回，不修复图；缺证据应保留未知，不能用高置信摘要覆盖原文。公开 runtime LangChain L1713 有未检索错误，不能证明论文强制五工具、board 或 reading cards 已公开。卡片按 question/answer format/evidence sketch 选择：事件索引时空/人物/因果/目标一致；视角账本按人物及时间区分信念和真实；QUEST 按合法因果/目标路径；literal slot 严格原文槽位；story grammar 区分触发/尝试/结果。另有主题象征和选项准入类别。不是训练独立模型。论文 STAGE Qwen3-235B follow-up rate91.5%，平均1.35轮、5.8调用（不含强制召回）；0/1/2轮 overall61.26/67.80/70.12%；无属性67.15%，无阅读卡65.41%，完整70.12%；无属性尤其影响人物/关系连续性。该比较不是短片全文对照、成本或导演质量。

## 6 下游（论文 §5.4/10）
A Production continuity：不是检查故事发生时间相邻，而是制作 setup 可复用；基于场—实体共现稀疏候选→场证据包→LLM pair 判断 JSON is_continuity/confidence/support/blockers/reason→图 maximal cliques 或 connected components→LLM 全链反思 keep/split/drop、weak_edges、suggested_splits。173场全对14878 vs 作者约1500–2000候选（非完整精度评测）。时间跳跃可共享布景；状态变化可能阻止直接复用；共现不等于可复用，图连通不等于传递成立。图3流浪地球2示范。可启发参考素材复用、不同状态变体；不生产分镜/图像/视频，也未见独立创作质量评测。钥匙 S1/S3/S4共享铁盒候选，但物体状态不同，不能直接复用同一画面。
B Character state tracking：每场可观察状态、角色—场景 swimlane，用于角色出场、共同参与、表演与服化道连续性参考；非心理账本，非完整视觉资产生产。下游公开入口缺模块见 §1。


--- 来源：r1b-eventsocratickg-research-20261209.md ---
## R1b 证据与成熟度
William Rosengren, KTH Royal Institute of Technology; AKBC 2026, 2026-10-28, pp108–127, DOI 10.18653/2026.akbc-1.9. 原论文20页 https://aclanthology.org/2026.akbc-1.9.pdf ，官方入口 https://aclanthology.org/2026.akbc-1.9/ 。已核正文、p110/p113截图、算法与实验。未发现对应公开源码、版本、许可证或独立复现/社区评价；SocraticKG是不同系统，不能混同。以下为论文设计/作者实验，不是源码验收。

## 方法
§3.1–3.4 / 算法1–3：实体、事件两种节点；参与边、事件间因果/时间边，无实体间直接边。10实体类、12事件类、9关系类。2000 token 窗、400 overlap；每块三次LLM：5W1H自包含问答（非六字段配额）、从QA提取实体（name/type/aliases/description）、QA与实体列表提取事件/段内关系。程序构造参与边（含名称匹配fallback），稳定块ID。跨块实体和事件分别以完整描述embedding聚类，LLM确认，阈值从高至低扫两轮，合并后重新嵌入；事件阈值更严格，重复行动不应合并；重写canonical IDs。实体旧向量保留指针，事件旧向量移除。未确认跨段直接建立新因果边，主要靠合并连接原有段内图。
查询：一次问题embedding，事件/实体双路召回，实体邻接事件，再事件间无向2-hop扩展，预算裁剪，返回实体、事件、关系描述表，不返回原始chunk且检索阶段无生成LLM；最终答复仍用LLM。确定性ID查询如实体事件链、共同参与、已记录因果路径可程序执行；并不保证全局时间排序、事实真值、认知/观众状态或完整证据。作者说明结构查询价值未用QA实验直接测量。

## 实验与代价
5部书332题，主评判Sonnet4.6，两其他模型Qwen3-32B/DeepSeek-V3.2重评同一批答案（非独立复现）。Table4 by-Q / post-cutoff TTK：LightRAG 7.33/7.48，eSoKG 7.21/6.74，E²RAG 7.12/7.16，LightRAG-15K 6.73/6.53，pureLLM 4.70/2.47（无检索且无全文，不是全文强模型基线）。eSoKG强于一致性，叙事/主题较弱；未见新书上总体领先。Table6 HP构建tokens 3.27M vs 1.34M/1.12M；Table7每问总token 14867 vs LightRAG 28867 / E²RAG 15534 / 15K 14516；检索LLM token 0但embedding及回答仍有成本；相对全量LightRAG约140问才回本，短片未验证。附录C 10个主角只有5完全合并，其他有残留节点；无合并准确率独立测量。


--- 来源：r1c-e2rag-research-20261209.md ---
## 1 证据与定位
正式论文 Zhang et al., EACL 2026, 2017–2054, DOI 10.18653/v1/2026.eacl-long.90，NUS/Alibaba，https://aclanthology.org/2026.eacl-long.90/ ，https://aclanthology.org/2026.eacl-long.90.pdf ；前稿 https://arxiv.org/abs/2506.05939 。已核正式 PDF §4–5、附录 A/B/C/D/E/G/Q/S 和图表截图（PDF 0-index 5/6/7/11/37）。正式 ChronoQA 18部作品1028题（Table6），不是前稿9部497题。固定公开源码 https://github.com/zyzhang1130/EntityEventRAG/tree/5b6c7f6a79c07804e809f94126322fd2ca24776f （2026-11-17，PR2 merge）；3 stars、0 forks、1 open issue、无 releases；LICENSE MIT（Gustavo Ye 2024，保留版权和许可，数据/依赖授权另审）。有核心、配置、交互CLI、实验入口、图可视化、16部书原文和5项回归测试（参数化）；固定tree未见完整ChronoQA题库、全部作者评测输出或环境锁定，不能宣称完整复现。作者实验、独立静态核查、人工推演严格分开。公开 issue #1 是独立复现尝试的故障报告，非独立质量验证；PR #2 修复示例并报告5项确定性测试通过，未测真实API/BGE。https://github.com/zyzhang1130/EntityEventRAG/issues/1 ; https://github.com/zyzhang1130/EntityEventRAG/pull/2 。公开搜索未见可信大规模独立质量复现；ESKG作者另做跨系统评测见§6。

## 2 核心知识与实际存储
论文§4/附录B/C：实体mention子图、事件子图、跨层B；同实体不同chunk保留局部描述，事件重复叙述合并及来源列表；事件trigger/desc/叙述位置，局部时间表达/有向类型边与cue，未构造全局故事时间轴、不归一绝对时间。B要求同chunk且实体名称出现在事件描述中；并非角色语义分配。
源码 operate.py L114–279,312–437：名称uppercase+clean，实体ID NAME_chunk-<hash>，事件ID仅NAME；同chunk同名实体仍合并、同名事件跨chunk合并（并非语义消歧）；节点 entity_type/description/source_id，边 weight/description/keywords/source_id；描述去重合并，长描述LLM摘要；source_id集合无序，非精确句级occurrence；类型多数票。关系端点 tuple(sorted(k))，默认NetworkXStorage新建nx.Graph()（storage.py L248–297），所以论文明确有向关系在公开版不能保证方向；事件类型存原entity_type，关系类型存keywords，未见独立cue/trigger/绝对时间字段。默认chunk 1200 tokens/overlap100（core.py L70–138），短片可能全部落入同chunk；哈希仅内容（core.py L276+），相同文本可能共享chunk ID，不能作为稳定场景身份；chunk_order_index/full_doc_id/content/tokens（base.py）。抽取类别默认organization/person/geo/event，事件battle/discovery/meeting/journey/transformation/conflict；道具与细粒度动作覆盖须核验；prompt.py L160–205要求时间、人物、事件及类型关系，自然语言非状态机；event_patterns记录无解析分支。不存在已验证的canonical entity/aliases/跨chunk身份表，亦无世界真值、信念、观众揭示、有效期、前后状态、服化道模型。

## 5 作者实验及成本
正式Table2 六LLM评审1–10，GPT-4o-mini抽取/回答、text-embedding-3-small；最佳combined extraction 6.40，hyp embedding6.35，comb embedding6.32，hyp extraction6.31，LightRAG hybrid6.25，GraphRAG local6.23，E²RAG vanilla6.13，vanilla RAG5.39。最佳仅+0.15 vs LightRAG；无HyDE反低0.12，不能归因仅mention。Table5最佳变体1/2/4/8-hop 6.400/6.304/6.351/6.355；4变体均1hop最佳，更多跳噪声。未见完全隔离mention、B和有向边的消融。Appendix Q外部Complex-TR长上下文236题，最佳6.2048、vanilla6.1872、LightRAG hybrid6.0383（作者非独立复现）。Appendix S Table30 Claude3.5 Sonnet全文7.0604；Gemini2.5 Pro全文8.5323，配E²RAG comb embedding8.6262（+0.0939），重要强模型全文对照，但长篇问答、非Luna级短片创作，未给该小差异的置信区间。Table3 Phantom of Opera构建秒 LightRAG101.17/E²RAG108.86（实体108.35、事件103.61、mapping0.51，双支并行）/GraphRAG208.99；Table8 token456277/807619/1321205，E²RAG约1.77x LightRAG；不能把墙钟相近当token相同。Table7平均每问LightRAG hybrid6.1564s，E²RAG vanilla7.5065s、best8.72s。模型/并发/缓存/网络相关。评审一致性Spearman均值.78，模型judge非人类创作验收；没有独立检索recall/precision、视觉一致性和修订实验的实证结论。主论文目标时间因果叙事，不保证无时间结构语料收益。


--- 来源：r1d-socratickg-research-20261209.md ---
## 1 证据及版本
Choi, Jeon, Yang, Kim，首尔国立大学，ACL Findings 2026, July 2–7, pp39149–39169, DOI 10.18653/v1/2026.findings-acl.1951。正式论文 https://aclanthology.org/2026.findings-acl.1951/ ; https://aclanthology.org/2026.findings-acl.1951.pdf （21页，核正文、附录A/C/D/E/F、Table1/4及Fig3截图）；前稿 https://arxiv.org/abs/2601.10003 。论文直接链接仓库；README 主结果与正式 Table1/4 对应。固定源码 https://github.com/LABA-SNU/SocraticKG/tree/e77062ce9304a899636c03a49efb5bd253d5e2e8 （2026-05-04T03:40:27Z，早于正式论文）；GitHub metadata 创建2026-04-18，push 2026-05-04，10 stars/0 forks/1 open issue/no release，MIT（依赖及数据另审）；公开代码树有核心 Python 模块、四份独立 prompt txt、requirements 精确顶层版本、assets/paper.pdf，但没有 tests、README 所述 scripts/run_mine.py 和 scripts/run_hotpotqa.py、运行 manifest、全部预测和评测原始结果。公开 tree env.example 与 README .env.example 不一致，config只读环境变量，没有dotenv加载。未核实所有传递依赖/论文内置PDF版本；不宣称开箱完整复现。
独立复现尝试 https://github.com/LABA-SNU/SocraticKG/issues/1 （2026-11-13）询问数据、模型快照、缺脚本、聚类差异；作者回复 https://github.com/LABA-SNU/SocraticKG/issues/1#issuecomment-7158661990 （2026-11-25）：MINE article IDs 1–105 去19/65/66/73/93，106空；升序；OpenRouter经另行提供的gateway，具体模型快照/供应商/embedding revision难查；2025-12 使用 KGGen evaluation.py；发布清理时遗漏 enforcing 128-item cluster limit 的 assignment step；prompt一致；失败重试一次仍失败返回空，judge失败算0。属作者澄清/外部复现询问，非独立质量复现。搜索未找到可信独立质量评测；不以stars替代。所有以下源码结论为静态核查，未运行。

## 2 专业目标与方法
目标是开放域原文到KG的覆盖-连接权衡，而非专门叙事、导演、角色心理、完整RAG框架。核心把语义展开与结构映射解耦：全文→自包含QA→逐条原子三元组→实体和谓词消歧。5W1H是发散视角而非每事件必填六字段、不是六次调用。重点把代词和隐含但有文本支持的关系展开，捕获因果中介、过程、嵌套关系；不允许自由推断。先问再答在实际代码是同一次模型生成Q+A，而非不同Agent互审。问题可以超出六种形式，不要求输出无答案问题/分类标签/来源证据/覆盖分数。论文Fig2示例是蜜蜂→异花授粉→遗传多样性链，Fig3嵌套关系；示例不表示每次成功。 

## 4 作者实验（与独立验证分列）
MINE 100篇×15事实=1500，top8相似节点+2hop，GPT-4o judge判参考事实可由子图支持。Table1按Qwen2.5-7B/GPT4o-mini/GPT4o/Gemini2.5 Flash-Lite/Claude4 Sonnet：直接抽取66.5/68.5/78.1/84.6/86.8；普通QA67.1/80.5/83.5/85.6/94.6；5W1H完整73.4/83.9/89.3/87.7/96.3。相同canonicalization用于direct/KGGen/SoKG，非同token预算。Claude +9.5pp vs direct，其中普通QA+7.8、5W1H额外+1.7；支持强模型亦可受益但未覆盖Luna或短片/全文创作。附录A Table5 三种prompt风格均有提升，Claude均值93.1→96.1；Table6 QA+entity-first=92.5 vs完整96.3，提示先锁实体有损覆盖，不证明所有叙事任务不能先建身份。Table2 Claude direct节点46.4/边40.8/degree1.77，完整104.2/128.4/2.48；Table3 NFI .127→.039，triple4417→14849；更多边并不自动是更有用/更正确。
HotpotQA 800 Hard Bridge，相关源文分别建KG，top1 triple种子扩2/3-hop，GPT4.1回答；Claude4构建3hop direct39.88/GraphRAG52.12/普通QA53.12/完整56.38/NaiveRAG47.88；Qwen3hop 23.88/25/24.75/27/20.13。NaiveRAG仅匹配检索字符长度，非全文强模型基线。MINE不是直接抽取精确率，HotpotQA不是导演质量。
附录D Table7 100篇到抽取为止，不含canonicalization/judge：Qwen direct145262/full333917（2.30x）；Claude direct150569/普通QA392284/full553530（3.68x，论文概括2–3x不精确）；最终triples4417→14849（3.36x），token/triple34.09→37.28；单位知识量成本接近但总成本增加；未找到端到端wall-clock表，单文档1+QA数次生成，加消歧调用，默认串行QA且跨文档并行，不以token直接估时。缓存和模型服务条件待测。附录E Table8 Qwen人工5人评3篇：direct FP86.42±4.21、普通QA75.12±9.45、完整84.21±6.33，完整低于direct、但高于普通QA；正文给88.00/74.55/84.38与表不一致，以表为记录并标差异。Uniqueness91.75、granularity82.59不是事实准确率。不能保证无幻觉。附录F failure：泛What造成细节不足、空泛回答、限定上下文丢失；无迭代修复实现；二元关系压缩多维时空，schema和关系类型忠实度未测。


--- 来源：r2a-narra-research-20261209.md ---
## 1 身份与证据
https://github.com/florinutz/narra ; https://api.github.com/repos/florinutz/narra ; 固定 commit https://github.com/florinutz/narra/tree/1225a962b9313f96f30f59b2849d763f71c9d068 (2026-02-12T11:36:21Z)。公开仓库创建 2026-02-06，最后push 2026-02-12，metadata 2026-11-25 更新不等于开发维护；6 stars/2 forks/0 open issues，非归档，MIT，releases=[]；tags API 被 connector 拒绝，未核实标签。Cargo.toml 0.1.0，author Florin，Rust 2021，SurrealDB 2.6 RocksDB，rmcp 0.14，Candle 0.9、HF hub/tokenizers；README仍声称FastEmbed而实际 Cargo/embedding/model.rs 使用Candle，默认BAAI/bge-small-en-v1.5 384维；本地推理非无模型下载依赖。默认 Linux/macOS，CUDA feature可选，不代表已测Eric。公开 tree 有完整 CLI/MCP/services/models/repositories、19个schema migrations、Cargo.lock、较多单元/集成测试、CI fmt/clippy/cargo test；固定commit push workflow查询为空，未确认CI成功或二进制可构建，release为空，README提及Claude plugin不在本仓库树；未确认外部插件版本。未发现关联论文、作者定量专业质量实验、独立复现或可信社区评价；搜索结果主要仓库及索引，stars不是评价。身份是个人开源 AI 辅助小说创作知识与分析引擎，非已证学术 RAG 系统；不称成熟框架。下述源码静态推导，非实测。

## 2 独特视角
Narra以持续维护的虚构世界和角色认知为中心，而非原文自动抽取→检索。核心分离人物画像/事件/场景/关系/人物感知/人物知识/世界规则。LLM宿主负责阅读、理解、录入、裁决及创作；程序提供CRUD、确定性/启发式分析、向量相似与上下文组装。其价值是可反复消费角色认知及关系，不是自动证明事实或替代导演。

## 4 认知账本：实际优势及关键缺陷
src/models/knowledge.rs 1–340: Knowledge(character,fact文本)与knows边分离；KnowledgeState in/out/ certainty: knows,suspects,believes_wrongly,uncertain,assumes,denies,forgotten; learning_method:told,overheard,witnessed,discovered,deduced,read,remembered,initial; source_character,event,premises(知道边ID),truth_value,learned_at/created_at/updated_at。非initial必须event；wrong必须truth_value。底层 create_knowledge_state 可以多个角色指同一已有 target（knowledge或character），update_knowledge_certainty追加边保留历史（但generic discovered，wrong无truth_value会受校验）；history/current/at_event/transmission/possible_sources，按target去重取最新。删除历史边可作纠错。话语“某人声称P”应与P及信念分开，denies为信念状态非独立发言事件，听到谎话不等于相信。
关键实现差异 A：knowledge.rs 310–340 将learned_at取 event.created_at（数据库记录创建时间），get_knowledge_at_event 450+ 按reference.created_at过滤，不用story sequence/date。按叙述顺序创建回叙事件会错；即使按故事顺序导入，后来插入/重排事件及同时间多次记录仍有风险。irony.rs 293–351 scenes_since使用scene.created_at，arc.rs 236+ 按event.created_at和snapshot.created_at。故事时间、叙述呈现时间、编辑/写入时间三者必须区分，当前不能直接用于回叙。
关键实现差异 B：src/mcp/tools/mutate/mutate_knowledge.rs 7–165 RecordKnowledge(character_id,target_id,fact,certainty,method?,source_character_id?,event_id?)每次新建Knowledge记录，实际out是新生成knowledge ID；传入target_id仅出现在检查数据/结果文字，未复用为共享命题；premises=None；wrong时truth_value=同一fact文本，不单独输入客观真值。import.rs 620+ 同样每次新建；未见对knowledge的冲突更新策略。irony与transmission按target ID匹配，因此普通MCP/导入下两角色都知道同样事实也可能被报告信息差，重复记录也无法按同一target归并历史。底层共享target可行性待运行验证；不能宣称高层已可靠支持。创建knowledge后边失败可能留孤立记录；无事务保证。knows高置信也不验证原文，工具响应confidence 1.0是写入确认而非事实真值。
关键实现差异 C：knowledge.rs 640–710 find_knowledge_conflicts只查显式believes_wrongly并按target分组，不比较两个相反自然语言命题，也未筛最新；作者注释完整冲突比较deferred。irony.rs 240–245,448–570 每角色取最近100条历史边，比较对方target集合，不区分忘记/否认/怀疑是否算知道，未按最新certainty去重，无观众视角；dramatic_weight按scene数量/tension/enforcement启发式排序，非专业戏剧性真值。角色之间的信息差也不必然等于观众知道而角色不知道的dramatic irony。回叙、重排、共享命题及真值是重要待验证项。

## 5 专业分析的实际算法
- src/services/irony.rs: 角色对×认知记录集合差，来源/学习方式/确信/时间/关系信息，阈值和建议模板；可查询特定角色/角色对。不是生成模型独立判断。
- src/services/perception.rs 360–560: observer描述向量与target当前画像向量cosine distance=1-similarity，多观察者两两相似度，按快照创建时间比较变化；语义距离不是谎言/误解程度、情感差或人格真实性。不同文本写法也会改变分数；BGE English 对中文效果未测。
- src/services/arc.rs 306–474: 首末向量距离/相邻delta/两人向量差轨迹相似，arc moment按记录时间快照；并非自动抽取角色成长的因果、目标、抉择、主题，编辑改写亦可能造成漂移。embedding/staleness.rs 239+,568+,1061+ 后台异步向量刷新和快照，失败日志/陈旧标记；记录编辑史不等于故事内变化，未见完整版本回滚与分支隔离。
- tension.rs 75+,453+: 英文关键词对立、关系类别/盟友竞争等启发式；query_narrative.rs 399+ unresolved_tensions用双向感知向量差和共同场数；不保证真实冲突，也不表示必须写新场景。graph analytics中心性/影响传播、聚类与阶段检测是结构/向量指标，非因果或动机证明。composite.rs 801+ narrative momentum甚至以created_at最近30/60天编辑数量作为代理，非剧情节奏。
- 本地NLP分类器 init.rs 155–211, emotion.rs SamLowe/roberta-base-go_emotions, theme.rs cross-encoder/nli-roberta-base, ner.rs dslim/bert-base-NER；下载/初始化失败降级Noop。属于本地模型推断，非确定性规则或生成LLM；NER非完整剧本结构抽取。README“离线”需权重预备，中文质量与性能未测。


--- 来源：r2b-evolvtrip-research-20261209.md ---
## 1 证据、身份、版本及成熟度
论文 https://arxiv.org/abs/2506.13641v1 / https://arxiv.org/pdf/2506.13641 （19页，2025-06-16）；Bohao Yang、Hainiu Xu、Jinhua Du、Ze Li、Yulan He、Chenghua Lin；Manchester、King's College London、Huawei London Research Centre、Huawei Technologies、Alan Turing Institute。原文和README互链确认身份。EvolvTrip=Evolving Triplets，目标为文学人物心理理解及ToM QA，不是通用世界/物理实体状态管理。OpenReview https://openreview.net/forum?id=NY0XP3itRz 搜索索引有同名论文，但页面/全文被验证页阻挡，版本、审稿结论、正式录用未核实；本报告固定arXiv v1，不混用数值。
GitHub https://github.com/Bernard-Yang/EvolvTrip/tree/bee5b7bd92ad3a2646bf44270b914c4543e190eb ；main HEAD 2025-06-18T14:24:09Z；完整tree https://api.github.com/repos/Bernard-Yang/EvolvTrip/git/trees/03e3165989919990627ea0b64c36b957c3dd8993?recursive=1 （truncated=false），仅 README.md (blob fdaeccb7aa9b3d1a12f5bea72049c3a73e756e14) 和 assets/model.jpg；仅main、releases=[]，metadata https://api.github.com/repos/Bernard-Yang/EvolvTrip 创建2025-06-11，last push 2025-06-18，0 stars/0 forks/0 open issues，license=null、非archived。README声称代码/数据公开，但固定tree无源码、依赖、CLI/API、测试、完整数据、模型权重、运行脚本；不可将论文方法当作源码功能。HF链接 https://huggingface.co/datasets/yangbh217/EvolvTrip 和API访问失败，未取得数据/许可，不推定已删除或不可公开。未证其他实现。不能直接移植无明确授权的代码；论文方法可独立研究。
社区/独立证据：未找到可信独立复现，stars非评价。Park et al. Narrative Consistency in LLM-Generated Stories: A Survey（DOI 10.1109/ACCESS.2026.3710595，搜索索引作者版）将其列为 mental-state accessibility & evolution 的代表，而非物理状态代表，非独立实测。https://pith.science/paper/2506.13641 有评述提出QA依赖triples的评测公平性风险，非正式独立复现/同行审稿，核心问题可直接由Table A5/A7核实。https://huggingface.co/papers/2506.13641 为索引。证据等级：GitHub metadata/tree/README实查；论文设计、作者实验、人工推演分别记录；无项目实测。

## 2 独特专业方法（论文§3/Fig2）
不是给角色做固定性格标签，而是按人物可接触的信息，在剧情推进中持续更新四类心理内容：Belief（认为何事成立，可能错）、Emotion（感受）、Desire（希望得到的结果）、Intention（计划做的行动）。欲望不等于行动意图；心理不等于实际行动、客观真相或外显表演。角色所说不一定所信。输入 CoSER Gutenberg子集 https://huggingface.co/datasets/Neph0s/CoSER-Books-Gutenberg ，源集81作品中选20；已有剧情摘要、角色资料、对话，含括号动作/方括号内心（非普通剧本天然具备的标签；原始文本与CoSER预处理质量需区分）。作者使用GPT-4o按人物/plot处理，优先可归属的内心、行动、言语，限制角色不可观察的事件。基准生成和知识抽取两条相关路径，不能误称QA是抽取的必经中介（不同于SoKG）。
§3.2 / Table A5（PDF 0-index14）生成题：plot summary、current scenario、dialogues、target character、previous triples→每心理维度1题、情境/理由/四选一/答案JSON；指示先选相关triples再制题。GPT-4o初检逻辑、清晰、唯一答案，人工抽查，失败修订重验。§3.3 / Table A6（0-index15）：同类型输入→目标人物四维状态列表，谓词可细化为BelievesAboutX、DesiresToKnow、IntendsTo、FeelsTowardsX等；对象多为自然语言命题而非稳定实体ID，避免代词。历史triples输入模型，语义相似合并/细化，冲突以新信息更新，保持心理连续。输出JSON形态 {"Target Character":["(角色, Predicate, Object)"]}，不是严格typed edge schema，无来源span/置信/时标/变更类型字段。§3.4（0-index4）论文称外层按plot序号标记、同一人物跨plot连接，节点为角色或重要事件，边为心理三元组。README 示例外层book_name/character/plot_index/plot_summary/scenario/triples及选择题；无实际图存储文件。谓词有细化自由度，不能假设正好四种固定机器关系；不存在已核可执行API。

## 3 时间、状态与职责边界
论文历史输入+新plot→新状态语义合并/更新，标签标识出现段。可理解为迭代心理快照/轨迹，不证明真实状态的生效、失效或持续区间，没说明同plot内多次转变、并发、故事时间 vs 讲述顺序、编辑事务时间、回叙、增量文本修订/删除、历史快照保留及可逆性。历史状态若外部保留每次输出可程序按角色/plot查询，但非已证原版实现。当前prompt易将同主题不同时间、相反但共存的情绪、后来获知事实、抽取错误更正、叙事改稿都当作更新；冲突时必须判断是心理真实改变、发现原有事实、知识修订、观点并存、客观世界变更或抽取错误，论文未形式化区分。角色并未获知的客观回叙不可更新该角色；没有已证真值/信念分离的客观命题表、不确定性/递归信念/反事实（作者Limitations明确）。无角色认知来源传递接口、跨角色共享命题ID、因果证明、物体位置/服装/场景状态、视觉连续性或观众揭示轴。LLM负责归属、心理推断、合并/更新、检查与答题，人工抽查；程序化序号/角色索引/装配JSON可按论文思想实现，论文未给确定性图遍历、索引选择、合并阈值、数据库事务、查询工具协议。真正工程行为未知，不能声称有CLI/MCP/GraphRAG或自动增量修订。

## 4 作者实验及证据限制（v1，以表格为准）
LitCharToM 20作品/258 plots/599 conversations/2539选择题；OOD 5本779题（不等于预训练未见）。标准上下文均值2109 tokens、扩展4524，最长20366 (Table A4)，§5.1声称两种标准prompt约2500，§5.2约4500；无完整提取/核查/历史重读成本、端到端耗时或等价生成预算。作者GPT-4o知识构建/验证、人类抽查40% triples，报告人工验证题92.47%、triples93.64% (Appendix A.2/FigA1)，不能当独立质量、最终完全准确率或短片实验。测试多模型（GPT-4o/mini、DeepSeek-R1及蒸馏、Qwen2.5/3、Llama3.3、InternLM），无当前Chat强模型实证。三元组作为输入附加，OOD还对比微调输出先triple后答案。Table 1 (PDF0-index5) current only: GPT-4o-mini 69.52→73.38; 表列GPT-4（正文称GPT-4o，型号不一致）70.86→74.12（正文写73.36，以表为准）；DeepSeek-R1 70.74→74.44; Qwen3-14B 58.04→63.46; Qwen3-8B 57.40→62.07; Qwen2.5-72B 64.47→64.39; Llama3.3-70B 63.60→63.53。Table2 (0-index6) extended: GPT-4o-mini 71.05→74.13; DeepSeek-R1 70.98→74.13; Qwen3-14B 54.51→56.44; Qwen3-8B 52.75→55.75; DS-R1-Dist-Qwen-14B 56.25→61.08; Qwen3-32B 64.41→64.15; Qwen2.5-32B 65.12→65.16。故“所有模型/维度提升”与表矛盾；扩展上下文也并非所有模型退步。Table2 InternLM3-8B和InternLM2.5-7B两组值完全相同，原因未核实；不能从表判定错误原因。Table3 OOD直接推断 Qwen3-8B 52.21→53.20，Qwen2.5-7B 54.21→54.34，InternLM3-8B 51.51→52.29；微调对照54.25→58.12、56.32→58.17、56.64→58.67。非同一推断配置，不将微调结果当Skill效果。论文C.1声称InternLM3-8B无triple也答对，但TableA7（0-index16）示例实际C→B（正确B），记录不一致。消融未隔离心理四维/时序更新/图结构/前序状态/普通文字摘要/原始完整对话/独立提取同等信息。TableA5题生成使用已有triples；TableA7 gold triples直接包含目标意图；构建可读额外thought/dialogues，问答baseline示例仅plot+scenario+question，输入信息等价性不足。分数增益可能部分来自额外信息、答案相关摘要、数据生成耦合，而非图或时序本身；不是指控实际污染、需要独立陌生素材与严格同源对照。未发现统计显著性或创作实证、成本/吞吐及独立复现。作者承认心理模糊/冲突、GPT-4o偏差、四维遗漏递归信念/不确定性/反事实、选择题只评识别非生成，可能偏西方心理解释。该模型方法不要求微调才能推断；原流程依赖GPT-4o和人工，未有公开运行要求，不能承诺本地显存或速度。


--- 来源：r2c-remember-me-research-20261209.md ---
## 1 身份与固定证据
论文 arXiv v1 https://arxiv.org/abs/2612.02922 / https://arxiv.org/pdf/2612.02922 （实际返回PDF 9页，metadata称10页，会议版189–198页），2026-12-02提交，Alvin Tan, Jay Campanell, Richa Misra, Naina Panjwani, Jessica Fu, Rida Faraz, Joel Walsh，USC及Occidental College。ICCC 2026会议官方录用及议程 https://computationalcreativity.net/iccc26/accepted-papers/ 与 https://computationalcreativity.net/iccc26/conference-program-with-papers/ ，2026-06-29至07-03；不是12月新发表会议论文。论文与README互链。
固定代码 https://github.com/usc-caisplusplus/kg-story-persistence/tree/429250f666206cf199de1af359a330ac77a2c0c5 ，main 2026-06-03T11:31:02Z，tree 1a36d242109bda028d8ca57db92e8dd59e942188，https://api.github.com/repos/usc-caisplusplus/kg-story-persistence/git/trees/1a36d242109bda028d8ca57db92e8dd59e942188?recursive=1 ，truncated=false。11文件：LICENSE, README.md, agents.py, baseline.py, config.py, graph.py, main.py, requirements.txt, retention_analysis/analyze_retention.py, state.py, tools.py。GitHub metadata https://api.github.com/repos/usc-caisplusplus/kg-story-persistence 创建2026-05-22，最后push 06-03，0 stars/forks/open issues，releases=[]，非archived，MIT（实际LICENSE已读）。未发现可信社区复现；网络新闻解读如 https://senrama.com/articles/news/remember-me-knowledge-graphs-character-persistence-llm-stories/ 不是独立质量实证。无原始100故事、图快照、CSV、可追溯配置、测试、固定依赖锁、完整统计脚本；README称统计分析但公开脚本只计算指标导出CSV。证据区分：论文/作者实验、固定源码静态、依赖文档、人工示例；无运行验证。

## 2 独特方法及具体实现
核心为创作→知识抽取→下轮创作的循环，而非一次性剧本分析或完整物理世界模拟。main.py 随机选10种起点和7种叙事弧（Rags to Riches等），ChatOpenAI model claude-haiku-4-5 temp .7，CONFIG_LIST.json需自行配置API。graph.py StateGraph三节点writer/grapher/planning；planning是确定性计数及重置flag，不是LLM专业规划Agent；writer决定自然结尾，最后仍跑grapher。StoryState：messages/current_chapter/archetype/starting_prompt/output_path/writer_completed/grapher_completed/story_complete/last_chapter_text/knowledge_graph。无checkpointer，InMemoryStore每次新建。主流程递归限制60步（非60章）。
agents.py create_writer_node: 每章一次强制submit_chapter(chapter_text:str,is_final_chapter:bool) tool call，实际程序读取args并保存chapter_N.txt；首章800–1200词，后续读最近最多3章原文，追加基础第1章、里程碑第6/11/16…、最近3章（排除重复标签章节）、累计角色/组织、相关关系及其他节点/边的文本区块。不是向量检索或多跳RAG，模型一次接收拼接文本；没有按任务选择实体或证据span，区块重复信息。Writer只看新构造的system/human message，历史state messages并非完整LLM会话回放；后续prompt未显式重放starting premise。故事弧及何时结束为提示词，非计划求解。
Grapher: 每章一次强制submit_knowledge_graph(nodes:list[dict],edges:list[dict])；旧实体ID/label/type及关系文本+新章节输入。别名映射由LLM判断；已有ID须复用。五类节点character,event,object,location,organization，字段id/label/type；边from/to/label自由文本；优先人物关系，其次人物地点/组织，人物事件/道具优先级最低。工具本体只返回确认字符串，实际store/file操作由宿主读取tool args执行。程序normalize_id空格/连字符转下划线、删特殊字符，未保证大小写/别名/同名实体唯一；已有实体ID固定label/type、保留首章；不保存任意属性或角色档案。边key=from_id_to_id_normalized_label；每次put覆盖同key的chapter为最新出现章，不保留关系首现时点。不同标签累计；未重提不删除。边引用仅对本次nodes做warning，仍写入，不查全部已知ID；缺toolcall时空graph仍grapher_completed=True，无原文验证/重试。缺字段default/类型非dict过滤，非严格schema。
实际存储：namespace(story_id,entities/relationships)的InMemoryStore；值实体label/type/chapter、边from/to/label/chapter。tools.py log_entities 从前章graph_N.txt读取行集合并union，按label(type)和label→label[rel]存累计文本快照；文件不保留canonical ID/结构化chapter属性；本次nodes缺端点时回退ID字符串；重名/拼写变化可能重复。快照可供人回看，但无原生恢复store、跨进程续写、版本事务、历史编辑传播、删除/失效/分支/人工图编辑UI。程序写文件与store不原子。不能把持久化文件当作可恢复Agent记忆服务。

## 4 作者实验与评价边界
论文Table1/2 PDF零基3页截图核对，Haiku4.5 两组50故事，KG320章/NoKG281章，排除第一章后270/231章（关系有无定义分母时更小）。KG/NoKG：总角色5.344/5.329 p=.936；新角色1.244/1.454 p=.088；首章角色保留.689/.622 p=.003 d=.266；滚动.770/.731 p=.035 d=.189；累计.500/.457 p=.008 d=.237；总关系3.948/3.208 p=.037 d=.188；新关系2.030/1.957 p=.753；首章关系.294/.195 p=.004 d=.277；滚动.395/.350 p=.245；累计.170/.139 p=.086。名义5/10显著，效应小；10次多重检验未见校正，若Bonferroni .005仅首章角色和首章关系达到；章节嵌套同故事，独立章t检验可能低估方差；需要故事级或聚类推断。两组温度.7/.8不同（作者承认）；源码随机起点/弧，未证配对/随机种子；结束长度不同，递归限制60工作流步 vs baseline30步；没有等预算、全文、自然语言历史摘要、同信息图与非图、单独抽取/里程碑消融。不能归因给图结构。
评估脚本 retention_analysis/analyze_retention.py 以spaCy PERSON NER、标题去除/子串/SequenceMatcher .7 归一，5句窗口共现和verb dependency提取；Relationship.__eq__/__hash__ 只比较排序后的两人名字，不看关系类型、方向、频率。即好友变仇敌、反转施受、错误关系均可算保留。首章/滚动交集除以基线集合；累计是Jaccard；不衡量必需出场、合理退场、物理一致、真值、角色成长。人工个案10章vs6章，作者说KG角色发展更有铺垫，非盲评；人类反馈仍缺情感深度、风格和声音，verifier/critic为future work。未独立证图谱提升导演镜头/实体参考或当前强Chat短片创作。


--- 来源：r2d-stage-research-20261209.md ---
## 1. 范围、身份与版本
L0 README、Linear 最新文档分层及 R2c 退出评论、L1 STAGE 段、L3 STAGE 段；未加载任何 L2 历史报告。Linear 工具默认返回长描述，此次亦返回了历史内容，实际依据仍为最新入口/决定；后续应限制 fields 与评论数量。本轮只做静态公开资料研究和文档更新。
论文 [arXiv:2601.08510v9](https://arxiv.org/html/2601.08510v9)，初稿 2026-01-13，v9 2026-08-04，39页，Qiuyu Tian 等，东南大学、北京中关村学院、南京师范大学、ZhuiWen Technology。最新标题 STAGE: A Full-Screenplay Benchmark for Reasoning over Evolving Stories。旧 [zhuiwen-ai/STAGE](https://github.com/zhuiwen-ai/STAGE) 与 v1/v2 知识图谱/QA/角色扮演版本分开；v9 正文明确指向 [roytian1992/STAGE_v0 固定提交](https://github.com/roytian1992/STAGE_v0/tree/809ea665783879da77f4f30bf7f5be771525f514)。NKW 旧 STAGE 成绩不可直接与 v9 比较，未回查 NKW 历史报告，必要时第二轮固定评测版本。另有 [HF anonymous-stage-dataset/STAGE](https://huggingface.co/datasets/anonymous-stage-dataset/STAGE) 卡片列出 script.json 和旧版 tools，viewer 失败；未证实与 v9 同版本或权限相同，不混用。
公开新仓 README、EVALUATION.md、manifest 与实际代码抽查；网页显示 0 stars/0 forks/无 release，未找到明确独立复现或正式录用证据；不是质量负面证明。论文授权 arXiv 非独占许可；§8/A.1 STAGE 自创资产仅非商业研究、注明来源；原剧本权利归原权利人，v9 仓不分发全文，需按来源条款取得并匹配 script.json。manifest 无独立 LICENSE 路径；不认定通用开源许可，不直接嵌入业务代码。旧仓/HF 可能分发剧本，未下载。

## 2. 数据、评测对象与覆盖
151 部长片，英文109中文42，1931–2023，约3万词、151场/片；12–600场、12,702–70,832词（论文 A2；中文统计口径需注意）。原版与匿名版一一对应，标题/批准别名改变、其他语义及场序保持，匿名不是训练污染证明。manifest 固定版2318文件（manifest本身排除），434轨迹、2925检查点、7912 distinct state IDs、20438 state claim occurrences、3065 distinct development IDs、5010问、727 Task III角色资产、5425单轮、866多轮、2598轮；Task III 多轮433角色。论文 Table1 434是Task I角色/轨迹口径，不等于全部 Task III角色资产。
Task I 人物发展追踪：前一状态+两个检查点之间人物相关观察→当前状态和新增有效变化，含目标、知识、关系、身份、限制；变/不变、不可获知、延迟后果、最终控制。RSU 给人工核准上一状态，ASU 给自己上一轮预测，保持区间观察相同。分开测局部更新和累计遗忘。
Task II 跨场叙事演化推理：Scene Grounding 1207、Character Understanding 1103、Causal-Motivational 1041、Temporal 766、Narrative Progression 597、Role-Relation Continuity 296。简短答案、跨场证据和推理；不要求模型输出参考图谱。单场可直接回答的候选应过滤，但标注 scene-grounding 类仍可涉及场定位。
Task III 在指定场/场内边界扮演角色：当前请求+当时人格/语言/关系/可见记忆→回答；单轮为主，成对检查点分别检验应改变/应保持/获得知识/关系改变，辅助多轮测漂移。不是生成整部剧本，不是观众认知或镜头评测。

## 5. 作者实验与可靠性
论文 §4/Table2：固定 T=.2 top-p=.9 max8192；Task I/III各一次，II五次。DeepSeek-V4-Pro 独立于被测模型但也是构造模型；校准1000条总90.3%与人工共识一致，双人91.7%；分项90.2%/93.0%/85.8%，kappa .82/.86/.76。七名双语共同作者领域专家；Task I抽1200 claims 核准94.5%，Task II 5825候选过滤815，5010人工全审，4680原样/210修订/120替换；Task III深审520单轮/280多轮，96.2%/95.4%核准。独立于被测模型不等于独立第三方或无构造/评审偏差。熟悉作品去名并不排除污染；匿名差异多不显著，部分多重比较未校正，作者自认探索性。主表为点估计，不把小差异当显著。Task I/III采样审、评价噪声、近满分维度天花板、场/语言/长度偏差和固定提示均需警惕。
I Table2：GPT-5.5 RSU state/dev 74.50/78.80，ASU 72.10/76.50；Qwen3-8B 48.20/42.50→36.50/31.00；Qwen3-235B 66.46/72.11→63.39/70.38；Sonnet4.6 state contradiction .35/.38。遗漏是主要问题，矛盾少不代表理解完整。
II Table3：GPT-5.5 Hybrid平均62.5、LightRAG47.9、GraphRAG39.2、A-RAG42.1、PageIndex35.6；Qwen3-235B 60.8/43.9/33.5/36.0/34.3；作者称 Hybrid 总体领先，oracle union 78.6；完整 gold scene覆盖下 GPT-5.5 72.94，Temporal仅48.90（A21，原版）；这是关联分层不是严格 oracle 输入因果实验。证据齐全仍可能推理失败；LightRAG 在 Qwen3-235B 的人物/关系/时间分类领先，不能仅按总分选架构；不能证明短片RAG优于全文（Kimi不同模型/设置的补充基线不等价同模型全文对照）。旧 NKW 版本成绩不横比。
III Table4：GPT-5.5 persona only memory faithfulness1.82，full4.96，BM25 4.44，vector4.34；角色忠实度4.76/4.88/4.97/4.96；自然度4.91/4.98/4.99/4.99。简短相关记忆有利风格，完整记忆有利忠实；不把差0.01当显著。不等于导演表演质量。作者五片构造 pilot 跨场证据26→84%、grounded accuracy62.5→94.2%，是构造侧小样本，不是测试模型用图谱带来的增益。


--- 来源：r3b-filmagent-research-20261209.md ---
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


--- 来源：r3c-videoclaw-research-20261209.md ---
## 1 身份、证据与加载
读取 L0 README（45行）、Linear 最新5评论（get_issue 同时返回长描述，未用历史报告作输入）、L1末段定位R3c/AD及L3末段；未读其他L2。官方仓 https://github.com/HITsz-TMG/VideoClaw ，主分支固定 16c1ce0b553e30eff90ff1274e8a8a63c1d548a3（2026-08-26 Update README.md），递归tree未截断。2026-03-27发布，4-9续写、4-29独立pipeline、5-8配置安装、6-11三种视频模式；1934 stars/288 forks/15 open issues（含PR）；MIT根许可；releases空，tags接口拒绝，未确认tag。未找到新版对应独立原始论文，旧论文非证据。下文S=静态源码，A=作者说明/展示，I=外部报告，H=人工推演；无本项目实测。固定路径根 B=video-claw/video-claw/backend/，链接基址 https://github.com/HITsz-TMG/VideoClaw/blob/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3/ 。

## 3 剧本专业能力与限制（S）
script_agent.py L367–560：创意→生成全文→按集行数/集号有限修复→对白评审→情节评审→合并意见修订→再次修复→全局元数据抽取→分集JSON，生成ID，失败时regex拆分；仍失败可保留解析结果。prompts/script/generate_script_zh.txt 强制高冲突短剧、对白≥70%、动作≤20字、每集25–30行、全信息口述、禁心理、结尾强钩子；eval_dialogue_zh 检查对白衔接/可朗读/禁止省略号；eval_plot_zh 检查张力与逻辑；不是原著忠实度、人物信念、观众认知或多视角叙事分析。输入故事并非严格原文保留，存在改写风险。meta_extract_zh 从全文设计全局人物静态外貌和场地光照陈设；排除角色动态状态、伤痕、特殊标记、幻想元素，场景干净明亮，过度模板化；有名称/描述/物种，无独立道具资产表、状态时间轴/来源。act_extract_zh 用LLM拆集并保留正文，程序备份解析；机械操作仍有优化空间。输出实际 meta.original_text、title/logline/genre/mood、characters/settings、episodes；docs/session_format.md 示例称metadata.original_text，与实际字段有差异。编剧方法可按类型/任务借鉴，不照搬对白规定；已有短剧情是否需重写为独立剧本仍A/B/C对照，不从本实现推出必需。

## 7 作者展示、外部证据、局限
README展示系列第1–5集（第4集生死问答、第5集文明之光）及伦敦疑云、一条狗的使命、无人机系荔枝来，含媒体链接/网页示意；未逐片播放、无原始输入/全部候选/成本/生成失败记录/人工修改日志/配对评分，不作主观影片质量结论。外部社区 https://github.com/HITsz-TMG/VideoClaw/issues/32 实际用户询问配音/口型，#31 供应商成本及异步适配提案有利益关联，#24 可灵工作台故障已关闭；#21 历史安全报告已关闭（旧路径，未复核修复，非当前漏洞结论），开放PR不计已实现。 https://hysenlabs.com/projects/hitsz-tmg-videoclaw 和 https://openmicrodrama.com/projects/hitsz-tmg-videoclaw 为目录/分析非独立播放评测。外部论文索引：LIT arXiv:2610.41865 Table16（https://thelatestinai.com/papers/2610.41865）VideoClaw SC .9082 BC .9292 MS .9904 DD .4348 AQ .5579 IQ .7053；CriticAgent CCA3.958 KBL3.896 VDF4.104 EAM4.042 NPT4.271。该表中IQ/NPT最高，SC/BC非最优；不能归因某个Skill或证明本地短片质量。原文HTML不可达，使用HTML索引表，未核完整协议/原件；检索摘要称Qwen3.8-27B/Nano-Banana-2-Lite/MiniMax-H3（待原文核实）。VAHBench arXiv:2611.20535 2026-11，外部索引 https://www.benchmarkalmanac.com/benchmarks/vahbench/ 汇总 VideoClaw+Claude Opus5 25.8、GLM-5.2 18.0；该评测含完整交付与可靠性，非单纯美学；检索摘要称后端API绕过人审，待原文核查；数字仅二手索引，不能直接比较产品交互。无独立本地验证。模型质量、时长、成本、修订、专门知识独立评价。


--- 来源：r3h-cinecrew-research-20261210.md ---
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
