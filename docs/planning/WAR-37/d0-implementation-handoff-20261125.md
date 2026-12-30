# WAR-37 · D0 设计收口与 I0–I4 实施交接（2026-11-25）

D0-R1 Astra High 独立定向复核 Ready，4/4 P1 Closed，P2-1 Closed，其余 P2 转实施，P3 通过。用户确认拆分任务后开新对话执行 I0。本文件仅为实施路线与任务索引，不替代冻结设计和各任务正文。未开始实施。

权威依据：[最小工程判定契约](d0-r1-minimal-engineering-contract-20261125.md) SHA-256 5f6cd5a5fb95d16928e426980a986fc4f50e12463c56ec4d96bdaf59e275901b；[最终复核](d0-r1-independent-review-astra-20261125.md) SHA-256 ee333a28b011a3bbb3413c4defb0d5479164a29bb6c8d1258caae6ee91cec434。Q1–Q40 及原报告保留不改。

| 阶段 | Linear 执行责任 | 退出条件 |
| --- | --- | --- |
| D0 | WAR-37 | 设计 Ready，交接后 Done（仅设计，不等于运行验收）。 |
| I0 | [WAR-157](https://linear.app/xiangshushu/issue/WAR-157) 新建 | 同契约 T01–T06，隔离、模拟 SQLite/执行器，XState v5/LangGraph JS 实证比较，必要时最小纯函数备选；选型证据及独立复核。不调用真实模型作为被测执行器，不调用 GPU。 |
| I1 | [WAR-158](https://linear.app/xiangshushu/issue/WAR-158) 新建，受 I0 阻塞 | B2/B3/B4 领域权威、文件提交、真实 Gate 适配、授权/恢复/依赖契约及负例；可调用底座，独立复核。 |
| I2 | [WAR-42](https://linear.app/xiangshushu/issue/WAR-42) 复用，受 I1 阻塞 | E2/E4、E5 隔离恢复、B1 真实零标签派发、专业节点与三类边、Activity Layer、会话、布局和回投。保留 WAR-36/38 既有关系，按实际接口/证据核对；不阻止隔离准备。 |
| I2→I3 | [WAR-43](https://linear.app/xiangshushu/issue/WAR-43) 复用，受 WAR-42 阻塞 | 最小 Take 绑定/保留/选择拒绝/比较，已有候选与模拟即可验接口；不自动额外生成或承诺片段重生。 |
| I3 | [WAR-44](https://linear.app/xiangshushu/issue/WAR-44) 复用，受 WAR-42/43/39 阻塞 | E1/E6 单场次、两人、已有空间、两镜、1–2 段、新关键帧、导演意图及 Gate、冻结实际 H3 输入、当轮授权、新 Take、技术与导演评价及用户选择；无 GPU 授权则待生成，未完成。 |
| I4 | [WAR-159](https://linear.app/xiangshushu/issue/WAR-159) 新建，受 I3 阻塞 | E3/E7 日常 Chrome 同场次单镜修订、实际依赖重算、冲突选择、恢复、布局、已有候选比较及用户验收。 |
| 总控 | WAR-94 | 跨任务门槛及证据索引，保持 In Progress，不重复实现。 |

依赖主线 WAR-157 → WAR-158 → WAR-42 → WAR-43 → WAR-44 → WAR-159（WAR-42 也直接为 WAR-44 前置）。WAR-35/32 已 Done；WAR-36/38/151 仍需按实际所选路径核实接口、待证与必要整改，不将历史隔离能力假称生产接入。WAR-41 自动策略改为 WAR-43 关联；WAR-40 分段研究、WAR-54 完整 QC 研究改为 WAR-44 关联：首版不等待完整扩展研究，但实际采用分段时须先验证该路径，实际视频必须做技术/人工 QC，不能免验。既有研究任务状态及原记录保留。WAR-43 Backlog 仍按前置顺序进入必要切片，不强制启动扩展功能。WAR-42 In Progress 保留此前成果，现 I2 受 I1 阻塞；WAR-44 Todo 为待执行。I0/I1/I4 新任务 Todo。

工作方式：Eric，DCR Hotmail；先核验在线与最新版 linear-task-collab/project-docs；项目本地 Markdown/Git 为权威、Linear 仅索引。常规由 ChatGPT 执行，关键独立复核及复杂实现用 Eric Astra High。隔离工作树，未经授权不修改生产服务、不合并、不运行 GPU。每阶段保存真实证据、失败与限制、独立复核，按出口再推进。后续任务的具体技术选择由前序实验证据决定，不提前冻结数据库表/框架/全部 UI 实现。

下一对话：进入 WAR-157 I0；只做协调器选型与模拟测试，不重复设计，不提前开发 I1/I2。
