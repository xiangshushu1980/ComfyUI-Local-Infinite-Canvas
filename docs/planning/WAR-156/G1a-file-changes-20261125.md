# WAR-156 · G1a 文件增量变化清单

状态：G1a 实现及本机 fixture 回归通过；G1 整体尚未独立复核，待 G1b/G1c。2026-11-25。

依据：[G0d 最小开发计划](G0d-minimum-development-and-acceptance-20261125.md)，[G0c 工具缺口](G0c-governance-tool-gaps-20261125.md)，Linear WAR-156。Eric / DCR Hotmail，ChatGPT 直接实施。

## 基线与成果

工具仓 /home/sean/projects/project-docs-cli，开发 worktree /home/sean/projects/project-docs-cli-worktrees/war-156-governance，分支 war-156/governance。基线 22e87b149e7b9035e496f66313292dd0f12c2fdf，冻结 G1a 提交 2af18abccfdf14cc90440fd1652c0606918325b4。旧 master 898a1aa、WAR-154 I4 工作树未改，生产 pdocs 仍使用 I4 release。未合并、推送、安装、修改生产 Skill 或 Ledger。

## 接口与行为

`python3 pdocs.py --root ROOT --scope docs changes --baseline ACCEPTED_COMMIT --tree TREE`，可选 limit/offset，默认选择 root 单工作树，避免把其他实验分支当成当前权威。复用 pdocs scan/eligibility/source_id/SHA 与既有 8 KiB 分页；读取 Git commit blob 及 Git porcelain XY。基线解析为完整 commit SHA，未指定则 UNINITIALIZED，不隐式把 HEAD 视为验收。按 live bytes 对比 added/modified/deleted/unknown，脏但字节相同显式 unchanged；唯一同 SHA 的增删配对仅 rename candidate。排除 ignored/symlink/nested 等，旧路径无法证实缺失则 unknown；缺失 scope/tree 或读取失败 INCOMPLETE。明确 scope 覆盖及排除，不消费或更新检索快照，不写维护状态。

## 验证

- I4 原始 39/39 测试通过（31.730 s）。
- G1a 5 项定向测试通过（0.819 s），覆盖已提交未验收变更、staged/unstaged、未跟踪文件内容再次修改、未暂存 rename、显式基线、无变化、同路径不同 tree、scope 缺失、忽略/符号链接替代、注入不可读、scope 消失、分页、refresh 不消费 Git 基线变化。
- 完整回归 44/44 通过（32.509 s），python3 -m py_compile pdocs.py 与 git diff --check 通过。原始日志副本与 SHA 见下。
- 尚未 G1b 章节差异、G1c 维护检查点、独立 Astra/Sol 复核或 G5 真实多项目验收。Git 基线没有此前未跟踪文件的已验收版本，无法识别其后续删除；这不是 G1a 已完成的能力。分页为独立扫描，需稳定输入；范围缺失保守判 unknown，不将其自动算删除。当前比对工作树原始字节，不将 staged blob 当作当前文档。未追求复杂并发快照或大仓性能优化。

## 下一步

G1b 复用 Markdown ATX 标题与围栏识别，输出标题树、直接正文和子树指纹，已知旧原文时可比较章节；随后 G1c 实现显式局部确认检查点，再进行关键独立复核。
db7e3190bc85dc2efb6da179b70ff06e96b4b44926ba7ec874f035600ed71c96  /home/sean/projects/canvas-lab/docs/planning/WAR-156/G1a-baseline-test-20261125.log
857dc650bece8e2d20cd9e5b8c5b98941e7dcdd634525f45b2d5e69b890c1515  /home/sean/projects/canvas-lab/docs/planning/WAR-156/G1a-regression-test-20261125.log

G1b 回读纠正：原报告命令示例因未引用的 shell heredoc 被执行并展开为错误 JSON；修正仅涉及示例文本，测试和代码结果不变。原报告字节保存在 G1a-report-original-evidence-20261125.txt，原 SHA256 ff629ca6cd9f6c094fca38eb0ea0c3b4a91b9fb06f1ed69cb076699183ad6251。
