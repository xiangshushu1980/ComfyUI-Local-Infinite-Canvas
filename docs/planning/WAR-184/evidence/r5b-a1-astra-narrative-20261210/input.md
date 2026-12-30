你是独立审阅者。R5b-A1仅审核短片剧情与人物分析候选，不设计架构。目标30秒–2分钟短片，已有Script/Entity/Director Skill，用户观看成片，不要求自动审片。输入是之前核查的本地资料摘录，未重新核实互联网。对NKW、EventSocraticKG、E²RAG、SocraticKG、Narra、EvolvTrip、Remember Me、STAGE逐项判断专业定位、作者学术/职业声望、社区实际采用、证据强弱（区分论文、源码、作者实验、独立观察；未知不要补造）。比较现有Skill覆盖，判断先用已有方法、优先新增试验、后置增强/评测，最多选择2个优先新增专业视角。区分分析方法与图谱工程，不因项目声望直接采用。用中文输出：8行短表+三个最重要纠偏+推荐的对照次序；总计不超过1500中文字符。只用输入资料，不再调用工具、联网、读目录、执行命令或输出阶段进度；立即直接交付最终审核结论。

---L1---
# WAR-184 · 能力地图 / 第二轮待验证索引（L1）
更新 2026-12-09。状态以本表和最新 Linear 决定为准；方法与证据非选型。证据标记：P=论文设计，S=固定源码静态核查，A=作者实验，I=独立外部观察（非必然质量复现），T=本项目运行验证。以下均无 T、无独立质量复现。源版本及证据缺口见 [L3](evidence-index.md)。每个对象原位维护；完整讨论与原文见链接。
## R1a NKW — 第一轮已收口
- 方法/独特能力：Event→Episode→Storyline、多层回原文、动态实体画像/对白互动、阅读卡；论文另有 setup 复用及逐场可见角色状态。
- 工程：LLM 聚合/判断，程序路径、图检索、SQLite；公开版早于论文，缺下游模块；非完整状态/真值机，top-k 漏召回，无明确许可。
- 证据：P/S/A，论文正文索引，公开实现与论文不等价。
- 第二轮：全文+同等 Skill vs 按需轻量聚合 vs 完整索引，阅读卡/聚合消融、重复消费、实体参考与镜头收益、成本；逐场状态及 setup 单独验证。
- 报告：[初始及补深](r1a-nkw-research-20261209.md)、[第一轮补充](r1a-nkw-first-pass-supplement-20261209.md)。
## R1b EventSocraticKG — 第一轮已收口
- 方法：5W1H 问答引导→实体→事件、事件中心关系、跨块身份消歧、双路召回与邻域。
- 工程：三阶段 LLM 抽取，向量候选+LLM 合并，程序检索；无公开源码/许可，成本高，非真值/状态机；检索无 LLM 不等于回答无 LLM。
- 证据：P/A；作者总体不领先 LightRAG、陌生书落后；无源码验收。
- 第二轮：5W1H 与事件中心独立增量，官方 LightRAG 扩展能否支持事件身份/精确方向/来源/时间状态/修订，现有数据中心基线。
- 报告：[完整研究](r1b-eventsocratickg-research-20261209.md)。
## R1c E²RAG — 第一轮已收口
- 方法：局部实体描述保真、实体/事件双图与双索引、原文证据回查、hop/HyDE。
- 工程：LightRAG 代码基础，NAME_chunk、同块匹配、事件按名合并；非 canonical/状态快照；论文方向与公开实现差异，组合图可能漏召回。
- 证据：P/S/A/I（外部故障与 PR 测试报告，不是质量复现），MIT；作者强模型长篇全文增量小。
- 第二轮：统一身份与局部描述分离，全文+Skill vs mention/双图，程序画布重复消费，必要时独立方向/来源断言。
- 报告：[完整研究](r1c-e2rag-research-20261209.md)。
## R1d SocraticKG — 第一轮已收口
- 方法：5W1H 全文主动提问、自包含 QA 中间层、逐 QA 抽取三元组及 KGGen 式消歧。
- 工程：LLM 逐 QA 抽取、embedding/KMeans/BM25+LLM；final 丢来源、时间/信念可能损失，非覆盖校验或 RAG，缺评测脚本和聚类约束。
- 证据：P/S/A/I（复现询问/作者澄清），MIT；QA 提升覆盖但不保证精度，token 增加。
- 第二轮：直接专业分析 vs 5W1H 直接交付 vs QA 中间层 vs 完整流程，同任务质量/成本/来源/状态与创作消费。
- 报告：[完整研究](r1d-socratickg-research-20261209.md)。
## R2a Narra — 第一轮已收口
- 方法：人物认知账本（确信/来源/事件/历史）、非对称感知、画像/弧线、场前 prep/voice、世界冲突与影响查询。
- 工程：Rust、SurrealDB、Candle、CLI/MCP/YAML；宿主 LLM 创作；命题身份、created_at 时序、irony/impact/scene 截止等静态缺陷，缺观众轴/源 span/完整道具状态机。
- 证据：S，MIT；无论文、作者专业质量实验或运行验证。
- 第二轮：全文+Skill、自然语言认知/感知账本、严格查询；客观→人物→观众→导演表达质量，必要时确定性断言。
- 报告：[完整研究及用户讨论](r2a-narra-research-20261209.md)。
## R2b EvolvTrip — 第一轮已收口
- 方法：信念/欲望/情绪/意图四维心理、角色视角过滤、历史心理语义更新及跨 plot 角色链接。
- 工程：仅论文 prompt/方法，公开仓库无实际源码/明确许可，数据未取得；无确证有效期、双时轴、真值、历史保留或修订 API。
- 证据：P/A；部分 QA 增益不稳、题生成使用 triples，非创作实测。
- 第二轮：与 WAR-174 既有专业方法同源比较四维 Skill/历史更新；自然语言 vs 同语义结构，区分获知/真实变化/更正/改稿，按消费需求决定结构。
- 报告：[完整研究及用户讨论](r2b-evolvtrip-research-20261209.md)。
## R2c Remember Me — 第一轮已收口
- 方法：创作→记忆更新→后续反馈、近期原文+长期累计记忆、历史文本快照。
- 工程：Writer/Grapher LLM、程序 planning/normalize/upsert，InMemoryStore、graph_N.txt；无语义检索、完整时态/失效/恢复，默认 search limit 风险，重复边覆盖。
- 证据：P/S/A，MIT；作者人物/人物对保留指标非关系语义或连续性实证。
- 第二轮：全文+Skill/连续性复查/自然语言累计记忆/同语义持久结构，长篇另测；创作决定反馈及程序画布实际消费，必要时确定性检索/修订。
- 报告：[完整研究及退出确认](r2c-remember-me-research-20261209.md)。
## R2d STAGE — 第一轮静态研究收口（用户确认继续）
- 最新 v9（2026-08-04）/STAGE_v0 固定 809ea665；评测而非实现。Task I RSU/ASU 检验状态/发展覆盖、矛盾和累计遗漏；Task II 六类跨场推理、证据覆盖与语义正确性分离；Task III 检查点角色忠实、记忆、认知边界、自然性分列，成对改变/不变/获取/关系。
- 作者证据：强模型仍遗漏，完整 gold 场也未必推理正确；角色相关记忆与完整记忆有不同优势。不能由问答或角色评分推出导演/实体视觉质量；旧 STAGE 成绩不可与 v9 混比。评测参考图谱不要求受测 Agent 同样结构。
- 静态源码：共享区间记忆、参考中心覆盖、独立 judge、场/字符边界筛选；Task II 公开默认闭卷，不等于 RAG 主表复现；抽样 Task I language=Chinese 与 runner en/zh 合约不符待核。数据非商业研究，剧本不随新版分发，未找到明确代码许可、独立复现；无本项目运行实验。
- 第二轮：陌生短片同强模型全文/Skill/自然语言/必要结构对照；RSU/ASU/全文重核、双时间轴、人物/观众边界与无变化控制；理解硬约束与独立镜头/实体实际创作盲评分离，程序/画布需求另验。不预设框架。
- [完整报告](r2d-stage-research-20261209.md)；L3 固定版本及缺口。

---现有Skill---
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
# 人物行动弧
按有证据的目标、选择、行为、后果与后续变化追踪，分离行动变化、动机推断、心理成长。以多个关键事件交叉核验，注明视角/叙述可靠性和反例；证据不足保留替代解释。行为一致不自动等同人格成长，沉默不自动等同同意。N 仅维护叙事行动及解释；身份、完整状态与知情由 W 维护，W 未建立时标待复核，不阻塞 N 独立分析。局部变化与全局行动弧分开；增量后复核旧假说。

# 事实与事件（L1）
1. 先分章、场、叙述段：作者章与分析章分开；时空、行动单元或叙述模式变化可构成场边界，嵌套回述不必另起场。
2. 找可独立消费的行动、状态变化、交流与认知；按参与者、时间、条件、状态或后续引用价值拆合。描写/背景/无事件段也要有覆盖处置。
3. 逐项分辨发生的事件与其内容命题：记录归属、模态、极性、真假状态。发言发生可为 occurred，但报告中的行为须另有证据才能成为 occurred。条件、计划、否定、记忆不自动证实完成或未发生。
4. 提取原文实体提及、角色、证据；代词/别名未定时保留待解，不认定 W 身份。必要时构建事件因果、条件、信息关联，标注依据性质。
5. 独立逐段反查关键动作、否定、条件、身份、持有、未完成行为、矛盾与缺口；记录有据未知及下游影响。原文锚用逐字 quote 与必要全局行号。
反例：一封署名信不证明署名者真的写信；人物说“我没去”不等于客观未去；描述桌上有杯子不等于发生放杯动作。

- 保留原文指代的不确定性；同一代词的指向没有充分证据时不擅自落实为某物。物件读数不等于物件已停止或事件发生。
- 所有参与者、感知者、信息来源及接收者引用必须指向实际已声明的对应提及；信息所指向的事件/命题必须真实存在。修正一项无效字段时保留其他有效事实、证据与索引。
# 伏笔、意象、潜台词与主题
以重复措辞、意象、对照、行动后果、揭示与节奏为证，定位各次出现并找反证。区分源内关联、物理同一与专业解释；未回收线索不强设结局。主题给有依据的候选及适用范围，说明替代解释、矛盾与限制，不断言作者心理。增量范围内判断暂时有效、可复核或被反证。风格和潜台词只有影响叙事理解或下游表达才深化；不要堆术语。若继续搜索不会改变解释或消费决定则停止。

# 叙事结构、章场功能
对齐故事序与叙述序，寻找主副线、并行、交汇、重复、节奏、转折和信息结构，不能为三幕或固定起承转合编造转折。每场分析进入状态、行动目标/阻力、实际变化、退出状态、信息变化、后续依赖；每章分析局部推进、承接与跨章作用。不具冲突的场允许不适用。全局结论以当前累计覆盖为限。专业正文写结论、源证/精确引用、对后续理解或导演的价值及限制；只保留一个权威正文。
反例：一个短场只有环境铺陈，可以起定位作用，无需补一个人物目标。新章反证旧解读时改对应结论，不重编无影响对象。

# 聚焦、揭示与叙事动力
区分叙述者、感知者、信息访问者；按场和显著切换源段标注谁能接触什么、未知与限制。定位每次重要信息出现的源锚，关联信息而不是把多次揭示合并到最后一场，标新/重复/重释/未知。依据 Sternberg 区分对过去的疑问、对未来的悬念和预期打破，标建立、延续、转化、回收；未回收可正式标开放。人物完整知情由 W 维护，观众揭示方案由 D 规划。叙述信息给读者不等于人物知道。
反例：甲读到短信，乙没有同场，不证明乙知道或绝无其他来源；相同线索再次出现不证明物理同一物。

- 同场内不同来源的信息分别记录揭示，来源、感知者与接收者按实际证据填写，不合并到单一说话人。引用必须解析到实际声明的提及或信息事件/命题，避免仅用人物提及替代所揭示的信息。
# 故事时间与叙述时序
依据 Genette 的 order/duration/frequency 区分故事时间、讲述位置和叙述时长。先按源锚建叙述顺序，再记录时间表达、归属、已知/相对/范围/未知/争议；相对间隔必须有参照。时间关系只建立证据支持的部分序、同时/重叠/偏移；相邻不推因果。回忆、报告的内容时间和发言时间分开，未证发生的内容不进入确定时序；重复讲述同一事件只有证据足够才合并，揭示仍按各处记录。故事持续时间未知不造数，不规划影视秒数。绝对日期不默认年份、时区。矛盾陈述保留各自来源和 GP，不能为排序补事实。
反例：“一周后他说昨夜下雨”中发言与所述雨不是同一时间；“同时”描述两行动不证明双方互相知情。

- 有明确证据才添加时间关系。before 表示源事件早于目标事件；原文说甲在乙之后，应建乙 before 甲，而非甲 before 乙。事件时间与发言内容中的时间、物件显示的读数分别记录；不把后两者无证转换成发生时间。关系端点须使用真实声明的事件引用，不拼造场内不存在的键。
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

---证据：各报告首节及声望/社区摘录---
FILE: r1a-nkw-research-20261209.md
# WAR-184 R1a NKW · 研究记录（含第二轮，2026-12-09）
状态：静态研究/共同讨论；非架构冻结或实测。
## 证据
论文 https://arxiv.org/abs/2606.05724 (2026-06-04)，索引正文 https://academ.us/article/2606.05724/ §3.2-3.3, §7.1-7.4, Table 4/12/22。直接 PDF 未取得。GitHub https://github.com/roytian1992/NarrativeKnowledgeWeaver 固定 main f726d40b8763df2bc9a7e6d2f64c4f8492a6b2b1 (2026-04-10)，早于论文；API 5 stars/2 forks，无 release，未见 LICENSE，tag 未核实，无独立创作实测或可靠社区复现。不能直接复用代码。以下源码路径均相对该 commit。
论文 https://arxiv.org/abs/2606.05724 (2026-06-04)，索引正文 https://academ.us/article/2606.05724/ §3.2-3.3, §7.1-7.4, Table 4/12/22。直接 PDF 未取得。GitHub https://github.com/roytian1992/NarrativeKnowledgeWeaver 固定 main f726d40b8763df2bc9a7e6d2f64c4f8492a6b2b1 (2026-04-10)，早于论文；API 5 stars/2 forks，无 release，未见 LICENSE，tag 未核实，无独立创作实测或可靠社区
FILE: r1b-eventsocratickg-research-20261209.md
# WAR-184 R1b · EventSocraticKG 初轮研究（2026-12-09）
用户授权进入下一研究对象；R1a NKW 两轮研究收口，不表示架构采纳。
NKW 作者补充：Qiuyu Tian 第一作者，12位作者，东南大学、北京中关村学院、南京师范大学、ZhuiWen Technology；与 STAGE 作者高度重合。研究目标为长叙事理解，非确认的商业产品。未发现退出/停止维护公告，不推断原因。来源 https://arxiv.org/abs/2606.05724 https://www.alphaxiv.org/abs/2601.08510v6 https://paperity.org/p/373979265/narrative-knowledge-weaver-narrative-centric-retrieval-augmented-reasoning-for-long-form
## R1b 证据与成熟度
William Rosengren, KTH Royal Institute of Technology; AKBC 2026, 2026-10-28, pp108–127, DOI 10.18653/2026.akbc-1.9. 原论文20页 https://aclanthology.org/2026.akbc-1.9.pdf ，官方入口 https://aclanthology.org/2026.akbc-1.9/ 。已核正文、p110/p113截图、算法与实验。未发现对应公开源码、版本、许可证或独立复现/社区评价；SocraticKG是不同系统，不能混同。以下为论文设计/作者实验，不是源码验收。
NKW 作者补充：Qiuyu Tian 第一作者，12位作者，东南大学、北京中关村学院、南京师范大学、ZhuiWen Technology；与 STAGE 作者高度重合。研究目标为长叙事理解，非确认的商业产品。未发现退出/停止维护公告，不推断原因。来源 https://arxiv.org/abs/2606.05724 https://www.alphaxiv.org/abs/2601.08510v6 https://paperity.org/p/373979265/narrative-knowledge
William Rosengren, KTH Royal Institute of Technology; AKBC 2026, 2026-10-28, pp108–127, DOI 10.18653/2026.akbc-1.9. 原论文20页 https://aclanthology.org/2026.akbc-1.9.pdf ，官方入口 https://aclanthology.org/2026.akbc-1.9/ 。已核正文、p110/p113截图、算法与实验。未发现对应公开源码、版本、许可证或独立复现/社区评价；SocraticKG是不同系统，不能混同。以下为论
FILE: r1c-e2rag-research-20261209.md
# WAR-184 · 第一轮 R1c E²RAG 独立深入研究（2026-12-09）
状态：静态研究完成候选，待共同讨论；不冻结架构。已读 Linear WAR-184 及用户指定八份 Eric 文档；研究计划 §4 的四场钥匙例为唯一示意素材。未安装、运行代码、启动模型/GPU/Astra、修改业务或提交 Git。
## 1 证据与定位
正式论文 Zhang et al., EACL 2026, 2017–2054, DOI 10.18653/v1/2026.eacl-long.90，NUS/Alibaba，https://aclanthology.org/2026.eacl-long.90/ ，https://aclanthology.org/2026.eacl-long.90.pdf ；前稿 https://arxiv.org/abs/2506.05939 。已核正式 PDF §4–5、附录 A/B/C/D/E/G/Q/S 和图表截图（PDF 0-index 5/6/7/11/37）。正式 ChronoQA 18部作品1028题（Table6），不是前稿9部497题。固定公开源码 https://github.com/zyzhang1130/EntityEventRAG/tree/5b6c7f6a79c07804e809f94126322fd2ca24776f （2026-11-17，PR2 merge）；3 stars、0 forks、1 open issue、无 releases；LICENSE MIT（Gustavo Ye 2024，保留版权和许可，数据/依赖授权另审）。有核心、配置、交互CLI、实验入口、图可视化、16部书原文和5项回归测试（参数化）；固定tree未见完整ChronoQA题库、全部作者评测输出或环境锁定，不能宣称完整复现。作者实验、独立静态核查、人工推演严格分开。公开 issue #1 是独立复现尝试的故障报告，非独立质量验证；PR #2 修复示例并报告5项确定性测试通过，未测真实API/BGE。https://github.com/zyzhang1130/EntityEventRAG/issues/1 ; https://github.com/zyzhang1130/EntityEventRAG/pull/2 。公开搜索未见可信大规模独立质量复现；ESKG作者另做跨系统评测见§6。
正式论文 Zhang et al., EACL 2026, 2017–2054, DOI 10.18653/v1/2026.eacl-long.90，NUS/Alibaba，https://aclanthology.org/2026.eacl-long.90/ ，https://aclanthology.org/2026.eacl-long.90.pdf ；前稿 https://arxiv.org/abs/2506.05939 。已核正式 PDF §4–5、附录 A/B/C/D/E/G/Q/S 和图表截图（PDF 0-index 5/6/7/11/37）。正式 ChronoQA 18部作品1028题（Table6），不是前稿9部497题。固定
论文附录G明确基于LightRAG代码实现；公开README承认参考，GitHub fork=false；不确定上游精确commit，未进行全量上游diff。保留早期LightRAG式架构：token chunk/KV、tuple抽取/gleaning/描述合并、向量索引、local/global/hybrid/naive、storage抽象、LLM缓存与并发。新增 extraction_type、entity名称chunk后缀、事件独立抽取、双vector store、组合图、
FILE: r1d-socratickg-research-20261209.md
# WAR-184 · 第一轮 R1d SocraticKG 独立深入研究（2026-12-09）
状态：静态研究完成候选，待用户共同讨论与退出确认。已读 WAR-184 任务及 R1c 最新两条评论、指定九份 Eric 权威文档。遵守两轮策略；未启动模型、GPU、Astra、安装、运行公开代码、业务修改、部署或 Git 提交；不自动进入 Narra。
## 1 证据及版本
Choi, Jeon, Yang, Kim，首尔国立大学，ACL Findings 2026, July 2–7, pp39149–39169, DOI 10.18653/v1/2026.findings-acl.1951。正式论文 https://aclanthology.org/2026.findings-acl.1951/ ; https://aclanthology.org/2026.findings-acl.1951.pdf （21页，核正文、附录A/C/D/E/F、Table1/4及Fig3截图）；前稿 https://arxiv.org/abs/2601.10003 。论文直接链接仓库；README 主结果与正式 Table1/4 对应。固定源码 https://github.com/LABA-SNU/SocraticKG/tree/e77062ce9304a899636c03a49efb5bd253d5e2e8 （2026-05-04T03:40:27Z，早于正式论文）；GitHub metadata 创建2026-04-18，push 2026-05-04，10 stars/0 forks/1 open issue/no release，MIT（依赖及数据另审）；公开代码树有核心 Python 模块、四份独立 prompt txt、requirements 精确顶层版本、assets/paper.pdf，但没有 tests、README 所述 scripts/run_mine.py 和 scripts/run_hotpotqa.py、运行 manifest、全部预测和评测原始结果。公开 tree env.example 与 README .env.example 不一致，config只读环境变量，没有dotenv加载。未核实所有传递依赖/论文内置PDF版本；不宣称开箱完整复现。
独立复现尝试 https://github.com/LABA-SNU/SocraticKG/issues/1 （2026-11-13）询问数据、模型快照、缺脚本、聚类差异；作者回复 https://github.com/LABA-SNU/SocraticKG/issues/1#issuecomment-7158661990 （2026-11-25）：MINE article IDs 1–105 去19/65/66/73/93，106空；升序；OpenRouter经另行提供的gateway，具体模型快照/供应商/embedding revision难查；2025-12 使用 KGGen evaluation.py；发布清理时遗漏 enforcing 128-item cluster limit 的 assignment step；prompt一致；失败重试一次仍失败返回空，judge失败算0。属作者澄清/外部复现询问，非独立质量复现。搜索未找到可信独立质量评测；不以stars替代。所有以下源码结论为静态核查，未运行。
Choi, Jeon, Yang, Kim，首尔国立大学，ACL Findings 2026, July 2–7, pp39149–39169, DOI 10.18653/v1/2026.findings-acl.1951。正式论文 https://aclanthology.org/2026.findings-acl.1951/ ; https://aclanthology.org/2026.findings-acl.1951.pdf （21页，核正文、附录A/C/D/E/F、Table1/4及Fig3截图）；前稿 https://arxiv.org/abs/2601.10003 。论文直接链接仓库；README 主结果与正式 Table1
独立复现尝试 https://github.com/LABA-SNU/SocraticKG/issues/1 （2026-11-13）询问数据、模型快照、缺脚本、聚类差异；作者回复 https://github.com/LABA-SNU/SocraticKG/issues/1#issuecomment-7158661990 （2026-11-25）：MINE article IDs 1–105 去19/65/66/73/93，106空；升序；OpenRouter经另行提供的gateway，具体模型快照/供应商/embedding revision难查；2025-12 使用 KGGe
FILE: r2a-narra-research-20261209.md
# WAR-184 · 第一轮 R2a Narra 独立深入研究（2026-12-09）
状态：静态研究完成候选，待用户共同讨论及退出确认。已读 Linear WAR-184（含最新 R1d 退出及 Chat 强模型策略评论）、Eric 指定文档批量读取；首批总输出截断，另读 two-pass、exit-review、synthesis、NKW supplement、ESKG 全文，R1c 输出尾部与 Linear 检查点已核，R1c 前部未完整可见（不以此作本轮源码证据）。固定 Narra 原始源码核查，不运行、安装、修改业务代码、GPU、Astra、外部生成模型、部署或 Git 提交。第二轮前保留全部原始独立资料。
## 1 身份与证据
https://github.com/florinutz/narra ; https://api.github.com/repos/florinutz/narra ; 固定 commit https://github.com/florinutz/narra/tree/1225a962b9313f96f30f59b2849d763f71c9d068 (2026-02-12T11:36:21Z)。公开仓库创建 2026-02-06，最后push 2026-02-12，metadata 2026-11-25 更新不等于开发维护；6 stars/2 forks/0 open issues，非归档，MIT，releases=[]；tags API 被 connector 拒绝，未核实标签。Cargo.toml 0.1.0，author Florin，Rust 2021，SurrealDB 2.6 RocksDB，rmcp 0.14，Candle 0.9、HF hub/tokenizers；README仍声称FastEmbed而实际 Cargo/embedding/model.rs 使用Candle，默认BAAI/bge-small-en-v1.5 384维；本地推理非无模型下载依赖。默认 Linux/macOS，CUDA feature可选，不代表已测Eric。公开 tree 有完整 CLI/MCP/services/models/repositories、19个schema migrations、Cargo.lock、较多单元/集成测试、CI fmt/clippy/cargo test；固定commit push workflow查询为空，未确认CI成功或二进制可构建，release为空，README提及Claude plugin不在本仓库树；未确认外部插件版本。未发现关联论文、作者定量专业质量实验、独立复现或可信社区评价；搜索结果主要仓库及索引，stars不是评价。身份是个人开源 AI 辅助小说创作知识与分析引擎，非已证学术 RAG 系统；不称成熟框架。下述源码静态推导，非实测。
https://github.com/florinutz/narra ; https://api.github.com/repos/florinutz/narra ; 固定 commit https://github.com/florinutz/narra/tree/1225a962b9313f96f30f59b2849d763f71c9d068 (2026-02-12T11:36:21Z)。公开仓库创建 2026-02-06，最后push 2026-02-12，metadata 2026-11-25 更新不等于开发维护；6 stars/2 forks/0 open issues，非归档，MIT，releases=[]；tags API 被 connector 拒绝，未核实标
FILE: r2b-evolvtrip-research-20261209.md
# WAR-184 · 第一轮 R2b EvolvTrip 独立深入研究（2026-12-09）
状态：静态研究完成候选，待用户共同讨论与退出确认；不自动进入其他项目、不冻结架构。已读 Linear WAR-184及R2a最新用户讨论/R1d模型策略，Eric指定11份资料分批读取（批量回显截断部分另行补读）。无模型/GPU/Astra/安装/公开代码执行/业务修改/部署/Git提交。
## 1 证据、身份、版本及成熟度
论文 https://arxiv.org/abs/2506.13641v1 / https://arxiv.org/pdf/2506.13641 （19页，2025-06-16）；Bohao Yang、Hainiu Xu、Jinhua Du、Ze Li、Yulan He、Chenghua Lin；Manchester、King's College London、Huawei London Research Centre、Huawei Technologies、Alan Turing Institute。原文和README互链确认身份。EvolvTrip=Evolving Triplets，目标为文学人物心理理解及ToM QA，不是通用世界/物理实体状态管理。OpenReview https://openreview.net/forum?id=NY0XP3itRz 搜索索引有同名论文，但页面/全文被验证页阻挡，版本、审稿结论、正式录用未核实；本报告固定arXiv v1，不混用数值。
GitHub https://github.com/Bernard-Yang/EvolvTrip/tree/bee5b7bd92ad3a2646bf44270b914c4543e190eb ；main HEAD 2025-06-18T14:24:09Z；完整tree https://api.github.com/repos/Bernard-Yang/EvolvTrip/git/trees/03e3165989919990627ea0b64c36b957c3dd8993?recursive=1 （truncated=false），仅 README.md (blob fdaeccb7aa9b3d1a12f5bea72049c3a73e756e14) 和 assets/model.jpg；仅main、releases=[]，metadata https://api.github.com/repos/Bernard-Yang/EvolvTrip 创建2025-06-11，last push 2025-06-18，0 stars/0 forks/0 open issues，license=null、非archived。README声称代码/数据公开，但固定tree无源码、依赖、CLI/API、测试、完整数据、模型权重、运行脚本；不可将论文方法当作源码功能。HF链接 https://huggingface.co/datasets/yangbh217/EvolvTrip 和API访问失败，未取得数据/许可，不推定已删除或不可公开。未证其他实现。不能直接移植无明确授权的代码；论文方法可独立研究。
社区/独立证据：未找到可信独立复现，stars非评价。Park et al. Narrative Consistency in LLM-Generated Stories: A Survey（DOI 10.1109/ACCESS.2026.3710595，搜索索引作者版）将其列为 mental-state accessibility & evolution 的代表，而非物理状态代表，非独立实测。https://pith.science/paper/2506.13641 有评述提出QA依赖triples的评测公平性风险，非正式独立复现/同行审稿，核心问题可直接由Table A5/A7核实。https://huggingface.co/papers/GitHub https://github.com/Bernard-Yang/EvolvTrip/tree/bee5b7bd92ad3a2646bf44270b914c4543e190eb ；main HEAD 2025-06-18T14:24:09Z；完整tree https://api.github.com/repos/Bernard-Yang/EvolvTrip/git/trees/03e3165989919990627ea0b64c36b957c3dd8993?recursive=1 （truncated=false），仅 README.md (blob fdaeccb7aa9b3d1a12f5bea72049c3a73e756e14) 和 assets/model.jpg；仅main、releases=[]，metadata https://api.github.co
社区/独立证据：未找到可信独立复现，stars非评价。Park et al. Narrative Consistency in LLM-Generated Stories: A Survey（DOI 10.1109/ACCESS.2026.3710595，搜索索引作者版）将其列为 mental-state accessibility & evolution 的代表，而非物理状态代表，非独立实测。https://pith.science/paper/2506.13641 有评述提出QA依赖triples的评测公平性风险，非正式独立复
FILE: r2c-remember-me-research-20261209.md
# WAR-184 · 第一轮 R2c Remember Me 独立深入研究（2026-12-09）
状态：静态研究候选收口，待共同讨论及用户退出确认，不自动进入STAGE。Linear WAR-184及最新R2b退出/共同讨论已核；Eric指定12份文档已发起批量读取，输出中段截断，已获取研究计划、贯穿示例、能力地图部分、R2a尾部与R2b完整内容；未声称逐字读完中段，待补读。遵守两轮研究/资料保全原则，不运行模型、GPU、安装、Astra、业务代码、部署或Git提交。
## 1 身份与固定证据
论文 arXiv v1 https://arxiv.org/abs/2612.02922 / https://arxiv.org/pdf/2612.02922 （实际返回PDF 9页，metadata称10页，会议版189–198页），2026-12-02提交，Alvin Tan, Jay Campanell, Richa Misra, Naina Panjwani, Jessica Fu, Rida Faraz, Joel Walsh，USC及Occidental College。ICCC 2026会议官方录用及议程 https://computationalcreativity.net/iccc26/accepted-papers/ 与 https://computationalcreativity.net/iccc26/conference-program-with-papers/ ，2026-06-29至07-03；不是12月新发表会议论文。论文与README互链。
固定代码 https://github.com/usc-caisplusplus/kg-story-persistence/tree/429250f666206cf199de1af359a330ac77a2c0c5 ，main 2026-06-03T11:31:02Z，tree 1a36d242109bda028d8ca57db92e8dd59e942188，https://api.github.com/repos/usc-caisplusplus/kg-story-persistence/git/trees/1a36d242109bda028d8ca57db92e8dd59e942188?recursive=1 ，truncated=false。11文件：LICENSE, README.md, agents.py, baseline.py, config.py, graph.py, main.py, requirements.txt, retention_analysis/analyze_retention.py, state.py, tools.py。GitHub metadata https://api.github.com/repos/usc-caisplusplus/kg-story-persistence 创建2026-05-22，最后push 06-03，0 stars/forks/open issues，releases=[]，非archived，MIT（实际LICENSE已读）。未发现可信社区复现；网络新闻解读如 https://senrama.com/articles/news/remember-me-knowledge-graphs-character-persistence-llm-stories/ 不是独立质量实证。无原始100故事、图快照、CSV、可追溯配置、测试、固定依赖锁、完整统计脚本；README称统计分析但公开脚本只计算指标导出CSV。证据区分：论文/作者实验、固定源码静态、依赖文档、人工示例；无运行验证。
固定代码 https://github.com/usc-caisplusplus/kg-story-persistence/tree/429250f666206cf199de1af359a330ac77a2c0c5 ，main 2026-06-03T11:31:02Z，tree 1a36d242109bda028d8ca57db92e8dd59e942188，https://api.github.com/repos/usc-caisplusplus/kg-story-persistence/git/trees/1a36d242109bda028d8ca57db92e8dd59e942188?recursive=1 ，truncated=false。11文件：LICENSE, README.md, agents.py, baseline.py, config.py, graph.py
核心为创作→知识抽取→下轮创作的循环，而非一次性剧本分析或完整物理世界模拟。main.py 随机选10种起点和7种叙事弧（Rags to Riches等），ChatOpenAI model claude-haiku-4-5 temp .7，CONFIG_LIST.json需自行配置API。graph.py StateGraph三节点writer/grapher/planning；planning是确定性计数及重置flag，不是LLM专业规划Agent；writer决定自然结尾，最
agents.py create_writer_node: 每章一次强制submit_chapter(chapter_text:str,is_final_chapter:bool) tool call，实际程序读取args并保存chapter_N.txt；首章800–1200词，后续读最近最多3章原文，追加基础第1章、里程碑第6/11/16…、最近3章（排除重复标签章节）、累计角色/组织、相关关系及其他节点/边的文本区块。不是向量检索或多跳RAG，模型
FILE: r2d-stage-research-20261209.md
# WAR-184 · R2d STAGE 独立深入研究（第一轮）
日期 2026-12-09；状态：静态研究完成候选，待用户共同讨论及退出确认。
## 1. 范围、身份与版本
L0 README、Linear 最新文档分层及 R2c 退出评论、L1 STAGE 段、L3 STAGE 段；未加载任何 L2 历史报告。Linear 工具默认返回长描述，此次亦返回了历史内容，实际依据仍为最新入口/决定；后续应限制 fields 与评论数量。本轮只做静态公开资料研究和文档更新。
论文 [arXiv:2601.08510v9](https://arxiv.org/html/2601.08510v9)，初稿 2026-01-13，v9 2026-08-04，39页，Qiuyu Tian 等，东南大学、北京中关村学院、南京师范大学、ZhuiWen Technology。最新标题 STAGE: A Full-Screenplay Benchmark for Reasoning over Evolving Stories。旧 [zhuiwen-ai/STAGE](https://github.com/zhuiwen-ai/STAGE) 与 v1/v2 知识图谱/QA/角色扮演版本分开；v9 正文明确指向 [roytian1992/STAGE_v0 固定提交](https://github.com/roytian1992/STAGE_v0/tree/809ea665783879da77f4f30bf7f5be771525f514)。NKW 旧 STAGE 成绩不可直接与 v9 比较，未回查 NKW 历史报告，必要时第二轮固定评测版本。另有 [HF anonymous-stage-dataset/STAGE](https://huggingface.co/datasets/anonymous-stage-dataset/STAGE) 卡片列出 script.json 和旧版 tools，viewer 失败；未证实与 v9 同版本或权限相同，不混用。
公开新仓 README、EVALUATION.md、manifest 与实际代码抽查；网页显示 0 stars/0 forks/无 release，未找到明确独立复现或正式录用证据；不是质量负面证明。论文授权 arXiv 非独占许可；§8/A.1 STAGE 自创资产仅非商业研究、注明来源；原剧本权利归原权利人，v9 仓不分发全文，需按来源条款取得并匹配 script.json。manifest 无独立 LICENSE 路径；不认定通用开源许可，不直接嵌入业务代码。旧仓/HF 可能分发剧本，未下载。
公开新仓 README、EVALUATION.md、manifest 与实际代码抽查；网页显示 0 stars/0 forks/无 release，未找到明确独立复现或正式录用证据；不是质量负面证明。论文授权 arXiv 非独占许可；§8/A.1 STAGE 自创资产仅非商业研究、注明来源；原剧本权利归原权利人，v9 仓不分发全文，需按来源条款取得并匹配 script.json。manifest 无独立 LICEN
