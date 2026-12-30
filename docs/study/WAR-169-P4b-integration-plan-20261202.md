# WAR-169 P4b · 上游 v1 底座整合实施与验收计划（2026-12-02）

状态：用户确认 B 为优先验证方向；本方案待用户确认实施。P4b 设计完成，P5a-0 尚未开始。不得把路线选择当成所有实施、真实模型/GPU 或正式切换授权。以个人本地创作工具为边界，不引入通用备份/同步、第二套资源调度或替代编辑器。

## 1. 固定输入、目标和 Git 策略

- 上游官方 basketikun/infinite-canvas main a848b4694c81409992bff6950a188a8c97ec6e1b（v1.0.0），已在 /tmp/war169-source-compare/compare.git 保存 Git 对象。此为实验固定基线，不宣称今天远程最新。P5a-0 核查 Git 对象与远端标识后，在独立仓库/工作树建立上游跟踪引用与 B 实验分支；不随浮动 latest 开始构建。
- 自主成果来源 I4e 0d05520c44bd6c2547fa4a77cf081cce8c1f2b37；原 I4d checkpoint 67320232b26061ad99b5c950b442f6088f7764a9；P05 f6d253af58a54b00f260981c2bc9f02dc5989fbb。I4e 未提交 Resume Skill/报告与后续主线增量须重新检查并在最终接入前明确冻结。正式根 d6b6731e44b21260885160bd9e6825a7ed274143 及未提交用户交互补丁不得覆盖。A/I4e 保持可用备选；未证明 B 以前不切换。
- 两来源无共同 Git 祖先。B 的开发历史以官方上游真实提交为父链，不用把新版源码整目录复制到旧分支假装继承上游。建议单独隔离仓库（候选 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202，尚未创建），逐批引入自有源码，记录每批源 SHA、路径、许可、适配差异。旧仓库提交历史完整保留；P6 再选择目标 remote/main 和历史保留引用，需用户批准，不 force push，不直接合并无共同祖先历史，不擅自移动旧目录。方案中目标路径是逻辑候选而非已实施结构。
- 官方 apps/*、packages/*、plugins/director-desk 尽量保持原样；自有插件拟置 plugins/canvas-lab-gateway 与 plugins/canvas-lab-director；原 Canvas Agent 和 Gateway 作为独立 services/canvas-agent、services/comfyui-gateway（或保留现目录名，P5a-0 根据相对路径依赖确定），可在同一仓库维护但各自启动。不得因目录调整破坏运行依赖、技能、许可、工作流文件或 Native H3 Python 路径。
- 上游核心 patch 仅在已证 SDK 缺口时引入，单独提交并说明问题、接口、测试、未来 rebase 方式，避免另建编辑器。3D Director Desk 优先原样使用，后续专业工具整合不扩大本专项。Astra 在 P5e 及高风险接口门按需独立审阅，不为重复研究启动多 Agent。

## 2. 模块/文件迁移表（按源路径，目标在相应批次冻结）

| 来源 | 目标及操作 | 不可丢失或不可直接复制 |
|---|---|---|
| 官方 a848b46 apps/cli、packages/workbench/server/shared/plugin-sdk/model-runtime | 原样固定，CLI local server 主入口 | 不先改框架；纯 Web 无外部 MCP，不作为主验收宿主 |
| comfyui-gateway/src/{registry,bindings,free-workflows,ui-workflow,comfy-client,runner,tasks,uploads,preview-hub,step-plan,server,config,resources,setup}.js 与 workflows、mock、test、package/lock、资源索引和自定义节点 | 保留既有 Gateway 服务与完整相对依赖，先复测原行为，再仅修整更新/资源/Hive边界 | 不重写 Qwen backend，不自动安装/更新/重启；不要移植第三方新增创作功能；保护现有 Qwen enhancer 本地未跟踪 7 文件；资源安装和真正推理非首轮 |
| web/src/services/api/{image,video,free-workflow,audio,resources,gateway-status}.ts；canvas-free-card-panel、canvas-side-panel、use-plugin-host、project、模型/资源选择相关 | Gateway 插件 typed client、settings、side tab、nodes/custom Panel；标准模型 Call Scripts 可选；保留专用 workflow schema/参数 UI | 多图、多参考、音视频、LoRA、任务归属、预览、取消、结果原始媒体不可被通用模型 schema 截断；不复制旧 project.tsx 全文件 |
| canvas-agent/src/agent、server/{http,mcp}、canvas/{session,types,schemas,tools,operations}、原 web local-agent-panel、use-agent-bridge、use-agent-store | 原 Agent 保留服务、Codex app-server、历史、审批、Skill、MCP；通过 v1 CanvasSession/commands/transport adapter 与项目绑定适配；面板优先 SDK，否则最小宿主 hook | 不新建主 Agent/CODEX_HOME、不复制认证、不得同时两套写入同一项目；@节点与项目绑定/取消/迟到响应必须正确 |
| canvas-agent/src/director-domain、director-service、director-camera、director-contract、scenemap、tools/h3-compiler、原导演 Skill | 保留 SQLite/业务契约与 Python 执行，尽量不改领域逻辑；HTTP/MCP adapter 接入 | 保留 Gate/approval/Attempt、Native H3 单次派发、租约、证据与历史媒体；不强制 Native H3 改经 Gateway |
| web director-layer/activity-layer/identity、director-nodes、professional-preparation、take-candidate、director-projection、canvas-persistence-v2、store | Director plugin，复用投影纯函数/卡片内容，按新 SDK 实现投影及布局、短引用/映射与 metadata/projectData；必要 overlay 最小 hook | 三类专业关系 semantic/dependency/io 不降为普通连线，原编辑器拖动/焦点/中键等行为保持；短引用不改业务 ID、禁止恢复取消的 integer-project.tsx |
| 正式根 10 个非 dist 改动（P3）与 WAR-97 | 逐项对比新版已有能力，再移植缺失 V 键/重命名/图片/Markdown 操作；canvas-node/project 重叠需行为验收 | 不直接覆盖上游编辑器；dist 重新构建，不复制旧 bundle；证据目录按索引追溯 |
| 旧存储与真实 Story | 独立数据目录及必要样本副本验证，保留原 origin 和 SQLite 权威源 | 不直接迁移/覆盖浏览器数据；用户是否需要已有创作数据进入新底座在切换前确认，仅按实际需求做必要映射；不扩大通用备份导入功能 |

## 3. 阶段与独立验收门

| 停靠点 | 任务与验收（通过才进入下一步） |
|---|---|
| P5a-0 | 新对话读取本方案及 P1–P4a、最新 skills/Linear；核验 Eric、源码对象、当前正式服务/运行目录、隔离目录/端口无占用；冻结 Git refs、运行配置、工具链与原环境前后基准；创建隔离源码工作树及数据目录（待授权），不执行安装或启动。 |
| P5a-1 | 本地隔离安装/构建官方 CLI；上游 packageManager pnpm@12.6.0，engines Node>=22；现场 Node v24.18.0、npm 11.16.0、pnpm 11.22.0，必须验证/隔离指定版本，不升级全局工具。固定锁文件，记录安装来源/耗时、构建与 upstream test 结果；锁版本不兼容停靠，不随意改 lock。 |
| P5a-2 | 运行固定源码 CLI local server，独立 HOME/配置/数据/浏览器 origin/端口；确认 MCP config 写入只在隔离 HOME。CLI 已见 serve --data-dir / --port，默认 17371、默认 ~/.infinite-canvas/workspace，不能用默认值。真实浏览器创建测试画布、节点/拖动/连接、刷新重开、官方插件启停与基础命令，记录客户端/项目绑定。无真实 LLM/GPU。 |
| P5b-0 | 独立 Gateway 副本+原有 mock/comfyui-mock.mjs 与 tests，锁定必要能力及请求/响应 fixture；先只测原服务，复用 npm test 的定向测试。明确 UPDATE_ENABLED=0、COMFY_URL=独立 mock、DATA_DIR/WORKFLOW_DIR/COMFYUI_DIR/COMFY_WORKFLOWS_DIR 等均隔离；检查 appRoot、资源索引、启动恢复及 service 控制调用，阻断对正式 8188/8190 与实际 Hive/安装/更新的副作用。记录实际源码配置而非仅环境变量断言。 |
| P5b-1 | 现有 Gateway 服务接入 v1 插件；先 registry/schema/侧栏、动态参数、LoRA、可见模型、自由卡片导入/同步；以既有 API 路径契约为准。一个简单标准调用可试 Call Scripts，但不要求全部改用。 |
| P5b-2 | 真实 registry+mock 执行全链：图生图/文生图/多模态 H3，含上传、绑定图、任务、进度、预览、取消、回写、刷新重开。旧服务与新插件同输入同结果/归属；无 GPU。 |
| P5b-3 | Gateway 独立维护边界：旧更新器不动正式源码、资源索引自有、通用入口与 prompt-optimizer/interpolation/runner OOM/free-memory 的 Hive 门；使用 fake lease/loopback 测 missing/expired/wrong-owner、未知提交不补发、取消范围、授权次数；不能以模拟当真资源租约证明；真实 GPU 后置单独授权。Gateway 门通过再进 P5c。 |
| P5c-1/2 | 原 Agent transport / UI 接入：先 mock read/command/project scope/取消，后原 Agent 的历史、@节点、Skill 发现与审批入口。复用真实认证的操作必须隔离、明确无并行写项目，真实模型调用单独确认；若 SDK 无原聊天挂载点，最小宿主补丁先提案。 |
| P5d-1/2 | 复用 Director Domain/Service、相机/H3/compiler 测试；再用《等一下》副本验证 Story/Shot/Take/短 ID/三类关系/候选与专业视图；拖动、焦点、中键、四角、刷新重开及 V 键等实用功能。无新生成、无正式审批/数据写入。 |
| P5e-1/2 | 综合回归、官方 3D Desk 可用及项目范围内只读工具，Astra 独立审阅关键适配；真实模型/GPU 仅在确有必要及单独授权后使用，按现行 Hive 租约、冻结输入/唯一执行/对账。未证项目标注，不签假 PASS。 |
| P6 | 用户确认切换后才处理主分支和正式服务，保留旧根与全部工作树，按验收版本建立稳定运行入口；检查正式 HTTP、真实浏览器、原 Agent、Gateway、导演数据；失败回到原路径和服务配置。归档索引/必要 refs，删除、移动、推送另授权。恢复 WAR-159 I4e 真实交互验收。 |

## 4. Gateway 首批最小证明矩阵（真实定义、模拟执行）

现场 registry.json 21 登记项（非所有工作流均实机验证）。固定以下定义与必要变体/参数、内容 SHA 在 P5b-0 记录：
- image-z-image-turbo：prompt、width/height、batch/seed、steps/cfg、sampler/scheduler/unet、LoRA；多图和普通图片输出。
- image-qwen21：prompt/negative、cfg/steps/seed/resolution/refs、variants、LoRA；图生图引用顺序及结果。
- video-h3-ref2va：prompt/width/height/length、steps/cfg、transition_step/lowres_scale/rho/w_min/w_max、refs/videos/audios、minMedia；多媒体输入及 duration、视频/音频结果归属。
- video-h3-frames：task_type、frames；首尾帧或相关模式必须根据实际 schema 验证，不假定自动识别。自由工作流 UI/API JSON fixture 需验证导入、错误绑定、源变化同步；实际缺少音频/3D 注册项则记录缺口而非扩展首轮。

API 对照：GET /api/workflows、/api/workflows/:id/schema、/api/loras、/v1/models；free-workflows sources/list/import/get/sync/patch；POST /v1/images/generations、/v1/images/edits、/v1/videos、/v1/free-workflows/:id/images|videos；GET /v1/videos/:id、/api/previews/:promptId、/v1/videos/:id/content、/v1/tasks/:id；POST /v1/videos/:id/cancel。具体请求体、上传字段和响应结构取自现有源码/测试，不臆造。复用 bindings/qwen-edit/h3-lora-workflow/runner-vdn/preview-hub/tasks/retry/runner-oom/free-workflows/uploads/registry-atomic 等既有测试，必要增加插件桥接回归。既有测试不等同新接口验收；mock 必须记录实际 /prompt payload、输入顺序、唯一调用次数、终态及媒体 SHA。禁止连接生产 ComfyUI。

## 5. 停止条件、记录与接续

若 B 遇到复杂工作流能力丢失、原 Agent 无法合理接入、导演投影/数据无法安全保留或必须广泛修改上游核心，停在对应门，记录实际失败与最小改进选项，由用户决定继续 B、阶段性 A 或延后特定功能。不自动扩大项目、重新做整套框架。优先修最小缺口而不是因单个构建/配置错误马上放弃 B。

每批固定输入 SHA、源路径、diff/patch 与测试命令、耗时/exit、预期/实际、输出路径/摘要、服务端口与状态、PASS/PASS WITH CONDITIONS/BLOCKED，注明未证与下一停靠点；代码提交只在隔离分支、按批次，权威报告写 Eric docs 并回读、Linear 保存简短状态+路径。原始证据留独立 validation 目录。新对话从 WAR-169 与最新 P5 报告接续，不依赖聊天上下文。

当前现场复核：正式根与 I4e HEAD 未变，三项正式服务 active；P4a SHA 10ce84e2334b729376127f90f32d67fa471940234562e481214e8ae30260a34b 匹配。未新建工作树、安装、构建、启动、代码修改或 GPU/模型调用；候选路径、实际依赖可获得性、端口和运行参数需 P5a-0 核实。P5a-0 需用户批准后执行，P4b 方案保留用户决策门。P5 后续按逐阶段确认，不提前跳过门。
