# WAR-169 · NG5-R5 Markdown/SVG 能力核查

2026-12-04 00:49 +08，Eric，候选 HEAD d813d29。用户要求核查旧版 Markdown/SVG 在新画布的支持，Director 后续需要格式化文本呈现。本轮仅检查。

旧版独立插件位于 infinite-canvas/plugins/canvas/markdown、svg。新版官方源码 plugins/multi-format-renderer（package canvas-plugin-multi-format-renderer v1.0.0），README/GUIDE 明确合并 HTML、Markdown、SVG，统一节点 type=multi-format-renderer:document，metadata.format 默认 markdown，metadata.content 保存源码。MarkdownPreview 使用 marked + DOMPurify，源码编辑/预览，nodeResources/markdown.ts 将 Markdown 源码作为 text 资源供下游；SVG 支持透明背景与矢量预览。原生 TextContent 本身仍为纯文本。GUIDE 提供节点文本模型生成及上游参考说明，但当前 Director Agent 创建/修改/读取插件节点能力未实际验收。

当前真实 preview GET /api/plugins 返回 []；原及 R4 launcher skipThirdPartyPlugins:true，隔离 workspace 未安装插件。并非上游移除功能；源码存在不代表已可用，未在真实画布加载或构建此插件。当前有依赖目录，无 dist；优先用现有本地源码和官方 SDK 构建/安装，不恢复旧插件、不修改原生节点框架、不联网升级或启用无关插件。后续建议作为 R5 的轻量必要补项：隔离 mock/临时 workspace 验证官方插件启用、Markdown 编辑渲染、保存重开、Agent 能够用 type/format/content 创建修改读取；SVG/HTML 简单 smoke（HTML非当前主需求），保留已有生成及画布数据。旧版节点 ID/metadata 迁移不属于当前任务，若未来导入旧画布另议。用户确认后实施，与视频交付环境修复、Qwen Edit 接入同批收口，之后回 Director；不做额外UI美化。
