# WAR-37 D0 独立设计复核

**结论：Not ready。建议定向补齐设计后，再冻结 I0–I4 工程计划。** Q1–Q40 足以确定产品方向，单场次真实创作闭环也有可复用的专业能力。阻塞工程交接的是四处尚缺的判定规则：最后一个标签页关闭后由谁派发下一项工作，谁有权把文件和候选版本变为正式成果，外部提交失联后何时允许再发，以及单镜修改究竟使哪些下游输入和授权失效。

这些问题在现有源码或历史实验中都有具体反例。D0 只需给出可判对错的契约和样例。框架、SQLite 驱动、组件渲染方式和实际恢复效果可以留给 I0 及后续验证，无需重开产品问答。

## 审阅范围与版本

已完整读取 [linear-task-collab](/home/sean/.pi/agent/skills/linear-task-collab/SKILL.md:1) 和 [project-docs](/home/sean/.pi/agent/skills/project-docs/SKILL.md:1)，并逐行读取以下三份文件。主工作树为 `war-35-schema-freeze-review-20261114@d6b6731e44b21260885160bd9e6825a7ed274143`。技术审计第 7 行所记 `78f16a6` 是其祖先，两提交间的已提交差异只有 `docs/knowledge-governance.md`。**三份 WAR-37 文件在本次主工作树均为 `??`，因此两份正文由 SHA 固定，不能用 HEAD 单独复原。**

| 已完整核验的输入 | 版本与适用范围 |
|---|---|
| [Canvas-first 产品决策，第 1–79 行](/home/sean/projects/canvas-lab/docs/planning/WAR-37/canvas-first-design-decisions-20261125.md:1) | SHA-256 `600f700853489d95dfb476758a0e5463035b1d502e31603ea5671cd62eb099bd`，与指定值一致。 |
| [技术架构审计，第 1–176 行](/home/sean/projects/canvas-lab/docs/planning/WAR-37/technical-architecture-audit-20261125.md:1) | SHA-256 `57823c14e042a74b669eec5fbbe5a3ab4e0e44b9d591646fa0fa058552fdd6ee`，与指定值一致。按第 137 行的优先关系解释 Q32、Q38/Q39。 |
| [WAR-37 README，第 1–126 行](/home/sean/projects/canvas-lab/docs/planning/WAR-37/README.md:1) | 第 3–7 行是当前入口；后文包括不同日期、不同 Chrome 环境和不同证据等级的历史记录。 |
| Linear 当前正文 | 实际只读回读 WAR-37、42、94，三者均为 In Progress。WAR-37 已确认 Q1–Q40，下一步为 D0；WAR-42 承接产品接入及受信持久化；WAR-94 管跨任务进入、退出和验收条件。I0–I4 仍是草案。[WAR-37](https://linear.app/xiangshushu/issue/WAR-37) · [WAR-42](https://linear.app/xiangshushu/issue/WAR-42) · [WAR-94](https://linear.app/xiangshushu/issue/WAR-94) |

### 可以复用到什么程度

> 🧠 **From Hindsight memory (WAR-118 explicit HTTP canvas routing)** — WAR-118 已有按 `projectId + clientId` 定向操作和回读的先例，写入成功与客户端收到回执可能分离。

本次核对了主树未跟踪的 WAR-118 原始记录，SHA 与报告一致。B 画布创建、修改分别返回持久化版本 789、790，错误 client 返回 409。这给在线投影提供了可用入口；该记录明确限定为 B 单侧，也没有覆盖关闭最后一个标签后的派发。[原始回执](/home/sean/projects/canvas-lab/docs/validation/WAR-118/live-chat-b-20261123.json:88) · [验收边界](/home/sean/projects/canvas-lab/docs/validation/WAR-118/live-chat-b-20261123.md:28)

| 能力 | 实际核验及复用边界 |
|---|---|
| Canvas 与专业节点 | 主树已有 IndexedDB 集合版本 CAS 和 Agent 写回。WAR-37 记录了日常 Chrome 中六个原生节点、定向选镜和刷新恢复；后来的证据插件 v0.2 记录的是隔离浏览器验证。后者能展示双帧和定位原图，“复制问题给 Agent”仍需用户粘贴。两者都不能验收新活动层、领域写入或正式审批。[集合 CAS](/home/sean/projects/canvas-lab/infinite-canvas/web/src/lib/canvas-persistence-v2.ts:93) · [六节点记录](/home/sean/projects/canvas-lab/docs/planning/WAR-37/README.md:11) · [v0.2 交互与边界](/home/sean/projects/canvas-lab/docs/planning/WAR-37/shot-evidence-native-plugin-v0-20261118.md:13) |
| Director 与场次材料 | WAR-35 隔离 `f00be85` 冻结 v0.1.0 设计契约。WAR-36 隔离 `01d2fe1` 的双错样本被正确阻断，但漏报一条可定位原因，修复后没有最终独立签核。主树 WAR-122 留有真实整场 Skill 文本交付；WAR-42 主树未跟踪报告留有四镜、同空间 15 帧及遮挡证据，整场导演质量判为 **Not Accepted**。可以复用格式、工具和反例。[WAR-35 Schema](/home/sean/projects/canvas-lab-worktrees/war-35-v0-freeze-preflight-20261117/docs/planning/WAR-35/director-plan.schema.v0.1.0.json:4) · [WAR-36 双错样本](/home/sean/projects/canvas-lab-worktrees/war-36-d1-sol-repair-20261124/docs/validation/WAR-36/20261124-d1-postfix-review/README.md:13) · [WAR-122 真实原答入口](/home/sean/projects/canvas-lab/docs/validation/WAR-122/README.md:7) · [WAR-42 视觉判定](/home/sean/projects/canvas-lab/docs/validation/WAR-42/r2-four-shot-visual-run-20261118/visual-review-findings.md:9) |
| 3D | WAR-126 隔离 `c5cc09b` 有三个准备场景的限定证据。WAR-151 隔离 `3189ccb` 可复用 registry、规划和执行工具；I3 的用户确认针对 S01-R1 的新首尾预览，另有 73 帧轨迹核验。I4 整改只有离线回放，生产 resolver 和新链路 live 仍待证。可先选已准备的一个空间。[WAR-126 适用边界](/home/sean/projects/canvas-lab-worktrees/war-126-r2k2-isolated-20261124/docs/validation/WAR-126/R3c8-research-closure-and-integration-handoff-20261124.md:15) · [I3 用户确认](/home/sean/projects/canvas-lab-worktrees/war-151-i1-20261124/docs/validation/WAR-151/I3-acceptance.md:3) · [I4 整改边界](/home/sean/projects/canvas-lab-worktrees/war-151-i1-20261124/docs/planning/WAR-151/I4-tool-skill-handoff-20261125.md:19) |
| H3 | WAR-38 隔离 `7d01652` 的真实有声 Ref2VA 来自**固定 runner**，同轮 Gateway 目标只做了离线绑定。本次重新计算原 MP4 的 SHA，与历史记录 `0d9411ad…5f60e` 一致；留存流信息为 192 帧、8 秒、AAC。隔离 `0c5e3d6` 的空末镜修复留有 15/15 回归，仍有重钉摘要后悬空引用可编译的边界。[实际执行路径](/home/sean/projects/canvas-lab-worktrees/war-38-h3-compiler/docs/validation/WAR-38/README.md:30) · [流信息](/home/sean/projects/canvas-lab-worktrees/war-38-h3-compiler/docs/validation/WAR-38/runtime/streams.json:10) · [修复未覆盖项](/home/sean/projects/canvas-lab-worktrees/war-38-empty-frame-fix-20261123/docs/validation/WAR-38/p1-empty-shot-frame-boundary-20261123.md:22) |

已用 Git 核对上述六个隔离提交 `f00be85`、`01d2fe1`、`c5cc09b`、`3189ccb`、`7d01652`、`0c5e3d6`，均不是当前主树 HEAD 的祖先。历史能力可以选取适配，不能按分支名称推定已经接入当前产品。

## P1 · 冻结工程计划前必须解决

### P1-1　后台任务缺少脱离浏览器的专业执行入口

**影响。** 最后一张画布关闭后，已受理的 Blender 调用可以结束，但下一项已授权的 H3 输入整理仍可能无法启动。仅证明旧任务收尾，会让 Q26/E4 得到假阳性。

**证据。** 当前 `POST /agent/codex/turn` 要求 `clientId` 仍在线，还核对全局活跃 thread、会话和 revision；CanvasSession 保有一份 `busy/threadId/turnId`。现有 thread resume 值得复用，但不能直接承担多个专业实例的后台派发。[turn 入口](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/server/http.ts:320) · [会话状态](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/canvas/session.ts:63) · [Q26](/home/sean/projects/canvas-lab/docs/planning/WAR-37/technical-architecture-audit-20261125.md:58)

**最小整改与阶段。** D0 明定浏览器负责提交用户意图，Coordinator 按持久 Task/Attempt 调用不依赖在线 client 的执行适配器；专业执行只取得本任务包、允许工具及成果提交入口。首版可以共用进程和单个串行 Codex 执行槽，如实显示排队。**I0** 模拟“关页后才变为可运行的第二项任务”；**I2** 用真实专业执行入口证明它在零标签时开始，并在重新打开后回到原项目。无需预建多模型并发平台。

### P1-2　创作权威、专业单写和文件发布之间缺少一个可恢复的提交点

**影响。** 当前设计允许两种互不兼容的结果：SQLite 已宣布 Take 可用、媒体却不存在；或者同一专业角色的旧实例和新实例都能把成果写为当前版本。浏览器资产的 `storageKey` 或临时 URL 也不足以让后台在关页后取得同一份字节。更严重的是，历史适配探针已出现普通 `formalApproval:true` 元数据能够派发、修改包重新计算摘要后仍能编译的情况。[Q27/Q28](/home/sean/projects/canvas-lab/docs/planning/WAR-37/technical-architecture-audit-20261125.md:64) · [浏览器资产存储](/home/sean/projects/canvas-lab/infinite-canvas/web/src/stores/use-asset-store.ts:70) · [跨接口历史反例](/home/sean/projects/canvas-lab-worktrees/war-36-38-42-interface-audit-20261123/docs/validation/WAR-36/20261123-astra-director-compiler-canvas-audit/astra-final-signoff.md:3)

**最小整改与阶段。** D0 用一张权威表和一个提交样例约定三件事：

1. 给故事 Project 与绑定的 Canvas 实例分别命名和校验。Entity 拥有实体资产版本，Scene 引用 Location 及其状态，Shot 引用实体和证据，Segment 引用一个或多个 Shot 的具体版本，Take 归到实际 Attempt。Canvas 节点、浏览器 client、磁盘路径各自只作对应层的引用。
2. 专业 Agent 提交自己的候选；写入口校验 Project、对象、主责、当前 Task/Attempt、预期父版本和实际变更范围。Coordinator 更新调度，导演决定表达，用户的正式决定独立留据。整场审阅应明确哪些决定能满足适用 WAR-35 Gate、哪些仍是研究或专业意见。可在一次场次交互中收集需要的决定，无须新增逐镜弹窗。[专业单写约定](/home/sean/projects/canvas-lab/docs/planning/WAR-37/canvas-first-design-decisions-20261125.md:59) · [冻结 Decision 语义](/home/sean/projects/canvas-lab-worktrees/war-35-v0-freeze-preflight-20261117/docs/planning/WAR-35/director-plan.schema.v0.1.0.json:1317)
3. 文件先写独立暂存位置，校验并发布不可变字节，再在一次 SQLite 事务中接受对象版本、资产引用、Attempt 成果及发布记录。事务失败留下的孤立文件可以回收；缺件或 SHA 错误必须可见。受选 Take 应有可长期读取的文件归属，Gateway 可按保留策略清理自己的输出。[Gateway 清理行为](/home/sean/projects/canvas-lab/comfyui-gateway/src/tasks.js:63)

**I1 验证**同角色双实例争写、过期父版本、文件落盘后数据库提交前中断、媒体缺失，以及伪造节点批准元数据被拒绝。SQLite 驱动、表名和文件目录留给实施。

### P1-3　外部提交未知时，尚无足以判定“可再发”的依据

**影响。** 最危险的窗口是外部已受理、本地尚未拿到外部号。此时“按原任务号查询”可能没有可用的号。Gateway 给任务生成随机 ID，部分状态延迟持久化；重启时，未找到完成输出的在途任务可以被标为 `failed`。取消路径也可能先进入 `cancelling`，当时还没有 `promptId`。把这些状态直接解释成可重试，会重复生成、消耗第二次额度，或过早释放 GPU。[Gateway 持久化与重启](/home/sean/projects/canvas-lab/comfyui-gateway/src/tasks.js:85) · [外部任务 ID](/home/sean/projects/canvas-lab/comfyui-gateway/src/tasks.js:159) · [取消路径](/home/sean/projects/canvas-lab/comfyui-gateway/src/tasks.js:290)

**最小整改与阶段。** D0 规定一个提交意图对应一个 Attempt，发送前持久记录请求标识、冻结输入摘要、适用批次及已占额度；收到 Gateway task ID、Comfy prompt ID 后分别回填。按执行器实际支持的标识对账。**无法唯一认领就保留“待核对”，禁止自动补发、退回额度或把取消请求显示为已取消。** 同一回执重复送达只记一次；迟到成功回到原 Attempt，不覆盖新版。界面 Process 双击或重连须复用同次命令标识，用户另开方案则取得独立身份。

工作流内部委托授权、用户对**实际 H3 输入及批次限额**的授权、运行时 Hive 租约应分别核对。真实执行适配器需有合法宿主身份或已有受支持的执行路径，记录实际字节/槽位、租约、提交、心跳及终态；审批弹窗、剩余预算或租约任一项都不能单独放行。**I0** 注入“已收未答、无外部号”、取消与成功交错；**I1** 做崩溃重启对账；**I3** 才在当轮授权下验证真实执行。[Q24/Q25](/home/sean/projects/canvas-lab/docs/planning/WAR-37/canvas-first-design-decisions-20261125.md:38) · [Hive 提交与终态契约](/home/sean/projects/canvas-lab/docs/agent/hive-comfyui-dcr.md:36)

### P1-4　Q32 缺少能判定“只重算受影响部分”的样例

**影响。** 如果按整场版本失效，改第二镜会让第一镜也被重做；如果只按 Shot ID 失效，一个同时包含两镜的 H3 Segment 又会被错误保留。当前 Agent Undo 能恢复整套节点和连接快照，写回入口还单独识别 `run_generation`。若专业投影与普通画布操作共用这条语义，Undo 或回投都有机会恢复过期展示或引发错误执行。[Q32 最终确认](/home/sean/projects/canvas-lab/docs/planning/WAR-37/technical-architecture-audit-20261125.md:88) · [Agent 操作分流](/home/sean/projects/canvas-lab/infinite-canvas/web/src/pages/canvas/hooks/use-agent-bridge.ts:48) · [Undo 快照恢复](/home/sean/projects/canvas-lab/infinite-canvas/web/src/pages/canvas/hooks/use-agent-bridge.ts:101)

**最小整改与阶段。** D0 写定一个双镜例：只改 Shot02 机位，保留 Shot01 的镜头和关键帧引用；重算 Shot02 预演及消费它的 Segment 输入清单。两镜共用一个 Segment 时，该 Segment 的清单随之变更。生成端再次核验原批次是否涵盖新清单。草稿、布局、普通 Undo/Redo、投影重放均产生 **零派发**；用户明确提交一个恢复旧内容的新正式版本，才按正式提交规则判断。无实质变化不建新版本、不重算。

已有相关任务运行时，把“取消后执行、保留并排队、仅保存”的选择与正式版本一起记录；用户尚未选择时不抢先派发冲突分支。“仅保存”应在重启后仍有效。**I0** 验证状态表，**I1** 落实版本与依赖检查，**I4** 验证用户实际操作；首次验证不能拖到真实生成之后。

## P2 · 有明确实施阶段的问题

| 问题与影响 | 证据 | 最小整改与阶段 |
|---|---|---|
| **Q30 对照缺少共享的判定标准。** 两个框架都能呈现“最终完成”，其中一个却可能重进执行两次。 | [Q30 同契约要求](/home/sean/projects/canvas-lab/docs/planning/WAR-37/technical-architecture-audit-20261125.md:74) | **D0** 定义输入事件和预期可观测结果。**I0** 两者使用相同 SQLite 业务契约、模拟执行器、故障切点及调用计数，比较并行汇合、人工等待、重启、未知、迟到、取消；记录版本、附加状态、代码与调试成本。若两者均无净收益，最小备选为同一状态表的纯函数转换＋SQLite 事务＋现有执行适配器，仅需证明关键反例，不建第三套产品。 |
| **Q33/Q34 会话恢复可能夹带旧事实或重复委托。** 现有 thread 可以读历史和恢复，但运行头、角色、对象版本和专业交付另有身份。 | [任务包](/home/sean/projects/canvas-lab/docs/planning/WAR-37/technical-architecture-audit-20261125.md:92) · [thread 恢复源码](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/agent/codex.ts:97) · [WAR-90 输入冻结先例](/home/sean/projects/canvas-lab/tools/director-runtime-v0/README.md:37) | **I1** 保存请求者/执行角色、目标与冻结引用、场次叙事时点和人物已知、期望输出、缺失项、实际补读版本、授权及委托 ID。补读不能悄悄读到新版。**I2** 分别验原 thread 续用、丢失后新建、并行分支隔离；旧 turn 迟回只能交回自己的 Attempt。同一会话串行，不必每个工具调用建立 Task。 |
| **Q35 投影去重与保留布局需要同一个重放用例。** 只按对象去重会吞掉第二个合法视图；按通知建节点会重复，隐藏视图也会在重连时复活。 | [Q35](/home/sean/projects/canvas-lab/docs/planning/WAR-37/technical-architecture-audit-20261125.md:100) · [现有集合 CAS](/home/sean/projects/canvas-lab/infinite-canvas/web/src/lib/canvas-persistence-v2.ts:93) | **I1** 让成果与发布记录同事务生效；**I2** 用稳定的项目、画布、视图身份加对象版本合并，保留本地布局、折叠、隐藏或删除视图记录。实测同对象双视图、用户移位、离线连发两版、重复及乱序通知、换 client 重连。错误目标应拒绝，首次布局建议只应用一次。 |
| **Q36/Q37 的研究插件入口和三类边都可能误入旧生成路径。** 现有 `add_node` 只枚举五类，历史脚本先建 text 再改专业类型；现有生成逻辑从 `CanvasConnection` 收集输入。 | [Agent schema](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/canvas/schemas.ts:52) · [试点两步建卡](/home/sean/projects/canvas-lab/docs/planning/WAR-37/put_pilot_in_normal_chrome.py:51) · [生成输入收集](/home/sean/projects/canvas-lab/infinite-canvas/web/src/components/canvas/canvas-node-generation.ts:137) | **I2** 建一个可验证的专业视图创建入口。通用声明式组件先覆盖摘要、媒体、状态和操作，再用一个开发者编写的关键帧对照/标注组件验证特化；未知组件降级显示。语义引用归领域对象，制作依赖归 Task，专业子流程 I/O 归类型化端口；逐类定义连、断、删的后果。验错端口、循环依赖、普通旧边仍可生成，以及专业关系叠加后旧生成输入数不变。 |
| **Q39 容易只交付一个会动的状态图标。** 当前证据插件能复制询问文本，不能就地发出真实指令。SSE 事件也不足以在重连后说明哪位实例正在处理哪个对象。 | [Q38/Q39 最终解释](/home/sean/projects/canvas-lab/docs/planning/WAR-37/technical-architecture-audit-20261125.md:124) · [既有插件交互边界](/home/sean/projects/canvas-lab/docs/planning/WAR-37/shot-evidence-native-plugin-v0-20261118.md:15) | **I2/E2** 让用户在画布点选一个真实实例，看到其 Task、目标和等待原因，发出一条合法指令，能追到接收、实际委托、回执和成果。重连从持久状态重建；未知显示待核对。位置、动画、虚构通信或模型“思考进度”均不计入验收。 |
| **Q40 有可行样本，但真实创作的通过条件还不够具体。** 文件可解码、关键帧存在、导演意图成立是三层证据。历史四镜已有几何改善而导演判定未通过的直接例子。 | [E1–E7](/home/sean/projects/canvas-lab/docs/planning/WAR-37/technical-architecture-audit-20261125.md:164) · [四镜视觉反例](/home/sean/projects/canvas-lab/docs/validation/WAR-42/r2-four-shot-visual-run-20261118/visual-review-findings.md:24) | **I3** 开始前固定一个已有空间、两人、两镜、1–2 个生成段和一个可观看的导演意图；写明采用哪个 3D 适配器及哪个 H3 发送器。逐段保留真实回执，分别记录 H3 技术评价、导演表达评价、用户看过新鲜预览后的选择或拒绝。失败 Take 保留；只有一个有效候选时允许接受或拒绝，不为展示比较 UI 自动增发 GPU。 |

## P3 · 非阻塞

**历史入口容易被当成当前停点。** WAR-37 README 顶部已指向 D0，但第 30 行仍把较早的浏览器验证列为待办，第 125 行仍保留 Backlog 文案；技术审计第 7 行也是旧 HEAD 和当时的服务快照。接手者若从搜索命中直接进入，容易重跑历史实验。**最小整改及阶段**：主协调者保存 D0 结论时，在历史段落入口加一句适用日期或指向顶部，并附本次 HEAD、两份 SHA 和隔离树入口即可。原记录值得保留。[README 当前入口](/home/sean/projects/canvas-lab/docs/planning/WAR-37/README.md:3) · [历史停点](/home/sean/projects/canvas-lab/docs/planning/WAR-37/README.md:125) · [旧环境快照](/home/sean/projects/canvas-lab/docs/planning/WAR-37/technical-architecture-audit-20261125.md:7)

## I0–I4 的最小阶段调整

| 阶段 | 建议进入或退出条件 |
|---|---|
| **D0 → I0** | 用上述四个 P1 样例冻结可观察结果：零标签派发、正式成果提交、未知回执、单镜修订。无需先定库或全量 Schema。 |
| **I0 → I1** | XState/LangGraph 同契约比较给出可复现结果和选择理由。I0 覆盖 **E3/E5 的模拟部分**，查执行次数、额度、正式版本和旧成果归属。 |
| **I1 → I2** | 单写、文件提交、批次与 Attempt 绑定、发布重放有可调用的最小接口。I2 的布局和组件工作可并行；对外宣称后台与恢复已通，须等 I1 接口与真实执行入口接通。 |
| **I2 → I3** | **E2/E4** 在真实浏览器与后台任务上成立，尤其须记录关页后新开始的下一 Task。**E5** 用隔离进程重启及可控外部回执完成，无需为制造故障重启生产服务或调用真实 GPU。 |
| **I3 → I4** | **E1/E6** 串起当场实体与空间引用、Beat/Blocking/Shot、真实 3D 帧、导演审阅、实际 H3 输入、独立批次授权、新 Take 和选择。没有当轮 GPU 授权时，准确退出到“待生成”，Q40 保持未完成。 |
| **I4** | 在日常 Chrome 完成 **E3 的真实单镜修订和 E7 的用户验收**，核对布局、旧候选、冲突处置、比较及最终选择。WAR-42 承接接入，WAR-94 引用各项证据和未证范围；D0 后再决定是否拆任务。 |

**未证边界。** 本次执行了文档、源码、Git 谱系、Linear 正文和指定历史文件的只读核验，没有重跑历史测试、打开或修改画布、启动服务、安装依赖、执行 Blender/H3/GPU、提交 Git 或写入 Linear。当前服务健康、SQLite 驱动兼容、两种框架的实际恢复行为、后台宿主身份、真实活动层交互和新场次 E1–E7 均未在本轮验证。**设计转为 Ready 的条件是四个 P1 有唯一可判的预期结果；运行成功与用户创作验收分别留给对应阶段。**

