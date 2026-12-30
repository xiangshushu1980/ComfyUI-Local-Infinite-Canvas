# WAR-37｜ViMax Web × Toonflow-app 交互参考审计 v0.1

日期：2026-11-17　机器：Eric　任务：WAR-37（参考设计补充，不扩展 WAR-66/61 验收）
状态：**首轮源码＋官方截图只读审计完成；设计建议待用户审阅；WAR-37 D1–D3 不变。**

## 0. 执行边界、来源版本和证明等级

### 研究范围

观察用户如何从 Agent 会话定位 Shot、查看结构化导演信息、区分内容关系与生成依赖，以及如何处理局部修订、验证及产物预览。目标是对照既有 WAR-37 静态原型，不重做三套导演知识的完整理论审计，也不实施正式 Canvas 集成。

使用 GitHub 文件连接器逐份读取公开上游源码、官方 README、官方操作手册和仓库维护者提交的截图；Eric 的 /tmp 只读下载和目视检查 Toonflow 三张官方截图。没有启动 ViMax / Toonflow 的完整 Web+Agent、没有登录实际项目、调用付费模型或执行图像/视频/GPU，也没有运行其端到端浏览器交互。**代码说明已实现的机制和预计行为；截图证明特定版本曾呈现该布局，不代替现场操作或可靠性回归。**

上游 HEAD（Eric 运行 git ls-remote read-only，2026-11-17）：

| 源 | 精确 HEAD | 用途 |
| --- | --- | --- |
| ViMax | fd4b72e7731be6e5f88486206d25ea59849b0285 | 新 Web Workspace、结构化产物与 Agent 事件 |
| Toonflow-app | 6086cdffceb704a632eca143dd16cd461a78cdac | **当前主仓库**：Canvas / Agent / 节点交互 |
| Toonflow-web | f270e0352b0148ddb3983357ce3e289cda7d7aa1 | **已归档的旧独立前端**；其 README 指向 Toonflow-app/apps/web |

以上为远端仓库 HEAD，不代表本轮实际运行的应用版本。下表涉及具体源码的对象另记录 Git blob SHA，可独立检查变动。

### 官方截图

- [Toonflow 当前画布和右侧 Agent（canvasDark.png）](https://github.com/HBAI-Ltd/Toonflow-app/blob/6086cdffceb704a632eca143dd16cd461a78cdac/docs/images/screenshots/canvasDark.png)：1920 附近宽屏，左侧正文/资产与真实引用线、中央节点群组、右侧常驻 Agent；画布与聊天并行，图上边呈现的是物料依赖，并无专门 Shot 语义线证明。
- [资产画布（assetCanvas.png）](https://github.com/HBAI-Ltd/Toonflow-app/blob/6086cdffceb704a632eca143dd16cd461a78cdac/docs/images/screenshots/assetCanvas.png)：人物三视图、场景、道具图作为素材节点，画布连接关系复杂；说明轻量 Story Basis 引用不宜机械复制成海量生成资产。
- [3D 导演台（directorStudio.png）](https://github.com/HBAI-Ltd/Toonflow-app/blob/6086cdffceb704a632eca143dd16cd461a78cdac/docs/images/screenshots/directorStudio.png)：独立 3D 场景弹层、低模人物、方案列表、时间轴、关键帧和视角工具；与全局画布/聊天分层，不是每张 Shot 卡展开完整 3D 编辑器。

目视检查时保留在 Eric /tmp，**图片不作为工程源文件入库**。下载到临时目录后的 SHA-256：

| 文件 | SHA-256 |
| --- | --- |
| canvasDark.png | ccd896db3d5c82c6a56b2ac6038b8dacfb10436141a2cb909697cd121e825682 |
| assetCanvas.png | aab46ae5ba7a049298f7fc049778bddd4efa1acb9399259d3495a8eb |
| directorStudio.png | 96d3d991f062882dcbce469540fccf7f601ca8a65518b797a9d1d5c0cf8e23f3 |

## 1. ViMax Web：Agent–UI 分工及结构化产物

### 1.1 源码支持的具体机制

| 关注点 | 官方实现 | 对 WAR-37 的启示与界限 |
| --- | --- | --- |
| Agent Loop 不是前端工作流 | [web/README.md](https://github.com/HKUDS/ViMax/blob/fd4b72e7731be6e5f88486206d25ea59849b0285/web/README.md) blob dd3184feb849a42c7e99b7f2fae64996d395bbc8 明确 Web 复用 Agent JSONL；[web/server.mjs](https://github.com/HKUDS/ViMax/blob/fd4b72e7731be6e5f88486206d25ea59849b0285/web/server.mjs) 启动独立 Python Agent 子进程 | UI 显示／导航，不得将导演专业决策伪装成页面内业务逻辑 |
| Agent 活动可观察 | [web/src/events.ts](https://github.com/HKUDS/ViMax/blob/fd4b72e7731be6e5f88486206d25ea59849b0285/web/src/events.ts) 把 token、tool_start、tool_progress、tool_result、done、error 写入聊天状态；[web/src/api.ts](https://github.com/HKUDS/ViMax/blob/fd4b72e7731be6e5f88486206d25ea59849b0285/web/src/api.ts) 使用 EventSource/SSE | 展示“分析中／生成候选中／检查中／完成／失败”，但**工具成功≠候选批准≠媒体验收** |
| 结构化数据变为专业阅读 | [web/src/artifactPresentation.ts](https://github.com/HKUDS/ViMax/blob/fd4b72e7731be6e5f88486206d25ea59849b0285/web/src/artifactPresentation.ts) blob 6510f5a6ca66d4d5c9fbbd75185b963a4b823009，显式将 ff_desc、lf_desc、motion_desc、cam_idx、visual_desc 命名为专业可读字段；[ArtifactViews.tsx](https://github.com/HKUDS/ViMax/blob/fd4b72e7731be6e5f88486206d25ea59849b0285/web/src/ArtifactViews.tsx) blob f93a1e069b33e5fd3bda38e877223169bf0b9d1f 递归阅读记录 | 从格式化 JSON 升级到“稳定术语、分层展开”的只读视图；不要从字段名字自动推断摄影决策正确 |
| 文档与关联图像/视频 | ArtifactViews 按产物目录、shot/scene path 将图片与 JSON 并排浏览，点击可预览 | 后续可为单 Shot 呈现真实媒体 / Shot 证据；必须保留 Source、Shot、Take 的明确绑定，不能仅凭同名文件夹猜 |
| Storyboard 小面板＋阶段检查 | StoryboardPanel 从 storyboard.json 提取描述，支持上一镜/下一镜，显示 Storyboards、Shot descriptions、Camera plans、Keyframes、Clips、Final video 检查点 | 借鉴“分阶段状态小条＋前后镜切换”；**源码 readiness 由 artifact 文件数量推导，并不是观众证据、动作连续性或正式 Review Gate** |
| 会话及项目 | [web/src/App.tsx](https://github.com/HKUDS/ViMax/blob/fd4b72e7731be6e5f88486206d25ea59849b0285/web/src/App.tsx) 管理 projects/session、聊天、artifact、配置视图 | 会话 UI 可独立于画布，但 Plan revision 与 Session ID 是不同标识，不得相互替代 |

### 1.2 不应直接继承的假设

- ViMax Web 没有证明用户可在真实无限画布上对专业 Shot 进行节点式局部编辑，也没有证明具备 WAR-35 的 typed Candidate/CAS/Decision、Review 风险继承和拒绝恢复。
- ViMax 的“Ready to render”由文件数/命名及阶段字段计算，不能代替 WAR-35 的 professional Check 结果或 H3 生成许可。
- ViMax FF/Motion/LF、Camera Tree 属于镜头执行/参考继承机制，**不是** Director Skill Intent→Beat→Blocking→Shot 的完整方法；复用 WAR-66/WAR-89 旧结论。

## 2. Toonflow-app：画布与 Agent 的桥接

### 2.1 旧前端已归档，新源码为准

[Toonflow-web README](https://github.com/HBAI-Ltd/Toonflow-web/blob/f270e0352b0148ddb3983357ce3e289cda7d7aa1/README.md)（blob 2473c23f2921659851d61b0d6cbd293e61fd836f）明确：仓库已归档，不再维护；完整前后端及桌面统一迁至 Toonflow-app monorepo。因此只把旧前端当历史背景，不根据旧版 “Storyboard 画布” 的文字宣传断言当前已实现相同可编辑数据契约。

### 2.2 实际源码支持的设计

| 关注点 | 官方证据 | 对 WAR-37 的意义 |
| --- | --- | --- |
| **从 Agent 结果直达节点** | [packages/tools/canvas/src/nodeFocusCard.vue](https://github.com/HBAI-Ltd/Toonflow-app/blob/6086cdffceb704a632eca143dd16cd461a78cdac/packages/tools/canvas/src/nodeFocusCard.vue) blob c51b91ae1661ac19c3620ef972bff41b68b81da3 解析工具返回的节点 ID，显示“聚焦节点”按钮；点击时 activateCanvasPanel → fitCanvas(nodeId) → selectNodes(nodeId) | **优先借鉴**：聊天中点“Shot02”即可跳到真实对应节点/侧栏，避免用户自己在画布上寻找 |
| Tool 输出可附交互组件 | [apps/web/src/components/agent/toolMessage.vue](https://github.com/HBAI-Ltd/Toonflow-app/blob/6086cdffceb704a632eca143dd16cd461a78cdac/apps/web/src/components/agent/toolMessage.vue) blob 1f955458ad6ced78d17ec5290f4dfee43bde7784 调用 loadToolComponent，缺失时退回文本 | Chat 工具结果不必只是一大段自然语言，可有少量专业可操作卡片；勿把“按钮可点”误作后台实际审批 |
| Agent 操作须先查 ID、再局部读写、再回读 | [packages/skills/canvas/SKILL.md](https://github.com/HBAI-Ltd/Toonflow-app/blob/6086cdffceb704a632eca143dd16cd461a78cdac/packages/skills/canvas/SKILL.md) blob eb158df42a2ffae4a6470f6506e0ada9e8b27ac5；[canvasQueries.ts](https://github.com/HBAI-Ltd/Toonflow-app/blob/6086cdffceb704a632eca143dd16cd461a78cdac/apps/web/src/pages/workspace/panels/canvas/canvasQueries.ts) blob cfcdade9603bf457bc980ab043f9c082a8745b79：getCanvas / findCanvasNodes / getCanvasNodes / getCanvasEdges / getNodeTools，字段投影、分页/截断与防错画布校验 | Canonical shotId、canvasNodeId、planRev、sourceSHA 四者分开；有确定 ID 时按 ID 读，不把选择状态或昵称当权威 |
| 节点执行函数独立发现与校验 | [packages/tools/canvas/src/index.ts](https://github.com/HBAI-Ltd/Toonflow-app/blob/6086cdffceb704a632eca143dd16cd461a78cdac/packages/tools/canvas/src/index.ts) blob b8794005f3d5edb094090fc40c8620171abbba7c：Canvas 工具统一校验参数并串行调用；节点函数需通过 getNodeTools 实际发现 | WAR-42 正式接入应基于实际 Canvas Agent API / Plugin 能力而非 UI 假设 |
| **真正素材依赖与规划顺序分开** | [packages/skills/canvas/references/videoProduction.md](https://github.com/HBAI-Ltd/Toonflow-app/blob/6086cdffceb704a632eca143dd16cd461a78cdac/packages/skills/canvas/references/videoProduction.md) blob 544f95c9060ea44ffc45a8613964277d9b2026bc：剧本和镜头表在文本节点；一个多镜片段可映射一个视频节点；节点边只表示真实素材生成输入；时间先后不自动接线 | **再次支持 D2**：Shot→Shot 逻辑关系应与 Canvas 生成边隔离；不应把四个 Shot 的序列强塞进现有 connection |
| 阶段性明确确认 | 同一 videoProduction：剧本→资产→片段提示词→小样→批量，各阶段展示成果并等待真实用户继续；费用与模型请求另授权 | 借鉴用户停点，但不能把它直接等同于 WAR-35 版本化审批和身份验证 |
| 3D 导演台是独立节点 | [packages/nodes/director3dNode/readme.md](https://github.com/HBAI-Ltd/Toonflow-app/blob/6086cdffceb704a632eca143dd16cd461a78cdac/packages/nodes/director3dNode/readme.md) blob 4ff48b3a2cb0ab0bc93aaf8015cdce4275cbc461；独立 sceneEditor 与低模人物、取景、时间轴、关键帧、导出 | 借鉴“文本计划 → 可选视觉预演 → 返回画布产物”，不把 3D 编辑器强制嵌入每张 Shot 卡 |

### 2.3 重要的分层细节：3D 导演台不是正式 DirectorPlan 审批器

其 [agentPrompt.ts](https://github.com/HBAI-Ltd/Toonflow-app/blob/6086cdffceb704a632eca143dd16cd461a78cdac/packages/nodes/director3dNode/src/agentPrompt.ts) blob 98ef5733ffbf53e58c139ba144123c25526e4d66 明确：选定旧方案先克隆草稿，基于 objectId / joint / path 定位局部修改，工具检查 valid 后保存新方案；文档称失败/取消不会提交草稿。这个“只改目标、草稿隔离、校验后追加”的**实现方式很值得参考**。但它运行在 3D 节点内部的私有模型工具，不是完整叙事 DirectorPlan 的跨阶段 typed CAS/Review Gate，也未做独立实际运行验证。

已验证的专业方法研究不因此改变：WAR-66 ViMax Camera Tree 与 WAR-61 Toonflow 导演流程已有各自范围；本轮是**新交互层**，不追溯修改历史验收。

## 3. 对照 WAR-37 v0.1 静态原型

现有原型：docs/planning/WAR-37/shot-panel-prototype.html、prototype-data.js、field-mapping-verification.report.json；本轮只读，原有 D1–D3 已确认。

| 当前设计/已见缺口 | 参考证据 | 研究建议 | 是否改变 D1–D3 |
| --- | --- | --- | --- |
| D1 纵向专业长段落和四镜卡可用，但 card 摘要依赖长文本截断，真正“一眼看懂导演意图”证据不足 | ViMax 的 FIELD_LABELS / StructuredDocument 清晰映射 | **N1**：卡片固定一行 Why、一行观众可见证据、摄影摘要、跨镜状态/风险；长段落仅详情展开；缺 typed 依据时显示“试点文本／未证” | 不变，提升表达 |
| Story Basis 在宽屏当前为常驻左栏，中小屏直接隐藏，与最初 D1“按需抽屉”不完全一致 | Toonflow 官方 Canvas 截图中素材与对话分别管理 | **N2**：做可收合的 Subject/Fact Drawer；轻量文本摘要先于正式资产，移动端同样可打开 | 不变，补齐 D1 |
| 原型 Shot 关系是可点击列表；试点“轻理”仅文本注释，不能自动认作专业跨镜证据 | Toonflow 的生成连线规则与 ViMax 相位/产物关系 | **N3**：显式区分 order、shared Action、state seam、media reference 四种语义；前三类独立 overlay，后者才可建立 Canvas 实际数据边；每条显示 source/typed/text-only/unknown | 不变，落实 D2 |
| 用户看完 Agent 回复仍需在画布内自行找 Shot | Toonflow nodeFocusCard 真实源码 | **N4（最优先新增）**：Agent 回复中的 Shot 引用提供“定位此镜头”操作：校验项目+Plan rev+shotId→绑定节点→fit/scroll/select→侧栏同步；绑定陈旧时只读报错不改错目标 | 不变，补齐交互桥 |
| 原型能演示 Diff/No-change，但仅是静态模拟；没有 actor、baseRev、actual diff 和正式 Gate | ViMax Agent SSE 活动；Toonflow 私有 3D 草稿/验证机制 | **N5**：在正式产品上将 Agent Activity、Candidate、Check、human Decision、Canvas projection 的状态明确分隔；候选/历史 Diff 默认只读；审批只能通过 WAR-35 已确认链路 | 不变，落实 D3 |
| 用户未来希望查看媒体与空间预演，但现有 v0 无图 | ViMax Storyboard 产物+Readiness、Toonflow 3D 导演台 | **N6（后置）**：按需弹出媒体与 3D proxy 预演，区分规划文字检查、低模几何、真正视频与观看验收；不添加为 WAR-37 当前硬验收 | 不变，交 WAR-42/后续 |

### 最低界面阅读序列（建议）

1. **Shot 计划层（一级）**：按镜头顺序浏览任务/观众证据/专业摄影摘要/风险；未知处显示未知。
2. **对话与导航（横切）**：Agent 结论指向 Shot02 → 用户点击引用 → 对应 Canvas Shot 聚焦且详情同步；需要可回到原对话。
3. **单镜详情层（二级）**：Why、Audience Evidence、Action/Blocking、Visual Design、相邻 State Seam、Review 的根据与版本；按需开 Story Basis。
4. **改稿层（三层）**：自然语言反馈与对象 identity 绑定 → Agent/Runtime 提案、实际改变路径及邻镜影响 → 人工明确选择接受/退回/拒绝；No-change 保持现行版。
5. **可选验证层（后续）**：代理几何、参考图、H3 媒体显示、不同取景/Take 的审阅与状态；**媒体生成/付款需另行确认**。

### 哪些内容不应直接照搬

- ViMax 的 artifact 数量绿灯不等于“导演计划已通过专业审阅”；不得升级为正式 Review Gate。
- Toonflow 的素材边不等于导演时序边。我们已有 CanvasConnection 生成语义风险，依旧保留 D2。
- Toonflow 3D 导演台只验证了现有文档/源码和官方示例截图，不证明其 AI 生成几何精准、动作正确或已经通过 WAR-72 的具体场景要求。
- 不应照搬 Toonflow 全量实体系统、插件市场、复杂资产节点，当前阶段保持轻量 Story Basis 和 H3 直出路线。
- 许可**按实际文件核验而非只看徽章**：旧 Toonflow-web README 图标标示 AGPL，但仓库 LICENSE 实际为 Apache-2.0（blob 5bdde5a8a28ccb936a538a0746bbee59feb23e4c），两处存在冲突；新 Toonflow-app LICENSE 是 MIT（blob dd6492ccf3ecc63016d608be3210a5cb599d8f94），ViMax LICENSE 是 MIT（blob b77bf2ab726c6e7cb5a81a9d3b7dc38266ebfd3d）。本轮只学习设计方法、未复制代码；如计划移植任何源码，须进一步确认具体文件/依赖及上游许可情况。

## 4. 最小后续验收与任务归属

**本轮只读研究验收**（已完成）：
- [x] 核对上游最新仓库来源、主次版本。
- [x] ViMax Agent/Artifact/Storyboard/Readiness 阅读链路源码。
- [x] Toonflow Agent 工具结果→画布聚焦、画布查询/写入、真实素材边规则。
- [x] 对 Toonflow 三张仓库官方 UI 截图进行目视分区审阅，含 3D 导演台。
- [x] 与 WAR-37 已确认 D1–D3 和当前原型逐项对照；提出 N1–N6 不代替用户确认。
- [x] 识别没有现场实际运行、没有正式 Gate 和媒体实测的边界。

**WAR-37 后续设计审阅**：优先让用户评审 N4（Chat→Shot 定位）、N1（专业卡简化）和 N2（上下文抽屉）；N3/N5 是原有 D2/D3 具体化。仅在用户同意后更新静态原型，避免同步中其他任务受到影响。

**WAR-42 正式集成**：选择显示扩展点和 Panel 绑定方案、验证真 Canvas Agent 选区/重载、实现正式 review 决策/冲突错误处理；WAR-35 未可用前不声称产品级审批成功。

**未来独立视觉验证**：3D 代理与 H3 可根据用户后续授权单独确定与既有 Blender/WAR-72 的关系。现在只记录发现，不创立额外任务或运行 GPU。

### 可靠性与来源概括

源码和文档验证的是**有实现/规定**；官方截图验证的是**官方展示实例**；这里没有完整安装运行两个应用，因此不存在本轮独立实测“对话→定位→修订→保存”的端到端证据。建议必须再经 Canvas Lab 自身 WAR-42 测试确认实际交互。

## 5. 资料入口（不重复权威正文）

- 本文为 WAR-37 **参考交互研究的唯一详细正文**；设计契约原文仍为 director-canvas-interaction-proposal-v0.md，用户确认过的 D1–D3 不在本研究中修改。
- 原 WAR-66 视频机制证据：docs/validation/WAR-66/README.md。
- 原 WAR-61 Toonflow 文本导演研究：Linear WAR-61 索引。
- WAR-37 已有静态原型和映射：docs/planning/WAR-37/README.md。
- 两个上游 HEAD SHA 和具体 Git blob SHA 如本文，不依赖动态网页截图猜测 UI。
