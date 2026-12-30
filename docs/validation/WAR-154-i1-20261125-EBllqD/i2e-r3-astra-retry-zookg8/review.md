**NOT READY（I2 → I4）**。冻结提交 `1173af45f5d2dc26bfe78893745fd2186453449c` 的九项发现中，8 项 CLOSED，#6 PARTIAL。剩余 **P1 为 0，P2 为 1**。

**唯一阻断是 QMD 空索引误报 `NOT_FOUND`。** 在单文件夹具中，移走 QMD 派生缓存后，lexical 正确返回 `INCOMPLETE`。随后运行真实 `qmd status`，它重新创建了空索引。此时 manifest 仍声明 1 份文档，SQLite 活跃行实为 0。查询原先命中的词得到 `NOT_FOUND/0`，同代 exact 仍为 `FOUND`。原文和 manifest 的 SHA 均未变化，再次 refresh 后恢复命中。[最小复现](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r3-astra-retry-zookg8/index-loss.py) · [原始 CLI 与 SQLite 记录](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r3-astra-retry-zookg8/index-loss.json)

| 原项 | 判定 | 独立复核结果 |
|---|---|---|
| #1 Lychee 只读与豁免 | CLOSED | 工作文件哈希保持一致，已有输出哨兵完好，项目豁免未掩盖断链。 |
| #2 UTF-8 与实际覆盖 | CLOSED | 坏编码文件被点名；2 份合格来源中送检、实检各 1 份。预检漏选也返回 `INCOMPLETE/2`。 |
| #3 报告校验与超时 | CLOSED | 错误结构、计数矛盾和陌生来源均有诊断；映射超时保留独立明细。 |
| #4 排除类型与来源 | CLOSED | 外链与本地排除分列；两个工作树的同路径、同 URL 可按 root、来源 ID 和 SHA 区分。 |
| #5 Lychee 分页 | CLOSED | 纯跳过页游标正常。混合夹具完整取回 44 条，含末页诊断，无重复，最大页 7977 字节。 |
| #6 QMD 实际覆盖 | **PARTIAL · P2** | SHA 文件名、实际索引行、注册失败和刷新时漏收均通过。查询时重新打开的空索引仍可伪装成正常无命中。 |
| #7 来源资格与异常命中 | CLOSED | 新增 ignore、改动及注销工作树的来源均被剔除；畸形或无法映射的 hit 返回 `ERROR`。 |
| #8 并发代际 | CLOSED | 内核记录证实读者持共享锁、写者排队时才放行读者。旧读返回 `STALE`，延迟旧写者也未覆盖 gen2。 |
| #9 QMD 分页 | CLOSED | 100 候选窗口末页正确终止；字节预算下按 5+5+3 取全 13 项，超大首项无循环游标。 |

**最小修正**是在 QMD 返回空数组、manifest 预期非空时，先核对目标集合覆盖。覆盖缺失应返回 `INCOMPLETE` 并提示 refresh。健康索引的无命中词、预期为空的已注册集合，两种对照均应继续返回 `NOT_FOUND`。[已有覆盖检查](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:674) · [空结果判定](/home/sean/projects/project-docs-cli-worktrees/war-154-i2/pdocs.py:866)

原套件 **38/38 通过，无跳过，26.593 秒，墙钟 26.73 秒，exit 0**。本轮独立契约断言仅 #6 失败，exit 1。P3 保留既定的短词发现、近似行号、显式刷新与候选上限。超时采用注入，未做生产全库、排名或性能验收。冻结工作树干净，无源码修改或提交。[完整中文报告](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r3-astra-retry-zookg8/I2e-R3-functional-review.md) · [套件日志](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r3-astra-retry-zookg8/suite.txt) · [独立断言](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r3-astra-retry-zookg8/verification.txt) · [证据哈希](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r3-astra-retry-zookg8/SHA256SUMS)