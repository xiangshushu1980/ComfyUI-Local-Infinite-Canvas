# WAR-169 · P5e Agent R2a 官方 DevKit 与命名空间预检（2026-12-02）

用户确认使用 Plus 额度才继续。官方 https://developers.openai.com/siwc/token-sharing-open-source/profiles-and-sessions 与 errors-and-recovery、https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt：符合资格的 Plus/Pro 使用 ChatGPT plan allowance 或 available credits，OAuth 需明确 chatgpt.tokens.use.direct 权限；Plus 5 小时窗口由使用 plan 的应用共享，无自动付费 API 降级。此为官方支持机制，用户实际额度、账号资格、模型尚未授权验证。使用 localhost 个人项目，不对外提供服务。SIWC Terms https://openai.com/policies/sign-in-with-chatgpt-terms/ 要求凭据本地由用户控制。

## R2a 实施证据
- Eric 独立 evidence/P5e-agent-R2/devkit，从官方 https://github.com/openai/sign-in-with-chatgpt-devkit.git 固定 0a36fefeb913055c8c7a1a29b63d82b96b2e841a。DevKit Noncommercial License v1.0，限个人非商业实验，不直接复制到 MIT 上游/公开发布，商业用途另核许可。@siwc/local 0.1.0 本地 workspace，不是公开 npm provider；独立 npm ci --ignore-scripts --workspace @siwc/local --include-workspace-root，未安装 Electron 或触碰候选依赖。官方 local build PASS，57/57 官方测试 PASS（synthetic OAuth、refresh、storage、stream 等）。未发起真实 OAuth。
- @siwc/local createChatGPT API 管理 signIn、模型、profile、refresh；streamResponse 仅接受文字 input，不能把原始 Responses SSE/tool 回执直接交给 AI SDK。下一步需独立受控 raw Responses 接口，在 DevKit 已验证的 authenticated() 边界内保留原始流、终态/取消/错误处理，不把 token 传到浏览器或外部日志；不重新实现认证或复制旧 Codex token。实际代码适配尚未实施。
- @siwc/local 强制 OS-backed credentialEncryption，无明文或硬编码密钥 fallback。WSL 当前未找到 secret-tool/kwallet/gnome-keyring；Windows 用户本地 DPAPI/凭据存储路线需先证明可用，或可用 OS-backed provider，禁止擅自降级、导出旧凭据。此为真实登录前置门。
- 候选实际 AI SDK @ai-sdk/openai 4.0.104 已支持每个 tool 的 providerOptions.openai.namespace；model-runtime script.ts 将 per-turn args.tools 引用交给 Call Script。独立 namespace-probe.mjs 使用同一已安装 AI SDK ToolLoopAgent、真实 namespace 序列化与 SSE parser；synthetic fetch 拦截全部请求，2轮（第一轮 function_call，第二轮回传 namespace、call_id、function_call_output 与完整历史），工具实际执行 1 次 stub、text 完成；NAMESPACE_ROUNDTRIP_PASS requests=2 tools=1 history=4。无真实推理或画布修改。说明工具适配有望使用 Call Script 注入 namespace，不需要改写工具循环；仍需实际工作台脚本/渠道集成验证。
- 下一步 R2b：验证 Windows/WSL 用户控制的 OS-backed storage，独立受控 Responses transport + loopback 渠道及 call script，实测隔离 CLI UI 通过 synthetic auth/response（包含失败/中止/终态），再开放用户浏览器授权；实际模型调用继续单独授权。原生 Skill/MCP 另行核查，Gateway 不受影响。当前没有启动认证服务、连接账号、调用真实模型、修改正式服务或候选源码。

证据路径 /home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-agent-R2/（npm-ci.log、build.log、devkit-tests.log、namespace-probe.mjs/log、固定 DevKit 源码）。
