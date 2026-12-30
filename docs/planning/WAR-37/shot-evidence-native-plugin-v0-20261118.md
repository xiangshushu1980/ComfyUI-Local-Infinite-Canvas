# WAR-37 · Shot-centered Evidence Review 原生 Canvas 插件 v0.2 试验

2026-11-18 · Eric · 受用户“画布四张图信息太少、难理解，需要重新设计”反馈推动。

**结论：研究插件代码、来源校验及真实隔离浏览器测试已通过；发布在 Eric 同一插件 URL。用户日常 Chrome 仍需点击一次“更新插件”加载 v0.2，不能把隔离浏览器 PASS 冒充真实日常 Chrome 已验收。** 原有六个专业 R2 节点、四个失败预览、诊断卡与烟测卡仍为 12 个节点、0 CanvasConnection；正式 WAR-35 Review/Approval 与生产布局保持不变。

## 1. 交付范围与体验

**使用现有原生 Shot 卡**，不再创建另一套 HTML 产品、不生成或复制新的白模图片、不修改正式 Canvas 源码：

| Canvas 阅读层 | 目标 |
|---|---|
| Shot02 卡片 | 观看任务“先看见 K→蓝夹重遮”；f18/f35 两张缩略图；未通过结论“纸叠而非蓝夹在挡 K”；进入完整 Evidence |
| Shot03 卡片 | 同一轻理跨切→问句停手→左手揭夹；f41/f61 两张缩略图；待证与失败点；进入完整 Evidence |
| 原生专业详情 Panel | 同镜左右双帧大图、逐帧**应当/实际**、8/12 或 6/12 射线阻挡来源、专业根因、逐项 Check 等级、建议修订、来源 SHA 及完整 R2 原文折叠 |
| 可用交互 | 点击“查看 3D 证据”**先选中当前 Shot，再展开其原生 Panel**，避免相邻节点遮挡；点击图可放大；“定位两张原图”选中原 image 节点；“复制问题给 Agent”复制带项目/Shot/来源/SHA 和候选边界的询问文本 |
| 不支持（明确避免伪装） | 插件没有直接发送 Agent 对话，也没有创建真实修订 Candidate、Diff、CAS、批准/拒绝；复制后用户需在 Canvas Agent 聊天里粘贴。静帧不是 3D 连续动作、表演或观众可读性的 PASS |

**重要约束**：
- 图片由浏览器真实 Canvas 原生节点中读取；插件只引用明确的 4 个 nodeId，并同时核对 shotId、frame、sourceSha、pilotRevision、sceneSpecSha、原始 PNG SHA、studyOnly=true、formalApproval=false、candidateVerdict=NOT_ACCEPTED。来源失配或数据不完整，显示“证据待核对”而不挪用旧图。
- 数据面依旧是 `WAR-37/WAR-90 R2` **四镜 Pilot**，不是 WAR-35 已批准 typed DirectorPlan；`sceneSpecSha256=c0aed2f645a6817074099f13cedcead9a56391ede93824d8f4b9c63c69395ca4`。
- 没有更改 Shot01/04 的原有 Why/Audience/Camera/Continuity 摘要。没有创建生成 CanvasConnection 或触发 Blender、ComfyUI、H3。

## 2. 代码与浏览器证据

| 条目 | Eric 仓库相对路径 | 作用 |
|---|---|---|
| 原始插件模板（未改） | `docs/planning/WAR-37/war37-canvas-plugin-template.js` | v0.1 只读 Shot 信息展示 |
| 保留的可回退 v0.1 Bundle | `docs/planning/WAR-37/war37-canvas-plugin-preview-before-evidence-v0.js` | SHA-256 `a13b37557073f8aec12293aae1358e7b0b6efc41491bd55c397d6c2cfcd3b225` |
| 新版构建器与 UI 小模块 | `build_canvas_evidence_plugin_v0.py`、`war37-evidence-ux-helpers-v0.js`、`war37-evidence-ux-shot-v0.js`、`war37-evidence-ux-detail-v0.js`、`war37-evidence-ux-style-v0.css` | 来源冻结、Shot 证据渲染、专业对照详情 |
| 生成且已验证的 v0.2 Bundle | `docs/planning/WAR-37/war37-canvas-plugin-evidence-v0.js` | SHA-256 `44db3e2545ca3191fe2647b90eb2a58baf580c78c705647447f319ad3ba23f01` |
| 已发布的 v0.2 Bundle | `docs/planning/WAR-37/war37-canvas-plugin-preview.js` | **同一 URL** `http://canvas.localhost/plugins/war37-director-preview.js`，HTTP 返回的 SHA 与 v0.2 一致。已测试“updatePlugin”可从同 URL 刷新注册。 |
| 纯 JS mock | `docs/planning/WAR-37/verify_shot_evidence_plugin_v0.mjs` | 6 项检查：Shot02、Shot03、空证据、过期 source SHA、错 PNG SHA、Shot01 保持原状 |
| 真实 Chrome 隔离项目 | `docs/planning/WAR-37/verify_shot_evidence_browser_v0h.py` | 新独立 Chromium profile + Canvas 原生项目，实际导入四张 Blender 派生 JPEG，模拟用户在项目内点击插件管理更新，测试原生卡片、图片解码、专业 Panel、按钮与截图；不连接真实 Canvas Agent，不碰日常 Chrome 项目 |
| 结果与截图（仅 Eric） | `docs/planning/WAR-37/shot-evidence-browser-v0h.report.json`、`shot-evidence-browser-v0h.png` | 浏览器检查均 PASS；报告 SHA-256 `dd15f9c7faf2d183df99acf55d4b6c20f92b8a306d1666a7be71cc1035d3bf4f`；截图**不进 Git** |

**测试细节**：真实隔离浏览器中最终版本 v0.2 加载并确认注册三个原生节点类型，Shot02/03 组件各从两张真实 Blender 派生图解码，点击 Shot02 后原生 Panel 显示大图对照、专业解释、来源层及“定位原图/复制给 Agent”按钮；用户当前 Canvas 的项目 ID 不被隔离浏览器测试触碰。选中当前 Shot 使其 z-index 升高，从而挡住相邻节点遮蔽详情的问题。

**观察到的非稳定项**：早期独立 profile 自动恢复插件的若干浏览器轮次没有在等待窗口内渲染卡片，或者卡片第一帧还读不到其他 image 节点。最终使用真实插件管理“更新”动作完成的 v0h 隔离浏览器验证通过。**因此不声明浏览器刷新恢复/无需手动更新已通过**。用户完成实际更新后，还需检查在普通 Chrome 中图片是否立即出现、切换 Shot/刷新后能否继续显示。若仍有问题，应作为下一轮真实 Canvas 状态更新/订阅或正式 Evidence 存储问题研究，不能靠静默关掉证据校验规避。

## 2026-11-18 日常 Chrome 直接更新与真实画面复检

用户明确要求“不用自己更新插件；由 ChatGPT 更新、刷新相关环境再告知继续操作”。

执行结果：
- 检查 Eric：Vite Web 在 `127.0.0.1:3000` 运行；Canvas Agent 进程也保持运行；v0.2 Bundle 文件已部署、URL HTTP 校验与之前 SHA 一致。
- 使用 Eric Windows PowerShell 在**现有日常 Chrome 用户配置**中打开新 Canvas 窗口，访问原项目 `http://canvas.localhost/canvas/BjDW-xgNb_3E5WpH1QZj3`；**没有关闭或清理其他 Chrome 标签，也没有重启健康的 Vite / Canvas Agent 服务**。
- 通过 Windows Chrome 的**实际桌面截图**验证：在真实“无限画布 2”界面中，绿色 `Codex 已连接`，侧栏共 **12 节点**；Shot02/03 原生卡片立即显示 **“白模审阅 · v0”**、各两张实际 Blender 缩略图、**未通过**结论及专业摘要。此截图属于实际日常用户浏览器而非独立临时浏览器，证明新插件确已装载。
- 截图存于 Windows `C:\Users\xiang\AppData\Local\Temp\war37-canvas-chrome-current-20261118.png`，**不入 Git**。截图仅验证卡片/图片与连接状态，未点开并核验日常 Chrome 的完整 Panel；此前隔离浏览器对 Panel 的 9 项测试 PASS 不等于实际用户 Chrome Panel 完整验收。
- 用户目前只需打开原 Canvas 项目、在 Shot02 卡片点“查看 3D 证据 / 专业详情”，阅读两帧“应当/实际/原因/建议”，然后反馈阅读体验；无需再次安装或手动更新插件。若浏览器原页面仍缓存旧 UI，可直接刷新当前项目页面；不需要重启 Agent。
- 当前研究图像仍是白模 **NOT_ACCEPTED**，没有生成新媒体或创建正式 DirectorPlan Review。

## 3. 让用户在现有 Canvas 体验

1. 在**日常 Chrome** 打开 `http://canvas.localhost/canvas/BjDW-xgNb_3E5WpH1QZj3`。
2. 打开 Canvas 工具栏的**插件管理**。找到已安装并启用的 **WAR-37 导演交互**插件，点击其右侧的**圆形刷新/更新按钮**（`RefreshCw`）。此操作使用当前记录的 URL，直接拉取已发布的 v0.2；**不需要卸载、新装或新建画布**。
3. 页面中的原生 Shot02、Shot03 卡片应显示“白模审阅 · v0”、两缩略图与未通过结论；点击 **“查看 3D 证据 / 专业详情”**，选中当前 Shot 并展开大图对照。往下滚动此浮动 Panel 可看完整失败依据/下一步，原 R2 长文在折叠区。
4. 若 Canvas 图片显示“证据待核对”，应先保留失败状态，不清理节点；反馈实际页面截图或异常表现，核对原生 image 节点的来源与 blob 恢复，而非自动把旧 PNG 当成功。
5. 讨论或复制给 Agent 时，明确这是**当前研究候选负例**，不是已批准正式 Plan，也不是修改授权。

## 4. 回退与后续

需要立即回退 v0.1 时，在 Eric **只对 WAR-37 研究 Bundle 做有条件原子替换**，将 `war37-canvas-plugin-preview-before-evidence-v0.js` 的字节复制回 `war37-canvas-plugin-preview.js`（操作前先核对现行 SHA 与预期 v0.2 一致），然后在用户 Canvas 插件管理再次点击“更新”。原 12 个 Canvas 节点和任何 DirectorPlan 数据无需修改，不卸载插件。尚未实际执行回退（只是可操作步骤）。

**候选验收条件**：用户能在 Shot02 的卡片与 Panel 直接理解“纸叠而非蓝夹遮 K”的错误，不借助 Agent 长文本即可复述期望→失败→原因→修订方向；Shot03 能定位同一轻理跨切仍待连续验证。待用户反馈后再决定是否从 Plugin Panel 演进为正式固定右侧 Inspector、原生 Evidence collection/审阅动作和 WAR-42 持久化逻辑。此轮只提交研究插件，不提前写正式产品代码或改媒体。
