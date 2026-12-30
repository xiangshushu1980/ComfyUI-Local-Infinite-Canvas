# WAR-152 · R1a 轻量本地检索与治理工具验证
日期：2026-11-25；状态：R1a 抽样验收通过，R1b 待执行；未最终选型。
## 1. 用户补充与范围
用户说明大量文档/数据未进 Git，Worktree 由 Agent 自建，用户未手动追踪。设计原则：实际文件系统发现，Git 仅提供版本与状态，自动发现现有 Git worktree；保留全部来源，不自动提交、合并、归档或删除。忽略/外部嵌套仓库只盘点元数据，是否索引正文须明确范围；媒体和大文件只做元数据导航。未改 Skill、生产服务或 Hindsight，不用 GPU。
## 2. 工具来源与隔离
官方 GitHub Release API 返回 mdq v0.10.0 (2026-03-22)、Lychee 0.24.2 (2026-05-01)。下载官方 x86_64 musl 压缩包，逐个验证 API 提供的 SHA-256，只解出指定二进制，临时目录 /tmp/war152-r1a-fx1VAC；不写 PATH、不全局安装。工具版本、来源 URL、压缩包/二进制 SHA 见 tools.json。rg 15.2.0 延续 R0。无生产运行依赖，索引未部署。
## 3. 全工作树资产盘点
git worktree list --porcelain 返回 13 条，12 个可用 docs 树，跳过 1 条 prunable 临时树。os.walk 实际盘点 docs（不跟随软链接，排除本任务证据目录），结合 git ls-files cached/others/ignored 与 git diff HEAD/staged 分类，文件体积为逻辑字节数，不是去重磁盘占用；不读媒体正文。扫描耗时4545.83ms，非原子快照。
主树：共6864文件/771 Markdown；tracked_clean 2077/479；tracked_modified 8/8；untracked 3636/201（721184053字节）；ignored 1059/35；unclassified 84/48。全12树：文件实例26810（tracked_clean22010、modified8、untracked3636、ignored1072、unclassified84）；Markdown 5266（clean4974、modified8、untracked201、ignored35、unclassified48）；对5183个可分类非忽略 Markdown 哈希，唯一698种。83个 ignored/unclassified 仅盘点元数据。进一步 git rev-parse 核实全部48个 unclassified Markdown 属嵌套独立上游仓库 docs/validation/XIA-33-actual-skill-comparison/director-skill-upstream，HEAD c65ae0d；不应混入项目权威正文，需标为外部参考来源。未对其余36个 unclassified 非 Markdown 逐个归因。当前工作树文件可变，实际 hash 与 branch/HEAD、路径和 Git 状态必须同时记录。
## 4. rg + mdq 真实样本
按单文件 rg -n -F 确认 heading 行，mdq --link-format keep '# "标题子串"' 与 -o json 提取。五个预选样本均退出0、命中预期内容：WAR-108 §24.4 行772–779（139464→1906 bytes，mdq68.67ms）；WAR-117 B去背景 Picture 行72–104（22133→7068，16.14ms）；未跟踪治理底稿 §5 行39–48（8193→1865，5.44ms）；WAR-126 隔离树 R3c-8 §2 行18–25（6348→1136，4.37ms）；已修改未提交 docs/README Agent快速入口 行5–17（3092→986，5.55ms）。rg单次2.03–5.19ms，mdq JSON4.2–69.88ms。H3 样本传输字节减少98.63%，非实际 token/Agent 端到端效率。mdq JSON 顶层 items（部分有 links），H3 item key section；mdq 可结构化输出和重新渲染，不提供已证原始行号，单文件传入，rg定位后按源行读取以保证原文。raw范围是简单 ATX 边界定位；不声称复杂 Markdown 定位全覆盖。
## 5. Lychee 只读验证
--offline --include-fragments=anchor-only --no-progress --format json。控制样本6条：普通文件、英文锚点、中文锚点均通过；缺文件、缺锚点均正确报错并提供 source span；外链排除，exit2符合预期。真实 main-nav 五文档50条本地链接均通过、37 unique；worktree-nav 两文档1条本地通过、1外链排除；无断链，exit0。三组耗时26.95–28.32ms。抽样非全库验收；不处理外部链接、非Markdown链接的纯文本路径、跨树语义及历史合法引用；不自动修复。
## 6. 成果入口与后续
证据 r1a-20261125-9JPFF9/：probe.py（247dcca7209ceae18441ccf4f3e22683079f2fb09bd5016d8b6f3093c78a5558）；results.json（15bccaf0e06921f5a56af92172dec429d876500a4fbee351b8216904a1cc0079）；worktree-inventory.json（89c459d716fb9c55e82a767bcf201b3067712d6010c7682201fc340560abc908）；tools.json（d575a9f5d6c8a998171d0de8f82061a663d88fc84a18ffb647f9ddf84d751c3b）；五组 raw/mdq/JSON、控制夹具、三组 Lychee JSON/stderr 原始证据。新资料未提交 Git。
R1a 通过：rg+mdq 适合基础精确定位与按章展开；Lychee 适合可审阅的本地链接检查。仍需 R1b QMD lexical 中文与混合检索实测，随后 R2 真实增量、同路径多版本、跨树去重及独立 Agent 效率。不要基于文件是否 tracked 判断有效知识；外部仓库/ignored/实验分支需单独标识、默认不当现行权威。工具输出必须提供可回读来源，最终方案待评审。

