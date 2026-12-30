# R4 · 共享 linear-task-collab 正文治理修订收口（2026-11-26）

结论：正式 Skill 已在 Eric 更新，静态规则与既有真实写入证据验收通过（限定 PASS）。依据 R2a Q1–Q7、R2b 最小修订方案、R3a/b 离线实验、R3c 实际 Linear 治理。ChatGPT 直接执行，无 Codex/GPU。

- 共享仓：/home/sean/.pi/agent；提交 4cb1ca918efa3eb2408a83bce17b08312999d0e7，仅两个目标文件；Git diff --check 通过，目标路径干净。原仓其他 WIP 保留，不合并、不推送。
- SKILL.md：59→59行，SHA256 3c2479a21ca77d40c68bf3585470a883e7e8940d148abdf669f79a61a140cd64
- references/operations.md：37→43行，SHA256 3d28d9fa69a9129e795cb36ea55f84b4d1c7a35bb781eeaadd964e88a971dbbd
- Git 15增9删；不新增运行时组件、规则文件、Ledger 或后台服务。
- 原位补充生命周期、实质变化触发、局部替换与整体检查、历史快照/知识归位、分层入口、语义验收；保留 get_issue/save_issue.patch，吸收 R3c 路径行内代码保护、格式归一与失败处理。
- 原任务拆分、Comment 读取和导航、Hindsight/Project Docs 职责、Done 顺序及授权段经原文比较保持；Codex 符号链接与 Pi 目录同一实体。

## 验收（静态规则存在性/原文保护）
- C1 no-change no-write: PASS
- C2 replace obsolete state: PASS
- C3 Done ordering: PASS
- C4 historical snapshot: PASS
- C5 actual worktree path: PASS
- C6 paused or changed goal: PASS
- C7 failed write: PASS
- C8 bulk authorization: PASS
- C9 protected comment block: PASS
- shared Codex Pi: PASS
- format readback: PASS

R3c 两任务最终回读 JSON 已重新解析，语义、路径和关系验证字段均为真；实际正文合计 38390→5146 UTF-16 单元。本轮未重新修改 Linear，未调查 Comment；C1–C9 是规则覆盖自检而非九次独立 Agent 行为实测；未做真实新上下文激活、Token 测量或并发竞争实验。正式共享文件已安装，新会话按宿主加载机制读取，现有运行会话是否自动重载未验证。报告保存于 Canvas Lab 既有 WAR-153 研究目录，不重新开启已完成任务；报告及 R1–R3 实验文件尚未提交项目 Git，异机备份未证。

后续：在自然任务推进中观察 M1 局部维护效果，不增加强制独立复核；Comment 调查继续暂缓，另需明确范围。DCR 配额接近上限，避免不必要调用。
