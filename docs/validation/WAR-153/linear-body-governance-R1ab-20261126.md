# Linear 正文治理 · R1a/R1b 调查（2026-11-26）

目标：为共享 linear-task-collab Skill 提供真实治理证据。仅调查 Issue 正文，不调用 Comment 接口、不修改 Linear 或 Skill；此前规范 WAR-153 已 Done，本报告为后续优化研究，不重开原任务。ChatGPT 直接执行，Eric DCR Hotmail 在线；无 Codex/GPU。

## R1a 定向样本

原生 Linear fetch 实际成功读取完整 description；工具侧按 JS string.length（UTF-16 code units，含 Markdown 链接）和标题分段统计。非随机、非全项目统计，不等于模型 token。
| Issue | 状态 | 字符数 |
| --- | --- | ---: |
| WAR-90 | Done | 63307 |
| WAR-35 | Done | 26280 |
| WAR-37 | Done | 25777 |
| WAR-36 | In Progress | 24305 |
| WAR-154 | Done | 20862 |
| WAR-156 | In Progress | 17528 |
| WAR-42 | In Progress | 12986 |
| WAR-151 | In Progress | 9877 |
| WAR-157 | Done | 8706 |
| WAR-95 | Done | 6414 |
| WAR-152 | Done | 5839 |
| WAR-158 | In Progress | 3110 |
| WAR-118 | Done | 3029 |
| WAR-126 | Done | 2119 |
| WAR-60 | In Progress | 1270 |

合计231409，中位9877，>10000为7/15，>20000为5/15。额外读 WAR-153（2780，Done，不纳入样本）。WAR-90 当前状态58519；WAR-154 历史执行记录12894；WAR-156 当前状态8110、资料入口6888；WAR-157 当前状态与下一步7728；WAR-151 资料入口5692。标题段字符包含换行，非纯语义内容统计。问题分类：追加式状态、历史与有效指令混杂、索引膨胀、收口后未整理。fetch 未提供独立评论，本轮未评估 Comment。

## R1b 对照及现场证据

- WAR-126：Eric 隔离树 /home/sean/projects/canvas-lab-worktrees/war-126-r2k2-isolated-20261124，docs/validation/WAR-126/WAR-126-linear-before-governance-20261125.json，实际 JSON issue.description Python len 55689；SHA256 95df8a5b070755fa703df93532bfd722454bbee6eddc4d400cfffa91f6d476d5。当前 fetch 2119 JS 字符，约减96.2%（计数口径存在 Unicode 单元差异）。同目录 R3c8-research-closure-and-integration-handoff-20261124.md 已读，SHA256 aa0c7c3dfd3b624c026abae2203cd1aff15005c1ef77bb6a933312553bfb782a；现正文保留目标、结论、未证、授权、交接 WAR-151、证据入口。原快照可追溯，不证明所有历史决定已逐项核验。
- WAR-154：主树 docs/validation/WAR-154-i1-20261125-EBllqD/WAR-154-final-closure-20261126.md 已完整读取（wc -m 2129）。包含 I1/I2/I4 通过、I3 延期、发布22e87b1、限制、后续 WAR-156；正文历史记录仍大。报告提示未证异机备份，独有历史不可直接删除。
- WAR-156：主树 docs/planning/WAR-156/G4c-closure-20261126.md 已完整读取（wc -m 2509）；C0–C5 本机验收，非独立 Ready，G4d入口；Linear仍记G4b。不是从长正文长度推断出同步成功。局部状态应替换而非追加；未核验本轮 G4d 是否另有进展。
- WAR-37：主树 docs/planning/WAR-37/README.md（9380字符）及 d0-implementation-handoff-20261125.md（2217字符，完整读取）；D0 Ready、I0–I4任务分工与边界有独立入口。旧 UI 实验与新实施计划须区分。WAR-90 主树对应目录148份 md，存在详细历史入口，不证明每条历史均已保存。
- WAR-157/158：主树相应目录不存在；git worktree list 定位 /home/sean/projects/canvas-lab-worktrees/war-157-i0-20261126（46d7417）与 war-158-i1-20261126（5fa3d6f），分别核验 I0-closure-and-I1-handoff-20261126.md、I1-plan-20261126.md 路径；已读前者，阶段性 Ready 非 Astra R3 独立通过。WAR-158 3110 字符为执行中较精简样本，不宣称当前 I1 最新实际状态已核查。资料入口应指向正确工作树。
- WAR-153 为既有规范任务，现 Skill 同一权威文件（此前本对话实际读取）；SHA256 bccb3addf92ea6fc292249d562c48cf96e7ab9f78e1544810936bcdd37f4106b。现行规范已要求原位更新、权威本地 Markdown、历史独有信息保留，缺的是明确的维护触发、退出验收和实例，而非新架构。

## 后续 Skill 优化建议（未批准实施）

1. 正文是当前任务执行入口，不是历史日志；保留目标/验收、当前状态、有效决定/授权/约束、下一步/阻塞、必要资料入口，活跃讨论机制保持原样待 R1c。
2. 每次实质阶段推进原位替换当前状态；无变化不写；重要历史及唯一决定先核对本地权威出处，缺失则补存。资料按当前必读+任务级导航/收口入口组织，冻结必要 SHA/工作树，避免重复完整清单。
3. 字数只作诊断参考，>6000可检查、>10000优先治理；不设硬上限、不自动删除、不按长度拆任务。完成、交接或目标变化触发必要治理；现行边界与未证必须保留。
4. 历史治理先保存并回读完整旧正文/必要元数据；已有有效版本与证据则复用，不常态每轮快照，不新增 Ledger。核对唯一信息、有效决策、授权、未证、任务关系及可读路径；未证则保留或阻塞相关清理。更新后回读。
5. 先试 WAR-154（已完成有收口报告）与 WAR-156（执行中有阶段报告）；WAR-90 体量大且独有历史覆盖未知，后置。验收以冷接续可判断当前目标/边界/下一行动/来源为主，长度与实际读取成本为辅助；无需为每轮小改发起独立 Codex。
6. R1a/R1b 调查完成，R1c Comment 使用现状待连接器恢复且用户授权；不因临时故障废弃原协作机制。R2再确认规则，R3做真实前后对照，R4最小修订 Skill。当前未修改任何 Issue、Comment、Skill 或生产配置；本报告新增本地文件，未提交Git。无全库扫描、盲测或 token 测量。原生工具未提供完整服务端注册列表。
