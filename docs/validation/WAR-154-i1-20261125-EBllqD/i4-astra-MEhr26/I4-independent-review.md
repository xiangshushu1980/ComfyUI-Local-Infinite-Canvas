# WAR-154 I4 独立交付审阅与新 Codex 续接验收

**I4 冻结交付 NOT READY。当前活动安装实测通过，新 Codex 无 Hindsight 续接 PASS。P1 为 0，P2 为 1。**

## 唯一阻断及修复条件

P2 位于 `install-local.sh` 第 10 行。安装器按 HEAD 命名 release、写入 `source-commit.txt`，第 30–32 行却从工作树复制源码和启动器。Bash 的 `set -e` 会放过 `&&` 链中非末项的失败。在隔离 Git 仓仅执行冻结脚本第 3、10 行，干净仓继续、只有未跟踪文件时退出 1，但普通已跟踪文件无论有未暂存还是已暂存修改，都继续执行到下一步、退出 0。个人本地开发中，这会允许把未提交源码放进以已审提交命名的发布目录。现场版本已经逐字节匹配，因此问题限于安装流程。[隔离检查及全部结果](installer-preflight.txt)

定向修复可用独立赋值 `changes=$(git status --porcelain --untracked-files=all)`，在现有 `set -e` 下让 Git 查询错误终止脚本，再显式检查 `changes` 非空即提示并退出；位置保持在创建发布目录之前。复核干净、已暂存、未暂存和未跟踪四种状态即可。本次只执行前置条件，未运行安装器、切换链接或修改源码。

## 活动发布与能力复核

- 工具分支 `war-154/i4`，冻结交付 `c6b025c2b6a25fe994a8f3300131c91ff0040781`。相对 `bbe4ba43bf7b95855a1436314547d0ce7ecb6ff6` 只增加安装器、启动器、INSTALL.md 和三份依赖清单。活动链接 `/home/sean/.local/bin/pdocs` 指向 `/home/sean/.local/share/project-docs-cli/releases/c6b025c2b6a25fe994a8f3300131c91ff0040781/bin/pdocs`。已安装 `pdocs.py` 与两个 Git 提交的文件字节一致，SHA-256 为 `10007d5add47ae29e18a980139112153b04251075237fe5e68f15f2b74642a84`。
- 已安装启动器、三份手册及三份依赖清单逐一与冻结 Git 对象一致。发布清单校验 9/9，冻结 lock 指定的 7 个工件哈希逐项一致。npm lock v3 有 177 条包记录，QMD tarball 为相对路径。实测 QMD 2.9.0 (aa247d0)、Lychee 0.24.2、rg 15.2.0、Node v24.18.0；宿主 Python 3.12.3、Git 2.43.0。交付复制已验证的 Linux native runtime；本次未做全新 npm 重建或异机验证。
- 启动器从自身真实路径求 release，把 release/bin 放在 PATH 首位。活动入口在传入 `PATH=/usr/bin:/bin` 和隔离缓存下完成 exact、QMD 和离线 audit。发布内 16 个软链接均有效且解析在 release 内，执行路径无需原研究目录下的 /tmp 工具；本轮 /tmp 用作测试仓、工作目录和缓存。
- INSTALL.md 给出了先测试后激活、保留旧 release 并切换入口的步骤。实际是单一版本的首次发布，可撤下活动软链接以停用并保留 release；切回旧版以存在已保留的旧 release 为条件，现场没有旧版可切。仅核验布局与操作可行性。
- 共享 Skill 提交 `937e3fc6c77ac362d6e34ea562fd4c72f8aa087b` 仅在 `skills/project-docs/SKILL.md` 增加 19 行，Pi 与 Codex 路径解析为同一文件，SHA-256 为 `ff919133f18c438ff259d1bfa59b57a207da3bed234f02e25308c6a4dcad8cdf`。Canvas 提交 `d6b6731e44b21260885160bd9e6825a7ed274143` 仅在 `docs/knowledge-governance.md` 增加 4 行工具导航；两处现场正文均与对应提交一致。[发布、版本、哈希及提交范围](release-check.txt)
- 复核交付方 smoke.py 断言及成功记录的 10 次调用、字节数、状态和命中路径。其 Canvas 回读与本轮原文相符；Unity 记录为 2/2 文档检查、0 断链、跳过 24 个外链。独立运行使用 /tmp 下两份 Markdown。初次临时仓尚无 HEAD，返回 INCOMPLETE，保留完整记录；建立首次提交后，默认 refresh 得到 COMPLETE、lexical DISABLED，exact 命中第 2 行。显式启用 QMD 后索引 2 份，命中及真实无命中分别为 FOUND、NOT_FOUND。模拟 QMD 缺失时 lexical MISSING、refresh 退出 2，exact 仍 FOUND；离线 Lychee 检查 2/2、0 断链。INSTALL.md 与 Skill 均说明核对 JSON 状态、使用相同缓存与范围、回读权威原文及索引不可用时的退路。[独立实测命令与原始输出](fixture-cli.jsonl)

## 新 Codex 无 Hindsight 续接

启动记录显示 ephemeral、ignore-user-config、禁用 memories 和 hooks。显式读取 `/home/sean/.pi/agent/skills/project-docs/SKILL.md`，使用题给当前 Issue 摘录和已知路径/SHA；全程无 Hindsight/记忆调用。当前任务状态取自 Issue 摘录（I2 已 PASS，I3 延期，I4 交付）。本轮是已知入口定向使用验收，未测隐式 Skill 触发、盲检索或 Pi 运行。

唯一目标原文为 `/home/sean/projects/canvas-lab/docs/validation/WAR-154-i1-20261125-EBllqD/I2-governance-priority-decision-20261125.md`，定位与回读均返回 SHA-256 `3114801c615811addea49e494132325adf868b3e776b0ba6e8763af414285b21`。现场文件状态为 untracked，直接按树、路径和内容哈希核验，未刷新 Canvas。

1. 第 7–10 行。主目录组织正式知识，Linear 给出任务状态和权威入口；Hindsight Reflection 提供跨知识关联。CLI 按需提供可重复的本地召回和只读检查，无 Hindsight 亦可完成核心任务。当前事实、参数与决定须回到原文、Git 和现场证据。
2. 第 8–10 行。rg 默认精确定位；QMD lexical 显式启用，用短关键词排序，需要显式刷新并校验范围和来源。排名只用于发现候选，权威性由原文及现场依据判定。
3. 第 22–30 行。先查已有任务与工具。G1 跨工作树识别已跟踪及未跟踪的增改移删；G2 报告完全重复、近似重复及结论重复候选，由 Agent 判断；G3 检查目录覆盖、孤立文档、权威/历史/证据关系与引用；G4 按授权例行更新正文、索引、引用并建议归档；G5 在 Canvas Lab 多轮实测准确性与维护成本；G6 受控比较目录＋任务＋本地检索、叠加 HS、治理后再叠加 HS，记录正确性、关联、版本、重复读取与成本。六项另行推进。

| 实际调用 | JSON / 退出码 | stdout 字节 | CLI 墙钟 |
|---|---|---:|---:|
| 活动 pdocs locate，指定 tree、path、sha256 | FOUND / 0 | 528 | 80.748 ms |
| 活动 pdocs read，同一来源，--lines 1:30 | FOUND / 0 | 4,903 | 80.232 ms |
| 合计 | 2 次，stderr 均为空 | 5,431 | 160.980 ms |

续接总墙钟约 **65.4 秒**，从会话启动记录 20:31:30（秒精度）到三项原文结论首次落盘 20:32:35.389（UTC+8），含 Skill 阅读、命令准备与判断；其后交付独立审阅另计。只通过已安装 pdocs 获取目标正文。完整 argv、环境、独立 PDOCS_CACHE、逐调用时间及原始响应均已留存。[两条实际命令与输出](continuation-cli.jsonl) · [首次结论与结束时间](continuation-result.txt) · [启动参数](launch.sh)

本次交付仅为指定目录内的评审证据。冻结工具源码、Skill、活动安装及任务状态均未改动。未提交或推送。
