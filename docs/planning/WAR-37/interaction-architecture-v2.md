# WAR-37｜《错过的钥匙》专业交互信息架构 v2

2026-11-17 · Eric · 原型：shot-panel-prototype-v2.html
性质：隔离交互原型，不写入正式 Canvas、不修改 WAR-35 Schema、不编辑 WAR-90 的批准 R2。

## 0. D1–D3 保持原状

- **D1**：横向 Shot 专业卡片＋右侧详情＋Story Basis 收合抽屉；本轮增设 Beat 导航，不改变这一决定。
- **D2**：Shot 顺序、Beat/Action/State 只作派生语义 Overlay；不写 CanvasConnection、不用作生成输入。
- **D3**：用户修改须经稳定身份/来源/版本核对→隔离 Candidate→actual Diff→邻镜/风险复检→正式 Gate。No-change 不创建 revision。本原型没有正式批准/拒绝与持久化。

## 1. 页面最小分区

~~~
┌─ 来源等级与警示 ──────────────────────────────────────┐
│ Beat 总览       Shot 横向总览              专业详情    │
│ A (01/02)     01: Why/Evidence/Camera/Seam  Why       │
│ B (03)        02: Why/Evidence/Camera/Seam  Audience  │
│ C (04)        03: Why/Evidence/Camera/Seam  Action    │
│               04: Why/Evidence/Camera/Seam  Camera    │
│                叙事 Overlay（只读）         Continuity│
│                Agent 消息 [定位 Shot]  →    Review    │
│ Story Basis（抽屉）                        Source    │
└───────────────────────────────────────────────────────┘
~~~

阅读顺序：用户先看故事发生的节奏，再迅速抓住各 Shot 的观众交付与摄影视角，最后在局部详情判断真实动作、连续性和风险；Agent 分析直接将用户带到相应 Shot。页面宽度缩小时 Shot 可横向滚动，Beat 与详情正常重排。

## 2. Beat 总览：仅 R2 文本的“演示分组”

真实 R2 四镜视图的 beatRefs 全为空；不能创造正式 Beat 身份。

| 仅 UI 内部代号 | 文本显示 | Shot 覆盖 | 理由 |
| --- | --- | --- | --- |
| DEMO-BEAT-A | 建立寻找与观众先知 | Shot01 + Shot02 | 提出寻找，观众先看到再看到 K 被遮 |
| DEMO-BEAT-B | 疑问打断与发现 | Shot03 | 同一次轻理被问句打断，林揭夹发现 |
| DEMO-BEAT-C | 交付与离开 | Shot04 | 唯一钥匙从桌面转移到周手，周离开 |

**Beat ≠ Shot**，不强行一对一；演示 Beat 不是 R2 正式产物，不回写成 beatRefs。正式 typed 数据可用时应替换为真实 Beat ID 及有效关联证据，不能从当前演示 ID 推断源身份。

## 3. Shot 卡最小字段（信息预算）

| 层级 | 字段 | 规则 |
| --- | --- | --- |
| 卡顶 | Shot01–04 + 简短标题 | shotId 来自 WAR-90 Pilot R2 的真实投影 |
| 1 | Why（镜头为什么存在） | 演示 UI 摘要；专业详情可查完整 R2 purpose |
| 2 | Audience（观众必须看见什么） | 演示摘要；完整 R2 evidence 原文可展开 |
| 3 | Camera（摄影短语） | 只压缩已有描述，景别与站位不凭空补焦距 |
| 4 | Seam（切点/连续性风险） | 来源 R2 boundary 的展示注释；不能宣称专业 Check 通过 |
| 缺证不填 | 时长、分镜画面、焦距、真实 Action phase、媒体通过状态 | 不造事实、不生成图或 Animatic |

右侧详情顺序：Why→Audience→Action/Blocking→Camera/Visual Design→Continuity→Review；Source/Binding 为独立标签。R2 文本很长，因此默认简要解释，展开才看**从 prototype-data.js 提取的原始内容**。卡片固定文案只属于 viewer 的 editorial summary，不是新的 DirectorPlan 字段。

## 4. Agent→Shot 定位：拟议绑定与失败保护

对话返回的目标引用建议含 projectKey、planRevision、sourceSHA、shotId；显示层的 Binding 可再解析 canvasNodeId。正式字段名称最终须按 WAR-35/42 的适用规范决定，**此处只是 API 设计草图**。

- 校验项目身份 → revision 未过期 → sourceSHA 相符 → shotId 属于当前 Plan → Binding 指向当前 CanvasProject 的有效节点。
- 成功：Canvas 面板激活→fit/scroll→select→右侧详情与 Beat 同步→可返回 Agent 消息。Toonflow 的 nodeFocusCard 是外部实现参考，不意味着 Canvas Lab 已拥有这一能力。
- 失败：显示原因；保持当前选中镜头、正式 Plan 和节点不变。不允许仅依 Shot02 文案或序号猜节点、不能自动修改 Plan。
- 本地模拟：projectKey = WAR37-DEMO-ONLY，canvasNodeId = demo-node:ShotXX，使用 R2 的原 revision 与 SHA 作校验。滚动、选卡、详情是浏览器内 DOM 效果，**并非真 Canvas fitCanvas/selectNodes**。
- 正例：定位 Shot02/Shot03。负例：过期 revision、陈旧绑定，另外 project/source/shot 错误同样必须拒绝。

## 5. 独立关系层的来源等级

顺序关系来自 R2 四镜显示顺序。Shot02→03 的同一次右手轻理由 Pilot 原文支持，只有“文本相位描述”这一证据等级，不具备真实 typed actionRef、StateDelta、几何/视频验证。演示 Beat grouping 只存在 UI 内存。上述内容都不是 CanvasConnection，不应触发生成依赖。

## 6. Review 与未来改稿交互

v2 展示文本已核与媒体未证，点击“查看候选门槛”只展示未来合法流程，点击 No-change 只展示不生成新版本的规则；不伪造 actualChangedPaths、Approval、媒体结论。v1 的历史 R2 Diff 模拟入口保留但明确为历史试点。

计划状态/决策将来的唯一来源仍是 WAR-35 reviewLedger / revisionControl 及 WAR-42 实施中的合法绑定；Canvas 选区 ≠ Review decision，UI 内存的演示 Beat ≠ Plan Beat。

## 7. 镜头仓库概念、白模后置

折叠说明 3 个 motif：观众先知、动作中切、归属转移。它们作为供 Agent 查询的专业经验线索，可记录适用条件、反例和来源；不建可替换镜头模板或素材仓库，不修改 Schema。白模/Animatic/真实媒体验证保留后续入口，不作为 WAR-37 当前验收条件。

## 8. 运行、验收和交接

- 在 Eric 本机浏览器打开 docs/planning/WAR-37/shot-panel-prototype-v2.html；相邻 prototype-data.js 必须存在。
- 测试 Beat A/B/C 导航、四卡点选、原文展开、Story Basis 收合、Agent 聚焦 Shot02/03、revision 过期与 stale binding 被拒、Review No-change。
- 既有 fixture 的来源 SHA 与映射验证仍通过 build_view_fixture.py 的 30/30 检查及 verify_static_ui.cjs 的 14/14 检查；v2 应另做其独立行为测试与真实浏览器载入烟测。
- 不声明测试通过，除非现场实际运行并保存证据；界面阅读/专业术语仍需用户审阅。
- WAR-42 真集成前必须检验真实 Node Binding、原生生成边隔离、刷新恢复、CAS/Gate、错误重试与回滚。
- 参考论据见 professional-ui-reference-study-v2-20261117.md；ViMax/Toonflow 见 reference-web-interaction-audit-20261117.md。原 v1 及证据保持不变。
