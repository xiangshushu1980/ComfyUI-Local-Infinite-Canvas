# WAR-37｜Canvas 原生导演交互与历史静态原型（2026-11-17）

## 最新设计入口（2026-11-25）

[D0 设计收口与 I0–I4 实施交接](d0-implementation-handoff-20261125.md)：设计 Ready；WAR-157（I0）、WAR-158（I1）、WAR-42（I2）、WAR-43（Take）、WAR-44（I3）、WAR-159（I4）；下一步 WAR-157，未启动实施。

[D0-R1 Astra High 定向复核报告（2026-11-25）](d0-r1-independent-review-astra-20261125.md)：Ready，P1 4/4 Closed，P2-1 关闭，其余 P2 归实施阶段，P3 标注通过；无新增必须整改项。D0 设计复核结束，I0–I4 与 Linear 拆分已完成，见上方交接；尚未启动实施或 GPU。

[D0-R1 最小工程判定契约（2026-11-25）](d0-r1-minimal-engineering-contract-20261125.md)：P1 四项设计补充、I0 同契约对照和 I0–I4 交接草案；Astra High 定向复核已通过（见上方最终报告），设计 Ready；实施计划及任务拆分见上方交接。

[D0 Astra High 独立设计复核（2026-11-25）](d0-independent-design-review-astra-20261125.md)：Not ready，4 项 P1、6 项 P2、1 项 P3。此为初审历史结果，四项 P1 已由 D0-R1 定向复核关闭；不重开 Q1–Q40，不启动实施。以下旧原型与旧停点仅作历史证据。

[Canvas-first 导演工作台 Q1–Q25 决策](canvas-first-design-decisions-20261125.md)：本轮已确认产品方向，技术架构方向已确认，见下方技术审计。以下原型与实测记录保留为历史证据；与新决策冲突的产品假设以新文档为准。尚未修改实现。

[技术架构审计与逐项问答 Q26–Q40](technical-architecture-audit-20261125.md) — Q1–Q40 产品及架构方向已确认；最新设计收口节含 D0/I0–I4 实施草案、复用边界、E1–E7 验收矩阵与独立复核要求。独立设计复核已完成，结论及下一步见上方 D0 报告；尚未实施。历史候选以最后一次用户明确确认覆盖。

## 最新默认环境｜日常 Chrome + Canvas Agent（2026-11-17 用户确认）

用户明确否定额外 Chrome Profile：直接在日常 Chrome 的同一个 `canvas.localhost` 环境中测试，必要时创建/删除测试画布即可。**已实际完成**：在日常 Chrome 内新建 `BjDW-xgNb_3E5WpH1QZj3`（默认名“无限画布 2”）；Agent 直接创建 Beat 总览 + 4 Shot + Story Basis 六个原生节点，精准选中 Shot02；普通 Chrome 浏览器内确认插件已启用、专业卡片真实渲染，刷新后仍正常。原有项目 `2FwEbySI5PYe7d6BL4pES` 不受影响，未调用生成/正式 Gate。

**直接打开**：`http://canvas.localhost/canvas/BjDW-xgNb_3E5WpH1QZj3`，使用日常 Chrome 即可，不再切换浏览器。研究/部署证据见 `normal-chrome-unified-environment-20261117.md`、`canvas-normal-chrome-install-report-20261117.json`。**不要重跑**创建脚本对已有画布重复创建节点。

旧“独立 Windows Chrome 审阅项目”仅为历史验证，入口不再推荐：

## 已实际安装并打开 Windows Chrome Canvas 项目（2026-11-17）

**历史记录，现已停用**：Eric Windows 曾打开并保持运行独立的「WAR-37 · Director × Canvas · 专业镜头审阅」Chrome 窗口，项目 ID `_dGusCaX_2zwHK0GxVquG`，浏览器地址 `http://canvas.localhost/canvas/_dGusCaX_2zwHK0GxVquG`。插件在**这个 Windows Chrome profile 中已安装启用**；真实 Canvas Agent 通过 `canvas_apply_ops` 创建 1 Beat + 4 Shot + 1 Story Basis 共 6 原生节点，`connections=[]`，选中 Shot02 成功；刷新后四 Shot/Beat 能恢复。后续检查 Agent 连线仍为 `clients=1,hasCanvas=true`。窗口已激活到前台。**Chrome 浏览器不同 profile 的 IndexedDB 不共享项目**，不要在日常 Chrome profile 打开上述项目 ID 并假定能访问；直接查看新弹出的专用审阅窗口。

实机运行细节及身份/持久化说明：`canvas-installed-live-review-20261117.md`；Agent 运行报告：`canvas-installed-live-review-20261117.json`；可重放执行脚本：`open_live_canvas_review.py`（仅在满足原先安全前置条件的全新专用项目运行，已有项目时禁止盲目重跑）。没有修改用户旧画布、DirectorPlan Schema 或生产核心代码，依然没有正式 Review Gate。

## 当前默认入口｜Canvas 原生插件预览（2026-11-17 纠偏）

用户明确要求 **Canvas 及 Agent 内工作**，不采用独立 HTML 作为最终体验。因此当前主入口改为真实 Canvas 原生插件，而下面的 v1/v2 HTML 保留作 UI 字段/交互架构参考。

- **插件与设计**：canvas-native-preview-v2.md（完整步骤、边界、技术判断）；war37-canvas-plugin-preview.js（由 build_canvas_plugin.py 按 R2 投影生成）；war37-canvas-plugin-template.js（唯一模板）；verify_canvas_native_preview.py（真实 Canvas Agent / 浏览器测试）。
- **Windows 使用入口**：http://canvas.localhost/canvas 。在新建的测试画布中进入 Canvas 插件管理，以 URL 安装 http://canvas.localhost/plugins/war37-director-preview.js ，创建“导演 · Beat 总览”节点并点击生成四个 Shot 专业节点和 Story Basis。该插件通过 web/public/plugins 的 **可移除相对符号链接** 提供，未加入插件自动发现 index，用户必须主动安装；不修改现有生产源文件或默认插件配置。
- **真实测试**：隔离临时 Chromium 的实际 Canvas / Agent tool API **17/17 PASS**。六个原生节点、真实 Shot02/03 选中、Canvas 专业详情 Panel、严格无 CanvasConnection，报告 canvas-native-preview-smoke.report.json；测试后临时浏览器 profile 删除。**没有改动用户实际画布**。
- **尚缺**：真实用户浏览器中安装/审美评审、Agent 消息里一键定位按钮、固定右侧 Director Panel、正式 WAR-35 Candidate/Diff/Gate 和刷新恢复。这些归 WAR-42；当前只是证明 Canvas-first 方式可运行。
- D1–D3 不变，镜头仓库仅三个 motif 概念，白模/Animatic 仍后置。

## 本轮决定与执行边界

用户确认 D1、D2、D3：

1. 横向专业 Shot 卡片 + 选中镜头右侧详情 + 轻量 Story Basis 上下文。
2. Shot 顺序、Beat/Action/状态关系作为独立语义 overlay，不写入 Canvas 原生 CanvasConnection。
3. 反馈先形成隔离候选与实际 Diff，再经正式 Gate 审阅；No-change 不造新版本。

本轮仅新增本目录的研究与演示文件，不修改 infinite-canvas/、服务、Canvas Agent、DirectorPlan Schema、批准 B 或当前 Canvas UI。**原型不是生产审批 UI，不具备正式 WAR-35 Decision/CAS，也没有 H3/媒体生成。**

## 文件

| 文件 | 作用 |
| --- | --- |
| director-canvas-interaction-proposal-v0.md | 设计权威正文，D1–D3、字段映射、依赖、风险和 WAR-42 回归门槛 |
| shot-panel-prototype.html | 独立静态页面；横向 Shot、右侧专业详情、主体摘要、关系导航、字段映射、历史 Diff / No-change / 本地候选演示 |
| prototype-data.js | **自动生成**双数据源快照，供离线 HTML 读取，不能编辑为新权威 |
| build_view_fixture.py | 只读输入、生成投影数据、执行字段/引用/哈希/负例检查（Python + jsonschema） |
| field-mapping-verification.report.json | 每一项检查结果、输入文件路径与 SHA-256 |
| verify_static_ui.cjs | Node DOM-mock 独立交互验证（不依赖浏览器），验证 UI 可切换与关键安全文案 |
| reference-web-interaction-audit-20261117.md | **ViMax Web × 当前 Toonflow-app 交互源代码与官方截图审计**；提出 N1–N6 后续设计优化候选，D1–D3 保持已确认 |

## 阅读与运行

在 Eric 执行：

    cd /home/sean/projects/canvas-lab
    python3 docs/planning/WAR-37/build_view_fixture.py
    node docs/planning/WAR-37/verify_static_ui.cjs

直接用浏览器打开 docs/planning/WAR-37/shot-panel-prototype.html，同目录的 prototype-data.js 必须保留。

若浏览器禁止 file:// 读取本地脚本，可临时使用独立 HTTP 静态服务，不修改 Canvas 的 Caddy/web 端口或配置：

    python3 -m http.server 18737 --bind 127.0.0.1 --directory /home/sean/projects/canvas-lab/docs/planning/WAR-37

本机浏览器打开 http://127.0.0.1:18737/shot-panel-prototype.html；测试后停止临时服务。此 URL **不是** Canvas 正式环境，也未作为长期部署入口验证。

## 数据源与证明等级

| 数据集 | 来源与真实性 | 是否正式 typed | 用途 |
| --- | --- | --- | --- |
| 默认四镜 | WAR-90 canvas-real-model-feedback-20261117/evidence/approved-R2-four-shot-projection.json；B ID 6cbcaf51a55e4bb0a097147eb34dd3cb；四镜原文逐镜 SHA 校验 | **否**，仅 WAR-90 Pilot B human-accept；identity_verified=false、formal_WAR35_approval=false | 展示真实 R2 四镜文本，说明未证媒体验证与 Shot02→03 的文本动作接续 |
| 历史差异 | WAR-90 candidate-diff.json，已被后续 R2 试点接受；仅 Shot02 文本变化 | **否**，当时待审历史 diff，不是当前待审批候选 | 展开查看历史批准前差异，避免误导为再次签批 |
| 结构化两镜 | WAR-35 cross-shot-once.example.v0-rc3.json + director-plan.schema.v0-rc3.json | **RC3 候选，非正式冻结** | 验证 Shot stable ID、共享 Action phase、StateDelta refs、观众判据映射 |

**不得混淆：** Pilot R2 文本中的“观看任务／画面构造”按原文字段标题提取为可读信息，不是 WAR-35 的 primaryPurpose、evidenceCriteria 真实 typed 对象；跨镜“轻理”只是文本锚点注释，不是专业连续性 Gate 的检验结果。

## 静态关系与 UI 操作

页面初始加载最新四镜 R2；点击卡片切换单镜详情，点击关系导航至下一镜；切换结构化样例可观察 Action phase 复用。右侧「字段映射」显示每个显示字段的来源类型及内容；「候选／Diff 演示」提供三种状态：

- **历史 R2 差异**：已接受的试点记录，只读，无再次审批操作。
- **模拟候选**：输入/切换只在浏览器内存中，模拟显示 requestedScope、actualChangedPaths 与复检提示；「模拟接受／拒绝」不会调用网络或改变权威 Plan。
- **No-change**：明确不生成候选和新版本，不出现批准入口。

显示 Overlay 关系是派生数组，**绝不进入** Canvas 原生 connections 或 generation inputs。显示布局改变不触发 Plan 修订与 H3 失效。

## 已执行验证与限制

- build_view_fixture.py：**30/30 PASS**（详见报告）。包括 RC3 Schema 验证、Shot ID 和 Action phase/StateDelta 完整性、R2 四镜逐镜 SHA、与旧 B 逐镜对照、历史 diff 与最新试点 B 对齐、负例：重复 Shot、失效 Action、逆相位、失效 Delta、缺必需字段、单镜文本篡改；对 connections 的非侵入性做了结构层检查。
- verify_static_ui.cjs：**14/14 PASS**。在纯 Node DOM mock 中验证四镜展示、选镜、R2 文本引用、历史 Diff 只读、No-change、模拟候选/拒绝、RC3 视图切换和跨镜 Action 显示；这**不是**真实浏览器视觉/持久化测试。
- **真实浏览器载入烟测 PASS**：复用 Eric 已缓存的 Chromium Headless Shell，以 file:// 打开原型并读取渲染后的 DOM；退出码 0，DOM 包含真实 Shot02 阅读任务、四镜卡片及隔离提示。禁用 GPU，未启动 Canvas/Gateway 或新服务。此项证明默认数据渲染可运行，**不是**人工视觉质量、跨设备兼容、正式用户交互或刷新持久化验收。
- 在用户确认后还需真实浏览器可视审阅、正式 typed Mapping / CAS / Gate、项目持久化/刷新恢复、Agent 连接与旧画布回归。这些必须在 WAR-35 适用 Schema 确认后由 WAR-42 分期实施与验收。

## WAR-42 交接条件

1. 先用本原型评审显示优先级、术语及叙事 Overlay，但**不因 RC3 样例通过就假定真实 R2 具有 typed 字段**。
2. 选择 Canvas display-only 插件/复用 Node 方案前，核对真实 Agent API、CanvasProject 类型化存储、节点插件生命周期、编辑体验、导出/恢复；避免把 Overlay 写入 CanvasConnection。
3. 以已冻结可适用的 WAR-35 版本为 Gate：精确 shotId、base revision/source 指纹、CAS、Diff、检查适用性/风险与批准/拒绝；不可自动继承试点批准为正式审批。
4. 正反例完整验证并明确回滚，不修改 WAR-90 冻结证据或原 Canvas Project 节点。

**状态**：WAR-37 静态设计/映射验证候选可提交用户审阅；此阶段不意味着 WAR-42 工程集成已开始。

## 第二轮专业交互设计 v2（2026-11-17）

**D1–D3 不变**。Boords Storyboard/Animatic 与 StudioBinder Shot List 的限定范围研究和 DirectorPlan/Beat/Shot/Review 对照，见 professional-ui-reference-study-v2-20261117.md；权威信息架构在 interaction-architecture-v2.md；ViMax/Toonflow 审计继续复用 reference-web-interaction-audit-20261117.md。

**交互入口**：shot-panel-prototype-v2.html（打开本地 HTML）；复用同目录 prototype-data.js 的 **WAR-90 R2 试点四镜原文投影**。新布局为 Beat 总览（仅演示分组：01–02 / 03 / 04）、横向专业 Shot 卡（Why、观众证据、Camera、接缝）、右侧详情与来源、可收合 Story Basis；Agent 对话中“定位 Shot02/03”模拟 project/revision/SHA/shotId/绑定校验后选镜，提供旧 revision 和陈旧绑定失败演示；Review 页展示 No-change 与正式 Candidate/Gate 门槛，不会生成虚假版本。镜头库只附 3 个 motif 概念，白模/Animatic/媒体继续后置。

**实际验证**（Eric，隔离本地 Chromium Headless Shell）：python3 docs/planning/WAR-37/verify_prototype_v2.py → **18/18 PASS**，报告 prototype-v2-smoke.report.json。覆盖页面真正载入、四卡/三 Beat、卡片与 Agent 定位同步、过期 revision、陈旧绑定、错误 project/source/shot 的拒绝、抽屉、Review/No-change、演示绑定标识、无媒体播放器。旧 build_view_fixture.py **30/30 PASS**、旧 verify_static_ui.cjs **14/14 PASS** 已重跑；脚本语法检查与独立 Chromium 静态页面渲染也通过。截图仅在 Eric /tmp/war37-v2-20261117.png（临时辅助，非冻结产品图片）。

**证据等级**：v2 页面内真实点击/DOM 已测，不是 Canvas Agent 端到端、真画布、正式 Gate/刷新持久化、观众审阅或媒体验证。Beat 三分组完全属于 UI 注释，R2 shot.beatRefs 均无正式 typed 引用。mock canvasNodeId 以 demo-node:ShotXX 命名，并非 Eric 画布原生节点 ID。不修改生产代码、WAR-35 Schema、已批准 R2 或现有 CanvasConnection。

**建议的用户审阅路径**：依次点击 Beat A/B/C、Shot02、展开摄影/连续性原文、对话聚焦 Shot03、触发过期 revision 和绑定失效、打开 Story Basis、查看 Review No-change。用户审阅通过后将精确映射/校验需求交 WAR-42，不因 v2 自测通过而替代 WAR-35 冻结前提。

**本轮冻结文件 SHA-256**：
- shot-panel-prototype-v2.html：4ab6aa1307313ffa749fce10ed84e571687654fd21c3d547a462bae09dcc61dc
- interaction-architecture-v2.md：32768e68f6c159d8fe910f7afcdf701ea6620b6753bc7f6aac8fe51765660016
- professional-ui-reference-study-v2-20261117.md：b4a0f2c3e1efb3e743fb007f2f96a7a839f883f42783c90abd1b48bf78a078bb
- prototype-v2-smoke.report.json：3217ff69d90c7f0eb31bd0c68cf8e3824aad68726879785dea368b6886ba8565

**待决**：v2 的专业阅读布局、词汇、Beat 演示分组和 Agent 引用呈现形式，须用户从页面直接审阅。保留 WAR-37 既有 Backlog 状态与关联阻塞；本轮仅完成研究与隔离原型，不提前启动 WAR-42 工程。

