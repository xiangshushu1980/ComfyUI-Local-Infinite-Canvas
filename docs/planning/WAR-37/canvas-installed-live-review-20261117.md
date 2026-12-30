# WAR-37 · 已安装的 Windows Chrome Canvas 审阅项目

日期：2026-11-17 · 机器：Eric（Windows Chrome + WSL Canvas 服务）

## 真实项目

- 标题：**WAR-37 · Director × Canvas · 专业镜头审阅**
- Canvas 项目 ID：`_dGusCaX_2zwHK0GxVquG`
- 入口：<http://canvas.localhost/canvas/_dGusCaX_2zwHK0GxVquG>
- 浏览器：**新打开并保持运行的独立 WAR-37 审阅 Chrome 窗口**；其 IndexedDB/插件存储属于专用 Windows Chrome profile，与用户平时的 Chrome profile **不共享项目**。因此这个 URL 必须在专用窗口使用，在用户日常 Chrome profile 中打开同一 URL 可能找不到项目。
- 插件 ID：`war37-director-preview`，资源 URL：`http://canvas.localhost/plugins/war37-director-preview.js`。已在上述专用 Chrome **实际安装和启用**，而非仅放置文件；无需用户手动安装。
- Canvas Agent：Browser 已连上，刷新后 /health 的 `clients=1, hasCanvas=true`。用户可能需要返回专用 Chrome 窗口使用此连接。
- Chrome 窗口已通过 Windows `AppActivate` 前台激活（成功）。

## 执行与验证

本轮不是孤立测试页面：`open_live_canvas_review.py` 使用 Eric 的真实 Windows Chrome DevTools 对**专用浏览器窗口**操作，并通过正式 Canvas Agent API 创建原生节点。

1. 先确认 Agent 没有任何连接客户端，专用 Chrome 位于画布列表，避免写错其他 Canvas。
2. CDP 导航规范入口新建 Canvas；读取 Agent `canvas_get_state`，验证 projectId 为上述 ID、nodes/connections 均为空；浏览器稳定 URL 与 projectId 一致。
3. 在此 Windows Chrome 内通过现有 `installPluginFromUrl` 安装并启用原生 Canvas 插件，核对插件注册三个类型。
4. 通过正式 **`canvas_apply_ops`** 创建 1 Beat 总览、4 Shot 专业卡、1 Story Basis；所有节点均由 Agent 工具创建，不是网页 mock / 字符串假卡片。
5. Agent 再读：总共 **6 个真实 Canvas 节点**；每个节点有 R2 的 revision/source SHA；`connections=[]`，不触发生成边；DOM 中真实渲染 4 个 Shot、Beat 和 Story Basis。
6. 调用 `canvas_set_viewport` 展示整体布局，并用 `canvas_select_nodes` + `canvas_get_selection` 真实选中 Shot02。
7. 导航回项目稳定 URL（刷新），验证四个专业卡和 Beat 总览从 Windows Chrome IndexedDB/插件存储恢复，插件仍安装；标题随后调整成独立审阅项目名。
8. 前台激活审阅 Chrome。浏览器保留运行，方便用户直接查看。

**结果：PASS。** 机器可复核报告：`canvas-installed-live-review-20261117.json`（项目 ID、原生节点 ID、指纹、插件信息；没有 Agent token）。

## 安全与限制

- 未修改用户此前的四镜画布、其他 Chrome profile 或生产 DirectorPlan / WAR-35 Schema；未运行媒体、付费模型或白模。
- R2 属于 Pilot 文本 human-accept，**不是 WAR-35 正式审批**。当前 Beat 分组仍只是 UI 演示；专业详情为 Canvas 内原生插件 Panel，尚不是固定右侧导演侧栏。
- 已验证 Agent API 精确选中 Shot02，但 Agent 聊天消息里“一键定位 Shot”仍未集成；正式 Plan/Review Candidate→Diff→Gate 留 WAR-42。
- **主要限制**是浏览器 profile 隔离：这张画布存在专用审阅 Chrome profile，而非用户平时打开 ChatGPT 的 Chrome。用户应直接看新弹出的 Windows Chrome 窗口；不可把链接在另一个 Chrome profile 打开后误判为项目未创建。

## 用户审阅重点

先阅读 Beat 总览、四镜卡、Story Basis；选 Shot02，点击“专业详情 / Review”，查看完整动作、摄影视角与连续性文本。接下来收集布局、信息密度、术语与是否要固定右侧 Panel 的反馈。