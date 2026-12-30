# WAR-152 · R3 最小工具组合与实施验收方案（审阅候选）
日期：2026-11-25；状态：独立审阅 CONDITIONAL PASS，评审提出的两处契约修订已落实，待用户确认；尚未实施或部署。
## 1. 决策依据与边界
权威输入为本目录 R0、R1a、R1b、R2a、R2b、R2c 报告及原始证据；各文件SHA与阶段记录一致。另核对 WAR-153 Issue 和 docs/planning/WAR-153-skill-governance-20261125.md；当前 linear-task-collab Skill SHA256 62a3e21f1e541bcd9a7f8f14d2357c245e9d2fe93fd55ab505bde5f9487d6d0f，project-docs SHA256 ad29b0e8544e8879b54294eca8f3000868eecf19209b24114ff242c206fbd585。两套 Skill 已由 WAR-153 更新：Linear 管任务与入口，Markdown 管权威知识与证据，Git 管版本，Hindsight 可选；Read/Maintain 按需触发，Audit 需明确授权。工具不是规则或权威知识库，不重复修改 Skill。当前12可用 worktree，1 prunable；报告均未提交Git，不声称备份或生产可用。
## 2. 推荐组合及依据
P0（最小可用）：rg 15.2.0、mdq 0.10.0、Git + Python 标准库，精确定位/章节读取/来源映射及回读核验。R1a五份章节抽样通过；R2a 5183份有效实例去重698份，10路径多版本；生命周期隔离测试通过。rg 基础Agent在R2c最快27.08s/10调用，但漏交接任务证据，不能以速度替代完整性。
P1（增强）：QMD 2.9.0 lexical 与 Lychee 0.24.2。QMD 698份去重索引1.95s/约23.7MiB，已知词Top5 7/7，完整自然问题0/4；CLI123–154ms，依赖约936MiB。R2c QMD减少返回量但41.27s/18调用；短查询与限量结果先验收，不做必经层。Lychee离线断链与锚点检查，R2a实际8树2类断链（16次），仅报告。P1不阻塞P0最小交付，但不宣称其验收已经完成。
P2（可选语义）：Xenova/multilingual-e5-small INT8 ONNX，CPU 8线程、384维，R2b 49文档741 chunks 15.225s/752MiB峰值；同11题Top5 lexical改写10/11、vector及RRF11/11；R2c三题完整正确2/3、2/3、3/3，融合48.08s且更多返回量；使用预计算语义，不等于动态全库或QMD原生hybrid。保留按需语义补充，暂不作为首版依赖或自动触发模型。量化模型下载来源/revision/hash见R2b。
排除当前部署 Meilisearch、Recoll、Grepdown、新MCP/HTTP daemon、Terry向量服务及Hindsight混用；并非证明其不可用，而是已有工具满足基础需求且规模/收益不足以支持额外基础设施。Terry DB/权限未证，不更改。优先复用可执行工具，不重写搜索/解析/向量数据库；薄层可用Python标准库，按需调用现成工具。
## 3. 最小接口候选（命名非定稿）
用户级通用 CLI 暂名 pdocs；建议实现独立小工具、项目配置指定 root 与 docs范围，不将 Canvas Lab 业务逻辑写入通用工具；具体安装目录/版本仓库在实施任务决定。ChatGPT DCR 和本机 Codex/Pi 使用同一 CLI，默认机器由调用方显式指定。
- pdocs locate --root ROOT --path REL [--tree ROOT|--sha256 HASH]：直接验证已知文件入口、实际来源和内容hash，不必先扫描全库；缺路径或同路径多版时按需使用来源清单，不默选主树/mtime/score。
- pdocs search --root ROOT --query TERM [--mode exact|lexical|semantic] [--tree ROOT] [--limit N]：exact 默认使用rg；lexical可用时QMD短词排名，semantic P2且明确启用；scope先过滤或过取后确保只返回目标scope（无法保证完整时明确告知，不能用全库TopK后过滤冒充scope内召回）；默认5个不同内容候选、最多10、每片段<=300字符、总输出默认约8KiB，若超出标记截断/分页；不自动循环搜或加载完整文件。精确模式应支持字面/正则显式区分。输出doc_id、来源id/路径、真实hash、行号、source_count、版本歧义、生成时点；命中片段不保证原文行号准确时标approximate，不能自动作引用。
- pdocs read --root ROOT --id ID --source SOURCE [--section HEADING | --lines START:END]：从真实来源回读，先核验 SHA；同内容可明确选择任一合法来源，不同内容必须明确选择；mdq结构提取不是原始逐行证明，需引用时返回原文行范围与准确路径。默认<=100行或8KiB，有next/截断提示；冻结证据按要求完整核对。无索引时支持显式真实路径与tree；hash不匹配返回STALE，不能回退缓存假称原文。
- pdocs refresh --root ROOT [--scope ...]：按需重新发现工作树与实际文档；不作为每次任务或每次search前置；报告构建代次、时间、错误、来源增删改，保留上次完整索引但明确stale/incomplete，来源不可读不推断删除；明确显式refresh、后续可按需校验变化，不自动监听。QMD派生内容索引按hash和路径映射更新；保留原路径检索信号的方案需实测。
- pdocs audit --root ROOT --scope ... [--links|--duplicates|--versions]：显式范围、只读报告，复用Lychee/来源SHA；整库审计需授权；相同内容与近似/语义冲突区分，不自动清理；引用链接按原始worktree上下文检查，不能在去重副本路径判定。status/help可作为轻量子命令或refresh输出；不新建额外服务。
CLI 输出 JSON 为Agent默认，支持简洁人读文本；状态 FOUND / NOT_FOUND / AMBIGUOUS / STALE / INCOMPLETE / ERROR；空命中与工具故障区分；scope和截断信息必带，路径真实存在才给可用引用。结构化接口候选，非已实现。
## 4. 数据契约、接续与调用边界
来源实体以仓库身份 + worktree绝对root + relative_path 标识，记录 branch/detached、HEAD、git status/staged、读取时间与sha256；内容实体完整sha256，映射一对多，source_id 为稳定的位置标识（仓库身份 + worktree root + relative_path），作用域及 snapshot_generation 作为独立字段；刷新不改变位置ID，路径移动时重新映射，历史快照与内容 SHA 用于版本校验。HEAD不代表实际dirty内容。以git worktree list自动发现有效注册树，以实际文件系统发现内容（untracked/modified纳入；ignored及嵌套仓库默认仅元数据；其他目录需项目明确scope）。prunable、缺失、权限、读中变化分开报告。旧内容最后一个来源确实消失才移出派生索引；扫描异常不得误删。索引位置独立于正文与Git，按repo identity隔离、可重建；建议轻量临时生成+原子发布 manifest，单写入锁/失败保留上一代，避免并行Agent半更新；不做商用权限体系。单文件回读验证sha，不能从多树副本的同名路径猜测。工具不自动提交、推送、移动、删除或修正文档，不写Linear、不写Hindsight。
Read默认路径：已知Issue -> Linear get_issue/必要当前评论 -> 资料入口 -> locate/read精确原文；缺口才search，短词重试一次，不足时允许语义补充一次，仍不足标待核。已知冻结SHA优先核对；当前有效性以用户决定、当前Issue和现行权威文档核对，非搜索rank或最新mtime。Maintain由Agent在授权范围局部修改真实文件、回读/按需refresh，不用CLI替代编辑器；Audit由用户明确授权，不把只读发现变成治理行动。工具不可用回退rg/git/sed，不把缓存或历史Linear文档当正文。WAR-153负责更新Skill入口，只有实际CLI验收后再局部接入；避免两个任务修改同一文件。
## 5. 分期实施与验收（建议）
I1/P0 来源与精确读取：真实Eric授权docs范围扫描，自动发现新增/移除worktree、未提交/dirty、ignored 元数据（默认不读正文，仅明确配置纳入才索引正文）、同内容不同来源、不同版本、源变化与失败；临时repo生命周期及读取验证。实际任务从Linear入口直接定位，不扫描全库、不依赖Hindsight；两个版本测试必须显式歧义。核验全库发现基线（动态变化允许，解释差异），正常扫描目标<=10s（R2a 4.46s）；精确查找/读取返回限量且准确；并发读刷新至少双Agent实际验收：读请求始终绑定一个完整代次，刷新失败保留上一完整代次并标记 stale/incomplete，来源不可读不得误判删除；R2a 未验证并发，不计已通过。无变更仅刷新必要映射。
I2/P1 排名和治理：固定QMD版本、隔离安装/缓存、索引重建及增删改；全库真实语料并与rg精确对照、同scope召回、同名路径、多来源、任务ID、短中文、长问题空结果；保留原路径信号，默认候选<=5且提供下一页；Lychee实际worktree链接正反例及已知两类断链只报告，跨路径近似重复另需收益证据。检索目标单次CLI<=500ms（不含refresh/Agent），目标已知问题Top5不劣于旧R1b样本；针对R2c三题确保源路径/行号及任务ID完整。实现通过后先实际ChatGPT DCR/Codex各一次无Hindsight接续，记录调用次数、返回bytes、实际总耗时；不强求每个任务都比rg快，准确性为先。
I3/P2 仅按需：扩大CPU语义全库测试、动态任意问题、分块/模型版本变化、真正增量和删除、scope过滤；模型可选安装/无GPU，预处理时间与cold/warm成本分开。新增盲题至少包含未知术语/跨语言/版本歧义/未跟踪，比较L1/L2和按需融合至少两轮独立Agent，正确且证据完整优先，额外时延明确；仅在有可重复新增召回且资源合理时接入，默认不启用。未证不得宣称完成，Terry重服务另需明确资源收益及授权。
I4 使用验证后交接：更新项目导航与WAR-153 Skill工具入口（按对应任务授权）；保留通用工具手册/依赖锁与版本化源码，不复制研究正文。未证事项：生产实现、全库断链与跨路径近似重复、自动监听、并发、全库语义、正式隐式调用；自动监听/商用安全/重服务不列首版必做。验收标准为拟议目标而非已测保证。
## 6. 任务建议
WAR-152 为预研，R3选型评审完成、用户确认范围后，建议独立实现Issue关联WAR-152/WAR-153，P0先行、P1按需、P2不阻塞。WAR-153规范已独立修改，保留其无Hindsight/触发验收，不重复治理。无需把每个阶段都拆Issue；实现阶段放同一任务，独立验收明确才拆。当前仅保存R3报告与评审证据；未经用户确认不安装全局CLI、不改Skill、不部署、不提交混合工作树、不处理实际断链。待用户批准选型并确认持久化/归档范围后，按linear-task-collab收口WAR-152。


## 7. 独立评审与采纳
GPT-6 Luna Medium 新会话，禁用记忆、hooks及用户配置，只读临时目录，审阅R0–R2c、R3及WAR-153现行规范；原始结论 CONDITIONAL PASS，耗时63.77s。审阅人认为选型证据充分、分层合理。两项实施前修订已落实：source_id 与 snapshot_generation 分离、ignored 默认仅元数据；另明确并发双Agent为待实施验收，失败保留上一完整代次。非阻塞建议纳入I1–I3。未再次发起独立复核；修订由本会话按原审阅意见逐项核对。原始草案、提示、完整审阅与事件见 `r3-review-20261125-dC3upM/`。评审不是生产实施验收；保持用户确认门槛。
