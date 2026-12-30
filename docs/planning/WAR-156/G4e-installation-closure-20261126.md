# WAR-156 · G4e Eric 正式安装与切换验收

结论：PASS，已获用户明确安装授权。G4d 独立复核 Ready/P1=0/P2=0/P3=3，报告 G4d-independent-review-20261126.md SHA256 d98102ee223b2933bcc8e23b7cfe491b563495a4bd5fcf517513f2ec086944c3。G4e 将已核验候选原样复制至标准用户级 release 目录，未重建或下载依赖。G4 核心阶段收口，可进入 G5 受控真实维护；不等于 G5/G6 完成或 Ledger 删除授权。

## 生效版本与回滚

- CLI /home/sean/.local/share/project-docs-cli/releases/bbf61a4412915a076a2cbd3d19a67d1bee72c9ef/bin/pdocs，用户入口 /home/sean/.local/bin/pdocs；冻结提交 bbf61a4412915a076a2cbd3d19a67d1bee72c9ef。
- Skill /home/sean/.pi/agent/skills/project-docs，完整文件 SHA {'SKILL.md': 'cc0210845694202d14cd66e5f8a24858fff3a8033a8f67cc07d065eeb3a2fd52', 'references/incremental-maintenance.md': '66d62bdf8af1658bc1b6728a8802ec6ba586b3d63dc2764e0a572076169dab35', 'agents/openai.yaml': '8619a54e8c098122a7f3881394f84ca89b684366e848233a29ad18b6ec363935'}，与 release 配对。
- 原 I4 release 22e87b149e7b9035e496f66313292dd0f12c2fdf 保留，原 Skill 完整备份 /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/I4-skill-backup。执行回滚须明确授权，使用 `/usr/bin/python3 -B /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/switch-pair.py old`；重新启用新版同命令参数 new。入口核对当前配对及目标 manifest，保留之前的 Skill 目录，遇不匹配停止。CLI symlink 与 Skill 目录分别切换，不宣称跨进程原子事务；只在顺序维护时使用，既有 Agent 会话可能保留旧 Skill 上下文。
- 实际切换顺序 I4 → G4 → I4 → G4；旧版 locate FOUND、新版 reactivated references COMPLETE。候选、安装 staging、最终 active manifest 110/110；保留的旧 release manifest 同样通过。未覆盖任何已有 release。
- 9 次真实 CLI smoke 全部通过，包括 locate/read、references（3 入链）、structure、changes baseline、独立 smoke cache checkpoint init/readback、旧版回滚 locate、新版重新激活 references。未写入原 C0–C5 cache；未重跑 91 项既有全量回归（无代码改动），未测试并发/崩溃。
- 真实 System Monitor 51 原文件 SHA、HEAD、WIP 再核验不变；未修改业务语料、Hindsight、Ledger、服务或 Git 主分支；Astra 0 次。

## 下一步

G5a System Monitor，优先以真实任务入口启动新会话，先确认主题、实际树、scope、可证接受基线及权限，不将 C0–C5 的合成接受状态或实验知识移植到真实项目。按基线、无有效变化、小增量三轮；保留 WIP/原证据，0 新内部断链。P3-1 分离全文/摘录/元数据/Skill 阅读和实际可得成本，P3-2 真实新会话独立维护，P3-3 安装配对与回滚已实测，本地制品来源与掉电恢复限制保留。后续 G5b Unity Agent Knowledge、G5c Canvas Lab、G6 Hindsight 协同按 G0d；不默认全库治理、提交或清理 Ledger。

## 证据
- /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/activation-summary.json SHA256 51208e7558208b8af155da833f763eabcf1b0256b6b974a42dfc5a95707c6b47
- /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/install.log SHA256 30b16ac63805d2aaa33a3168e84dddd0b1fe73e38ad98a1a2124f1e3b363b960
- /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/old-pair.json SHA256 3f7526bb49abe470fb90691cb8a83ae070ef79d93f254fb04b4c848740fca48d
- /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/switch-pair.py SHA256 f68b32961d106b8218e33286a1cdddf1360e51251c628c6d21254536e4531af5
- /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/install-and-verify.py SHA256 3623dfd0ae30906ce7170449004eb195bfcc0e08aa18b351dcf9e0645899888b
- /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/candidate-manifest.log SHA256 6b09d82d42960f6f22bacc230c3e2137cc90fe95981de60b5eb81a4df8426105
- /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/installed-stage-manifest.log SHA256 6b09d82d42960f6f22bacc230c3e2137cc90fe95981de60b5eb81a4df8426105
- /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/active-manifest.log SHA256 6b09d82d42960f6f22bacc230c3e2137cc90fe95981de60b5eb81a4df8426105
- /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/rollback-locate.json SHA256 fa23d4878a2b79a02e236bb7d2e434e6dbab009f332fc56473cfe5cb1d73aa7d
- /home/sean/.local/share/project-docs-cli/activation-war-156-g4e-20261126/reactivated-references.json SHA256 1555cf3414dcda72c9f873a87b4f09d7c5cc950dee500df4a38e38b04a88e1af
