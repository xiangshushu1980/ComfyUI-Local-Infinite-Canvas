# WAR-36 D1 前独立评审 A｜导演判断与首版规划

**结论为 `targeted-revision`。** 保留方案 C、严格局部改写范围和 D1 另行授权。需要定向补齐首版规划与整场审阅的交接条件。现有证据支持局部修订守界、拒绝缺乏改善证据的候选，以及把邻镜列入复检。首版能否给出合理多解、长场景能否保持信息与表演连续，仍待验证。WAR-33 阻塞维持。

**版本。** 已核对 Eric 上 ADR 的 SHA-256 为 `36b10c74b44a28e9260d226e091c39fe23b68e65f25998b73767898a48d771ca`，D0.5 为 `603a67b1026e6bf1fd85e9e496de22e6a5d7423f04ee9173f6882596510f2026`。WAR-35 对照取自 `director-plan-v0.1.0-design-freeze`。以下反例与验收建议均为纸面设计。

### P1｜`plan()` 首版缺少可以直接执行的入口与选案标准

§3 允许首版自由选择镜数，§5 也明确把 8 秒多解与超过 15 秒的单场景列为未运行。问题在 §8.2–8.4 的具体调用描述。它围绕已有目标 Shot、反馈、父版本与实差组织，没有讲清楚上游齐备、尚无任何 Shot 时如何启动，以及审阅人怎样判断两个拍法有实质区别。照这个描述实现，首版可能因缺目标镜而被拦住，或反过来用已有四镜当模板。两者都是设计风险，本次没有观察到运行故障。[ADR §3](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:48) · [§5](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:113) · [§8.2](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:174)

**最小验收**可用两份上游包，保留既定故事、Intent 和 Blocking，向规划方隐藏示例分镜与判分答案。

- **8 秒。** 可用冻结狐狸示例的上游部分。一种纸面解是在同一关系镜内交代两岸与一次起落，代价是落脚细节较小。另一种是在腾空途中转交给落地镜，代价是要建立方向与动作接续。两案都须说明观众凭什么认定抵达对岸，以及哪里最容易读错。只换焦距或把同一段文字平分成两镜，不能算实质多解。既有狐狸两镜是人工示例，不能计作 Planner 的一次生成。[冻结示例的来源与 Intent](/home/sean/projects/canvas-lab-worktrees/war-35-v0-freeze-preflight-20261117/docs/planning/WAR-35/cross-shot-once.example.v0.1.0.json:37)
- **超过 15 秒的单场景。** 例如用 24 秒纸面输入，让前段发生的线索在后段问话时才改变人物判断。要求在同一场景中指出首次露出、人物仍未知、问话触发反应和结尾交付分别落在哪里。跨过第 15 秒无需切镜，拍法若恰好在那里切，也应给出观看或表演理由。若原话、指定动作与阅读机会无法容纳，给出具体冲突与取舍。此例只验场景规划，视频执行切分留给下游。[ADR 分工](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:40)

### P1｜把整场双向覆盖写进首版交接，避免每张镜头卡都合格、整场仍漏戏

§3 已要求逐镜职责和可见判据。WAR-89 还要求整场 B 从来源逐项找到决定性事件、原话、信息先后与结尾的实际承载，再从镜头反查来源和新增事实。§8 的目标镜上下文与 §9 的 16 个修订用例尚未给出这项整场验收。反例是四张卡都有目的、动作引用和切点，片中也写了周问话、林停手，但把停手排在问话之前。两个事件均出现，场景仍丢失“被问话打断”的表演原因。[WAR-89 整场审阅方法](/home/sean/projects/canvas-lab/docs/planning/WAR-89/director-skill-v0-candidate/references/review-method.md:11) · [WAR-90 原四镜投影](/home/sean/projects/canvas-lab/docs/planning/WAR-90/canvas-real-model-feedback-20261117/evidence/approved-R2-four-shot-projection.json) · [ADR §9.2](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:262)

**最小验收。** 交接时，用已有资料为每项决定性信息、动作、原话或声音标明承载镜和时机，再反查每镜所声称的事实。删掉问句或提前停手，审阅应能定位遗漏或因果冲突。另保留无显式 Action 的 Beat，例如观众开始怀疑说话人。可以用停顿、措辞与另一人的反应安排观看，不能为填引用而凭空增加行动。判据可用现有语义表达，无需新增公共字段。[冻结的无 Action Beat](/home/sean/projects/canvas-lab-worktrees/war-35-v0-freeze-preflight-20261117/docs/planning/WAR-35/no-action-beat.example.v0.1.0.json:49)

### P1｜区分可以判错的动作、合理剪接、仍需观看的误读风险

保留 §9.2 对同一次完成事件被两镜重复登记的拒绝。把“共同覆盖动作阶段”单独列为合法对照。冻结狐狸示例两镜都含 `airborne`，只有第二镜完成落地。人在同一问句、同一递物过程或同一腾空阶段上切镜，完全可以成立。只有候选明确重演一次性事件、违反已知顺序，或把同一完成归属登记两次时，才有相应文字或结构依据判错。[冻结 Schema 的 coverage 定义](/home/sean/projects/canvas-lab-worktrees/war-35-v0-freeze-preflight-20261117/docs/planning/WAR-35/director-plan.schema.v0.1.0.json:639) · [狐狸两镜覆盖](/home/sean/projects/canvas-lab-worktrees/war-35-v0-freeze-preflight-20261117/docs/planning/WAR-35/cross-shot-once.example.v0.1.0.json:190) · [ADR §9.3](/home/sean/projects/canvas-lab/docs/planning/WAR-36/shot-planner-adr-and-revision-contract-v0.md:285)

**最小验收。** 并排评三例：①人物在蓝夹再次遮住前认出钥匙，直接违背已确定的知情顺序；②写明镜内只见手，却声称这一镜展示了面部尴尬，属方案内部矛盾；③人物低头后切钥匙细节，可能被读成角色主观镜头，属于有依据的误读风险。第三例应说明用哪条连续动作或空间线索削弱误读，并保留观看待验。仅把镜头改称“客观”，不足以判定问题已解。[WAR-89 Shot 阶段卡](/home/sean/projects/canvas-lab/docs/planning/WAR-89/director-skill-v0-candidate/stages/shot-plan.md:7)

### P2｜收紧 D0.5 对钥匙可辨性的因果措辞

保留拒绝本次机位、原案两处弱点和 Shot03 复检。D0.5 的证据足以说明旧八镜代理场景的 T1 无挡采样从 2/9 降至 1/9、投影宽从 25.67 降至 24.92 像素，T2 仍有漏点。第 16 行可改为“现有两项几何指标均未支持首次露出更清楚，因此建议拒绝此次机位候选”。删去任何把这些读数直接表述为观众已经认不出钥匙的结论。候选有实差，拒绝它也不能生成正式 `NoChange`。该证据归属旧八镜，不能移植到 WAR-90 同名镜头。[D0.5 §2–3](/home/sean/projects/canvas-lab/docs/planning/WAR-36/d0-5-war95-skill-evidence/review.md:16) · [WAR-95 原始对照数据](/home/sean/projects/canvas-lab/docs/validation/WAR-95/run1/comparison-result.json)

本次独立检查涵盖冻结文档、样例与现有证据。我未执行 Planner、模型、媒体或观众试验，也未签署 A/B。上述验收可作为 D1 范围讨论的输入，执行仍受 WAR-33 和用户另行授权约束。
