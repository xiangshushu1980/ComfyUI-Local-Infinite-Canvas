# WAR-156 G1a/G1b/G1c 独立代码复核

**Not ready。建议暂缓进入 G2。** 复现了 **2 项 P1、7 项 P2、4 项 P3**。两项 P1 都能让 `checkpoint confirm --delete` 返回 `COMPLETE, advanced=true`，从已验收清单移除文件，下一轮显示零变化。触发条件分别是 Git 稀疏检出，以及被忽略的文件名含方括号。CLI 没有删除源文件，受损的是后续治理依赖的验收基线。

## 基线与实际执行

冻结工作树为 `war-156/governance`，HEAD 为 `10b28d35a43efeef498ee55151d68bcbc758f3da`。I4 `22e87b149e7b9035e496f66313292dd0f12c2fdf` 是其祖先，两者之间正好有三个 G1 提交。复核前后工作树均干净。相对 I4 仅有 `pdocs.py`、README 和三个新增测试文件变化，`git diff --check` 通过。已按 G0d 第 19–24 行核对三份实施报告、实现与测试。[Git 核验记录](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/baseline.txt) · [G0d 验收约束](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G0d-minimum-development-and-acceptance-20261125.md:19)

| 实际执行 | 结果 |
|---|---|
| I4 原提交导出副本，完整回归 | **39/39 通过**，30.797 秒，0 跳过。[日志](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/i4-regression.log:42) |
| G1 冻结提交导出副本，完整回归 | **60/60 通过**，37.957 秒，0 跳过，含全部 I4 用例。[日志](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/regression.log:63) |
| 独立 Git fixture，实际 CLI | 使用 Git 2.43.0、Python 3.12.3。导出副本与冻结工作树的 `pdocs.py` SHA-256 一致。保留了脚本及 85 条命令结果、Git 对照和运行记录。[复现脚本](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-fixtures.py) · [原始记录](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl) |

下列问题均已复现。最小整改建议未经实现或修复后验证。

## P1 · 错误推进检查点

1. **稀疏检出被确认成删除。** 在包含 `docs/show/a.md` 和 `docs/hidden/b.md` 的提交上初始化检查点，运行 `git sparse-checkout set --cone docs/show`。Git porcelain 为空，`ls-files -t` 对后者仍显示 `S`，HEAD blob 可读。两种 `changes` 却都报 `deleted=1, unknown=0`，用旧 SHA 确认删除成功。关闭稀疏检出后，同一文件又变成 `added`。预期是保留旧 SHA，把未检出范围标为 `unknown/INCOMPLETE`。最小整改是在缺失判定前检查范围内的 skip-worktree 条目；若暂不支持稀疏覆盖，直接拒绝对受影响范围出具完整结果即可。[缺失判断](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:1280) · [删除确认](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:1469) · [复现证据](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:2)

2. **相似已跟踪文件名可使忽略规则失效，并消费旧 WIP 的 SHA。** 跟踪 `docs/n1.md`，单独确认未跟踪的 `docs/n[1].md`，再添加忽略规则 `docs/n*.md`。Git 将后者列为 ignored。它仍在磁盘时，`changes` 报 unknown，`outline` 却读取正文并报 `COMPLETE`；移走它后，`changes` 改报 deleted，确认成功。没有 `n1.md` 的对照组正确拒绝确认。预期是两个入口按同一条逐字路径判断资格，受忽略规则影响的缺失保留旧 SHA。最小整改是先逐字核对 index 成员，对实际未跟踪路径用 `check-ignore --no-index` 检查规则，并让直接读取与删除判定共用该逻辑。[直接读取资格](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:104) · [缺失时的 Git 检查](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:1291) · [反例与对照](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:64)

## P2 · 验收阻断

1. **已登记 worktree 路径被另一仓库占用时，`outline` 给出错误来源。** 搬走 linked worktree，在原路径初始化外仓并写入 `# Foreign`。从原仓指定该 `--tree` 和 `--baseline HEAD`，`changes` 正确拒绝，`outline` 却返回外仓标题、外仓基线以及零差异，状态为 `COMPLETE`。预期是拒绝生成该树的章节证据。在解析基线和读取正文前复用 `changes` 已有的 Git common-dir 与顶层路径校验即可。[outline 入口](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:604) · [已有校验](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:1247) · [证据](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:12)

2. **重叠 scope 中，子范围失踪仍产生肯定的删除行。** 同时指定 `--scope docs --scope docs/sub`，初始化后移走整个 `docs/sub`。两种比较均返回 `INCOMPLETE` 并提示子范围缺失，但逐文件记录为 `docs/sub/b.md: deleted`，计数为 `deleted=1, unknown=0`。本例的确认被正确拦住，错误发生在可供人工处理的删除清单。预期该行是 unknown。将显式缺失范围传入 `absent()`，优先否决其下路径的删除判定，可保留其余范围的有效结果。[范围诊断](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:1273) · [逐文件判断](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:1283) · [证据](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:9)

3. **原位未动的重复标题，使无关修改也变成不完整。** 保持第 1–2、3–4 行两个相同的 `# Repeat` 章节原位不动，只改第三节 `# Real` 的正文。实际得到 1 个 modified、4 个 unknown、`INCOMPLETE`；两个重复块在两个版本中的标题路径、行范围和子树 SHA 均相同。预期只有 `Real` 修改。可先在父级对应关系一致时消去同路径、同范围、同 SHA 的原位块，再对剩余重复项保留歧义，无需稳定章节 ID。[匹配](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:552) · [歧义输出](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:578) · [证据](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:52)

4. **跨文件原样提取保留标题路径时，旧范围证据消失。** 将 `old.md` 第 3–4 行的 `# Evidence` 原样抽到 `new.md` 第 1–2 行，对新文显式指定 `--baseline HEAD --old-path docs/old.md`。输出只列另两节 deleted，`moved_candidate=0`，保留块没有旧、新范围配对。换一个父标题则能得到精确配对。预期在已指定不同源文件、且唯一子树 SHA 相同时，返回两端路径、范围与 SHA，供核验原样提取。增加限定于跨文件比较的精确匹配记录即可，移动仍可标为候选。[匹配后过滤](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:573) · [比较调用](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:644) · [证据](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:53)

5. **部分行分隔符导致错误的章节边界和原字节证据。** 在三行 Markdown 的第二行写入 `body<U+2028># invented`，实际多出标题 `invented`，真实第三行的 `# B` 被报在第四行。另用单 CR 换行，在反引号围栏闭合后写 `# B`，实际只返回 `A`。两例均报 `COMPLETE`。预期第一例的 U+2028 留在正文，第二例闭栏后的标题可见。按 LF、CRLF、CR 划分原始行，识别围栏时去掉行终止符，计算 SHA 时保留原字节；共享读取与 outline 应使用相同行规则。[围栏](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:493) · [分行与指纹](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:517) · [证据](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:46)

6. **从 Git 重建后，输出把未知旧验收状态写成已知。** 先确认一个仅存在于 WIP 的文件，再移走临时检查点与该文件，直接执行 `checkpoint init --baseline HEAD`。返回 `prior_acceptance_unknown=false`，随后 `changes --checkpoint` 显示零变化。Git 能重建指定提交，却无法回答之前是否验收过该 WIP。预期初始化输出明确限定恢复范围。分别报告“指定 Git 基线已知”和“先前本地验收历史未知”即可，无需保存正文或新增历史。[初始化输出](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:1495) · [证据](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:74)

7. **scope 元数据超过 8 KiB 后，缩小分页也取不回结果。** 对 25 个实际存在的长目录名运行 `changes --baseline HEAD --limit 1`，得到退出码 0、`TRUNCATED`，没有游标。42 个长 scope 下，`checkpoint init --empty` 已落盘，却仅以退出码 0 返回 `TRUNCATED`；后续一条待办也读不出来。预期成功写入返回可用 revision，读取能取全，或在写入前明确拒绝无法表达的请求。最小整改可采用写前预算校验；若支持该输入规模，则摘要保留 scope 数量及摘要值，详细列表分页，并修正截断退出码。[分页摘要](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:1075) · [最终序列化](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:347) · [写入与返回](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:1494) · [读写反例](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:51)

## P3 · 可延期

| 项目 | 复现、影响与最小整改 |
|---|---|
| 无首次提交的仓库无法显式空初始化 | `git init` 后写 `docs/a.md`，执行 `checkpoint init --empty` 得到 `INCOMPLETE`，未创建状态。扫描无条件运行 `git diff HEAD`。预期空基线可列出 WIP；对 unborn HEAD 使用 index/工作区状态，或明确提示该版本要求已有提交。[代码](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:146) · [证据](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:15) |
| 只读查询会刷新 Git index 的 stat 缓存 | 只改已跟踪文件的 mtime，再运行 `changes`，`.git/index` 的 SHA 改变，暂存和 HEAD 的 blob 相同。单独运行 `git diff` 也复现。若保留 README 的 index 不写入承诺，只读调用可采用已验证的 `GIT_OPTIONAL_LOCKS=0` 加 `-c diff.autoRefreshIndex=false`。[代码](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:146) · [契约](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/README.md:72) · [对照](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:83) |
| 单条 symlink 排除被分页两次 | 新建一个未跟踪的 `docs/z.md -> a.md`，`--limit 1` 得到两页相同的 symlink 排除，`total_entries=2`。预期一条同类排除。合并文件行与扫描排除列表时按路径、原因及侧别去重即可。[第一次追加](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:1278) · [第二次追加](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/pdocs.py:1306) · [证据](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:78) |
| README 留有阶段性旧说明 | G1a 段写着 G1b outline 尚未实现，紧接的 G1b 段给出可运行命令；冻结版实测该命令可用。删除过时句或改成章节链接即可。[README](/home/sean/projects/project-docs-cli-worktrees/war-156-governance/README.md:46) · [CLI 实测](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:43) |

## 已验收范围与未覆盖边界

- **文件与检查点。** 普通完整检出中，显式 Git 基线能发现已提交但未验收的修改，并区分 staged/unstaged。未跟踪文件可连续确认、修改、改名和删除。唯一同 SHA 增删给出 rename 候选，二对二同 SHA 不强配。普通 refresh/read 保持检查点字节不变。逐文件确认保留未决，错误 SHA、旧 revision、不可读文件和失败批次均未推进。普通 scope/tree 隔离、树消失、重建后重现现存 WIP、确认后连续两轮零变化均通过。[检查点实测](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:18) · [不唯一 rename](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:59)
- **章节与分页。** 常规 LF/CRLF、无末尾换行、父子范围、直接正文与完整子树 SHA、常规围栏、插入和同级调序通过。跨文件旧文在标题路径改变时能给出精确匹配；只有旧 SHA、旧路径缺失、旧证据 SHA 不符均明确降级。正常大小的稳定数据可按游标取全，单条超大章节显式返回 `INCOMPLETE`。真实权限 `000`、目录 symlink、嵌套仓和常规忽略替换均有隔离对照。[边界与章节实测](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:40) · [超大单项](/home/sean/projects/canvas-lab/docs/planning/WAR-156/G1-review-astra-5ATUcM/independent-results.jsonl:60)
- **范围限制。** 原回归中的既有真实目录用例只读查询 Canvas Lab 指定范围，检索快照落在临时缓存。新增反例全部运行于隔离 Git fixture。此次未覆盖 G4/G5 真实项目治理、复杂并发压力、跨平台文件系统或完整 CommonMark。生产安装、Skill、Ledger、真实检查点、GPU、服务、提交及推送均未操作。

**进入 G2 的复核门槛是上述 P1/P2 的定向反例达到预期，并再次通过完整回归。** 其中应优先验证两个 P1 的拒绝路径：命令返回不完整、旧 SHA 仍在、checkpoint revision 保持不变。