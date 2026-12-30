# WAR-170 D4 · HTTP-first 上下文与 Agent 运行时研究方向
日期：2026-12-06
性质：用户确认研究优先级，非实施冻结；不改变现有生产代码。

## 用户意见与决策
- PI 和目前 Vercel Agent 的可控、从初始上下文开始逐步追加内容的方式有价值；Codex app-server 自有上下文管理规则，先保留为比较候选。
- HTTP 已有真实缓存命中，优先研究现有 HTTP 的潜力及可控上下文；暂缓 WebSocket 改造。Message Edit 不纳入本轮（WAR-172 维持 Backlog）。
- 不为缓存而盲目引入大量无关工具或专业知识。不预设更换 Vercel ToolLoopAgent。

## 官方机制与现有证据
SIWC HTTP 要求 store=false、stream=true、input array 携带必要历史，不支持 HTTP previous_response_id。服务端自动 prompt caching 不依赖本地会话 ID；匹配实际序列化后的 token 前缀、兼容模型/工具/配置和可用的缓存断点，不保证命中。缓存复用与 response state、上下文长度、网络流量是不同概念。
最新官方 Prompt Caching 文档：GPT-5.6+ 可使用隐式/显式断点，隐式会检查初始 developer 消息块及近期合格消息边界；GPT-6.2 Astra/Sol 的顶层 instructions 位于 input 之后，不可缓存，稳定指令建议放入 input 的 developer 消息。Luna 的具体行为、SIWC 对新控制字段的支持、Vercel 序列化和 bridge 保留字段须实测，不假定所有 API 功能均可用。不得把 prompt_cache_retention 或托管 tool_search 作为 SIWC 可用能力。
既有实际 SIWC HTTP 测试：主续聊 96.1%；最终版 main-follow 74.1%，Side Talk 首次分叉 94.1%，Side 续聊 0%，main-again 73.2%。request hash 证实主续聊及分叉的实际 input item 前缀一致；尚无连续 Side 自身前缀完整对照。promptCacheKey 实验无稳定改善，最终未保留。

## 研究顺序
H1：只读核查实际请求构造，区分固定公共工具/指令、角色 Skill、原始消息历史、运行时动态内容；检查 developer message 与 instructions 的实际 wire 结构、reasoning/tool outputs 保留、模型与工具稳定性。沿用 per-step 真实 provider usage、request hash。
H2：隔离真实 HTTP 对照；同模型/档位，主会话连续续聊、Side Talk 分叉与续聊、主/Side 交替；测共享公共前缀的跨角色复用（工具配置需兼容，不强制统一无关工具）。测实际 cached_tokens、cache_write_tokens（若提供）、完整 input/output、TTFT、耗时、JSON payload bytes；不从命中率推算订阅额度。
H3：仅在必要时验证 SIWC 是否接受新缓存控制（prompt_cache_options.mode、prompt_cache_breakpoint 等），保留原生隐式默认作为对照；检查 Vercel Provider/bridge 是否忠实传递。不存在确定的客户端强制命中办法。优先 append-only；不要为缓存牺牲专业上下文有效性。
H4：评估上下文压缩、裁剪、重新启动前缀等独立于缓存的策略；保留本地完整档案与权威业务数据。压缩会改变前缀，但可能减少总 token。暂不实施。
H5：仅在 HTTP 的实际流量/延迟、响应链需求证明有必要时继续 W1-W3 WebSocket；独立 Codex App Server 比较候选，重点评估其默认上下文/工具、会话管理、MCP/动态工具、缓存、业务接线成本，而非预定迁移。

## 参考
https://developers.openai.com/api/docs/guides/prompt-caching
https://developers.openai.com/api/docs/guides/keep-prefix-unchanged
https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations
https://developers.openai.com/api/docs/guides/websocket-mode
既有研究：d4-websocket-research-20261206.md；d4-context-cache-implementation-20261206.md
