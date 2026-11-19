# Canvas Lab｜实验区域与交互节点使用约定 v1（2026-11-19）

## 已确认事实与边界

用户的「选择节点」截图表明当前浏览器可添加 **文本、图片、视频、音频、生成配置、自由卡片、组、便利贴、3D 全景、Markdown、SVG、HTML、导演 Beat 总览、LoRA**。它们是画布未来导演交互与实验审阅的现成构件，不应把方案限制为纯 TXT 节点。

但在 Eric 当前源码 `infinite-canvas/canvas-agent/src/canvas/schemas.ts` 内，Agent 的 `canvas_apply_ops(add_node)` / `canvas_create_node` 使用的 `nodeTypeSchema` 仅允许 `image,text,config,video,audio`。这只是**Agent 工具当前契约限制**，不代表浏览器插件不可用，也不等于在 Web UI 中不能添加 Markdown/SVG。未更改生产代码、未验证 Agent 创建插件节点的端到端能力。需要插件节点时先采用浏览器现有界面创建并取得原生 node ID；如果未来有经过验证的插件节点写入 API，优先使用该 API，不能私自绕过 Agent schema 修改数据库。

## 展示元素如何分工

| 已提供的 UI 节点 | 优先用途 | 限制与注意 |
| --- | --- | --- |
| **Markdown** | 实验摘要、编号与标题、检查表、审阅说明、专业术语与层级、来源链接 | 浏览器可手动创建；插件渲染样式/字号需以实际测试为准，Agent API 目前不能直接按 `markdown:doc` 创建 |
| **SVG** | 俯视布局、空间关系/遮挡、镜头与站位图、可读箭头标注 | 需核对插件输入和缩放、坐标；不视为 Blender 几何 |
| **HTML** | 需要较复杂的原型交互/组合说明（非核心控制逻辑） | 安全、可维护、持久化与 Agent 可操作性尚未验证；本阶段不为编号做 HTML 开发 |
| **组** | 将一个实验的输入图、输出图、审阅文字归纳在视觉容器 | 组的 Agent 远程创建/维护另需验证，不假设已支持 |
| **便利贴 / 自由卡片** | 单项反馈、待决问题、短注释 | 不作为唯一研究真值；要回写 Eric Markdown |
| **图片 / 视频 / 3D 全景** | 场景参考、深度/遮罩/对照、生成视频与 3D 浏览 | 每张图片保持来源文件路径、SHA、实测/推断边界 |
| **导演 Beat 总览** | 真实 Director Plan / Beat 结构化审阅 | 不冒充普通 X1/X2 布局审查的正式 Director Plan |
| **文本（原生）** | 已通过 Canvas Agent 创建和更新，远程测试稳定，作为尚无插件节点写入 API 时的兼容入口 | 字号按整块统一，不支持 Markdown 层级 |

## 编号与标题：单卡优先

当前编号总账：`docs/validation/WAR-96/canvas-index/experiment-number-registry-v2.json`（v1 只保留初次发表的历史记录）。本画布 `001–006` 已分配，并在 2026-11-19 由两张 TXT 改为每组一张**32px 合并标题卡**，画布 53→47；`007` 为下一个**独立实验**。编号是整个实验组的引用，不是每次生图或每张图片独有号码。不得回收、重排或删除历史输出。

**最小标题卡例子（与展示类型解耦）**：

```md
# 007 · WAR-96 / X3
布局与比例复核 · DA3 → Blender
- 状态：待验证
- 参考：006 X2（不可当作几何真值）
```

浏览器已经具备 Markdown 节点时，可以手动使用以上 Markdown 单卡。**ChatGPT→DCR 直接创建**新实验时，现有正式 Canvas Agent 接口优先一次 `canvas_apply_ops` 添加**一张原生 TXT 标题卡**，例如 `007 · WAR-96 / X3\n布局与比例复核`，字号约 28–32，避免旧式“编号卡 + 标题卡”各一张；其它图片/审阅仍为独立数据节点。001–006 的真实展示已在用户授权下合并成一张 32px TXT 卡；此前两卡的完整数据和操作证据保存在 `docs/validation/WAR-96/canvas-index/reflow-v2/`。未来 Agent 验证支持 Markdown 后再升级单卡类型，不随意修改图片/实验结果。

所有新实验的 metadata 至少包含 `experimentSequenceNo`、`experimentKey`、`issueId`、`studyOnly` / `formalApproval` 与来源路径；注册表维护旧组的成员 ID。新增多个实验尽量一次 batch `canvas_apply_ops`，写前读取当前项目和编号映射、写后回读确认旧节点/连线未变。状态/证据应以 Eric 本地 Markdown 为权威，Linear 仅保存索引。
