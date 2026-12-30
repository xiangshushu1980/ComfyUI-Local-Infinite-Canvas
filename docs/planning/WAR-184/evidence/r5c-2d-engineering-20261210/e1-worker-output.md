## WAR-184 R5c-2d-E1 只读核查

### 范围与结论

本次按要求读取了三份 WAR-184 文档，以及下列定点源码；没有读取全历史、运行测试、调用模型/API或操作服务。

检查基于 checkout HEAD `7f949537e208b274ef8d4181012996e6b7245fd2`。当前分支为 `war-35-schema-freeze-review-20261114`；工作树有大量未提交和未跟踪内容，结论只能描述这个 HEAD 与当前可见文件，不能据此断言生产部署版本。

**关键发现：仓库源码里没有当前原生 PI `ToolLoopAgent` 实现。** 本 checkout 的 Canvas Agent 主链是 Codex app-server；因此，“当前 PI/ToolLoopAgent 对普通主会话、Side 与 Node Talk 的路由及消费”在这份源码中无法核实。以下对现有 Codex/Canvas 路径的描述不能代替对 PI 运行环境的核查。

### 需求与实际实现

| E1 项目 | 源码证据与判断 | 局限、可复用点 |
|---|---|---|
| **专业 Skill 的来源、加载、注册、调用** | 本 checkout 的 Infinite Canvas 插件目录只列出 `canvas` 与 `open-canvas` 两个 Skill；前者说明如何调用画布工具，后者说明如何打开/连接画布。见 [canvas/SKILL.md](/home/sean/projects/canvas-lab/infinite-canvas/plugins/infinite-canvas/skills/canvas/SKILL.md:1)、[open-canvas/SKILL.md](/home/sean/projects/canvas-lab/infinite-canvas/plugins/infinite-canvas/skills/open-canvas/SKILL.md:1) 和插件文件清单 [README.md](/home/sean/projects/canvas-lab/infinite-canvas/plugins/infinite-canvas/README.md:1)。Codex 原生 Skill 枚举经 `skills/list`，站点工作区为 `ensureSiteWorkspace(...).workspacePath`，详见 [codex.ts](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/agent/codex.ts:137)；可在浏览器 UI 选取并随一次 turn 显式传入，HTTP 端校验 Skill 路径、名称与启用状态，详见 [http.ts](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/server/http.ts:320) 和 [codex-client.ts](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/agent/codex-client.ts:866)。 | **源码已证**：有原生 Skill 列举、开关、显式单次调用路径；**真实加载未知**：插件是否安装、哪些 Skill 实际注册、每轮完整 Skill 正文是否被消费，均无当前运行证据。WAR-89 Director Skill 是候选/研究材料，不能当成当前已加载 Skill。专业 Skill 在实际注册后可复用原生选择与调用链；目前没有证据证明它们能在主会话即时创作中被调用。 |
| **当前 Agent 运行入口及与 PI 的关系** | `canvas-agent/package.json` 依赖 `@openai/codex`，未见 PI/ToolLoopAgent 依赖；[Codex MCP 注册](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/server/mcp.ts:9)注册画布工具，[HTTP turn 路由](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/server/http.ts:320)调用 `runCodexTurn`。目录内定点检索未发现 `ToolLoopAgent`/PI 实现。 | **源码已证**：本 checkout 的产品链为 Codex app-server。**部署、运行未知**：不能据此判断用户所指 PI 是否在另一个宿主、分支或运行时中执行。需 Chat 对当前 PI 入口另行定位。 |
| **工作区源、全文 Markdown 读取与消费** | 工作区路径是 Codex thread 的 `cwd`；初始化会创建或补写 `AGENTS.md`，见 [config.ts](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/config.ts:40)。MCP 画布工具表含状态、选区、导出快照、文本节点等，没有通用 `read_file`/`read_text` 工具，见 [schemas.ts](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/canvas/schemas.ts:10)；快照通过 [compactNode](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/canvas/tools.ts:14)将 `metadata.content` 超长文本压成前 120 字加省略号。Codex cwd 中的原生文件读取能力属于另一套 Agent 能力，当前源码没有证据表明某次对话实际读取了工作区全文。 | 有**结构化画布读取**与 Agent 工作区路径可复用；但**全文+专业 Skill 即时创作未证**。目前可见的画布工具快照会截断长内容，不能作为全文消费的证据。缺少当前 PI/ToolLoopAgent 的 workspace source 注册与全文读取调用链。 |
| **作品与会话上下文、恢复** | 主聊天按 Codex thread 建立、读取与恢复；`/agent/codex/threads/:threadId` 读取历史，`resume` 恢复线程，见 [http.ts](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/server/http.ts:290)。turn 消息可附带画布节点引用、图片及 Skill 标记，并通过 message metadata 与 thread/turn 绑定，见 [local-agent-panel.tsx](/home/sean/projects/canvas-lab/infinite-canvas/web/src/components/agent/local-agent-panel.tsx:671) 与 [message-metadata.ts](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/agent/message-metadata.ts:25)。SSE 有有限的活动 turn 回放缓存，见 [session.ts](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/canvas/session.ts:440)。 | 可复用的是 thread 恢复、节点引用及消息附件元数据。它们证明的是**会话和引用的存取路径**，不证明跨场共享的故事理解、采用/否决决定、定位依据或媒体观察已组织成作品层知识。回放缓存也不是持久作品知识层。 |
| **普通主会话、Side/Node Talk 与旧分析工作流的区别** | 可见主聊天是统一 Codex thread UI；Canvas 侧栏源码展示节点/素材筛选与定位操作，见 [canvas-side-panel.tsx](/home/sean/projects/canvas-lab/infinite-canvas/web/src/components/canvas/canvas-side-panel.tsx:153)。当前源码检索未找到 Node Talk 或按节点创建对话/恢复会话的路由。 | **未证**：Side/Node Talk 是否存在于目标 PI 部署、是否与主 thread 共享上下文或作品状态。旧分析工作流不能作为当前约束；本轮不把三 Agent 或固定分析阶段作为基线。 |
| **作品层可定位依据与 B 共享理解对照** | 已有 `AgentCanvasReference` 可保留节点 ID、标题、类型及部分文本；画布节点 ID 可用工具定位。 | **缺少证据**：现有机制没有证明专业判断能绑定源版本、原文位置、采用/否决决定及影响范围，也没有证明恢复会话后可以定位这些依据。不能据此判定 A+ 或 B 的工程支持，更不能声称专业质量。 |

### 证据等级与建议

- **源码/接口**：Codex Skill 列表、选择及 turn 传递已证；MCP 工具注册与画布状态调用已证。通用本地 Markdown 读取、PI ToolLoopAgent 路由以及作品层依据消费路径未证。
- **部署/真实运行**：本轮没有部署或当前运行证据；Skill 实际注册、PI 服务状态、主会话/Side/Node Talk 路由均为**未知**。
- **专业质量**：没有 A+ / B 的实际创作对照或成片评价，本核查不对质量作判断。
- **可复用点**：Codex Skill 原生枚举及显式调用、thread 恢复、画布节点引用、消息元数据可作为后续对照基础。
- **主要缺口**：先由 Chat 确认目标 PI 的真实运行入口及 Skill 注册/注入路径；再核对全文源读取、作品上下文恢复和依据定位能力。当前 checkout 中 Codex 画布工具的快照截断，不能据此推断 PI 的全文能力。

### 加载文件与局限

已加载文件：WAR-184 的 `r5c-2d-engineering-audit-plan-20261210.md`、`r5c-1b-final-knowledge-consumption-review-20261210.md`、`r5c-1a-m4-final-method-review-20261210.md`；插件 `canvas/SKILL.md`、`open-canvas/SKILL.md`；以及上述定点查看的 Codex Agent、Canvas 工具、会话与 UI 源码。

未读取完整历史或旧分析报告；未访问当前配置、凭据或服务。指定材料里记录的历史部署/实验信息不构成本轮当前部署证据。

### 需 Chat 复核

1. 本任务所称“当前原生 PI/ToolLoopAgent”的实际进程、源码版本与启动入口是什么？
2. 当前主会话、Side、Node Talk 是否共享作品源和会话，分别如何恢复？
3. 哪些专业 Skill 已真实注册，Skill 正文何时进入即时创作上下文？
4. 目标 PI 是否能读取全文 Markdown 与作品节点全文，还是受画布快照截断影响？
5. 现有作品数据能否定位源版本、段落/镜头依据、采用决定及实际媒体观察？