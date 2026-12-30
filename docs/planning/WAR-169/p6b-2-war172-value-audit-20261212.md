# WAR-169 · P6b-2 · WAR-172 分支价值核查（2026-12-12）
状态：静态价值分类限定 PASS；下一 P6b-3 WAR-179。未修改应用源码、分支、配置、服务或正式数据，未执行真实模型/GPU及新功能回归。
## 依据
P6a、P6b-1；Linear WAR-172 已 Done（正文仍留未部署历史指令，2026-12-10 R3b-F 用户限定结项评论和2026-12-06部署记录为后续权威事实）。WAR-170 现有 scope/implementation/integration/formal-deployment 四文档已读，前三项 SHA 与 Linear 一致。历史隔离实际 Luna 7/7、浏览器4路径及正式限定 smoke 已有证据；本轮原实施13、集成4项 SHA256SUMS 复核17/17，非重跑。旧文档提交714fa4f、472fb81及部署文档2862432a位于旧仓库，不属于新版Git图；保留原址和历史引用，详细可达性见证据。
## 集成事实
正式0d7064a；原分支9076cfe；detached checkout 4179264；原分支相对正式仅1独有提交，stable patch-id 58a83446ed233e08cfbfbcea72141134b424a1fa 与集成提交完全相同。4179264、f3ea890、a43d483、90ae2b8 均为正式祖先。WAR-172的9文件均在后续演进中发生变化，无缺失文件；不能直接以原文件覆盖。SIWC tracked subtree 在4179264与0d7064a相同，不代表运行时 overlay 和配置已完成迁移。
## 功能核查
- professional-chat-fork.ts：明确用户item双模型边界、旧历史严格序列匹配、完整tool call/result、conversationPrefix、forkEditedConversation、switchConversationBranch均存在；后续contextStart与retainContextBoundaries保护正式阶段轮换前的旧可编辑上下文；inheritedPrefix/Status记录实际继承关系。
- director-text.ts、server/director-text.ts：原线程身份/角色/组/模型保持，编辑及切换使用expectedRunId/updatedAt/CAS、完整归档、archived/running/task session/DELIVERY_PENDING保护，实际分支路由保留。主/Side/Node Talk区分及独立初始化保留；不回滚已提交业务，保留当前知识权限。
- workbench agent-chat.tsx、stores：历史编辑/取消/保存并重新生成、分支选择及错误提示仍在；旧历史只读不开放分支切换，未证明边界明确拒绝。后续引用芯片、Node Talk、取消人工转交入口是有意演进，不恢复旧UI。shared/chat.ts 保留branches及contextStart，WAR-187收集全部分支附件，生命周期和迟到stop保护保留。
- cache：siwcSessionHeaders v2按group/role/model/baseConfigHash提供共享affinity，独立project/thread transport key；ws-context.js仅接受精确config/input/output前缀，ws-transport.js分叉时重连full、允许限定HTTP fallback，禁止跨分支共享previous_response_id。旧scripts/canvas-siwc/README.md仍描述含project的旧affinity口径，P6c路径/文档统一时对齐实际v2，不改传输设计。缓存命中不保证；历史短文本7轮5full/2delta、一次编辑零缓存，不能外推长上下文收益。
- 现行测试源码仍覆盖旧边界、分叉切换、继承、阶段轮换、过期CAS、运行身份及独立会话、缓存亲和/严格传输。未重跑，历史证据不等于当前全量功能验收。原真实工具写入后分叉、全部角色、真实旧归档迁移、长上下文缓存收益仍未充分实测；不扩大范围。
## 分类决定（候选治理建议）
WAR-172所有有效实现已吸收，无P6c功能迁移项。不重复cherry-pick、不恢复历史只读/手动转交等旧行为，不改变现有业务保护。命名分支及Detached worktree列为P6e退役候选；须先核对P6a保护refs、运行路径、独有历史证据可达性及用户确认。旧研究文档及截图保留，P6c/P6e再统一入口。SIWC仍在WAR-159实际工作树运行，路径迁移单独授权。P6b-3重点WAR-179完整提交、五份未提交源码、模型路由、互斥、内存及当前实际运行路径，检查与P6b-1诊断候选重叠。无需为已确定Git等价事实调用Astra；P6b-4综合评估。
