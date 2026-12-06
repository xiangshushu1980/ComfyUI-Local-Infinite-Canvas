# WAR-170 · 专业 Agent 主线现行检查点与接续规划

> **2026-12-06 接续更新：** WAR-172 已在主线 `a43d483` 正式部署，限定真实浏览器 smoke PASS；完整人工使用待验，WAR-170 仍处于 D4 人工体验。以下现场基线为原检查点历史快照，部署后状态及证据以 [war-172-formal-deployment-and-d4-human-entry-20261206.md](war-172-formal-deployment-and-d4-human-entry-20261206.md) 为准。

日期：2026-12-06。状态：In Progress，剧本 Agent D4 实施及限定真实验收完成，待人工体验与反馈收口。此文是接续索引，不重冻设计、不替代原始证据、不授权提前开发 W/D。

## 1. 现场基线
- 源码：/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204，分支同名，核查 HEAD 5884fb206688123c1f48274d83115bc1be28bda1，git status 空。4179264（WAR-172）已被继承；2ceddef、5884fb2（WAR-173）与 WAR-171 保留。权威资料另在 /home/sean/projects/canvas-lab/docs/planning/WAR-170/，资料仓库基线 472fb812，存在大量既有修改及未跟踪资料，不混入本次提交。
- 现场 canvas-lab-web active，PID 69041，启动 12-06 14:22:09 CST，工作目录为上述源码树，作品 HTTP 200，SIWC/Hive active。f3ea890 基础配置部署记录与 PID 相符。4179264 提交于 15:03:36，5884fb2 于 15:09:27；WAR-172 Linear 明确未正式部署/重启。WAR-173 R2 已单独发布生产静态资源（其 Linear 记录），可能已有新前端，不能据此认为 Edit Message 后端也已加载。下一轮核实前后端同版、正式浏览器验收。未在本轮重启/发布/调用模型或 GPU。
- WAR-171 In Progress：E4c 参数交互已正式部署限定 PASS，真实新配方、非横屏、切换等仍归该任务。WAR-173 In Progress：R2 外部精选库已代码提交及静态部署，人工筛选继续，不进入 Agent 提示词工具。两者非剧本收口的先决条件。
- WAR-172 In Progress：隔离真实模型及浏览器、14/14 定向、集成后 H3 1/1 和 CLI Vite build PASS；Server 50 PASS/19 SKIP/0 FAIL；本地合并未推送。正式部署/浏览器及人工停靠待办；不重新实验缓存。

## 2. 现行设计及冲突优先级
以下均指本目录中的冻结稿；旧候选、阶段“未实施”记录为历史，实施状态以后续验收为准。若明确冲突，采用用户后续修订，而非整篇覆盖。
|依据|现行规则|
|---|---|
|p1-agent-knowledge-design-frozen-20261204.md §6A / p2-agent-delivery-frozen-20261204.md|剧本 N（叙事、事件、证据、未知）、实体 W（故事世界、状态、参与、知情与关系）、导演 D（意图/Beat、观众认知与表达）；分析/维护/产出区分，唯一主责、按需最小充分消费，不全量灌上下文；P2 四场是纸面参照而非答案注入或已交付 W/D。|
|p3-canvas-interaction-frozen-20261204.md / p4-agent-communication-frozen-20261204.md|Canvas-first、节点入口、独立 NPC、原生对话；直接依赖、固定版本、按需协作、Side Talk 继承且独立；不引入作品级 HS/复杂总线。|
|p5-development-plan-frozen-20261204.md / role-incremental-delivery-20261205.md|直接现有开发版、E0–E4 目标及 P0 验收仍有效；后者修正实施顺序：剧本→实体→导演，每个独立人工体验回修；E2/E3 不是同时实现三角色命令。|
|adc-design-frozen-20261205.md / e1c-knowledge-work-tools-frozen-20261205.md|SQLite/blob 权威与 Markdown 呈现分离；每作品每类型 uint32 单调分配、短引用、原文保留；工具按需读/短回执、完整首次提交及局部 typed patch、Coordinator 单点原子发布、父版检查、无变化不建版；历史完整归档、不建立 checkpoint 裁剪引擎。D4/WAR-172 更新具体写入/分叉限制。|
|d1-business-branch-nodes-frozen-20261205.md / d2-script-node-interaction-frozen-20261205.md / d3-script-npc-interaction-frozen-20261205.md|共享章场骨架、域内一致域间独立；摘要→详情→依据/原文、固定引用、历史只读、同版恢复；NPC 实际操作与负责对象分离，可靠停止/显式重新发起，替代完整暂停续跑要求。|
|e1c-4-r5-interaction-20261205.md / script-human-feedback-r1-frozen-20261205.md / R2–R4 / unified-recycle-v1-design-20261205.md|R5 替代禁删；删除投影不删权威，同版/选择版本恢复。R1 替代 D2 默认 Side Talk：节点问答进主会话，主动新建 Side Talk；N 版本统一、右瀑布、独立标题/书本详情、普通原生节点不变、软回收恢复。后续 282fa76 隐藏空闲队列及显存。|
|d4-professional-interaction-candidate-frozen-20261205.md §1–5|Q1–Q6 C：取消 N 整体批准（兼容字段非审批状态）；主会话职责内证据支持的专业纠错/补漏可自主提交，明确仅讨论除外；替代 ADC/D2 明确保存限制。WK/CP 持久共享、独立候选、版本/派生，偏好不是采用；仅明确采用/授权才通过主会话 CD 及原子应用，S@1 不改。Side Talk 权威只读，可共享 WK/CP、明确转交。删除会话或回收候选不撤销已生效决定。|
|message-edit-unified-fork-scope-20261206.md + WAR-172 实现/集成|历史用户消息之前分叉，原路径保留；完整工具对、精确双模型边界、旧归档不可可靠定位拒绝；Edit Message/Side Talk 不撤销 N/WK/CP/CD 或画布副作用，不能把聊天分叉理解为作品版本回滚。|

## 3. 已完成公共基础设施（不再专项研究）
原生 Vercel ToolLoopAgent、角色 Skill/AGENTS、订阅登录持久化及恢复提示、独立 run/后台、主会话新建与管理、Side Talk 完整历史继承、归档与真实状态；复用 Canvas SDK、Coordinator/SQLite 及权限。E0/E0c 已真实角色文本接线，但非 W/D 专业成果验收。
2ab5908 Skill 前载及按请求统计；ba68486 SIWC Responses WS 严格前缀/同连接增量，失配全量、HTTP fallback（已出事件不自动重播）；4b58f2c 连接隔离及 affinity 恢复；f3ea890 基础配置 hash（实际指令、AGENTS/Skill、有序工具 schema）按组/角色/模型/配置跨作品共享亲和，独立 thread 与归档；每轮加载文件，旧交互会话按需迁移，非冻结旧配置仓库。真实 8/8（7 full/1 delta），跨作品 6144/6413、新版 6144/6429，亦有零命中；session-id 非可寻址缓存，TTL/命中无保证。WAR-172 4179264 已合并历史编辑分叉（7/7 真实 Luna，5 full/2 delta）；正式部署仍待。两处既有 tsc：professional-usage.ts cached_tokens、server/models.ts HeadersInit；不单独扩大修复。MCP 实际运行时、历史配置仓库、长历史 checkpoint、缓存预热服务均非当前收口门。
资料：d4-websocket-production-20261206.md、d4-session-affinity-recovery-deployment-20261206.md、d4-base-config-shared-cache-20261206.md、war-172-message-edit-implementation-20261206.md、war-172-message-edit-integration-20261206.md。

## 4. 剧本 Agent 证据与实际缺口
- E1 真实 Luna Process：原文 S@1、N@1（作品/2章/4场、80s、事件/揭示/缺口）、持久化及浏览器投影/刷新，非 P2 答案回放。见 e1-real-script-first-delivery-20261204.md。后来正式作品 N@6。D4 部署时 S@1/N@6 SHA 不变、无 WK/CP/CD（本轮未重查 DB 内容，不把历史快照当当前库）。
- ADC/D1–D3 09698d9/d1d28ea；R1–R4 用户界面反馈及软回收已实现，R4 用户明确通过；后续 43ab604 修正引用高亮与 textarea 光标。源码与历史 commit 核查：packages/server/src/models/director-text.ts、professional-skill-files.ts、professional-chat-fork.ts；packages/ai-director/src/director-domain/{store,knowledge-documents,script-knowledge}.ts；plugins/canvas-lab-director/src/{script-projection,document-projection}.ts，workbench 原生 chat/NPC/store。D4 work_save/candidate_apply/script_candidate_revise 明确 script role gate，实体/导演并未具备等价业务实现。
- D4 I1–I3 5649f4f/6b7ad75/60399d4，V16 WK/CP、V17 CD；I4 a1cb02f 修复模型把多个候选合并、f72238f 修复只解释不实际纠错。最终 domain126/126、host9/9、Workbench236/236、构建 PASS。T1–T8 使用真实 Luna、实际 ToolLoop/HTTP/Coordinator/SQLite、Chromium；部分边界为受控测试（父版、幂等、删除视图、回收等），不是每项真实模型重跑。真实候选独立保存、组合/细化、Side Talk 读写工作成果、偏好不采用/明确采用、主会话纠错、后台并行、真实停止和浏览器恢复有证据。正式 D4 已部署，测试 CD/N 不导入生产。见 d4-i4-real-acceptance-deployment-20261205.md。
- 待人工核查：专业深度（叙事结构、事件粒度、依据/反证、事实/推断/未知、是否过度推断，如“离开站台”）；候选质量与粒度、主动性是否恰当（避免机械产节点）、修改是否真的提交并可见；主/Side Talk 转交、精确引用、布局与恢复、NPC 体验。曾有 SKILL_NOT_LOADED 后显式加载成功；基础配置前载/加载已改，需日常观察，不宣称必然复现或已完全消除。
- WAR-172 旧历史严格拒绝不可定位、只读归档不能切换分支、未真实验证实际工具写后分叉/所有角色/全部旧归档迁移；受控工具对和业务副作用不变已通过。正式验证以当前剧本实际使用为主，不要求重做缓存实验。长篇质量未验证，不作为当前四场首版额外硬门。
- 尚无 D4 最终人工确认；R4 的通过不能替代 D4。现无已知需重新冻结的重大产品决策；如人工反馈发现则局部确认。历史待办与实际缺口不同。

## 5. 下一阶段：剧本 Agent D4 人工体验与收口（建议执行顺序，非新框架）
1. 核对最新主线、现有静态资源/宿主版本及并行任务；在合适窗口完成 WAR-172 与当前主线一致部署，保留 WAR-171/173；必要正式浏览器 smoke（编辑最近/较早、切回、刷新、实际继续，原业务数据与创作决定不回滚），不重复已通过模型缓存专项。未正式验收前不关闭 WAR-172。
2. 用户实际操作《最后一封信》 http://canvas.localhost/canvas/war170-e1-last-letter ：核对总览/章/场及原文；问 SC3 转折、SC4 结尾；按需独立分析/候选/比较/组合/细化；明确仅探索，不替用户采用。对采用、错误修订、转交和恢复用明确用户意图或普通测试作品验证，区分真实创作决定与测试。NPC、版本、回收/恢复、刷新及 Edit Message 在工作中体验。
3. 收口门：真实分析可读、证据/未知清晰；主动专业协作合理，工作/候选持久可用，明确采用才生效，纠错实际提交，原文/稳定身份保留；主/Side Talk/历史分叉隔离且可操作；NPC/视图/版本/回收可靠；人工反馈中阻碍当前工作的问题已修复，必要定向回归通过，用户明确确认剧本可用。非当前角色专属、复杂调度、长篇性能优化等记后续，不扩大首版。
4. 用户确认后进入实体 Agent：依据 P1 §6A/P2 W，消费原文与必要 N/有效 CD，维护实体、故事时点状态、参与/知情、关系及不确定性，按需呈现、来源/版本、专业工具与实际协作。先做一个真实作品交付，人工体验/回修；不提前导演专属实现。
5. 实体通过才导演 Agent：按场消费原文+N/W 必需交付/有效决定，形成 Intent/Beat/观众认知与表达候选；真实体验后汇合 E2/E3/E4 三角色协作闭环。当前首版截止文本导演表达，不进入镜头制作/媒体生成。

## 6. 新对话提示词
继续推进 WAR-170 · 剧本 Agent D4 人工体验与收口。以 Eric 最新 Linear WAR-170、本文 professional-agent-mainline-checkpoint-20261206.md、D4 冻结及真实验收文档、实际源码与 Git/服务状态为准；当前核查 HEAD 5884fb2，保留 WAR-171/172/173。公共基础设施已完成专项验收，不重复缓存、WS、历史分叉研究。先核对并在合适窗口完成 WAR-172 正式前后端部署及必要浏览器验收，不替用户作创作决定。围绕《最后一封信》逐项实际体验剧本专业分析、工作/候选、明确采用与自主纠错、节点/引用/版本/回收、NPC、主会话/Side Talk/Edit Message，按真实反馈最小回修并记录证据。用户明确确认剧本可用后才开始实体 Agent，实体通过才导演；不提前 E2、不新增通用框架、不调用 GPU、不重复全面设计。直接现有主线、ChatGPT DCR 编码；普通测试及必要真实文本验证，重大业务决策或人工体验停靠。

## 7. 本次整理边界
只读核查 Linear、冻结决策/验收报告、Git 历史/当前源码相关实现及服务 HTTP；本次无新自动化/真实模型/数据库状态或用户体验验证，不变更功能代码、业务数据、运行配置、服务。历史验收按限定范围引用。未逐行审查全仓或重新审计原始证据所有文件。保留原文档、旧 Linear 历史及并行工作；本检查点为新的接续入口。
