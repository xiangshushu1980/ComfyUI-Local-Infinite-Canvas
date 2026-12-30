# WAR-170 · SIWC Session-ID 缓存亲和性验证（2026-12-06）
基线 HEAD ba68486；承接 d4-cross-chat-cache-baseline、d4-cache-controls-idle-validation、d4-cache-prewarm-validation。参考 Codex session-id 缓存亲和性的实现思路，仅验证现有 SIWC 通道实际行为，不模拟 Codex 客户端身份，不改认证，不改生产代码、服务、作品。
## 方法
复用真实剧本 Agent S@1/N@6 临时快照，原生会话正常运行一次以捕获实际 Responses 请求体。完整工具定义、Skill、AGENTS.md、作品初始化消息及模型配置保持原样。捕获文件临时权限0600，使用后删除，不存凭据。真实 Luna Medium，80 次独立请求（8 组、10轮，每轮交错并轮转顺序），每次仅更换末尾用户代号。所有组共享完全相同的基础前缀，因此存在跨组自动缓存与时间升温的混杂；组内固定标识，组间不同。无预热请求。临时 DevKit 副本仅增加 session-id header：HTTP 请求级 headers、WS ResponsesWS 握手 options.headers（OpenAI SDK 源码确认该选项合入握手）。会话标识与本地连接池 key 分离；每次 WS 用不同 local sessionKey，完成后主动关闭连接；无 previous_response_id。未独立抓包，无服务端路由日志。
## 结果
80/80 模型完成，无错误。每次 6759 输入 tokens。WS 40 次 ws-open、40 次 full、0 delta、0 fallback。
| 传输 | 方案 | 非零命中 | 高命中(6656 tokens) | 累计缓存tokens/67590 | 缓存比例 |
|---|---|---:|---:|---:|---:|
| HTTP | A 默认 | 9/10 | 6/10 | 51840 | 76.70% |
| HTTP | B Cache Key | 9/10 | 8/10 | 57216 | 84.65% |
| HTTP | C Session-ID | 9/10 | 9/10 | 59904 | 88.63% |
| HTTP | D 两者固定 | 9/10 | 7/10 | 54528 | 80.67% |
| WS | A 默认 | 7/10 | 7/10 | 46592 | 68.93% |
| WS | B Cache Key | 8/10 | 7/10 | 50560 | 74.80% |
| WS | C Session-ID | 10/10 | 10/10 | 66560 | 98.48% |
| WS | D 两者固定 | 10/10 | 10/10 | 66560 | 98.48% |
WS 固定 session-id 两组 20/20 每次 6656/6759，高于无 session-id 两组非零 15/20、高命中14/20。C 与 D 无观测差异，优先考虑仅 session-id，不增加固定 Cache Key。HTTP 各组非零均9/10，不能得出同样强的改善结论。所有组共享已升温前缀，且每个组仅一个固定 ID，短时小样本；可作为当前通道有缓存亲和性迹象的强证据，不是保证或证明服务端机制。不能断言长期保留、关机恢复、跨角色、完整多轮历史分叉。cache_write_tokens 均为0，不推断缓存寿命。
## 下一步候选（尚未部署）
先补同一固定 affinity ID 的短间隔自然空闲(125s)、冷前缀/独立 ID 对照及进程重启恢复测试；确认不会引入跨会话上下文串扰。若通过，再设计稳定的账号/作品/专业角色/模型或基础前缀分组策略，保持实际会话、WS pool key、业务权限独立。禁止将不同历史拼接到同一 previous_response_id。仅通过标准 SDK 自定义 header，不使用非公开认证路径。保留本地完整归档与自动缓存、既有 WS/HTTP fallback。此项不要求切换原生 Codex。长期 TTL 仍由服务端决定。
## 证据与环境
evidence/d4-session-affinity-20261206/ 下 capture/capture.mts、capture.log、progress.json、results.json，affinity.mjs、affinity.log、results.json。捕获业务快照不变、捕获脚本 exit 0；80轮脚本 DONE、完整结果落盘，但 DCR 外层报告 exit 1（原因未定位）；临时文件/SDK/端口清理，正式 Web/SIWC active，tracked clean，未改 WAR-171/172。
