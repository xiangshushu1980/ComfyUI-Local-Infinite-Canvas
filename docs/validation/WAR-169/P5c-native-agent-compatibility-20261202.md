# WAR-169 · 修正 P5c 官方原生 Agent SDK 兼容验收（2026-12-02）

限定 PASS，进入 P5d。依据最新范围修正报告 SHA e5d74052c3783b4472f9ff3a548f176ad18d9595bc9708348649bdc9aca188b1。候选父提交 10fc57cc2ef208253b7e7db9f6d19195c346b8fb；新增测试专用提交 d0fbf1b。仅修改 packages/workbench/tests/plugin-commands.test.ts，不改变宿主运行时代码。

- 原有 plugin-commands.test.ts 7/7，通过项目 scope、原命令绑定、事务来源、取消、停用与迟到输出等。
- 增加实际原生聊天 createCanvasTools 入口测试，使用 in-memory CanvasSession 和真实 SDK commands/agentTools 注册 mock Director 读取工具。原生内置工具共存；当前项目发现并执行 ST1，其他项目不可见；调用者 AbortSignal 传递至 command，迟到结果失败，原项目解绑后旧工具调用失败，mock 总执行次数 2。
- 全部 8/8，0 fail/skip；不调用真实模型、不启动旧或新 Agent 服务、不发起 GPU/Hive 请求。
- 正式根/I4e HEAD、status、tracked/staged diff hash 前后一致（新增本报告前）；正式 web/agent/gateway 的 PID、启动时间、ActiveState 前后一致。候选只新增测试提交，既有未跟踪 Gateway node_modules 保留。
- 未验证真实聊天推理、外部 MCP 传输及真实 Director 服务。无需修改上游 Agent；P5d 只提取自有领域/服务/工具及必要依赖，不能据此签署正式环境可用。

原始证据：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5c-native-agent/（commands.log、native-chat-r1.log、前后指纹、SHA256SUMS）。
