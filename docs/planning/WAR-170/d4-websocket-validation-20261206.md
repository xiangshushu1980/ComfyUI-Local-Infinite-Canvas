# WAR-170 D4 · SIWC Responses WebSocket 独立真实验证
日期：2026-12-06；状态：技术验证完成（原生多 stream 不支持，独立连接替代通过），候选接入待用户确认。非正式部署。
依据：d4-websocket-research-20261206.md、d4-http-first-context-research-20261206.md、d4-context-cache-implementation-20261206.md、现行实际源码及 Linear WAR-170。
## 1. 隔离与基线
- 正式开发/部署 HEAD 2ab5908b4f8c1f931f2e44c8e191e1683fb533f1，tracked clean；Web/SIWC active；不改正式源码、插件、渠道、作品数据库、服务配置，不重启服务，不运行 GPU，不引入 Codex Agent，不改 WAR-170/WAR-171 并行主线。
- 独立实验 /home/sean/projects/siwc-ws-lab-20261206；复制 DevKit 0a36fef 的实际已安装 SDK dist 和依赖、OpenAI Node SDK 7.21.0、ws 8.23.0；仅在实验 SDK 增加特定内部探针，经原有 authenticated() 操作使用现有获准 SIWC 会话。没有凭据导出/复制、没有 API Key 退路、没有重新授权或账户切换。认证存储通过原 SDK 正常锁和刷新机制共用，非独立 OAuth profile；不声称认证存储字节未变化。
- Node v24.18.0，gpt-6-luna Medium，合成任务、无实际业务写工具。真实远程 https://api.openai.com/v1/responses / wss 对应端点，不是 mock。
## 2. 实验结果
| 实验 | 状态 | 真实证据 |
|---|---|---|
| W1 | PASS（单连接） | 首次握手 1591.6ms；带 stream_id 的 create 返回 400 Unsupported parameter: stream_id，连接关闭 1006。去掉字段后成功，返回 READY；后续握手 458.6ms。 |
| W2 | PASS | 同连接 previous_response_id + 299B delta；正确 FIR-731；3662 input/3456 cached/44 output，94.37%；TTFT 1781ms、总 1909ms。再次验证 3662/3456。 |
| W3 | 原生跨 stream BLOCKED；替代 PASS | stream_id 不受支持；跨 socket 引用父 ID 返回 400 Invalid previous_response_id，连接关闭 1006。重新建立独立 socket、完整回放父归档 + 分支消息（26578B），分支 READY；主 FIR-731、Side SIDE-842；两条后续请求各299B，主3456 cached/3704，Side 0/3752。 |
| W4 | PASS（独立 socket） | 两个连接并行成功；namespace 函数 lookup 蓝/红两轮串行调用与 tool outputs，最终 Blue: BLUE-13 / Red: RED-29；另一路 PARALLEL。函数工具为纯合成计算，没有业务副作用。 |
| W5 | 限定 PASS | 两组交叉顺序、同模型/档位/初始任务与上下文、相同续聊；四次初始/四次续聊全部成功，服务端真实 cached_tokens，详见 w5-summary.json。 |
| W6 | PASS（完整回放） | 关闭连接后旧 ID 返回400且连接关闭；新 socket 全量回放（23112B）成功；在 response.in_progress 后主动断开正在生成的请求（未提交未完成输出）；新 socket 完整已提交历史回放（26627B）正确，随后299B delta 正常继续，3456/3735 cached。 |
## 3. W5 数据与解释
以发送应用层 JSON 字节数计算，WS SDK send 直接 JSON.stringify；HTTP SDK 请求对象序列化大小。接收事件指标中 WS 取原始消息字节，HTTP 为事件 JSON 重序列化，未统计 SSE framing；不是抓包或 TLS 网络字节数。TTFT 为首 response.output_text.delta，不包含工具-only 请求、不是首推理 Token；WS 请求计时不含握手，握手另计。HTTP 与 WS 初始 prefix 每组相同，组间 nonce 不同；交叉顺序减少但不能消除 cache routing/时间及共享前缀干扰；模型输出不完全相同。
| 续聊 | HTTP input/cached | WS input/cached | HTTP tx | WS tx | HTTP TTFT/总ms | WS TTFT/总ms |
|---|---:|---:|---:|---:|---:|---:|
| HTTP→WS | 3664/0 | 3664/3456 | 23110 | 299 | 2258/2377 | 1859/2332 |
| WS→HTTP | 3664/3456 | 3664/0 | 23110 | 299 | 1950/2087 | 1741/1786 |
| 聚合 | 7328/3456 (47.16%) | 7328/3456 (47.16%) | 23110均值 | 299均值 | 2104/2232均值 | 1800/2059均值 |
全部四个 HTTP 请求共 91844B JSON，WS 46244B；减少49.65%；续聊减少98.71%。接收事件估计 HTTP 48731B，WS 57324B，计量边界不同，不能把上传降幅直接称为整体网络流量降幅。HTTP 4请求累计8476ms，WS 10807ms，WS初始有5183ms长尾；续聊平均改善但不足以建立统计优势。两种传输均有真实0缓存；previous_response_id 不等于 cache hit，也不能据此计算订阅额度。
## 4. 接入建议（待确认）
推荐 WebSocket 优先候选、HTTP 可立即回退，不直接改正式服务。因 SIWC 不支持 stream_id，按独立会话/认证配置/模型维护单请求单 socket（空闲回收、有限并发、关闭不活动连接）；Side Talk 独立 socket，首次完整继承回放，再用自身响应链。保留现有 Vercel ToolLoopAgent、OpenAI Provider、专业业务、canonical archive、权限/Coordinator、现有 HTTP/SSE 兼容入口。
薄适配在既有 SIWC DevKit/bridge 内，把真实 Responses WS events 映射为现有 SSE；不把传输管理和 Agent 上下文混合。仅当已提交 canonical input、raw output items、模型、工具/稳定请求配置及历史前缀严格匹配，且连接 generation 与末次 response id 有效时使用 delta。连接中断/无效 response ID 时废弃连接和 ID，以 canonical 完整历史重建；必要时 HTTP 全量回放。只重发未完成的模型请求，不重复实际业务工具副作用；已提交 tool outputs 作为权威回放输入。记录 request hash、真实 usage、JSON bytes、首文本延迟、总耗时、连接/重连原因。不得将缓存命中作为前提。
接入前最小实现验收：真实 Vercel Provider/SSE 适配、专业 Agent 主与 Side Talk、工具写入回执去重、并行槽与取消、HTTP fallback、归档恢复以及人工体验。Message Edit、上下文压缩、原生多 stream 继续研究后置。
## 5. 限制
- 原生 W3 跨 stream 未实现且当前接口拒绝字段；不能宣称 W1–W6 原样全部 PASS。W3/W4 的替代方案真实验证通过。
- W6 主动 close 模拟网络中断，验证客户端丢弃未完成请求和恢复，不证明服务端一定即时停止推理；未做长时间连接 TTL、真实 token 过期/刷新、速率与大并发压力、复杂工具副作用、Vercel 完整集成和正式部署。
- W5 样本两对短文本，计量应用 JSON/event 负载非实际网卡/TLS；不作总体延迟、缓存命中或订阅消耗保证。
- 实验 JS 为独立技术探针，生产仍需连接生命周期与取消接线；没有编译/发布正式项目。
## 6. 证据与复现
- 实验目录 /home/sean/projects/siwc-ws-lab-20261206；证据目录 evidence/d4-websocket-validation-20261206/。
- stream-id-first.jsonl：原生字段失败（真实握手）；single-lane-first.jsonl：W1/2/4/5、W3/6错误后直接回放失败；recovery-final.jsonl：修正为新连接后 W1/2/3/6；三份保留，失败不覆盖。
- code/：三版探针、runner、SDK 最小 patch、prepare.sh；w5-summary.json：原始对照响应指标与聚合；environment-after.txt：正式服务/HEAD 校验；SHA256SUMS：证据及代码校验。
- 官方限制：https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations ；通用参考：https://developers.openai.com/api/docs/guides/websocket-mode 。
