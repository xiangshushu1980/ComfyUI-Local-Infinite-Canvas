# WAR-36 D1 前独立审阅 B · 修订边界、连续性与回滚

2026-11-20，Eric，结论 **targeted-revision**。保留方案 C、四种事务结果、严格局部改写和按需扩大复检。D1 授权材料需先说清三件事：一次改镜准确授权了什么、哪些证据必须重查、何时才获得新的修订身份。D0 的 16 个断言在只读重放中全部通过，同一模块也接受了夹带内容改写的重排、错误目标和倒序动作阶段。问题属于研究工具及其转为 D1 验收时的缺口，当前没有生产批准被覆盖的证据。

## 审阅对象与核对方式

- Eric 项目根为 `/home/sean/projects/canvas-lab`。下文文件位置相对于该根目录。`docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md`，重点 §8.4–8.7 与 §9.1–9.5，SHA-256 `36b10c74b44a28e9260d226e091c39fe23b68e65f25998b73767898a48d771ca`。
- 同目录 `verify_revision_d0_cases.py` SHA `7db15d262bf3f62499a18fb1e3f4c1be47b31c85dfb033afe7a5e192159fd118`，`revision-d0-offline-cases.report.json` SHA `5099fa668df76cc179d7355ddb7c2da3cce1ef89bdd58e6572da7855c5434bde`。读取冻结脚本到内存，只执行至第 218 行，跳过写报告语句。先重放原始 16 条，再调用同一个 `run()` 对真实两镜狐狸样例的内存副本做单项或组合变更。下表为实际输出。
- 核对 WAR-35 tag `director-plan-v0.1.0-design-freeze` 指向 `f00be854382259a3dc8f7aff4958570807b4a6fc`。脚本读取的 Schema 和 fixture 字节均与 tag 对应 Git 对象一致。Schema SHA `b14149c0bd79e3bca1b17ea21f2949e408cca770fb3d49549c5d85ff647538e7`，狐狸 fixture SHA `4b0b63811ad70e6c821f7aceb1016c7c1c37299d8e1863f62b32e58fdca03fe6`。现场工作树包含未提交资料，以上按内容冻结。
- `docs/planning/WAR-36/d0-5-war95-skill-evidence/review.md` SHA `603a67b1026e6bf1fd85e9e496de22e6a5d7423f04ee9173f6882596510f2026`，对照其第 9–12、16–39、41–46 行与同目录 preflight。采用其中已记录的数字和身份，本次没有重跑几何或观看实验。

## 已复现的反例及 D1 验收要求

| 优先级 | 冻结输入上的实际观察 | 建议改动与可执行判据 |
|---|---|---|
| P1 · 结构权限掩盖内容 | 显式重排 S01/S02，并更改重排后 S02 的 `primaryPurpose`；`allowed=["/plan/shots"]` 返回 Candidate，实差只有 `/plan/shots`，意外变更为空。另一次 target=S02 却把 allowed 指向 S01，实改 S01 主旨仍返回 Candidate。脚本 46–54、99–100、122–128、172–178。 | 在可信 base 上解析“操作＋稳定对象＋字段”。顺序、成员变化和同 ID 对象内容分别比较，保留前后实际路径。仅授重排的夹带修改须 Blocked 并列出 S02 主旨；target 与授权路径矛盾在提案前 Blocked。若首个 D1 只做指定镜头字段修改，统一拒绝增删重排即可，避免为暂未交付的操作引入通配权限。 |
| P1 · 来源与身份混为一体 | 单改根 `sourceSnapshots[0].text`，保留原 `contentSha256` 和 Plan，默认参数下返回 NoChange。92–115 行用整个 fixture 文件 SHA 模拟来源，省略参数时自动填好；结构验证没有重算内联文本字节。仅把 S02 时长 4 写成 4.0，又得到 Candidate；按 WAR-35 P-JCS /1 两份实际指纹相同，均为 `8b163c5db47ef392da2181b3801fef051eb63a0012f773021d434c036df261ac`。 | 分别验证受信父目标 `(planId,revisionId,planContentSha256,hashRule)` 和被引用源字节。缺项、同 ID/修订但内容不同、来源不符均 Blocked，禁止用默认 fixture 值补齐。若接口仅允许提案写镜头字段，拒绝提案夹带的来源/Review/Revision 控制字段，并独立从可信侧核验来源。等价 JSON 数字返回 NoChange；原始文字证据仍可保留。先比较业务内容，再为非空候选由工程分配子修订、记录直接父并计算新目标指纹，避免 revisionId 先变制造假实差。 |
| P1 · 影响遗漏旧依赖 | 从 S02 移除 `actionCoverage` 并去掉 boundary，授权当前目标后返回 Candidate，复检只有 S01、S02；刚删除的 `action:A-JUMP`、`delta:D-LAND` 都消失。改为不存在的 `action:MISSING` 也返回 Candidate，并把不存在的引用列入复检。74–90 行只看候选目标镜、前后各一镜与当前 Action Ref。 | 对 base 和候选的依赖取并集，并反查所有消费者。删除旧覆盖必须列旧 Action、Delta、共用镜与接缝，说明落地证据是否还有承担者；新增悬空 Ref 须 Blocked。加一个三镜以上样例，共用 Action 的两镜之间隔一镜，或一个更晚的知情揭示依赖首次露出。远端镜只进复检，实际变更仍只含目标。返回每项 reason、method 与 evidenceStatus；信息窗口无法从结构得出时，标未证并扩大人工/文本复检。 |
| P1 · 连续性与硬事实判定 | S02 改成 `phaseSpan={from:land,through:airborne}` 被接纳，尽管 A-JUMP 已将 airborne 定义在 land 前。仅在 S02 的 visualDesign 写“第二次跳跃才抵达远岸”仍为 Candidate。直接改 Story Basis 并暗改 S01 主旨时则为 NeedsUpstreamChange，changed 同时列两处但 unexpected 为空。见 63–72、111–128 行。 | 复用冻结 Action 的 phase 序及完成 delta 绑定，倒序、无法解析的端点和引用均 Blocked；共同覆盖切点的同一阶段可以合法，不以阶段复现断言重复执行。创作文本中能定位的硬事实矛盾给证据和上游处理选择；模糊表达列待专业复核，避免把任意自然语言一致性承诺为确定性验证。加入混合失败案例，结果可保留单一主类，越权路径与其他冲突须完整披露。 |
| P2 · 部分接受、无变更与风险 | 184–197 行的“部分接受”是手写一份仅含单字段的新副本；两字段提案与该副本没有身份或选择关系。“仅布局”是原样复制 base 再调用同一函数；“媒体未检”取固定 not_checked。该 fixture 没有可信 ledger，无法观察风险持久性。 | 给出绑定父指纹、原隔离候选及选中变更的实例。从同一受信父派生新候选，重复计算实际 Diff、Impact、证据失效。覆盖选择了相互依赖的一半、父版本已移动和候选退回三例。前两种应分别重检或 Blocked；拒绝后父 Plan、批准指针、原 Check/Risk 全部保持原值。已存在风险的 NoChange 保留风险且不造子修订。布局测试留给真正有 UI 状态的适配层。 |

**可复用边界。** 冻结 tag 的 `docs/planning/WAR-35/raw_ijson_gate.py:81` 有原始 I-JSON 解析入口，`phase_b_gate_rules.py:42` 有计划目标封装，`verify-d-jcs1.py:49`、第 64 行分别有唯一 Ref 解析和内联来源字节校验，`verify-v0.1.0-freeze.py:84` 有规范哈希交叉校验与黄金值。它们提供参考算法和回归数据，部分是带环境或脚本依赖的研究工具。先核对 WAR-33 对实际拟用材料的许可与可移植性。证据继承从 WAR-35 的 /4 CheckSpec、完整可信记录和新目标重验消费；D1 只需输出候选的待复检／失效理由，正式 Review/CAS 归 WAR-42。

## 专业判断、最小交付与撤回

- **保留** D0.5 的“此候选作用域合法、建议拒绝、原机位亦未证明达标”。旧八镜 T1 可见采样 2/9 降为 1/9、投影宽 25.67 降至 24.92 px，T2 候选仍漏 1/9。Shot03 单帧相同并不能关闭跨切动作、遮挡时机或人物知情复检。建议把该判例作为专业反馈和事务结果两轴的示例。缺 typed 身份时保留实验出处与 `formalResultKind=not_applicable`。同名镜头不能跨旧八镜和新四镜继承证据。
- **改** 一条最小 D1 路径即可验证核心风险：固定受信父和来源 → 单镜指定字段提案或 NoChange／上游说明 → Snapshot Diff、ScopeGuard、双快照依赖 → 只读 Review 交接。冻结输入覆盖真实两镜跨 Action、无 Action 两类；再加一个非邻接依赖和上述对抗变体。真实四镜 typed 样本用于四镜接入实证；可用明确标记的合成样例先验证算法。首次生成的专业能力另按 ADR §5 的 8 秒节奏多解及 >15 秒场景验证，不能用修订反例替代。
- **删去首批范围中的** 广泛结构改写、完整依赖图服务、生产审批/持久化、Canvas 或媒体提交；保留后续接口。D1 的研究实现应可单独停用或撤回该薄适配改动，仅处理隔离候选。验收记录比较运行前后父快照哈希与模拟批准指针、风险记录；故意失败、退回及重放都不得推进它们。正式存储并发与实际回滚需 WAR-42 的独立验证。避免赋予 D0 测试辅助函数生产级权限。
- 本次结论限于冻结文档、脚本、tag 字节及内存反例。WAR-95 是单例文本推演；本次没有独立导演模型评分、媒体质量、真实用户身份、持久化恢复或生产并发的观测。WAR-33 门槛继续保留，D1 编码、测试与回滚范围仍需用户另行授权。本文为独立评审意见，无 A/B 决定。
