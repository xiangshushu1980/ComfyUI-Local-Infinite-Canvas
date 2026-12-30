# R3h CineCrew · 第一轮静态研究（2026-12-10，待共同讨论）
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
## 4. 增量与能力地图（研究判断）
CC-01 Baseline优先：叙事/表演意图、摄影设计、工具生成条件分离，保持同镜头关联，避免语义判断与提示词混写；与PACE/Camera Artist重合，增量为实际分层生产协议和消融。不是传统剧本中间件或完整DSL。
CC-02 Baseline优先：从人物主观/目标到可观察表演、声音和资产引用；实体身份与当前可见状态分离，镜头反向提出所需/不应出现参考。与FA/VC/Narra重合，新增声演消费persona和稳定资产到编译连接。不得把人格摘要等同完整认知/观众模型。
CC-03 Baseline优先：稳定短ID/资产有效性与覆盖检查，失败清楚返回；轻量共享镜头/资产契约，局部修改时列受影响的镜头。后者为H迁移，非CineCrew已证版本依赖图。与现有CLI/PACE互补，避免自动删除关键引用。
CC-04 专业增强：生成前邻镜审查、生成后首帧/视频内容审核分层，区分修正计划/参考/提示/重生成；限定次数，失败人工确认；当前只设计第二轮文本审核对照，后续有授权才执行生成。与VC/SG/SB重合，CineCrew实际双门与消融提供新增证据。
CC-05 参考：CineCrewEval分叙事/镜头/表演/物理/身份/道具/布局/交接/画质，适配短片人审；固定规则库和可配置角色供工程参考。
CC-06 暂不采用：整套FilmDSL/固定角色级联/每镜强制首帧/自动全片重生成或复杂动态Rulebook；未证短片优势，且已有功能可能重复。
与PROSE的区别：PROSE偏真实专业导演方法，CineCrew偏跨角色执行与质量交付；与ShotBench单镜词汇/连续性互补而非替代；PACE几何约束更细，CineCrew不证明精确几何；现有Director Skill仍需盲评，未重读其完整内容。本轮不新增专业摄影规则、不冻结职责。
## 5. 四场钥匙 H（人工推演非运行）
同一盒/钥匙资产ID；9点盒有钥匙，小明所见；中午老林否认（话语而非事实），表演仅可见克制/停顿等候选，不补造动机；下午盒空，小红怀疑小明，参考为空盒；10点回叙老林取钥匙，盒从有到无。叙事层记录讲述/故事时间与观众所知，摄影层决定何时显示、禁止提前露出取钥匙事实，生成层决定所需空/有钥匙参考与提示，审片检查道具误现/重复、揭示泄漏及角色反应；镜头风格不能只靠资产一致性。此扩展由既有Narra/SB/PG等消费需求推导，不是CineCrew原生双时间/认知模型。
## 6. 证据索引与后续
原论文 https://arxiv.org/abs/2609.07720 ; https://arxiv.org/html/2609.07720v1 §3/4 ; https://arxiv.org/pdf/2609.07720 PDF第11、12、14页截图核表2/4及Fig4；Springer https://link.springer.com/book/10.1007/978-3-032-37023-5 ; https://jiabenchen.github.io/cinecrew/
固定仓 https://github.com/Ironieser/CineCrew/tree/3eac773704088f65ae2e24054c48fccbd4172f2d ; DEV_NOTES.md/README.md（文档映射）；静查 blobs pipeline_settings d35e44ba1d15b4c39dde76f56cd3b82358fc9f55, src/pipeline.py efed877ef14dc7cd9b6129504625b6f34fb7c4d7, src/engine/base_agent.py e2c939e26aa25f0bc75837342ec85806b0244862, src/schemas/blueprint.py 313c3485a441a82a2255d0417de0bc5e90378426, dsl_validator_agent d9b0fdae5b7e4e387dc47a3b0aa60515cdd2f349, technical_director_agent 4c384a5ecaeb08b4d93d460f0dcbedf89881d1cd, dailies_reviewer_agent 8172b14dfe94a5a071f4f2b4b47ca3e270b5504d, visual_judge c45bf785b11899792cb43876c0a6986f403c1d56, production_operator_agent 0d1204b7ac71f5af3ea24e300fa70c79259c8534, src/skills/memory_loader.py 01200cecb1c175de01d29a0048eb82fd77b6ab8d, LICENSE dee2d55148d849058a8b0543afa4d7c845041764. 限静态选定类/方法/配置，非全仓审核。作者主页 https://jiabenchen.github.io/ https://sixundong.com/ https://zhouqqhh.github.io/ https://people.csail.mit.edu/frankzydou/ https://people.csail.mit.edu/wojciech/bio/ https://www.cics.umass.edu/news/gan-receives-nsf-career-award ; I https://arxiv.org/abs/2611.37030 https://arxiv.org/html/2611.23950v2 . 原件未本地复制。
建议本轮收口（待用户确认），下一独立小说/故事影视改编（AD-01–05）；必要R4聚焦轻量数据中心/全文+Skill与LightRAG定制、身份状态/依赖/修订检查、按需检索，限查Continuo/VOL的账本/编译证据（不扩成全流程研究）。第一轮综合归类后第二轮先强Chat同陌生短素材，对照A/B/C及轻量分层、参考交付和独立审查；再按实际缺口比较专业能力或工程方案。无模型/GPU/Astra/PI、Skill/业务代码/部署/架构冻结或自动推进。

## 7. 用户退出决定（2026-12-10）
用户确认本轮收口，认为小说改编目前超前，不必继续，现有技能已经足够丰富；先具备短片理解及拍摄能力。AD延期并保留历史研究候选，不启动R3i。下一步建议仅核必要R4缺口后归类并进入第二轮Baseline验证；不新增全流程研究，不冻结架构。
