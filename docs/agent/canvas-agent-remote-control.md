# Canvas Lab｜现行 Agent 操作与服务约定

> 2026-12-12 · WAR-187 M6b 已部署。本文是 Eric 已部署 Canvas Lab 的唯一现行操作入口。原三服务、Token、旧 Codex app-server 操作约定仅见[历史归档](canvas-agent-remote-control-20261204-superseded.md)；不执行其中命令。历史实测 [2026-11-12](canvas-agent-remote-control-20261112.md)。以现场状态与实际版本为准。

## 1. 机器、路径和版本

- DCR 实时核对账号及 Eric 在线状态并显式选择，不固定账号/设备标识。研究资料权威根：`/home/sean/projects/canvas-lab/docs/`；该旧 checkout 不是当前生产源码，不切换或清理其未提交成果。
- 正式 Web 当前工作目录（2026-12-12 M6b）：`/home/sean/.local/share/canvas-lab/releases/unified-0d7064a-war187`，SHA 0d7064a；旧 release unified-90ae2b8-war174-i7r1 为回滚入口。原开发工作树 `/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204`，SIWC 当前在其 `scripts/canvas-siwc` 运行。WAR-187 维护独立树 `/home/sean/projects/canvas-lab-worktrees/war-187-maintenance-20261212`；M6b 已独立发行部署，不把实验分支或旧 npm 包当正式版本。
- 每轮核查实际 systemd WorkingDirectory、Git/发布指纹与任务边界。只在授权的工作树改动，保留正式回滚目录；WAR-169 负责完整主分支治理。
- **浏览器入口固定 `http://canvas.localhost/canvas`**，避免切换浏览器 origin 导致不同本地状态。Eric 本机 Agent 直接请求 `http://127.0.0.1:3000`（同一正式 Web 服务，不是另一个工作区）；HTTP MCP 为 `http://127.0.0.1:3000/mcp`。现场 curl 对 canvas.localhost 可用，但 Node 直接 fetch 该域名因当前解析/代理链路失败，优先明确回环 API 地址；不修改代理或 DNS。

## 2. 正式服务拓扑与启动

| 服务/组件 | 当前入口 | 约定 |
| --- | --- | --- |
| Web + 原生 Agent + 本地工作流 | canvas-lab-web.service / 3000 | 复用现有进程 |
| SIWC 订阅桥 | canvas-lab-siwc.service / 17390 | 订阅文本模型桥；17392 登录页，17393 OAuth 回调按需 |
| Director | Web 相关运行时 / 17380 | 由正式宿主管理，不另起重复实例 |
| 旧独立 Agent | canvas-lab-agent.service / 17373 | inactive，历史服务，不启动 |
| 旧独立 Gateway HTTP | canvas-lab-gateway.service / 8190 | inactive，已退役，不启动 |
| ComfyUI / Tela / Hive | 各自资源与服务 | 独立管理；启动 Canvas 不授权 GPU |

当前 `canvas-lab.target` Wants 为 Web 与 SIWC。日常启动先只读检查；用户要求启动且确有缺失时，才通过 target 或仅补缺失项；不重启正常服务，不改变自启，不重新启动历史服务。

```bash
systemctl --user show canvas-lab.target -p Wants -p ActiveState
systemctl --user is-active canvas-lab-web.service canvas-lab-siwc.service
systemctl --user show canvas-lab-web.service canvas-lab-siwc.service -p MainPID -p NRestarts -p WorkingDirectory
curl -fsS --max-time 5 http://canvas.localhost/health
curl -fsS --max-time 5 http://127.0.0.1:3000/health
# 仅用户授权启动且检查发现缺失时：
# systemctl --user start canvas-lab.target
# target 已 active 时，只补上述实际缺失的当前 unit。
```

`/health` 的 ok/protocolVersion/clients/hasCanvas 分别反映宿主与客户端，不证明指定项目已连接。按需读取 `/api/models/local-workflow/status`、`/api/models/local-workflow/catalog`，不提交生成；SIWC 先检查 unit 与端口，真实订阅会话状态只通过现有授权机制检查，不输出凭据。登录页只在实际需要用户重新登录时提供。服务异常先核实对应日志与任务，按实际故障处理，不循环重启。GPU 请求遵守 [Hive Resource 约定](hive-comfyui-dcr.md)。

## 3. 原生工具操作契约

DCR 直接调用正式 Web HTTP，无需另起 Codex app-server/MCP 子进程；外部 Agent 使用 HTTP MCP。现行服务没有旧 17373 Token 契约，仅限本机及同源保护，严禁把本地接口开放到外网。内置普通聊天和服务器托管专业会话生命周期不同，不把刷新网页等同于停止专业任务。

只读清单（MCP 全量动态 schemas）：
```bash
curl -fsS --max-time 10 http://127.0.0.1:3000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

- 正式 protocol 12 当前 13 个原生工具；动态插件视网页连接/启用状态出现。HTTP `POST /api/tools/list` 仅列动态插件描述，不是全量工具清单。
- 先确认用户打开的具体画布与目标，再调用 `canvas_get_state`。直接 API：`POST /api/tools`，JSON 顶层 `name`、`input`、可选 `clientId` / `projectId`。首次读取仅在已确认正确聚焦页面时省略 projectId；随后使用返回的实际 projectId。MCP 工具参数为 projectId（不是 clientId）；HTTP MCP 可用请求头 x-canvas-client-id/x-canvas-project-id 固定目标。只有通过实际连接取得的 clientId 才使用，不猜 ID。未指定客户端时按最近聚焦网页路由，不代表能够按 projectId 自动切换。
- 目标断开、项目切换或状态不明时，停止操作，报告 CANVAS_DISCONNECTED/CANVAS_CHANGED 等真实回执；不得改投其他画布，不盲目重试写入或生成。读取节点 ID 后再增量修改，并回读验收。没有具体画布时明确报告，不自行新建；需要打开已有项目时保持浏览器 canonical origin。
- 正式 CLI 可用 `node /home/sean/.local/share/canvas-lab/releases/unified-0d7064a-war187/apps/cli/dist/index.js --help` 检查命令；不要执行 serve 启动第二宿主。外部 MCP 客户端直接连接 `http://127.0.0.1:3000/mcp`，不装上游 @latest。M4 实施、M6b 已发行 `infinite-canvas mcp --url http://127.0.0.1:3000`，显式指定本机地址且不写全局 config；**只有实际 CLI help 显示支持后使用**。旧发行版可直接用 HTTP，不强行启动 npm 独立版。通用插件安装清单仍属于上游通用场景，不是 Canvas Lab 安装配置。
- 离线归档使用与候选/实际发行同版本的原生 `archive resources document.json`、`archive create document.json resources.json review.zip`、`archive validate review.zip [sha256]`。输入原生 CanvasDocument 与资源映射；禁止手写 ZIP 清单、猜 schema、使用旧 V3 或上游 CLI 替代。M2c/M6 已验收，M6b 正式 CLI help 已核对支持。专业归档为审阅快照，不宣称恢复 Coordinator、托管聊天或续跑。

## 4. 运行时保留与禁止项

旧 Gateway HTTP 服务与旧兼容插件已退役；不代表 comfyui-gateway 目录可删除。正式 Web 的六个 server 模块仍从 local-workflow-runtime 导入 registry、bindings、ComfyClient、journal、Hive、工作流、统计与预览等代码。历史兼容节点、工作流资产和执行记录保留，完整清理归独立任务/WAR-169。旧三服务开机自启历史记录保留；M6b 仅切换 Web 现有 release drop-in，未修改自启、SIWC 或安装插件；正式切换后须刷新旧标签页。详情见 [WAR-187](../planning/WAR-187/README.md)。
