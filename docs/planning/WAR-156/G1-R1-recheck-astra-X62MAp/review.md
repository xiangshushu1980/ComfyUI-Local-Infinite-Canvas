# WAR-156 G1-R1 定向独立复核报告

**Not ready，暂缓进入 G2。** 原审阅的 2 项 P1、7 项 P2、4 项 P3，其原始反例均已关闭。冻结副本独立完整回归 **71/71 通过，0 跳过**。追加验证发现 **3 项 Open P2**。其中，跨文件比较会漏掉唯一可核验的原样区段，并以 `COMPLETE` 给出错误配对。这一项已足以阻断 G1b 验收。另两项发生在检索与读取的衔接处，在 I4 上也能复现。

## 冻结目标与执行范围

分支为 `war-156/governance`。已核实下列三个提交构成连续父子关系，复核前后目标工作树均干净，整改范围的 `git diff --check` 通过。原报告 SHA-256 为 `568bb726075eab0b1af08d712dbccfbb0ebed2793b9896f9e08e798f24d379a3`，原报告、fixture 脚本和结果文件的复核前后摘要一致。[Git 核验](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/baseline.txt) · [整改 diff](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/remediation.diff) · [收尾核验](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/final-check.txt)

| 版本 | 提交 | 核验结果 |
|---|---|---|
| 原 G1 | `10b28d35a43efeef498ee55151d68bcbc758f3da` | 原独立审阅目标 |
| R1a | `b151fee0011475895a99a5a15c7ae53d736e10c9` | 改动涉及稀疏检出、逐字忽略判断及检查点测试 |
| R1b/c 冻结目标 | `84a7879d8dc13e3eb080ecf68f8901647d89a280` | 改动涉及 CLI、README 和三组治理测试 |

使用 `git archive` 导出冻结提交，导出副本的 `pdocs.py` 与目标工作树 SHA-256 一致。独立运行 `python3 -B -m unittest discover -s tests -v`，耗时 **41.914 秒**，包括 6 项 changes、16 项 checkpoint、10 项 outline 和全部 39 项原 I4 测试。定向实验另用临时 Git 仓和临时 `PDOCS_CACHE`，留下 102 条原 fixture 重放记录及 77 条追加记录。既有回归中有一项只读查询 Canvas Lab 的 WAR-152 范围，缓存也在临时目录。所有测试提交均限于 fixture，目标仓、生产安装、Skill、Ledger 和真实检查点均无改动。[完整回归](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/regression.log:74) · [重放脚本](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.py) · [追加脚本](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.py) · [G0d 验收依据](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G0d-minimum-development-and-acceptance-20261125.md:19)

## 原问题逐项裁定

| 原问题 | 裁定 | 冻结版实测 |
|---|---|---|
| P1-1 稀疏检出误认删除 | **Closed** | Git index 为 `S`、porcelain 为空、旧 blob 可读。Git 与检查点两种比较均为 `unknown=1, deleted=0`。删除确认退出 2，旧 SHA、revision、sequence 和检查点原始字节一致。关闭稀疏检出后零变化；随后真实删除得到 `deleted=1`，确认推进，下一轮零变化。[完整过程](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:2) |
| P1-2 方括号 WIP 被忽略后误认删除 | **Closed** | 有已跟踪邻居 `n1.md` 时，已验收的 `n[1].md` 在盘和移走后均为 unknown，outline 拒绝读取。删除确认退出 2，旧 SHA、revision、sequence 和状态字节均保持。撤销忽略并恢复原字节后零变化；再做真实删除，确认成功并清空待办。去掉相似邻居的对照也拒绝了误确认。[完整过程](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:74) |
| P2-1 外仓占用已登记 worktree 路径 | **Closed** | 外仓有可解析的 HEAD。changes 和 outline 均退出 2；outline 明报仓库身份变化，基线和文件 SHA 为空，章节及差异均为空。[结果](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:21) |
| P2-2 重叠 scope 的子范围失踪 | **Closed** | 父 `docs` 仍可见、`docs/sub` 移走。两种比较均将 `b.md` 列为 unknown，删除数为 0；确认被拒，状态字节一致。[结果](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:15) |
| P2-3 原位重复标题遮蔽无关修改 | **Closed** | 两个 `Repeat` 原位不动，仅报告 `Real` 的 1 项 modified，unknown 为 0。另一个重复父标题、对应关系有歧义的对照仍给出 `INCOMPLETE`。[原位反例](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:62) · [歧义对照](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:58) |
| P2-4 跨文件原样提取保留同一标题路径 | **Closed** | 原例返回 1 个 moved_candidate，旧 `old.md` 第 3–4 行与新 `new.md` 第 1–2 行配对。两端子树 SHA 均与独立原字节摘要 `22c42d84…` 一致。另有同名竞争来源时仍会漏配，见下文第 1 项。[配对及字节真值](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:63) |
| P2-5 章节行边界和原字节指纹 | **Closed** | LF、CRLF、单 CR 三组均识别 A 为第 1–5 行、B 为第 6–7 行，围栏内标题被排除。U+2028、U+0085、U+2029 留在正文原行；直接正文 SHA、子树 SHA、文件 SHA、按行及按节读取均与 fixture 原字节相符。检索返回的单 CR 行号另见下文第 3 项。[三组 CLI 结果](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.jsonl:22) |
| P2-6 从 Git 重建时误称旧验收已知 | **Closed** | 先确认未跟踪 WIP，再移走检查点与 WIP。按 HEAD 重建返回 `git_baseline_known=true` 和 `prior_acceptance_unknown=true`，只恢复 1 个 Git 基线文件。[结果](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:92) |
| P2-7 超预算 scope 返回成功或写后不可读 | **Closed** | 原 25、42 个长 scope 均明确拒绝，退出 2，缓存目录清单及内容一致。另测正好 2048 字节的 scope 清单，两种基线各经 4 页取全 20 个预置路径，无重漏，最大一页 8052 字节，单项确认成功。2049 字节时 Git 比较、检查点比较、init、confirm 全部拒绝，已有缓存字节一致。[原反例](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:61) · [边界与分页](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.jsonl:1) |
| P3-1 unborn HEAD | **Closed** | 无首次提交时，空初始化成功，随后列出 1 个新增 WIP。[结果](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:24) |
| P3-2 只读查询刷新 index stat | **Closed** | 只动已跟踪文件 mtime，在调用者未设置 `GIT_OPTIONAL_LOCKS` 时运行 changes，index 前后 SHA 一致，暂存与 HEAD blob 一致。直接运行默认 Git diff 的对照能触发 index 字节变化。[CLI](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:59) · [Git 对照](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:100) |
| P3-3 单一 symlink 重复分页 | **Closed** | `--limit 1` 只返回一次 symlink 排除，`total_entries=1`、`next_offset=null`。[结果](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/replay.jsonl:96) |
| P3-4 README 阶段说明过期 | **Closed** | G1a 的过期占位句已移除；README 给出了可运行的 outline、checkpoint 命令、scope 限额及冻结时的复核状态。[README](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/README.md:46) · [整改 diff](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/remediation.diff) |

## 新记录的开放问题

### 1. P2 · Open — 同名标题先占用目标，漏掉跨文件唯一原样区段

在 `docs/old.md` 的 `# A` 下写 `## Evidence\nunique bytes\n`，在 `# B` 下写同名节、正文改为 `different bytes`，然后提交。将 A 下的完整子节原样提取到 `docs/new.md` 的 `# B` 下。运行 `outline --path docs/new.md --baseline HEAD --old-path docs/old.md`。原块在新旧文件中各出现一次，子树 SHA 为 `8979bc60bb2dd41bec02823ee6675bcdeb1b5d12d14741c7352c5b7d84e7e2d7`。[fixture 原文与真值](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.jsonl:18)

冻结版返回退出 0、`COMPLETE`、`moved_candidate=0`、`unknown=0`。它把新 B/Evidence 配给旧文第 5–6 行的 B/Evidence，报告 modified，又把真正的来源 A/Evidence 列为 deleted。审阅者由此拿不到旧第 2–3 行到新第 2–3 行的原样提取证据。原 G1 也复现；另用两个相同旧块、无对应标题路径的对照，冻结版能正确返回 3 条 unknown。[原 G1 与冻结版](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.jsonl:19) · [歧义对照](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.jsonl:21)

**最小整改**：显式跨文件比较时，先保留两端全局唯一的精确子树配对，再按标题路径比较剩余章节。保留旧新路径、范围与 SHA；有多个等价来源时继续报告歧义。[匹配顺序](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:590)

### 2. P2 · Open — exact/regex 搜索仍返回已忽略 WIP 的正文

跟踪 `docs/n1.md`，写入未跟踪的 `docs/n[1].md`，正文为 `# marker_literal`。执行 refresh，再加入忽略规则 `docs/n*.md`。Git 将方括号路径列为 ignored。此时分别以 exact、regex 搜索 `marker_literal`，两者都返回 `FOUND`、`stale_sources=0`、该路径和正文片段。冻结版对同一路径直接 read 已返回 `NOT_FOUND`，已跟踪的方括号对照文件仍可读。[Git 真值与三版对照](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.jsonl:64)

搜索结果把失去资格的来源交给维护者，当轮不能用相同来源复核。I4 和原 G1 的搜索也复现；R1a 已修正读取与检查点判断，批量搜索仍使用另一套 Git 忽略判断。**最小整改**：让 exact/regex 的实时资格检查采用相同的逐字 index 成员与忽略规则，排除失效候选并计入 stale_sources。可保留按树批量执行。[冻结版搜索与读取](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.jsonl:73) · [搜索判断](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:729)

### 3. P2 · Open — 单 CR 文档的搜索行号指向错误原文，行首正则漏报

创建 7 行、只用 CR 分隔的 Markdown，第 6 行为 `# B`，最后一行为 `evidence_cr_end`。刷新后 exact 能找到唯一命中，却报告第 1 行；使用返回的 doc ID、source ID 和行号读取，得到 `# A\r`。正则 `^evidence_cr_end$` 返回 `NOT_FOUND`。同一文件的 outline 和按节读取均正确识别第 6–7 行；LF、CRLF 的搜索和回读对照均命中第 7 行。[章节真值](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.jsonl:28) · [冻结版搜索与回读](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.jsonl:32)

这会给出可成功读取但内容错误的证据位置，也会把实际存在的一整行报为无命中。I4 与原 G1 均复现单 CR 问题。**最小整改**：搜索已验 SHA 的私有副本时，将单 CR 映射为 LF，使行号和正则行边界与 read/outline 一致；文件身份与区段 SHA 继续取原字节。可用上述搜索、按命中回读、锚定正则三步验收。[I4 对照](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.jsonl:48) · [原 G1 对照](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-R1-recheck-astra-X62MAp/probes.jsonl:58) · [搜索行号来源](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:752)

**最终裁定：Not ready。** 两项原 P1 的旧验收状态均得到保护，本轮未复现新的 P1。开放项中，第 1 项直接违反 G0d 的跨文件原样区段验收要求，第 2、3 项有可重复的检索与原文不一致。进入 G2 前应关闭开放 P2，重跑其定向反例及完整回归。
