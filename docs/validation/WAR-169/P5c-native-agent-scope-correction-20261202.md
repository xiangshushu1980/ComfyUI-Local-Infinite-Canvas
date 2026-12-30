# WAR-169 · P5c 路线修正：官方原生 Agent 与最小迁移范围（2026-12-02）

用户最新决定：直接使用官方新版 Infinite Canvas（含新版原生 Agent），仅整合自主 Gateway 与 AI Director。取消此前 P5c-1 原 Agent UI/transport/provider 迁移及最小宿主 Hook 提案。此前 P4b、P5c-1 核查报告为历史证据，本文件更新其冲突部分，不覆盖冻结 SHA。

## 迁移边界
- 官方 v1 原生画布、原生 Agent、原生 3D Desk、插件宿主、通用组件及存储机制作为底座。旧 Agent UI、transport、聊天状态、通用服务/认证及旧画布编辑器不作为迁移目标。不得以 Director 源码物理位于旧 canvas-agent 目录为由搬运整个旧 Agent；仅提取实际 Director 领域、业务服务、SQLite/身份、专业投影和 Native H3、必要导演工具/Skill 等独有功能及依赖。
- P5b 已验收 Gateway 保持，不重做。P5d 使用官方 SDK/commands/agentTools 接入 Director；业务审批/任务/租约属于 Director 领域契约，不等于迁移旧通用 Agent 审批 UI。
- P4b 的正式根 10 项非 dist 补丁/WAR-97 原为按缺失能力选择性迁移。现在建议默认不迁移，先用新版，只有真实创作流程发现具体缺失时另议最小功能补充；此建议尚非用户逐项确认。
- 旧存储/历史创作数据及 I4e、全部工作树原样保护，不默认迁移或删除。Director 实验仅使用必要的隔离样本；数据是否转移由实际需要决定。
- 不引入第三方新增创作功能，不维护旧版替代编辑器。不得为旧 UI 一致性扩大宿主 patch。若自主 Director 的必要能力确有 SDK 缺口，依据实际证据另行决策。

## 当前核查
候选 10fc57cc2ef208253b7e7db9f6d19195c346b8fb，相对官方 a848b4694c81409992bff6950a188a8c97ec6e1b 171 文件差异，集中在 Gateway 服务/插件，以及既有测试、文档、锁文件。未移植旧 Agent 或 Director UI。已存在未跟踪 plugins/canvas-lab-gateway/node_modules 保留。正式三服务 PID 417/415/416 active。未修改代码、未部署、未使用真实模型/GPU/租约。

官方 packages/workbench/src/lib/agent/plugin-tools.ts 将 agentTools 和 commands 绑定，支持 schema、projectId 校验、binding token 和取消信号；canvas-tools.ts createCanvasTools 将其提供给原生聊天；components/agent/canvas-mcp-bridge.tsx 同时支持外部 MCP 工具发现与执行。以上为静态能力证据，不代表 Director 已接入或实际 Agent 已推理。

## 新接续
P5c 缩减为官方原生 Agent 的必要兼容核查（隔离 mock 工具发现、项目范围、命令、取消，按实际需要），不迁移原 Agent，不单独重建聊天体系。能满足 Director 接入时直接进入 P5d。原 P5c-2 的旧历史/旧认证/旧 UI 复刻验收取消；新版模型实际配置与真实调用仅按需要另行授权。P5d 优先迁移自主 Director，P5e 验证整体，P6 切换仍需授权。不得改变正式根/I4e。原 Gateway 真实租约授权已消耗。
