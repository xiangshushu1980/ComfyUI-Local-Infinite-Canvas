# WAR-169 · P5e Agent R1 官方模型接入规则与请求探针（2026-12-02）

用户确认优先按新版官方规则接入 Codex，暂不迁移旧 Agent。目标为原生聊天真实操作画布，并核实旧 Skill/MCP 管理能力能否恢复。

## 权威资料与实际代码
- 候选 8525971，AI SDK 7.0.155，@ai-sdk/openai 4.0.104，Eric Codex 0.172.0。上游 docs/development/canvas-mcp.mdx、call-scripts.mdx、call-script-packages.mdx、plugin-sdk/src/builtin.ts、workbench/src/services/api/{model-plugin,text-agent}.ts、model-runtime/src/call-scripts/openai.ts。官方 callScripts 扩展点允许注册文本脚本源码，渠道选脚本，工具模式 runTextAgent 只接四种协议；无直接 LanguageModel Provider 注册点。内置聊天有模型/思考/上下文/历史/画布工具，未见旧版任意 Skill/MCP Server 配置；外部 MCP tab 属外部 Agent→画布。不可把 AI SDK 本身的 MCP 能力视作产品已实现。
- OpenAI 官方 Sign in with ChatGPT 计划用量（OSS/本地个人项目可用，实际账号/工作区资格待授权验证）：https://developers.openai.com/siwc/token-sharing-open-source
- 注册与登录 https://developers.openai.com/siwc/token-sharing-open-source/sign-in ，授权采用独立动态 client 注册、loopback PKCE/state/nonce、核验 ID token/授权 scope、保存 issued client ID/host ID、续期；不是复制 Codex HOME 内已有 OAuth token，也不冒用 Codex client ID。直接 Responses 请求使用官方 api.openai.com/v1，账号模型目录决定模型可见性。
- 官方 DevKit/cookbook https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt ：优先评估 @siwc/local 及其公开实现、许可，保留 token 于服务端；不得交给前端脚本/日志。实际接入尚未安装/注册。 
- https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations ：store:false、stream:true、developer/instructions，HTTP 全历史，不用 previous_response_id；function/custom tools 需 namespace 或 additional_tools，部分字段/工具不支持。避免无意识静默降级为付费 API。
- https://github.com/ben-vargas/ai-sdk-provider-codex-cli/blob/main/docs/ai-sdk-v7/limitations.md ：Codex 自主执行工具，AI SDK tools/toolChoice 不能简单传入；若后续要完整 Codex harness，采用独立 App Server + MCP，不能假装与原生 ToolLoopAgent 等价。

## Eric 离线探针
evidence/P5e-agent-R1/probe.mjs, probe.log（隔离目录 war-169-v1-isolation-20261202）。直接加载候选已安装 AI SDK v7 和 OpenAI Provider，以 ToolLoopAgent + 单个 canvas_get_state stub 发出两组请求；自定义 fetch 截获全部请求，并立即返回 synthetic 400，无外网请求/真实推理。原脚本 medium systemMessageMode:system，真实序列化产生 system role，与官方 plan preview 不兼容；candidate developer role、store:false、stream:true、encrypted reasoning content、无 previous_response_id 等通过离线请求形状检查。两组均产生平铺 function tools，尚不满足官方文档 namespace/additional_tools 约束；不是实际服务响应通过，更未测试多轮工具回执。无需修改上游即可通过 call script 调整 role；工具转换与凭据刷新需要下一步评估。

## 下一步
R2 以官方 SIWC DevKit 为首选，检查来源/许可/版本，独立本地授权模块 + 最小 Responses 兼容桥（只注册明确的本地渠道及 call script，沿用原生工具循环）。先离线验证命名空间、全历史、工具回执与取消，明确 scope/不落 token 到 UI、刷新和错误边界；随后由用户实际浏览器授权，在显式授权后做一次真实最小聊天/画布读取验收。若官方授权不可用或工具兼容无法满足，则讨论独立 Codex App Server 执行端方案，不迁移旧界面。继续使用现有候选/隔离目录，真实模型/GPU/Hive 禁止未经授权调用。Gateway 恢复仍为 P5e 前门。此次没有修改候选代码、正式服务或认证。
