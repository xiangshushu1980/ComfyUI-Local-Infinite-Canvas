# WAR-169 · P5e Agent R2c 真实登录限定验收（2026-12-03）

用户确认完成官方授权。真实独立服务 war169-siwc-preview PID 4313 日志 CHANNEL_CONFIGURED model_count=8，原生体验服务 PID 3369 health ok / clients=1 / hasCanvas=true。/api/channels 只读核验渠道 ChatGPT 订阅（本地体验），baseUrl http://127.0.0.1:17390，8 个官方 catalog slug：gpt-6.2-sol, gpt-6.2-astra, gpt-6.1-terra, gpt-6.1-sol, gpt-6-astra, gpt-6-sol, gpt-6-luna, gpt-5.6-luna。全部配置官方 Call Script canvas-lab-siwc-preview，/api/storage/scripts/state 确认存在。未读取/输出任何真实 OAuth token 或本地渠道密钥。

前置修复：浏览器表单 origin 拒绝，改同源 fetch + 本地随机请求保护 + 官方同源授权跳转；实际 OIDC discovery authorization_endpoint 为 https://auth.openai.com/api/accounts/authorize，适配该路径；离线 Chromium 实际 fetch POST 200 跳转、错误 origin 403 PASS。用户实际浏览器授权与目录同步 PASS。临时会话加密密钥由内核 session keyring 持有，重启登录服务/WSL 需重新登录。不部署正式环境，不使用付费 API fallback。

R2c **真实登录及模型目录同步 PASS**，尚未发起真实模型推理，不宣称模型请求或真实工具循环已验收。下一步用户在 http://127.0.0.1:17379/canvas/c6hGX_2qeNf2YRsKGjoPG 刷新页面，原生 Agent 选择 GPT-6.2 Sol Medium 或 GPT-6 Luna，先只读询问当前画布元素和关系；根据实际结果修复必要协议差异。用户体验 @节点/参考图/历史等功能后决定 Skill/MCP 和专业多 Agent 执行架构。Gateway 保留原定任务，不提前扩展。
