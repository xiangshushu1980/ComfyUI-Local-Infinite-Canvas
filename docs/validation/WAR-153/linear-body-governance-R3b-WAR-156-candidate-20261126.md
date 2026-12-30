## 目标与验收

基于现有 Project Docs Skill + pdocs CLI，让不同结构和规模的项目 Markdown 长期保持有序、去重、权威、易检索和可例行增量维护，不以增强 RAG 为主目标。完成 G1–G5 核心验收、G6 召回协同实测及限制记录；按实际价值决定发布，不把未证收益写成通过。

## 当前状态（2026-11-26）

In Progress。G0 治理设计、System Monitor 局部真实治理及工具缺口研究完成；G1 changes/outline/维护检查点已独立 Ready（ae9a7cf，74/74 回归），G2 精确重复、G3 references/structure 本机验收通过，G3b 90/90。G4a 隔离 Skill 设计完成；G4b 隔离发布冻结 bbf61a4412915a076a2cbd3d19a67d1bee72c9ef，91/91 回归、110/110 manifest、16/16 launcher smoke。解析器依赖取自本机已核验安装制品，非上游 wheel 来源认证。

G4c C0–C5 隔离 System Monitor 真实语料多轮维护本机受控验收通过；验证零变化不写入、知识局部归位、重复与冲突保留、部分确认及失败恢复、独立方法输入。原仓 WIP 与51源文件 SHA 不变，补齐四个直接引用 JSON 后 audit 0 broken。复用 G4b 回归，未重新运行全套。机械成本未证明新版更快，实际 token/端到端收益及真正独立新会话未证；顺序故障注入不等于并发/崩溃测试。

G4d 首次 Astra High 复核于16:46:55启动、16:47:00因 usage limit 退出1，review.md为空；未获独立结论，不宣称 G4 Ready。生产 pdocs 仍为 WAR-154 I4（22e87b149e7b9035e496f66313292dd0f12c2fdf），候选未激活。

## 有效决定与执行边界

CLI 提供确定性证据，Agent 判断语义、时效、权威及组织，Skill 管流程；Markdown/Git 为知识事实依据，Linear 管任务及决定，保留 Hindsight Reflection/正常自动机制。统一 docs 根与一级知识性质分类，专业下层自由组织，旧项目渐进适配，不强制模板；现行知识与历史证据分离，按有效知识增量维护。Git 优先，独立维护检查点仅保存已确认范围、SHA、基线及必要修订信息，不是 Ledger；refresh 不消费治理变化，未决/失败不确认。M1 日常、M2 明确范围例行维护、M3 专题授权，无变化不扫库。近似重复与范围配置待 G5 真实成本证明；不新增知识ID、图谱、语义数据库或专用 history。

Ledger 仅在体系成熟、独有知识与历史证据可追溯、依赖已核查并明确删除范围及授权后，与 WAR-60 协调清理。保护 WIP、原始证据和生产状态，不擅自安装、合并、推送、删除、移动、运行 GPU 或修改 Hindsight/services/hooks。ChatGPT 默认直接推进常规工作，复杂疑难及关键独立复核按需用 Eric Codex；额度不足不阻塞普通工作，不以自审冒充独立复核。

## 下一步与待决

G4d：以当前冻结候选、G0d/G4a 契约、G4b 发布依赖与隔离、G4c C0–C5 证据恢复必要独立复核；检查真实语义、失败恢复、接受状态及成本局限，按 P1/P2/P3 最小整改和 Ready/Not ready 收口。未获 Ready 不提议正式安装；安装仍需用户确认。
G5：System Monitor → Unity Agent Knowledge → Canvas Lab，限定主题/树，至少基线、无有效变化、小增量三轮，保留 WIP/证据、0 新内部断链，衡量成本与质量。
G6：A 目录+任务+本地检索、B A+Hindsight、C 治理后文档+Hindsight，对照正确性、版本、跨知识关联及成本，明确不可控条件。最终复核、发布与 Ledger 前置按 G0d，不重复 G0–G4 已完成工作。

## 资料入口

Eric 项目根 /home/sean/projects/canvas-lab；任务目录 docs/planning/WAR-156/。
- G0a-governance-model-20261125.md（有效用户决定），G0d-minimum-development-and-acceptance-20261125.md（G1–G6 验收与发布边界）。
- G4a-skill-maintenance-design-20261126.md、G4b-isolated-release-20261126.md（当前候选契约及发布证据）。
- G4c-closure-20261126.md（当前阶段权威收口及 C0–C5 入口），SHA256 f26b86e687dac6ba93fe40f69672ca8435349437a6b9780e01f43deb188a1853；G4d-review-astra-qSBRv1/（原中断日志，非审阅结论）。
- 冻结工作树 /home/sean/projects/project-docs-cli-worktrees/war-156-governance；候选 /home/sean/projects/project-docs-cli-candidates/war-156-g4b-20261126/releases/bbf61a4412915a076a2cbd3d19a67d1bee72c9ef；实验根 /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126。
- G5 项目根 /home/sean/projects/system-monitor-shushu、/home/sean/projects/unity-agent-knowledge、/home/sean/projects/canvas-lab。G0–G3 历史报告同任务目录按需展开；完整原 Issue 快照 docs/validation/WAR-153/linear-body-governance-R3b-WAR-156-before-20261126.json（历史追溯，非当前指令）。
