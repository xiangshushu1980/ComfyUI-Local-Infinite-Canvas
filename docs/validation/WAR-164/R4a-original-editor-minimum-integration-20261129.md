# WAR-164 · R4a 原编辑器最小接入核查
2026-11-29。R4a只读核查完成，R4取消替代编辑器决定有效。新候选service inactive/disabled，原target active。原产品短ID尚未接入，WAR-164不收口。本报告取代R1–R3替代编辑器的后续实施入口。
## 真实接口差异
原I4c树 /home/sean/projects/canvas-lab-worktrees/war-159-i4b1b-20261127，HEAD 1af62f7及未提交原验收成果；P05树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128。两树均保留，未reset/merge、未改源码。原project.tsx保留全部编辑器局部交互、useCanvasStore、useAgentStore、useAgentBridge、DirectorLayer；createProject/importProject/updateProject等原store接口及IndexedDB V2 CAS持久化；UI先更新、异步提交，Agent显式flush回执。原CanvasNodeData/CanvasConnection以string表示身份，原节点类型含config、free-card及开放插件类型，metadata包含原专业功能字段。原project.tsx、node factory、agent ops、bridge四文件合计48处nanoid/randomUUID调用（命中不是48类业务ID，须逐项分类）。原DirectorLayer通过原Agent URL/token及binding/snapshot/version/artifact/SSE取数，自身投影semantic/dependency/io三类关系；应保留组件及关系推导。
P05 integer-product 独立协议、port、graph及编辑器不是原store替换即用：ordinaryProductCreate只允许text/image/video/audio/group五种节点，媒体限制、受控generation与原产品能力不等价；强行沿用会丢失原功能。新HTTP /integer/browser/* 与原Agent的路由/连接生命周期不同，不能将独立product launcher当成正式产品入口。原I4c tree仍包含WAR-162短引用及专业能力，必须保留其用户已验功能。
## 最小路线（R4b实施入口）
1. 以原I4c工作树完整成果为基础，建立受保护实施副本；冻结源、补丁及依赖，不在原工作树直接实验。P05树只作按模块复用来源。原project.tsx、DirectorLayer、AgentPanel及原功能实现继续作为产品唯一入口。
2. 先复用identity.ts纯类型/前缀/解析及SQLite allocator、并发和恢复测试，再将整数分配与引用解析接入原Canvas Agent的现有服务接口及原数据层。不新增产品服务、不引入永久UUID映射；视图字符串key如有必要只能由整数主键纯派生，不是第二业务身份。原IDB仍为画布数据权威、SQLite仍为领域/分配权威。
3. Director先利用已验整数domain/runtime/专业契约，逐项核对原DirectorLayer、原HTTP/MCP、Agent上下文接口与新整数API的语义等价；只适配数据取数/命令边界和短ID显示，保留原三类关系、专业操作、媒体、活动及真实会话。不要整套照搬integer-product独立服务/页面。
4. 普通Canvas原store、节点创建/复制/导入、连接、资源、聊天及Agent ops逐项识别持久业务ID；原创建调用同步而SQLite分配异步，必须在创建入口等待批量实际需求分配，再发布本地新对象。原拖放/选择/布局编辑不需要新ID，继续本地即时呈现，保持CAS/flush及冲突处理。先确定原持久化业务整数schema与原metadata/插件完整承载方式，再增量接线；不得把限制为五类节点的P05 Graph当完整原产品schema，不为省工作维持双权威，不把仅显示字符串替代整数主键当完成。D2的Q1–17仍有效；若对原数据格式有冲突须明确设计差异而非私自变更契约。
5. 最小验收：原I4c真实功能及交互作为对照（原三类连线、拖放即时反馈、选中/四角、Agent面板和会话接线、专业卡片、媒体、刷新重开），加整数分配/引用、创建复制连接、真实HTTP/MCP/Agent、旧数据保护与已有针对性回归。不重做所有N1–N6实验，不运行真实GPU/H3，不以独立新UI的测试代替实际验收。
## 可复用/不采用
直接候选复用：identity.ts、allocator及测试、领域整数schema/runtime/专业执行和证据契约、短引用/创作投影（逐模块比对）；按需复用CAS/回执/恢复验证而非整套产品壳。待设计接点：原store同步创建、完整持久化schema/metadata、原Agent协议与专业route。明确不采用：integer-main.tsx、integer-project.tsx、integer-director-views.tsx、独立product launcher/3318作为正式界面；R2a/b/R3c UI追平与Chrome切换计划取消。不得维护替代编辑器。
## 接续
R4a核查完成，无实施变更。建议新对话直接进入R4b，以原I4c为底建立实施副本并先完成原服务整数身份接点、锁定最小数据接口清单；每次只改必要数据/接口，验收原体验。不擅自重建产品、不启动已取消候选。保留既有数据，测试清理由正式原编辑器验收后处理。随后关闭WAR-164并恢复WAR-159 I4d。尚未完成新接线，不声称短ID已收口。
