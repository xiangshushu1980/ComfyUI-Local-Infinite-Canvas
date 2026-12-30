# R3b · WAR-156 执行中任务正文治理离线实验（2026-11-26）

按 R2a/R2b 已确认规则，ChatGPT 直接执行；Eric DCR Hotmail 在线。仅 WAR-156 离线候选，不修改 Linear 正文、状态、关系、Comment、正式 Skill 或生产配置，不调用 Codex/GPU。

## 基线和现场核验
- get_issue 完整 description 及状态、updatedAt、关系、parentId 已保存为 linear-body-governance-R3b-WAR-156-before-20261126.json，SHA256 8ed3a8034a89fb30fc2f0cc2ae429531821c5186c826569ca58adbfd70693801。17528 UTF-16 单元，In Progress，updatedAt 2026-11-26T06:22:58.773Z，relatedTo 六项 WAR-139/153/152/60/155/154，blocks/blockedBy 空、parentId null。
- 主树 docs/planning/WAR-156 下 G0a、G0d、G4c 收口完整回读；SHA256 分别 13cb5d3ebae9acda8286c8d8496a8b08ef9f048f2d52e171064691d3a2028e7d、b75ba397e25d02e49396ec335cbcde335e92230d6f93c10254be7b06caa4f0de、f26b86e687dac6ba93fe40f69672ca8435349437a6b9780e01f43deb188a1853。G4a/G4b 文件存在及 SHA 与原 Issue 一致，分别 ad51f688e0d7dd32f3b5a0fb809b8b4ad0366362766791981f014e17c56f1460、43d26130b4684d4f1828131054a0684576de76c73df2883ae36e218d4772dbdc；本轮未完整重读这两份或所有历史原始记录。
- G4d-review-astra-qSBRv1/status.txt、events.jsonl、stderr.log 实际回读：16:46:55启动，16:47:00退出1，usage limit，review.md 0字节；没有独立 Ready/Not ready 结论。G4c C0–C5仅本机受控验收，不能替代独立审阅。
- 工具隔离 worktree /home/sean/projects/project-docs-cli-worktrees/war-156-governance HEAD bbf61a4、status空；候选与 G4c 实验根实际存在；生产 pdocs 链接仍22e87b149e7b9035e496f66313292dd0f12c2fdf。未重跑治理实验或源码回归。

## 候选与语义检查
linear-body-governance-R3b-WAR-156-candidate-20261126.md，SHA256 21a4b7dd9a7277e956e8976bb8d49583627b78b92c72b7003c4f3522f0ad9932，完整回读 2727 UTF-16 单元；减少14801（84.44%）。
- 当前性：用 G4c实际完成/G4d中断替换过时 G4b/G4c待执行状态；保留 In Progress、候选冻结及生产未安装。
- 完整性：保留 G0–G4核心成果、独立与本机证据等级、CLI/Agent/Skill职责、Git检查点非Ledger、目录与增量原则、无变化不扫描、Ledger清理前置、生产及资源授权、G5三项目多轮与G6 A/B/C目标。
- 一致性：不把旧阶段计划、历史 Not ready 或未授权安装当现行指令；G4d未获报告不宣称通过。
- 可追溯：当前必读以G0a/G0d/G4a/G4b/G4c及中断日志为入口，工作树/候选路径明确；历史报告按需发现、原始完整正文及六项关系快照保留。未逐条交叉验证全部历史记录，未证独有信息仍可从快照追溯，实际写入前再次核对。
- 接续性：同一执行者可从候选判断下一行动、前置及需要补读的资料；非独立盲测，不宣称实际Token或耗时改善。

## 结论
R3b 离线语义自检限定通过，尚未实施真实 Linear 写入。R3a 已完成任务 20862→1643（92.12%），R3b 执行中任务 17528→2727（84.44%）。R3c 如获授权，重新读取两 Issue 最新状态及原始正文，保护并核对有效信息、任务关系和快照，优先验证单个已完成任务再处理执行中任务；若基线漂移先重新对齐，不覆盖他人更新。写入回读后才宣称同步成功。正式 Skill 两文件SHA保持基线；本报告及实验文件未提交Git，不宣称异机备份；不调查Comment。
