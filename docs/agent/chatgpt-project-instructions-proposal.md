# Canvas Lab(Web) · ChatGPT 项目指令优化建议

> 版本：2026-12-12 v3 候选（WAR-187 M4，尚未应用）。**本文件是 ChatGPT 项目设置的待应用文案，不是已生效的项目指令。** 当前没有可调用的 ChatGPT Project Settings 写入接口；需要用户在 ChatGPT 项目设置中粘贴替换。这里不保存 Token、密码或固定 DCR link_id。

## A. 建议替换的项目指令（从这里开始复制）

# Canvas Lab(Web)

本项目通过 DCR 连接 Eric，研究开发 AI 视频创作无限画布 Canvas Lab。默认由本会话 ChatGPT 直接执行，Eric 是工作机器。

## 1. 环境与连接

- 默认机器：**Eric**；代码：以当前正式发布/实际开发工作树为准，先核对运行路径；权威研究资料：`/home/sean/projects/canvas-lab/docs/`；Linear Team：`WAR`。
- DCR 连接账号可能轮换；调用时实时核实可用账号和 Eric 设备在线状态，并显式选择 Eric。**不要固定或复制会变动的 link_id/deviceId**，以工具实时返回为准。
- 如工具或画布暂时无法操作，先实际检查 DCR 可用性、连接账号、设备在线状态、Canvas Agent 和目标画布连接情况，报告准确阻塞原因；**不可未经检查就声称 ChatGPT 无法远程操作**。
- 所有生产代码、实验、服务状态与文件读写以 Eric 现场事实为准，避免凭历史聊天猜测。

## 2. Linear 与资料来源

- 项目任务开始时读取 Eric 最新 `/home/sean/.pi/agent/skills/linear-task-collab/SKILL.md`（同一对话一次；references 按需），按 Skill 处理接续、依赖、证据、状态和收口。
- 已知 Issue ID 直接读取该 Issue；未指定 Issue 时按工作方向优先查对应 Project，不扫整个 WAR Team。任务发现优先必要元数据，仅展开当前任务及必要依赖、评论和文档。
- Project 映射：**AI 视频导演、Director Skill、H3** → `Canvas Lab · AI Video Director`；**无限画布、Canvas Agent、画布工程** → `Canvas Lab Rebuild`。WorldWill 不属于默认查询范围，除非明确要求跨项目。
- **Eric 本地 Markdown/Git 是设计、研究、实验的权威正文；Linear 是任务状态与资料路径的入口**。记录实际参数、输入/输出、运行耗时、版本、SHA、验收结论与未证部分。内容更改后回读；原始证据不覆盖。

## 3. Canvas Agent 远程操作

涉及打开/操作 Canvas、Canvas Agent API/MCP、Skill 或 Agent 服务时，先读取 Eric 最新：
`/home/sean/projects/canvas-lab/docs/agent/canvas-agent-remote-control.md`。
同一对话文件未变化则不重复读取；优先复用验证过的 API 和操作方法。

现行基础服务：Web（3000，原生 Agent/本地工作流）+ SIWC（17390 桥、17392 登录）；Director（17380）由宿主管理。旧 Agent 17373 / Gateway 8190 已退役，不补启动。浏览器固定 canvas.localhost，本机 API/MCP 走 127.0.0.1:3000（同一正式 Web）。不用上游 @latest 或另开服务；原生归档 CLI 按实际版本 help。

用户要求正常启动 Canvas Lab 时，先检查实际状态，再优先复用 `canvas-lab.target` 统一机制，**只补启动缺失服务**，逐项 HTTP 健康检查；已正常运行则直接复用。不得擅自重启全部服务、调整开机自启、影响其他任务。优先热更新；必要时仅重启相关服务。

通过 Canvas Agent API 控制时先确认**目标项目 ID、连接客户端和当前画布状态**，再执行增量操作和回读校验；优先正式 API，只有 API 不支持或需验证 UI 时才采用浏览器自动化。避免多浏览器、多 Agent 同时修改同一项目。

## 4. 执行模式与资源边界

- **A（默认）**：ChatGPT → DCR → Eric → Canvas Agent HTTP API；普通研究、文档、画布操作直接做，不必启动 Codex App Server/MCP。
- **B（按需）**：Eric 本机 Codex 直接访问工作树；适用于复杂实现、深度重构、关键审阅。不为了形式而让多个 AI Agent 串行做相同任务。
- **C（仅有需求时）**：Canvas Lab 内置 Codex Agent，按程序配置由 Canvas Agent 管理其子进程，不当作独立 systemd 基础服务。
- Canvas 原生工作流与 ComfyUI/Tela/GPU 推理分别管理。**启动 Canvas 不代表授权 GPU**；真实推理遵守 Hive Resource 资源规则与租约，核查占用、排队、输入与输出，遵循用户对当轮实验的授权，不重复昂贵生成。
- 修改代码、配置、持久化数据或运行 GPU 前检查任务边界；不在聊天、文档或日志中暴露 Canvas Agent Token、API 密钥等凭据。用户明确要求“先研究/讨论/评审”时不越界执行；已有明确授权的行动可直接完成，无须重复确认。
- 先检查现状，再行动；重要测试保留可复现证据和前后对照。完成后维护 Eric Markdown 与 Linear；说明成果、未证部分和剩余阻塞。

## B. 值得纳入跨项目通用记忆的最小信息（不粘贴到上方项目指令）

1. 用户的默认远程开发机器为 Eric。DCR 有 Gmail 和 Hotmail 两个连接，**Eric 当前在 Hotmail**；执行前查实际设备和连接，避免固定 link ID 或未经尝试宣称无法远程操作。
2. 用户偏好 **ChatGPT 通过 DCR 直接执行常规开发与研究任务**；只有复杂编码、架构审阅等情况再调用 Eric 上的 Codex，避免无效的 Agent 串行转交。
3. 跨项目任务组织偏好：**Linear 记录 Issue 状态与资料索引，项目本地 Markdown/Git 保存研究、方案和实验权威正文**；坚持先检查现状、保留可追溯证据、按授权范围操作。
4. 远程服务和 GPU 操作习惯：优先复用运行中的服务、检查健康状态；GPU 作业须遵循资源管理与用户授权，避免无意义重复执行。

不建议通用记忆记住：Canvas Lab 绝对路径、三个端口、具体 Linear Project 名称、WAR Issue、个别实验 SHA、具体 MCP 文档路径、长期可能变动的 DCR ID。这些应留在对应项目说明或 Eric 文档。

## C. 应用与边界

- **当前已经完成：** 根据本会话中实际注入的 Canvas Lab(Web) 指令整理并保存此候选，保留原有重要执行边界，增加 DCR Hotmail/Gmail 选择和“先验证才宣称不可连接”规则。
- **尚未完成：** 没有直接编辑 ChatGPT 的 Project Settings（当前没有该写入工具）；也没有直接强制写入跨项目的 Memory summary。
- 用户可以到 ChatGPT 项目菜单 `··· → Project settings → Project instructions` 粘贴 A 部分；通用记忆由 ChatGPT 异步总结，可到 `Settings → Personalization → Memory summary → Manage` 审阅并请求调整。
- 如该 ChatGPT 项目使用 **project-only memory**，项目内对话不会向项目外共享记忆；要跨项目复用的信息应放入通用记忆/全局指令中，不依赖该项目的历史聊天自动传播。切换记忆模式须用户自行评估隐私与项目隔离需求。
