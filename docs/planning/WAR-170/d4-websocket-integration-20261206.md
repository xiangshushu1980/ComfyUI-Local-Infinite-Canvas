# WAR-170 · SIWC Responses WebSocket 薄适配实施检查点
2026-12-06；用户确认候选接入。源码已提交，独立运行时及真实 Provider 验证通过；正式服务未切换。

## 实施
- 基线 2ab5908；实施 commit ba6848603915601d3008013ab6050a922a264e4f。保留 Vercel ToolLoopAgent、OpenAI Provider、专业角色/Skill/业务工具及 canonical archive。未引入 Codex Agent；未改 WAR-171、业务权限或作品数据。
- 专业会话仅向现有本地 127.0.0.1:17390 bridge 添加 SHA256 不透明会话键，包含 project/role/thread/model/group；远端不携带此头。Bridge 保留 SSE 响应接口。
- 独立 WS 连接，无 stream_id；首次完整输入；仅已知 Provider output 投影、历史前缀及完整请求配置等价时使用 previous_response_id，否则新连接完整输入。Side Talk 不共享远端 ID。
- WS 首事件之前失败用原始完整 body HTTP 回退；一旦向 Agent 暴露任意事件，失败不自动重放，避免工具副作用重复。取消、认证切换、连接失效清理。默认最多4连接、idle 120s、age 25min（本轮实现选择，尚未做长时负载验证）。
- Repo scripts/canvas-siwc/prepare-ws-runtime.mjs 按已验证基线 index SHA256 和 SDK 7.21.0/ws 8.23.0 准备独立运行时 ~/.local/share/canvas-lab/siwc-ws-v1；不修改原 HTTP DevKit 或复制 OAuth 文件。正常 SDK 认证/锁仍使用现有已授权状态。SIWC_WS_MODE=http 强制 HTTP；旧依赖根可回退。

## 验证
- transport 专项 8/8 PASS（严格匹配、reasoning/工具参数、独立会话、认证轮换、断线、早失败完整HTTP、已暴露事件禁止重放、取消及并发）。
- 独立实际 OpenAI Provider + ToolLoopAgent 探针两轮最终 PASS；主线 prepared-provider.log REAL_PROVIDER_PASS。主会话 FIR-731、分支 SIDE-842，独立并发不串线；两次 lookup 工具调用确切执行两次，返回 BLUE-13/RED-29；重建连接后正确恢复 FIR-731，HTTP 对照 HTTP-OK。
- 主线准备运行时真实 WS 9个完成请求：delta 3、full 6；首次 9240B，续聊 812B（约91.2%较首次减少，非严格同输入HTTP对照）；续聊真实缓存1792/1919，另一次delta为0，不能推论缓存提升。部分工具/分支历史输出投影不等价时保守全量。另1次真实 HTTP 对照。
- 服务端回归 62 total /43 pass /19 skipped /0 fail，exit 0。未将跳过项目计为通过。未做正式专业画布人工验收、完整长期连接TTL/真实token轮换/高并发负载、正式部署或生产切换。异常回退与轮换为模拟专项，不宣称真实远端认证过期已验收。
- 第一次独立探针因用户提示歧义触发额外工具调用导致断言失败；收紧合成提示后重跑通过，原始证据保留。

## 状态
正式 Web/SIWC active；未重启、未修改正式 SIWC runtime 环境配置，正式流量仍旧 HTTP。接入代码已提交本地主线，不推送；建议下一阶段正式服务加载前确认并行任务及服务状态，再进行有界产品验收。实验目录 /home/sean/projects/siwc-ws-integration-20261206，证据 evidence/d4-websocket-integration-20261206/。
