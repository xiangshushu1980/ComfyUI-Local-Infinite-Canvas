# Canvas Agent 远程启动与操作验证（2026-11-12）

## 目的与边界
从 ChatGPT 通过 DCR 访问 Eric，验证无需预先打开画布时能否自动启动 Canvas Lab、检查 Skill/MCP、连接浏览器并操作画布。依据当前 Eric 源码及运行态；不修改原始 Skill、MCP 共享设置、项目源码、GPU 工作流，不执行媒体生成。

项目：`/home/sean/projects/canvas-lab`。Canvas Agent 独立对话工作区：`/home/sean/.infinite-canvas/codex-workspaces/canvas-agent`，不是源码目录。仓库已有未提交变更，验证前未清理。

## 启动验证
- 执行 `systemctl --user start canvas-lab.target`（本次启动，不做 `enable`）。
- 子服务：`canvas-lab-web.service`（127.0.0.1:3000）、`canvas-lab-agent.service`（127.0.0.1:17373）、`canvas-lab-gateway.service`（127.0.0.1:8190）。
- Web HTTP 200；Agent `/health` HTTP 200，Agent 会话初始化为 `ready`。
- Gateway `/health` 返回 `status=ok`，但 ComfyUI `reachable=false`；启动阶段有节点清单扫描/备份提示，未验证媒体生成。Gateway 扫描状态会变化，不能据此判定完整生产可用。

## Skill 与 MCP
- 使用 Canvas Agent 自身带凭据的 `GET /agent/codex/skills?forceReload=1`：47 个 Skill 条目，错误 0；`linear-task-collab`、`project-docs`、`comfyui` 已启用。其余启用/禁用状态由现有用户配置决定。
- `GET /agent/codex/mcp`：`infinite-canvas` 被 Canvas Agent 强制启用；`codegraph` 与 `hindsight` 被 Canvas Agent 独立覆盖禁用；`blender`、`cua_repl`、`hindsight-direct` 未启用。
- 实时 `/health` 的会话 MCP：`infinite-canvas: ready`，`codex_apps: ready`。
- API 实现支持读取与开关 Skill/MCP，开关应以新建或恢复的 Agent 线程为生效边界；本次**没有修改任何 Skill/MCP 开关**，也没有触发模型轮次来证实某一 Skill 实际指导模型回答。

## 画布读写的实际验证
1. 先在 Eric 启动独立的临时 Chromium profile，访问 `/canvas?mode=new`，通过本地 URL fragment 临时传入 Agent 地址和 token；Web 消费 fragment 后建立 Agent 连接。
2. Agent 健康响应 `hasCanvas=true`、`clients=1`。
3. 通过 Agent `POST /api/tools` 实际调用 `canvas_get_state`，新画布节点数 0。
4. 调用 `canvas_create_text_node`，成功出现 1 个真实文本节点；再读状态确认。
5. 调用 `canvas_delete_nodes`，再读状态确认节点归零。退出并清理临时浏览器 profile；未留下测试画布在正常浏览器。
6. 使用 Windows PowerShell `Start-Process` 打开 `http://localhost:3000/canvas?mode=recent`，并通过仅在本机使用的 URL fragment 执行 Agent 自动连接（token 不写入记录）。Windows 浏览器的真实画布成功连接：`hasCanvas=true`、`clients=1`。随后对该画布调用只读 `canvas_get_state` 成功，读到 3 个节点，未对用户实际画布执行写入。

因此本轮证实 DCR → Eric → Canvas Agent → 浏览器画布的读取和操作转发可用。**未测试**以模型发起真实对话时的端到端 Skill 调用、涉及用户真实画布的写入或生成图片/视频；这些不得由 API 状态推断为已通过。

## 操作说明与注意事项
- 默认机器为 Eric，通过 DCR 明确指定设备。
- 服务启动：`systemctl --user start canvas-lab.target`；查看状态：`systemctl --user status canvas-lab.target canvas-lab-agent.service canvas-lab-web.service canvas-lab-gateway.service`。
- 浏览器还需进入**具体项目**并与 Agent 连接；打开 `/canvas` 只是列表，健康状态可能仍为 `hasCanvas=false`。应用支持 `/canvas?mode=recent`，用于最近画布自动打开。
- 后续 ChatGPT 可以通过 DCR 在 Eric 本地使用 Canvas Agent API；需要从本地受保护配置取得 token，**禁止把 token 保存到研究报告、聊天输出或公开链接**。
- 服务仍保持启动状态，Windows 浏览器中的最近画布仍连接；本次未修改服务自启动设置，未提交 Git。
