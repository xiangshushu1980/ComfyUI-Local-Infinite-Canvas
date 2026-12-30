# WAR-184 R1a NKW · 研究记录（含第二轮，2026-12-09）
状态：静态研究/共同讨论；非架构冻结或实测。
## 证据
论文 https://arxiv.org/abs/2606.05724 (2026-06-04)，索引正文 https://academ.us/article/2606.05724/ §3.2-3.3, §7.1-7.4, Table 4/12/22。直接 PDF 未取得。GitHub https://github.com/roytian1992/NarrativeKnowledgeWeaver 固定 main f726d40b8763df2bc9a7e6d2f64c4f8492a6b2b1 (2026-04-10)，早于论文；API 5 stars/2 forks，无 release，未见 LICENSE，tag 未核实，无独立创作实测或可靠社区复现。不能直接复用代码。以下源码路径均相对该 commit。
## 源码确认
- main.py L40-115：切块、实体关系抽取、refine、属性、交互、SQL、图加载；episode→关系→SABER→trie→storyline；入口 limit_documents=50, pair cap 200000, similarity .55。JSON-first，NetworkX/Chroma/SQLite。无须照搬全套。
- core/builder/graph_builder.py L569+ prepare_chunks, L870+ extract, L1132+ refine, L1198+ basic info, L1761+ properties, L1943+ interactions；原文索引 doc2chunks.json。schema/default_entity_schema.json（task_specs 下）：Character/Event/Location/Occasion/TimePoint/Object/Concept；Event polarity 是正负中性而非命题真值；interaction schema 排除普通被动道具作为交互对象。非完整物体状态机。
- core/builder/narrative_graph_builder.py L325-385：按文档内 parts 更新 episode；L386+ support edges；L588+ 候选对；L896-954 LLM 判方向和类型；L1017+ 破环；L1126+ chain；L1200+ story card；L1352+ story relations；L1529+ graph load。论文聚合含 event/interaction/occasion 与跨场叙事，公开代码按 doc 的 Event/Occasion，不能等同。
- task_specs/prompts/aggregation/extract_episode_entities.yaml：原文+事件 ID→name/description/related_events/related_occasions；同文本、场合、短程时间/因果优先。extract_narrative_relations.yaml：单对单关系，方向可反转，证据不足 NONE，置信度与理由。prune_causal_links.yaml：只有间接路径覆盖直接边含义才删除。extract_storyline_entities.yaml：链→name/description/impact/key_characters/key_locations；不引入链外事实，不作纯主题或心理揣测。core/algorithms/chain_extraction.py L193-273 bounded DFS, L274-382 trie, L385+ min path cover；cycle_break.py L100+ SCC,L187+ LLM triangle prune,L451 SABER。
- core/functions/tool_calls/composite_tools.py L643-920 NarrativeHierarchicalSearch：query/top-k→故事线→情节→事件→doc evidence；缺 storyline fallback episode；返回分块文本。L1406/1920/2190 有实体轨迹、事实时间、蕴涵约束工具入口，尚未逐条验证。README_zh.md：Python QuestionAnsweringAgent.ask；单轮 retrieval-first；无统一 QA CLI。JSON 可直接被程序消费。数据目录 knowledge_graph、narrative_graph（episodes/episode_relations/DAG/storyline_candidates/storylines/support edges 等）、narrative_interactions、sql。
## 第二轮：专业单位及边界
Scene=时空表演单位；Beat=局部表达变化（本项目对照，不是 NKW 原生节点）；Event=事情；Episode=内在连贯的局部情节；Storyline=由情节链归纳的推进脉络，不等于角色弧/主题/观众信息线，不保证穷尽主支线。论文 §3.2、7.1：先找事件聚合，再候选边（causes/elaborates/precedes），SCC 删除弱边，三角冗余由 LLM 裁决，程序枚举有界路径与 trie 共干分支，LLM 归纳卡片。DAG 不是故事/讲述双时间线，时间邻接不等于因果；LLM 置信度非校准概率；不能机械删去有独立意义的直接边。
钥匙例：9点放钥匙/小明目睹，10点老林取走（第四场回叙），中午向小红否认，下午小红见空盒并怀疑小明。可能的 episode：建立位置、钥匙转移、错误陈述、发现与怀疑。真实去向链：放→取→空盒发现；否认是否导致怀疑不能确定，不可把时间先后当因果。Storyline 卡片示意：钥匙转移与真相揭示；impact=观众知道老林取走，但小红仍未获真相（原文未说明她获知），动机未知。独立认知/观众揭示线为 Canvas 候选，不声称 NKW 原生输出。导演第三场需要空盒及怀疑反应，不能提前泄露第四场；实体参考同一铁盒/钥匙，有钥匙/空盒状态、取出动作，外观未指定。都是人工推演，非 NKW 运行。
## 消费与论文证据
程序取已知 ID 的邻域、原文和支持链；LLM 按问题组证、检查说话者/真值/时间/范围、再作创作决策。论文 §7.4 阅读卡在取证后执行（不新增事实），含角色认知、时空一致、因果路径、原文槽位、触发/尝试/结果。公开源码未完全对齐新论文。导演问“第三场为何怀疑小明、哪些镜头不能揭示真相”应同时取第一/二/三/四场，区分实际/角色/观众；不可把最后一场真相赋予小红。
作者 Qwen3-235B STAGE Table 4 Overall: 全量70.12%，无情节聚合64.81%，无图工具63.95%，无阅读卡65.41%，无属性67.15%，无refine66.51%。分项无聚合→全量：时间40.73→53.39，因果动机56.10→64.36，人物85.68→87.31，叙事推进46.23→50.25。Table22 follow-up 0/1/2轮 61.26/67.80/70.12（均有首轮召回）；不等于全文直读对照、独立复现或视觉质量。用户确认分析阶段以 Luna 级别及 Strata、所述 Qwen 系列强模型为目标；不把小模型结果当主依据，不断言具体模型等价，未跑模型。
## 与现有基线及候选能力
Eric WAR-174 worktree HEAD 0ce98ac；i9-r3-semantic-contract-frozen-20261208.md、short-film-simple-contract-20261208.md、script-narrative-details.ts / script-query.ts / script-review.ts 入口已读。T1 事实/claim/时间/视角/揭示/锚；T2 整合；T4 方法/正式N+MD。NKW 增量为中层情节、跨场链与分层回查；Canvas 对真值/来源/未知/版本的设计更严格，但不等于模型实测通过。
候选：A 全文+专业阅读卡；B 事实与证据+按需情节/叙事线（可保存有价值结果）；C 预建完整索引。后续用同强模型/陌生素材/同预算比较镜头表达、实体状态、遗漏、修订成本，不以 QA 分数代替创作结果。当前不决定 Schema、角色、顺序或预分析范围。不改业务代码，不运行模型/GPU/Astra，不进入R1b，等待共同讨论。
