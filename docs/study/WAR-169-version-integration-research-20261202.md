# WAR-169 · 独立版本整合专项：上游 Infinite Canvas 研究（阶段 1）

日期：2026-12-02  
状态：**阶段 1 只读研究完成；尚未作出最终整合决策。**  
所属项目：Canvas Lab Rebuild  
关联任务：WAR-169；Related to WAR-159（不设阻塞）

## 1. 研究范围与证据边界

本阶段只研究原始 Infinite Canvas 当前上游、插件系统、Agent 接入与 3D 导演台，并与 Eric 当前 Rebuild checkout 的源码和权威资料对照。未修改应用代码、依赖、服务、Gateway、ComfyUI 或画布数据；未启动/重启服务，未执行 GPU 推理。

来源分层：

- **上游事实**：`basketikun/infinite-canvas` GitHub 当前 main、v1.0.0 文档及源码。核查时 main HEAD 为 `a848b4694c81409992bff6950a188a8c97ec6e1b`（2026-11-27）。
- **本地事实**：Eric `/home/sean/projects/canvas-lab` 当前工作树源码、VERSION、README、CodeGraph 和本地 docs。CodeGraph 在本阶段开始时有 6 个待索引新增文件，已刷新索引；这是派生索引维护，不是应用源码修改。
- **历史材料**：`docs/feature-audit.md`、`docs/restart-baseline.md`、`docs/agent-boundary-audit.md`、`docs/current-code-map.md` 和 `docs/study/web3d-blocking-workbench-survey-20261117.md` 等均按其记录日期和基线使用，不把历史快照冒充当前运行验收。

## 2. 上游当前架构

### 2.1 版本与重大变化

- 上游 `VERSION`：`v1.0.0`；CHANGELOG 将 v1.0.0 记为 2026-11-24。
- 核查时 main HEAD：`a848b4694c81409992bff6950a188a8c97ec6e1b`，提交日期 2026-11-27。
- v1.0.0 不只是旧版的常规升级。上游重新组织了工作台、服务、插件与 Agent 代码；CHANGELOG 明确说明 v1.0.0 不兼容 v0.20.0 及更早版本的数据格式，旧浏览器数据不会自动迁入。

### 2.2 Monorepo 结构

当前上游主要结构：

- `apps/cli`：本地工作台 CLI 和本地服务入口。
- `apps/web`：纯 Web 入口。
- `apps/desktop`：桌面入口。
- `apps/docs`：文档站。
- `packages/workbench`：共用工作台 UI。
- `packages/server`：本地服务、存储、插件管理和 MCP 桥接。
- `packages/shared`：共用数据与工具协议。
- `packages/model-runtime`：模型运行相关能力。
- `packages/plugin-sdk`：插件公共契约和运行时 SDK。
- `plugins/`：官方工作台插件。
- `agent-plugins/infinite-canvas`：供 Codex / ZCode 连接画布使用的 Agent 插件。

CLI 本地版和 Desktop 共用工作台与本地服务，数据写入指定 workspace 目录；纯 Web 使用浏览器存储。上游本地服务默认工作区为 `~/.infinite-canvas/workspace`，本地 MCP 连接到已启动服务。纯 Web 版不提供外部 MCP 连接。

**与当前 Rebuild 的差异**：当前项目仍是旧的 `infinite-canvas/web` 前端 + 独立 `infinite-canvas/canvas-agent` 服务 + 根目录 `comfyui-gateway` 的组合。上游 v1.0.0 是新的 monorepo 和本地服务架构，不能按目录级别直接合并。

## 3. 插件系统比较

### 3.1 上游 v1.0.0

上游有独立 `@infinite-canvas/plugin-sdk`，支持：

- 画布节点、节点工具栏、菜单、页面、设置、主题、布局和面板。
- 命令、扩展点、宿主能力与插件间扩展。
- Agent 工具（`agentTools`）和可验证的命令输入输出契约。
- 单文件轻插件与 TypeScript/React 构建插件两种形式。
- 本地插件管理、注册源、包安装/更新/启停和工作区插件目录。

官方插件清单包括主题、API 调用统计、多格式渲染器、WebDAV 同步、3D 全景和 3D 导演台。SDK 当前仍作为 monorepo workspace package，官方插件开发文档说明公共 npm SDK/示例包尚未正式发布；外部插件需要从源码构建 SDK 包。

### 3.2 当前 Rebuild

当前旧插件体系位于：

- `infinite-canvas/web/src/lib/canvas/plugin-loader.ts`
- `infinite-canvas/web/src/lib/canvas/plugin-runtime.ts`
- `infinite-canvas/web/src/types/canvas-plugin.ts`
- `infinite-canvas/web/src/pages/canvas/hooks/use-plugin-host.tsx`
- `infinite-canvas/plugins/canvas/sdk/`

现有 `CanvasPlugin` 以节点定义为核心，加载远程/本地 JS 模块，宿主注入节点访问、画布操作、AI 生成、面板、事件和插件私有存储。没有上游 v1.0 SDK 的通用 `commands`、`agentTools`、`extensionPoints`、页面/设置/布局等完整扩展模型。

现有插件宿主还直接读取 Gateway 的工作流 schema（`/api/workflows/:id/schema`）和 LoRA 列表（`/api/loras`）。这说明 Gateway 已成为当前插件能力的一部分，后续抽离时必须保留清晰的适配契约，不能只搬走 HTTP 服务而遗失宿主依赖。

### 3.3 初步评估

- **可借鉴**：上游 SDK 的扩展点、命令、Agent 工具、插件生命周期与包管理模型，适合作为未来插件能力演进的参考。
- **不能直接替换**：当前旧插件与上游 v1 SDK 的接口、运行时和安装方式不同；整体切换会影响现有插件、Gateway schema/LoRA 能力和 Agent 节点操作。
- **暂不决定**：最终采用新 SDK、适配现有插件宿主，还是只移植部分扩展点，留待阶段 4 统一设计。

## 4. Agent 架构比较

### 4.1 上游 v1.0.0

上游将 Agent 分为两条共用画布工具定义的入口：

1. 内置聊天：在网页内通过 AI SDK `ToolLoopAgent` 执行模型请求与画布工具。
2. 外部 Agent：CLI 本地服务提供 stdio / HTTP MCP，工具调用通过 `CanvasSession` 路由到目标网页；`agent-plugins/infinite-canvas` 为 Codex / ZCode 提供连接插件。

上游 MCP 服务负责桥接，不运行 Codex、Claude Code 或其他 Agent 进程。插件可以通过 `agentTools` 扩展 MCP 工具。工具按 `projectId` 绑定目标画布，避免调用过程中切换项目后误写到其他画布。

### 4.2 当前 Rebuild

当前 `infinite-canvas/canvas-agent` 是独立服务，包含：

- Codex app-server 客户端和线程/turn 生命周期。
- MCP 服务及画布工具 schema。
- `CanvasSession` 管理浏览器客户端、项目路由、会话状态、工具请求、审批和结果回传。
- 前端 Agent 面板与 bridge 通过协议连接独立服务。

当前 Canvas Agent 仍是产品核心交互通路。现有 `nodeTypeSchema` 不自动支持任意插件节点；“浏览器安装插件”不代表 Agent 可以直接创建该插件节点。

### 4.3 初步评估

- 上游 v1.0.0 的 MCP bridge / 插件 Agent 工具机制值得研究，可借鉴其工具契约和项目绑定方式。
- 它不是当前独立 Canvas Agent 的等价替代：上游不负责启动/管理 Codex Agent 进程，也没有当前服务的线程、审批和会话治理边界。
- **当前不替换 Canvas Agent**。若要让 3D 导演台等插件工具被当前 Agent 调用，需要另行设计插件工具发现、schema、授权、项目/场景绑定与执行回执桥接。

## 5. 上游 3D 导演台（Director Desk）

### 5.1 已核实能力

上游 `plugins/director-desk` 是官方独立插件，不是无限画布主核心。它提供：

- 角色、场景、道具和机位的 3D 摆放。
- 导演视角与机位视角切换。
- 通过视口绘制角色/机位运动轨迹。
- 机位拍照，截图作为图片节点/媒体回传画布。
- 录制无声预演视频并回传画布。
- 环绕目标批量生成机位布局。
- 通过插件扩展点添加其他 camera layout。

它使用程序化人物。插件依赖 React Three Fiber、Drei、Three.js、Zustand 等，不是零依赖的小节点。

### 5.2 插件与 Agent 接口

插件入口 `plugins/director-desk/src/plugin.ts` 注册：

- 3D 导演台画布节点。
- `commands`：读取场景目标、应用镜头布局。
- `agentTools`：读取镜头目标、添加环绕镜头。
- `cameraLayouts` 扩展点：允许其他插件提供布局算法。

Agent 工具只覆盖读取可用目标和添加环绕机位；导演台必须先打开。它不承担 Story/Shot/Take 规划、DirectorPlan、正式候选审批、视频生成或导演决策。

场景数据以节点 `directorScene` metadata 和附件形式保存；插件使用 sandbox iframe + MessageChannel 与宿主通信，场景 ID 由 projectId 和节点 ID 组成。测试覆盖镜头布局、撤销、插件停用时拒绝迟到结果、场景保存失败/重试等逻辑；这些源码测试不等于实际浏览器渲染、交互性能或用户验收已通过。

包内 LICENSE 声明 MIT；GUIDE 说明编辑器改编自 `jiguang132/storyai-3d-director-desk`。若移植或重新打包，仍须保留版权、来源和许可，并核实被改编项目的具体许可链。

### 5.3 与当前 AI Director 的边界

当前 Rebuild 已有 `war37-director-preview` 插件，但它是绑定固定来源 SHA 的只读 Shot 证据审阅 UI，不是可编辑 3D 场景工作台。现有 `docs/study/web3d-blocking-workbench-survey-20261117.md` 与 `scene-asset-first-director-strategy-20261121.md` 也将 3D Blocking、场景资产和 Blender 作为独立研究方向。

**初步评估：Director Desk 是值得保留的 3D Blocking / 机位预演候选，但不是 AI Director。** 可重点复用其 3D 编辑器、场景数据持久化、机位布局、截图/预演回传和 Agent 命令契约；不把它的场景 schema 当作我们的 Story/Shot/Take 或 DirectorPlan 权威模型，也不以它替换自主导演能力。

直接安装不可行：其插件依赖上游 v1 SDK workspace，当前 Rebuild 使用旧插件 SDK；需要适配或移植，且需确认 Three.js 版本、React Three Fiber 依赖、场景数据边界和 Agent 工具接入。

## 6. Gateway 与上游的关系（仅阶段 1 结论）

上游 v1.0.0 官方插件目录与插件开发文档未发现原生 ComfyUI workflow bridge。其插件 SDK 提供通用模型调用与扩展点，但没有当前项目所需的 ComfyUI workflow registry、bindings、任务执行/预览和 Hive 资源租约契约。

当前 `docs/current-code-map.md` 将 Infinite Canvas / Canvas Agent 归为上游原有能力，将 `comfyui-gateway` 归为参考项目加入的 ComfyUI 工作流接入层。此归属是现有项目文档中的用户确认事实；具体文件级改动和提交级来源仍待阶段 2 审计。

因此，Gateway 应按独立模块研究，而不是等待上游加入 ComfyUI 支持，也不应把 Gateway 的 ComfyUI 特定能力塞入 Infinite Canvas 核心。阶段 2 必须进一步审计 Gateway 的调用方、运行依赖、Hive 资源能力和独立化边界。

## 7. 当前 Rebuild checkout 的核实事实

- 当前工作目录：`/home/sean/projects/canvas-lab`；根 `AGENTS.md` 明确说明这是基于 `ComfyUI-Local-Infinite-Canvas` 参考仓库的 Rebuild 工作树，不是 upstream-derived 的旧实现。
- 上游派生的旧实现目录：`/home/sean/projects/canvas-lab-backup`（目录存在）；`/home/sean/projects/canvas-lab-rebuild`（历史路径）当前不存在。旧实现的状态和与当前任务分支的关系留待阶段 3 审计。
- 当前分支：`war-35-schema-freeze-review-20261114`；HEAD：`d6b6731e44b21260885160bd9e6825a7ed274143`。
- 当前根 `VERSION` 与 `infinite-canvas/VERSION` 均为 `v0.24.3`。根 README 描述内嵌 Infinite Canvas 基于 v0.20.0；`infinite-canvas/CHANGELOG.md` 当前可见版本记录到 v0.20.0。版本标签、源码谱系与历史合并需在阶段 3 用 Git 历史核实，不能仅凭 README 推断。
- 当前 remotes：`origin` = `xiangshushu1980/ComfyUI-Local-Infinite-Canvas`；`fork-source` = `1314521gjy/ComfyUI-Local-Infinite-Canvas`；`infinite-canvas-upstream` = `basketikun/infinite-canvas`。
- 当前工作树有大量 modified / untracked 文件，包含应用源码、构建产物、研究文档和实验原始证据；本阶段没有清理、移动、覆盖、提交或合并任何内容。
- `docs/README.md`、`docs/current-code-map.md`、`docs/restart-baseline.md` 与根 `AGENTS.md` 的 Rebuild 约束是当前研究入口；`docs/feature-audit.md` 等带日期材料只作为历史审查证据。

## 8. 阶段 1 复用矩阵与暂定判断

| 领域 | 上游能力 | 当前本地能力 | 暂定复用判断 |
|---|---|---|---|
| Infinite Canvas 架构 | v1.0 monorepo、CLI/Web/Desktop、本地服务和新版存储 | v0.24.3 Rebuild + 旧 Web 结构 | 持续跟踪上游；不直接合并 v1.0；先处理数据与服务兼容风险 |
| 插件系统 | Plugin SDK、扩展点、commands、Agent tools、插件包管理 | 旧节点插件 SDK 与动态 JS loader | 借鉴契约/扩展点；是否采用新 SDK 留待阶段 4 |
| Agent | 内置 ToolLoopAgent + CLI MCP bridge | 独立 Canvas Agent + Codex app-server + MCP | 保留当前 Canvas Agent；选择性研究 MCP/插件工具桥接 |
| 3D 导演台 | 官方 Director Desk 插件 | 只读 Shot 证据预览；3D Blocking/Blender 独立研究 | 可作为可选 3D Blocking/机位预演候选；不替代 AI Director |
| ComfyUI | 未发现官方原生 workflow bridge | 独立 Gateway、工作流 registry/bindings/tasks | Gateway 自主维护，Hive 资源契约必须保留 |
| AI Director | 上游 Director Desk 不包含完整导演治理 | 本项目自有 DirectorPlan / Story / Shot / Take 路线 | 继续自主开发，不采纳第三方新增创作功能 |

这些是阶段 1 的研究结论，不是阶段 4 的最终整合批准。当前不授权合并、移植、改造插件 SDK 或切换运行环境。

## 9. 下一步

1. **阶段 2 · Gateway 独立化研究**：对照 `fork-source`、`infinite-canvas-upstream` 和当前工作树，审计 Gateway 的有效修改、调用方、依赖、API、任务/预览、工作流 registry/bindings，以及 Hive 资源检查/租约的真实接入点。只读研究，不改代码、不安装依赖、不提交 GPU。
2. **阶段 3 · 内部版本审计**：在掌握 Gateway 来源后，盘点当前根仓库、`canvas-lab-backup`、所有 worktree/任务分支、正式运行目录及未提交成果；逐项建立来源、依赖、冲突和保护清单。不得清理或移动现存成果。
3. **阶段 4 · 整合方案设计**：综合阶段 1–3，形成模块/文件级整合基线、采用范围、合并顺序和冲突策略，提交用户确认。未经确认不进入代码整合。

## 10. 主要来源

### 上游

- Repository: https://github.com/basketikun/infinite-canvas
- Main commit: https://github.com/basketikun/infinite-canvas/commit/a848b4694c81409992bff6950a188a8c97ec6e1b
- Plugin guide: https://github.com/basketikun/infinite-canvas/blob/main/apps/docs/content/docs/development/plugin-development.mdx
- Agent/MCP guide: https://github.com/basketikun/infinite-canvas/blob/main/apps/docs/content/docs/development/canvas-mcp.mdx
- Plugin catalogue: https://github.com/basketikun/infinite-canvas/blob/main/plugins/README.md
- Director Desk guide: https://github.com/basketikun/infinite-canvas/blob/main/plugins/director-desk/GUIDE.md
- Director Desk source: `plugins/director-desk/src/plugin.ts`, `src/components/studio.tsx`, `src/lib/scene-data.ts`, `src/api/camera-layouts.ts`, `src/tools/orbit.ts`, `tests/layouts.test.ts`, `tests/scene-data.test.ts`, `LICENSE`

### Eric 本地

- `AGENTS.md`
- `docs/README.md`
- `docs/current-code-map.md`
- `docs/restart-baseline.md`
- `docs/feature-audit.md`
- `docs/agent-boundary-audit.md`
- `docs/agent/hive-comfyui-dcr.md`
- `docs/study/web3d-blocking-workbench-survey-20261117.md`
- `docs/study/scene-asset-first-director-strategy-20261121.md`
- `infinite-canvas/web/src/lib/canvas/plugin-loader.ts`
- `infinite-canvas/web/src/types/canvas-plugin.ts`
- `infinite-canvas/web/src/pages/canvas/hooks/use-plugin-host.tsx`
- `infinite-canvas/canvas-agent/src/canvas/session.ts`
- `infinite-canvas/canvas-agent/src/server/mcp.ts`
- `infinite-canvas/canvas-agent/src/agent/codex-client.ts`
- `comfyui-gateway/src/` and `comfyui-gateway/workflows/`（阶段 2 再展开）

## 11. 补充核查：第三方作者的新官方产品线不是原始上游

为避免把两个都称为「v1.0」的产品混为一谈，进一步检查了第三方仓库指向的 `wujie-canvas-official-plugins`：

- `1314521gjy/ComfyUI-Local-Infinite-Canvas` 的 GitHub metadata 标记 `fork=false`，默认分支 main 最新提交为 `cd784cec6628f4fe9caa49ff6bb960570bc099f1`（2026-12-01）。仓库说明明确将旧版标为永久停更，并指向作者的新「无界画布 v1.0」插件化产品线。
- `1314521gjy/wujie-canvas-official-plugins` 是新产品线的**插件发行仓**，不是核心源码仓。其 README / PROVENANCE 明确：核心与插件维护源码分别在私有 `wujie-canvas-core`、`wujie-canvas-plugins`；公开仓只发布插件目录、纯客户端 JS 和带 SHA-256 的插件 zip 产物，不包含核心源码或 Gateway 源码。
- 该发行目录有 `model3d`（图片转 3D 场景）和多种工作流插件；`model3d` 是生成/修复 3D 场景的工作流插件，不等同于 `basketikun/infinite-canvas` v1.0.0 的 `director-desk`（交互式场景摆放、机位布局与预演）。
- 新产品线的插件包可同时包含 Canvas 与 Gateway 两侧入口，并通过插件目录记录兼容版本、权限、资源、URL 和 SHA-256。这可作为**插件分发/双侧扩展的架构参考**，但源代码不可见，不能作为本项目的直接代码来源。

因此，本专项必须区分：

1. **持续跟踪的公开上游**：`basketikun/infinite-canvas`，当前 v1.0.0，含官方 `director-desk` 插件。
2. **第三方旧集成仓库**：`1314521gjy/ComfyUI-Local-Infinite-Canvas`，旧版永久停更；本项目当前 Rebuild 来源之一，需提取 Gateway 后降为历史参考。
3. **第三方作者的新私有产品线**：`wujie-canvas-core` / `wujie-canvas-plugins`（私有源码）及公开插件发行仓 `wujie-canvas-official-plugins`。只作为高层插件包结构参考，不作为本项目的上游，也不采纳其新增创作插件。

此补充不改变阶段 1 的暂定结论：公开上游继续跟踪；第三方旧版不再作为维护基线；第三方新产品线不纳入本项目代码来源。阶段 2 仍只审计当前本地第三方旧版中确有必要的 Gateway / ComfyUI bridge，并保持 Hive 资源约束。
