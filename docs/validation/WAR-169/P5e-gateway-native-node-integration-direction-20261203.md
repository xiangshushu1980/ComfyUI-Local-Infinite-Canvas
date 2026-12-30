# WAR-169 · P5e Gateway 原生生成节点集成方向（2026-12-03）

用户确认方案 C：以新版官方 Infinite Canvas 的原生生图/生视频节点为产品入口，Gateway 作为本地模型渠道及工作流能力提供者。先开展旧版前端桥接能力的针对性研究，再实施。不继续将独立 Gateway 生成节点作为普通生成的最终产品形态；保留已有节点和测试作为验证资产，自由工作流是否需要专用节点按实际契约判断，不预先删除。

## 已确认源码依据

旧正式根 d6b6731，infinite-canvas/web：
- src/lib/local-gateway-sync.ts、src/hooks/use-local-gateway-sync.ts：解析 /v1/models metadata、按能力注册模型、处理 revision/setup 状态与自动同步。
- src/components/model-picker.tsx：原生模型选择器及 Gateway 特有诊断。
- src/pages/canvas/hooks/use-plugin-host.tsx：旧 SDK ctx.ai.getModelSchema 和 listLoras 调用 Gateway。
- public/plugins/comfyui-params.js、comfyui-lora.js：参数/LoRA 专用插件界面。
- src/components/canvas/canvas-node-prompt-panel.tsx、canvas-image-settings-popover.tsx、src/components/video-settings-panel.tsx、src/lib/canvas/video-model-mode.ts：模型模式、H3 含/无 VDN、参考素材数量与 UI 适配。
- src/components/layout/resource-center-panel.tsx、config-directories.tsx、src/services/api/resources.ts：工作流启用、资源与目录管理。
- src/services/api/free-workflow.ts、src/components/canvas/canvas-free-card-panel.tsx：自由工作流适配。
- 后端 registry/schema、setup、free-workflows、server.js 等已独立迁移。

新版候选 8525971，war-169-v1-integration-20261202：
- packages/shared/src/channels.ts：模型渠道 schema 当前仅 name/capability/scriptId/agentSettings 等，旧工作流 metadata 非原生模型配置字段。
- packages/workbench/src/components/canvas/canvas-node-prompt-panel.tsx：原生 ModelPicker 与图片/视频设置组件。
- packages/workbench/src/pages/canvas/hooks/use-node-generation.ts：原生生成及结果处理。
- packages/model-runtime/src/script.ts：Call Script 接收 model/prompt/images/videos/audios/options，支持请求适配；原生渠道与参数 UI 的贯通尚待验证。
- packages/plugin-sdk/src/builtin.ts、types.ts 与 apps/docs/content/docs/development/plugin-development.mdx：官方 settings/pages/sideTabs/nodeTools/nodeResources/callScripts/commands/agentTools；未发现完整动态原生模型参数面板/模型注册扩展点。
- plugins/canvas-lab-gateway：现有独立配置/执行节点、目录/自由工作流界面、请求映射和模拟验收成果，作为复用基础，不重写 Gateway。

## 下一阶段：P5e 前端桥接研究与设计

1. 以旧实际产品路径为依据，区分工作流管理、自动模型同步、动态参数/LoRA、输入输出/素材契约、执行任务与回填；确认必要能力而非整套搬运。
2. 审查新版官方 SDK、渠道、Call Script、原生模型选择/生成生命周期和节点配置数据，比较直接复用与扩展点缺口。
3. 设计 Gateway 插件拥有 ComfyUI 特有逻辑，宿主仅在确实需要时提供通用扩展点；避免硬编码 H3/Qwen/Krea 到上游，避免恢复旧编辑器。原生图片/视频节点应支持自动注册可用工作流、动态参数/模式、媒体绑定和普通生成结果；资源管理界面聚焦已有资源、启用/禁用、导入/同步与诊断，不默认迁移安装/更新/运维功能。
4. 先用真实目录快照与离线 fixture 验证方案，尤其实际六个可选模型（H3 -novdn 三类、Qwen、Krea2 Turbo/FP8）。保留精确 model ID，不把配置可用性冒充真实执行成功。现有请求兼容任务并入新通路，不优先继续专用节点 UI。
5. 在设计明确后小步实施、自动化回归；若必须修改上游，先说明最小通用扩展契约与影响范围并取得用户对技术决策的确认。真实生成资源门/verifier、GPU、租约、正式切换仍按原边界。

前置证据：P5e-gateway-real-catalog-20261203.md；真实目录 18197、原生体验 17379、SIWC 17392。当前真实目录可配置但禁止生成，保持已有 Agent 登录。不得恢复旧 Agent 或扩大 Skill/MCP/Profile/多 Agent 范围。正式/I4e 受保护。用户已确认方向，本轮仅保存决策，不实施代码修改。建议干净新对话接续，按 Linear 与权威源码为准。
