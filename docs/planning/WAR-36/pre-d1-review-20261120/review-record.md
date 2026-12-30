# 评审委托、调用状态与原始材料

2026-11-20，Eric，`/home/sean/projects/canvas-lab`。主流程按用户指定从当前 Issue 和本机共享的 linear-task-collab 规范源读取，Skill SHA-256 为 `3ce465f9743f767b353c90e1ec53e755ed08c575dcbb7c903bfd2bff7a9a9124`。接手时 WAR-36 正文更新时间 2026-11-17T14:42:58.178Z；最近讨论中用户三项 D0 决定来自 Comment `9a739dc6-8e4c-41dc-8a26-179f93bf3e57`。它记录当时的授权，WAR-35 的后续冻结以正式发布为准。

## 调用与交付

主流程依项目分层审阅约定实际发起三个独立上下文。下列三个调用均显式指定 `gpt-6.2-astra` / `ultra`，`fork_turns=none`。A/B 各自读取冻结输入，互不读取意见；主审先独立核查，再读取 A/B 完整报告及主流程四项反例，并对分歧裁定。运行的是设计审阅 Agent。专业 Planner 候选、媒体和正式审批均没有执行。

| 角色 / 调用 | 最终状态 | 原始输出 SHA-256 |
| --- | --- | --- |
| 独立 Reviewer A · /root/direction | 已交付。后续同一 Agent 将原答存为可归档 Markdown | [导演报告](reviewer-direction.md) · `28aa0a27f528b5ee6b113e2e2d3f90effb940b474c4d21bf3fef3a1cc87aed69` |
| 独立 Reviewer B · /root/revision | 已交付。原 16 条在内存重放，额外反例见其观察表 | [工程报告](reviewer-revision.md) · `9b8cb54cc8b6bc56121532ed7f86590a9f8f527929ddfb64be1eceb127ad0c8d` |
| 主审 · /root/lead | 已交付，核对两个原始输出指纹后作 targeted-revision 裁定 | [主审裁定](lead.md) · `c56dbcba3e61db58243964df318ce6173ae6c650cf6fc72689d34c6f05938efd` |

## 初始任务提示原文

### Reviewer A

> 独立 Reviewer A，Eric /home/sean/projects/canvas-lab，WAR-36 D1前设计评审，专攻导演专业质量、Beat/Action/Blocking/Shot与首版8秒多解/长场景、区分可判断和仅风险。只读资料、不要写文件或Linear/运行模型GPU，不要查其他评审意见。冻结包 docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md SHA36b10c74...d771ca 尤其§3/8/9，d0-5-war95-skill-evidence/review.md SHA603a67b1...10f2026。按需局部对照其指向的 WAR-35 freeze tag director-plan-v0.1.0-design-freeze 和 WAR-90/95、WAR-89 Shot stage。只用少量原文。用户三项已定：方案C，严格scope，D1另批；WAR-33仍阻塞。输出中文可独立归档的原始报告，含来源定位、反例、优先级、保留/改/删、最小可执行验收及局限；聚焦重要问题，无需复述背景。不要签A/B或假设运行。请以最终答复交付。

### Reviewer B

> 独立 Reviewer B，Eric /home/sean/projects/canvas-lab，WAR-36 D1前设计评审，专攻Scope/Diff/Impact/连续性、回滚/审阅、最小实现，攻击现有离线验证假设。只读资料、不要写文件或Linear/运行GPU服务，不查其他评审。冻结包 docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md SHA36b10c74...d771ca 尤其§8/9，verify_revision_d0_cases.py + 报告，d0-5-war95-skill-evidence/review.md SHA603a67b1...10f2026。按需局部对照 WAR-35 tag director-plan-v0.1.0-design-freeze 的实际字段、可复用工具。定位代码优先CodeGraph(若有index)，未索引冻结对象用git show。已定方案C、严格scope、D1另批，WAR-33仍阻塞。输出中文可独立归档的原始报告（源位置、关键反例、优先级、保留/改/删、可执行验收及证据局限）；不要签A/B或假设运行。请以最终答复交付。

### 主审

> 你是主审阅 Agent，需独立核查再裁定两位独立 reviewer A/B 的原始报告（我稍后发送，请先工作，未收到两个报告前保留最终裁定）。Eric /home/sean/projects/canvas-lab，WAR-36 D1前深度设计。只读，不写文件/Linear/服务/GPU。冻结包 docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md SHA36b10c74...d771ca 尤其§8/9，war95-3d-evidence-to-shot-decision-d0-20261117.md 9329dd8b...，d0-5-war95-skill-evidence/review.md 603a67b1...。按需局部核查WAR-35 tag director-plan-v0.1.0-design-freeze、WAR-33 的 docs/planning/XIA-33-skill-reuse-adr-draft.md、WAR-90/95。考虑导演决策质量与专业多解、4层职责、局部修订、过度工程/复用和D1最小可执行与门槛。用户三决定：方案C、严格scope、D1另批；WAR-36 Backlog, blockedBy WAR-33/blocks WAR-42；16/16为既有离线报告，不是生产/真实Agent验收。返回中文有源位置、反例、真实取舍、优先级、证据等级、采用/暂缓/拒绝理由的主审裁定。组内仅你可在我转交后看两份原始意见，勿另开子agent。

后续调度只给 A/B 各自的临时输出路径；主审收到 A/B 两份原件以及主流程核验的 WAR-33 单源指纹、WAR-42 四镜归属和 [D0 探针](probes.md)。最终报告按字节复制归档。各原始意见中关于优先级或措辞的差异保留，主审裁定与[给用户的验收和批准边界](review.md)说明采纳范围。

## 冻结来源

| 来源 | 可定位版本 |
| --- | --- |
| WAR-36 已定设计与 D0.3 脚本/结果 | Git `af15f1133f44cc60e51866a341996523b871a0e6`；ADR SHA `36b10c74b44a28e9260d226e091c39fe23b68e65f25998b73767898a48d771ca`，结果 SHA `5099fa668df76cc179d7355ddb7c2da3cce1ef89bdd58e6572da7855c5434bde` |
| D0.4 几何证据与导演采纳 | Git `ec1a6929aa2a36df1923fbdf828671aea4c18f78`，正文 SHA `9329dd8be4f679ef1a99fe9aad13cbd7d1f1d53da011990752a62d02374b31aa` |
| D0.5 单例及原始 WAR-95 对照 | Git `e8a7eff6eaa0f374f2b0d486c9a1dc6ecbc628ac`，review SHA `603a67b1026e6bf1fd85e9e496de22e6a5d7423f04ee9173f6882596510f2026`，原始 comparison-result SHA `1da2a9be22c29d90fefd68e0bbbbf7d39627c2625620b4b091b8ca2b2da4b40c` |
| WAR-35 冻结 Schema 与样例 | tag `director-plan-v0.1.0-design-freeze`，Git `f00be854382259a3dc8f7aff4958570807b4a6fc`；无动作 fixture SHA `8611f32a702a40cac3093fe6f2fecdf59ce7167ee1d58691d9d017e72a4a36a6`；Schema/两镜 fixture 的 SHA 见探针记录。 |
| WAR-89 → WAR-90 专业文本 | 阶段卡 `stages/shot-plan.md` SHA `fa0c7d4cc39fdf6b5df9c8a0e3e9b0ee6eafa921142b5a5f07efcdc8cf989476`，`references/review-method.md` SHA `72b23f163fe1fdea6a547d5b47f39392ba0b9b63b814a7a285db4a7df0e88e8e`；WAR-90 原四镜来自 `docs/planning/WAR-90/canvas-real-model-feedback-20261117/evidence/approved-R2-four-shot-projection.json`。 |
