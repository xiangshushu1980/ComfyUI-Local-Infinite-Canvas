# WAR-156 · G1-R1a P1 整改

状态：两项 P1 本机整改及回归通过，待 G1-R1b/R1c 与 Astra 定向独立复核；G1 尚未 Ready。

依据：G1-review-astra-5ATUcM/review.md（SHA256 568bb726075eab0b1af08d712dbccfbb0ebed2793b9896f9e08e798f24d379a3）；G1 原冻结提交 10b28d35a43efeef498ee55151d68bcbc758f3da。Eric 独立工作树 war-156-governance，整改提交 b151fee0011475895a99a5a15c7ae53d736e10c9。

- P1-1：逐字列举范围内 skip-worktree Markdown 条目；未出现在扫描中的条目产生覆盖缺失诊断，基线已有路径标记 unknown，不认定删除。拒绝确认，旧 SHA 与 revision 保留；恢复完整检出后无虚假新增，真正删除仍可确认。
- P1-2：直接读取与缺失判断复用 ignored_path，逐字核对 Git index 成员，未跟踪路径用 check-ignore --no-index。含方括号的被忽略 WIP 不被读取或确认为删除；已跟踪同类路径不受忽略规则影响。去除忽略规则后真实删除仍可确认。
- 验证：检查点定向测试 12/12 PASS（4.639 s），新增两项原反例；完整回归 62/62 PASS（39.798 s），py_compile、git diff --check PASS。原始日志同目录保留。
- 范围：仅改 pdocs.py 与 tests/test_checkpoint.py；不安装、不合并、不修改生产、Skill 或 Ledger；未做独立复核。七项 P2 尚待 G1-R1b，低成本 P3 可随同修复，G1-R1c 整体回归后定向复核。禁止提前进入 G2。
