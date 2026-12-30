# WAR-42｜Canvas Agent × Blender 3D Blocking 集成方案（候选）

## 2026-11-18 · R2 四镜真实白模 + Canvas 图片证据阶段（最新）

用户批准 Remote Desktop Commander 审核后，ChatGPT 已向 Eric **原有 Canvas Agent 测试线程**提交来源冻结的 WAR-42 R2 四镜 SceneSpec 建模任务，实际调用 Blender MCP `execute_blender_code`，在独立名称的 Blender 5.2.3 场景内生成 **47 个对象、1 个 .blend、4 张 Shot02/03 Workbench 静帧及 JSON 射线检查报告**。已逐一核对实际产物、尺寸、文件 SHA。随后使用真实 Canvas Agent 原生 `canvas_apply_ops`，向同一浏览器测试画布仅追加 **4 张标记为失败候选的 image 节点 + 1 张专业审阅结论 text 节点**。API 独立回读核验当前 `BjDW-xgNb_3E5WpH1QZj3` 为 **12 节点、0 connections**，原七节点保留，四图均绑定当前 R2 Shot02/03 的 sourceSha/pilotRevision、原图 SHA 与关键帧。

**质量审阅：NOT ACCEPTED。** Shot02 f18“首次显露”与 f35“蓝夹再次遮挡”均有 8/12 条 K 区域采样视线被纸叠阻隔，蓝夹未形成预期的遮挡变化；Shot03 f41/f61 均有 6/12 条被纸叠阻隔。查看四张原始静帧后，Shot02 人物占画面过多、钥匙观看中心不突出，Shot03 双人及桌面虽在画面但钥匙与连续动作阅读不足。射线和采样投影仅为低模结构证据，不是观众识别、真实演技、连续动画或专业批准。**下一轮先修正纸叠/K/蓝夹三状态几何，再重新推敲镜头；不得静默将失败候选变成已批准 Plan。** 第一版保留为负例，建议后续 v0.1 独立目录与差异验证。

**限定**：当前图像通过 Agent 的 `canvas_get_state` 元数据和项目回读已验证节点存在；该 API 会将长 `metadata.content` 截为 120 字符摘要，故浏览器侧最终像素呈现仍待日常 Chrome 实际核验。没有运行 H3/ComfyUI，没有修改生产代码、共享 MCP 配置、正式 WAR-35 Schema、已批准 DirectorPlan 或旧 WAR-95 八镜工程。所有 .blend 与原 PNG **仅留 Eric 本地、不纳入 Git**。

权威详细记录：`docs/validation/WAR-42/r2-four-shot-3d-v0/review-20261118.md`；入口 `docs/validation/WAR-42/r2-four-shot-3d-v0/README.md`；Canvas 图片导入确认 `docs/validation/WAR-42/r2-four-shot-3d-v0/canvas-evidence-import.json`（SHA-256 `38cb8570f9d70151c9367f761c5a44986a3e6e775d9284a2fc5a220f37191e4e`）。

## 2026-11-18 最新进展｜真实 Agent → Blender → Canvas 同线程技术烟测 PASS

**现有 Agent 配置未作修改，重复新建的第二个测试线程 Blender MCP 就绪且真实工具调用成功。** 同一个 Canvas Agent 模型回合验证了当前四镜测试画布的 Shot02 来源绑定、实际调用 `mcp__blender__get_scene_info`，并使用 `canvas_apply_ops` 将标记为 `studyOnly=true` 的 WAR-42 文本烟测卡写回同一画布。外部回读确认：原六节点 ID、来源 SHA 与版本仍匹配；新增一张卡后总计 7 节点、0 连接，未修改正式导演 Plan。Blender 场景仍是默认 Cube/Camera/Light，**不是新的 Shot02 3D 白模、机位预演或可读性证据**。

详细唯一验收正文：`docs/validation/WAR-42/README.md`；原始结构化确认 `docs/validation/WAR-42/20261118-agent-blender-canvas-smoke.json`，SHA-256 `cfa6341843bc687e2d9a3df13a485846905a552803e5660a5903fe0ea6336344`。首轮 Blender 30 秒超时仍保留为**间歇性未定位问题**；`cua_repl` 独立仍 30 秒超时。无需立刻改共享 timeout；下一步进入 **R2 四镜 Shot02/03 → 带来源的 3D SceneSpec → Agent 白模 → Canvas 静图/几何检查**。不得把旧八镜直接当作当前四镜。

## 2026-11-18 早期记录（历史状态）：配置已启用但当时线程未就绪

用户确认已启用；在 Eric 通过 Canvas Agent 已鉴权的 `GET /agent/codex/mcp` 只读检查得到 `name=blender, enabled=true`（未输出或更改密钥）。服务 `canvas-lab-agent/web/gateway` 全部 active；Agent `/health` `hasCanvas=true, clients=1, codexBusy=false`，当前会话 status=ready。**但当前会话 `mcpStatuses` 仅显示 `codex_apps` 与 `infinite-canvas` 为 ready，未列出 Blender 的运行时 ready 状态。** 这不能否认配置已开启，但也不能认定当前线程实际调用 Blender 已成功。Canvas UI 文案明确 MCP 开关针对**后续对话**生效。

**2026-11-18 正式 Agent 新线程测试已执行。** 用户授权 ChatGPT 可对 Canvas Agent 新建/删除测试线程；ChatGPT 通过 Eric 的认证 Canvas Agent API 成功 `POST /agent/codex/threads/new`，返回 HTTP 200，线程 `01a1ed5f-85e1-74e2-9c17-e99b35c409eb`，当前 `status=warning`：`blender=failed`，错误为 `MCP client for blender timed out after 30 seconds`；`cua_repl` 同样 30 秒启动超时，`infinite-canvas=ready`、`codex_apps=ready`。旧线程 `01a1e38f-1df0-7ad3-9826-02e304cb66c0` 保留未删除。操作前已核验日常 Chrome 的画布 ID `BjDW-xgNb_3E5WpH1QZj3` 有原生六节点，无场景或画布写操作。

**诊断对照**：同一 Eric 的 Blender MCP pool_server.py 使用独立只读 `ClientSession.initialize()` 测得握手约 0.91 秒、`list_tools()` 约 0.02 秒，9 工具正常；不启动 Blender GUI、没有生产写入。共享 `~/.codex/config.toml` 的 `mcp_servers.blender` 未配置 `startup_timeout_sec`，继承值 `enabled=false`；Canvas Agent 的独立覆盖将其设为 `true`，客户端启动 30 秒超时。**故当前可证是 Canvas Agent/Codex 新线程内 MCP 启动超时，而非 Blender pool 在独立 MCP 客户端完全不可用。** 根因尚未确定，可能涉及并发 MCP 冷启动、Codex app-server 生命周期或启动预算；不能仅根据 30 秒错误断言调大超时必然有效。

**下一步（待专项变更确认）**：调查并验证 Canvas Agent/Codex startup path，优先寻找仅对本 Agent 生效的配置或测试方案；拟增大 `startup_timeout_sec` 时先说明共享 `~/.codex/config.toml` 影响面、备份/回滚和重启新线程的检查点，再执行。当前不修改共享配置、生产 Agent 源码、Blender 工程或真实 Canvas 项目。待 MCP 在真实 Agent 会话 `ready` 且只读工具通过，再实施 Shot → Blender → Evidence 的隔离测试画布联调。


2026-11-17。用户纠正：3D 必须接入现有 Canvas Agent 完整工作流，而非白模研究做完后仅“返回画布”。本轮只讨论方案，未授权生产改码或共享 MCP 启用。

## 已验证与待补
- WAR-95：独立客户端调用现有 Blender MCP + bpy，建白模、修改 Shot02 相机、运行几何检查、保存/重开、Diff 均通过；修订的摄影机质量失败。
- WAR-36 D0.5：当前 ChatGPT 基于候选 Skill 文本进行单例的专业判断演练，非正式模型/Agent 工作流验证。
- WAR-37：Eric 日常 Chrome 真实 Canvas 有一个 Beat、四 Shot、一个 Story Basis 的专业原生节点，Canvas Agent 已能定位 Shot02。
- 2026-11-12 Canvas Agent 指南显示 Blender MCP 当时 disabled；**2026-11-18 实时配置已复核为 enabled=true**。但当前线程未报告 Blender ready，尚无该线程真实调用 Blender 的证据。

## 应有的用户交互

1. 用户在画布 Shot02 或与 Canvas Agent 的对话中说：“用白模检查这个机位的钥匙可见性。”
2. Canvas Agent 从真实 projectId / nodeId / shotId 和 Director Plan 版本定位对象；Director Skill 判断是否需要 3D，并说明缺失的几何假设及可改范围。
3. Canvas Agent 通过 Blender MCP + bpy 在隔离工程中构建代理人物、道具、摄影机和关键时间点，输出静帧、.blend 引用、遮挡/构图证据及绑定的来源指纹。
4. 返回 Canvas：把预览与客观检查结果展示为 Shot 关联的 3D Blocking Evidence（不是第二份权威 DirectorPlan 或生成依赖 CanvasConnection），让用户看到并在同一 Agent 对话里追问。
5. 用户提出局部机位修订：Agent 只改允许对象、重新检查、显示前后静帧与邻镜影响；Director Skill 判定值得保留还是拒绝；正式 Review/批准继续沿 WAR-35/42 受信机制。

## v0 首个真实集成验收

在明确授权的隔离测试画布内跑一次“真实 Canvas Agent → 真实 Blender MCP → 关键静帧+检查摘要 → Canvas 可见 Evidence 节点 → 画布上继续反馈”的完整链。只使用 CPU，不运行 H3/ComfyUI，不改正式 Skill/Schema/旧已批准 Plan。先验证 Agent MCP 访问权限、WSL/Windows Blender 资源路径、池清理、图片被浏览器正常读取、Shot ID 的可靠映射。WAR-95 旧八镜数据不得伪装成 WAR-90/92 新四镜；若尚无新四镜足够的 scene-spec，可以先做明确标记的纯技术烟测，随后补真四镜映射。初期不要求可编辑 Web3D Viewer 或自动多机位优化。

## 任务归属与下一动作

- WAR-36：Director Skill/Shot Planner 的触发条件、3D evidence 投影、Quality/Scope/Impact 和专业解释。
- WAR-37：在真实 Canvas 卡片/Panel 上如何触发与查看 3D Blocking 证据。
- **WAR-42：Canvas Agent ↔ Blender MCP ↔ Canvas 可视 Evidence 的真实端到端工具集成；正式权限/版本/审批/恢复分阶段验收。**
- WAR-94：总控；WAR-95 保持 Done。

**当前最新停点**：Agent → Blender 查询 → Canvas 文本证据节点的同线程真实工具链已通过，详见本文件开头和 `docs/validation/WAR-42/README.md`。下一步是从当前 R2 四镜原文构造可追溯、显式列未知的 SceneSpec，并用 Blender 真正建立 Shot02/03 白模、出关键预览帧及几何检查，再在 Canvas 以可视证据节点关联；此阶段尚未执行。暂不修改共享 MCP 配置或生产代码，正式 Review/批准仍在后续门槛。
