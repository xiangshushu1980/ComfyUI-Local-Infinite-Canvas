# WAR-156 · G6g G5-only 正式安装与收口（2026-11-27）

## 结论
PASS（限定G5-only发布）。用户明确授权隔离提交、安装、实际回滚验收。G6f-R2限定Ready的原G5c-5候选已冻结、构建、全回归、实际CLI/Skill配对安装、回滚和再激活通过。G1–G5核心文档治理能力正式可用；G6真实协同实验及限制已记录，完整G6新增Skill行为验收仍Not ready，未纳入发布；不宣称召回/Token收益或P2-2已修复。WAR-156技术验收收口，等待用户最终确认Done；不自动启动Ledger清理。未调用新模型、改生产Hindsight/Hook、合并主分支或推送。

## 正式版本与候选一致性
Eric / DCR kshell，隔离树 `/home/sean/projects/project-docs-cli-worktrees/war-156-g5c5`，分支 `war-156/g5c5`；父提交 `bbf61a4412915a076a2cbd3d19a67d1bee72c9ef`，新提交 `a28c37383e29942fa3851b9a939306d2deb9e144`，精确五文件，提交diff SHA仍为 `34697c384bba25eaf6e85f49d9e5d9a53aacc59e5d771e3d64e48d736b10fc16`；提交后干净，五文件SHA与R2一致。完整94/94无skip，58.176s；沿用旧已核验Lychee0.24.2、QMD2.9.0、rg15.2.0、Node24.18.0与本地parser artifact89/89锁文件，未下载或重建依赖。正式install-local.sh从干净commit在独立staging构建，解析器版本与隔离import origin通过；staged manifest 110/110、active manifest 110/110，旧release manifest通过。

## 实际安装和回滚
- 当前入口 `/home/sean/.local/bin/pdocs` → `/home/sean/.local/share/project-docs-cli/releases/a28c37383e29942fa3851b9a939306d2deb9e144/bin/pdocs`。
- Pi Skill `/home/sean/.pi/agent/skills/project-docs`；Codex `/home/sean/.codex/skills/project-docs` 保持原symlink指向Pi。两宿主SKILL SHA `26d80a4cd53a09d1e7ac9c13501732079393a4b9f51ca08b5940ac82fef38e3e`；reference SHA `f67e399d03235db6c2dc7636ec1f498a76a8eab2b116fdd33318ee6f64609ef0`；agents/openai.yaml SHA `8619a54e8c098122a7f3881394f84ca89b684366e848233a29ad18b6ec363935`。完整Skill配对已检查。
- 原G4 release完整保留，Skill备份 `~/.local/share/project-docs-cli/activation-war-156-g6g-20261127/G4-skill-backup`。真实切换 G4→a28c373→G4→a28c373 三次成功；回滚入口 `python3 -B ~/.local/share/project-docs-cli/activation-war-156-g6g-20261127/switch-pair.py old`，再激活同命令 `new`。未来切换应另获授权、在无并行维护时运行；脚本核查当前配对和目标manifest、失败恢复原配对，非跨进程原子事务，未测试掉电/强杀；旧会话可能保留旧Skill上下文。

## 实际CLI验收（13/13）
- old-default: COMPLETE / exit 1 (0.168s)
- stage-default: COMPLETE / exit 1 (0.168s)
- stage-selected: COMPLETE / exit 0 (0.143s)
- stage-other: COMPLETE / exit 1 (0.148s)
- stage-wrong: INCOMPLETE / exit 2 (0.077s)
- stage-missing-scope: INCOMPLETE / exit 2 (0.102s)
- active-selected: COMPLETE / exit 0 (0.147s)
- active-locate: FOUND / exit 0 (0.079s)
- active-read: FOUND / exit 0 (0.083s)
- active-references: COMPLETE / exit 0 (0.166s)
- active-changes: COMPLETE / exit 0 (0.102s)
- rollback-default: COMPLETE / exit 1 (0.17s)
- reactivated-selected: COMPLETE / exit 0 (0.148s)

独立两工作树fixture，旧/新默认审计JSON完全相同；主树2文件0断链，另一树2文件1断链，错误树/缺scope为INCOMPLETE/exit2，激活后locate/read/references/changes及回滚旧default、再激活单树审计均通过。fixture Markdown和Git状态前后相等，隔离缓存，不改真实业务文档或检查点（未对其他并发项目做全仓快照）。正式非本次变更的Hindsight client/Hook、linear-task-collab及用户级研究原文SHA后检与R1冻结一致；不宣称服务全局无外部并行变化。G6新规则（含R1授权增量）未安装。G6c-4用户级研究候选仍独立保留未应用，原研究untracked/异机备份未证。

## 保留限制与收口
G5三项目局部验收已完成，41/33/9 pending不是全仓已治理；Canvas Lab旧跨树24断链/1 prunable保留。G6b-1主动摄取生命周期阻塞，严格隔离/跨项目泛化、主动Reflect与pdocs独立召回收益、总体Token/端到端收益未证；G6 R1同题严格1/3未通过，新规则保留研究候选。祖先symlink正规化不承诺全部别名拒绝，分页非事务快照；供应链来源为本地制品、掉电恢复未证。Ledger另依WAR-60逐项核查及用户授权，不能根据本次安装自行删除。下一步用户最终确认WAR-156 Done或另定后续研究范围。

## 冻结证据
证据目录 `~/.local/share/project-docs-cli/activation-war-156-g6g-20261127/`。
- `new-commit.txt` SHA256 `fe13ceb3cefcc7db7c5a317501e103a10551179903c0d0c42f51990a54b29753`.
- `five-files.sha256` SHA256 `5ea2a2f2baac91f70f89cf7044dc67b65e2461677e1ea21934c1a0bfc9a16eb5`.
- `regression.log` SHA256 `94636cc27fb44588baac761c448d866d8b1acb3c29ee69c55722201f0e217328`.
- `staging.log` SHA256 `409d01807421e5e545661c0cf9a6e2a17a2b176999f11f0d995e29fcec8c4b1b`.
- `staged-manifest.log` SHA256 `6b09d82d42960f6f22bacc230c3e2137cc90fe95981de60b5eb81a4df8426105`.
- `active-manifest.log` SHA256 `6b09d82d42960f6f22bacc230c3e2137cc90fe95981de60b5eb81a4df8426105`.
- `old-manifest.log` SHA256 `6b09d82d42960f6f22bacc230c3e2137cc90fe95981de60b5eb81a4df8426105`.
- `activation-summary.json` SHA256 `db962cbf033fa8fc5c498e893d8823ec906706844e850f54318a284d21715151`.
- `activation.log` SHA256 `bc1b20110f3cbd315c2cfe5962c821b3ec443f3aa8271907acecafcd0ed26161`.
- `switch-pair.py` SHA256 `f5967273b25df2821b563571f4af3a608dc7a279bdd3ae19e7765087b32e1b28`.
- `verify-and-activate.py` SHA256 `96dc83c0980f43659c1ac8c53e3e8c1bd7d5322b70dc3964c0662bbd3099e3c0`.
- `old-pair.json` SHA256 `885facad55db8c43ebd45d0cff6d32ffd9c0a98635a013b77ab194c003d5a90e`.
