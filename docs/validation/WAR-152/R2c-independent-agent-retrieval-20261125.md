# WAR-152 · R2c 独立 Agent 检索任务对照
日期：2026-11-25；状态：小规模独立会话试验完成；非全库、非重复性能基准。
## 1. 范围与方法
Eric Hotmail在线，WAR-152状态In Progress；同对话沿用已读Skill。固定R2b的49文档，加主工作树knowledge-governance.md另一个版本，50份/402449 bytes，全部来自R1b已哈希副本，测试结束逐文件hash未变化。未改真实文档、Skill、生产、Hindsight或GPU。三个独立Codex CLI 0.171.0会话，命令指定gpt-6-luna、medium，--ignore-user-config --disable memories --disable hooks --ephemeral --sandbox workspace-write，工作目录为各自隔离临时目录；无历史聊天/参考答案。三组并行运行，一次各3题，执行模型名称为CLI指定值。Agent被要求只通过统一Python工具检索，实际JSONL核对全部命令均遵守。共同工具list、sources、read（原文行范围最多100行）；基线search为rg regex最多40行，lexical为QMD BM25，hybrid为BM25和针对3个原始题目预计算的向量Top10 RRF k=60，均返回最多8个候选。没有直接测mdq的端到端收益；没有动态语义改写或真实QMD native hybrid。预计算CPU 744 chunks 14.707s、模型load0.337s，不计入Agent会话总耗时。语料固定、检索真值未给Agent，但小样本目标富集，评判由当前ChatGPT事后核对原文，非独立盲评。
## 2. 实测成本
三组均exit0。rg 27.08s/10调用/4唯一展开文件/57978返回bytes（list5487/search34534/read14883/sources3074）；lexical 41.27s/18调用/5文件/42010 bytes（5487/6447/23751/6325）；hybrid 48.08s/17调用/5文件/72368 bytes（10974/35724/19749/5921）。read数量为唯一ID，不含搜索片段；返回量为工具实际输出UTF8 bytes，不是context tokens。Codex turn.completed累计input/cached/output/reasoning tokens：rg 94324/68096/959/134；lexical 143631/122752/1437/247；hybrid 317666/266624/1435/0；累计量随轮数与缓存变化，不等于独立文档token或计费。并行调度、单次模型差异和搜索返回格式不同，不能据此宣称性能普遍差异。三组皆首先list；全文组前三个长关键词查询全部空，后改短关键词或直接按清单定位；融合组Q1、Q2目标位于初次候选，Q3初次未可靠定位两版，重复同一语义结果后list定位。工具本身不保证Agent停止重复调用。
## 3. 人工核对答案
Q1：ID50 docs/validation/WAR-98/stage-b-minimal-revision-guard-20261120.md L7,17–32,76–78支持存储集合原子CAS、冲突拒绝/用户先人工处理、非实时同步/合并/协作等限制。三组正确；rg与lexical引用覆盖核心，hybrid也引用正式验收。
Q2：ID23 docs/validation/WAR-126/WAR-151-integration-transfer-20261124.md L1–6明确用户批准另建WAR151、I0设计先行、冻结fd2e30c5eb811c6649676e401a622cb0c168f355、R3c8 SHA与未认证事项；ID30 R3c8 L3,11–16,26–33给技术证据和边界。rg仅ID30，结论方向正确但漏承接WAR151及冻结基线；lexical提WAR151但引用ID14路径写错（实际docs/planning/WAR-151/I4-tool-skill-handoff-20261125.md，非docs/validation/...），L4,12–13并不直接支持I0交接，亦未给冻结研究基线；hybrid读ID23并准确给任务、冻结基线缩写与边界，引用ID30补证。评判rg/lexical部分正确、hybrid正确。
Q3：ID6 docs/knowledge-governance.md L3 主树bb5aca7... tracked_modified，强调Read/Maintain/Audit及linear-task-collab，ChatGPT DCR按需读Skill；ID27同路径L3，11个tracked_clean worktree副本，强调按需project-docs和Hindsight说明。两份SHA不同，不能单凭路径确认现行。三组均读两版、查来源、正确辨识歧义。rg措辞将“遵循”近似成“按需使用”，不影响关键结论。按完整任务正确计rg 2/3、lexical 2/3、hybrid 3/3；部分正确不是全错。未证其他题型普遍收益。
## 4. 决策建议（R3待评审）
保留简单rg/原文读取为精确定位默认；QMD作为排名/大量命中缩减，提示优先1–3核心词、空结果短词重试一次；语义补充用于未知术语、检索空或证据不足，优先一次融合而非重复同一语义结果。固定ID来源查询、同路径版本并列、直接按源行/章节展开；候选输出限量、缩短snippet/来源映射，核对引用相对路径/行号及hash再答。Agent实际结果支持语义补充的正确性收益，但没有证明节约端到端时间或token。全库/真实交互与多次复验可作为后续实施验收，不先部署Terry或自建向量服务；R3决定最小工具组合和适配边界。
## 5. 证据
r2c-20261125-2RZ0M8/：fixture.json、questions.txt、vector.py、vector-results.json、tool.py、run-agents.py、各组prompt/answer/events/calls/run/stderr、metrics.json、SHA256SUMS。SHA256SUMS自身SHA256 553d9e7e592eca6700ceecb9ab929c13d1afd9dc0715b0e849c1c9052664b0bd。临时目录 /tmp/war152-r2c-bench-20261125，非部署；原文副本由R1b哈希映射重建。未提交Git。

