# WAR-169 P5c-1 · 原 Canvas Agent SDK 挂载点核查与决策门（2026-12-02）

状态：前置静态核查 PASS；P5c-1 实施待用户决定最小宿主接点（P4b 明确要求先提案）。未签 transport/UI 或自动化运行验收。

## 基线与依据
- Eric DCR kshell 在线，执行用户 sean；Linear WAR-169 In Progress，最新正文接续 P5c-1，近期评论为空。
- P4b SHA 3277d969ab1a81531619c7193a87888f9ae125723d4109ba5dce004512dd7c44；P5b-3b4 最终报告 SHA eff745b10130a8bd2e61fc9b644ead7a85b518576fb55bb08cb99e23b2bb2682，现场匹配。
- v1 独立候选 10fc57cc2ef208253b7e7db9f6d19195c346b8fb；既有未跟踪 plugins/canvas-lab-gateway/node_modules 保留。I4e 0d05520；正式根 d6b6731e44b21260885160bd9e6825a7ed274143。正式 web/agent/gateway active，PID 417/415/416。
- 读取项目 AGENTS、project-docs、linear-task-collab、原 Agent remote-control guide、modern-web-guidance 约定及 P4b/P5b 最终报告。仅静态读取，未开始前端编码。

## 实际源码证据
候选 v1:
- packages/plugin-sdk/src/builtin.ts:39,44,71-85,108-150：commands、agentTools、panels、settings、canvasSideTabs、layouts、canvasSession 和项目命令均存在，但没有 AgentPanel/provider/chat transport 贡献点。
- packages/workbench/src/lib/plugins/registry.ts:11 固定注册 builtin 贡献点集合；插件自定义扩展点并不会自行获得宿主挂载位置。
- packages/workbench/src/layouts/user-layout.tsx:119 直接挂载 AgentPanel；canvas 页面不经自定义 layout Frame（同文件条件 !canvas）。
- packages/workbench/src/components/agent/agent-panel.tsx:20-82 直接消费 v1 AgentStore/AgentChatStore，绑定 AgentChat、History、MCP。agent-chat.tsx:42-46,178-179 使用 v1 历史及本地 run AbortController。
- packages/workbench/src/components/canvas/canvas-side-panel.tsx 使用 canvasSideTabs，左侧 border-r、独立视图 scope；project.tsx:1094 挂载。该扩展不能替换右侧聊天入口，切换 tab 也会销毁视图 scope。
- SDK types.ts:674-699：panel/side tab 公开 Content 形态，不是 Agent 聊天运行时提供者。

I4e 原 Agent:
- infinite-canvas/web/src/components/agent/agent-panel.tsx 包裹 LocalAgentPanel；local-agent-panel.tsx:384 EventSource /events、:716 /agent/codex/turn、:824-966 工具确认、项目校验、状态与结果回执、取消，包含 targetClientId/expectedProjectId/connectionEpoch/expiry。组件还依赖旧路由、Antd、i18n、stores、媒体引用等，不能宣称原组件可无改动直接编译。
- web/src/services/api/canvas-agent.ts 保留原 token 请求方式、postState generation/path 校验、interrupt、approval、history ack 等；canvas-agent/src/server/http.ts:135-152,185,473 原配置/认证/SSE/状态/工具结果/工具入口/interrupt。认证配置未读取明文、未复制。
- 现有协议必须保留，不能拿 v1 内置聊天替代原 Agent；不同协议、旧/新画布 schema 转换需验证。

## 决策建议
A（推荐）：为右侧现有 AgentPanel 增加窄的 project/view-scoped provider/Content 扩展点或等效最小宿主接点。保留原入口、右侧位置及 v1 默认回退；启用原 Agent provider 时仅一个活动聊天/写入通路，禁止同时运行两套。核心 hook 单独提交；旧 Agent UI、transport 和旧新画布 DTO/command adapter 放自有插件，复用原服务与认证契约，不引入替代 Agent。尽量复用旧组件和逻辑，必要适配依赖，实际复用比例待编译验证。未启用时保持 v1 默认行为。SDK CanvasSession/commands/abort scope 承担项目读写，不绕过宿主事务。
B：仅 SDK canvasSideTabs 挂载原聊天。能避免宿主修改但变成左侧附加面板，原右侧 Agent 仍存在，生命周期与用户要求不符；不推荐。
C：直接重写/替换 v1 AgentPanel 与 store，耦合更深，长期上游跟踪困难；不推荐。

## 获批后测试门
1. 先冻结 I4e 相关原源码、候选、正式状态以及隔离 HOME/XDG/浏览器数据；按需查询 Modern Web Guidance，依赖缺口不得擅自安装。
2. 增加窄宿主接点，验证未启用/禁用/卸载回退，唯一 provider，scope cleanup，无第二个聊天会话或真实模型请求；回归 SDK/Workbench。
3. 用假 token/独立 loopback SSE/HTTP mock，原协议 read/command、目标项目与 client/generation/expiry、重复和迟到结果、切项目/断连取消，验证 v1 事务和 read-only snapshot；真实隔离浏览器核对原右侧 UI。
4. 下一 P5c-2 再验证历史、@节点、Skill 发现、审批入口；真实认证使用、真实推理、正式切换须分别遵守授权。无真实 token/生产项目操作、GPU、Hive lease、模型调用。
5. 本次没有运行新增自动化测试，也没有应用补丁、安装依赖、启动或重启服务。不能将静态证据称为运行 PASS。实际测试在方案 A 获批后连续推进。

保存本报告前未修改代码、I4e 或候选。正式根原有未提交成果不清理；本报告为唯一新增文件。WAR-169 保持 In Progress，停在 P5c-1 决策门。
