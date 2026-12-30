# WAR-154 I2e-R4 独立定向复核

**PASS，P2 #6 CLOSED。累计 #1–#9 全部 CLOSED，剩余 P1 0、P2 0。** 冻结分支 `war-154/i2`，提交 `bbe4ba43bf7b95855a1436314547d0ce7ecb6ff6`。#1–5、#7–9 沿用 R3 判定。本轮只复核 #6 剩余的查询侧覆盖缺口及七行修复的影响。[R3 报告](../i2e-r3-astra-retry-zookg8/I2e-R3-functional-review.md)

| 独立见证 | 冻结版实测 |
|---|---|
| 健康的单文档集合 | 已知词 `FOUND`，无匹配词 `NOT_FOUND` |
| 移走派生缓存 | `INCOMPLETE`，提示 `run refresh` |
| 真实 QMD status 重建 SQLite | SQL 活跃行 0，QMD 搜索原始输出为 `[]`。pdocs lexical 返回 `INCOMPLETE`，`expected_documents=1`、`indexed_documents=0`，提示 `run refresh` |
| 同代 exact 与刷新恢复 | 空库时 exact 为 `FOUND`，显式 refresh 完成后 lexical 恢复 `FOUND` |
| 已注册的空 scope | refresh 为 `COMPLETE`，QMD 集合列表显示 0 files，lexical 返回 `NOT_FOUND` |

直接运行 R3 原始 index-loss.py，墙钟 3.43 秒。独立断言核验 CLI 的 JSON 状态、计数、提示及只读 SQL。在健康、缓存移走、空库重建三个时点，原文 SHA-256 均为 `b1f79fed0a1b5be81fc9835157a1ddb84a0366617191eba3c9f6f0c30eee5527`，第 1 代 manifest 的 SHA-256 均为 `fc60e6b685904971bff1ec5674c8a1d0abfe4d0f814bfb74aa043277cba5f92c`。R3 同一故障曾误报 `NOT_FOUND`，已有 R4 记录与本轮独立结果一致。[本轮原始命令、输出及哈希](index-loss.json) · [R3 原始记录](../i2e-r3-astra-retry-zookg8/index-loss.json) · [已有 R4 原始记录](../i2e-r4-to9RC4/index-loss.json)

`1173af4..bbe4ba4` 的七行运行时代码只在零命中且预期文档非空时调用覆盖检查。独立探针在调用入口从 Linux 内核锁表观察到本进程持有同一 qmd.lock 的共享读锁。真实 QMD 确认覆盖完整后，探针发布第 2 代快照，第 1 代未命中查询按原检查返回 `STALE`。正常命中时覆盖检查调用次数为 0。正向、代际与已注册空集合的补充断言共耗时 2.19 秒。[补充原始记录](verification.json) · [断言脚本](check-negative.py) · [断言结果](verification.txt)

独立执行全部 38 项隔离测试，38/38 通过，31.287 秒（墙钟 31.41 秒），含新增 #6 用例。逐项对齐已有冻结版 39/39 通过记录（31.077 秒），唯一仅沿用既有证据的用例为 `test_normalized_real_refresh_and_search`，该用例会扫描 Canvas Lab 的 WAR-152 目录。[独立逐项输出](suite.txt) · [冻结版完整逐项输出](../i2e-r4-to9RC4/suite.txt)

本轮夹具和缓存均在临时目录，使用指定 QMD 2.9.0（aa247d0）与 Lychee 路径，CPU 环境为 `QMD_FORCE_CPU=1 QMD_LLAMA_GPU=off CUDA_VISIBLE_DEVICES=""`。结论限于本次索引失效与恢复路径，未做生产扫描或性能验收，冻结工作树复核后仍干净。
