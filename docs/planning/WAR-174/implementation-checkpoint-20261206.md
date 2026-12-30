# WAR-174 · 实施检查点（2026-12-06）
状态：用户已授权 I1–I6。I1 领域契约及联合事务完成受控验证；I2 核心、方法和阶段加载器完成受控验证；I3a/I3b 领域基础已提交并通过受控验证；I3 实际调度/持久续接/联合发布接线未完成，I4–I6 未开始。没有部署或真实 Luna D7 验收。原 Astra High Conditional 已吸收 B1–B3 到设计，未二审。
## 权威文档
- script-skill-contract-frozen-20261206.md §9：累计完整章前缀原子发布、显式源追加、跨章复核、持久任务续接。SHA 77e6e7c0998cac1c71da396fe4c9d77e893fb673ea1efc98d8bee592da340094。
- WAR-170/d7-professional-workflow-frozen-20261206.md 同步增补，SHA be20890ceffaa7bbf59d6e838eeaec32b59a0293ecbe51f9ef57554d527268f6。
## 开发树与提交
/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204；branch war-159-i4e-v1-20261204；原 HEAD bb294dc。
- f3d27d0 I1: narrative contracts and atomic knowledge publication：script-narrative-details.ts、script-coverage.ts、script-knowledge.ts、professional-identities.ts、store.ts；嵌入稳定键、来源锚、occurred准入、命题归属/极性/模态、提及/参与/时间/关系/揭示/缺口、累计覆盖清单；N与MD同一SQLite事务分配正式引用，绑定固定版本/SHA，旧N固定MD可读，回滚不产生部分可见/新号。模型不能注入正式覆盖。章场功能唯一正文。新字段兼容旧存档。现有D6路径仍在，不等于完整D7正式发布。
- ed9494c I2: modular script analysis methods and stage skill loader：核心SKILL.md、六方法、T0/T1/T2/T4契约，professionalSkillFiles(root)(role,stage) 加载阶段必要模块，readScriptMethod 白名单读取，按实际组成内容计算SHA，原D6 SKILL全文逐字保存在contracts/d6-legacy.md（旧新 SHA均 a4a628993d7a08e8ea7dede63eaecf73d7cc2440f943dd2a825c24f8fc802d94）。默认D6继续使用旧指令。I3还须由host/Coordinator真实绑定stage并开放受控方法读取；未实测缓存命中。
- ebc1e56 D6 wire 隔离：现有 host 工具继续使用 legacy 候选/patch schema，防止阶段/投影未完成时使用D7字段。
## 已运行验证
- ai-director 领域+Runtime专项 27/27；pnpm test 全量136/136（I1提交前），日志 evidence/i1-domain-full.log / i1-domain-targeted.log。
- server director-text.test.ts + director-e1c.test.ts 14/14（I2及D6 wire隔离后），日志 evidence/i2-host-final.log。均为本地受控测试，非真实D7 Luna。
## 继续实施入口（未验收）
I3：现有 script_sources 每项目单源、scriptSourceSchema/候选 sourceRef 固定 S@1；必须把不可变源版本/历史精确读、前缀追加CAS、章目录/范围工具读回执、持久检查点（任务/范围/源/父/契约/Skill/attempt/预算）及阶段完成/receipt/Coordinator最终发布接起来。T1局部键限定章，T2跨章显式映射并维护旧对象，T4深化后仅协调器发布；D6严格零调用恢复不变。续接只加载结论短摘要、引用/覆盖/进度/缺口、当前阶段模块，按需查询；不可将历史聊天当权威。
I4：统一精确知识查询（occurred、报告/推断、提及 AND/OR、时序、源内揭示、范围/分页/覆盖、未知/未分析区别）；现有 script-projection.ts 假定旧场功能字段，必须适配functionRef/MD读取和累计覆盖，防止undefined或重复正文。未完成前不激活D7。
I5：独立新画布D6/D7相同Luna真实对照；陌生短篇与分两次追加、父版冲突、旧S/N/MD精确读、未分析尾部及跨章影响。Astra定向质量审核，保留失败证据。I6需实际人工体验并按反馈回修。
当前不启动部署，不改其他角色或用户数据，不宣称WAR-174完成。文档位于原项目资料树，源码提交位于上述独立开发树；不修改旧树无关改动。

## I3 续推检查点（2026-12-06，HEAD 9ddafce）
- f9598e3（I3a）: SQLite V19，S@1→S@2→S@3 不可变前缀追加；显式旧版 CAS 和旧源 SHA；章目录精确边界、段键、范围与 SHA；历史 N 依据其源 SHA 定位原文；V18 迁移保持两份历史 N、MD 和 attempt 原始字节。DomainStore 新接口 freezeScriptDirectory / appendScriptSource / readScriptSource(ref?) / readScriptSourceRange。目录允许作者章与分析章，当前需要明确章边界；不自动生成。追加只在领域层，未开放画布/API，D6 原执行仍限定 S@1，未提前激活 D7。
- 9ddafce（I3b）: script-stage.ts 纯领域冻结计划、阶段验收契约。scriptStageSteps 定义 T0→逐章 T1→T2→T4，目标完整前缀与已发布前缀分离；checkpoint 绑定 task/attempt/request、原文/目录/父版本/contract/Skill/基础配置、依赖 SHA 和 attempt 上限；T1 校验章局部命名空间、真实读取证明（由未来可信 host 提供）与独立语义处置；T2 校验累计覆盖、章身份及旧对象影响，允许尚未深化的结构草稿；T4 必须通过现有完整发布 schema。保留 D6 默认校验。旧 N 没有 D7 覆盖时拒绝直接当作累计父版，需显式重新分析/覆盖协调。当前纯校验器尚未接入实际 Task/Attempt/host，测试中的读取与配置证明为受控夹具，不声称真实模型或持久 checkpoint 已运行。
- 验证：I3a 领域专项 28/28、全量 137/137、宿主 14/14；I3b 知识/阶段专项 18/18、最新全量 138/138。证据 evidence/i3a-source-targeted.log、i3a-domain-full.log、i3a-host-regression.log、i3b-stage-targeted.log、i3b-domain-full.log。均非真实 Luna。最新开发树干净，未部署、未修改正式数据库、未提交旧资料树或其无关改动；未启动其他角色。
- 接续入口：先将 freezeScriptStagePlan / scriptStageSteps / validateStageCheckpoint 接入现有 Coordinator 的 process/tasks/dependencies/attempt result ledger（不新增通用框架）；验证数据库实际回执和请求绑定、T0/T1/T2 不触发 publish；仅 T4 双 CAS 联合 N/MD/对象版本事务。连接 host 阶段 Skill 与实际配置 SHA、范围 tool 真实读取证明、章级批次暂存/持久 checkpoint、轻量新会话摘要、预算细分/剩余与未知回执结算；实际恢复需跨重启验证，D6 零调用路径保持独立。再按既定 I4 查询/投影、I5 真实 Luna 对照/两次增量、I6 人工验收推进。尚未通过 I3 端到端，I4–I6 不能标完成。无新增重大设计冲突，本轮未发起 Astra 审核；真实质量验收需独立审核。

## I3c Coordinator 受控接线检查点（2026-12-06）
- 分支 war-159-i4e-v1-20261204，HEAD 6fc0d4a，工作树干净；由 ChatGPT 直接 DCR 修改。
- 复用现有 Process/Task/Attempt 和 native-professional-text 角色绑定；冻结 plan、阶段依赖、Skill/baseConfig SHA、attempt 上限。启动前和发送前校验 S/N、目录及前序已结算回执。
- T1 读取通过受控范围工具取得真实 UTF-16 范围回执；checkpoint 与 request/attempt/依赖 SHA 绑定；T0/T1/T2 不发布 N，T4 复用既有双 CAS 及 N/MD/对象身份原子事务。无新通用框架。
- 已完成回归 139/139（evidence/i3c-coordinator-full.log），受控测试验证 S@1→N@1，原文追加 S@2→重开 Runtime→N@2、累计两章、尾部未分析、旧 N/MD 和未变章节保留；旧 D6 路径回归通过。
- 已区分确定性无效阶段回执与发送/事务不确定性；后者不自动重发。阶段 attempt 数量有上限，但实际重试、跨会话中断恢复和 token 预算尚未完整接线。
- **未完成 I3c 验收**：真实 DirectorTextRuns 宿主阶段 Skill 加载、范围/检查点/父版工具、受控批次提交及实际配置 SHA 验证尚未接入。当前 scriptStage 为显式注入的受控执行器，生产入口未启用。
- 下一实际实施入口：先将 I2 阶段 Skill loader 与现有原生文本宿主、冻结 Task 请求和持久 checkpoint 接通；完善确定失败重试、未知回执恢复和预算；随后补 I3e 原子失败注入、跨章影响真实验证，再 I4/I5/I6。未进行 Luna D7、Astra 独立审核或部署，不标记 I3c–I6 完成。

## I3c 真实宿主接线检查点（2026-12-07，覆盖上一 I3c 未完成项）
- 开发树 `/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204`，分支 `war-159-i4e-v1-20261204`，提交 `d73ac73`，干净。ChatGPT 直接通过 DCR 编码，不调用 Codex 编码、不改变生产服务。
- `PersonalCanvasPool` 使用真实 HTTP `nativeScriptStageExecutor` 接入原有 DirectorRuntime / DirectorTextRuns / ToolLoopAgent。新增显式 owner 阶段目录及启动入口；D6 默认 process 路径不变，画布未切换 D7。宿主 profile 由实际阶段 Skill/AGENTS/指令/工具 schema 计算 SHA，执行时再次验证冻结 plan、任务/attempt/request 和 baseConfig；非模型自报。
- 真实宿主提供 stage_directory、stage_read_range、stage_read_checkpoint、stage_read_parent、stage_read_draft、stage_submit；只读权限按阶段/累计范围限制，T1 仅本章，范围回执由实际工具读取并持久化，Coordinator 复核源 SHA/边界/精确内容。分批提交暂存，必须显式 finalize，候选与回执绑定；T2 从父 N 与已完成 T1 初始化，T4 从 T2 初始化；程序生成覆盖，未变化对象无需重新输出。仅 Coordinator T4 联合发布。
- 宿主阶段 prompt 只传阶段绑定、章范围、前序检查点摘要；源文/父候选/检查点数据以本地 HTTP 私有 envelope 传递、按需工具返回，而不是初始模型上下文全文注入。阶段 archive 保留实际消息及工具结果，当前 context 重置为当前阶段；历史分叉编辑兼容及跨会话续接仍属于 I3d。暂存保存失败不返回已成功 finalize；未完成未知回执的跨重启结算策略。
- 真实宿主集成测试通过（本地受控 Responses 流，非 Luna）：实际 ToolLoopAgent → HTTP → Coordinator → SQLite，T0/T1/T2/T4 两轮共8阶段；验证分批合并、越界拒绝、实际 Skill/baseConfig SHA、S@1→N@1、追加 S@2→N@2、未分析尾部、旧 N/对象/绑定 MD 保持。领域全量 139/139；宿主定向回归 15/15（含新集成及 D6 回归）。证据 `evidence/i3c-native-domain-full.log`、`evidence/i3c-native-host-regression.log`。
- **I3c 宿主接线受控验收通过**。不等于真实 Luna 专业质量通过。I3d 继续：完整轻量初始化（重要结论/缺口/剩余目标）、会话续接及预算持久化、确定失败与未知回执恢复、跨宿主重启核验。I3e 原子失败注入/跨章实际影响验证仍待完成，I4–I6 未完成。未部署、未开启实体/导演、未修改正式数据库，未进行 Astra 独立质量审核。保留生产 D6，直到后续统一查询与投影及真实验收完成。

## I3d 受控续接与恢复检查点（2026-12-07）
- 开发树 HEAD d334708，工作树干净，ChatGPT 直接 DCR 编码。领域全量 139/139，真实宿主受控 Responses 流及历史分叉回归 20/20（evidence/i3d-domain-full.log、evidence/i3d-host-recovery.log）。
- 轻量阶段摘要、父版本摘要/缺口、剩余步骤及 attempt 预算；不回放全文或旧对话。确定失败仅按白名单有界重试；同 plan/task/前序 attempt/request/Skill/config/draft SHA 才继承草稿与读取证明，重新 finalize，不继承旧正式回执。
- attempt 上限存于冻结 plan，实际次数来自持久 ledger。宿主每 attempt 24 steps，实际启动/结束步骤、批次、已知输入输出 token、未知计量持久保存；未设置独立 token 硬上限，待真实模型测量。历史 context epoch 记录原归档边界，支持准确分叉，禁止猜测边界。
- 故障注入：T1 未 finalize 后继承草稿成功，两次 attempt 用尽预算；T4 宿主完成后丢回执、重建宿主并模拟 archive 已提交但状态未完成，再重启 Coordinator；同一回执恢复 N@2，零新增模型调用、零 POST；旧 N/MD 仍可读。未知且无正面证据时保留 unknown，不重发。
- I3d 上述受控验收通过；非真实 Luna 验收。下一步 I3e 双 CAS 原子事务失败注入与跨章变更/历史验证，随后 I4 查询投影、I5 真实对照、I6 部署人工停靠。生产 D6 未切换。

## I3e 双 CAS 与累计联合发布（2026-12-07）
- HEAD a768d99，工作树干净；新增真实宿主受控流四组故障注入，4/4 通过，日志 evidence/i3e-atomic-cas.log。
- T4 已确定回执在事务内 applicable 判定后注入 S head 变化、N head 变化，最终 source/parent 双 CAS 分别拒绝。另在 N/MD 写入后的对象版本 INSERT 注入异常；所有 source/directory/N/MD/对象版本/身份计数及 receipt/task 联合回滚，attempt 保持 unknown。解除故障并双宿主重启后，同一已完成回执零新增 POST/模型调用完成发布。
- 第二次累计发布修改 N 全局结论与前章场次，遗漏跨章影响声明被 T2 拒绝，补齐后成功。旧对象 v1、变更对象 v2、未变章 v1、旧 N 与 MD 精确读取；尾部未分析。S/N 陈旧启动请求拒绝。受控验证使用 SQLite trigger 人为注入冲突（非正式数据库）。
- I3e 通过，领域代码未变，延续 I3d 139/139。继续 I4 查询/投影，I5 Luna 实际对照，I6 部署。生产 D6 未切换。

## I4 统一知识查询与画布呈现（2026-12-07）
- HEAD 9f58159，开发树干净。直接 DCR 编码。复用 SQLite 权威快照、对象版本、原生知识工具与 Canvas SDK。新增 script-query.ts / knowledge_query，区分已发生事件、陈述、提及、时间约束、关系、揭示、缺口、专业文档；精确 N/S/对象局部键、源锚、覆盖及分页，提及 AND/OR 默认按源文表面提及而非 W 实体同一性。时间线保留源顺序及显式约束，不推造绝对故事日期。
- 原文版本读取与追加 owner 路由；D7 原文节点显式选择章边界、累计目标与追加，使用真实 stage profile；D6 Process 保留独立。章场 functionRef/MD 精确绑定、MD 正文入口，旧 N 保持旧 S 引用，最新 S 未分析尾部显示。原文不覆盖，不启动 W/D。
- 受控验证：领域全量 140/140，真实宿主受控流 18/18（含 I3e 四组故障注入），投影 10/10，插件 typecheck PASS，git diff --check PASS。证据 evidence/i4-domain-full.log、i4-host-full.log、i4-projection.log。宿主阶段夹具需从 packages/server cwd 运行；首次从根目录运行时四组路径失败，已按正确 cwd 重跑通过。
- I4 代码及受控验证停靠；尚无真实 Luna 或浏览器验收。当前查询以条数分页（默认20），未实测 2–4k token 目标；多维查询以现有 N 信息为限，不提供 W 身份/认知权威，不强制计算绝对时间；章边界目前由用户指定 UTF-16 起点。I5 必须实际检查消费质量、增量、计量及独立 Astra 审核，未通过前不部署 I6。正式服务仍 D6，未修改正式数据。

## 2026-12-07 I5 真实验收停靠（BLOCKED，未通过）

- 主线 war-159-i4e-v1-20261204；HEAD b87705a，工作树干净。I4 9f58159 已完成受控验收；I5 修订 2168ee3、b87705a。正式部署未切换，I6 未启动。
- 证据目录 evidence/i5-real-20261207/。独立临时宿主、两个新保存画布，以实际原生 Coordinator/Runtime → DirectorTextRuns/ToolLoopAgent → SIWC 的真实调用测试，不用模型夹具，不点击正式浏览器。陌生小说《玻璃房》首章（245 UTF-16 units）相同原文、gpt-6-luna、Medium；未注入答案。评价标准在 D6 发出之后、完成之前写定，D7 发出之前写定；不能称严格的 D6 运行前预注册盲测。
- D6 正式 N@1 发布成功，70.088s，输入 47716，输出 3253，总量 50969，cacheRead 33024（69.2%），host contextTokens 8832，7 次模型请求；章/场/事件/揭示/缺口/分析 = 1/3/6/5/4/2。证据 d6-terminal.json、d6-queries.json、d6-documents.json。
- D7 T0 完成；T1 四次提交均未接受：gap.kind 非法枚举 ambiguity；R1 引文漏闭引号导致 QUOTE_NOT_FOUND；缺 finalize 且根级 gaps 非法；再次缺 finalize。T1 同时出现未加章前缀的别名及旧式章场字段。T1 零接受批次；未发布 D7 N@1。停止隔离宿主并保存证据，未耗尽原有任务两次 attempt 上限；第七个 T1 请求未完成。临时渠道文件已删除，无继续运行的模型任务。
- D7 停止前已知计量：T0 16475 输入/199 输出/cacheRead 5376/3 请求完成；T1 83807 输入/11264 输出/6 请求完成、7 发起，未终结 usage。合计已知下界输入 100282、输出 11463；9 完成/10 发起，完整 cache、总耗时与成功发布耗时不可比较。证据 d7-real-blocker-before-stop.json、t1-call-{2,3,4,5}.json、t1-wire-errors.log、run.log。
- Astra High 独立审核 gpt-6.2-astra / high / EXIT=0，astra-review.md、astra-status.txt、astra-events.jsonl。D6 七核心命题均可回收；D7 两个未接受候选触及七项、参与者与命题索引有增益潜力，但不能证明正式质量优于 D6。指出不确定指代被具体化、读数误作停止状态、漏引号、悬空提及引用、before 方向反转与错误端点、发言时间混入内容时间、不同来源揭示合并、修订遗失索引等。
- 2168ee3：明确 T1 单场小批、章别名前缀、枚举及 candidate 层级、独立 finalize，改善实际工具错误诊断；同步 T4 提交说明；宿主 18/18。b87705a：吸收 Astra 通用分析规则（事实/时间/聚焦揭示），不含样本答案；配置/阶段宿主回归 4/4，证据 evidence/i5-astra-skill-host-final.log。新 Skill SHA 需要新真实运行，不能把旧失败候选当作已通过的发布或跨配置续接。尚未真实重验修订效果。
- I5 未验收：重新同源实际 D7 首章运行，取得接受批次、T2/T4 完成及正式 N 发布，然后验证专业质量、两次陌生增量追加、计量和缓存、旧版本/覆盖/查询一致性；10章量级仍未实测。I6 正式部署和浏览器验收必须在真实验收通过后实施。当前仅因真实验收阻塞停靠，无新增设计决策需求，未实施实体/导演 Agent。
- I4 Server tsc 仍有既有 professional-usage.ts:10、server/models.ts:198 两处错误，未宣称 server 全量类型检查通过。正式服务及正式作品数据未改动。

## 2026-12-07 I5/I6 最新检查点

D7 首次真实 N@1 发布成功并已正式部署、画布呈现，进入人工体验。后续以 [implementation-checkpoint-20261207.md](implementation-checkpoint-20261207.md) 为准；部署源码 a8e80cf，保留首版专业质量缺口及浏览器交互待验项。
