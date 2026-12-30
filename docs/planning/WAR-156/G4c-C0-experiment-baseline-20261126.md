# WAR-156 · G4c C0 实验基线

第一实验项目 System Monitor；Unity Agent Knowledge 与 Canvas Lab 留至 G5。基于 G4a/G4b 冻结方案，使用 G4b bbf61a4412915a076a2cbd3d19a67d1bee72c9ef CLI/Skill。仅隔离实验，不改变真实项目接受状态。

- 源仓 /home/sean/projects/system-monitor-shushu，HEAD 1dc7401ee5f1634755527ac1e3b3aa1d6703621f，原 WIP 状态与 51 个复制文件的 SHA 均核对不变。
- 实验根 /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126，最终隔离 Git 基线 a09429bf77dc3accae6ad6045273cf7f0f9df496。45 Markdown，合计 51 文件（包括 AGENTS 和明确引用的 JSON）。实验接受清单仅为受控起点，不是实际项目知识已全面审阅的声明。
- baseline、A-manual、B-pdocs 的当前字节相同；OpenRGB WIP 相对实验基线保留 pending；AGENTS 在 scope 外仍原样保护。clean-control 使用明确实验接受提交，作为真正零 pending 对照，不删除 WIP 来制造零变化。
- 固定 scope docs、knowledge、reports、research/jev，独立 cache。C0 初始化前 UNINITIALIZED，初始化后 {'added': 0, 'modified': 1, 'deleted': 0, 'unknown': 0, 'unchanged': 44, 'rename_candidates': 0}，未消费 WIP。最终离线 audit 45 文件、0 broken、0 timeout，71 外链跳过。第一次复制少四个报告引用的 JSON，4 broken，保留初始日志和 checkpoint；补齐原样证据后以新 cache 初始化最终基线，不改原文件。
- 下一步 C1 无变化轮及 C2 前预注册输入、预期语义裁定、目标最小 diff、保留项与成本指标。C2 尚未注入任何新知识，不提前宣称通过。C3–C5 按 G4a 执行；A/B 同字节起点，旧方式与新版方式对照。不使用 Astra、不激活生产、不写 Hindsight、不清理 Ledger。

## 原始证据
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/source-manifest.json SHA256 ec1b31d94085da3ca8d1b7d0731e0b7f8346373082c98a4cc118c94589d8e393
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/fixture-baseline.json SHA256 c2dbb4c19afdd382d1d470a22c995f863e908fb5ce49c05911ef3e7b10abceeb
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c0-prepare.py SHA256 389b696d444c88ccfe0cdc93b0f43a325337255aee6c66e623d255a1865ed54c
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c0-baseline.py SHA256 c6594b739d2458daaaaedb8c3b8645c5615328af68ea57be87b49993eda60740
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/initial-c0-baseline.log SHA256 ccf60f360d3b53045e3668c19d7dd99a7c2bb8af744692820f035ff96e06c3b1
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c0-baseline.log SHA256 165fd0cc6531a1c34112f6740eeed8e02ff1756c9f90b2e8767c1411f29c8bd0
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c0-pending.json SHA256 febbdff382c6ad546447af5177d7b47715c534a9abb51ff11ec3b9a61ba39fc9
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c0-audit-0.json SHA256 b7266a8e27473b96a7ba71f1d7b910f5d40223ea65fea29e1904d7d5a7f37897
