# WAR-169 · P5e Agent R2b 原生渠道和订阅桥接（2026-12-03）

## 限定验收
**模拟订阅端到端 PASS；真实 OAuth 仍有系统凭据加密前置阻塞，不得标为已登录。** 用户希望优先使用新版原生聊天、@画布交互，再体验决定 Skill/MCP 及专业多 Agent 执行框架，暂不开发多 Agent。

- Eric 独立证据目录 evidence/P5e-agent-R2，DevKit 固定 0a36fefeb913055c8c7a1a29b63d82b96b2e841a。保留非商业许可，修改文件显著标注，仅在个人非商业实验中使用；未将 DevKit 混入上游 MIT 仓库。
- 新版官方 Call Script 注入 tool namespace、developer role、store:false，使用原生 runTextAgent("responses")；保留 UI、AI SDK ToolLoopAgent、原生历史。未添加宿主 patch。当前脚本按每8工具分组，真实阶段前需确保工具名与命名空间在多轮工具目录变化时稳定；本次测试无插件工具变化。
- 独立 DevKit 本地补充 streamRawResponse，以原 authenticated() 权限/刷新/取消边界及官方 OpenAI SDK 传输固定 https://api.openai.com/v1/responses，只使用已获订阅权限的选定 profile；无普通API key、任意目的地址、凭据导出或自动付费降级。校验 store/stream、role、namespace 与支持字段；保留 tool SSE、完成终态、限额/中止/失败。原57项+新增6项，63/63 PASS；bridge.test 1/1 PASS（未授权、Origin、未登录、无效请求、模型目录、正常流、限额）。浏览器仅使用独立本地渠道口令，不持有 OAuth token。
- 实际 CLI 17389 + bridge 17390 + Chromium，bwrap 网络隔离；集成 fixture 在 DevKit authenticated 边界预置合成 profile，仅使用内存测试加密，对上游 fetch 全截获。三次实际 SDK 请求、真实画布读取及新建独立文本节点、工具回执、正常回复显示（body innerText 包含，日志无可见性 fallback）、聊天历史保存、刷新重读节点均通过。先前 fixture 写回执断言转义和 exact locator、集成首次路径错误属于测试 harness 问题；修正并用独立新 workspace5 重新完整通过。实际 workspace 为人工体验画布的本地副本，未发送网络。隔离进程退出，未变更人验 17379/17380。没有任何真实推理/生成、OAuth token 或账号授权。
- OS-backed storage 阻塞：WSL 无 secret-tool/kwallet/Secret Service，systemd 255 无 --user，实际 synthetic systemd-creds host 加密拒绝 Permission denied；不提权、不用明文或自行硬编码加密密钥、不读取现有 Codex OAuth 文件。优先验证受支持 Windows 用户 DPAPI（在可信本地运行时）或 Linux Secret Service；没有验证的 provider 前禁止真实授权。R2b 仅开发/模拟通过，不是产品登录完成。
- 下一步 R2c：解决 OS-backed 凭据存储（需可信 Windows 运行入口或用户授权配置 Linux 密钥库），用合成数据跨进程验证持久加/解密，再建立独立 OAuth 登录入口、明确用户浏览器 consent、模型目录读取，实际聊天由用户发起。真实订阅资格和模型可用性待验证。然后用户体验 @元素、引用图及历史/Skill/MCP，决定后续专业 Agent 架构。Gateway 暂不变动。
