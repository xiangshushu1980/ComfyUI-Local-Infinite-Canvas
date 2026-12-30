# WAR-170 · SIWC 缓存控制能力与 125 秒空闲实测
日期 2026-12-06，Eric HEAD ba68486。未改正式源码、配置、作品、会话或服务。
## 控制参数
官方公开 API prompt-caching / diagnostics 文档说明共享前缀未必有独立缓存写入边界，新模型可用显式断点、TTL 和诊断。SIWC preview limitations 明确不支持旧 prompt_cache_retention。公开 API 行为不等于订阅通道的 SLA。
临时复制已验证 DevKit dist，仅放宽副本 raw validator 的 prompt_cache_options 白名单，正常 SIWC SDK 认证，不输出凭据、不修改正式 SDK。真实 Luna Medium：普通请求成功（3256 input，cached 0）；comparison_response_id 单独请求成功但诊断 unavailable；mode implicit 单独、ttl 30m 单独、breakpoint 单独、explicit+breakpoint 及 12h 组合请求均收到服务端 400 invalid_parameter。Sol 的 mode、TTL 单独及 12h 组合也被拒绝。不可假定显式控制可用，不能绕过服务端限制。具体字段错误由 SDK 归一化，无法取得服务端内部缓存原因。合计 11 次尝试（2 次成功、9 次 400）。
## 125 秒自然空闲
现有产品真实 Agent 快照，原 S@1/N@6、完整专业工具、相同模型/Skill/手册，生产 SIWC 通道，独立临时宿主/业务存储。无写工具调用。
- 12:47:55 初轮 full 0/6761。
- 12:47:57 同连接 delta 6656/6797 (97.9%)。
- 空闲 125.010s 后 12:50:04 新连接 full 0/6833。
- 12:50:05 同连接 delta 6656/6869 (96.9%)。
- 12:50:06 新对话新连接 full 0/6761。
工具、设置和指令哈希相同，前缀原样追加，业务快照不变。日志确认新连接及 full/delta。复现用户报告，但不能断定服务端缓存两分钟过期：前次跨新连接存在 6656 token 命中，且数秒内新连接也曾为 0。后端缓存可用性、路由、写入边界及连接关联仍不透明，缺诊断证据。两分钟仅是当前客户端连接空闲阈值。无可靠缓存 TTL 承诺。
## 产品方向
保留本地完整归档和 append-only 输入；WS 继续优化同连接传输，不将缓存当业务依赖。初始化 seed 含画布节点/任务状态/最新知识引用，后续可拆稳定作品数据和动态状态，先验证真实收益。原文全文提前加载与跨角色共享尚未实现/验证。不建议靠无意义保活模型请求或延长连接来保证长期缓存。不改生产或 WAR-172；后续可评估无额外非业务请求的隐式边界策略、可观测性与真实多工具续链。
所有测试脚本 DONE、完整结果落盘，但 DCR 外层退出码均 1，原因未定位；临时目录/端口清理、正式 Web/SIWC active、跟踪源码 clean。
证据 evidence/d4-cache-controls-20261206/：probe、isolated-fields、idle-125s；结果、日志、请求哈希。
参考：https://developers.openai.com/api/docs/guides/prompt-caching ; https://developers.openai.com/api/docs/guides/prompt-caching/diagnostics ; https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations
