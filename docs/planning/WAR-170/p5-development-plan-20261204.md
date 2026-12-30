# WAR-170 · P5 综合开发方案与验收标准（待用户确认）
日期：2026-12-04。状态：P5 实施候选；P1–P4 已冻结。本文件为本轮权威候选方案，不是实施授权或运行验收。只做静态核查、设计和文档/Linear 保存。
## 1. 依据与现场
- Linear WAR-170 In Progress，近期评论列表为空。Eric DCR 实查 hotmail 无设备，kshell@live.cn 的 Eric 在线（9e65c2f3-34c1-4e3c-aa56-992651454719）。
- P1 §6A SHA256 931c02a4ed4f9c545bcaa7aa0186bab6315adf098daf78f01fdb5eb363b17cd0；P2 ac8072b3e9290ce0238156a38b5271a8e7fff5099a305e0ed85edda52836302a；P3 9da82f5f6f66047651f3a3d5a2b886c1bd2dadb3c4eba7f29adfbaaf714e2cfe；P4 546588778f8867da953c3cb606d5328c31396f1b7af526b66a7a7047ad14f48d；统一原文 ../WAR-37/script-entity-product-discussion-20261204.md 213b0beacc5682f1a301743441adeb9f4c9559e5da28c56f1ba5e79b83e6a8cb。均实查 SHA 一致。P2 Astra Conditional 六项已吸收并纸面复核，非二次独立 Ready。
- 继承 WAR-37 canvas-first-design-decisions-20261125.md / technical-architecture-audit-20261125.md Q1–Q40（后者实施及验收索引）；WAR-159 旧树 war-159-i4e-20261201 的 docs/validation/WAR-159/I4e-agent-collaboration-architecture-D1-D4-20261201.md §1、I4e-v1-director-resume-plan-20261204.md、I4e-S1b2a-browser-install-20261204.md；WAR-169 新底座及历史验收。D4c 具体引擎不是首版要求，以 P4 为准。WAR-170 只覆盖剧本→实体→导演 Intent/Beat 文本闭环，不代替 WAR-159 单镜生成或 WAR-169 正式统一验收。
- 正式根 /home/sean/projects/canvas-lab HEAD d6b6731，有既有未提交改动，保护。新候选独立仓库 /home/sean/projects/canvas-lab-worktrees/war-169-native-generation-20261203 HEAD 54585ececfee25c9b81483a42b8f3cbb3127bb8e；导演接续仓库 /home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204 HEAD 14a6739ec6507d0724061fbd25a5ab3fec466c74，git status --short 无输出，git merge-base --is-ancestor 54585ec HEAD exit 0。推荐从 14a6739 另建隔离实施树，避免重复迁移，保护现有候选。正式 Web service WorkingDirectory=war-169-v1-integration-20261202 (8c7e107)，状态 activating，3000/health HTTP 000；原 Agent/Gateway inactive。不能把候选和正式运行环境混同；本轮不启动/重启，不动服务。正式基线统一与用户体验入口在实际部署时单独停靠。
## 2. 复用核查（静态观察，历史 PASS 不作为当前运行 PASS）
以下源码路径相对 14a6739。
| 能力 | 现场依据 | 实施结论 |
|---|---|---|
| 原生 Agent | packages/workbench/src/services/api/text-agent.ts:2,102 ToolLoopAgent；agent-chat.ts:103–145 使用原生模型配置、消息、压缩、工具；170/189/211 记录用量和消息 | 保留原生模型渠道、登录、CallScript、工具和模型循环；不迁旧 Codex 宿主，不建立新模型框架 |
| 聊天 | stores/use-agent-chat-store.ts:14–28 AgentThread messages/contextMessages/contextTokens、单 run；209–217 createThread 空记录；services/api/agent-chat.ts:40–101 单运行守卫、activeThreadIds 变化及 canvasContext abort；shared/src/chat.ts:7–11 严格 archiveThreadSchema | 实际阻塞：切会话/画布上下文会中止；分支元数据、按 thread 的执行槽、任务生命周期和模型/工具配置快照未证，先技术验证 |
| Skill | plugins/canvas-lab-director/src/tools.ts:11–31 显式 allowlist 8 Markdown 文件和五个只读工具；skill 返回 SHA，list/resolve/inspect/context 可读 Resume/source/version/gate/take；S1b2a 历史真实浏览器安装和只读绑定 PASS，模型会话未证 | 保留 Director Skill 和读取方法，新增剧本、实体角色入口及参考（复用 P1/P2 专业方法），实际加载记录版本/文件；不把调用 Skill 等同独立因果证明 |
| 领域 | packages/ai-director/src/director-domain/store.ts:19 ObjectKind=entity/scene/shot/segment/take，31–57 projects/objects/blobs/versions/publications/submissions，116 DomainStore；business-schema.ts:4 短引用种类 scene/shot/segment/plan/task/take/batch | 复用 SQLite+本地文件、版本/CAS、整数短引用及 Story registry；原文、章、N/W/D 专业知识对象与作品级/章节级引用缺口需加法适配；不得假设已有章/剧本完整 schema 或把 N/W/D 都塞进旧镜头 Plan |
| Coordinator | task-schema.ts processes.paused、tasks.role/executor/target/expected_parent、task_inputs/task_deps/attempts；task-decisions.ts:7 decideClaim,19 decideSend,24 decideRetry；task-store.ts:119 setPaused,234–250 stale_parent/input 检查,302 claim；director-service/runtime.ts:678 pause,780–792 local dispatch；turn-runner.ts DirectorTurnRunner 接口 | 复用现有纯函数/任务存储/授权和局部运行时；需验证原生 Agent executor 注入、动态专业请求/交付、等待所需版本及 UI 状态映射；不能把接口存在当新版真实多Agent已接线 |
| SDK | packages/plugin-sdk/src/builtin.ts:28 nodes,39 commands,44 agentTools,47 nodeResources,48 projectData,73 canvasSideTabs,108 canvasSession,121 canvasApply,124 canvasSelect,126 focus,130 group,132 create；workbench canvas-resource-mention-textarea.tsx | 以现有 Director 插件增量实现，原生节点/组/多格式渲染/选择/事务；专业引用映射及未展开对象@需补，未发现明确独立 NPC overlay 扩展点（有限静态核查），必要时小型宿主挂载点，不用集中侧栏替代 |
| 导演执行 | packages/ai-director/src/director-service/{read-http,operator-http,story-read-view,professional-compiler,professional-frame,runtime,turn-runner}.ts；WAR-169 P5d 领域99/99及服务114 TS+9 Python历史PASS，S1b2a 五只读工具及刷新绑定历史PASS | 复用 Intent/Beat 方法与版本服务，新增最小专业写入边界和引用；owner/reviewer/gpu 权限不直接开放给 Agent；镜头/3D/H3/GPU 后置 |
## 3. 首版总体形态及最小契约
原生画布输入剧本→显式启动 Process→剧本先给作品结构/章场事件与缺口→实体根据已具备源段和事件逐步给世界状态→导演在当场 N/W 充分时形成 Intent/Beat；必要时剧本与实体互相澄清，导演可直接向主责请求。不是全阶段屏障，也不是强制三个常驻进程；本样例实际分别运行三个角色会话，角色可按需实例化，总导演为创作主入口而非消息中转器。复用原生 chat、工具循环、SDK、现有 Director domain/Coordinator。只有实际缺口才加代码。
- 权威作品知识：保持原文不可变版本 S；N 唯一维护事件/叙事，W 唯一维护实体/时序/人物认知，D 唯一维护表达/观众计划。专业中间依据（证据、候选、反证、未决）和专业产出是可查询内容，不保存内部思维链、不复制权威；原文/业务数据与布局、聊天、执行记录分开。
- 最小交付包语义：作品、角色/主责、范围/短引用、来源及实际版本、事实/推断/候选/未知、批准状态、可读正文/简化结构化内容、关键引用、缺口。按现有存储加法扩展（优先通用版本对象及 JSON/Markdown blob + 必要索引；具体 schema 随 E0 验证确定）。消费包按角色与目标汇编，必需直接输入/主动查/不默认加载；小样可全文，大篇不默认全注入。已存在产出直接读，不唤醒 Agent；缺口才发限定请求。知识引用、成果依赖、工作请求分别记录。
- 工具最小集（语义而非固定 API）：读原文/版本/专业成果和依据；提交自己领域候选（expected parent、输入版本、任务/角色、项目绑定校验）；查询/请求另一角色工作（目标、范围、用途、已有依据、缺口），返回实际交付引用；简短专业状态报告。复用已有 list/resolve/inspect/context/skill。统一写入口校验角色及用户授权，拒绝跨域写、未批准替换、过时提交。用户审批单独动作。提交客观变化由存储层记录，不靠模型自报；不新增独立事件总线。
- Coordinator：直接依赖+必要版本检查，领取→调用→交付→下个安全点重查；等待满足后派发，暂停停止后续派发并保留正在运行真实状态，恢复不重做已成功任务。现有状态映射用户待执行/工作中/等待及原因/暂停/完成/失败/取消。无关任务继续；版本变化先记录，默认下次相关工作消费，直接依赖标待复核，合并普通连续版本为最新适用，独立请求/确认/取消不合并。旧输出保留历史不可覆盖正式当前。只对当前目标和直接依赖检查；不递归 Dirty。重启未知回执标待核，不盲重发。
- Side Talk：同一角色主会话最新已完整持久化的工具调用/响应边界，继承有效 contextMessages（无则 messages）、角色/Skill 与版本、模型/工具及任务/作品范围，独立 thread id、parentThreadId、fork revision/边界；主会话新进展可新开分支，旧分支不自动更新，不整段合并。探索默认不写业务；可明确授权工具操作或把有效请求/指导转给主责，发送/待消费/已消费可分辨。相同上下文前缀尽量保持，不开发缓存系统；缓存命中统计为测量非门槛。不能安全切分不完整 tool-call，使用上个一致边界并明确显示。无主会话按角色初始化。
- 执行生命周期技术门：原生前台 agent-chat 单槽及切换主动 abort 已见源码。E0 先做最小可重复验证，选择可复用的原生执行适配：将 per-thread 运行控制与 active UI 分离，持久化快照、工具上下文绑定 project，不依赖选中变化；首版限明确数量（样例三个按需会话+一个 Side Talk，允许排队），真正同时执行至少验证一条主工作与 Side Talk 不互相取消；不要求三路并行或无限并发。若浏览器关闭必然终止，优先在现有 Director runtime/原生可复用模型调用边界承载文本任务、用原生渠道/工具/会话适配，先验证认证、工具权限、归档与后台实际续跑，不另建通用 Agent 框架。不用多浏览器模拟并发。若需要复制认证、重写核心模型宿主、绕开正式工具或无法安全后台运行，停靠给用户并发起 Astra 定向复核；不得把排队或关闭后重新启动冒充后台继续。该技术形态未冻结。
- 画布：原生 text 剧本节点+Process；作品概览、两章可收合 group/目录、同场入口与 N/W/D 专业切换或按需展开；实体区域可收合，按章场/类别/时点过滤，详情五维；摘要→专业产出→可检验依据→原文。默认 Markdown/文本与现有表格渲染，复杂图谱和编辑器延后。稳定业务引用映射 layout node，不复制权威；投影增量、幂等、不覆盖用户位置/删除视图不删业务。选中/@ 固定发送范围/版本，未展开引用可定位；默认按对象/意图对应角色，显式指定优先，跨域请求，不额外路由 Agent。候选可比较/修订/正式采用，不把继续工作等同批准。
- NPC 独立视图层：三个角色按需显示，每个 NPC 真实状态、任务/等待原因、简短专业描述（由 Agent 在关键点顺带报告，无额外模型调用），展开主会话/Side Talk 与控制；两个独立按钮“当前交互对象”（实际任务/工具记录）和“负责对象”（领域主责）可临时高亮/定位。未投影对象显示引用；未知不造进度或关系；不加入创作布局、无集中活动面板。普通专业候选自治，用户确认正式替换/重大目标/高成本或重大分歧。Process 两种固定模式：阶段审阅、自主（仍保留关键门）。
## 4. 分期路线（待确认；E0–E4 为工程阶段，不是新的已建 Issue）
| 阶段 | 实际交付 | 验收及停靠 |
|---|---|---|
| E0 兼容前置与关键技术试验 | 从 14a6739 隔离分支，确认构建/测试/SDK/模型登录与只读 Resume；小样验证角色 thread/Skill、分叉边界、两个 run、会话切换及关闭画布、权限绑定、现有 coordinator executor 可复用；无 GPU | E0a 确定性 mock；E0b 在既有渠道正常登录后必要最小真实文本调用（实施授权后）；不改正式数据。确定实际宿主/后台方案及最小 schema、NPC挂载点；重大宿主变动/认证/权限/新架构停靠 Astra 定向审阅和用户。若单纯小修按现有契约继续。 |
| E1 首个真实专业产出到画布 | S@1 剧本导入/Process，N Skill 独立会话，作品/2章/4场/事件/依据，持久化查询+渐进投影 | 原文不改，2章4场时长20/15/20/25，共80；场次视图、收合/布局/刷新和@原文证据；真实 Luna/Terra 不是从冻结答案回放。用户可第一次实际观察成果。 |
| E2 三角色真实协作闭环 | W/D Skill/主会话，按 N/W 交付启动相关任务，专业请求/交付及直接引用，导演 Intent/Beat 候选与必要版本检查 | 三角色实际独立工作，至少一次现有知识查询和一次真实缺口请求/交付/等待恢复；四场 D 候选、人物/观众知情区分、SC3 原句、SC4 未知；新会话仅凭权威材料恢复；无预填目标答案。 |
| E3 交互与控制 | NPC 真实活动、主会话和 Side Talk、对象高亮、用户自然语言追问/指导；简单暂停/继续/确认、在途版本变化与后台接续 | 主工作与 Side Talk 隔离并行（允许明确等待）；分叉继承最新一致上下文，分支问题不污染主，指令可转交；两个对象入口不同；关闭所有该项目标签后继续；暂停不伪造中止。 |
| E4 真实全流程验收与收口 | 用户从空隔离作品导入到候选审阅，执行 S@2 反事实修订及恢复、回归和文档 | 自动/真实 LLM/真实用户三类证据齐全，P0 全通过，用户确认后才称首版可用。正式部署另停靠；不进入分镜/3D/视频。 |
E0 技术验证可小型并行查 schema/SDK，但只一主协调者；E1 先交可见成果，E2 接专业协作，E3 完成交互机制，E4 汇合。不要求等 E3 才展示 E1。阶段通过后可连续推进无需每个小技术决定询问，重要决策、真实用户体验、需登录/资源、正式部署和需新对话停靠。常规用直接 DCR/ Terra 或 Luna，Astra 仅针对真实缺口或关键边界；本轮不发起重复架构审核。
## 5. 验收矩阵（全部是待执行，不宣称 PASS）
| ID | 类型/阶段 | 通过条件 |
|---|---|---|
| A01 P0 | 自动 E0/E4 | 现有构建、类型检查、相关 domain/task/SDK/插件/媒体回归；保存版本、命令、退出码、测试数量与未覆盖。隔离项目/数据库/端口，无生产数据写入。 |
| A02 P0 | 自动 E1/E2 | 原文/版本不可覆盖；N/W/D 角色单写，跨域、错项目、旧父版本或输入版本、未授权正式替换拒绝；历史候选可回读；短引用唯一可解析。 |
| A03 P0 | 自动 E1/E3 | 两章四场映射稳定；重复投影/刷新/重开不重复节点、不覆盖手动布局；删视图不删业务；未展开引用能定位；提交时固定选择/版本。 |
| A04 P0 | 自动+真实 E2 | N 发布结构即按依赖推进，不全域屏障；W/N/D 交付记录含实际输入及版本、主责、未知；读已有知识不唤醒；真实缺口任务有请求、等待、交付、恢复，其他无关任务仍可推进；重复请求不重复派发。 |
| A05 P0 | 真实模型 E2 | 固定 S@1 原文，不把 P2 N@2/W@2/D@2 或目标 Intent/Beat 注入为答案。三角色分别真实使用角色 Skill（保存工具记录、SHA）；对照 P2 反例 T1–T12/R1–R6。允许不同合理表达，要求 2章4场、信与咖啡馆复用、站点母子、信未拆→拆开→读完→持有、SC2读完未知、陈默委托自述不等于事实、作者/窗边/列车同一性/行李后态/明天参照未知，SC3 精确原句和转身，动机候选；导演候选A首次完整呈现须核前序计划，不把实际观众理解当事实，候选A不是正式采用。全量冻结答案仅评估者使用。 |
| A06 P0 | 自动+真实 E0/E3 | 主会话已完成工具对，分支从最新一致点继承实际 contextMessages/角色/Skill/工具/模型/任务配置；不完整序列安全处理；主继续工作时分支问SC3转身，主历史不含探索；可新开分支继承更新内容、旧分支不变。记录 input/output/cacheReadTokens、耗时，缓存收益无强制阈值；缺统计明确未知。 |
| A07 P0 | 真实浏览器+模型 E3 | NPC 可见真实阶段/等待原因，点击主会话/Side Talk，分别高亮实际交互 SC3/E1/E3 与主责范围，未投影对象定位、无记录标未知；不设集中活动面板。询问“哪个 Agent/Skill”可查实际记录，不伪造因果或百分比。 |
| A08 P0 | 自动+真实 E3/E4 | 用户 Side Talk 指导“不要表现得太确定，给观众一些想象空间”，仅有效要求转交主任务，下安全点消费；只询问不写；布局操作与专业修改分开；审阅/自主动作用现有授权；正式采用与继续工作不同。 |
| A09 P0 | 自动+真实 E3/E4 | S@2 反事实将 SC2 改为未拆；原 S@1 保留；直接 N/W 依赖待复核；SC3读完仍有效、开信时点未知；旧任务结果不能覆盖新当前，未受影响咖啡馆资产不重算，SC4仅实际依赖核对。连续版本变化只消费最新适用版本；独立请求/审批不丢。 |
| A10 P0 | 自动+真实 E3 | 暂停阻后续派发，运行中真实显示至安全点，依赖满足但暂停不启动；恢复仅剩余任务，不盲重做，取消不得假称已停止。失败/未知原因可查看；关闭全部项目标签后实际后台继续，重开同一项目恢复真实状态、版本与交付。独立隔离服务重启测试：恢复已保存进度，未知回执不重复提交；不要求商业级容灾或强制异常接管。 |
| A11 P0 | 真实新会话 E2/E4 | 无旧聊天、无目标答案，凭实际保存的角色知识、任务与版本引用恢复当前SC3/SC4、缺口和下一步；必要知识按需查，非全文跨角色复制。 |
| A12 P0 | 用户 E4 | 实际 Chrome 隔离画布，从导入、Process、观察章场/实体与专业产出、点 NPC、问来源、开 Side Talk、反馈、比较候选/明确确认、暂停恢复到重开。用户能操作且能区分事实/候选/批准与状态；记录用户反馈和真实截图/任务记录，不用 mock UI 冒充。用户批准后才冻结实际验收。 |
| A13 P1 | 观察 E4 | 实际记录模型/配置、输入范围、Token/缓存、耗时、重复工作、用户介入次数；短篇不证明长篇准确性、并行收益或缓存节省，长期改进按证据而非预设指标。 |
验收记录：每项 actual vs expected、环境/HEAD、模型/Skill版本、输入/输出及SHA/引用、任务/尝试/状态、浏览器证据、耗时/可得用量、失败及剩余。自动化 PASS 不替代真实模型，真实模型 PASS 不替代用户验收。P0 不通过即报告缺口；P1 不阻挡首版但不能声称已证。原始证据不覆盖。E4 不替代原单场媒体任务。
## 6. 用户确认事项与实施边界
建议确认三个工程取舍：A 从 14a6739 隔离实施（不是正式切换）；B E0 先验证会话/后台实际缺口，仅按证据小改，不预先选新运行框架；C E1→E2→E3→E4 渐进交付及 P0 验收，首版文本至 Intent/Beat；三角色真实协作、Side Talk、NPC、版本/等待/暂停恢复/确认全部纳入，不预先开发复杂事件总线、动态订阅、递归 Dirty、实时抢占、复杂缓存、作品级 HS（P4 Q7A=A）、集中活动面板或完整专业编辑器。不增新常驻路由/审阅 Agent。默认不进行 GPU/生成/正式切换；实施与正常文本模型验证须待用户批准。本轮仅静态核查，未运行构建/测试/LLM/GPU/新服务，未改代码、未提交 Git 或改变旧文档。Astra 本轮未另发起：实际发现的宿主生命周期问题需要 E0 技术证据再定向审核，不重复 P2/D1–D4 审阅。未证项含原生后台多会话、真实角色 Skill 运行/写入、投影、NPC 挂载、实际缓存/长篇、权限、正式部署。P1–P4 原件保持。
## 7. 下一阶段接续（只有用户确认后）
继续推进 WAR-170 · E0 最小实施前置与原生 Agent 生命周期验证。先读最新 Linear WAR-170、P5 用户确认后的权威文档及必要 P1 §6A/P2–P4；核实 Eric 候选 14a6739，保护原有工作树/服务，另建隔离实施树。验证原生 ToolLoopAgent、角色/Skill、会话分叉与运行槽、切换/关闭画布、Coordinator 注入及 SDK 扩展，优先复用；用实际证据确定最小后台适配和 schema。先确定性测试，再在正常登录的现有渠道使用 Terra/Luna 进行最小文本验证，不用 GPU。仅确有重大宿主/权限/架构缺口时停靠并针对缺口 Astra 审阅。E0 通过后按 E1–E4 逐步实施、保留证据，真实用户验收和正式切换单独停靠。未确认前不实施。
