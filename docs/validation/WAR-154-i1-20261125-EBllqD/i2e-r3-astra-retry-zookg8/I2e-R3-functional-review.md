# WAR-154 I2e-R3 独立定向复核

**NOT READY（I2 → I4）。九项中 8 项 CLOSED，#6 PARTIAL，0 项 OPEN。剩余 P1 为 0，P2 为 1。** 在原文、快照和 manifest 均有效时，真实 QMD 可以重新打开一份空索引。此时已知词被 lexical 判为 `NOT_FOUND`，exact 同代仍为 `FOUND`。显式刷新可以恢复。

冻结分支 `war-154/i2`，提交 `1173af45f5d2dc26bfe78893745fd2186453449c`。已对照原审阅、原探针及 87 条原始记录、R1 `7dff87b`、R2 报告及协调器原始输出，并核读治理决定、README、VALIDATION 与 `766aa02..1173af4` 变更。下表使用本次新进程的结果。原报告 SHA-256 与指定的 `7e0c66a14fddc6b2b2fa4397012e96bae9c68783c748cfc3e3d940780e5f2a51` 一致。[版本、输入和源码哈希](provenance.txt)

## 九项判定

| 原项 | 结论 | 复现、预期与实测 | 冻结源码 |
|---|---|---|---|
| #1 P1 只读与豁免 | CLOSED | 放置开启缓存、指定已有输出文件、排除来源或本地 URL 的项目配置及 `.lycheeignore`。预期哨兵保全、断链可见。实测工作文件哈希无变化、未新增缓存，本地豁免链接仍报断链。 | [pdocs.py:998](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:998) |
| #2 P1 实际覆盖 | CLOSED | 无效 UTF-8 与零链接文件并存，得到 eligible/submitted/checked = 2/1/1，`INCOMPLETE/2` 且点名坏文件。另在隐藏大写后缀、长后缀、中文空格文件中各放两处断链，实报 6 处。让选择预检漏掉一份有效输入，整组 checked=0，有覆盖诊断。 | [pdocs.py:1009](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:1009)、[pdocs.py:1024](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:1024) |
| #3 P1 报告结构、归属与超时 | CLOSED | 空对象、数组、空明细、计数不符、未送检来源及检查中修改均得到结构化 `INCOMPLETE/2`、checked=0。映射到正确来源的超时保留 1 条 timeout、0 条 broken，并返回 `INCOMPLETE/2`。进程超时异常也产生诊断。 | [pdocs.py:878](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:878)、[pdocs.py:1030](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:1030) |
| #4 P2 排除类型与来源 | CLOSED | 两树相同 path/URL 的外链记录能以 root、source_id、SHA 区分。另由夹具给真实 checker 加入本地排除规则，实得 3 条 `file:` 其他排除、37 条 HTTPS 外链。所有链接行的 SHA 均等于各自源文件哈希。 | [pdocs.py:913](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:913) |
| #5 P2 统一分页 | CLOSED | 纯外链 3 条、limit=1，游标依次为 1、2、null。混合夹具按返回游标取 offset 0、15、29，完整收回 3 断链、37 外链、3 其他排除、1 条末页编码诊断，共 44 条、无重复。各页为 7977、7804、7898 字节，总数稳定。 | [pdocs.py:926](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:926) |
| #6 P2 QMD 集合与实际覆盖 | **PARTIAL** | 四类文件的实际 SQLite 活跃路径和内容哈希逐一匹配预期，四个词均映回原路径。注册失败为 lexical `ERROR/refresh exit 2`；空白文件被 QMD 略过为 `INCOMPLETE/2`（实际 1/预期 2）。两者 exact 均可用。剩余缺口是已验证 manifest 配上被重新打开的空库，见下。 | [pdocs.py:745](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:745)、[pdocs.py:802](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:802)、[pdocs.py:866](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:866) |
| #7 P2 来源资格与异常命中 | CLOSED | 新加 Git ignore、改字节、注销工作树后在原处重建相同字节，均为 `STALE` 并剔除失效来源。错误形状、非法行号、未映射 hit 或 manifest 映射错误为 `ERROR`。健康索引真无命中为 `NOT_FOUND`。相同内容的 13 个来源按 10+3 取全。 | [pdocs.py:660](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:660)、[pdocs.py:762](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:762)、[pdocs.py:841](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:841) |
| #8 P2 并发代际 | CLOSED | 暂停 gen1 读者、改名、并发启动刷新。gen2 exact 已命中；放行前同 inode 内核记录为 PID 76 持 READ、PID 86 排队 WRITE，写者在 `locks_lock_inode_wait`。此时放行读者得 `STALE`，刷新完成后 gen2 命中新名。独立的旧 writer 延迟场景中，gen1 恢复后 lexical `STALE/refresh exit 2`，最终仍命中 gen2。 | [pdocs.py:693](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:693)、[pdocs.py:757](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:757)、[pdocs.py:861](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:861) |
| #9 P2 候选上限与字节游标 | CLOSED | 102 份匹配，候选封顶 100。offset 90/99/100 各返 10/1/0 条，均无下一页。长路径 13 个结果按 5+5+3 全部取回，无重复，最大 7676 字节。超大首项有终止诊断，446 字节，游标为空。 | [pdocs.py:868](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:868)、[pdocs.py:311](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:311) |

## 唯一阻断：#6 的查询侧空索引

1. 在单文件 Git 夹具写入 `docs/note.md`，正文为 `registrybeacon\n`。真实 refresh 建成 gen1，已知词 `FOUND`；生僻对照词 `NOT_FOUND`。
2. 只移走夹具的 `qmd-home/cache/qmd` 派生缓存目录，保留 QMD 注册配置、pdocs manifest、原文和快照。此时已知词正确返回 `INCOMPLETE`。
3. 在原隔离环境运行真实 `qmd status --index index`。它重新创建 SQLite，显示目标集合 0 files。`qmd ls` 与只读 SQL 均证实活跃文档为 0，同一 manifest 仍声明 1 份。全程未改 SQL 行或伪造查询结果。
4. 再查 `registrybeacon`。**预期** lexical 给出覆盖不完整及刷新提示。**实际** QMD 发出 `[]/0`，pdocs lexical 给出 `NOT_FOUND/0`，同代 exact 仍为 `FOUND/0`。普通 refresh 后 lexical 恢复 `FOUND`。原文 SHA 始终为 `b1f79fed0a1b5be81fc9835157a1ddb84a0366617191eba3c9f6f0c30eee5527`。另一独立夹具在索引文件为零字节时也复现同一误报。[可执行最小复现](index-loss.py) · [原始 CLI、SQL、manifest 哈希](index-loss.json) · [第二夹具](focused.json)

**最小修正**：在共享锁内，QMD 返回空数组且已验证 manifest 预期非空时，在发出 `NOT_FOUND` 前核对目标集合覆盖。可复用 `qmd_coverage`，遇到缺口返回 `INCOMPLETE` 并提示 refresh。回归保留两种正常 `NOT_FOUND`：健康非空集合的未命中词、已注册且预期确实为空的集合。现有快照和原文已足以验证本例，修正无需重新扫描工作树。[已有覆盖检查](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:674) · [空结果判定](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:866)

## 运行记录

| 本轮运行 | 耗时与退出码 | 原始记录 |
|---|---|---|
| 原套件 | **38/38，通过，无跳过；26.593 s，墙钟 26.73 s，exit 0** | [逐项输出](suite.txt) |
| R1 适配 Lychee 脚本 | 38 条记录，4.24 s，exit 0。再次保留逐字 stdout，3.88 s，exit 0 | [原始 stdout/stderr、参数与退出码](lychee-raw.json) · [脚本](lychee-raw.py) |
| R2 适配 QMD 脚本 | 76 条记录，22.84 s，exit 0；重新核对关键断言 | [原始记录](qmd.json) · [计时](qmd.txt) |
| 独立混合分页、正常空结果、同 scope 刷新、索引失效 | 7.62 s，exit 0。相同 scope 第 2 代新增/删除/更新均为 0，lexical、locate 及带 SHA 的 read 映射到同一原路径；注销集合后 lexical 为 `ERROR`，exact 可用 | [脚本](focused.py) · [CLI 与 checker 原始记录](focused.json) |
| 真实锁观察、独立空库复现 | 2.56 s、3.40 s，两个采集进程均 exit 0 | [锁及并发 CLI](lock-observer.json) · [空库记录](index-loss.json) |
| 针对原始输出的独立契约断言 | 0.03 s，**exit 1，仅 #6 未满足**。首次核对脚本误读 locate 的 SHA 层级，改为读取 `sources[0].sha256` 后重算，原始记录保持原样 | [断言](verify-records.py) · [最终输出](verification.txt) |

使用 Python 3.12.3、Lychee 0.24.2 和 QMD 2.9.0（aa247d0），CPU 环境为 `QMD_FORCE_CPU=1 QMD_LLAMA_GPU=off CUDA_VISIBLE_DEVICES=""`。原始输出区分采集进程的退出码与被测 CLI 的退出码。用下列命令可在此报告目录重新生成阻断证据，输出每次落入新的临时文件。

```sh
python3 -B index-loss.py "$(mktemp /tmp/war154-r3-repro-XXXXXX.json)"
```

## P3 与未测范围

- 调用方按 lexical JSON 状态解释结果，搜索遇到 `STALE/ERROR/INCOMPLETE` 时进程可 exit 0。保留短词发现、近似行号、相同顺序的 scope、显式刷新、100 候选上限和单条超预算的终止诊断。按原路径与 SHA 取证、精确查找和空 scope 已验证。缓存放在索引范围外，审计翻页依赖稳定的输入。[README](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/README.md:27)
- 超时使用异常与映射报告注入；输入选择、错误计数和本地「其他排除」使用可控 checker。锁探针只控制调度，真正的索引、搜索、锁等待及 SQLite 行均来自本机。没有等待真实 300 秒超时，也未做网络抓包、生产全库扫描、排名或性能验收。套件自带一次只读 `docs/validation/WAR-152` 窄范围 exact 检查；其缓存及其他夹具均置于临时目录。
- G1–G6、I3 以及真正增量维护按原决定延期。未改候选源码、依赖、服务或历史证据，无评审提交。此前配额中断的运行未计入通过数。[治理决定](../I2-governance-priority-decision-20261125.md) · [本轮证据校验和](SHA256SUMS)
