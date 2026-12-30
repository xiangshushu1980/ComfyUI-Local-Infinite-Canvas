# WAR-170 E0 · 原生 Agent 生命周期验证检查点（2026-12-04）

状态：E0a SDK 级技术试验 PASS；E0 整体未通过。E0b 真实文本渠道阻塞；产品后台执行/持久化/画布体验未证，不能进入 E1 验收。以 P5 冻结契约及本检查点为接续入口。

## 现场与版本
- Eric DCR hotmail 无设备，kshell@live.cn Eric 在线；Linear WAR-170 In Progress，近期评论为空。P1–P5 冻结 SHA 全与 Issue 一致。直接在既有新版导演开发线 /home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204，从 14a6739ec6507d0724061fbd25a5ab3fec466c74 干净状态开始。测试代码提交 ab86b26435339eff3711449f1d61cf301cae3315，回读工作树干净。未创建新 worktree、数据库、持久服务；临时 mock HTTP fixture 自动关闭。
- 正式根旧改动保留，未改正式服务/启动配置、作品数据、认证或 GPU。旧 Web unit 的 WorkingDirectory 仍 war-169-v1-integration-20261202，3000 不可达，17373/8190 未监听；旧 I4e 体验 17381/17382 也未监听。Web unit auto-restart，实际 director.log: EEXIST director-loop.lock，空排他锁不记录 PID（runtime.ts:356 要求确认旧 loop 已停止后才能解除）。未删除锁、未启动旧 runtime，避免误恢复旧任务。SIWC 现有 17390 bridge、17392 登录页在线，后者 HTTP 200 title Canvas Lab · ChatGPT 订阅体验；配置渠道依赖 3000。两处已有 workspace 均有 Luna/Terra 渠道记录，不代表授权仍有效。

## A01 基线
在 14a6739 运行，证据目录 docs/validation/WAR-170-E0-20261204-qYRgHD（原日志保留）。
- pnpm --filter @canvas-lab/ai-director test：112/112 PASS，32702ms。
- pnpm --filter @infinite-canvas/server test：20 PASS，19 SKIP（未运行真实生成等跳过项），13974ms。
- pnpm --filter @infinite-canvas/workbench test：224/224 PASS，1695ms。
- pnpm --filter @infinite-canvas/web typecheck：exit 1，既有 23 条 TS 错误，包括 Event、菜单、Canvas 类型、CallScript pluginScripts；在新增代码之前已失败，不在本轮扩大修复范围。
- pnpm build:cli：exit 0（Vite build 13.05s，有 chunk size warning）。
- A01 整体未 PASS；离线 H3、真实媒体、浏览器复验、全部 SDK 验收未执行。

## E0a 真实源码与 SDK mock 技术试验
- 原生 ToolLoopAgent 在 workbench/services/api/text-agent.ts 运行，runModelCall 校验 CallScript；本地 adapter 将单个模型请求交给 server /api/models/agent，server requestSignal 与 HTTP 关闭关联，并非后台 Agent。agent-chat.ts 单运行槽、选中 thread/context 改变中止。use-agent-chat-store.ts 的归档与 CAS 可复用；shared/chat.ts strict schema 暂无角色/分叉字段。canvas-tools.ts/plugin-tools.ts 执行依赖当前浏览器 canvasContext/pluginProjectBinding；server CanvasSession 只负责转发，客户端关闭则工具失联。现有 Director Skill 的五个只读 SDK 工具和 Story read 服务可复用，但后台执行不能直接调用依赖浏览器的命令。Coordinator 现有 runtime.test.ts 已有注入 runTurn mock；turn-runner.ts 显式接口存在，当前实现仍有 Codex 语义，未验证新版真实 executor。
- 新增 packages/workbench/tests/war170-e0-lifecycle.test.ts，在 Node 运行 ai@7.0.155 的真实 ToolLoopAgent + MockLanguageModelV4。第一项实际 SDK 产生 skill tool-call/result 配对，结构化克隆完整前缀，主运行停在门闩时独立 side run 完成，双方请求不含另一分支新用户消息，前缀不变。第二项临时 HTTP fixture 客户端 202 后断开，Node 持有独立 controller，断开后 SDK 完成。2/2 PASS（最终 460ms）；这是 SDK 能力证明，不是产品 host、浏览器关闭、持久化或真实并发验收。尚未验证不完整 tool-call 分叉拒绝、角色权限、三角色 Skill、真实业务工具和重新打开恢复。
- 新增 war170-e0-channel-probe.ts 使用现有已保存渠道配置、原生 SIWC CallScript responses 参数（store=false, forceReasoning, developer, medium, namespace）及实际 Director SKILL.md hash 校验，限 3 step、1024 输出 token、120s timeout；不复制渠道、不改写作品、不输出凭据。对 17390 实际现有渠道发起一次 gpt-6-luna 请求，91ms HTTP401 Local channel authorization required，未进入模型推理，未获得工具调用/usage。未重试 Terra 或绕开登录，未启动 Codex 代替原生模型验收。首轮 SDK 默认错误回调输出了诊断（无 Authorization header 或凭据），随后设置 onError 不打印原始错误。实际 Skill 加载未证。
- 新增两文件首次严格 typecheck 有测试泛型/union 类型错误，已修复；最终 scoped tsc exit 0，mock 再跑 2/2；原错误日志保留。无产品行为修改。

## 最小接续及停靠
优先复用现有 Node server + ToolLoopAgent，复用原生渠道解析/CallScript 和已有 Director domain/Coordinator 执行接口；将专业文本任务的生命周期与浏览器连接解耦，服务器持有执行槽/任务和一致的 thread 快照，前端仅观察及提交；业务工具按作品与角色绑定调用 domain，画布布局投影仍走原 SDK。现阶段这是待验证方案而非已开发。不要仅移除 abort 或把模拟断线等同产品关闭页。先恢复一个现有开发入口，优先现有端口和数据，不建新环境；确认旧任务与 lock 状态，正常登录（已查 17392 登录页但其 3000 配置目标目前不可达）。然后在 ab86b26 使用 probe 完成真实 Luna/Terra 文本/Skill 与独立 run 验证；再做最小后台接线、CAS/角色绑定、分叉一致边界、关页重开、Coordinator 实际注入及相关回归。若确需认证重做、核心宿主重写或复杂后台变动，Astra 仅对真实技术缺口做定向审核；本轮未启动 Astra，SDK 已证明可移植，当前优先解除运行入口/认证阻塞。A06/A10 仍未验收；E1–E4 尚未执行。用户授权不运行 GPU，维持先跑起来原则，不因旧正式统一而另造架构。
