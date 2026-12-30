## 目标与验收

实现跨项目复用的轻量 Project Docs CLI（pdocs），供 ChatGPT DCR 与 Eric 本机 Agent 共用；来源定位、精确检索、按需原文读取和只读治理辅助。依据 WAR-152 已批准 R3 方案，不重复选型。

## 最终成果

Done，最终验收 PASS（2026-11-26）。I1、I2、I4 已完成；I3 依用户决定延期，不阻塞交付。
- I1：冻结 2c16bab，来源/版本、并发读取、失败保留旧代及恢复通过，8/8 审阅问题关闭。
- I2：冻结 bbe4ba4，默认 rg/exact、可选 QMD lexical（PDOCS_ENABLE_QMD=1）、Lychee 离线只读审计；39/39 完整回归，9/9 审阅问题关闭，独立隔离复跑38/38，另1项沿用既有证据。
- I4：Eric 用户级发布 22e87b149e7b9035e496f66313292dd0f12c2fdf，安装器最终定向复核 P1/P2=0；发布清单9/9、依赖哈希7/7，Canvas Lab/Unity 10次冒烟通过，最后独立复核沿用已有安装与冒烟记录。无 Hindsight 显式 Skill 新 Codex 接续已验证。

## 有效决定与执行边界

治理优先：Markdown 为权威，索引可重建，主目录/任务入口与 Hindsight Reflection 协作，事实回读原文；QMD 可选，不继续排名优化。I3 仅在真实检索缺口与可重复增益出现时评估。
来源身份、内容 SHA 与索引代次分离；同名多版本不得猜测，未跟踪/修改文件按范围纳入，ignored 与嵌套仓默认仅元数据。全范围 Git 故障可能返回结构化 ERROR 且 exit 0，指定正常树可回退 INCOMPLETE；按 JSON 状态判断。工具只读检索和报告，不自动改动、删除、移动或提交原文，不写 Linear/Hindsight；全面治理另需授权。核心功能优先，不擅自部署重服务或运行 GPU。

## 未证与交接

Pi 运行、隐式 Skill 激活、异机复现构建、生产全量 QMD 覆盖及性能、实际回滚未验收；主工具仓未合并、未推送，证据目录本地可读但未跟踪，异机备份未证。当前不恢复历史实施计划。
G0–G6 转 WAR-156；协作规范由 WAR-153 负责，避免重复实施或并行修改同一 Skill。

## 资料入口

Eric，项目根 /home/sean/projects/canvas-lab；证据目录 docs/validation/WAR-154-i1-20261125-EBllqD/。
- WAR-154-final-closure-20261126.md（最终验收及分阶段证据导航），SHA256 b223ec40964debfa38add092d047c7afe2d33c7315b4a3f391261621abd2850a。
- I2-governance-priority-decision-20261125.md（有效用户决定）；I1-closure-20261125.md（来源、并发与故障回退证据）。
- docs/validation/WAR-152/R3-tool-selection-and-implementation-plan-20261125.md（原始实施契约，项目根相对路径；治理优先增量决定覆盖原优先级）。
- 工具源码 /home/sean/projects/project-docs-cli；Eric ~/.local/bin/pdocs 指向上述正式发布。
- 治理前完整 Issue 快照：docs/validation/WAR-153/linear-body-governance-R3a-WAR-154-before-20261126.json（历史追溯，不作为当前指令）。
