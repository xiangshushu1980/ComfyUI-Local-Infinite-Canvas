# WAR-164 · N4a-1b1 — 正式浏览器只读持久化接线

2026-11-28；N4a-1b1 scoped PASS，Ready for N4a-1b2，N4a-1b整体未完成。Eric / DCR kshell / ChatGPT直接实施。隔离树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + 累计补丁。N3c-3与N4a-1a合并源码4143/4143及reverse-check通过。依据N4a-0分包，先真实只读后写入。未调用GPU/H3/Codex推理、未修改生产、提交或部署。

## 实施

- 正式HTTP新增server-issued storage_read SSE请求、requestId/target/deadline；浏览器使用真实fetch streaming、独立IDB read handler、POST read-result，不能通过普通owner工具提交storage result。每个连接至多一个pending read，5秒期限，过期/迟到/错代次/错scope/重连/断开拒绝，不自动重试；页面退出best-effort keepalive disconnect，服务端观察断开或超时前不假定已断开。高层read与内部storage handler分离，避免UI队列重入。read-result payload 8MiB硬限（完整清单仍可能随大型项目增长超限，后续需评估分页/增量，不宣称性能已优化）。
- 新canvas_read_confirmed经同一HTTP/stdio MCP registry开放，返回明确namespace/C/ST、epoch/revision/title/对象数，confirmedGraph:true。仅目标C摘要，不默认返回全Graph、全部receipt、媒体字节、其它C；原routing observation仍confirmedGraph:false。health新增browserRead:true，browserStorage:false表示尚无完整写入adapter。浏览器另有仅当前登记target的read入口。没有新增任何远程写入、raw reserve/ack/claim或解封接口。
- actual IDB只读事务获取全部keys/graph/receipts/files，独占writer Web Lock，真实Blob SHA/MIME/bytes；复用并重构恢复inventory核验：在同步#work内捕获Registry reservations/story rows/claims及验证raw record provenance，异步逐回执验证和全量媒体匹配，再捕获Registry核对一致性。不改变Graph4/IDB4/Registry5或历史数据。在线模式只接受unfenced且epoch有序历史，fenced维护模式继续要求旧操作epoch早于当前维护epoch。已发布命令缺回执、未知回执/文件、未确认publication及错scope均拒绝；尚未开放自动reconcile。当前Runtime内缓存最后核验epoch/revision/graphSha拒绝回退、同revision分叉；这是内存单调检查，不是跨服务重启独立防回滚证明，末次纯编辑跨重启丢失仍须N3独立checkpoint契约。普通在线清单仅核对专业视图ST/C归属，不代替专业target实际版本校验。
- integer-main新增正式只读页面，受信本机launch仅提供endpoint/profile/browserToken元数据（测试addInitScript仅注入元数据，不注入fixture port或storage callbacks）；真实模块自行连接/读取，不装可编辑store，不提供离线写、创建或生成按钮。正式启动器的物理profile绑定及凭据分发仍需后续整合；自报profile与本地token不等同物理认证。旧测试宿主入口仍仅供隔离fixture和原回归，正式/测试混用拒绝。
- Dockerfile显式COPY全部5个浏览器安全identity契约文件，与当前web/src跨目录引用闭包一致；没有将Node SQLite allocator导入浏览器。本机Vite build及typecheck通过，未实际执行Docker镜像构建。

## 实际验收

独立fresh workspace/Registry5、真实Chrome持久profile、真实IDB/PNG。先用N3已验收fixture host预置真实两个Canvas、媒体和最后普通编辑（revision5，3 published receipts，1 F），停止旧runtime、关闭原测试浏览器后，再启动正式编译CLI和新的真实Chrome，仅注入launch元数据。真正产品读取通过网络SSE/HTTP，并以实际stdio MCP调用同一工具；不把预置fixture写入冒充正式写入。

首轮19/20：标签页关闭时测试故意挂起回执但在服务器感知关闭前放行，导致断言失败；补best-effort disconnect和按实际观察/期限处理，最终试验不再放行关闭页面的挂起响应。初版Agent编译TS18048已修正。最终31/31（24.261s）：实际HTML不含fixture port、两标签页/目标、HTTP/MCP parity、未知请求和错误角色、5秒超时及迟到拒绝、同连接并发读阻断、关闭标签页无有效响应后移除、reload/service重启及空profile拒绝；缺receipt、错F SHA、额外F、fenced、丢末次编辑的候选均拒绝，真实IDB不变。反例是网络candidate替换而非实际物理数据库覆写；断开/重启和真实IDB读取为实测。失败fixture独立token未纳入冻结清单，最终fixture测试凭据清理；未读取生产凭据。

| 验收 | 结果 |
|---|---|
| 正式Chrome只读最终专项 | 31/31 |
| IDB回归 | 41/41 |
| 恢复inspection/admission | 38/38 + 27/27 |
| 连续恢复、响应丢失回归 | 42/42 + 20/20 |
| 最终浏览器合计 | 199/199 |
| 最终编译正式协议回归 | 78/78（5工具） |
| Agent全套（末次disconnect补丁前启动，最终transport已专项复验） | 375 PASS / 2 gated SKIP / 0 FAIL |
| Agent build、Web typecheck、隔离Web build | PASS |
| SQLite integrity/FK（选定实验workspace/backend） | 19/19 |

## 冻结

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-1b1/。
- N4a-1b1-source.patch SHA256 d89c14af984a863843fdd05d549f38e855a3085ed2662c22817ba43780c05e28，11路径reverse-check及实际scratch重建11/11。
- source-manifest.json SHA256 68afa3e326a9b1ff9ab731801355772760b9dd4531444e88acca921c7ea3c965。
- live-final/evidence.json SHA256 98a5e34d122d7aab46046b0fb34399b811a244e33d621d51eb855171c4038433。
- final-verification.json SHA256 1a9fb0c3071e8482abc4efc3f5fe8d046465dfd1c81189dda3feb459b19d28ce。
- evidence-manifest.json 142文件 SHA256 c759cf947bf135d2f88ac45e1b089df188b4c15968fb683ffd4c956c0c206858，逐文件回读通过，排除fixture token/config及普通浏览器缓存。
- 原I4c源码4045/4045、前序证据4029/4029，既有零字节WAL缺失口径，无新增差异。生产3000/8190/17373仍监听，候选3324/17474未监听。

## 下一步

N4a-1b2：正式浏览器写入adapter（独立高层intent/internal RPC，复用CanvasPublicationHost），先最小真实普通Canvas创建/编辑；可信实际IDB commit/readback、完整published inventory、准备/提交/确认状态、分配空号、CAS、无自动重发、断线/重连/未知提交阻断，必要时进一步拆分。允许新隔离fixture CPU实验，不真实GPU/H3/Codex、不修改生产。不要直接把当前read-only页面的路由状态当写授权，保持operator ack仅server内部。后续补媒体二进制及维护adapter实际能力，正式transport未证全体writer隔离则禁止解封；跨重启防回滚、物理旧备份替换仍限定。N4a-1b尚未收口，WAR-164 In Progress，WAR-159仍阻塞。
