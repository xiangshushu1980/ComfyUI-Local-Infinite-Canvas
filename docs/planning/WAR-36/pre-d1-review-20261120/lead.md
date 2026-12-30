# WAR-36 D1 前主审裁定

2026-11-20，Eric。**裁定为 `targeted-revision`。保留方案 C、严格局部 scope、D1 单独授权三项已定决定。** 用户最需要看到的改进有两处。一是让尚无镜头的场景也能从已确认的创作意图走到可审阅的第一版，并能解释为何选这套镜头。二是把局部修订的授权从“某段 JSON 路径”落实到“在这个版本上，允许对哪一镜做哪种事”。两处都可以在现有契约上解决。WAR-36 维持 Backlog，WAR-33 对它的阻塞、它对 WAR-42 的阻塞维持。此次审阅没有签署 A/B 或 D1。

## 证据和裁定范围

我全文读取并独立核对了 ADR 尤其 §8–9、D0.4、D0.5、WAR-89 的 Shot/Review 阶段卡，以及 WAR-35 发布标签的 Schema 与样例。三个指定文档的 SHA-256 依次为 `36b10c74b44a28e9260d226e091c39fe23b68e65f25998b73767898a48d771ca`、`9329dd8be4f679ef1a99fe9aad13cbd7d1f1d53da011990752a62d02374b31aa`、`603a67b1026e6bf1fd85e9e496de22e6a5d7423f04ee9173f6882596510f2026`。标签 `director-plan-v0.1.0-design-freeze` 指向 `f00be854382259a3dc8f7aff4958570807b4a6fc`，Schema SHA 为 `b14149c0bd79e3bca1b17ea21f2949e408cca770fb3d49549c5d85ff647538e7`。我已阅读全文并校验独立报告 A、B 的 SHA，分别为 `28aa0a27f528b5ee6b113e2e2d3f90effb940b474c4d21bf3fef3a1cc87aed69`、`9b8cb54cc8b6bc56121532ed7f86590a9f8f527929ddfb64be1eceb127ad0c8d`。

| 证据 | 能支持的结论 |
| --- | --- |
| 标记版本的 Schema、两镜狐狸与无 Action 样例、D0 源码 | 能核对字段与不变量。狐狸两镜都覆盖腾空，只有第二镜登记落地。 |
| 既有 D0 16/16，B 的只读重放与额外内存反例，主流程同模块的独立检查 | 16 个既有断言可通过。B 复现了重排夹改、目标错配、旧依赖丢失、来源不符和倒序阶段仍获接纳等反例。我核对其代码分支与发布数据。这些结果适用于研究工具，将它直接当 D1 验收器会漏错。 |
| WAR-90 R2 的真实模型 + 合成反馈 + 用户认可试点文本 | S02 实改，三镜逐字不变。试点受理不证明共享动作接得上，也无正式受信身份。 |
| WAR-95 旧八镜代理中的实测 + D0.5 单次手工推演 | 可量化两项 T1 几何代理均退步，T2 仍漏；支持专业建议拒绝本次机位。未测观众是否辨认，亦无该案例的 typed Plan。D0.5 的 8/8 只核对输入证据。 |
| A 的不同拍法、下文首版与跨镜验收策略 | 为待验证的专业方案和反例。没有在本次运行首版 Planner、真实导演 Agent、媒体或观众实验。 |

证据入口见 [ADR §9.1](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:254)、[WAR-90 实测](/home/sean/projects/canvas-lab/docs/planning/WAR-90/canvas-real-model-feedback-20261117/README.md:10)、[WAR-95 几何试验](/home/sean/projects/canvas-lab/docs/planning/WAR-95/closure-20261117.md:14)、[D0.5 手工演练](/home/sean/projects/canvas-lab/docs/planning/WAR-36/d0-5-war95-skill-evidence/review.md:28)。

## 必须定向修订

**P1 · 初次规划和局部修订分别写清入口。采纳 A。** 初版从可验证的 Story、A、Beat/Blocking、场景约束及当前创作授权出发，允许零个既有 Shot，交付隔离候选和整场双向覆盖。修订入口须指向可验证的直接父、稳定目标、原始反馈及可写操作。两者均用同一 Shot 阶段知识。冻结的 Shot 仅必需 id、primaryPurpose、visualDesign、evidenceCriteria，能容纳探索草案。交付时按任务检查依据、声画时机、动作接续、遗漏和仍待实测的部分。无需加公共必填字段。源→镜头检查关键事件、原话、声音、知情转折和结尾是否在恰当时间有承载；镜头→源检查每镜是否添加了无依据的行为。例子是“周问话使林停手”，两件事都写到但先停手后问，仍破坏表演因果。无 Action 的怀疑 Beat 可以靠停顿或反应成立。局部修订只展开受影响的交付责任。[ADR §3、§5](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:46) · [WAR-89 整场/局部审阅](/home/sean/projects/canvas-lab/docs/planning/WAR-89/director-skill-v0-candidate/references/review-method.md:11)

**P1 · 给专业多解可反驳的选案标准。采纳 A，限制适用面。** 8 秒同一狐狸输入，关系镜贯穿可以保持河岸位置、起跳和落地的因果，代价是落足细节小。腾空中切向落地可让观众看清足与岸的关系，代价是跨切方向、速度和动作阶段需接得上。两案可选，须指出观众凭哪一画面/声音得出结论、丢掉了什么、什么观测会使选案改变。另用超过 15 秒的单场景串联早段信息与晚段反应，核对跨时间的因果和表演，镜数、拍长与 H3 执行单元分开。固定上游事实，隐藏示范镜序、期望答案与评分提示。两种拍法是一次有分歧任务的评审样本；简单镜头无需总产两案。独立专业审阅指出不同解法的损失，不以术语密度或与模板相似程度打分。文本展示可信观看机会，认可表演/实际可读性另需相应证据。[ADR 规划验收](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:110) · [WAR-89 Shot 阶段卡](/home/sean/projects/canvas-lab/docs/planning/WAR-89/director-skill-v0-candidate/stages/shot-plan.md:5)

**P1 · 在可信父上绑定授权操作、目标和字段；先验证来源，再比较内容。采纳 B。** 仅允许重排却在重排时顺改主旨，当前研究函数只报 `/plan/shots`；请求 S02 却把 allowed 指向 S01，也会接纳 S01 实改。首个 D1 切片可直接拒绝所有镜序/成员变化。以后支持结构授权时，须按稳定 ID 分开比较成员、顺序和每镜内容。按受信父的 planId、revisionId、Plan 内容指纹和 hashRule 解析授权，不采信提案带来的授权路径、来源快照或账本。父内容指纹依 WAR-35 P-JCS /1；源字节依其来源绑定独立核对。仅换根 sourceSnapshots 文本却得 NoChange、数字 4 改 4.0 得 Candidate，表明同一套 Python 比较无法兼任两种校验。JSON 语义相等应保持 NoChange；故事源变动须在来源核验处分流。先在同一父上比创作内容，有实际可接受的变更才派生候选身份和直接父绑定。NoChange 保留风险记录与父身份。[D0 比较与 ScopeGuard](/home/sean/projects/canvas-lab/docs/planning/WAR-36/verify_revision_d0_cases.py:36) · [冻结的 Plan 身份规则](/home/sean/projects/canvas-lab-worktrees/war-35-v0-freeze-preflight-20261117/docs/planning/WAR-35/director-plan.schema.v0.1.0.json:884)

**P1 · 影响要沿旧、新依赖追到承担任务的镜头。采纳 B 与 A 的连续性对照。** 若 S02 去掉某段动作，较晚的 S05 仍负责完成它，从候选的 S02 加相邻两镜出发会找不到旧动作和 S05。用父/子相关引用并集反查 Action、StateDelta、剪接、已表达的信息和声音责任，列复检对象、原因、方法、现有证据状态。悬空 typed 引用和倒序 phaseSpan 可确定性拒绝。狐狸两镜都覆盖 airborne 是合法动作中切，只有一次落地 completion；不能把共用阶段判成动作重演。自然语言里的“周已认出钥匙”若与明确事实相反，应指出矛盾并拒绝此提案；若只是把林低头后切到钥匙，存在 POV 误读风险，用动作接续、身体归属、轴线解释，留待观看复核。影响依赖未形式化时保留保守待查，绝不因复检自动改写 S05。[D0 影响函数](/home/sean/projects/canvas-lab/docs/planning/WAR-36/verify_revision_d0_cases.py:74) · [冻结狐狸跨镜动作](/home/sean/projects/canvas-lab-worktrees/war-35-v0-freeze-preflight-20261117/docs/planning/WAR-35/cross-shot-once.example.v0.1.0.json:153) · [WAR-89 误读和切点](/home/sean/projects/canvas-lab/docs/planning/WAR-89/director-skill-v0-candidate/stages/shot-plan.md:7)

**P1 · 四结果给一个主结果并保留所有实差和冲突。综合裁定。** 合法非空实差、来源和 scope 可核时可进入 Candidate，允许专业建议退回。没有工程实差且有专业依据时才给 NoChange。若用户目标本身必须改变已确认的故事、知情顺序或 Blocking，给 NeedsUpstreamChange 并列上游决策点。若用户只想“钥匙更清楚”，模型自行让周认出钥匙，应隔离这个坏提案；用户完全可以在原范围再择拍法。候选同时改上游又暗改邻镜时仍需完整披露两处，明确当前不能提交、标明上游建议。版本、输入、关键来源、语义 Ref 或权限不成立时给 Blocked，提供最小修复前提。涉及专业叙事判读时，Runtime 验证可核事实并记录异议，不宜承诺自动读懂自由文本。正式接受仍交用户及受信审批边界。[ADR 四结果](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:208) · [D0 结果分支](/home/sean/projects/canvas-lab/docs/planning/WAR-36/verify_revision_d0_cases.py:111)

**P2 · 部分接受与几何反馈按可观察证据表述。采纳 B 的派生要求与 A 的措辞修正。** 部分接受绑定原隔离候选、直接父、用户所选变化；从父重建新候选，重新查关联字段、风险和原证据适用性。原试验手写一个只含单字段的副本，只证明重算差异的形状。若切点理由依赖已被撤回的机位，不能把剩下半段当作已审。WAR-95 只改 camera:shot02，T1 无挡采样 2/9→1/9，投影宽 25.67→24.92 px；T2 候选仍漏 1/9。两项代理均未支持“首次露出更清楚”的反馈目标，足以建议退回，但原案仍缺真实观看证据。相同的 Shot03 f40 静帧无法关闭两镜的动作、遮挡持续时间与人物知情复检。旧八镜无正式 Plan 绑定，记普通交互“保留原案”，formalResultKind 为 not_applicable。D0.4 §4 中的 NoChange 口语示例以后续 D0.5 的修正为准。[D0 部分接受样例](/home/sean/projects/canvas-lab/docs/planning/WAR-36/verify_revision_d0_cases.py:184) · [D0.4 四结果](/home/sean/projects/canvas-lab/docs/planning/WAR-36/war95-3d-evidence-to-shot-decision-d0-20261117.md:63) · [D0.5 修正](/home/sean/projects/canvas-lab/docs/planning/WAR-36/d0-5-war95-skill-evidence/review.md:36)

## 四层责任与最小成本

| 责任 | 交付与边界 |
| --- | --- |
| Director Agent 与 WAR-89 阶段知识 | 推断观众如何从前后镜、表演与声画获得信息；给出镜头职责、拍法、切点依据、真实替代损失、可观察证据和未知。已有 Shot/Review 卡先做针对性回归，只有跨样本暴露稳定缺口时再考虑改 Skill。 |
| Context Builder | 初版投影场景骨架与必要原文；局部保留原始反馈、允许路径、目标和会影响决定的邻近及非邻近事实、被否决理由、开放风险。按需检索带来源的历史，不常驻完整 ledger，不因摘要缺失把风险当作消失。关键信息缺失可给隔离讨论，正式交接标明阻塞。 |
| Planner Runtime | 复用既有编排/Resume，确定性校验身份与源、规范化提案、实际 Diff、scope、依赖、失效原因和四种结果。按当前问题选择文本/几何/媒体检查。源、依赖、方法、时态与版本相符的既有证据可供核验；开放的观看问题保留 unknown。 |
| 受信存储、用户及 Canvas 展示 | WAR-35 定义对外契约；WAR-42 的受信端负责身份、正式 A/B、可信父链、CAS 与发布/恢复。WAR-37 展示依据、结果和风险，以实际绑定解析节点；Canvas 拖动只改变视图。完整审计记录留在可信端，正式操作的实施和验收归相应任务。 |

以上是四类职责，可在一个已有进程中执行。**暂缓**完整依赖图服务、普遍追加代理、每镜调用 Blender、真实 Canvas/CAS、H3 与观众质量验收。**拒绝**重建通用导演知识库、引入另一套公共 Review/Plan Schema、以焦距/射线分数或单一标准镜序代替专业选择，以及把差异合法、用户试点认可和最终观看效果并作一个通过结论。[ADR 职责与历史](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:160)

## D1 可以授权的最小边界

1. **进入前。** WAR-35 v0.1.0 设计门槛已具备。WAR-33 只需就实际拟用的阶段卡、代码/文字、版本、许可适用范围、原样复制/改编/原创借鉴及必要声明给出可追溯结论。已存在 DirectorSKILL 2.1.0 的本地 pin `c65ae0d14457053efb1e354c7e7f7e120d97fad1`、MIT 及锁定文本，直接引用已有证据。不要替整个原始研究宣告许可齐备。用户另批具体实现位置、测试范围和回滚方法后再编码。[复用材料锁定记录](/home/sean/projects/canvas-lab/docs/validation/XIA-33-actual-skill-comparison/README.md:8) · [D1 门槛](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:316)
2. **第一个可执行切片。** 建议仅授权本地隔离的单镜指定字段修订。从冻结基线及已验证源、已绑定的目标与授权出发，取得隔离提案，交付单一结果、实际差异、越权清单、带原因的复检及未证风险。用 WAR-35 现成黄金输入和 resolver/指纹参考；无需复制整份 Runtime 或新建服务。至少覆盖四结果、重排夹改、目标错配、悬空/被删旧引用、非邻镜接续、过期父与失效来源、空差风险保留、合法共同阶段、倒序/重复完成。另测选取依赖项一半后重算或明确拒绝。因首次切片局限于隔离环境，可信父和风险用标记清晰的 fixture 模拟，原批准指针和父哈希在失败、退回与重放后均保持原值。回滚即停用或撤回这一个薄适配入口，保留输入和报告，不迁移生产数据。
3. **何时可声称首版与真实接入。** 若要把初次规划列入本次 D1 交付，须同时单独跑无 Shot、8 秒多解与 >15 秒整场的独立专业验收；仅获准做局部切片则将其列为尚未交付。真实四镜著录需要其自己的 typed Plan、来源、当前修订和可证身份。WAR-42 的受信持久化、CAS 及恢复在真实集成另验，不让其生产实现反向成为离线算法工作的硬前置。ADR §9.5 将这些条件并列，宜在请求授权材料中拆清“隔离测试可进场”和“真实正式集成可签收”。[ADR 分期](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:119) · [WAR-36/WAR-42 交接](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:310)

两位 Reviewer 的核心发现均有出处。A 强调首版与整场，B 强调先把局部事务做对，两者都应保留，但可以分开授权、分开验收。任何成功率、专业风格优劣或全链路可用性仍需对应的新实测。
