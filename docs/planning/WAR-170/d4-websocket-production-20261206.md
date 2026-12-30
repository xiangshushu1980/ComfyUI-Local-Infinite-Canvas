# WAR-170 · SIWC Responses WebSocket 正式部署与产品验收
2026-12-06；正式切换完成，限定产品验收 PASS。基线 ba6848603915601d3008013ab6050a922a264e4f。

## 部署
- 切换前 Web 客户端 0、SIWC 无已建立本地请求，Director 文本任务均 completed/failed、SQLite Coordinator tasks failed/succeeded、两项媒体任务 snapshot completed，未发现活动业务任务。
- 保持原 Canvas Lab Web 及 SIWC systemd 服务，新增 ~/.config/systemd/user/canvas-lab-siwc.service.d/90-websocket.conf，SIWC_DEPENDENCY_ROOT=%h/.local/share/canvas-lab/siwc-ws-v1，SIWC_WS_MODE=ws。依次重启 Web/SIWC。正式登录状态自动恢复，CHANNEL_CONFIGURED model_count=8，无人工登录。
- Web/SIWC active，/health ok，原 HTTP DevKit 保持不变。未修改专业业务机制、WAR-171 或 Git 源码。未推送 Git。

## 真实产品验收
- 当前作品 war170-e1-last-letter，现有剧本主会话 fabe8217-b0cc-4bc5-8359-a97cc0ac39f1；通过真实正式专业 Agent HTTP API，不是独立合成 Provider 探针。显式仅讨论，不写作品。
- 主会话三轮回复 FIR-731；新建 Side Talk 8b02adab-b026-456d-80dc-0f41c106be60，两轮回复 SIDE-842；主/Side 并行请求均完成，归档独立。为人工复核保留测试对话，未删除历史。
- 主会话真实 knowledge_catalog + knowledge_read 两轮工具调用及最终自然语言总结 N@6，未要求创作变更；检查 tasks、attempts、versions、knowledge_document_versions、professional_work_versions、creative_decisions、publications 的计数前后相同。此为有界计数检查，非全库逐字节比较。
- 6 次完整 Agent 对话、8 次远程模型请求，均通过；5 delta /3 full /0 HTTP fallback。增量覆盖率62.5%。真实工具调用链3次远程请求均 delta。
- 主续聊 10112/10247 cached；Side 续聊 10240/10388；工具链 30720/31623。另有0缓存情况。传输统计见 transport-summary.json 与 transport.log：业务真实工具定义较大，增量仍带稳定配置/工具定义；不能以独立小工具探针的299/812B预期真实业务请求大小。
- 全量与增量样本不完全同输入，均值差异不视为严格受控对照；JSON应用层发送字节不等于网络线路流量。
- 未测试真实认证过期、长时高并发、真实业务写入重试、浏览器人工交互。本次不修改这些业务机制，不研究 Message Edit。

## 回退
设置新增 drop-in 中 SIWC_WS_MODE=http 并 daemon-reload/restart canvas-lab-siwc，可强制 HTTP；删除本次 90-websocket.conf 并 daemon-reload/restart 则回原 HTTP DevKit。两者均应先检查活动请求。未实际回退，当前 WS 已启用。
