**WAR-154 I4 最终复核：PASS。P1 = 0，P2 = 0。原安装器脏工作树缺陷：CLOSED。**

`c6b025c..22e87b1` 仅修改 `install-local.sh` 一处。安装器先检查 `git status` 是否成功，再检查工作树是否有改动。两种拒绝路径均在创建发布目录前退出。

| 隔离实测 | 结果 |
|---|---|
| 干净工作树 | 通过预检，到达下一条 `git rev-parse HEAD`，测试哨兵按设计退出 73 |
| 未暂存、已暂存、仅未跟踪 | 三组均报告工作树不干净，退出 2 |
| `git status` 模拟返回 42 | 报告无法验证工作树状态，退出 2 |

四组异常均未到达哨兵，五组临时 HOME 均为空。[预检实测记录](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i4-installer-astra-9n5UIC/independent-preflight.json)

活动入口指向冻结发布 `22e87b149e7b9035e496f66313292dd0f12c2fdf`，`source-commit.txt` 与之相符。已安装 `pdocs.py` 与批准提交 `bbe4ba4` 逐字节一致。发布清单 **9/9**、冻结依赖哈希 **7/7** 通过。旧版 `c6b025c` 的发布目录、来源标记和启动器仍在。[发布核验记录](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i4-installer-astra-9n5UIC/independent-release.json)

修复后的 Canvas、Unity 共 **10 次**冒烟调用均指向新发布，退出码均为 0，stderr 均为空。精确检索、原文回读、QMD 命中与无命中均符合预期。离线审计检查 2/2 份文档，断链 0，跳过外链 24。[运行原始记录](/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i4-installer-repair-3dZhpG/installed-smoke.json)

**非阻断边界**　本轮独立执行到安装预检为止。干净仓完整安装及冒烟采用既有运行记录。回滚仅核验旧发布留存，未切换现场链接。I4 续接及 I1/I2 沿用既有 PASS。