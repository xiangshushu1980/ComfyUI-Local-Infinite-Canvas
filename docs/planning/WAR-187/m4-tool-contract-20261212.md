# M4 · CLI/MCP/Skill 与操作文档一致性
日期 2026-12-12；WAR-187，用户批准 M4；不扩展 M5/M6。
## 结果
候选实现及限定验收 PASS。独立维护树 `/home/sean/projects/canvas-lab-worktrees/war-187-maintenance-20261212`，74b8981 → 2b1917b6fac06a26a50529646e6cc8238266e4c7，13 文件，本地提交未推送，工作树 clean，diff --cached --check PASS，提交禁用 hooks。无正式代码/配置/画布写入或服务重启。
## T01/T02 · 真实契约与修复
- 正式 `canvas-lab.target` Wants Web+SIWC；Web 3000、SIWC 17390/17392、Director 17380。旧 Agent 17373/Gateway 8190 inactive。正式 health protocol12，clients0/hasCanvas=false；不是已连接目标画布。
- 实际 HTTP MCP tools/list 返回 13 原生工具（8 readOnlyHint、5 写/生成类），与候选 stdio 13/13 完整 schema/annotations 一致。POST /api/tools/list 仅动态插件；MCP 参数 projectId，clientId 通过 HTTP MCP header 或直接 API 顶层选择。明确固定目标/不自动跨项目，不误称 projectId 自动寻址。
- 现场全局 canvas-mcp.json 缺失，旧 stdio 默认可能创建 17371 配置。候选新增最小 `mcp --url <本机HTTP根地址>`，显式地址不加载/创建配置、不启动宿主、不允许重定向；拒绝外部主机、非HTTP、凭据、路径、查询、片段。保留原通用命令兼容性。浏览器固定 canvas.localhost；本机 Agent 优先 127.0.0.1:3000（同一 Web）。现场 getent 返回198.18.0.90，Node fetch canonical host UND_ERR_SOCKET，直接回环200；curl canonical200。没有修改网络/代理/DNS。
- 已更新候选 CLI README/help、MCP 开发与插件使用说明、仓库 canvas/open-canvas Skill、原生 Agent instructions、Gateway README、changelog/pending-test。明确 Canvas Lab 复用现有宿主，用户要求才新建，禁用上游 @latest 来替代本项目；原通用 Codex/ZCode 插件 manifest 仍为上游 npm 场景，未安装/更新，不作为 Canvas Lab 连接配置。归档沿 M2c 原生 V4 CLI，候选发布前须核实实际命令存在。
- 权威文档根的 docs/agent/canvas-agent-remote-control.md 已重写为唯一现行入口，原 12-04 文本正文完整移至 canvas-agent-remote-control-20261204-superseded.md（醒目标历史）；导航 README 增入口。chatgpt-project-instructions-proposal.md 更新 v3 候选，修正路径、账号轮换和服务约定。未修改 ChatGPT 实际 Project Settings；需用户选择应用。旧 docs repo 有其他未提交工作，本次只修改这些明确文档，不混合 Git 提交。
## H01/V02 · 运行时及路径
正式 Web 工作目录 `~/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1`；SIWC 原开发树 scripts/canvas-siwc。原开发 HEAD17871cf 不变，权威研究文档根独立。保留 WAR-169 P6 治理。
旧 Gateway HTTP 与兼容插件是已退役入口，不再补启动；六个当前 server 模块直接导入 local-workflow-runtime：fixed-workflow / free-workflow-plan / local-workflow-status / local-workflows / real-local-workflows / workflow-catalog。其 13 行 re-export 链包含 registry、bindings、ComfyClient、Hive、journal、free workflow、LoRA、preview、stats、step plan 等，仍属原生运行时；旧兼容测试与记录亦引用，不删目录/模块/资产/旧 service 配置。
## 验收
- evidence/m4-20261212/formal-mcp-tools.json：正式只读 13 schema；formal-plugin-tools.json 空（无浏览器）；formal-disconnected.json typed CANVAS_DISCONNECTED。stdio-probe.py/log：实际候选 stdio 连接正式 Web，只读 schema 一致、断连错误、临时 HOME 无全局 config、5/5 非法 URL CLI 拒绝。首次 canonical host 连接失败留证，改用正式回环地址成功。
- mcp-routing.log：3/3（含既有同源）；实际 HTTP 与 CanvasSession，模拟两个浏览器端点，验证动态插件 binding/清单、固定 header 优先于工具参数、项目不匹配、明确客户端断开不改投。未使用真实生产画布；真实多窗口仍属 M6。
- final-regression.log：server 50/50 PASS，22.49s（M3的48 + 新增2），Director 域未改，M3的52/52证据仍有效，不将其当作本轮重跑。server tsc 两个既有诊断不变。
- SHA256SUMS 0bd99b3cde39bab768c1e218a078c182a50238bfba10c92c39f61e492f670065；final-regression.log a0428954c37295d799d9e17acc479b4776a82d3231f256ca5f2b4863cb7d5e5c；stdio-probe.log e3091de377d21906dc2a8a2dfbc896f9d250a5aeb210dd4112cf0dcae20cbfaf。
- 现行手册 SHA1791eda4577e1e593217db322de1ee51576f5a9bf3839282f711e4e6c784020f；历史归档 SHA326f47925c5dbb85a74b4d298adb25f1e2a0349a92ae13ec0faf15dce4335bfa；项目设置候选 SHAed626c1ec1044a41432d71e49299ba7e7429a5e81aefd7441cae75687fd9e3bb。
## 剩余
正式 Web/SIWC PID73366/418 active/NRestarts0；无真实模型/GPU、部署、插件安装或网络配置变更。M6 需实际外部 Agent 客户端加载、真实浏览器操作、发行构建及独审，保留既有类型诊断。下一 M5 轻量列表标签/颜色，优先现有信息，不增加 Space/会话属性；待用户批准。
