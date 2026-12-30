# WAR-164 · N4a-1b2a — 正式浏览器最小创建、编辑及未知结果停写

2026-11-28；N4a-1b2a scoped PASS，Ready for N4a-1b2b。N4a-1b整体尚未收口。Eric / DCR kshell / 当前ChatGPT直接实施。隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + 累计补丁。N3c-3、N4a-1a、N4a-1b1合并基线4145/4145匹配，reverse-check PASS。读取当前Linear、linear-task-collab、project-docs及前序契约。不修改生产、不提交/合并/部署、不调用真实GPU/H3/Codex推理。

## 1. 最小写入协议

- 正式HTTP/stdio MCP统一registry新增canvas_create、canvas_create_text_node、canvas_edit_title，合计8个真实工具。strict输入仅显式target、epoch/expectedRevision、title及按操作允许的content/nodeId；拒绝调用者指定新ID、string ID、未知字段。普通Canvas限定，现有可信普通C作为新Canvas创建的显式路由锚点；尚未支持全新空workspace的正式初始化、Story bootstrap及任意graph action。UI为限定操作验证页面，不是完整整数Canvas编辑器。
- 复用同一IntegerDirectorRuntime、CanvasPublicationHost及已验收Graph4/IDB4/Registry5。先完整真实inventory及Registry双向确认，检查epoch/revision/目标当前存在、预验证意图/编辑；整个workspace同一时刻仅一个正式write。既有IDB raw CAS、strict durability、历史回执和ID分配保持不变。stale/非法scope等preflight拒绝不分号、不留下marker。
- 分离高层 /integer/browser/write 及内部SSE storage_commit/storage_edit，仍由server-issued requestId/target/connection/navigation/deadline绑定回执。浏览器仅在可信本机通道内按当前namespace/C、普通类型、实际base/epoch/revision及无重复receipt执行已验收publishIntegerCanvas/editIntegerCanvas；不提供外部raw reserve/ack/claim。实际commit后另发storage_read从IDB读回，CanvasPublicationHost验证receipt并operator ack；最终全量inventory再次双向核验、精确graph及revision+1匹配后才返回成功。普通编辑不分配新ID。
- 新增产品传输专用 .integer-product-write-pending 文件：在分配/提交前wx创建、fsync文件及目录，记录operation/namespace/C/epoch/expectedRevision；成功时核对同inode及内容才unlink、同步目录。未知响应或其它已进入写入路径的失败保守留下marker，不自动重试、重分配、补发或解锁；正常启动与重连均查询持久marker、拒绝后续正式产品写入。不是N3 allocator maintenance marker，也不宣称阻断任意独立raw writer或跨设备旧入口；仍依赖单一受信runtime及可信browser adapter。服务drain先结束连接与pending RPC，等待activeWrite退出再stop Runtime。当前marker只记录最小原始操作定位，不是可自动恢复的完整事务日志；后续先设计并验证明确的受控对账协议，不能仅因read成功或marker存在就手动删。
- 未结创建：真实IDB已提交但Registry仍prepared，在线双向inventory拒绝确认；保留证据/ID，不回收。未结普通编辑：真实IDB提交后可只读核验并返回writeBlocked:true，正式UI禁写。尚未完成自动或人工产品对账入口、强杀/掉电、物理备份替换、完整跨重启纯编辑回滚证明；尚未证物理profile绑定。实际SSE单事件64KiB及inventory8MiB限制，当前只在小型fixture通过，较大Graph及二进制传输待后续分块/性能核查。无媒体新增、生成、维护解封、完整旧Agent/Canvas UI整合。

## 2. 实际验收

3个独立新Chrome persistent profile、Registry5、原真实PNG、两个Canvas/3 published receipts及revision5通过前序fixture host预置。关闭fixture browser及Runtime，再启动正式编译CLI，Chrome只注入launch元数据；此后真实UI/HTTP/stdio MCP操作均通过产品网络通道，不使用fixture port。正常路径实际UI创建N2/CMD4（rev6），修改C1标题rev7，stdio MCP修改N2标题rev8，UI创建C3/CMD5 rev9，新页面打开C3，两个并发写请求只允许一个成功（rev10），最终6 published receipts、原媒体及前三历史回执不变，Chrome与服务重启读回完全一致。错误string ID、跨C、旧revision、调用者ID、旧target拒绝。正常30/30（25.572s）。

两个独立异常fixture在相同成功路径后只丢弃实际浏览器提交成功的storage result POST（真实IDB已变为rev11），不修改真实数据库内容，不重放操作：
- lost-create 39/39（34.493s）：Registry 6 published + 1 prepared，实际receipt已落盘，在线完整inventory拒绝；server marker保留；尝试后续写、重启后继续尝试都拒绝且graph未变化。
- lost-edit 40/40（35.175s）：6 published，无新创建receipt；实际普通编辑rev11，允许只读但writeBlocked:true，Chrome重启后UI禁写，服务仍保留marker，不重新执行。
- 合计写入109/109；正式浏览器只读回归31/31（23.078s），合计140/140。实际HTTP/SSE/stdio MCP协议回归78/78（8工具），Agent全套375 PASS/2 gated SKIP/0 FAIL（75.547s），Agent build、Web typecheck/隔离Web build PASS，选定实际SQLite integrity/FK 12/12。无真实外部执行或GPU。正常及异常样本使用受控网络丢失、实际正常服务退出/重启，不等同进程强杀/掉电或真实灾难恢复。
- 原生产3000/8190/17373监听，3324/17474未监听；无生产凭据读取。新fixture token清理并排除冻结清单。

## 3. 冻结

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-1b2a/。
- N4a-1b2a-source.patch SHA256 a91cbbf5eabf7b0d84190f1cbc2a9a7d375ebbdeed25f75d2d56d4e965de4aaa，reverse-check和实际scratch重建7/7。
- source-manifest.json SHA256 2e6c2f30528b2890d801edc3b92a1d3d3b4be74e0b880e573732a682c5d1a362。
- live-success/evidence.json SHA256 22724b57a2aa8f7c0c8863f1a2b47a48cb2a915e8622480e612526df2b5338b2。
- live-lost-create/evidence.json SHA256 b0b7823cbfe3523aa6cd3f98225480186b8a4d9ead79961e5eb437788127990e。
- live-lost-edit/evidence.json SHA256 cfa248445f4423ad83e65d83ba66e348edf3163fc1508759a246781948f1d9b2。
- final-verification.json SHA256 727a89c42b677e67bb0e31df3074b32a9b916855c805a6e548fcd9a506358af2。
- evidence-manifest.json 76文件 SHA256 086c30b3d0192f1b8abbff83ff6d2e7f29ec1966f07d8ac9470f5eca15b8467f，逐文件回读PASS，含两个实际保留的product write marker及实际IDB/SQLite选定证据。
- 原I4c源码4045/4045、前序稳定证据4171/4171，既有零字节WAL缺失口径保持，无新增差异。

## 4. 下一步

N4a-1b2b：先补未知结果的最小受控对账/恢复契约与真实验证（只处理已证明的同namespace/已知profile、停写条件，完整意图/实际prepared reservation/receipt及独立实际Graph/媒体读回、区分未提交与已提交，不能依据未知结果重发或盲目清除marker；若证据不足保持停写，保留本轮冻结异常样本，使用新fixture）。再推进全新workspace正式初始化、浏览器通用port和普通Canvas操作接线；按现有N4a-1b/N4a-2顺序安排，避免第二权威、永久映射、扩大到生产级容灾。媒体二进制、生成、专业操作及正式产品切换仍按原计划。N4a-1b未收口，WAR-164 In Progress，WAR-159仍阻塞。
