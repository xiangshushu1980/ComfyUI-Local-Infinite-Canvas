# WAR-126 R2j 架构与安全审阅：NOT READY

**生产 Canvas Agent 接入和自动镜头均不通过。R2g–R2i 的限定实验结论可以保留。** R2h 能在冻结数据上查出 15 个候选区域。R2i 确实通过一次真实 Blender MCP 调用，在独立启动的 Blender 中读取了预生成的查询 JSON，并用 `mathutils` 复算了其中三个距离。本次只读核对确认，输入文件 SHA-256 与 Blender 回传值一致，首项确为 `war126-r2h-lantern-03 / 0.6432 BU`。这条证据覆盖了数据传递和此次距离验算。产品仍缺少可强制执行的只读权限、从目标画布到场景版本的绑定，以及自动镜头所需的几何证据。[R2i 冻结结果，第 2–14 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2i-live-blender-mcp-result.json:2) · [R2h 冻结排序，第 14 行起](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2h-agent-query-nearest.json:14)

以下 P0 表示**拟开放该能力时必须阻断**，没有证据表明已经发生生产事故。P1 表示可能串用任务、误认候选或错误驱动下游，须在相应接入前修复。P2 表示证据或诊断契约需要补齐。

## 发现清单

### 1. P0 · 任意 Python 执行能力无法兑现产品的“只读”承诺

R2i 调用的是 `execute_blender_code`。`user_prompt` 中的只读要求、返回值里的 `writesIssued=False` 都由调用方提供。池按 MCP 方法启动 Blender 并转发请求，`lazy_server` 处理的是延迟连接与实例代次，未在这条路径上限制 Python 能力。此次固定查询代码只读了场景并做了算术；它比较的只有对象名称、类型和 `bpy.data.filepath`。即使对象变换、材质或其他文件发生变化，这三项也可以保持一致。实例启动脚本本身还会设置场景的 MCP 属性。[R2i 调用与快照，第 12–28、41–52 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2i_live_mcp_readonly.py:12) · [池转发，第 567–585 行](/home/sean/projects/3d/scripts/blender-mcp/pool_server.py:567) · [延迟连接，第 79–93 行](/home/sean/projects/3d/scripts/blender-mcp/lazy_server.py:79) · [实例启动，第 29–37 行](/home/sean/projects/3d/scripts/blender-mcp/instance_bootstrap.py:29)

**最小修补与反例：** 四个查询都能在冻结 JSON 上完成。生产只读入口应直接调用固定查询函数，只接收有类型的业务参数，查询进程仅获准读取已登记的数据。验收时，携带 `code`、文件路径、输出路径或镜头执行动作的请求必须在派发前被拒绝，并验证 Blender 调用次数为零。给任意 Python 增加提示词或扩大前后快照，均不能代替这个权限边界。

### 2. P1 · 池能隔开协作实例，但端口复用与失败回收仍危及其他任务

同一状态目录下，每端口的非阻塞 `flock` 能避开其他活租约，`connection_generation` 能让客户端丢弃旧 socket。这两项保护应保留。R2i 的 `9898–9899` 却位于默认池 `9879–9899` 内，独立项目根只改变 recovery 等输出位置，租约目录仍共享。更关键的是，陈旧租约回收发现旧 owner 已退出后，可以按“端口有监听且存在 recovery 路径”发起保存和退出；在此动作**之前**未证明当前监听者属于原 Windows 实例。启动就绪也以端口可连为条件，正常关闭路径同样先向端口发送关闭请求。端口一旦被其他实例复用，就有误保存、误关其他任务的条件。[池路径与端口，第 30–43 行](/home/sean/projects/3d/scripts/blender-mcp/pool_server.py:30) · [陈旧回收与加锁，第 157–205 行](/home/sean/projects/3d/scripts/blender-mcp/pool_server.py:157) · [启动、关闭，第 242–272 行](/home/sean/projects/3d/scripts/blender-mcp/pool_server.py:242)

R2i 的原始日志第 36 行记录了清理时 PowerShell 收到 `SIGTERM`，下一行仍打印 `R2I_MCP_PASS`。池在未确认关闭时保留元数据，但仍释放文件锁。阶段报告记载事后查到特定 PID、监听和占用已消失，本次也读到了隔离目录里的 recovery `.blend`。因此应分别记录“查询成功”“当次事后清场”“自动回收可靠性”。**现有实现存在多进程并发危险；没有证据表明本轮误关过其他任务。** [原始日志，第 34–37 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2i-live-blender-mcp-run.log:34) · [退出与解锁，第 589–603 行](/home/sean/projects/3d/scripts/blender-mcp/pool_server.py:589) · [R2i 事后核查，第 20–24 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/R2i-live-blender-mcp-readonly-20261124.md:20)

**最小修补与反例：** 只读查询先绕开池。如果以后保留 live 路径，启动、使用、关闭和陈旧回收都须验证同一租约、实例代次及监听进程归属。归属不明则隔离该槽位，禁止自动保存或退出。用模拟进程覆盖“旧 owner 已死、端口已有新监听者”“正常查询后清理中断”“两个活租约并发”三例；验收条件包括其他任务收到的保存和退出请求均为零。

### 3. P1 · 固定临时路径会串读；哈希和 PASS 标记未形成自动验收

R2i 在模块顶层覆盖同一个 Windows Temp 文件，Blender 稍后重新打开它，结果也写回固定文件。两个并行运行即使取得不同 Blender 端口，仍共享输入路径。当前路径是脚本常量，没有发现远程调用方可直接传入路径的证据；R2h 的本地 CLI 则确实允许 `--out` 写入调用者指定的位置。R2i 客户端只检查 `isError` 和输出是否包含 PASS 文本，没有强制比对内外 SHA，也没有检查前后 `get_scene_info` 的错误状态。逐行重算距离后直接取数组首项，同样无法识别顺序被打乱的结果。[R2i 文件与验算，第 5–27 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2i_live_mcp_readonly.py:5) · [客户端判定与输出，第 44–56 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2i_live_mcp_readonly.py:44) · [R2h CLI，第 107–117 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2h_blender_agent_readonly_query.py:107)

**最小修补与反例：** 查询优先使用已验证的同一份内存字节。必须跨进程传文件时，由服务端选择受控根、独占创建每次运行的目录和文件，拒绝越界路径及符号链接／重解析点逃逸。解析结构化回执，校验输入摘要、请求 ID、候选集合、距离及次序。两个不同输入同时运行必须各自对应自己的摘要；交换结果前两项、摘要不匹配或后读失败，均不得返回整轮 PASS。

### 4. P1 · 15 个 ID 只在冻结快照内可解释，帧数会夸大位置证据

来源链可追溯：B_pull、C_pan 各取 1/72/144 帧，Florence-2 定位、SAM2 生成 35 个 mask，再由 segment-3gs 回投。R2g 按同帧 roof/fence 重合隔离两个 roof 观察，取 **0.40 BU** 深度带，得到 **桥 1、灯笼 3、篱笆片 8、屋檐片 3**。R2h 按现有组顺序对每类从 1 编号。相同冻结输入可重现；同类组重排、插入、拆分或合并后，同一个 `lantern-03` 可能指向另一组。四个深度带过滤后实际得到 16/15/11/10 组。[R2f 输入，第 9–10、29–32 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/R2f-sparse-pixel-gt-bc-structure-20261123.md:9) · [R2g 过滤与组数，第 10–15 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/R2g-ray-baseline-filter-holdout-20261123.md:10) · [R2h 编号，第 21–45 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2h_blender_agent_readonly_query.py:21)

本次核对六个 B/C 源 PNG，六个文件摘要各异，因此不能指称本批输入存在字节级重复。**独立视差仍然不足。** C_pan 全程不平移，B 与 A 近似反向；桥的六个观察只有四个相机中心，最大候选射线角 4.796°。一个屋檐组三次观察仅有两个中心，最大角 0.792°。`nViews` 取组成员数，R2h 只要 `nViews>=2` 就给 `multi_view_tentative`。同图换帧键重放和同机位旋转都应与独立平移证据分开。0.40 BU 六次留一的 agreement=1，只说明共有观察之间的配对关系与全量预测一致；程序没有用独立身份标签评分，也没有验证被留出目标重现后的身份。[R2g 相机证据，第 6–8 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/R2g-ray-baseline-filter-holdout-20261123.md:6) · [观察计数与中心估计，第 47–61 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2g_baseline_identity_filter.py:47) · [留一评分，第 25–48 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2g_holdout_and_structure.py:25) · [屋檐原始值，第 1389–1395 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2g-baseline-and-filter-qa.json:1389)

**最小修补与反例：** 用 `sceneRevision + candidateId` 引用候选，ID 从类别与排序后的来源观察标识确定；成员变化产生新候选，旧引用须报版本失效。分开表达语义支持、位置估计、身份验证、几何验证，保留未知值和证据出处，不生成未经校准的概率。输入重排应保持同一成员集的引用；同图换键不应提高独立证据数；纯旋转不应提高平移基线；给同一错类提供多个一致观察，仍不得使其晋升为正式对象。

### 5. P1 · 四个查询缺少足够的信息让 Agent 安全消费结果

| 动作 | 当前行为与影响 | 最小修补及验收反例 |
|---|---|---|
| `find` | 只能按类别或别名精确匹配。零个、一个或多个结果共用 `CANDIDATES_REQUIRE_REVIEW`；返回的 ID 无法用作下一次精确选择。CLI 还会为缺参调用补上“石灯笼／石桥”。[查询第 61–79 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2h_blender_agent_readonly_query.py:61) · [默认值第 109–112 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2h_blender_agent_readonly_query.py:109) | 按动作验证必填字段，区分无匹配、候选列表、需消歧，支持带版本的精确 ID。`door` 应明确返回无匹配；三个灯笼应全部可列出并可逐个引用。 |
| `nearest` | 锚点零个和多个共用一个状态，多锚点只给数量；目标为空仍可报距离查询成功。按**先舍入四位的三维中心距离、再按 ID**排序；XY 仅展示，未排除自身，也没有位置不确定度或“附近”半径。[查询第 76–93 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2h_blender_agent_readonly_query.py:76) | 返回可选锚点 ID，区分目标为空，明确是否排除自身；以未舍入值排序，区分显示精度和可分辨精度。桥找桥、XY 与 XYZ 次序相反、两个距离显示相同及误差范围重叠，都应有确定且可解释的结果。 |
| `camera-target` | 类别唯一就返回 `targetXYZ_BU`。已有 `validatedCameraPath=false` 等标记，但结果没有当前 `.blend` 与源 PLY 的坐标变换、尺度或版本绑定；唯一候选也不能证明目标可见。[查询第 94–99 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2h_blender_agent_readonly_query.py:94) · [冻结 aim 结果，第 9–47 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2h-agent-query-camera-target.json:9) | 仅返回供人审阅的源坐标系 aim 点，机器可读地禁止执行。三个灯笼、旧 ID、不同场景、单位未校准、变换未知时均不得形成镜头命令。 |
| `structures` | 忽略目标，把所有父假说放入和普通候选相同的 `candidates` 字段。父项与普通候选结构不同；patch 使用局部编号，屋檐 patch 还缺少篱笆 patch 显式给出的未知连通字段。Agent 容易把 8 片篱笆解释成连续屏障。[查询第 100–103 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2h_blender_agent_readonly_query.py:100) · [结构生成第 56–73 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2g_holdout_and_structure.py:56) | 使用独立类型 `structuralHypotheses`，显式关联版本化 patch ID，统一未知字段；支持筛选或拒绝多余参数。两个互不相连的同类片段可以同时列出，绝不能据此生成连接边、墙面或碰撞体。 |

**`objects=[]` 的含义是“此版本认证对象数为零”。** 同样适用于 `rooms/floors/portals/colliders`。下游不能据此推断庭院为空、道路畅通或不存在障碍。当前 loader 用 `assert` 检查源结构的五个空数组，随后硬编码输出空数组；Python 优化模式可以移除断言，源数据漂移时可能被静默掩盖。应以显式 schema 校验失败关闭，并在结果中分别给出认证数量与认证状态。反例是源文件突然出现一个正式 collider：本版本加载应失败，不能悄悄输出空列表。[冻结结构，第 175–190 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2g-unverified-structural-hierarchy.json:175) · [loader 检查与输出，第 18–25、49–58 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2h_blender_agent_readonly_query.py:18)

### 6. P1 · Canvas 有显式画布路由，WAR-126 仍缺少场景绑定

> 🧠 **From Hindsight memory (WAR-118 explicit HTTP canvas routing)** — WAR-118 的设计目标是将外部请求从派发到回执固定在所选画布，避免多窗口并发时随焦点改变目标。

本次源码核对得到的实际约束如下。`GET /api/canvases` 只列出支持显式路由且已报告项目的客户端。`POST /api/tools` 的 `target` 在通用协议中**可省略**，省略时使用 turn 绑定或最近激活的客户端。显式传入时 `projectId` 必填，`clientId` 可选；仅在项目唯一匹配时允许省略 `clientId`。多匹配、未连接、项目不匹配、未升级客户端均被拒绝。发出的请求绑定 `requestId/clientId/expectedProjectId`，网页执行前及回执前检查连接代次、过期时间和页面目标，服务端核对成功回执的项目。[HTTP，第 172–178 行](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/server/http.ts:172) · [路由选择，第 328–350 行](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/canvas/session.ts:328) · [派发，第 553–570 行](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/canvas/session.ts:553) · [网页校验，第 813–832、910–911 行](/home/sean/projects/canvas-lab/infinite-canvas/web/src/components/agent/local-agent-panel.tsx:813) · [回执核对，第 421–432 行](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/canvas/session.ts:421)

**实际接入缺口：** 当前 Canvas MCP 转发只发送 `{name,input}`，工具注册表没有 WAR-126 SceneMap 查询；R2i 使用独立 stdio client。画布的 `projectId/clientId` 也不能证明某个 Blender 实例、PLY 或冻结 SceneMap 属于它。建议新只读工具强制显式双 ID，由服务端查找该项目允许的 `sceneId/revision/sourceDigest`，将它们与请求和回执一起核验。缺绑定、旧版本、断线、同项目双标签歧义时返回错误，禁止按焦点回退。验收用 A/B 两项目并行查询，在等待回执时切换焦点、切换项目及重连，任何一方都不得收到另一方数据。[MCP 转发，第 17–31 行](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/server/mcp.ts:17) · [当前工具表，第 9–48 行](/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/canvas/schemas.ts:9) · [R2i 发起链路，第 5–13 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/R2i-live-blender-mcp-readonly-20261124.md:5)

### 7. P2 · 单条查询没有携带报告承诺的来源信息

R2h 报告第 18 行称来源 SHA 随查询传出。`load_map()` 确实生成了 schema、两个来源 SHA 和坐标系说明，但 `query()` 构建新响应时仅带上 `sceneId`、单位和部分风险标志。独立取得一条回执的 Agent 无法据此判断使用的是哪版候选、哪个 PLY 坐标系；nearest 行还省略了完整候选上的身份与几何验证字段。应统一响应头，携带 schema、scene revision、两个输入摘要、坐标系标识、尺度校准状态及允许用途。该缺口在离线演示中属 P2，跨场景生产接入时属于第 6 项的必验条件。[报告第 16–18 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/R2h-blender-agent-readonly-query-20261123.md:16) · [场景与响应构造，第 51–73、86–93 行](/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2h_blender_agent_readonly_query.py:51)

## 最小阶段计划与放行条件

| 阶段 | 最小交付 | 放行条件 |
|---|---|---|
| **R2j · 冻结数据的纯查询契约** | 复用现有 JSON 与距离计算，补版本化 ID、来源与坐标头、分维度证据、显式空集／消歧、正式结构校验。只暴露四个固定查询。 | 通过重排、重复帧、同机位、空目标、多锚点、自身、近似并列、坏摘要、错误坐标系和非法输入反例。查询入口无代码执行及文件写入能力。**通过后可供人审阅候选。** |
| **R2k · Canvas 定向只读接入** | 在已发现的画布双 ID 与冻结场景版本间建立服务端绑定，校验派发与回执。默认直接查询冻结数据，不启动 Blender。 | 通过 A/B 并发、同项目双标签、切页、断线、超时、旧回执、跨项目场景引用反例后，才可开放**生产只读查询**。若接入方案依赖 live Blender，则第 2、3 项的归属、隔离和清理反例也必须先通过。 |

**自动镜头另设门槛。** 即使 R2k 只读接入全部通过，仍须取得独立语义与 3D 身份标注、有效平移视差和遮挡重现样本、目标工程坐标变换与尺度校验；自动瞄准还需验证目标可见性，移动镜头还需验证碰撞几何和全路径净空。冻结候选可供人工构图参考，当前证据不足以签署自动瞄准或移动。

**审阅范围与不确定项。** 两名隔离 Reviewer 分别复核候选／查询契约和实例池，我核对了决定严重度的源码与冻结结果。全程只读，未执行 Git、测试、Blender、GPU 或模型生成，未改文件、服务或 Linear。现行生产部署版本、Windows 全机此刻的并发任务、目标真实 `.blend` 的坐标对齐与回收在异常场景下的可靠性，均未作现场验证。以上反例是后续验收条件。

