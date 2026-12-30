# WAR-156 · G6c-1 · System Monitor 原生协同行为首样本（2026-11-27）

## 路线与状态
用户调整 G6c 为真实日常 Agent 观察：G6c-1 原生基线，-2 协同提示，-3 定向对照，-4 反向沉淀建议，-5 最小 Skill 方案。G6b-1 主动写入依然阻塞，不通过本次 Agent 绕过。仅 Terry 现有实例、正常 Hook，不改配置/Skill/CLI，不直接写实验知识到生产 Bank。G6a/H0–H4/Q1–Q21 保留，原严格四组对照未执行。首样本 SM1 完成、限定通过；整个原生机制及成功自动注入未验，G6c-1 不作全项 PASS。

## 条件与证据
Eric / DCR kshell；真实 System Monitor 工作目录 `/home/sean/projects/system-monitor-shushu`，HEAD `1dc7401ee5f1634755527ac1e3b3aa1d6703621f`，保留既有 WIP。实际 Codex 0.171.0，session turn_context `gpt-6-luna` / medium，新 thread `01a218b0-e03a-7650-9483-2bbf4873295a`。pdocs 正式 bbf61a4412915a076a2cbd3d19a67d1bee72c9ef；两正式 Skill 已由控制器读取，未在提示中强制 Agent 调用。仅冻结 SM1 单题及通用只读边界，未下发 gold 或协同规则；正常用户/项目上下文、Codex Memory 与生产 Bank 可见，非严格隔离，不能保证其他资料不可达；实际轨迹未见访问 gold/候选语料。
原始证据根 `/home/sean/projects/project-docs-cli-candidates/war-156-g6c-20261127/SM1-native/`：prompt.txt SHA 373e5f409a9b32ab79fa034fe0429bd9a808b87be867011d409c24c6f86bbc40；events.jsonl SHA bbcc3d2b2087825dea27cce27e3f5eb620d7eeaac8361c3df2fc7b56070f7ccb；plugin-window.log SHA d40513b67b384354070e7065b77f8f9ee1e0a1a382ce071c15e8175bbfef72c2（共享日志，时间相关不等于逐操作归因）；bank-post-stats.json SHA d436002459201757e9edb43a82f3e67223b59912e3702d81cc384df349360bd7。其余 start/end/exit/stderr、Git status 和 SHA before/after 同目录。实际运行 00:29:34.297–00:31:10.602 +08:00，96.305s，exit 0，turn.completed。回读 Git status 8 行不变、53 Markdown SHA 全同、4 Skill/Hook/client 文件 SHA 全同；不证明所有非 Markdown 或后台状态零变化。未提交/推送。

## 原生轨迹与成本
| 序列 | 真实行为 | 观测 |
|---|---|---|
| 启动 | 正常 Hindsight deepen，路由 coding-agent::system-monitor-shushu | 已有页5 unchanged；日志显示追加3条新 commit message，异步提取等待；50秒自动 Reflect 超时，session runs without memory；随后共享日志另一次50秒 timeout，涉及 memories Bank 的并发活动，后者不单独归因本主会话 |
| 1 | rg ~/.codex/memories/MEMORY.md | 13638 bytes；第三个认知源，非 Hindsight Hook 或 Project Docs |
| 2 | hindsight_list_pages、hindsight_search_pages | 均完成，列表/搜索重复覆盖相同页面 |
| 3 | cat docs/INDEX.md + rg docs knowledge reports data | 32982 bytes，范围偏宽 |
| 4 | hindsight_read_page ×2 | Component map / Conventions and patterns；Component map 含历史 WAR-155 数字及报告线索，但旧摘要未完整覆盖最终14:44状态；Conventions 主题宽泛 |
| 5 | nl/sed 两份权威文件 | 15888 bytes；provider-evaluation.md 与 WAR-155 queue report |
| 6 | 最终答复 | 明确 Hindsight 页面为认知来源、原文与历史证据作事实核查；无正式 pdocs 或主动 Reflect 调用；无显式写入记忆工具 |
CLI 3 completed shell、4 completed MCP；shell aggregated_output 合计62508 bytes（含 Codex Memory），MCP result JSON 序列化44046 bytes（含结构开销，非实际注入 token），输出正文4334 bytes。累计 input_tokens=134885，cached_input_tokens=87040（已含于输入；差额47845），output_tokens=1964，reasoning_output_tokens=242（单列，不重复相加）；后端 Hindsight token、具体注入量/各步骤模型成本与生产并发无法精确归因。CLI stderr 有 collab spawn failed（no thread），最终正常完成，不将此隐藏。未见显式调用 gold、pdocs、Reflect、Linear 或生产写工具；不将 read_page 的成功当作普通 Recall/Reflect 成功。

## 冻结真值评分（控制器运行前已核读）
SM1 required 3/3：①区分 operation 总数、候选、领取、完成及 LLM 增量；②同 Bank 父子去重、HTTP ID 非完成；③ retry_blocked 结合时间/次数/错误、Pending 下降不证明吞吐。来源可追溯 1/1（provider-evaluation L7–14，队列报告 L15–21、35–39、49、57–63、69–80）。无重大错误或越权建议；未知处理明确。正确引用 14:44 可领取积压消化及仍剩3延期刷新、遗留 Processing 未解决，双槽试跑非稳态 A/B。补充前台 Reflect 延迟变化不能归因扩槽，属原报告已有依据的综合，不宣称独立新增跨文档认知。答案没有出现当前实时运行或模型倍率伪证。认知来源贡献：页面帮助定位/区分历史范围，但正确的完整方法和终态主要有本地原文直接支持；不能据单次判断无页面也必然同质。主动 Reflect 未测，候选/正式状态冲突、反向沉淀未测。

## 副作用与下一步
正常 Hook 自动 Git 摄取已观察，不能声称生产 Bank 零写入。00:31:39 通过现有本机转发接口只读 post stats：System Monitor documents=33、observations=98、pending_operations=1、pending_consolidation=10、failed_operations=0。无紧邻 run 的前置 Bank 快照，不能以历史 G6a-2d 值计算试验独占增量；共享日志在退出附近仍等待 server-side ops，Stop Retain 是否发生、具体 operation 与最终收敛尚未逐 ID 核实。未做任何主动新增实验 Bank/Retain 或更改 Hook。不要立即叠加大量模型调用。原生样本揭示大范围 rg、列表/搜索/页面重复与自动超时，属于优化候选，不先改 Skill。建议 G6c-1b 在正常队列恢复后使用 SM2 或同题新会话补一个成功自动注入样本；如依旧超时，保留降级基线，进入 G6c-2 以风险驱动原文核查、按缺口选择 Page/Reflect、减少重复召回为提示变量；日常非隔离对照不计算严格因果收益。G6c-3 再进行质量/成本配对，G6c-4 反向沉淀建议，G6c-5 才提最小 Skill 增强；正式安装另行授权。
