# WAR-170 · R3 专业节点 Panel 简化
用户确认：业务呈现节点统一走所属 Agent 交互，隐藏其原生底部生成 Panel；完整只读 Markdown 详情/依据移入上方工具栏书本图标，点击显式打开，原文也可只读完整阅读。保持普通 Markdown/HTML/SVG、原生图像/视频等生成面板及插件能力。
- SDK hidePanel 兼容现有 boolean，补充同步只读节点判定函数，宿主在选择/创建/显式打开及渲染处一致应用。不新增编辑器、不新建节点类型、不修改业务数据。
- 多格式渲染插件按 businessProjection/war170Projection/war170ScriptRole 判断，隐藏底部 Panel；详情复用既有 Markdown 安全渲染、语义样式、当前选中节点版本，Popover 为只读，关闭或切换节点后不持久化。
- 图标+Tooltip；原文冻结及编辑机制不变；普通节点生成机制不变。继续剧本 Agent 人工验收。

## 实施验收（已部署）
- HEAD f6ed3733ee2cf07ca23d652acdc0512ef95abd0f；保留 WAR-171 E1b。
- SDK typecheck/test 13/13、Workbench 227/227、renderer typecheck/build、CLI build PASS。
- Chromium R3 完整回归 PASS：原文/总览/章/场/文档无下方 Panel、上方详情可读含语义染色/原文依据、普通 Markdown 生成 Panel 保留，版本/回收/瀑布/负责对象/刷新均通过，0 模型调用、0 pageErrors。
- 早期测试误用 canvas_apply_ops 的内部嵌套 add_node 形状，已改为公开扁平 nodeType/metadata 参数后通过；非产品缺陷。
- 正式服务重启成功、health OK；未修改知识和回收数据。Ctrl+F5 后人工体验。停靠剧本 Agent，不进入实体/导演阶段。
- 证据 evidence/script-feedback-r3-20261205/。
