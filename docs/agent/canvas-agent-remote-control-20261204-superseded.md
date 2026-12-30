> **历史归档，不可用于现行操作。** 2026-12-12 WAR-187 M4 已替换当前入口；请读取 [现行规范](canvas-agent-remote-control.md)。

# Canvas Lab｜Agent 远程操作与服务启动约定

> 当前操作规范（2026-11-20）。适用于 ChatGPT→DCR→Eric、Eric Codex 与 Canvas Agent 相关的画布操作。历史实测证据见 [2026-11-12 验证记录](canvas-agent-remote-control-20261112.md)；以 Eric 的当前 systemd 配置与健康检查为准。

## 2026-12-04 新版运行约定（优先于下方历史三服务约定）

- 当前新版开发宿主由 canvas-lab.target 聚合 canvas-lab-web.service（3000，原生 Agent、本地工作流）及 canvas-lab-siwc.service；Director 为现有宿主相关服务（17380）。
- 用户确认退役旧 Gateway：canvas-lab-gateway.service 保持 inactive，8190 不作为健康门；canvas-lab-gateway 兼容插件保持停用。不再因旧文档三服务约定补启动旧 Gateway 或旧 17373 Agent。历史服务配置/源代码保留，原生工作流仍复用 registry、runtime、Hive 等模块。
- 正常启动先读取实际 target 依赖和服务状态，只补当前依赖，验证 3000/health、/api/models/local-workflow/status 与按需 catalog；ComfyUI 可用与执行准入分别核实，真实执行仍受 Hive 约束。
- 详见 docs/planning/WAR-170/e1-canvas-first-gateway-closeout-20261204.md 与 e1-canvas-first-node-checkpoint-20261204.md。下方 2026-11-20/22 约定仅适用于历史宿主，不是新版启动指令。

## 适用边界与默认行为

- 工作机器：**Eric**，项目根目录：`/home/sean/projects/canvas-lab`；ChatGPT 通过 DCR 显式选择 Eric。
- 用户要求“打开/启动 Canvas Lab 画布”且未限定隔离范围时，**默认确保 Web、Canvas Agent、Gateway 三项基础服务全部可用**，并连接到所需的具体画布项目；不只启动本次调用路径直接依赖的服务。
- 默认采用 Hive0 已使用的 systemd 聚合入口 `canvas-lab.target`。这是启动入口，不是要求每次重启三个服务。若某项已正常运行，复用该进程；若缺失，仅补启动缺失项。
- **显式实验约束优先**：如 WAR-98 明确要求只启动 Web + Agent、Gateway 保持关闭，就按任务范围执行，不为了清除断线提示而擅自补启动。操作前检查当前 Issue/实验边界。
- 只有用户明确要求停止或重启、或特定服务确实需要恢复时，才执行相应动作。不要为代码热更新、页面刷新、画布节点变化而重启整组服务；事先确认是否有活跃生成或 Agent 任务。
- 日常“打开/启动画布”操作不修改开机自启设置；**未经用户明确授权，不使用 `systemctl --user enable`**。开机自启的已授权配置见下文。

### 开机自启（2026-11-22 用户明确授权）

Eric 已执行 `systemctl --user enable comfyui.service canvas-lab.target`，回查两者均为 `enabled`。用户级 `Linger=yes`，无需登录桌面即可由 `default.target` 拉起：

- `canvas-lab.target` 聚合 Web（3000）、Agent（17373）、Gateway（8190）三个独立 `static` 服务，无需逐个 `enable`。
- `comfyui.service`（8188）单独自启，不启动第二份 ComfyUI；**自启不等于 GPU 推理授权**，提交任务仍须经过 Hive Resource 租约与队列检查。
- Hive0 轻量服务面板 `http://hive0.localhost` 已由系统 `caddy.service`（`enabled`）和用户级 `hivemind-start-helper.socket`（`enabled`）提供，不启用旧 `hivemind-launcher.service`。Hivemind 主后端 `hivemind-server.service` 继续按需唤醒。
- `hive-resource.service`、`hivemind-sources.service` 先前已自启，未修改。启用操作后，Canvas 三个健康端点及 ComfyUI `/system_stats` 均可访问。

本次**未重启机器验证冷启动**，只验证 systemd 启用状态与当前服务健康。此配置属于用户明确要求的例外，普通日常服务操作不得擅自改变自启策略。

## 服务关系

| 服务 | systemd unit / 本机监听 | 功能 |
| --- | --- | --- |
| Canvas Web | `canvas-lab-web.service` / `127.0.0.1:3000` | 画布页面；开发环境由 Vite/HMR 更新 |
| Canvas Agent HTTP | `canvas-lab-agent.service` / `127.0.0.1:17373` | 浏览器连接、画布工具 API、内置 AI 对话接口 |
| Gateway | `canvas-lab-gateway.service` / `127.0.0.1:8190` | 画布的媒体生成/模型与 ComfyUI 相关 API |

三者由 `canvas-lab.target` 聚合；各自是独立服务。Gateway 不是 Canvas Agent 的 MCP 或 Codex App Server，也不是 ComfyUI 本体。普通画布读取、节点编辑、Director Plan 操作不必依赖 Gateway；但正常标准启动仍默认包含它，以免前端持续报告本地网关断线。

Canvas Agent 在需要恢复/创建内置 Codex 会话时，按需启动其子进程 `codex app-server --stdio`；Codex 再依据 MCP 配置启动 `infinite-canvas` 等 MCP 子进程。**ChatGPT 直接通过 Eric 上的 Canvas Agent HTTP API（`/api/tools`）操控画布时，不需要单独启动 Codex App Server 或 Canvas MCP。** 不要把 Codex 的这些子进程增加为独立 systemd 启动要求。

## 启动、补齐和检查

在没有明确隔离约束时，先只读检查各 unit 状态，再确保完整组合启动：

```bash
systemctl --user is-active canvas-lab-web.service canvas-lab-agent.service canvas-lab-gateway.service
systemctl --user start canvas-lab.target
# 如聚合 target 已经 active 但某子服务缺失，分别检查并仅补齐缺失的 unit：
for unit in canvas-lab-web.service canvas-lab-agent.service canvas-lab-gateway.service; do
  if ! systemctl --user is-active --quiet "$unit"; then
    systemctl --user start "$unit"
  fi
done
```

启动后**逐项验证**，不能只看 `canvas-lab.target` 为 active，也不能只看进程存在：

```bash
systemctl --user is-active canvas-lab-web.service canvas-lab-agent.service canvas-lab-gateway.service
curl -fsS --max-time 5 http://127.0.0.1:3000/ >/dev/null
curl -fsS --max-time 5 http://127.0.0.1:17373/health
curl -fsS --max-time 5 http://127.0.0.1:8190/health
```

HTTP 可访问不代表 ComfyUI 已就绪，Gateway `/health` 中的后端 `reachable` 状态需另行区分。若其中某项未恢复，读取对应 `systemctl --user status <unit>` 和 `journalctl --user -u <unit> -n 60 --no-pager`，明确报告失败，不静默改配置、连续重启或擅自启动 ComfyUI。

- 常规访问入口：`http://canvas.localhost/canvas`（Caddy）。浏览器必须进入**具体画布项目**并与 Canvas Agent 建立连接；Agent `/health` 可辅助判断 `hasCanvas` 与 `clients`。
- ChatGPT 通过 DCR 在 Eric 本地使用带凭据的 Agent HTTP API。仅在 Eric 的受保护配置中读取 token，**不得在聊天、日志摘录、文档或 URL 明文记录中暴露 token**。
- Gateway 启动不等于授权图片/视频生成，不因此自动启动或重启 ComfyUI。真正的 ComfyUI GPU 提交仍遵循 [Hive Resource 约定](hive-comfyui-dcr.md)，检查资源/队列并取得有效租约。

## 精简操作与故障恢复

| 场景 | 约定 |
| --- | --- |
| 日常打开画布 / 未指定启动范围 | 完整确保 Web + Agent + Gateway；只补缺失项 |
| 明确隔离测试 / 特定任务禁止启动 Gateway | 仅启动任务授权的 unit；记录例外，勿补齐全部 |
| 前端代码修改 | 优先依赖 Vite HMR/刷新；不要重启 Agent 或 Gateway |
| Agent / Gateway 代码修改 | 优先依赖现有 watch 模式；确有故障时只处理该 unit |
| 用户要求重启全部 | 先检查活跃任务和中断风险，再按明确请求重启整个 target |
| Gateway 已停止、页面提示本地网关断开 | 排除明确隔离限制后只补启动 Gateway 并核验 `/health` |

此约定只改变 ChatGPT 与项目开发 Agent 的**决策与操作流程**，不改 systemd unit、Hive0 页面、Canvas 功能或 ComfyUI 服务生命周期。内置 Canvas Agent 的独立工作区 `~/.infinite-canvas/codex-workspaces/canvas-agent/AGENTS.md` 会被当前 `canvas-agent/src/config.ts` 初始化逻辑重新生成；不要直接往该生成文件写规则。本轮不改变内部 Codex 的生成提示词。Hive0 分组件状态与折叠式单服务按钮是可选的后续界面增强。
