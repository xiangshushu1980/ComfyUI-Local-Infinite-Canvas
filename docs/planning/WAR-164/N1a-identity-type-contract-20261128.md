# WAR-164 · N1a 身份类型、作用域及生成消费契约
2026-11-28；基于用户确认 D2 Q1–Q17 和 N0 隔离树实际源码。N1a 是实现前契约，不是代码已实现或测试通过。新树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067；N0 full-baseline.patch SHA 8b94d9b749290a7778ccada969600663209c12044c275241d5199a4559c9e1a4。N0 4045 路径逐项重新验证一致。只读源码与保存文档/证据，不启动服务、不改业务代码。

## 1. 实际审计范围与证据
生成候选扫描：Agent src 25、Web src 122、director-contract 0、director-camera 1、plugins 0、Gateway src 17，共165匹配行（包含函数定义、注释、非身份随机数，不等于独立 ID 数；排除测试命名、dist/node_modules，未证明第三方或动态调用全集）。详细文件/行号/token 清单位于 /home/sean/.local/share/canvas-lab-validation/WAR-164/N1a/generator-inventory.json，SHA256 0be7d42bfa5d5f0bc6e01f26627917b4dc2c7ae40cd5a7763b96ca483e9da60b。另读 SQL schema、TS 类型、注册/投影/冻结、Python Gate、Gateway 请求等非随机生成/消费链。下文为实际发现及设计细化，N2/N3/N4 必须继续动态/边界审计，不以词法零命中代替正确性。

## 2. 权威业务类型注册（N1b 初版）
所有下表 Workspace 序列独立，从1起，最大2147483647，不回退、不复用。prefix+int 无固定补零；字段类型明确时 JSON/SQL 用整数；通用 polymorphic ref 由 kind+id 组成，不再设另一个主键。前缀是本阶段实现建议，遵循 D2；保留未启用类型待实际接线，不能凭表造业务记录。

| Kind / prefix | 权威和现有身份 | 生成 → 消费与责任阶段 |
|---|---|---|
| story / ST | Director projects.id 与 StoryRegistry.entries.projectId；现 ordinal 是第二身份，取消 | story-registry.ts register/bind/transfer、store.createProject → domain FK、scope、Canvas binding、文件目录；N2 |
| canvas / C | Web CanvasProject.id（不是 Director story id） | use-canvas-store create/import → route、IndexedDB、tombstone、CAS、Agent projectId/snapshot、registry.canvasId；N3 |
| entity / E | objects.kind=entity | store.createObject → versions、task_inputs；N2 |
| scene / SC | objects.kind=scene，当前 scope.sceneId | runtime.initialize / registry scope → plan、shot/segment parent、Gate；N2 |
| shot / S | objects.kind=shot；现由 scene/localId 哈希派生 | revision-store.shotObjectId / projections → plan canonical、shot_projections、camera、task inputs；N2 |
| segment / SEG | objects.kind=segment；当前 segment-main 常量 | runtime.initialize → compiler、generation、Take parent、choice；N2 |
| take / TAKE | objects.kind=take；take-main、prepareGeneration 的 command hash | runtime.ensureNativeTake → generation、task artifact、选择、审阅；N2 |
| version / V | versions.id，现 randomUUID | store.saveVersion、revision-store → CAS、parent、publications、Gate、artifact、frozen refs；N2 |
| process / P | processes.id UUID | task-store.startProcess → tasks、workflow grants、status；N2 |
| task / T | tasks.id UUID，revision 后新任务 | task-store/revision-store → dependencies、claims、inputs、resources、UI；N2 |
| attempt / A | attempts.id UUID | task-store.claim → frozen request、receipt、artifact、permit、external ids、evidence path；N2 |
| command / CMD | submissions/processes/choices/assessments.command_id；Web director-layer UUID | submit 前统一分配 → digest 幂等、revision edit、Take 创建重放；N2/N4 |
| batch / B | generation_batches.id caller string | authorized-store.approveBatch → budget、manifest、permit；N2 |
| blocking / BL | blocking_ids.ordinal+bundle_sha | business-evidence.registerBlocking → verified bundle/plan/attempt、camera evidence；N2 |
| decision / DEC | plan_decisions.id 当前来自 Gate JSON | gate-store.record decision → plan/version review、accepted risks；N2 |
| risk / RK | Gate contract risk.id（语义风险持续身份） | Gate review proposal → 跨版本继承/批准；N2，不能仅用数组 index |
| riskVersion / RV | risk.riskVersionId，非 domain versions row | Gate risk immutable revision / acceptedRisks → seal、carry-forward；N2；不再并行 V 身份 |
| node / N | CanvasNodeData.id | canvas-node-factory / project.tsx / canvas-agent operations/session/ops → selection/group/connection/clipboard/export/agent；N3 |
| connection / L | CanvasConnection.id | project.tsx、canvas-agent-ops → from/to、copy/delete/history；N3 |
| asset / M | use-asset-store Asset.id | asset store add → flags、selection、reference；N3 |
| mediaFile / F | image-storage/file-storage storageKey | upload/import → localforage bytes、preview、cleanup/export/hydration；N3 |
| contentItem / IT | CanvasNodeImage/Text.id | image/video API local result、batch placeholders → primaryImageId、selection、result update；N3 |
| view / VW | ViewLayout.id; default derived primary key, copy UUID | director-layer / director-projection → localStorage geometry、copy、drag/remove；N3/N4 |
| generation / G | local generation history entry / local ordinary generation intent, not Director Task | image/video/free-workflow, generation log store → persisted history/progress/cancel; N3；若已有外部 task id，作为外部字段而非 G 的别名 |
| chat / CH | local persisted CanvasAssistantSession | use-canvas-store/project.tsx chatSessions / activeChatId → persisted messages; N3，区分 Codex thread |
| message / MSG | local persisted CanvasAssistantMessage | local conversation persistence, local-agent-panel → history; N3；provider itemId 作为外部字段 |
| channel / CHN | locally created ModelChannel.id | use-config-store → selection/model config，N3 非创作配置身份 |
| promptApi / PA | locally created PromptCloudApi.id | use-config-store → selected API，N3 |
| promptSource / PS | locally created PromptSource.id | prompt-source-presets → selected source，N3；built-in registry slug 为语义 catalog key，不伪造对象 |

以上29种候选 sequence 类型（含 Gate 与 Web 本地配置/记录）；N1b 注册可包含尚未接线类型，不创建不存在的业务实体。若 N2/N3 发现一个类型只是另一个的派生身份，则按第3节复用、收口时更新此契约，禁止两套权威。Workspace 本身：当前真实配置只有一个 site workspace path，未见多 workspace 持久实体。N1b 在 canonical trusted root 内建一份权威 allocator DB，根绑定而非自行分配 Workspace ID；将来若真的引入多 Workspace，由上级 registry 分配 W，非本轮造新表。跨 root 的相同短引用不等价。Web 当前叫 projectId 的字段需明确为 CanvasId，Director projectId 为 StoryId；可保留字段名一阶段但类型不得混淆，最终 N4 专业 API 明确语义。

## 3. 不新增序列/复用的身份
- Plan：实际 objects.kind 枚举 entity/scene/shot/segment/take，没有 plan 对象；plan_revisions 以 project/object/version 为 PK，payload 有 planId/revisionId 且 unique。新 Plan 身份直接 SceneId，revision 直接 VersionId；Python RC4 schema、gate_adapter.py、phase_b_gate_rules.py、hash rules 与 UI 草稿必须同步。拟在草稿/提交编译前预分配 V（未发布不成为 current，取消/语义相同则空号，不能回收），不可用 V 的创建顺序代替 publication 顺序。生成 candidate 若需独立预留 V，仍用同一 V 序列，提交 CAS/Gate 后才发布。N2 先验证冻结内容中自引用、候选重用、semanticSha、审批绑定；若一对一契约不成立先定向复核而不是默默改变 SHA 规则。历史 RC4 原件不改；新 schema/version 显式区分。
- Shot：取消 shotObjectId(scene,localId) 的截断哈希；canonical Plan 中 shot.id 直接采用 S integer 或有类型的 S 引用（在专业 schema 明确一种），新镜头由 allocator 分配，已有镜头重排/修订保留 S。模型不能自主随意指定整数；新镜头草案可用临时 local label，由程序在提交前分配并统一重写所有交叉引用后冻结；不得为每一版重分配已有 S。删除后旧 S 保留历史，恢复同一逻辑对象非分配新对象。
- Segment/Take：segment-main/take-main 只保留业务角色/默认 slot，不作权威 ID；native prepareGeneration 现在按 command hash 派生 Take 保障重放。新实现须从同一 CMD 的已持久化幂等结果取原 TAKE；首次申请与业务命令记录原子落地，冲突拒绝，不能每次重放再创建 Take。无失败重放重复业务副作用，独立分配器空号可接受。
- Revision edit：revision-store.invalidate 明确 editId=command.commandId，继续复用 CMD；不另设 Edit ID。Take choice/assessment/acceptance 复用对应 CMD；artifact 当前以 attempt_id 为主键，复用 A，版本成果用 V；workflow_grant/attempt_permit/plan_review 由原任务/Attempt/版本唯一定位；publication/conflict/reconciliation seq 局部审计行号不作为通用业务引用，不能用其替代 V/A。
- Request：Director task-store.claim 当前 attemptId+requestId 双 UUID；N2 验证所有 executor/receipt/recover 一对一冻结后取消独立内部 Request；与 websocket requestId、Codex request、Gateway 普通生成请求绝非同一概念。
- Blocking：BL 是经过验证的唯一 bundle 实体，使用整数主键+完整 bundle_sha 去重约束及 scene/plan V/attempt A 关联，删除原 MAX ordinal 分配逻辑；不是另做 SHA→编号再编号→UUID 映射。若 bundle 唯一性可完全由 A 代替需证明相同 bundle 多次 acceptance 的行为，再提最小变更；不弱化证据校验。
- View：持久 VW 与 ref=(target kind,id,projection role) 分离，普通 node N 不替代投影视图；同对象主视图使用确定的唯一 (canvas,ref,primary) 约束避免多窗口创建重复，复制分配 VW；frame ref 仍指 S+A/V，不另造 keyframe 业务对象；现 projectDirector 的 object:/frame:、primary: 字符串只是派生布局键，semantic/dependency/io edge key 从关系 tuple 派生，不分配 L（L 仅真实 CanvasConnection）。Node groupId 直接引用 N(group)，无需 Group ID。
- Blob/media：F 是现有浏览器存储文件身份，storageKey 可确定格式 file:F 或按 store kind 格式化，非随机副主键；M 是资产库条目，IT 是节点结果槽位，三者职责不同。复制视图/节点若复用内容可引用原 F；不能用 F 代替 M 或 IT。Director immutable blob 继续 full SHA，不给每个 blob 新序列。导入旧 media 生成新 F/M，保留来源与 SHA，不重写旧记录。
- 局部语义引用：Plan 的 facts/subjects/beats/actions/deltas/checks/source locator/criteria、Moss region、task_key、role/executor、plugin kind、source/pose atlas/catalog ID、模型名称、provider tool_call 等不自动成为 Workspace 实体。不可变 payload 内部可用局部短序号或稳定语义 key；跨版本需要保持 lineage 时保留必要局部标识且校验所属 payload/version。若实际发现跨文档独立业务对象（例如角色与场景实体），用 E 的权威身份，不在 JSON 造第二个 E。风险 RK/RV 例外是有明确跨版本授权的独立 lineage。先检查新 schema 和 Python 引用完整性，禁止用数组位置伪造长期身份。

## 4. 多态对象 FK：N2 必须落实
实际 store.ts objects PRIMARY KEY(project_id,id)，parent_id 与多处 task target/input/version/artifact/shot projection FK 依赖此结构，类型独立计数会使 SC1/S1 碰撞。采用最小类型化多态键 (story_id,kind,id)，不新增统一 Object 自增或编码大整数作为第二权威。对固定 kind 的引用可通过 schema 常量/专表约束，但多态 target 必须带 kind；父关系继续强制 scene→shot/segment、segment→take。V 独立全 Workspace 唯一；versions 可以直接 V 主键并保留 owner (story,kind,id)、父版本归属约束；CAS/依赖/审阅仍校验 owner、story、canvas scope，不因 V 唯一就放弃归属。禁止仅将原 TEXT 全局换 INTEGER；N2 逐表 FK、SQL、TS、JSON 及 Python 边界实测。通用 map key 用 canonical ref 或 tuple；不比较裸数字。旧项目 id<>canvas_id CHECK 不能用于不同类型整数，改验证类型/绑定而非数值不同。

## 5. 运行身份、外部与必要随机例外
| 当前生成位置 | 新处理 |
|---|---|
| canvas/session.ts connectionId/requestId | 进程 epoch 内递增连接/RPC 序号，响应绑定 connection/client/epoch，重连迟到拒绝 |
| session conversationId/clientId、local-agent-panel sessionStorage | 非持久业务，优先服务端 runtime 分配的 session/client 局部整数；首次握手、跨窗口恢复与跨重启去冲突时允许独立 opaque nonce，验证其必要性；不把 Codex thread 当本地 CH |
| runtime.ts instanceId role hash / epoch UUID | 当前 instance 由 scope+role 派生，无独立持久 Agent 对象；使用 (story,scene,role) 或有作用域局部整数，保留 epoch 随机以隔离重启；AG 仅未来真正持久 Agent 实体再注册 |
| local-session.ts Gateway heartbeat id | 跨进程/标签页外部会话相关性，保持协议兼容或用带 namespace 的运行身份；不能仅用重启后裸整数 |
| free-workflow/image API requestId、video provider task.id | Director 之外普通生成 G 与 transport/external correlation 分离；现 Gateway preview/cancel 按字符串 requestId 索引，不能把跨 workspace 的 G1 直接发送；已有外部 ID 原样，必要 namespace nonce 保留并记录原因 |
| resource_grants.id / Hive lease / Comfy prompt / Gateway task / Codex thread,turn,item,approval | 外部原始身份及 namespace 原样；真实 Hive lease 不改成整数，模拟 lease fixture 独立标明；鉴权不由短 ID 替代 |
| gateway free workflow/setup/task/output IDs | Gateway 是独立服务权威，Canvas 将其视为外部边界，不改生产 Gateway；仓库内该服务的自有长 ID 不等于 Canvas 内业务 UUID，若以后要统一需另行范围确认；本轮不声称全仓零 UUID |
| store .stage、story-registry temp、skills/store、message-metadata、codex temp、camera live_mcp.py nonce | 保留随机临时文件防并发冲突或跨进程一次性回执标识；不暴露业务上下文；必要性复核 |
| config token/randomBytes、SHA、外部 catalog/URI、随机 seed | 保留，非业务身份；随机 seed 不是 ID；不得打印凭据 |
| local transient attachments, eventLog, preview/result placeholders, UI list key | 优先局部递增整数；如提升为持久 N/IT/F/MSG 等，先正式分配；不能将临时 ID 当业务主键 |

## 6. N1b 接口契约及事务
- 共享纯 TS 类型/前缀/解析/范围校验模块，避免重复维护。Agent tsconfig rootDir=src，Web bundler/noEmit；N1b 优先纯模块置 Agent src/identity 并验证 Web 导入、Vite/Docker 构建上下文；如果需同级共享 package，最小调整构建边界，不能复制两份 registry。公共模块不得依赖 node:sqlite；Allocator 单独 server-only。
- 规范前缀大写，十进制无 leading zero、正整数1..2147483647；拒绝 NaN、Infinity、负、0、小数、超界、空白、未知/大小写别名、字符串冒充专业整数；parse(format(kind,id)) 精确回环；typed refs 不可仅凭数字解析。TS brand 编译期，运行时检查类型/归属/存在性/权限；Q1 不要求不同 kind 裸值不同。
- SQLite workspace allocator DB 建立于 trusted canonical workspace root、独立于 story DB/IndexedDB。显式 init，新/旧 schema gate；不可自动重建遗失计数器。id_sequences kind PRIMARY KEY,last_id INTEGER CHECK(0..MAX)，创建类型初始0。按需分配事务 BEGIN IMMEDIATE，校验请求 kind/count 与范围、原子递增、commit 后返回；同一批可多 kind，失败全回滚，不返回未提交 ID。分配成功后业务失败留下空号；不回退/回收。多进程 busy 受控、有限 batch 上限由 N1b 实现明确；不预分配号段。
- 浏览器多窗口创建需调用服务端分配后再持久写入，具体异步创建/批量 copy 与 CAS 在 N3；断线不回退 random；拒绝客户端随意指定未分配/跨类型/已使用 ID。单纯 high-water 并不能证明某个历史空号从未使用；业务写入入口必须维护可验证的创建归属/幂等约束。N1b 明确分配凭据/业务创建原子边界，避免永久 UUID 映射或逐 ID 无意义账本；若浏览器需要 reservation 验证，则最小与实际创建绑定的机制，恢复/重复使用反例 N1c/N3 测试。
- 计数器恢复与 story registry 归属绑定、独立恢复高水位；无法证明最新高水位则 fail closed，禁止自动 max(existing) 恢复。N1c 以多进程、不同 kind 同号、并发 batch、重启、溢出、失败、缺失 DB、旧版本、恢复反例为门。N1b 暂不接业务 schema、不初始化现有故事、不启动生产或真实生成。
- N2/N3/N4 接线时检查相关生成点、测试、typed polymorphic map、SQL FK、JSON schema、跨故事/跨版本、Web export/import/plugin host、storage keys/旧版本门、真实 Agent 默认 projection；N5 真实上下文与 DOM 对照。新增随机业务身份不得无理由出现；保留例外逐项登记并复核。

## 7. 结论与待证
N1a 完成实际类型契约与生成/消费定位，推荐直接 N1b。上述前缀、Web 辅助类型、Plan/V 预留、Gateway 独立权威及 typed FK 是基于源码对已批准方案的工程细化，而非用户逐项新批准；重大反例或实际新增架构需求及时回到讨论。尚未实现任何分配、schema 改造、编译或运行测试；词法扫描不证明穷尽全部动态 ID，N2–N4 补齐。旧原始数据、冻结证据、运行服务未写入。无 GPU/H3/Codex。
