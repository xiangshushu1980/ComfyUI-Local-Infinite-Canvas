# WAR-169 P4a · Infinite Canvas v1.0 迁移可行性（2026-12-02）

结论：B（上游 v1 底座、自主 Director/Agent/Gateway）具备静态可行性，优先作为待验证路线；尚不能签迁移通过或估算工期。用户认可长期跟踪积极维护的原始上游，提醒旧版自建 ComfyUI 集成失败的经历。P4a 仅源码与历史研究，不执行 P5。与 P3 不矛盾：I4e 是必须保留的自有成果来源/对照版本，不必成为最终画布底座。

## 1. 冻结证据与旧失败的复盘

Eric DCR kshell 在线；WAR-169 In Progress。复用 P1/P2/P3 报告、隔离比较仓库 /tmp/war169-source-compare/compare.git 的 upstream/main a848b4694c81409992bff6950a188a8c97ec6e1b (2026-11-27)，不 fetch，不改变工作树。I4e 0d05520c44bd6c2547fa4a77cf081cce8c1f2b37；第三方 v0.24.3 5e57b8d6b3981eef177272ef5e82e01a1f83c921。

历史资料在 /home/sean/projects/canvas-lab-backup/docs/design/workflow-integration-redesign-handoff-2026-10-31.md、comfyui-multi-workflow-architecture-draft-2026-10-31.md；当前 docs/workflow-integration-audit.md（XIA-28）。旧 services/workflow-adapter LocalQwenBackend 真实能力为单图纯文本 Qwen，经 pi-skill-run，虽有真图、MCP 回写、operationId/JobStore 等证据，但多模态/多工作流后端、未知提交恢复、真实 UI 全路径未完成。第三方已有真实 Qwen、Qwen edit、H3 Fast 历史证据（非所有类型/恢复都验证）。当时拟重新设计通用 registry/bindings/client/runner，而后采用完整 Gateway 的 Rebuild。用户本轮反馈与文档一致；无法仅据此确定当时全部失败根因。旧设计剥离 Hive 的结论已被当前 Hive 资源约束取代，不能复活。

新方案必须复用现有 Gateway HTTP 服务、工作流注册/schema、绑定/LoRA、上传、任务/预览/结果、自由工作流等能力，而非再写 LocalQwenBackend 或仅给 OpenAI-compatible API 换 URL。既有执行漏洞仍按 P2：严禁绕开 Hive，区分单次授权与自动补跑/重试。Native H3 保留独立链。

## 2. 自主成果耦合量化

git diff --numstat 5e57b8d6..0d05520，限定源码目录：
| 路径 | 文件 | 增/删 |
|---|---:|---:|
| infinite-canvas/web/src | 66 | 2622/541 |
| infinite-canvas/canvas-agent/src | 73 | 10032/173 |
| infinite-canvas/plugins | 0 | 0/0 |
| comfyui-gateway/src | 10 | 512/484 |

不含未提交正式根补丁、其他目录 Python/工具/测试、第三方继承的 Web 接入代码，不代表总移植规模。d6b6731→I4e Web 21 源码路径，主新增 director-layer(339行)、canvas-persistence-v2(183)、use-canvas-store(+142/-8)、director-activity-layer(79)、professional-preparation、take-candidate、director-projection 等。director-domain 35 TS（含测试），非测试单行 from 静态扫描无 ../ 跨目录依赖；director-service 17 TS，20 次 ../director-domain，3 次 ../agent。扫描不是完整依赖图/构建证明。SQLite Story/Shot/Take、协调器/业务状态、Python 相机/H3、native-h3 作为现有服务整体保留，避免移植进上游 server。Director UI 已直接耦合 CanvasNode、node registry、useAgentStore、CanvasPluginHost、portal；不能逐文件原样复制。保留业务投影与布局分离，改装成 v1 插件节点、菜单/面板、事务；若专业投影需要独立 overlay 而 SDK 不支持，则评估最小宿主扩展，严禁另建替代编辑器。

## 3. 上游 v1 SDK 的真实适配点与边界

pinned a848b46: packages/plugin-sdk/src/types.ts:150–183 CanvasNodeContext (metadata/attachments, updateNode, snapshot, subscribe, transact, upstream/downstream); 277–307 node definition; 328–350 PluginCanvas (projectId, selection, transact, undo/redo, flush); 515–558 PluginContext (projectData, files, images.store/read, media.read, capabilities, events). builtin.ts:28–48 nodes/commands/agentTools/nodeResources/projectData; 64–85 menus/panels/settings/canvasSideTabs/pages/layout. project-data.ts:89–158 read/save/commit 按 owner/domain/project、版本及资源引用隔离。shared/canvas/schema/canvas.ts:44–125 metadata/document passthrough、自定义 node type、pluginDomains；node schema 本身非 passthrough，connectionSchema 仅 id/fromNodeId/toNodeId。

适配方向：保留 Story SQLite 权威，插件域只保存画布投影、布局、绑定/必要引用；节点 metadata 可放稳定 short ref，不能直接照搬旧 IndexedDB shortRefCounter/Map/Reverse；连接短引用需明确映射。注意实际 I4e accepted 普通 CanvasConnection 也是 id/fromNodeId/toNodeId + shortId，Director 的 semantic/dependency/io 是独立 DirectorRelation/投影层。不能把被取消的大整数实验的通用 Port 方案当作当前必要迁移范围，也不能将三种专业关系降级成普通连线；验证投影/绘制/顺序/持久化。旧 normal Chrome origin 数据格式不兼容，样本复制或新独立 workspace 验证；用户实际数据不覆盖，不扩大到通用导入备份项目。

原 Canvas Agent 保留 Codex app-server、线程历史、审批、Skill、@节点、MCP、Director REST/运行语义。v1 packages/workbench/src/components/agent/canvas-mcp-bridge.tsx:31,52–79,111 为 /canvas/state/activate/result、请求 projectId、cancel、插件工具发现/执行；lib/agent/plugin-tools.ts:36–71 scope binding、schema、AbortSignal；shared/canvas/tools/plugin-tools.ts 定义 plugin_tools_list 及绑定 UUID。可考虑单一 Canvas transport adapter 复用 v1 CanvasSession/transact 和插件 commands，旧 Agent 仍管 Codex 与领域工具，不同时启用两套写画布通路。v1 components/agent/agent-panel.tsx:72–78 现有 chat/history/external tabs 固定实现；未发现直接替换右侧聊天的公开 Agent tab 扩展。需比较插件 panel/workspace layout 与最小原生 panel 接点，维持原 Agent 使用体验；不把上游 AI SDK chat 直接替换原 Agent，不新建 CODEX_HOME。插件工具需真实发现、项目绑定、readOnly 及权限/回执测试，不能仅以 MCP 协议同名宣称兼容。

## 4. Gateway：两条接入，不重造执行服务

上游 builtin.ts:96–99 callScripts 支持 capability/source；shared/models.ts CallScript；model-runtime/src/script.ts:24–50 ScriptArgs 具有 images/videos/audios/options，PluginHttp/request 支持 HTTP GET/POST、blob 等。这比旧版更利于接入，仍不等于完整 Gateway 兼容。builtin.ts:168–200 的 SDK models.generateImage/generateVideo/submitVideo 是严格 schema、prompt/references/size/count/seconds 等有限参数；tasks.read handle UUID/有限终态；内建 API 不能直接表达所有 workflow schema、任意 node binding、LoRA、多模态引用、输出、preview/cancel。不要让其截断输入或丢失执行回执。

建议 Gateway 服务现有 Node 模块原地保留；前端新增自主 Gateway 插件，以 nodes+custom Panel+canvasSideTabs+settings+commands+agentTools 接入，不从 UI 直接调用 ComfyUI。简单标准图/视频模式可用调用脚本转已有 Gateway API；复杂工作流/自定义参数走独立插件 Gateway typed client（free-workflows schema/import、上传、submit、任务、预览、结果），保持同一执行服务/Hive gate。API URL/CORS/本地代理/资产存储需实测，插件对通用媒体写入只确认 images.store 与 media.read、canvas asset capability；视频/音频存入与重开归属需验证。不要因 v1 有 model-runtime 重写 Gateway。现有前端耦合扫描：canvas-free-card-panel、canvas-side-panel、project、use-plugin-host、canvas-node-generation/prompt-panel、super-resolve、model-picker、local-gateway-sync、resource-center/setup/reconnect、agent-site-tools、PoseAtlas、image/video 页面及 services/api/{image,video,audio,free-workflow,resources,gateway-status} 等；按用户实际使用与 P2 边界确认，非必要 update/skin-unlocks/第三方创作功能不搬。旧 SDK 兼容层只在明确实际需求时建立，不复制整套旧前端。

## 5. 迁移判断和 P4b 门

B 优先（有条件）：原始上游的 v1 框架持续跟踪，保留自主 Gateway+Canvas Agent/Director 服务，以插件接入为先；必要核心补丁最少、独立可重放。A 作为备用基线/对照，不丢弃 I4e。上游官方 3D Director Desk 保持原插件，后续作为专业 Blocking 候选，不替换 Blender 或领域权威，不在本轮扩展场景功能。

静态研究已证明候选扩展点存在，而非实现可行性已验证。建议 P4b 在独立方案/实验边界先冻结最小证明矩阵，用户授权后进行非生产、无 GPU PoC；如视为代码整合，必须经用户确认进入 P5 的前置实验，不能在 P4 偷跑代码。测试 1 原生 v1 启动/插件节点编辑/事务/重开；2 Gateway 用现有图、编辑、H3 多模态真实 registry fixture + mock 回执覆盖 schema、上传、绑定、任务进度/取消、结果回写/恢复，无真实 ComfyUI POST；3 复用原 Agent 的读工具、@节点、thread/Skill/审批，不新增认证，真实模型调用另授权；4 导演副本最小 S1/短引用/专业关系/历史 Take 查看、布局拖动/刷新，不触发生成、不改权威 Story；5 3D Desk 原样可用/Agent 工具只读（可选独立验收）。B 的硬门是复杂 Gateway 不退化、原 Agent 交互可保留、领域与数据不破坏、核心补丁受控；失败才考虑 A 或分段。正式切换必须后续授权。未运行 v1、未装依赖、未编译、未连接新 Agent、未测试 GPU 或迁移数据；工作量未定量到人时。P4a 不签 B 已可生产。
