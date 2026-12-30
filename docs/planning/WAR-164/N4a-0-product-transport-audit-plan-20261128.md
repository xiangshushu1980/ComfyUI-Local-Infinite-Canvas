# WAR-164 · N4a-0 — 正式产品入口/传输审计与实施路线

2026-11-28；N4a-0 审计/计划 PASS，N4a 尚未实现或验收，Ready for N4a-1a。Eric / DCR kshell / 当前 ChatGPT。隔离树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + N3c累计补丁。N3c-3 累计4139/4139逐路径核验及 reverse-check PASS。按最新版 linear-task-collab、project-docs、D2、N3a/N3c-3及当前Linear入口。无业务源码修改、启动新服务、模型/GPU调用、生产操作、提交或部署。

## 1. 现场证据与缺口

- 现有正式CLI index.ts 选择 startHttpServer 或 startMcpServer；HTTP在server/http.ts 内创建 CanvasSession，34条字面HTTP路由，MCP在server/mcp.ts 从canvas/schemas.ts注册38个工具（37默认，SceneMap显式开关）。MCP只是HTTP client，现有ChatGPT HTTP直连无需MCP/Codex推理。HTTP普通tool分发、旧session callTool、operations.ts、schemas.ts与web local-agent-panel/canvas-agent-ops/agent-site-tools形成旧业务writer链。旧site工具直接读取旧Canvas/Asset/Workbench store；不能把这条链带入整数模式。现有HTTP startup会checkVersions及可能预热Codex线程；新隔离测试必须禁用远端版本探测、模型/线程自动预热，不改变生产配置。
- 旧路由允许活跃client隐式fallback，显式projectId仍为string，旧canvas/result只校验pending request/clientId及显式projectId，旧schema大量passthrough。实际编译Zod探针7/7：numeric node ID拒绝、任意字符串/短ref可通过旧schema、旧add_node调用方指定ID/额外字段可通过、旧snapshot任意字段可通过。实际整数identity 8/8边界探针：仅1..2147483647正整数；字符串1/N1在机器idOf拒绝，N1由显式parseId在展示/输入边界转换；不把解析短ref当业务UUID映射。15项均符合观察预期，并非新协议运行验收。
- N3 integer-main.tsx依赖window.__canvasIntegerLaunch注入port/bindAgent，IntegerCanvasStore/AgentBridge使用真实Graph4/IDB4；未接真实产品HTTP/SSE。旧AgentBridge只验证namespace/C/revision及active C，正式路由必须补连接代次、navigationEpoch、graph epoch、作用域与断线失效。旧普通UI用projection adapter复用视觉组件，不等于整个旧Agent panel已接线。
- N2 integer-service.ts的integer-runtime/1只loopback、私有owner/operator token、7条显式业务路由（stories list/reserve/complete、runtime recovery/reconcile/tick-local、story snapshot），是隔离验收入口，不作为第二产品权威。IntegerDirectorRuntime已经有专业对象/版本/process/task/attempt、review、choice、workflow/batch、risk/Gate、media、local execution、native/codex与恢复facade；复用，不重写底座。外部调用/lease/approval保持当前capability，不开放底层raw claim/ack。
- CanvasPublicationHost在server端负责reserve→prepare→browser commit→独立actual readback→operator acknowledge；readConfirmed现有常规校验主要是Graph→Registry，恢复时已有双向全量inspection。正式绑定/重连需要在确认写入前检查已发布命令与实际IDB收据完整性；存在prepared但已落盘时先读回并验证exact original reservation/receipt，显式reconcile或阻塞，禁止重复分配/自动重发；普通字段edit亦不能用旧Graph自动覆盖。不要把UI请求体自报的receipt JSON直接视作可信证据。
- Dockerfile目前仅COPY identity.ts，当前integer web入口跨目录引用canvas-graph/identity/canvas-generation/canvas-recovery等共享契约。真实本机Vite build已通过，Docker构建未跑；修正为显式浏览器安全的依赖闭包（不把Node SQLite runtime打包进browser），N4a-1验收。不得把静态发现冒称已验证Docker失败。
- N3a原105随机创建位置/20文件清单仍是N4c最终处理的审计起点。当前N4a优先正式transport及功能入口，不重复已验收的C/N/L/M/F/IT/CH/MSG/G/VW底座。剩余旧Agent operations、旧workbench任务/日志、资产、channel/PA/PS等逐项分类；外部provider任务/线程/调用id、client/connection/request correlation、attachment临时ID、seed等按D2保留必要例外，不能对所有string一刀切。SceneMap历史sourceProjectKey/S01/候选id为只读外部资产定位，绑定真实ST/C/SC与资产revision；不得当成新业务ID或自动认定摄影机目标。

## 2. 最小正式接线架构（实施方案，不是已完成能力）

沿用当前单一Canvas Agent服务进程，显式integer mode composition：同一受信根、一个IntegerDirectorRuntime（启动时独占workspace lease，停止时drain）、一个server-side CanvasPublicationHost/GenerationHost，每次操作只经现有registry/IDB authority。MCP stdio纯HTTP client，不在MCP子进程打开allocator/runtime。旧CLI/生产仍保持原样；新模式启动须显式独立HOME、origin/profile、端口、workspace/backend、schema，拒绝legacy env/旧store/旧客户端及双writer。N6用户批准后才切换生产。独立隔离测试可由现有Vite/HTTP组合提供新页面，不增加永久服务或重写Web编辑器；统一连接机制后按既有部署拓扑切换。

协议拆分：
1. 机器接口strict JSON：业务ID number正32位，kind/ref显式，namespace由server实际Runtime核验；scope C（普通Canvas）或 ST+C（专业）；graph epoch与revision严格区分，Director编辑用当前版本parent与CMD，跨作用域拒绝。MCP可用短引用作为明确参数解析入口，但发往HTTP及返回的权威身份仍数字，禁止隐式字符串数字coerce/UUID fallback。默认投影与SHA显示的具体字段在N4b/c收口。
2. 连接路由复用现有SSE/HTTP机制，保留非业务clientId/connectionId/requestId及navigationEpoch；新integer协议版本与旧版不同。每次工具调用绑定namespace/C/可选ST、目标client、当前connection/navigation generation与deadline；需最新graph epoch/revision时显式携带。多个客户端不猜active，显式目标，只有唯一匹配时可经可证明规则选择；无客户端或歧义拒绝。状态上报只作发现和路由线索，非Graph权威；旧/迟到reply、跨页面、连接重替换、过期/abort拒绝。浏览器重连不得自动提交未确定完成的操作。
3. 分离高层用户/Agent意图通道与低层内部storage RPC。Web UI port提交intent，HTTP与MCP同一工具registry/handler，Agent需要页面导航或用户确认时调用高层bridge。Server host再从已绑定本机受信browser adapter发起read/commit/edit/readFile，绑定server-issued pending operation与连接代次，不公开raw reserve/prepare/ack/claim/maintenance给普通调用方。browser storage handler直接调用现有IDB模块，独立于store busy、UI审批和高层Agent action queue，防止Agent→Web action→HTTP→同一Web storage RPC的重入死锁。Server必须在独立实际readback后才返回成功；校验命令回执、文件字节SHA/MIME及CAS，不能把push snapshot当可信完成。二进制媒体验证限既有64MiB/32MiB等契约，独立有界传输，不把整个文件塞进默认LLM上下文。
4. 浏览器Profile并非可由任意网页JSON证明的安全身份；按个人本机工具限定受信origin/profile及explicit launch/connection enrollment，实际同origin/profile多窗口共享IDB。复用既有本地凭据，保持operator/owner/reviewer capability区分，浏览器和普通MCP没有operator token。可信launch适配器/已知profile由本机操作者核验；无法证明profile/namespace一致则不准入，不宣称对恶意本机代码安全。生产端仍不读取或记录token。
5. 生命周期/恢复：保留N3 explicit offline普通编辑（已确认graph与实际IDB一致，禁止新身份及Agent操作），重新连接必须权威readback；断线/timeout只是未知，不能作为未发送证明；恢复使用已验收内部adapter与独占WebLock、WorkspaceLease、independent checkpoint floor、双层fence。正式产品未证明全体writer停止前禁止解封；普通Agent/HTTP工具不得自助解除marker。若真实维护transport暂无法证明，关闭该操作入口，保留受控操作者维护，不开放危险半成品。
6. 生成工具先支持计划/查询状态及明确资源门的受控dispatch。旧generate/autoRun默认自动执行不带入integer mode；真实GPU/H3/Codex/外部调用仍另授权，不能通过兼容tool别名绕过。专业Gate/冻结输入/父版本/attempt/receipt原契约不变。

## 3. 实施及验证分包

- N4a-1a：正式服务组合与共享严格protocol/transport schema。显式integer模式，单Runtime生命周期、启动隔离/拒绝旧config、角色边界、统一工具入口和browser连接登记的最小底座。实际HTTP/stdio MCP handshake/list tools；拒绝旧payload、错scope/非法ID、未知工具、隐式fallback、旧connection。禁自动Codex预热/网络调用；仅CPU、fresh roots。未接的tool明确不注册/拒绝，不用stub假成功。
- N4a-1b：实际浏览器transport与可信storage adapter。复用SSE/fetch，真实Chrome绑定不再测试注入port，actual IDB read/commit/edit/readFile、双向confirmed inventory、丢响应及显式恢复准入；真实双窗口/断开/重连/导航、stale generation、late reply、wrong namespace/profile、等待超时/无客户端、CAS、prepared未确认与不可自动重试、阻止重入死锁。通过后再逐步开放业务工具；实际维护adapter若未具备停写证明则入口禁用。Docker浏览器契约闭包检查、build；不擅自拉取镜像或启动生产。
- N4a-2：普通Canvas统一读/导航/selection/viewport及typed actions，当前38个legacy tool中17项。保留明确业务含义，但机器边界用统一registry，创建新ID只由authority、临时客户端draft引用限单批，批量原子契约保持。真实HTTP与stdio MCP分别操作同一Chrome/IDB，UI看到同一revision，UI→Agent read一致。旧session/canvas operations与legacy stores不能经整数入口调用；未知schema字段拒绝。
- N4a-3：媒体/附件、素材、prompt/pose只读catalog、workbench与Generation计划/状态/受控提交（20项）。以实际媒体fixture验证F/M归属与byte digest，附件仅本轮client/thread关联；区分局部UI结果/持久G及外部task id。需要新增持久配置/工作台身份的部分按D2及N4c分类补齐，不能继续随机分号或丢功能；未完成的正式工具不暴露。无需调用真实模型。
- N4a-4：Director统一业务查询/专业操作与SceneMap（原工具1项及新增实际专业facade工具）。逐组接现有runtime：ST/C注册、对象/版本、Plan/revision、Process/Task/Attempt、Gate/workflow/batch、camera/offline compiler、take media/review/choice。严格owner/operator/reviewer、资源门、source pin；旧director HTTP退役。只读SceneMap走显式scope与当前asset revision，不能直接把候选作为认证目标。采用fresh Registry5测试；真实综合场次N5另验。实际GPU/H3/Codex不在本轮授权。
- N4a-5：集成正式Agent UI、Codex会话/技能/附件事件等非业务服务能力，保留原功能而切换业务tools/prompt registry。以实际HTTP/MCP/Chrome及受控事件验收（不调用Codex推理），核查旧writer import/工具注册/路由彻底隔离，冻结N4a。N4b创作投影/task prompt/按需技术细节；N4c短ID展示复制与其余持久身份清理，逐项回核N3a105调用点、例外登记；N5当前schema新故事真实闭环及上下文量化；N6独立复核、用户批准切换。

说明：38工具分类逐项覆盖，按语义迁移不强制原名称；具体新增专业工具数由facade与最小交互需求决定。34个现有路由均有归属：8生命周期/旧路由、4媒体、22会话管理。先完成N4a-1a最小底座，不一次引入全部工具。上述分包是按D2既定方向作的实施选择，不是用户另行批准的新产品功能。若遇改变权威存储/协调器或重大功能取舍，回到用户讨论。

## 4. 证据与状态

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-0/：
- audit-source-manifest.json（27源码）SHA256 310360d075a7734c491267b3962a21ea3f8f1834970b3e633dc10e938ff67072。
- legacy-http-routes.json（34条）SHA256 1063cb8e5549ce4f3c13bd6a47d1218c6bf6fce9191d947e503bf12fe50987a7。
- transport-audit.json（38工具逐项分类+15实际编译schema/identity探针）SHA256 791c405c1182de6ac6b6abb06631c8e9970930e07220a648eca11c19a7acd37b。
- production-observation.txt：原web/agent/gateway均active，3000/8190/17373监听，3324/17474未监听。没有读取生产token或浏览器业务数据。本轮是源码审计、编译schema探针、计划，未运行新HTTP/MCP/Chrome transport、Docker build或实际writer清点；不算N4a正式验收。

下一步 N4a-1a：实现正式服务组合与整数transport底座，隔离CPU验收；保留N3c全部冻结与原生产。WAR-164 In Progress，WAR-159仍阻塞，N4a尚未完成。
