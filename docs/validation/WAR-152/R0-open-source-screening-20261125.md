# WAR-152 · R0 环境核查、开源初筛与 CPU 基线
日期：2026-11-25；状态：R0 完成，R1/R2 部分预研；未作最终选型或部署决定。
## 1. 边界与输入
Eric Hotmail 在线；Terry Gmail 在线。读 linear-task-collab、references/operations.md、project-docs、WAR-152（初始 Backlog，无评论）与 docs/planning/document-system-governance-discussion-20261125.md。Skill 权威归属冲突由并行任务处理；本任务不改 Skill，不改原始资料、共享数据库或服务，不运行 GPU。索引是派生数据，实际 Markdown/Git 是权威。
Eric: ripgrep 15.2.0, Python 3.12.3, SQLite 3.45.1（FTS5/trigram 可用），Node 24.18.0，uv/npm/CodeGraph 已有。PATH 无 qmd/grepdown/marksman/lychee/mdq/recollq/go/cargo。CodeGraph help 主要为代码符号和关系，不作为 Markdown 搜索能力已验证。npm view 返回 QMD 2.9.0/MIT/Node >=22。Eric 检查时 52 GiB RAM，51 GiB available。
Git worktree list 13 条，含 1 prunable；本轮选 main、WAR-126、WAR-151 三树。其余未扫描。
## 2. 公开工具初筛（官方文档能力，未实际运行各候选）
- QMD https://github.com/tobi/qmd ：MIT；CLI/MCP、collections、BM25、语义及 rerank；Node native sqlite/llama 依赖；2.9.0 npm 已核实。R1 候选，先纯 lexical，核对 tokenizer、位置与 refresh 行为，任何模型必须显式 CPU；不默认启用向量和 rerank。
- mdq https://github.com/yshavit/mdq ：MIT/Apache-2.0；可选取 Markdown 章节、链接、列表，提供发布二进制、Rust 库；仓库约 1.8k stars/271 commits（公开页面观察，非质量保证）。适合与 rg 搭配；核实行号与原文回读，非全文索引。
- mdgrep https://github.com/jutley/mdgrep ：搜索匹配带标题路径、行号、JSON；Go 编译路径；许可、发行及成熟度待核实。次选。
- Grepdown https://github.com/Hanziness/grepdown ：MIT/Rust，FTS5/BM25、mtime+blake3 增量、link graph、lint、JSON/MCP。公开页面显示 0 stars/1 fork/119 commits，未见可用 release；Eric 无 cargo，不能以功能列表认定成熟。默认 FTS 分词及跨 worktree 待证；approve-edits 不执行。
- Marksman https://github.com/artempyanykh/marksman ：MIT，LSP、标题与链接引用/诊断，有 release；非通用全文排名，适用于编辑与链接检查，暂不接入 LSP。
- Lychee https://github.com/lycheeverse/lychee ：MIT/Apache-2.0，链接与 fragment 检查；有 releases；独立治理候选，先 offline/local 只读，避免外部请求及误判历史链接。
- Recoll https://recoll.org/usermanual/usermanual.html ：Xapian、CJK ngram/可选 Jieba、增量、CLI；Eric apt cache 有 1.36.1-1build2，未安装；章节精度待证。可作为成熟全文备选。
- Meilisearch https://github.com/meilisearch/meilisearch ：自托管 Community MIT，中文优化、过滤及 hybrid，需独立进程、数据转换；如 QMD lexical 不满足中文，可作为中量候选，在 Eric 临时 loopback、独立数据目录测试，不部署。
- pgvector https://github.com/pgvector/pgvector + FastEmbed https://qdrant.tech/documentation/embeddings/fastembed/ ：Postgres 向量检索（精确/HNSW）+ CPU ONNX embedding；需显式选择支持中文的模型，不能用英文默认模型；模型许可证、尺寸、RSS、语义质量待证。可评估 Terry 复用 DB 实例但独立数据库/schema/用户、资源隔离；不接触 Hindsight 表。独立 SQLite 向量索引也可作为更小替代。Hindsight 官方 https://hindsight.vectorize.io/developer/storage 说明通常用 PostgreSQL+pgvector，不能据此认定本地版本。
## 3. Terry 只读可行性
4 vCPU、3.6 GiB RAM、1.9 GiB available、swap 3.9 GiB 已用 725 MiB；根盘 40G，剩 5.8G，85% 使用；Docker service running，当前账号访问 docker socket permission denied；psql 不在 PATH，非交互 sudo docker ps 请求被 DCR 拒绝（Command not allowed），未绕过。Hindsight 实际 DB 类型/版本、占用、连接接口均未证；无权据此部署或复用。先不在 Terry 上增加模型或服务。优先 Eric CPU；将来若语义检索确有收益，再通过已有授权入口核对 Terry DB 与资源。
## 4. 实测方法与证据
冻结证据目录 r0-baseline-20261125-NKlDBo/，probe.py SHA256 85b81ae5a4d287dd157875e6240467a9ae5ce973837761f78f9486dbb90479c9；baseline-results.json SHA256 c3875cc3cc7238099d1d49f561a4b6c5b4355bc5b0b563fff28de6939e66f37b。
git ls-files --cached --others --exclude-standard，限定 docs/*.md（递归、排除本任务证据/不存在文件/软链接）。逐文件内容 SHA、跟踪状态、根路径、HEAD；非原子快照，不能用 HEAD 替代实际 dirty 内容 hash。复制到临时目录，rg -F -i 全部命中，SQLite FTS5 unicode61/trigram 对 ATX section 短语查询 BM25 top5（标题权重4），返回行范围、heading、source/hash。临时索引不持久化；仅在索引模拟单篇修改，不改真实文件。总执行 6.14s，单轮 wall 6056ms；不含 DCR 耗时，不是 Agent 端到端评测。
- main 687（bb5aca7），WAR126 514（c5cc09b），WAR151 525（3189ccb），总 1726、19555595 bytes、未跟踪实例200、SHA唯一671、重复组467、不同路径重复组30、同相对路径不同内容7；扫描187ms。
- 6 查询: 光斑/Picture/去背景 Picture/研究阶段收口/文档系统现状/Agent 工具整合。rg 目标出现6/6（全部行，不是 top5）；unicode61 2/6 top5；trigram 5/6 top5。短词光斑 trigram MATCH 无结果，unicode61 无目标 top5。后3个 unicode61 无结果。trigram 研究阶段收口返回 WAR126 与 WAR151 同路径两条来源。没有独立盲测，目标路径人工指定，不是全面 relevance ground truth。
- rg 12.10–14.30ms，Picture 1365 行、498642 bytes；FTS unicode61 build896ms/db43085824 bytes/query0.04–2.64ms；trigram build4289ms/db97886208 bytes/query0.19–4.01ms；单篇 delete+insert 19.03/21.43ms，marker 1/1。索引后记录15004章节（含模拟新增节）；结果 JSON 含全文来源清单及 top5 摘要。排名重复、短词 fallback、元数据准确、真实变更/删除/worktree切换、链接、近似重复、CPU RSS、语义召回、Agent 实际端到端仍待验。
- probe 是一次性诊断脚本，不是建议自研生产搜索引擎；标题解析只支持 ATX、简单 fence，不能替代成熟 AST parser。未检测实际 git dirty 状态和全部工作树，也未测回读时源变化。结果中的 cross_tree_same_path_conflicts 仅表示不同 hash，不判定语义冲突。
## 5. 下一步与暂定推荐（待验证/评审）
R1a：隔离验证 rg + mdq（章节读取）+ Lychee（本地链接）并核实发布许可、版本、二进制来源；优先不建服务。R1b：QMD lexical 与中文适配对照（必要时 Recoll/Meilisearch），同一语料和查询集，加入短中文、英文ID、同义词、混合、错误版本及章节真值；报告实际使用工具版本、耗时、RSS、索引大小、结果字节。R2：哈希去重显示保留全部来源，路径差异不自动删除；工作树/branch/HEAD/dirty/实际 hash/行范围元数据；添加更新、删除、迁移、索引重建以及独立 Agent 任务盲测。先 lexical 再评估小型 CPU 多语 embedding；Terry 重型方案仅在确认资源和 DB 独立边界且收益明显后提请评审。R3：推荐组合、薄适配和 DCR/Codex 同一 CLI 接口，再决定部署。
当前不安装全局工具、不修改两个 Skill、不启动服务、不运行 GPU、不改 Hindsight；没有批准的最终选型。

