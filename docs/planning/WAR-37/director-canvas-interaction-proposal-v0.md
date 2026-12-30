# WAR-37｜Director × Canvas 交互与节点映射方案 v0.1（待审阅）

2026-11-17 · Eric · /home/sean/projects/canvas-lab · WAR-37
范围依据：WAR-94 分期路线图；上游 WAR-90 已 Done；WAR-35 仍未冻结；WAR-36 并行；WAR-42 后续正式集成。
**本文为设计候选，不是正式 Schema、已实施 UI、真实 Review 持久化或媒体验证。**

## 1. 目标与边界

在现有无限画布实现专业可读的 Shot 视图、简要 Story Basis 人物/场景/道具上下文、镜头顺序与 Beat/Action/State 连续性导航，以及用户反馈→局部候选→差异→批准/拒绝→恢复的交互设计。

不创建第二套 DirectorPlan/Review、剧本实体数据库或 Canvas graph/asset/job；不在本任务实现 H3 编译、视频生成、正式持久化和审批 Gate；不写入当前真实四镜画布、不修改已批准 B。WAR-36 负责修订的专业语义，WAR-35 负责数据、版本和检查规则，WAR-42 负责工程接口和回归。

## 2. 已核实的 Canvas 能力与风险

| 能力 | 现有源码或证据 | 结论 |
| --- | --- | --- |
| 画布节点与插件注册 | infinite-canvas/web/src/types/canvas.ts、lib/canvas/node-registry.ts、types/canvas-plugin.ts | Text、内建节点存在；自定义 Content/Panel/hidePanel、hasSourceHandle 是可选扩展点；导演卡片插件运行兼容尚未验证 |
| 原生画布关系 | CanvasConnection 只有 id、fromNodeId、toNodeId；lib/canvas/canvas-agent-ops.ts | connect_nodes 可建立一般连线，却没有 Shot 顺序/动作关系类型 |
| 连线被生成功能读取 | components/canvas/canvas-node-generation.ts、lib/canvas/canvas-resource-references.ts | **禁止将 Shot 叙事顺序直接写成原生 CanvasConnection**，可能被误作生成参考输入 |
| 当前持久化模型 | stores/canvas/use-canvas-store.ts | CanvasProject 保存 nodes/connections，localForage 延迟写入；没有 DirectorPlan typed 字段和相应 updateProject patch |
| 正式 Agent 联调 | docs/planning/WAR-90/canonical-display-20261116/README.md | canvas.localhost 四个 Shot 文本节点、读取与选镜已证实；不能据此宣称用户反馈→正式批准可持久化 |
| 已批准 B 的只读审阅 | docs/planning/WAR-90/shot02-minimal-candidate-20261116/README.md | Shot02 R1 为 No-change；不应造出“有实际变化的新 B” |
| DirectorPlan RC3 草案 | docs/planning/WAR-35/director-plan.schema.v0-rc3.json | 可用于设计字段映射，但不可作为已冻结的生产模式 |

注意：现有 Canvas 选区只标记 UI 焦点，不等于批准的 Shot 或 Plan revision。WAR-90 还未验证真实刷新恢复完整审批链。

## 3. 推荐信息架构

**一级（总览）——横向 Shot 序列。** 四镜卡片以主叙事职责为标题、附估计时长/范围、一句观众应得到的可见证据、少量摄影术语及风险提示。镜头号只是标签，稳定引用使用 shotId。按需高亮上一镜、下一镜、跨镜 Action 相位与关键状态接缝。不得为了填满卡片而编造焦距、机位参数或视频预览。

**二级（单镜详情）——右侧专业 Panel。** 固定阅读顺序：
1. 镜头任务（Why）：主要叙事目标、次要目标。
2. 观众证据（What Audience Sees）：需要看见什么、何时、如何避免误读。
3. 表演与动作（Action/Blocking）：动作阶段和跨镜继续/结束，引用共享 Action 身份。
4. 摄影表达（How）：主体、景别、机位/角度、运镜、构图/视觉焦点和简短选择理由；未知字段不虚构默认。
5. 连续性（Continuity）：入态、出态、关键物件/知情/动作完成与相邻镜差异。
6. 风险与验证（Review）：文本、几何代理、媒体、人工观看分开；显示“已证／未证／已失效”依据及版本。
7. 操作：「提出修改」「查看上游来源」「查看证据」，不提供绕过正式 Gate 直接修改批准 Plan 的按钮。

**三级（上下文抽屉）——按需展开。** 从 Story Basis subjects/facts/constraints 显示人物、场景和道具简述/事实来源；可映射已有 Canvas Asset，但没有图像时允许纯文字。仅作为上下文引用，不能变成额外实体库。

顶部固定但简洁地标识「当前批准 Plan revision／候选 revision／来源指纹摘要／Director Intent 方向」，审阅入口为 **A（Intent）** 与 **B（Shot Plan + 风险）** 两处默认人工审阅，Beat/Blocking 按需展开。

### 3.1 Shot02 示例（演示阅读结构）

选中 Shot02：核心责任——观众先认出唯一银钥匙 K，而周仍未看见。观众证据——移文件后钥匙显露，再被蓝夹遮住，K 不移动；动作——后续轻理动作需要与 Shot03 的跨切保持连续；风险——实际可辨时间、眼线遮挡、蓝夹纸叠支撑与最终媒体表现尚未全部证明。可点开 Shot01/Shot03 的切点约束、证据来源。**上述为语义示意，正式视图必须按 WAR-90 当前批准 B 读取，不把旧 WAR-72 镜头号复制为新版本事实。**

## 4. 数据映射：一份权威 Plan，多种可重建 View

| 视图元素 | DirectorPlan 候选来源（WAR-35 RC3） | Canvas 绑定 |
| --- | --- | --- |
| 身份/顺序 | plan.planId、revisionId、shots[].id、shots 数组顺序 | Binding(projectId, planId, shotId) → canvasNodeId；重排/删除画布节点不改变权威 Plan |
| 专业 Shot 卡片 | primaryPurpose、visualDesign、timing、evidenceCriteria | 纯渲染投影，不从文本节点反写 |
| 导演引用 | beatRefs、intentRefs、blockingRefs、visualDesign.subjectRefs | 稳定 ID 解析，引用而不复制上游对象 |
| Action 覆盖 | actionCoverage.actionRef/phaseSpan、共享 plan.actions | 同一 Action 跨镜只发生一次；跨镜展示不增加 Action 副本 |
| 连续性 | shot.boundary、plan.state.deltas、相邻 Shot | 依原 Plan/Delta 派生，不能凭线条创建新的事实状态 |
| 验证与审批 | reviewLedger.checks/risks/decisions/inheritances、revisionControl | Check 方法、结论、适用性与审批决定正交；不得称文字核对为媒体通过 |
| 实体上下文 | plan.storyBasis.subjects/facts/constraints、action participant/objectRefs | 展示摘要与 Source Ref；可选绑定 Asset，不强制创建 Asset |
| 生成依赖 | WAR-52 H3 Projection、WAR-38 后续 Compiler | 与 Director 语义单独分区，仅展示有证据的模型控制能力 |

建议独立的 **Director Relation Overlay（派生视图）**，只读绘制 precedes、coversBeat、actionContinues、boundaryDependsOn 等语义关系。它可以借用 Canvas 的坐标、选择和图层，却**不写入现有 CanvasConnection**。Plan 顺序来自 Plan，不能通过拖拽连线默默改变 Shot Plan。

**节点技术候选：** 第一阶段复用 Text 演示和节点选择；WAR-42 静态/隔离试验评估 display-only 插件节点（Content、Panel、hidePanel，必要时禁止生成连接把手）。插件生命周期、导入导出、Agent 识别和升级兼容性未验证，不提前锁死实施方案。

**持久化原则：** 独立 Director Skill 的 Plan 仍可脱离 Canvas 使用。未来 CanvasProject 只作为集成承载/绑定；批准 Plan/Review 的唯一权威及 CAS 条件由 WAR-35 和 WAR-42 决定。画布投影含 schemaVersion、planId、revisionId、sourceFingerprint、shotId；缓存失效可重建，不生成第二份批准记录。

## 5. 用户交互状态机（方案）

| 动作 | 必须显示与校验 | 边界 |
| --- | --- | --- |
| 浏览 Approved | 当前 Plan Revision/来源、Shot 主要任务与对应证据 | 布局与选镜不创建 Plan revision |
| 提出反馈 | 稳定 shotId、baseRevision、source SHA、requestedScope、自然语言意图 | 错 ID、来源失效、版本错位或目标歧义先拦截 |
| Director 响应 | No-change / 需澄清 / 隔离 Candidate | No-change 不产生可签批的新 Plan，不能为了演示强制改动 |
| 比较候选 | requestedScope 对照 actualChangedPaths；非目标变化、邻镜影响、可继承/失效 Check、待复检风险 | diff 对象是 Base Plan 和 Candidate Plan，不是 Node 文本差异 |
| 审阅/决策 | 无硬冲突才可按 Gate 批准；条件批准需逐项接受开放风险；拒绝保留旧 Approved | 部分接受生成新的候选并再检查，不能简单合并 DOM 文本 |
| 恢复 | 刷新后恢复 Plan Revision、Decision/风险和 Shot Binding；候选过期提示 | Canvas undo ≠ 已批准 Plan 的撤销；需版本化恢复 |

建议 Adapter 的意图操作依次是 selectShot、proposeShotEdit、inspectCandidateDiff、submitReviewDecision、restoreRevision；这些是**新接口提案**，不是声称当前 Canvas Agent MCP 已具备。

## 6. 参数层级：专业镜头语言 ≠ H3 硬控制项

- 导演层可编辑：主要任务、观众判据、主体、景别、机位、构图、运镜、时间估计/切点条件。镜头焦距可作为非强制摄影创作描述；不展示虚假的 H3 焦距旋钮。
- 结构层引用：Beat、Action phase、StateDelta、约束来源；改变事实/知情状态必须触发上游审阅，不能仅在节点文字里改。
- 工程层依赖：批准后才由 WAR-52/WAR-38 投影到 H3 Prompt/Join/生成任务；用户修改镜头不等于自动执行 H3，旧 Take 可能依输入指纹失效。
- 不变项：只调布局/展开/中文术语提示不产生 DirectorPlan 修改，也不失效已有媒体证据。

示例：若建议将 Shot02 改为更近的景别，要重新判断动作因果、钥匙真实可辨性、Shot03 邻接与 Action 相位，而不是一改景别就自动判“已修复”。

## 7. WAR-42 接受测试与回滚门槛（此处仅交接设计）

1. 从批准 B+SHA 导入四镜：Shot ID、顺序、内容、source 指纹准确；没有素材时也可专业阅读。
2. 重建投影不改批准数据；重启/刷新可恢复正确 Plan 版本、风险与绑定。
3. 叙事 overlay 与原生生成连线隔离；显示关系不得改变 generation inputs。
4. 用户确有具体修改请求时可得到 Candidate、actual diff、邻镜影响、复检清单，按 WAR-35 正式 Gate 批准/拒绝，且刷新可复现；拒绝不改变旧批准 B。
5. No-change、错目标、错 source SHA、过期候选、重复提交、部分接受未复检等负例拒绝伪成功。
6. 明确分开规划判据、文本 Check、几何代理、真人媒体与人工观众审阅；不得把旧 Blender 或文本结果冒充最终媒体。
7. 在变更生产代码前备份当前画布/源版本并制定兼容回滚；对原有 graph/asset/job、导入导出和 Agent 选择做回归，不碰正在工作的 WAR-35 分支。

## 8. 已确认的三个设计决定（2026-11-17）

**D1：** 采用「横向 Shot 专业卡片 + 选中镜头右侧详情 + Story Basis 按需抽屉」，不做满屏工程参数表。
**D2：** Shot 顺序、Beat/Action/State 关系采用从 Plan 派生的独立语义 overlay；保留原生 CanvasConnection 的生成语义。
**D3：** 用户反馈先形成隔离候选与实际 Diff，用户再批准/条件批准/拒绝；No-change 不造新版本，正式版本与持久化交 WAR-35/42。

上述三项由用户确认，**只批准设计方向，不代表 WAR-35 typed 契约冻结或 WAR-42 生产实现授权**。静态页面、字段映射及隔离交互检查已交付，见同目录 README.md；本 Issue 后续以用户实际界面审阅与交接收口为准。

## 9. 资料索引

- Linear：WAR-37、WAR-94、WAR-32、WAR-35、WAR-36、WAR-42、WAR-90。
- docs/planning/WAR-74/director-v0-concept-v1.md。
- docs/planning/WAR-35/director-plan-contract-proposal-v0.md §16–17，director-plan.schema.v0-rc3.json，cross-shot-once.example.v0-rc3.json（均非冻结 v0）。
- docs/planning/WAR-90/canonical-display-20261116/README.md；shot02-minimal-candidate-20261116/README.md。
- infinite-canvas/web/src/types/canvas.ts、types/canvas-plugin.ts、lib/canvas/node-registry.ts、lib/canvas/canvas-agent-ops.ts、components/canvas/canvas-node-generation.ts、stores/canvas/use-canvas-store.ts。
