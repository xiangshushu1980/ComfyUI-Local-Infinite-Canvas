# WAR-170 D4 · Responses WebSocket 定向研究（2026-12-06）
状态：研究完成，未冻结设计；真实 SIWC WebSocket 验证未完成，不改变正式服务。

## 已确认
- 官方 SIWC preview limitations：HTTP store=false，完整 input；WS previous_response_id 仅同一认证连接可用，无持久会话存储。
- 通用 Responses WS：stream_id 管理 lane，previous_response_id 管理谱系。跨 lane fork 需父响应仍可用；等子 lane in_progress 后再推进父 lane，否则回放。通用文档 60 分钟、32 distinct streams、16 in-flight；SIWC 实际支持及限制待测。
- Eric 生产 HEAD 2ab5908；SIWC DevKit 0.1.0 HEAD 0a36fef，与远端 main 一致。实际公开接口 streamResponse/streamRawResponse，尚无 WS；现有 authenticated() 负责认证、刷新、取消及 profile 生命周期。Node openai 7.21.0 已有 ResponsesWS/ResponsesWebSocketSession/ResponsesWebSocketLane；ws 8.23.0 已在 Canvas Lab 依赖中，但 DevKit node_modules 尚未安装 ws。
- Vercel AI SDK 7.0.155/OpenAI provider 4.0.104 当前使用 HTTP Responses，支持自定义 fetch；其 realtime WS 不等于文本 Responses WS。保留 ToolLoopAgent 及现有专业框架。
- Eric Codex CLI 0.173.0；公开 Codex core/client.rs 采用完整规范请求作为回放基础，只有请求条件与历史增量匹配才续链，缓存失效回退。官方 SIWC app-server 集成说明仍指定 HTTP/SSE，不能据 Codex 本身 WS 推定 SIWC app-server WS 已支持。
- 连接内 response state 与 KV prompt cache 不同。公开 issue #60379 报告稳定 WS 也出现间歇零 cached_tokens，#44716 报告 Codex fork 缓存与 session routing 有关。均为社区报告，不是服务端根因结论。
- 隔离真实探针启动未通过执行环境检查；未产生真实 WS 回执，不声称已验证多 lane。

## 候选接入路线（非冻结）
扩展现有 SIWC bridge/SDK 内部受控 WS 操作，不另建登录体系，不替换 PI/ToolLoopAgent，不导出凭据。保留本地 HTTP/SSE 适配，使用真实 upstream WS response events 转 SSE；线程元数据仅本地传递。优先每个作品/角色/模型/认证配置一个连接，主与 Side Talk 分配独立 lane；不混合不同角色工具配置。canonical archive 为权威历史；连接 generation、lane、last_response_id、稳定请求配置、raw output items 作为运行时优化信息。只有历史前缀与模型/工具/配置匹配才发 delta；父响应不存在、配置改变、连接关闭时全量回放，不自动重复执行已发生业务写入的工具。
Side Talk spawn 保存父快照；首次真正调用时尝试 fork，若主已推进或连接失效则全量回放。后续 Message Edit 同一机制，旧响应不保证仍可引用；不回退作品数据。

## 后续验证建议
W1：独立无业务写入的真实 SIWC SDK 探针，验证同 lane delta、跨 lane fork、两条链互不污染、工具结果 continuation、并行 lane、断线回放、取消及 token renewal。
W2：保留实际完整请求和响应输出，比较增量前缀；HTTP 全量与 WS 全量/增量分别记录 payload bytes、TTFT、总耗时、provider input/cached/output、失败恢复。以真实 cached_tokens 为准，不把 previous_response_id 当作缓存命中。 
W3：W1/W2 通过后再接 ToolLoopAgent 薄适配，复用 D4 权限和归档，实际人工验收；暂不推进 WAR-172，不改其他角色业务。

## 参考
https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations
https://developers.openai.com/api/docs/guides/websocket-mode
https://github.com/openai/sign-in-with-chatgpt-devkit
https://github.com/openai/codex/blob/main/codex-rs/core/src/client.rs
https://github.com/openai/codex/issues/60379
https://github.com/openai/codex/issues/44716
