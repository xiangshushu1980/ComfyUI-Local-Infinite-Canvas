# WAR-156 · G1-R1b/R1c 整改及完整回归

状态：R1a/R1b/R1c 本机整改验证通过，待独立定向复核；G1 尚未 Ready，暂不进入 G2。

依据：G1-review-astra-5ATUcM/review.md（SHA256 568bb726075eab0b1af08d712dbccfbb0ebed2793b9896f9e08e798f24d379a3）；G1-R1a-p1-remediation-20261126.md。原 G1 10b28d35a43efeef498ee55151d68bcbc758f3da；R1a b151fee0011475895a99a5a15c7ae53d736e10c9；本轮冻结提交 84a7879d8dc13e3eb080ecf68f8901647d89a280。

## R1b 整改

- P2-1 outline 在直接读取前核验注册 worktree 与 Git 仓库身份，拒绝被外仓替代路径。
- P2-2 显式缺失子 scope 即使父 scope 可见，相关缺失文件仍为 unknown；拒绝推进。
- P2-3 同文件内在父级对应前提下，以相同路径、范围、子树 SHA 识别原位重复章节；其余保留歧义判断。
- P2-4 显式不同 Git 源文件下，唯一精确子树配对即使标题路径相同也报告移动候选，保留旧、新范围及哈希。
- P2-5 统一 physical_lines：LF、CRLF、CR；其他 Unicode 分隔符保留在原行，围栏识别去掉行终止符。
- P2-6 初始化明确 prior_acceptance_unknown=true；Git 已知基线不能恢复丢失的本地 WIP 确认。
- P2-7 采用最小明确限制：规范化 scope 列表超过 2048 indented JSON bytes 在写入前拒绝，成功写入响应预检 8 KiB，最终兜底 TRUNCATED 退出码 2。不同 scope 集合独立，未实现任意大 scope 元数据分页。
- P3：支持 unborn HEAD 空初始化；Git wrapper 禁止可选 index 刷新；symlink 排除去重；README 更新过期描述、实际限制及待复核状态。

## 验收

R1b 定向测试 32/32 PASS（changes 6、outline 10、checkpoint 16），新增 9 项测试覆盖 7 P2 与 3 P3 代码整改。R1c Python 编译与 git diff --check PASS，完整回归 71/71 PASS（41.024 秒），含原 G1 60 项、R1a 新增 2 项、R1b 新增 9 项。日志 G1-R1c-regression-20261126.log SHA256 56eeaad6ffc2cdc28720c43bb47d868720df0c78748489c15fec83c34a69b821。

## 边界及下一步

不安装、不合并、不修改生产 CLI/Skill、不删除 Ledger。真实项目维护闭环尚未验收；保持 G4/G5 计划。下一步由 Astra High 对原 2 P1、7 P2、4 P3 及整改引入的潜在回归作定向独立复核，重点复现旧反例、检查旧 SHA/revision 未消费、跨文件精确证据、scope 预算拒绝、Git 原有检索回归；只读审阅冻结提交，给 Ready/Not ready。通过后进入 G2。
