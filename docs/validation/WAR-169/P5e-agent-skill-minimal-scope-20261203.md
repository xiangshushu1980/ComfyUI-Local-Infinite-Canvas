# WAR-169 · P5e Agent 最小 Skill 范围冻结（2026-12-03）

用户实际使用 Luna 已能访问画布；新版原生聊天缺少 @节点、Skill 配置和自定义 MCP Client。用户明确收窄当前需求：只需能按启动手册加载不同任务的 Skill，暂不做独立 Agent Profile 管理、通用 MCP 配置、@引用整改或多 Agent 并行调度；确认后优先恢复 ComfyUI 工作流调用。多 Agent 后续专项。采用当前原生 AI SDK ToolLoopAgent，不引入 Pi/Codex App Server 或迁移旧 UI。

源码确认：createCanvasTools 将官方内置 tools 与 discoverAgentTools 合并；官方 Plugin SDK commands+agentTools 支持只读工具。全局 System Prompt 已存在，但不等同按需 Skill。现有 canvas-video-director SKILL.md 引用 draft_packet.py、导演阶段卡和 H3 指南；comfyui SKILL.md 引用 workflow.py 与 HTTP 契约。仅加载 Markdown 不意味着脚本可直接执行。实际操作走 Director/Gateway 受控工具，暂不开放任意 shell、文件读取或外部 MCP。启动手册规定角色、任务、所需 Skill 名称及操作边界。

可行性证明：独立 evidence/P5e-agent-skill-probe，使用官方 buildPlugin 与实际 CLI/Chromium、bwrap 网络隔离。只读 SDK 工具 plugin_read_canvas-lab-skill-probe_load 按固定名称返回三份实际 Markdown 内容和源 SHA256；实际浏览器工具目录发现、读取逐字节一致：canvas-video-director、director-stage-cards、h3-prompt-writing PASS；未知路径 ../../outside DENY PASS。未执行真实模型/脚本/ComfyUI。原型采用显式选定文档的打包快照；不是动态文件系统 Skill 加载器，尚未装入当前人工体验环境，不宣称通用 Skill 运行时完成。后续最小实现仅需可更新的显式授权 Skill/参考文档集合与 load 工具，不另建管理系统。等真实 Director 创作有具体依赖再补必要专业工具。现阶段无需等待整个 Skill 系统完善再恢复 Gateway。

接续 P5e Gateway：基于 P5b-3 已验收独立 Gateway 与官方 SDK 插件，恢复真实工作流目录、模型/参数/参考媒体映射、自由工作流配置及导入/同步、受控生成和结果回填。当前 execution.ts 有硬编码模拟 endpoint 与 fixture gate，必须先完成独立真实连接能力和资源门验证，不能仅删除模拟标记；生产 verifier 尚未启用，先无推理核查与隔离测试。真实租约/GPU/正式切换仍按各自授权；先前唯一 CPU 租约已用完。保护已连接 SIWC 登录及 I4e/正式环境。
