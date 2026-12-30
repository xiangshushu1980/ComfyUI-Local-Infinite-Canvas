# WAR-170 · SIWC 官方及隐式预热验证（2026-12-06）
基线 HEAD ba68486。临时实验，不改生产源码/配置/画布/业务。公开 API 文档 https://developers.openai.com/api/docs/guides/prompt-caching 明确 prewarm:true 用于不生成输出的预热；SIWC 不能直接推定支持。
## 官方参数
临时 DevKit 副本放宽本地 validator 的 prompt_cache_options；普通 Luna HTTP control 成功（3268 input, cached=0）。仅 developer 公共前缀、prewarm:true：Luna HTTP 400 invalid_parameter；Luna WS 收到事件后中断，无 fallback/成功响应；Sol HTTP 400 invalid_parameter。故无支持证据，WS 未取得明确错误字段。
## 隐式预热
真实剧本 Agent S@1/N@6 同一快照、原 SKILL/AGENTS/完整工具，原生 replace 新对话；临时 fetch 层为每组在首个 developer 消息开头加入不同的技术标识，组内前两项哈希一致，末尾用户消息每次不同。四组工具哈希相同。预热组额外发送完整公共前两项（developer+初始化 user），不执行返回工具；每次 WS 使用独立 session key，日志均确认新连接 full。HTTP 去掉 WS header。均未设置 Cache Key。
| 方式 | 不预热三轮 cached | 预热后三轮 cached |
|---|---|---|
| WS | 0 / 3968 / 0 | 0 / 3968 / 0 |
| HTTP | 3968 / 0 / 0 | 3968 / 3968 / 3968 |
每轮输入 6780/6781，非零均 3968（58.5%）。两次额外预热各输入 6752，返回 HTTP 200 和 completed，cached_tokens=0、reported cache_write_tokens=0；不能据此断言内部没有写缓存。12 次新对话：普通2/6，预热4/6；WS 无提升；HTTP 3/3 vs 1/3 但仅一组、顺序/路由混杂，不能证明因果。所有命中恰为3968，组间 developer 首部不同但工具相同，可能只复用了共同工具前缀，未证明完整基础前缀因预热得到缓存；无归因诊断。未验证长时、重启、跨角色。实验脚本 DONE、完整数据落盘，DCR 外层 exit 1 原因未定，曾短暂离线后恢复，临时目录/端口已清理，业务快照前后不变，Web/SIWC active，tracked clean。
## 结论
不实施官方或隐式预热，不为预热增加模型请求，不把固定 Key 或长期缓存作为业务依赖。现有 WS 同连接续链保留，稳定输入、归档保留；跨连接缓存视为机会性收益。允许后续基于真实使用反馈优化稳定/动态前缀组织，不再重复缓存专项研究。空闲超时调整可单独决定，不是长期缓存解法。回归 WAR-170 剧本 Agent 专业交互人工验收；不混入 WAR-172。证据 evidence/d4-cache-prewarm-20261206/。
