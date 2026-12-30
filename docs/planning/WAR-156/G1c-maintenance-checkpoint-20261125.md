# WAR-156 · G1c 独立维护检查点

状态：G1c 实施与本机回归通过，G1a–G1c 已冻结，待 Astra/Sol 整体独立复核，不是生产验收。

依据：[G0d 最小开发计划](G0d-minimum-development-and-acceptance-20261125.md)、[G1a 文件变化](G1a-file-changes-20261125.md)、[G1b 章节差异](G1b-section-outline-20261125.md)。Eric / DCR Hotmail，ChatGPT 直接实施。独立 worktree /home/sean/projects/project-docs-cli-worktrees/war-156-governance，分支 war-156/governance，G1b 基线 140c60f06af7f17db733cf2ddb7c6078d2e4ac95，G1c 冻结提交 10b28d35a43efeef498ee55151d68bcbc758f3da.

## 最小实现

    python3 pdocs.py --root ROOT --scope docs checkpoint init --baseline ACCEPTED_COMMIT
    python3 pdocs.py --root ROOT --scope docs changes --checkpoint
    python3 pdocs.py --root ROOT --scope docs checkpoint confirm --revision REV --accept docs/a.md CURRENT_SHA
    python3 pdocs.py --root ROOT --scope docs checkpoint confirm --revision REV --delete docs/old.md OLD_SHA

Git 优先：明确已验收 commit 初始化；无可信旧基线则显式 init --empty，全部现行文件相对空基线待审（不是历史新增事实），旧验收未知。不自动承认 HEAD、当前文件或普通 refresh。已有状态禁止 init 覆盖；缺失 UNINITIALIZED，损坏 INCOMPLETE。用现有 PDOCS_CACHE 下独立 maintenance JSON 保存 path/SHA、repo/tree、Git 目录身份、规范化精确 scope 集合、可用 Git 基线和 revision。无正文、语义、历史、知识 ID；不是 Ledger。范围顺序无影响，宽窄不同集合独立，未决不会跨范围被消费。

复用 changes 的 Git/扫描/哈希/确认缺失判断；抽出 Git manifest，Git pathspec 使用 literal，明确范围不可用及嵌套仓根；复用 write_json 原子替换和 per-checkpoint flock。changes --checkpoint 只读，Git dirty 但已验收字节不列为待办；跨轮 untracked 新增、修改、删除可识别。确认指定 path 和完整 SHA，删除指定旧 SHA；要求当前 revision，重复 --accept/--delete 可成批；有任一过期/不可证/扫描不完整则整批不推进。确认前再次扫描并验证，原 checkpoint 不覆盖。未处理项保留；无需改文档、暂存或提交 WIP。refresh、read、audit 不写检查点。

## 验证

- 新增 10 项测试全部通过：首次无基线与损坏、显式 Git/空基线、局部确认后未决保留、refresh 不消费、staged/unstaged、已提交未验收、untracked 连续修改/rename/删除、同路径不同 tree、scope 缩放及顺序、树与 scope 消失、不可读、忽略路径不冒充删除、SHA/revision 漂移、确认中再次变化、整批拒绝、初始化及写入失败不推进、丢失检查点的明确重建、无变化再次执行、CLI roundtrip。
- G1a/G1b 及原 I4 回归一并通过：60/60，37.792 s；py_compile、git diff --check PASS。完整日志 SHA256 a9f7fb48432d06edce2c85e329e7bbe0690bad81d781abce944ab485685a677d。
- 本轮仅隔离 fixture，不初始化真实项目的生产维护检查点；不宣称 G4/G5 真实治理闭环验收。原 I4 发布、master、I4 worktree 不改。

## 边界及审阅

精确 scope 集合是有意的保守选择，不自动将窄范围确认合并到宽范围；需用原 scope 确认其中的具体文件。旧 untracked 内容不存，只能判断哈希变化；旧文缺失时 outline 不虚构。无源文件系统全局事务；最终观测后若外部修改，下一轮仍会报告新 SHA；不引入重型并发机制。读取/确认失败不推进；损坏检查点不自动覆盖。下一步整体独立复核 G1a/b/c 的基线、覆盖/排除、删除证据、章节匹配、哈希及确认数据完整性，重点寻找可导致漏报、误删判定或错误通过的 P1/P2。完成修复及定向复核后进入 G2。不安装、合并、推送、改生产 Skill 或删除 Ledger。
