# WAR-37｜统一到日常 Chrome 的 Canvas 实测

日期：2026-11-17 · Eric · 用户明确要求：**使用同一浏览器/同一 Canvas 环境进行实验；若测试失败可重做或删除，不再使用独立 Chrome Profile。**

## 本次已执行

- 日常 Chrome 中打开 `http://canvas.localhost/canvas?mode=new`，新建正式 Canvas 项目：`BjDW-xgNb_3E5WpH1QZj3`（默认标题“无限画布 2”）。
- 稳定地址：<http://canvas.localhost/canvas/BjDW-xgNb_3E5WpH1QZj3>。此项目与已有“无限画布 1”`2FwEbySI5PYe7d6BL4pES` **同处日常 Chrome 的同一个 Origin/IndexedDB**。通过 Agent `canvas_list_projects` 同时读取到两者，证实不是独立 Profile。
- 原独立 WAR-37 审阅 Chrome 窗口已关闭；本轮不再依赖其项目 `_dGusCaX_2zwHK0GxVquG`，不需要导入旧内容。
- 插件 `war37-director-preview` 在日常 Chrome 已启用。部署时曾临时把本地插件加入 `plugins/index.json` 并将其 `defaultEnabled` 置 true 以完成首装，**安装成功后已恢复原有插件清单及 opt-in 默认值**；日常 Chrome 内已安装/启用的插件记录持久保留，插件 JS 由既有 web/public/plugins 的 WAR-37 可移除软链接提供。没有把插件强制分发给其他 Chrome Profile。
- **不是生成独立网页**：Agent 调用 `canvas_apply_ops` 在日常 Chrome 新项目内创建 Beat 总览 ×1、Shot01–04 ×4、Story Basis ×1；使用现有 R2 sourceSHA、pilotRevision、stable shotId；没有创建 CanvasConnection、媒体/生成或正式 Review Gate。
- Agent 再读检查 projectId、clientId 未变，6 个真实插件节点全部存在，`connections=[]`；`canvas_select_nodes` 正确选中 Shot02。
- 实际 Windows Chrome UI 画面复核：曾出现“缺少插件”的中间态（插件发现与加载尚未完成），随后加载成功，节点由占位变为完整深蓝色专业卡片。恢复浏览器默认缩放后又刷新测试，**Beat 总览、4 Shot 的侧栏类型、Story Basis 的完整原生卡片均实际显示**。并非仅 Agent API 的数据层成功。
- 有关 API 调用与来源的可重现结果：`put_pilot_in_normal_chrome.py`、`canvas-normal-chrome-install-report-20261117.json`；部署前的只读检查 `check_default_canvas_target.py`。脚本带新项目空白、项目 ID、Agent 同一 clientId 等前置检查，**切勿对已有六节点的本项目盲目重跑**。

## 此后默认规则

1. **统一日常 Chrome + canvas.localhost + 当前真实 Canvas Agent**，测试直接创建新 Canvas 项目，不再创建特殊 Chrome Profile/测试窗口。
2. 画布中 Node 的创建/更新/选镜由 Agent 调用实际 Canvas 工具，用户可直接在同一环境审阅。明确核对 projectId/clientId/sourceSHA/revision，避免多个浏览器标签带来的错误目标；看到名字相似的“无限画布”不构成身份依据。
3. 如实验失败，可在测试画布内重做或删除；旧已批准 Pilot B 和 WAR-35 Schema 不因本轮实验被修改。
4. 独立 Chrome 的旧版研究快照作为历史，不再是体验入口；独立 Profile 的磁盘目录本轮没有做破坏性删除。
5. 当前插件是只读 Pilot Preview；正式右侧 Director Panel、Agent 聊天跳转 Shot、Candidate/Diff/Check/Review Gate 属 WAR-42，不能因正常显示卡片而认定这些功能完成。

## 路线与验收

WAR-37：真实日常 Canvas 用户可见的专业卡片交互预览已建立，可以开始基于真实界面讨论 UX。WAR-42：承接后续正式交互工程。Git 不应影响 WAR-35 当前工作分支。
