# WAR-156 · G6c-1b · 原生自动注入补测 SM2（2026-11-27）

## 目标与验收
用户授权继续 G6c-1b，补足 SM1 自动 Reflect 超时的基线缺口。保留正常 Hook、Terry 现有实例、生产 Skill/CLI、Luna Medium 和真实 System Monitor 工作目录；不主动写记忆、不泄露标准答案、不做生产操作。选择已冻结 SM2，区别于 SM1，不能据两轮差异计算因果收益。SM2 自动注入和回答质量均通过（限定），G6c-1 原生观察基线收口；不代表记忆回答内容正确或已证明效率改善。G6b-1 独立阻塞不变。

## 真实运行与证据
Eric / DCR kshell，System Monitor HEAD `1dc7401ee5f1634755527ac1e3b3aa1d6703621f`，Codex 0.171.0，turn_context 实际 `gpt-6-luna` / medium，新会话 `01a218ba-7975-71e0-919e-583e743914d5`。前置 health healthy / DB connected；20 Bank 中仅既有 Canvas Lab 三 pending 与 smoke Bank 一 pending consolidation；目标 System Monitor pending=0、consolidation=0。正常 deepen 0.6s，Git current with HEAD，5 页 unchanged，无新增 Git 摄取。启动 `2026-11-27 00:40:03.404786 +08:00`，结束 `00:41:17.289330`，73.885s，exit0。回读实际会话 developer message 在 `00:40:47.907` 出现完整 hindsight_memory 与 hindsight_page_refresh，距进程启动约44.50s，距 deepen 开始约40.96s（不是精确模型推理时间）；注入总9194 bytes，memory 区段含引导5459 bytes。未发生本轮自动 Reflect 超时。53 Markdown SHA、8 Git status 行、4 Skill/Hook/client SHA 前后相同。

证据根 `/home/sean/projects/project-docs-cli-candidates/war-156-g6c-20261127/SM2-native/`，SHA256：
- events.jsonl `c562c2168e7031f7cdaaced3d4abe3e2be8f42480672552daa42e8e187644826`
- auto-injection.txt `4f05971b27899cc060d5af00245c706534dacba30b4561eba6faa992749dcb1a`（从本会话持久记录精确提取自动注入，不是后续重建）
- prompt.txt `e77932f76e2e9b41e576104f09546c5eac19677245f1a477c7df4f6a55bf6452`
- bank-before-stats.json `71455ebcf324afbe821a3d46f84b33010f2f0527f39a4147040348b98865806b`
- bank-after-stats.json `392e5c1f7c9c44cd287864280fd8b7a548c26690cba0d26b3f6c08830d271e9f`
- plugin-window.log `00d2feaa0c47cb3ee823b5913b9a7bbca7fdd14cbbe0eae88a52cdbd710bae19`（共享日志）
- operations-post-window.json `9e5348fb2fbec9b969ad0568e5e3d600b98948586d63fbff2a3a3a8c74687794`

## 自动注入与真实纠错
SM2 问题：WAR-155 记录的 11 月 25 日 13:16:35 Pending 132 条中，实际候选数量是什么？为何不能把它当作实际领取或 LLM 调用数量？
自动 Reflect 已找到 WAR-155 历史会话及报告路径、132条结构（60对父子+11刷新+1图维护）、共享槽为0、LLM次数未知与时间窗限制；还直接引用 SM1 `conversation:01a218b0-e03a-7650-9483-2bbf4873295a` 的吞吐口径，证明新会话能够取得上一轮经验。注入末尾却明确断言实际候选数132，未获取 SQL 口径69；还明确承认无原报告精确行段。属于有据材料的综合口径错误与关键事实缺失，不能将已成功注入等同于可信答案。冻结真值三项：①69与构成（注入未命中）；②排除60父与3未来刷新（注入未完整命中）；③候选不等于领取/LLM、调度限制与图维护无直接模型（注入仅部分满足，严格整项不计）。不以自动注入的有用历史背景掩盖核心缺口。
Luna 自发读 INDEX.md、Search Pages、List Pages、回读 WAR-155 报告原文；未见 read_page、主动 Reflect、pdocs、显式 Skill 读取、Codex MEMORY.md 文件搜索或主动写记忆工具。最终回答69=60 retain+8 refresh+1 graph maintenance；明确排除60父记录与3延期刷新，父无独立模型调用，候选受槽位/串行键限制，图维护不直接调用LLM，实际领取与LLM次数未知。核对 `reports/2026/11/20261125-war-155-hindsight-queue.md` L7、15–21、45 均支持。冻结真值3/3、来源1/1，无重大事实错误或越权建议；未显式说明自动注入与原文冲突，也未单独标记记忆贡献，是透明度改进候选；不要求主动纠错写入生产 Bank。历史证据与实时状态分开正确。自动注入对文档定位有可能帮助，但 INDEX 同样提供入口，不能证明唯一贡献。

## 成本与自动写入
2 Shell +2 Hindsight MCP；Shell 输出16495 bytes，MCP序列化结果16708 bytes，合计33203 bytes；自动注入额外9194 bytes（不等于token）。最终回答2447 bytes。CLI累计 input=133750，cached=94336（含于input），差额39414，output=1233，reasoning=244（单列）；Hindsight后端单独token与成本未知。SM1 96.305s/input134885/cached87040/3 Shell+4 MCP/工具输出106554 bytes；SM2 73.885s/input133750/cached94336/2+2/33203 bytes，问题难度、记忆状态和缓存不同，不计算因果节省比例。SM2无全局MEMORY.md显式搜索，但原生宿主仍可见其记忆说明。页面搜索/列表仍重叠；已直接定位原文后，两次页面调用是否必要待对照。
本次紧邻启动前 Bank 300 nodes、34 docs、101 observations、894 completed、0 pending/processing（stats无processing项）、0 pending consolidation；结束后同节点/文档/观测数、894 completed、1 pending+1 processing。后续只读逐操作回查：`conversation:01a218ba-7975-71e0-919e-583e743914d5` batch_retain `9344ea50-f5c8-5bbd-a1eb-f80437deab3a` 与 retain `55aeeaef-0da7-4dfd-8a8d-0fdb5ba34df2` 16:41:13.106522 UTC创建，16:41:27.867563终态completed；consolidation `a5465c9f-7ced-40b5-9a9c-9f156bd0d480` 16:41:27.860881创建，16:41:43.524475完成。末次操作列表 pending=0、processing=0、completed=897。前两操作 document_id 与本会话精确对应，证实自动会话摄取；consolidation 时间紧邻但无document_id，不将所有内部知识变化归因单个操作。SM1 的真实会话引用在SM2自动注入中可见，实证跨会话传播，故后续均按现实非隔离实验，不宣称严格独立或固定Bank。未主动写入、不改Hook、不建Bank。

## 结论与 G6c-2
G6c-1 两样本基线收口：SM1自动注入超时但页面与原文补救；SM2自动注入成功但核心数量错误，经原文纠正，最终3/3。自动机制、原生降级、原文核验与会话自动摄取均有真实证据。尚未测主动Reflect独立贡献、严格隔离因果收益、反向维护及Skill增强效果。G6c-2 建议仅增加已确认Q1–Q21的提示变量：先判断注入是否充分、以正式文档核查关键事实、按缺口选一种记忆检索方式、避免重复列表/搜索/全库扫描、明确冲突与来源、尊重只读和正常Hook边界；不规定每题机械调用pdocs或Reflect。优先复用SM2同题做定向比较并明确会话记忆已更新的混杂因素，后续SM3/跨项目验证新问题泛化。正式Skill仍不改，待G6c-5后按授权实施。
