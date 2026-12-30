# WAR-169 · 人工体验反馈与运行链缺口（2026-12-02）

用户反馈：新版通用画布基本认可；之前单击/双击补丁暂不迁移。官方 3D 导演台已体验，可能替代部分 Blender 白模工作，回 WAR-159 以实际创作验证，不能宣称已取代全部 Blender/相机能力。自主 AI Director 入口已看到，未深入验收。原生 Agent 未连接，Gateway 未连接，未看到 ComfyUI 工作流配置。用户要求恢复 Agent 操作画布、Gateway 工作流配置及图片/视频生成等原有能力后再收口。

实际只读核对（候选 8525971）：当前独立服务 17379 health clients=1，外部 POST /api/tools canvas_get_state 返回真实当前 project c6hGX_2qeNf2YRsKGjoPG 成功；/api/tools/list 发现自主 Director 三只读工具、官方3D Desk scene-targets/orbit。未执行模型或写操作。官方 canvas-mcp.mdx 与 packages/workbench/src/services/api/text-agent.ts：内置聊天使用模型渠道/API（OpenAI Chat/Responses、Anthropic、Gemini）及 ToolLoopAgent；外部 Codex/Claude 通过 MCP，CLI 本身不运行外部 Agent。旧 I4e CodexAppClient 则使用 Codex app-server。隔离模型渠道为空。不能把旧 Agent 授权或当前外部 MCP 连通等同于内置聊天实际连接。

Gateway：plugins/canvas-lab-gateway 已有 catalog、工作流卡片、动态参数、LoRA、自由工作流导入/同步；当前未配置 endpoint，故未展示。execution.ts connection() 明确限制 origin 17379 + endpoint 18199 + synthetic fixture marker，executeMock 等仍禁止真实生成。P5b-3b4 真实短 CPU 租约/回执仅证明后端限定通路，正式 verifier 配置和真实前端执行尚未恢复。不能简单删模拟门或把插件直接连接正式 Gateway 8190（导入/同步会写正式数据）。正式 Gateway 8190、ComfyUI 8188、旧 Agent 17373 仍监听，未改动，未调用实际 Gateway catalog（其 GET 可能刷新 registry/setup）。

P5e 前追加最小运行接续门：
1. 原生 Agent：确定用户希望继续使用既有 Codex 订阅/认证还是现有 API 渠道。若 Codex，先验证官方外部 MCP 与现有 Codex 接入，并研究保留原生聊天的最小受支持模型/执行适配，禁止整体恢复旧 Agent UI/transport；若需新 adapter/权限策略，先决策。实际模型单轮测试须显式授权，验证原生聊天操作隔离画布。
2. Gateway：先在独立运行实例恢复工作流目录/配置、模型参数、自由工作流和图像/视频节点；核实真实 provider/verifier 及资源门，使用现有执行适配/回执契约，不重新实现 Gateway，不删除模拟隔离防线来冒充实测。真实生成须单独授权，优先一次最小验证，保护正式环境。
3. 两项真实使用门通过后再整体兼容收口及正式切换确认。Director 新功能、3D 白模创作深度验证仍回 WAR-159。
本轮没有修改候选代码、正式配置或认证，也没有真实模型、GPU、Hive 租约操作。独立人工体验实例继续运行。
