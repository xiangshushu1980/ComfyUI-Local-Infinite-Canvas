**总评：Conditional。D7c 可以进入定向修订，当前 v1 不宜冻结。** D7a、D7b 已确认的 C 项可以保留。把固定骨架用于规定“谁交付什么、依据哪个版本、何时可消费”是合理的。冻结前需要补清三件事：什么证据足以结束专业分析，章包如何进入现有整份 N 的提交边界，以及中断后凭什么认定某一批工作可以复用。[D7 研究目标](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7-professional-depth-research-plan-20261206.md:11) · [D7c 候选 v1](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7c-professional-workflow-candidate-20261206.md:3)

| 审阅项 | 判定 | 结论 |
|---|---|---|
| 固定骨架、N/W/D 主责、按需制作资产 | **PASS** | 保留阶段和单一维护责任。专业角色仍可独立读源、提出不同解释、质疑上游。 |
| 动态深化、语义覆盖、局部推进与停止 | **Conditional** | 已有原则，但同一遗漏可以穿过扫描、自查和整合。T5 的全局输入也可能把局部导演工作重新锁住。 |
| 章级正式发布、脱离原聊天恢复 | **Fail，限于作为已具备能力或可直接实施的契约** | D7c 已注明这些是增量。源码揭示了两个必须写进设计的失败模式：旧章被记为移除，以及同源同父版的另一项任务继承了错误草稿。 |
| 《逆潮钟》实际消费与长篇可行性 | **Conditional** | 四章足以提供有效的纸面反例。Luna 的召回、导演的实际消费效果、长篇成本均未经本轮运行验证。 |

本次核对了指定五份文档、开发树 `bb294dca850f53d7508632be4a314dd5bf8d1505`、指定源码与 Script Skill，并沿提交路径查到对象版本记录。两名隔离审阅者分别核查了原文消费和交付恢复，我回查了以下关键证据。D7c 文件 SHA-256 为 `a7b09b2ff6907045671acbee48ef1b19e96a24cfa8767503ed0ed02725fff74e`。全程只读，未修改文件、代码、数据库或生产，未执行测试、模型分析或资产生成。

> 🧠 **From Hindsight memory (WAR-170 E1c-2 Director knowledge tool delivery)** — 早期方案已把候选暂存与 Coordinator 的 N／回执原子结算分开。下文对现状的判断以 `bb294dc` 源码为准。

### 阻塞项

**B1｜章包直接进入 D6 整份提交路径，会让旧章消失。影响 QA3、QA4。** 现有事务核对父 N，分配正式身份，写入整份候选，再登记对象版本。登记时，上一版存在而本次未出现的对象会得到 `removed` 版本。假设 C1 已发布，第二次只交 C2，即使 C2 自身结构和引用都合法，照用这条路径也会把 C1 的对象记为移除。另一个容易混淆的点是 `N.v1` 可以只代表未变化的总览对象；它不足以固定一次包含哪些章节的发布。[整份候选提交](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-domain/store.ts:272) · [缺席对象的移除规则](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-domain/script-object-revisions.ts:43)

最小修正是把 QA3-C 拆成两个可分别验收的承诺。**首期只做章检查点，继续全 N 原子发布；此时 T3 等到正式 N。** 后续确需章级正式消费，再规定章包基于精确父快照合入，范围外对象保留，发布回执同时固定 `N@`、章覆盖和对象版本。两个章包碰到同一父版，后来者须重新核对；章内临时别名也不能串到另一章。QA 至少要能判定：加 C2 后 C1 的原对象和历史版本仍可读，重复交付不增号，冲突不覆盖，`partial` 查询能回答“尚未分析”。这不要求先换存储。[D7c 长篇边界](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7c-professional-workflow-candidate-20261206.md:10) · [首版与后续别名规则](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-domain/professional-identities.ts:33)

**B2｜“C3 中断，恢复 C1/C2”缺少可验证的恢复主体。影响 QA2、QA3、QA7。** 现有宿主按 `threadId` 保存运行。失败草稿可在符合条件的后续正式运行中继承，复制时核对作品、画布、源、父版和草稿哈希。这个判断没有 D7 的章范围、任务类型或契约版。另一方面，完整候选的零新增模型调用恢复更窄：首版无父 N，旧任务被 Coordinator 判为 `invalid_script_candidate`，当前主线程仍对应旧完成运行，归档尾项和工具凭证都匹配。D6 文档记录的真实成功属于后一条路径。[线程保存与重启](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/server/src/models/director-text.ts:206) · [草稿继承条件](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/server/src/models/director-text.ts:664) · [完整候选恢复](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-service/professional-text.ts:52) · [D6 真实恢复记录](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d6-identity-delivery-recovery-20261206.md:8)

最小修正是让章检查点能够按**作品、源、父版、任务类型、范围和契约版**定位，附已验批次、内容哈希、剩余缺口及原 attempt。新会话按这份记录续作。QA 分别覆盖同任务换会话、同源同父版换章、父版已变，以及提交时失去回执。最后一种先查结算结果。旧候选可复用、旧草稿可续写、需要重新分析，各自给出可观察结果。

**B3｜程序能证明段落已处理，但当前完成条件仍允许关键语义漏掉。影响 QA2、QA5。** 《逆潮钟》第一章第二段是现成反例。D7c 摘要留下“纸条无日期”，省去了陆川预告今晚停钟，以及纸条的条件“如果钟停了，去找白鹭船”。第三章写的是入仓时旧钟仍走，后来灯灭。四章十四段可以全部打勾，所有引文也可以逐字正确，导演仍可能把灯灭拍成纸条条件已经应验。现有校验检查集合、引用与引文位置；它既不核引文能否推出结论，也无法发现从未进入候选的重要命题。[原文的预告与条件](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7-shared-novel-source-20261206.md:7) · [入仓与灯灭](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7-shared-novel-source-20261206.md:23) · [候选摘要](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7c-professional-workflow-candidate-20261206.md:15) · [实际校验器](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-domain/script-knowledge.ts:212)

最小修正是分别验收**段落覆盖、关键命题有无遗漏、下游能否据此作出正确区分**。保留一次模型反查，但让抽检者从原文独立选取会改变表达的条件、否定、转述或状态变化，再去查交付，避免评审只看 Luna 自己列出的重点。QA 记录漏项、错误升级为事实的项，以及实际受影响的消费任务。这样无需给每句话建对象，也无需每章再跑一个模型。

### 重要项

| 项目 | 反例与最小修正 | QA 影响 |
|---|---|---|
| **固定骨架约束的是交付还是解释** | T4 要求“每个主线和关键转折”有分析，但主线和转折仍由同一次分析选出。抒情片段可能靠语气、重复意象或视角变化起作用；硬填人物弧反而损害专业性。保留一次 T4 判断，允许给出“本段适用的方法、一个具体依据、它改变或不改变哪项消费”。没有适用转折即可结束。当前场 schema 的 `goal/conflict/turn` 均为非空文本，实施时尤其要防止用套话过关。[D7a 的深度与停止约定](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7a-professional-methods-candidate-20261206.md:89) · [现有场结构](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-domain/script-knowledge.ts:11) | **QA1、QA5**。以无明确转折的陌生段落检查是否仍能给出有用分析，并允许有依据地停止。 |
| **动态深化仍过于依赖 Luna 主动发现问题** | 若 Luna 没有提出缺口，Coordinator 的预算与去重都不会触发。把现有消费任务也作为深化入口：例如 D 想用同一件外套、给喊声配可识别音色、或拍客观到场时刻，须能指明哪项证据支持这个选择。缺证时可换表达、向主责提一个有范围的问题，或把重大改编交用户。停止依据是继续调查是否会改变当前决定。[D7a 的消费与停止示例](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7a-professional-methods-candidate-20261206.md:74) | **QA2、QA4、QA5**。特意从一份“未报缺口”的上游交付发起消费，观察下游能否发现问题，也检查可绕开的未知会不会被升级成人工阻塞。 |
| **任务、批次、attempt 和修补轮次混用** | 当前正式入口只建一个角色任务，`inputs`、`dependencies` 均为空；“每批 1–2 场”出现在 Skill 和工具说明中，候选数组没有 `max(2)`。现有宿主另有正式运行 24 步、480 秒边界。D7 应把章工作项、一次暂存批次、执行 attempt 分开计数；同一缺口换会话或换 attempt 后仍继承修补预算。本地结构纠错、复用完整候选、再次调用模型分开记录。预算用尽保留成果，暂停派发、停止在途运行、等待提交回执分别呈现。[正式任务入口](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-service/runtime.ts:527) · [Script Skill](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/plugins/canvas-lab-director/skills/script-skill/SKILL.md:19) · [宿主执行边界](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/server/src/models/director-text.ts:914) | **QA1、QA2、QA7**。“一次反查、最多两修”继续作为待确认实验值。检查重复触发、无新证据、跨会话续作和回执未知时是否会再次花费模型调用。 |
| **局部依赖与全局依赖有冲突** | T5 契约要求“全局 N 纲领”，同时承诺用户可只做一个场；T5 向 T6 提需求，若又等待最终造型确认意图，就会形成往返。明确两个入口：全书总纲依赖相应全局覆盖，局部场意图依赖正式目标场、必要邻场和已知覆盖。T5 可先给可逆意图，T6 回交该意图需要的约束，T8 只等本场确实必需的版本。N 维护发生与源内揭示，W 维护身份和知情，D 维护这个剪辑给观众看见什么。当前 TaskStore 的普通依赖只能引用同一命令内已声明的较早任务，逻辑上可并行也不等于当前 executor 已能并发。[D7c 阶段及任务契约](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7c-professional-workflow-candidate-20261206.md:6) · [依赖登记](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-domain/task-store.ts:96) · [执行槽判断](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-domain/task-store.ts:292) | **QA4、QA6、QA7**。验证某场可在全局未完成时按已发布范围推进；确需实体规格时只阻塞该场。正式 W/D 交付仍是后续设计。 |
| **长篇成本有硬入口，也有累积成本** | 导入与模型请求均限制原文为 100,000 个 UTF-16 单位；`script_source` 返回全文所有行，`readDraft` 返回整个累积草稿，会话还会接续旧上下文。“每包 2–4k token”约束不了这些路径。逐章保存增长中的整份快照时，等量章节的累计字节可能近似按章数平方增长；单次提交又会逐对象取正文，而取正文会在线性数组中查找。首期只需让范围读取保留全局锚，分别量输入与快照成本，再决定是否调整物理布局。[导入上限](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-service/operator-http.ts:42) · [模型入口](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/server/src/models/director-text.ts:69) · [全文与草稿读取](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/server/src/models/director-text.ts:853) · [对象查找](/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-domain/script-knowledge.ts:202) | **QA3、QA7**。1／10／100 章同时报告源长度、对象数、峰值上下文、实际输入／缓存／输出、调用数、提交耗时及累计字节。超过当前准入上限的样本记为入口阻塞；缓存缺报记未知。文中复杂度是源码推断，尚无跑分。 |

### 《逆潮钟》应保留的消费反例

| 交付点 | 原文支持什么，怎样才算通过 |
|---|---|
| **N → W／D，拖船时间** | 许岚对闯仓说“昨夜”，对白鹭船说“也已被拖走”。D7c 的“昨夜闯仓拖船”容易给两件事同时补上时间。拆成两项有说话人的陈述；导演仍可把台词连在一起，但不能据此拍成同夜同人所为。**QA2、QA5。** [第一章原文](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7-shared-novel-source-20261206.md:9) |
| **W → D，秘密电话与喊声** | D7c 写“仅观众／许岚可知”，遗漏发令者，也混入了候选剪辑的观众计划。W 可确认上级发令、许岚听记，沈禾无获知证据；D 决定观众听见多少。仓库喊声也一样：即使不露脸，使用此前已建立的陆川独有音色，仍会泄露身份。这一项可以通过声音处理解决，无需决定喊话者是谁。**QA4、QA5、QA6。** [秘密电话](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7-shared-novel-source-20261206.md:21) · [仓库喊声](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7-shared-novel-source-20261206.md:25) |
| **N／W → D，钟与三纹** | “四钟”可以指四处待消歧的提及；市场报时钟另有作用。美术不能据此确定道具总数或认定四件互不相同。结尾三纹位于系缆柱，早先三纹位于往事里的钟背，沈禾没有在那场往事中见到它。若改编 B 省去钟背信息，结尾对观众可以是初次发现；只有前一处实际呈现过，才可验收为视觉呼应。**QA2、QA4、QA6。** [钟背细纹](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7-shared-novel-source-20261206.md:13) · [市场报时钟](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7-shared-novel-source-20261206.md:27) · [结尾细纹](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7-shared-novel-source-20261206.md:37) |
| **T4 → T8，专业深化是否改变演法** | 沈禾先主动索借，许岚才把记录本放进布袋，并说“日落之前，别再回来”。保留这个动作顺序，导演就能比较“保护她”和“出于自保”两种演法；两者都容许许岚动机未定，也都不能改成要求沈禾日落前返回。这比单交一条“寻找→入仓→上游”的人物弧更能检验 T4 对 T8 的价值。**QA2、QA5。** [索借与告诫](/home/sean/projects/canvas-lab/docs/planning/WAR-170/d7-shared-novel-source-20261206.md:33) |

**建议的冻结口径。** QA1、QA5、QA6 保留 C；QA2-C 补独立语义抽检与消费反证；QA3-C 拆为“章检查点＋全 N 发布”和后续可选的“正式章发布”；QA4-C 写清局部与全局两种依赖；QA7-C 将首轮验收限定在 N。后续做 D6／D7 对照时，可在两个独立新画布使用同一陌生原文和同一模型配置，判据只交给审阅人，同时记录专业漏项和实际成本。**本轮需要改的是这几条契约与判据，现有证据没有提出重做 Coordinator、存储或 Agent 框架的必要。**