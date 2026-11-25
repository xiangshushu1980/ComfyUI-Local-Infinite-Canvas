# WAR-153 — Hindsight Hook 与 Luna 阅读开销核查
日期：2026-11-25；只读核查，未修改宿主配置或服务。
## 依据
Eric Hindsight Coding Agents 0.8.8；~/.codex/hooks.json；~/.codex/config.toml 的 hooks/memories；~/.hindsight/coding-agent.json；插件 dist/codex-hook.js、codex-sessionstart-hook.js、codex-stop-hook.js 与 skill/SKILL.md；coding-agents-logs/diag.jsonl、usage.jsonl；Luna session 01a210ce-cd44-74a1-aa5d-7bdcde5e4c18 的 Codex rollout。
## 配置与机制
Codex 三 Hook SessionStart/UserPromptSubmit/Stop 超时 30/60/60 秒，hooks/memories 已启用。配置仅指定 Codex reflectTimeoutMs=50000；未见 autoInject 等覆盖，所检查 shell 相关环境变量未设。源码默认 autoInject=reflect、自动 low budget、pageRefreshEveryTurns=1、retainSessions=true、autoSeed=true。首次综合成功后通过会话缓存避免重复自动综合；空结果、失败、新 bank 延迟、禁用等有条件分支。每轮默认刷新页面导航，符合条件的 Reflect 失败降级 Pages/Recall。宿主正常记忆机制应保留，Agent 主动追加检索遵循插件规则与认知缺口；无记忆环境才降级。Pi 使用持久插件模式，但 Eric 实际注册未证。
## 本次运行
2026-11-25 UTC+8：11:45:21 session_start 485ms；11:46:11 reflect_failed 50037ms；11:46:13 reflect_fallback_pages 1343ms/8；pages_ok 72ms/8；11:47:54 retain_ok 213ms/17条目。前三类日志按时间与 rollout 对齐，retain 与 usage 有明确 session ID。自动 Retain 实际执行，修正上一报告未区分宿主写回与 Agent 只读的局限。
rollout 中对应两个 Hook developer message 分别 4092/8176 字符、4142/8613 UTF-8 bytes；不等于纯记忆正文，也非精确 token 数。无可用精确分项 tokenizer。首模型调用 25194 input，末次 72493，累计 650342，缓存575360，非缓存74982；包含系统指令、工具 schema、记忆、文档、历史和重复发送，不能全部归因于文档。原始日志保留在原位置，不复制记忆内容。
## 规范影响
用户级 ~/.codex/AGENTS.md 与 ~/.pi/agent/AGENTS.md 仍保留研究资料默认 Linear、明确调用本地知识的旧规则，需按 ~/.pi/agent/config/codex/README.md 的权威源生成流程修订。WAR-153 只负责策略一致性；具体 CLI 接入留 WAR-154。建议采用目标驱动充分式阅读、渐进展开、足够即停止；保持 Hindsight Hook 和认知机制，不把记忆作为单纯历史线索。当前仅核查，不改变超时、插件配置或服务，不重跑模型。

逐次 input tokens：25194, 25921, 28402, 30132, 38327, 41302, 45288, 45733, 50724, 57111, 59384, 59760, 70571, 72493。
