**I4 冻结交付：NOT READY。当前安装实测通过，新 Codex 无 Hindsight 续接 PASS。P1 为 0，P2 为 1。** [完整评审报告](</home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i4-astra-MEhr26/I4-independent-review.md>)

**P2 阻断在安装器第 10 行。** 隔离实测确认，已跟踪文件有未暂存或已暂存修改时，干净工作树检查仍放行。安装器随后会从工作树复制源码，并以 HEAD 命名发布目录，可能把本地修改标成已审版本。修复应在创建发布目录前独立执行 `git status --porcelain --untracked-files=all`，查询失败或输出非空即退出，再复核干净、已暂存、未暂存、未跟踪四种状态。[安装器](/home/sean/projects/project-docs-cli-worktrees/war-154-i4/install-local.sh:10) · [复现实录](</home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i4-astra-MEhr26/installer-preflight.txt>)

当前活动链接指向冻结发布 `c6b025c`，已安装 `pdocs.py` 与批准基线 `bbe4ba4` 逐字节一致。发布清单 9/9、依赖锁关键哈希 7/7 通过。最小 PATH 下验证了默认 exact、显式 QMD、QMD 缺失后 exact 仍可用，以及 Lychee 离线检查。实测版本为 QMD 2.9.0、Lychee 0.24.2、rg 15.2.0、Node 24.18.0，运行无需原 `/tmp` 工具目录。Skill 与 Canvas 提交均只改了声明的文件。QMD 使用现场复制的 Linux runtime；全新 npm 重建未经验证。当前仅有一个 release，可撤下入口停用，暂无旧版可切回。[发布核验](</home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i4-astra-MEhr26/release-check.txt>)

**续接取得三项原文结论。** 已显式读取共享 Skill，按 Issue 给出的路径与 SHA，仅用已安装 `pdocs` 定位和回读，未刷新 Canvas。原文 SHA-256 为 `3114801c615811addea49e494132325adf868b3e776b0ba6e8763af414285b21`。[权威决策原文](</home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/I2-governance-priority-decision-20261125.md>)

- **第 7–10 行**：Hindsight Reflection 提供跨知识关联；目录、任务入口与本地检索支持独立续接。现行事实、参数和决定回到原文、Git 与现场证据核验。
- **第 8–10 行**：rg 默认精确定位。QMD 可选，用短关键词排序，需显式刷新并校验范围与来源；排名只用于发现候选。
- **第 22–30 行**：G1 识别增量变更，G2 报告重复知识候选，G3 检查组织与引用，G4 执行授权范围内的例行维护，G5 验证 Canvas 多轮治理，G6 对照本地检索、叠加 Hindsight、治理后叠加 Hindsight 三种条件。六项均延期另行推进。

`locate` 和 `read` 均返回 `FOUND`、退出 0，分别返回 528 和 4,903 字节，耗时 80.748 和 80.232 ms。**两次合计 5,431 字节、160.980 ms；会话启动至三项结论落盘约 65.4 秒。** 此次验收覆盖已知入口下的显式 Skill 使用，全程无 Hindsight 或记忆调用；隐式触发、盲测和 Pi 运行均未测试。[实际命令、环境与原始输出](</home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/i4-astra-MEhr26/continuation-cli.jsonl>)