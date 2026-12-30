# WAR-164 · R5 Agent / Director 深度验收与收口审计

2026-11-30，Eric / DCR kshell。范围为只读审计与定向自动回归，不改产品源码、不改界面、不提交/合并/部署、不切换正式服务、不调用真实 Codex 推理、GPU/H3、Gateway/provider 或 Hive 租约。原编辑器 project.tsx 是唯一产品界面。用户明确要求：任何新增、删减、交互/功能行为变化必须先确认；本阶段未提出或实施 UI 改动。

## 1. 现场与环境

- DCR 账号确认 kshell@live.cn，Eric 在线。
- 正式 canvas-lab.target active；Web 3000、Agent 17373、Gateway 8190 均 HTTP 200。保持正式旧配置，不修改。
- 临时整数体验 Web 3318、Agent 17475 均 HTTP 200；Agent health hasCanvas=true、clients=1、codexBusy=false。继续保留，未重启/停止。
- 实施树 /home/sean/projects/canvas-lab-worktrees/war-164-r4b-original-20261129，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067，累计未提交补丁；不擅自提交、清理或重置。
- 当前体验 Workspace 为隔离样例：ST1/C1/SC1、两个示例 Shot S1/S2；SQLite quick_check=ok，objects=3、versions=3、Plan revision=1、attempts=0、artifacts=0、Take assessments/choices=0。它不是 WAR-44《等一下》I4c 的真实 R2 故事，不能作为 I4d 数据基线或真实专业验收。
- 体验 Codex HOME 未登录，codex login status 返回 Not logged in，/agent/codex/models HTTP 200 但返回0个模型；正式 HOME 的 Codex 登录状态为 Logged in using ChatGPT。没有复制认证、没有共用生产 HOME/线程历史。真实 Agent turn 因此未测试。

## 2. Agent 验收矩阵

| 项目 | 证据与结论 |
|---|---|
| 整数工具目录 | 原 HTTP /api/tools 与真实 stdio MCP 共享六个工具：integer_workspace、integer_list_connections、canvas_read_confirmed、canvas_mutate_graph、director_objects、director_professional。 |
| 业务身份与上下文 | OriginalIntegerTools.messageContext 在服务端按当前浏览器 client、connection、navigation epoch、Canvas、Story、节点及 message metadata 精确核对；构造 C{n}/ST{n} 与 N{n} 短引用说明，不注入业务 UUID。越界引用拒绝。HTTP turn 入口在调用 Codex 前构造该上下文。代码路径已核查，未由真实 Codex turn 端到端证明。 |
| 普通 Agent 工具 | 原 HTTP/SSE、原 IDB CAS、MCP 实际工具调用及读回有 R4b 专项证据；普通 Agent 图写入限 text/group/link，不是全量旧工具等价迁移。 |
| Director Agent | 实际 MCP list/read/Plan reserve-edit/revise/CAS/重启与越界拒绝有 R4b 专项证据；Agent 不获 reviewer/owner 决策、审批、lease 或外部派发权。 |
| Codex 会话 | 原 UI 端点和 app-server 集成已有模拟/协议测试，但当前隔离 HOME 无登录，真实模型 turn、真实上下文消费、真实模型输出及线程恢复尚未验收。不能用测试中的 Codex HTTP mock 冒充真实对话。 |

## 3. Director 与专业历史

- 原 DirectorLayer 已在原编辑器中接入整数 Director snapshot/command，Plan、Shot、版本、父子关系、专业 VW 与布局等已有真实 Chromium/HTTP/MCP 限定验收。R4b Director view 报告记录 R3 浏览器 53/53、Agent 定向 46/46；用户反馈修复后的中键拖动、短引用复制、SHA 完整值复制另由 22/22 定向测试覆盖。
- 当前体验样例仅两镜 S1/S2，无专业任务/Attempt/Take；不能要求用户据此验收真实摄影机证据或 Take 管理。
- 独立专业历史副本读取 SC1/V4、S5/V2/A1、S9/V5/A3、SEG1/V7/A7 成功；TAKE1/V8/A8 为 simulated=true，原绝对路径与复制目录不匹配，正式 Take media/selection 不可用。未篡改历史回执、未将模拟 Take 改成真实。
- R4 最小产品收口把原 I4c R2 MP4 以普通参考素材导入，保留 SHA 36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb，实际 Chromium 解码播放、刷新后仍可读；13/13 PASS。它是历史参考媒体，不是新 Take，不改变 TAKE01 选择或导演评价。
- ProfessionalPreparation 当前只返回观察结果：observationOnly=true、authorityGranted=false、executionEnabled=false、operatorReviewReady=false、handoffVerified=false。用户审批、reviewer 决策和真实执行授权仍严格分离；未创建新任务、Permit、Lease 或 Handoff。

## 4. 当前代码/回归证据

本轮在当前累计工作树重跑：
- Canvas Agent 全套 npm test：242/242 PASS，0 fail，31.64s。
- npm run test:director-http：17/17 PASS，0 fail；包含真实 SQLite/Runtime/Take/编译/授权边界的 CPU/受控测试，未执行 GPU/H3 推理。
- Web npm run typecheck：PASS。
- 既有 R4b 用户反馈浏览器：22/22 PASS（首次/再次同卡打开、普通卡与 Director 卡内容区中键拖动、短引用及 SHA 剪贴板、刷新/重启与旧 V2 保护）。
- 既有 Director view 浏览器：53/53 PASS；Agent 定向 46/46 PASS；历史参考 MP4 实际播放及深核验 13/13 PASS。
- 既有原普通图/媒体/插件浏览器 53/53 PASS、受控基础图像生成 12/12 PASS。插件 UI 仅本地模拟 LoRA catalog；不证明真实插件生成。基础图像生成由 Playwright 本地 fixture 响应，不是真实 Gateway/provider。真实视频/音频/文本生成、真实 H3 与 GPU 均未执行。
- 保留各轮失败日志；本轮未重复底层 allocator/schema 全量矩阵。

本轮新日志（实施树 docs/validation/WAR-164/r5-agent-director-closure-evidence/）：
- agent-unit.log SHA256 5b434e06b8dd72214abb77c20626355c61668d6c07c046afa2269d6d322be774
- director-http.log SHA256 9e4c6262124c090ad855e740d028ff0e4c0d33f058d25f7ec3e7fb313514c507
- web-typecheck.log SHA256 01cdb6ababf6b22f996d3de8ecec72eee4ed38e617b92d304c96413dbdecb85a

既有证据：
- r4b-user-feedback-evidence/browser-r1.log SHA256 8a3b87d5f2b9284018a99ec234008998fa8a3d9fb05408d93521fbc02b64b3e7
- r4b-original-director-evidence/agent-tests-final.log SHA256 04de7f09abf090e39e4a0326f00958ba1c01bef8ab655ff98482bb985c8effc0
- r4b-minimum-product-evidence/browser-r4.log SHA256 ac27805c7806bad239c6075f0280398af794fdac04ddb8f677182bcf3d4e7f16

## 5. 尚未达到正式收口的项目

1. 真实 Codex Agent turn 未验：体验 HOME 无登录，模型目录为空；需在隔离 HOME 完成单独登录，再做一次只读、禁止画布写入/生成的真实对话，证明实际 prompt 收到 C/ST/N 短引用且工具回读正确。不能共享生产 Codex 线程数据库或复制认证，除非用户明确授权。
2. 真实 I4c 专业故事未在整数体验入口验收：当前 ST1/C1 是空样例；I4d 必须使用原 I4c《等一下》R2 受保护基线的独立副本/经过验证的整数 Story，不能把样例或其他 P05 fixture 冒充原故事。原故事与历史 TAKE01 不得改写。
3. Take 正式历史身份与媒体仍有限定：参考 MP4 可以作为普通媒体播放，但不能把 simulated Take 变成正式候选或批准选择；需按 I4d 所需的历史可读/适用性口径处理。
4. 旧产品功能并非全部恢复：真实 Gateway/provider 图像/视频/音频/文本生成、插件生成与完整 applyOps、项目改名/删除/ZIP 导入导出、素材库/共享资产插入、PoseAtlas 等仍有禁用或未验证项。它们不能被宣称已经恢复，也不能静默删除。哪些属于 I4d 前置、哪些允许在 WAR-164 后续单独收口，需要用户确认范围。
5. 正式服务切换未进行：正式 3000/17373/8190 仍是旧配置；没有正常 Chrome 的整数模式最终验收，没有正式整数 Workspace/回滚切换证据。当前体验版不是生产版。

## 6. 下一步与停止边界

R5 的只读审计与自动回归已完成；WAR-164 仍 NOT READY / In Progress，不关闭、不切换生产。

建议下一项只做：在隔离体验 HOME 进行 Codex device-auth 登录，然后一轮只读真实 Agent turn（查询当前 C1/ST1 的 Plan 与 Shot，明确禁止任何修改、审批、派发和生成），验证短引用上下文、MCP 调用、消息/线程回读。若用户不希望单独登录，可暂停真实 Agent 体验，不复用正式 HOME。

之后在受保护副本上验证真实 I4c 故事的 Director 只读投影与历史媒体；再按 I4d 需求确定旧功能最小保留范围。所有界面新增、删减、交互变化先由用户确认。正式切换前必须完成正常 Chrome 验收与可回滚证据。WAR-164 Done 后才恢复 WAR-159 I4d；I4d 原计划保持不变：用户确认 S02 修订意图/参数，正式 CAS，CPU 关键帧与新 Segment 清单准备，核查 S01 复用、S02 新版本、旧 Take 不可变、Gate/审批/生成授权不继承。不得把 52mm 实验值当作用户决定。
