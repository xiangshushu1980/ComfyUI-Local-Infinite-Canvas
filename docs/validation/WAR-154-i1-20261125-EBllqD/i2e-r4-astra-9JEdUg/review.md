**PASS，P2 #6 CLOSED。** 冻结提交 `bbe4ba4` 累计 **9/9 CLOSED，剩余 P1 0、P2 0**。其余八项沿用 R3 结论。[独立复核报告](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r4-astra-9JEdUg/I2e-R4-functional-review.md)

真实 QMD CPU 见证耗时 **3.43 秒**。健康命中与未命中分别为 `FOUND`、`NOT_FOUND`。移走缓存后返回 `INCOMPLETE`。QMD 重建空索引后仍返回 `INCOMPLETE`，明确报告预期 **1** 份、实际索引 **0** 份，并提示 `run refresh`。三个阶段的原文与 manifest 哈希均未变化。同代 exact 为 `FOUND`，刷新后 lexical 恢复 `FOUND`。真正注册的空 scope 返回 `NOT_FOUND`。[索引丢失原始记录](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r4-astra-9JEdUg/index-loss.json)

内核锁记录确认覆盖检查在 QMD 共享读锁内执行。健康未命中查询在快照换代后返回 `STALE`，正常命中时新增覆盖检查调用 **0 次**。[锁、代际与空集合原始记录](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r4-astra-9JEdUg/verification.json)

独立重跑 **38/38 通过，31.287 秒**。唯一会扫描生产目录的用例沿用冻结版 **39/39 通过，31.077 秒**的完整记录。复核后工作树干净。[独立测试输出](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r4-astra-9JEdUg/suite.txt) · [冻结版完整测试输出](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i2e-r4-to9RC4/suite.txt)