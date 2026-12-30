# WAR-156 · G6a-2a Hindsight 原生控制面与协同能力映射（2026-11-26）

## 状态与资料归属
用户确认 G6 Q1–Q21 后提出关键问题：插件 Hook 自动触发，Project Docs 如何与其分工，哪些行为可制定/干涉？用户确认继续研究并要求保存。本文保存该问题、结论及执行证据，为任务专属补充；通用机制权威仍为 Eric /home/sean/.pi/agent/docs/infra/hindsight-coding-agents-research.md（H0–H4，SHA256 74febdebdeebd64d2f3ec31dada749b0119127845812ff488b2a7d27774eaf4b），不复制或改写既有报告。G6a-1 设计与语料计划 SHA256 6de49d39f4ca687a298ab08aeacd3947cc971ca9cdceb2b35dd07b4642ea2915，保留原文件；本报告补充执行前置和修正，不改变 Q1–Q21 有效决定。Eric / DCR kshell；仅只读核对与离线 smoke，不修改生产配置、不调用推理、不创建 Bank、不改 Skill/CLI、不删 Ledger。

## 控制层与主要决定
1. Agent/Skill 层：能规定何时阅读/维护 Project Docs、按需主动记忆操作、风险驱动核查、反向沉淀、来源/状态标注、禁止额外未授权写入；属于 Agent 行为引导，非硬约束或 Hook 条件判断。
2. 插件层：正式配置支持改变路由、自动触发、提取模式、注入模式、工具提示、页面策略、来源元数据；可改变输入/目标/触发，不保证模型行为。生产继续原生正常机制，G6 不先修改。
3. API/Bank 层：可指定文档身份、更新模式、来源、操作幂等 ID、召回预算/筛选与 Bank、Mission；不等于精确控制抽取事实及传播。新增主动摄取/更新只在授权隔离测试 Bank。
4. Hindsight 内部：Retain/Recall/Reflect/Consolidation/Pages 负责提取与综合；模型结果、自动语义重复消除、旧事实失效和页面收敛都不是确定性保证。Project Docs 不控制底层事实关系，不拦截正常 Stop。

## 现场版本与契约
Coding Agents 0.8.8；Codex CLI 0.171.0；当前 ~/.codex/config.toml 默认 model=gpt-6.2-sol、effort=medium（仅配置，不证明实际可调用或额度）。hooks/memories=true；hindsight MCP 已注册；hindsight-direct 也注册但 enabled=false，不算可调用能力；未启用它。生产 coding-agent.json 只有 serverMode/apiUrl/harnesses（codex reflectTimeoutMs），无显式下列协同控制覆盖；未全面核对运行时环境。只输出非敏感字段和是否设置，不保存凭据。
安装文件 ~/.hindsight/coding-agents/dist/ 与 H1–H3 SHA 一致：
- codex-sessionstart-hook.js 10611c9824a74d9121b4add58ac61d10bb73a6890c0709388165a4fdf0222f97
- codex-hook.js 3016158ae4b30cb53bc1d34caad8d109c2000711e7248e1dbfc9f3aeab5535dd
- codex-stop-hook.js 8edc380284426eff9f05629fa3c9e58df192858c00a475977aa5c827163d3b47
- mcp-server.js 72fd8dc5a7dadb3ba00b9a0d34da1338aa516775628fdba857bf1c6e4900ef46
实际 endpoint GET /openapi.json：1.1.0，原始响应 SHA256 035e4d4908012d2c1ce9d77c8ab3d3b4c22a99be61dede4a3b8b4e40b9a4595f。固定参考技能下 references/openapi.json 的 info.version=0.5.0，仅历史参考，不代替 live schema。第一次资料路径误用 references/api；实际为 references/developer/api，已纠正。未调用生产 Recall/Reflect/Retain。

## 配置控制矩阵（源码可证，未做生产行为试验）
| 控制面 | 入口 / 约束 | G6 用法 |
|---|---|---|
| 总 Hook | HINDSIGHT_DISABLE_HOOKS 非空即退出；SessionStart L3555、UserPromptSubmit L2429、Stop L2816。不是关闭 MCP/服务的开关，值 0 也非可靠启用 | 隔离试验可单进程禁用，正常生产保持 |
| 配置来源 | HINDSIGHT_CONFIG 指定文件；loadConfig SessionStart L1910 起先 env 后文件，再 harness/path/bank override；环境变量不必然最终生效 | 单独测试配置文件、核对最终路由，不能只依赖 env |
| Bank | bankId/dynamicBankId/bankIdTemplate/mapPathToBank/resolveWorktrees/optInOnly/optInPaths，默认 coding-agent::{gitProject}；path/bank 后置覆盖及命名 | 保留共享 worktree；隔离明确测试 Bank；路由和权限需动态验证 |
| 自动摄取 | autoSeed、gitIngest=message/full/none、codebaseSurvey、surveyRefreshCommits；关闭 seed 不等于关闭其他写入 | 正常生产不改；明确识别 Git 默认不摄取正文 |
| 自动注入 | autoInject=reflect/pages/recall/none，reflectTimeoutMs、injectTimeoutMs；自动 Reflect low，主动 MCP 默认 high；pageRefreshEveryTurns=0 因 ||1 不是禁用 | 按任务按需主动；自动模式不强制切换；若测试需禁用，另行隔离 |
| 会话 Retain | retainSessions（默认 true，Stop L2846）；retainExtractionMode、retainTags、retainMetadata、retainContext；context 自定义可能替换默认而非追加 | 可指导来源/语境；不当作准确性保证；不改生产 |
| Bank 策略 | manageBankConfig（默认 true）控制 configureBankSettings；defaultBankConfig 部分字段被插件过滤；插件补缺失策略并管理提取模式；保留既有 mission（H2 旧 conversation mission 与当前模板不同） | 自定义 Mission 候选须隔离试验，核对真实生效配置；manageBankConfig=false 不保证不建页或停止全部写入 |
| Agent 引导 | toolGuideExtra 可追加工具指南，MCP list_pages 描述鼓励非平凡任务开头调用；Project Docs Skill 是独立行为规范 | 不机械增加调用，协调原生引导与文档充分阅读；不保证模型服从 |
| Knowledge Pages | pages/customPages/pageTriggerType/pageTriggerCron；原生 delta/cron/auto/manual 与 stale 有独立语义 | 保留正常刷新；不把 stale=false 或刷新请求当作事实正确 |
| 认知 | Recall/Reflect/Consolidation/Pages 的输出非确定 | 证据驱动、按需核查；不可保证提取全覆盖或跨 Bank 自动综合 |

Mission 控制的含义：现有 git/gitlog/conversation/document/survey 是不同提取策略；可按原生 Bank 配置指导提取或综合目标，但 H2 已证模板与生效策略可能不同。将候选/正式、证据/推断、版本/来源提示作为隔离实验变量，不预先修改生产 Mission，也不把文档治理替代自动 Retain。configureBankSettings false 只跳过策略导入；configureBank 仍可 seedPages（SessionStart L1112–1177）。策略支持、配置读回、实际生成质量分别验收。

## MCP 与底层 API 的差异（修正 Q4/Q5/Q8/Q14 的可执行入口）
插件 buildPageTools（mcp-server.js L33509–33695）列出 8 项：sync_status、diagnose、search_pages、list_pages、read_page、reflect、capture_initiative、ingest_document（完整名称前缀 hindsight_）。普通 Recall 没有直接独立 MCP tool，自动 Recall 仍存在；不得把 page search 当普通事实 Recall。工具客户端固定在当前 bankId（selectTools L33721 起），Reflect 输入只有 query，主动预算由配置取值；无 per-call bank_id 或预算字段；调用其他 Bank 要原生显式 API 或独立配置，不假定跨 Bank 一次 Reflect。
ingest_document 仅 title/content；标题 slug（非 ASCII 或空 slug 加 SHA）生成 doc ID，潜在碰撞；client.retain 发 async=true，只有内部可传 updateMode/operationId/metadata。MCP 包装没有显式 update_mode/operation_id/source SHA，返回 ok/doc_id 仅提交返回而非后台成功；即使同标题也不能声称已经实现稳定显式 Replace 或幂等控制。原生工具建议以 Correction: topic 摄取纠正证据，但 supersede 为意图，非必然收敛。MCP sync_status 统计 seed 及队列，不是 Project Docs 内容一致性。capture_initiative 已有原生项目页能力，不把 Linear 任务自动复制为第二任务系统。
实际 API 1.1.0：POST /v1/default/banks/{bank_id}/memories（MemoryItem: content, context, metadata, document_id, tags, observation_scopes, strategy, update_mode 等；RetainRequest: items, async, document_tags, operation_id）；GET /documents/{document_id}、/chunks、/history、/operations/{operation_id}；POST /memories/recall、/reflect（支持 budget、max_tokens、include、tags 等）；GET/PATCH /config，页面相关接口。未调用写端点。Q4/Q5 主动精确身份与内容校验优先验证显式 API；Q8 若需要普通 Recall 则验证原生 API；Q14 显式 Bank 路由与读取边界仍需隔离测试。直接访问必须使用允许的 endpoint/Bank/凭据，不启用禁用的生产 MCP，不先新增 CLI 或数据库。
 
## G6a-2 离线隔离预检
Eric /usr/bin/bwrap 可用；仅绑定 /usr、/lib、/lib64、实际 Node 二进制（fnm v24.18.0 路径）、只读 plugin dist、单个 before/System Monitor corpus 到 /work，tmpfs /tmp、env -i、--unshare-net、HOME=/tmp、HINDSIGHT_DISABLE_HOOKS=1、HINDSIGHT_CONFIG=/tmp/no-config.json。首次 smoke 使用 /bin/sh 未挂载而失败，无运行结果；改为 /usr/bin/sh、显式绑定 Node 后成功。实际检查 /work/docs/knowledge/hindsight/provider-evaluation.md 可读；gold.json、corpus/after、宿主 ~/.codex 在容器内原路径不可见；三个安装 hook 脚本以空 stdin 分别 exit0。隔离命令未启动 Codex、未联网、未调用模型，未触发生产写入。这里只证文件挂载/离线 guard 的 smoke；不证明联网 Codex 模型调用、完整工具路径/进程级隔离、后台自动写入与 Bank 安全、MCP 不可绕过、模型上下文完全隔离。用只读 sandbox 或 --ephemeral 也不足以屏蔽 gold；--ignore-user-config、--disable hooks/memories、独立 CODEX_HOME、可见路径与网络白名单是候选手段，不假设等价于安全沙箱。不要用含生产 token 的环境探针。
 
## 阶段结论与下一步
G6a-2a 控制面映射及离线 smoke PASS（限定）；G6a 整体尚未 Ready。前述 21 条中能由 Agent/Skill 直接指导的保留；主动版本摄取/Recall/跨 Bank 使用精确原生 API 候选；自动 Hook 内部行为/派生收敛作为实验结果而非实施承诺。下一步 G6a-2b：确定实际测试服务/Bank 命名空间与允许写入权限、Provider/费用额度及模型、是否能隔离网络/凭据/历史上下文并固定 E2 记忆状态。优先隔离服务；若仅生产同实例测试 Bank，须用户明确同意共享资源风险并确认访问边界；不能用生产 Bank 做故意冲突写入。需要验证 actual Codex 受控启动、工具调用边界、Stop/自动初始化写入、gold/其他组不泄漏、模型用量可记录；不能严格隔离则降级为实用主动召回对照或缩减范围。不重跑 WAR-160 全研究。当前建议主测使用现有默认 Sol Medium（gpt-6.2-sol），实际运行与预算尚未获确认；G6b 不启动直至隔离与授权门槛明确。未提交/推送，非异机备份。
