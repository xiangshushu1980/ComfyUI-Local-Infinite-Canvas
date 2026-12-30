# WAR-154 I2e 独立功能与契约审阅

**NOT READY（I2 → I4）**。首要阻断是标为只读的审计能覆盖工作树已有文件，以及实际漏扫或残缺的检查器报告能被发布成零断链。QMD 的阻断集中在已承诺的来源、集合和代际一致性。以下复现均使用外部临时 Git 仓库。P1/P2 是本次独立观察，I2a–d 的历史数据另列。

范围为 `war-154/i2` 的 `2c16bab388d0d0468a973176c0e3f372be273c6e..766aa027cd8d88f921d28702fecb4b04c6d1bd47`。只读核对了四个变更文件及指定决策和验证记录。冻结源码、测试和 Lychee 的 SHA 与 I2b 现场记录一致。原套件 **28/28，7.672 s，进程墙钟 7.77 s，exit 0，无跳过**。独立探针运行 16.33 s，驱动 exit 0；各 CLI 的实际退出码单独保存。Python 3.12.3、Git 2.43.0、rg 15.2.0、Node v24.18.0、QMD 2.9.0（aa247d0）、Lychee 0.24.2。[回归输出](suite.txt) · [版本和哈希](versions.txt) · [独立探针原始输出](probes.json)

## P1　进入 I4 前修复

| 编号 | 最小复现与实际结果 | 预期与最小修正 |
|---|---|---|
| 1　审计写入工作树 | 真实 Lychee 从工作树 cwd 自动加载 `lychee.toml`。设置 `cache=true` 后，`audit --links` 新建了 `.lycheecache`，仍报 `read_only:true`。设置 `output="report.json"` 后，已有夹具文件哈希改变，CLI 随后才报 `INCOMPLETE/2`。见 `ly-config-writes`、`ly-overwritten-files`。[调用位置](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:766>) | 只读审计应保全原文件。显式控制 checker 配置、缓存和输出位置，继续传原始文件绝对路径以解析相对链接。用已有哨兵文件复核。 |
| 2　漏扫仍报完整 | 两个 Markdown 中一份含无效 UTF-8 和可见断链。真实 Lychee 在 stderr 点名跳过该文件、exit 0。CLI 却返回 `COMPLETE/0, checked_files=2, broken_count=0`。项目配置 `exclude_path=["page.md"]` 排除唯一来源也报已检查 1 份。见 `ly-unreadable-text{-raw}`、`ly-config-source-exclude`。[计数位置](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:774>) | 区分送检、实际处理、明确排除及读入失败。固定适配器输入规则，保留可定位的覆盖缺口。读入失败应为 `INCOMPLETE/2`。 |
| 3　残缺报告可报零断链 | 从真实单断链 JSON 移除 `error_map`，保留 `errors=1` 和 checker exit 2，CLI 返回 `COMPLETE/0, broken_count=0`。空对象亦然；`[]`、`error_map:null` 导致 traceback、空 stdout、exit 1。注入含超时项的报告也被计为零，未送检路径可被列为正式 finding 且 SHA 为空。见 `ly-partial-error`、`ly-schema-*`、`ly-timeout-mapped`、`ly-unknown-source`。[解析位置](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:769>) | 按固定版本校验报告结构、失败计数与明细、退出码及来源归属；校验通过后再计入已检查。异常保留该树诊断并返回结构化 `INCOMPLETE/2`。 |

## P2　功能与调用契约阻断

| 编号 | 最小复现与实际结果 | 预期与最小修正 |
|---|---|---|
| 4　跳过项分类和来源 | `.lycheeignore` 豁免一个本地相对链接，真实 Lychee 列出 `file://…/skipme.md`，适配器把它计为外链。两个工作树的同路径、同 URL 生成两条无法区分的跳过记录。见 `ly-dotignore`、`ly-real`。[分类与映射](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:779>) | 单列本地或其他排除项。为跳过项保留 root 或 source_id 及来源 SHA，使用稳定排序。 |
| 5　审计分页丢游标和摘要 | 仅 3 条外链、`--limit 1` 时首页 `omitted=2, next_offset=null`；手动取 offset 1、2 均有新项。单文件 32 条断链，默认页只剩 107 字节 `TRUNCATED`、exit 1；45 条长外链同样只剩 107 字节、exit 0，均无计数与游标。见 `ly-skipped-0/1/2`、`ly-budget-*`。[游标](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:803>) · [超预算回退](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:338>) | 按 8192 字节实际装页，保留审计状态、计数和能前进的游标。共享 offset 时须覆盖两类列表并避免跳项，也可分设游标。 |
| 6　词法集合虚报完整 | 四份各有唯一关键词的 `.md/.markdown/.MD/隐藏 .md`，refresh 报 `lexical.COMPLETE, documents=4`，同一真实 QMD 的 `status` 显示只索引 1 份；独立查询可复现漏报。另在空缓存仅注入 `collection add` 失败，真实的全局 `update` 返回成功，refresh 仍报 `COMPLETE/0`，随后 lexical 报 `ERROR`，exact 可命中。见 `q-actual-index-status`、`q-registration-*`。[构建与发布](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:650>) | 用统一、可索引的 SHA 文件名保存副本，再映射回原路径。验明目标集合存在且覆盖实际语料之后再发布 manifest；保留具体构建失败。 |
| 7　词法结果资格和异常输入 | refresh 后只把未跟踪的 `temp.md` 加入 `.gitignore`，字节未变，lexical 仍以 `FOUND` 返回来源和正文片段；同次 exact 为 `STALE`、零结果。向适配器注入 `{}` 或未映射的命中路径均变成 `NOT_FOUND`；`null` 产生 traceback。见 `q-newly-ignored`、`q-schema-*`。[命中解析](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:687>) · [资格检查](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:699>) | 发出来源及片段前复核当前 Git 资格。校验返回形状和路径映射，无法解释的命中报告错误或部分结果。 |
| 8　并发读写可混代 | 在读取 gen1 manifest 后暂停 QMD 查询；原文改名、gen2 刷新完成后放行真实 QMD。前后均 `FOUND`，交错查询却报 gen1 `NOT_FOUND/0`。另一探针仅在快照发布后延迟旧 writer：gen2 已能检索，旧 writer 随后以 `COMPLETE/0` 覆盖 lexical，最终无并发时仍 `STALE`。见 `q-race-*`、`q-writer-*`。[分离的写入步骤](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:826>) · [读侧代际检查](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:678>) | 让读侧的快照、manifest、查询处于同一可验证代际；在写锁内拒绝已过期的构建。允许显式 `STALE/INCOMPLETE` 并重试。 |
| 9　候选末页仍声明可翻页 | 102 篇均命中，真实 QMD 候选封顶 100。offset 90、limit 10 是最后一页，仍报 `has_more=true, next_offset=null`；offset 100 已为空页，仍报有后页。见 `q-window-90/99/100`。[状态计算](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:720>) | 用 `candidate_results_truncated` 表示候选封顶，让 `has_more` 只表示下一页可取。维持 100 项上限。 |

## P3　I4 使用说明与已接受取舍

- **调用方须解析 JSON 状态。** 独立测得 lexical 对缺程序、错版本、过时代际、未建窄 scope 和已注册 tree 过滤分别返回 `MISSING/ERROR/STALE/INCOMPLETE/INCOMPLETE`，进程均 exit 0。I1 search 已采用 JSON 状态机制；I4 应明确 lexical 的退出码表和成功判据。audit 另有 0/1/2 契约。可选 QMD 失败时，refresh 可为顶层 `COMPLETE`、嵌套 `lexical.MISSING`、exit 2，exact 的新代仍可用。[命令分派](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:842>)
- **按问题选入口。** 已知路径用 locate，歧义按任务指定的工作树及 SHA 读原文。只在短关键词发现时用 lexical；近似行号用 read 核对。窄 scope 需以同一外置 cache、`QMD_BIN` 和相同 `--scope` 序列先 refresh，再 search；刷新会替换 pdocs 当前覆盖。交换两个 scope 的顺序已复现缺索引。需要树过滤或不想更换当前覆盖时用 exact。README 第 37 行关于 lexical ranking 的措辞应与第 27 行统一。[README](</home/sean/projects/project-docs-cli-worktrees/war-154-i2/README.md:27>)
- **通过的边界。** 默认配置的真实 Lychee 在两个工作树的原始文件上检查相对路径和锚点，4 份来源只在预期树报 2 个断链；ignored、symlink、nested 来源均未送检，夹具工作文件哈希未变。prunable 树及不可观察的符号链接 scope 返回 `INCOMPLETE/2`；处处缺失的 scope 为完整空集。依赖缺失、错版、非法 JSON、非约定退出码，以及检查中内容变化均有结构化失败。QMD 的同路径不同版本由现有实测覆盖；独立验证 13 个同 SHA 来源按 10+3 翻页，其中 1 个改动后只保留 12 个有效来源并报 `STALE`。基础刷新缺树时沿用上代并对存活命中报 `INCOMPLETE`。保留内容去重、候选上限、仅校验返回来源及显式刷新。
- **缓存放在所有被索引范围之外。** I2c 派生 cache 曾放在 docs 内，下一次扫描可能把 corpus 副本认作项目来源。已抽查原位置及迁出目录，I2d 明载新位置仅归档；因绝对路径映射，换位置后要使用应重建。没有证据把 I2c 的每个结果都判成受污染。真实探针缓存均置于夹具仓库外。[迁移记录](../i2d-M95Fyf/cache-isolation.txt)

## 历史证据抽核与验收边界

- I2a 原始数据为 738 份去重语料、0 向量；已知目标 top 5 为 6/7，完整问句 0/4。21 次重复查询中 2 次超过 500 ms；rg 路径列表与 lexical 片段及来源映射的输出不同。I2b 两页记录均是 `docs/agent`、77 份、16 个断链、1 个 prunable 树、`INCOMPLETE/2`。117 是当时适配器的跳过计数；两页只展示其中 20 条，本次无法独立确认 117 条均属外链。[I2a 原始统计](../i2a-kYGVFJ/i2a-validation/final-run/benchmark.json) · [I2b 第二页](../i2b-retry-DF10aL/i2b-evidence/live-page-10.json)
- I2c 的 3/3 有既知任务上下文。Q2 两次错选主树，均 `NOT_FOUND/2`，随后指定隔离树及 SHA 读取成功；Q3 两个版本均为 tracked_clean。核对了相应行号、SHA 和两次窄 scope 的 `INCOMPLETE/0`。这些记录支持按任务元数据选来源，全范围首次探测未单独计时。[I2c 调用记录](../i2c-Ho8Q2D/metrics.json)
- I2d 原始调用数/字节为 DCR 7/11413、Sol 首轮 15/16308、定向复验 2/6723，与记录相符。DCR 已读 Issue/Skill，只能确认未主动用 HS；Sol 首轮 2/3，另有 1 次 wrapper 拒绝未进入 CLI 日志，补现行 Issue 摘要与用法后 3/3。归档时点依赖任务元数据，CLI 读到旧报告并不能判定当前状态。增量案例全量扫描后报告新增 4；协调器比较两代派生快照并选出 2 份，二者 SHA 已核对，另两份未评审。无需增加真正增量扫描或候选 API 来关闭本轮问题。[I2d 记录](../I2d-real-continuation-and-maintenance-20261125.md) · [变更明细](../i2d-M95Fyf/delta-summary.json)
- **未测及后续范围。** 本轮未重跑生产语料、真实 300 秒超时、网络抓包、GPU/语义能力、性能对照或部署。超时异常、畸形输出和并发调度点采用可复现注入；并发查询及索引使用真实 QMD。现有证据只支持限定接续和维护案例。G1 变更识别、G2 重复候选、G3 组织与引用、G4 例行治理、G5 多轮实地验收、G6 受控 HS 协同对照均留后续；I3 按既定决定延期。[治理优先决策](../I2-governance-priority-decision-20261125.md)

## 复现

下列命令在临时目录运行。脚本固定依赖路径、禁用 Python 字节码、使用 CPU 环境变量并为每次运行新建夹具；键名对应上表。完整命令、stdout、stderr、退出码与字节数见原始输出。仅原套件和探针在其临时 Git 仓库内生成测试提交，评审工作树无修改或提交。[探针脚本](probe.py) · [执行计时](probe-run.txt)

```sh
S=/home/sean/projects/project-docs-cli-worktrees/war-154-i2
E=/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-astra-veRmx6
T=$(mktemp -d /tmp/war154-i2e-repeat-XXXXXX)
cd "$T"
export TMPDIR="$T" PYTHONDONTWRITEBYTECODE=1 QMD_FORCE_CPU=1 QMD_LLAMA_GPU=off CUDA_VISIBLE_DEVICES=""
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export QMD_BIN=/tmp/war152-r1b-BABeYx/runtime/node_modules/.bin/qmd LYCHEE_BIN=/tmp/war152-r1a-fx1VAC/lychee
export XDG_CACHE_HOME="$T/cache" XDG_CONFIG_HOME="$T/config" QMD_CONFIG_DIR="$T/qmd"
/usr/bin/time -f 'wall=%e exit=%x' python3 -B -m unittest discover -s "$S/tests" -v
python3 -B "$E/probe.py" "$T/probes.json"
```
