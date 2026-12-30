**NOT READY — WAR-154 I2 暂不进入 I4。** 仅审阅冻结区间 `2c16bab..766aa02`。原套件 **28/28 通过，7.672 秒，exit 0**。使用指定的 QMD 2.9.0、Lychee 0.24.2 和外部临时仓库，独立复现了以下阻断。源码工作树保持干净，无提交。[完整报告与代码行号](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-astra-veRmx6/I2e-functional-review.md)

**P1 · 治理审计的三个阻断**

| 问题 | 独立复现结果 |
|---|---|
| 只读审计会写工作树 | 真实 Lychee 自动加载 `lychee.toml`。`cache=true` 创建 `.lycheecache`；`output="report.json"` 覆盖已有文件，CLI 随后才报错。 |
| 实际漏扫仍报完整 | 真实 Lychee 在 stderr 点名跳过无效 UTF-8 来源，CLI 却报 `COMPLETE/0`、已检查 2 份、零断链。配置排除唯一来源时也计为已检查。 |
| 残缺报告会产生假通过 | 从真实单断链报告移除 `error_map`，保留 `errors=1` 和 checker exit 2，CLI 返回 `COMPLETE/0`、零断链。传入 `[]` 则产生 traceback，stdout 为空。 |

**P2 · 六个可复现的功能缺陷**

1. Lychee 把本地豁免链接计为外链；两个工作树的同路径跳过记录无法区分来源。
2. 仅有 3 个跳过项、每页 1 项时，首页便给出空游标。32 条普通断链即可让默认页退化成 107 字节的 `TRUNCATED`，丢失计数和续页位置。
3. QMD refresh 报完整并计入 4 份文档，真实索引只有 1 份，遗漏 `.markdown`、`.MD` 和隐藏 `.md`。集合注册失败也可被后续 `update` 掩盖。
4. 文件新增 Git 忽略规则后，lexical 仍返回其正文片段；无法映射的 checker 命中则被静默转为 `NOT_FOUND`。
5. 重命名与刷新交错时，同一词在前后两代均可命中，中途查询却报 `NOT_FOUND`。延迟的旧 writer 也能覆盖已可用的新代词法索引。
6. QMD 的 100 项候选窗口耗尽后，空页仍报 `has_more=true`、`next_offset=null`。

**P3 与验收边界。** tree 过滤和未建窄 scope 返回 `INCOMPLETE` 属已知限制。I4 应写明同 scope 刷新、缓存外置、按工作树和 SHA 读原文，以及 lexical 即便 `MISSING/ERROR` 也可能 exit 0。I2c 的 3/3 有任务上下文辅助；I2d 首轮 2/3，补充现行 Issue 摘要后定向复验 3/3。两者支持限定接续案例。排名优化、语义服务、真正增量扫描及 G1–G6 均不构成本次放行条件。

复现命令、预期与实测、最小修正及未测项已存入报告。未重跑生产语料或实际等待 300 秒超时；超时分支采用异常注入，并发探针使用真实 QMD。[探针脚本](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-astra-veRmx6/probe.py) · [逐次输出与退出码](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-astra-veRmx6/probes.json) · [回归测试记录](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-astra-veRmx6/suite.txt)