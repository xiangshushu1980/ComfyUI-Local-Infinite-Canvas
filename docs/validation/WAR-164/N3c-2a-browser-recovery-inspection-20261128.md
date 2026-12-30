# WAR-164 · N3c-2a — 浏览器维护停写、完整性核查与首轮恢复检查点

2026-11-28；N3c-2a scoped PASS，N3c-2尚未收口，下一步N3c-2b。Eric/DCR kshell，ChatGPT直接实施；隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128。已读用户级linear-task-collab/project-docs、Linear当前入口及D2/N3a恢复契约。N3c-1d冻结7路径初始SHA及reverse-check PASS。Graph/IDB4、Registry5不变；无真实GPU/H3/Codex推理、无生产修改/提交/合并/部署。

## 核查与拆分

N2已有独占WorkspaceLease、allocator recovery marker、完整29类high-water、registry/story/backend digest与blob验证，但明确requireNoBrowserRecovery，不能释放含普通Canvas/Canvas命令的恢复标记。当前assertCanvasInventory仅浏览器→Registry单向，不能证明已发布命令没有丢失浏览器记录。旧verifyGraphReceipt绑定原epoch、baseSha/graphSha；直接解封或重写epoch/历史receipt不可行。N3c-2拆为a首轮维护与完整性检查点、b恢复准入和解封（必要时再细分）。本轮不放宽旧恢复门。

## 已实施

- 所有现有整数IDB初始化、publish、edit使用同一origin级Web Lock shared，维护fence用exclusive，等待已持有shared退出；实际IDB CAS及持久epoch/fenced继续是写入依据，锁不可用fail closed。只保护遵循当前入口的writer，不证明任意旧代码、任意浏览器profile或其他设备已停写。未改变正式transport。
- readFencedIntegerInventory在exclusive Web Lock内从实际IDB一次readonly transaction读取graph/receipts/files全部keys及values，拒绝额外graph key、无fence、非法键与非Blob，实际SHA/bytes/MIME计算；非物理备份复制，不仅依赖graph声明。
- 新纯类型canvas-recovery-contract与Node侧canvas-recovery-inspection隔离，验证首轮epoch2 fenced graph；仅在检查内以epoch1 unfenced原历史重构验证原receipt SHA，绝不写回或用重构图恢复。双向核查每条原始creation record和所有Registry published command、receipt key及exact receipt digest（包含删除历史）；reserved/prepared无receipt/record者记为outstanding，不回收、不自动重发，存在未确认receipt/record直接拒绝。F全量原字节与声明一致、无未知文件；专业VW核查Story绑定scope，Story删除历史拒绝。未逐条核对VW对象当前版本或Generation witness，claims仅记录，后续恢复准入需核查。 
- IntegerWorkspaceAuthority.beginBrowserRecoveryInspection是受信operator/host内部入口，持有exclusive WorkspaceLease期间读取现有权威allocator floor、registry/Story检查及实际受信IDB回读；沿用backend checkpoint；成功后设置服务端持久marker，返回browser-recovery-inspection/1（非解封凭证）。回调由可信host连接已知隔离profile，不公开客户端JSON入口。失败不清浏览器fence；若检查失败尚未写server marker，需保持Runtime停止，不宣称双层已经持久停写。成功时双层均fenced且Runtime无法重开。调用前的完整transport/worker停止和已知profile清点由可信操作者保障；本轮仅实际隔离fixture，不声称生产已知writer清点完成。未实现proof外部持久化与marker的原子关系，丢失proof应保持阻塞。
- 首次冻结检查点floor来自实际独立allocator而非MAX；当前仅为采集，不证明外部备份最新性或覆盖以后分配。未来必须由待恢复备份之外的可信来源保存并比较。

## 实测

真实Chrome隔离profile、实际SQLite/IDB；普通C1、Story ST1/C2及真实entity、专业VW、PNG、已删除N的原始历史；5个已发布创建命令、9条原始记录、1个F，另有reserved/prepared各1（CMD7/8、N4/5）未发布；floor包含空号，revision6、epoch2。实际shared Web Lock持有与exclusive等待；旧离线UI编辑和预先prepare的publish拒绝，Host拒绝fenced读。真实Runtime.stop后旧Runtime拒绝，独占WorkspaceLease可取得；旧N2接口即使Runtime关闭也拒绝浏览器历史。
反例：错namespace、无fence、缺published receipt、额外receipt、篡改SHA、合法旧graph/缺已发布batch、错误/额外F、未确认prepared receipt均拒绝（从实际inventory克隆的独立候选）；另实际对隔离IDB注入删除receipt、损坏F、额外F三个物理故障，实际回读均拒绝，再恢复精确原测试值，完整inventory一致。成功采集检查点后持久marker存在、新Runtime无法启动、旧finishRecovery拒绝inspection proof、两围栏保持，关闭并重开实际Chrome后全量fenced inventory一致。原始fixture继续保持fenced，不解封、不尝试正式恢复。
首轮16/17：wrong namespace实际拒绝但测试匹配漏invalid lifecycle intent；同时首次Web typecheck因跨Node SQLite纯类型引用及Web Locks嵌套Promise类型失败，拆分纯类型并修正async wrapper；第二轮32/32已完成检查点，但重开UI等待错误文案（实际Host优先拒绝browser storage fenced而非runtime closed）超时；修正测试并增加真实IDB故障，最终38/38、17.985s，无failure。保存失败轮及测试源码，不将前两轮判为PASS。

| 测试 | 结果 |
| --- | --- |
| 维护与恢复检查点最终专项 | 38/38 |
| IDB回归 | 41/41 |
| 断线/WebDAV/性能回归 | 35/35 |
| 整C删除/Undo回归 | 36/36 |
| 合计（最终专项及回归） | 150/150 |
| Agent npm test | 375 PASS / 2 gated skip / 0 fail，74.874s |
| Agent build、Web typecheck、隔离Web build | PASS |
| 最终SQLite integrity_check | 4/4 |

未重跑全部Chrome专项及旧Web Bun suite（N3c-3完整回归），未做真实allocator rollback/备份替换或新epoch恢复；未执行跨profile、跨设备全部writer隔离证明；未测维护等待超时、进程崩溃中的完整检查点交接及重复维护epoch。前序冻结证据保留。

## 冻结与保护

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N3c-2a/。
- N3c-2a-source.patch SHA256 696fd1019ee7feb55549f54483b4bafdbe9d8949adf0a7bf5cee7c159d644d88，5路径reverse-check及scratch重建5/5。
- source-manifest.json SHA256 84585abcf241ede9cced5544a836966bbd80597f6d589917ea1de86736fd7f59。
- evidence-manifest.json 107文件 SHA256 ee2341c6af035d88182092eb85eae946be2d73f767cc408cf9275556043cbee7，冻结回读一致。
- live-final/evidence.json SHA256 c0570e399e42cdcff52096014dd43306eeb13963e1d6541b4e9215ef832a8910；live-final/operator-checkpoint.json SHA256 c6e8c3de98e0e7ba7f9cfd6e78299f578d9532edc2e66b53f49f7af3a916f11e。此检查点不用于直接解除围栏。后续实验用新隔离fixture，原冻结文件不修改。
- 原I4c源码4045/4045、前序稳定证据3174/3174（既有零字节WAL缺失口径不变，无新增差异）。生产3000/8190/17373仍监听，固定隔离候选3324/17474未监听。

## 下一步

N3c-2b：设计并实施可信恢复准入及安全解封，先核查历史receipt epoch契约（保持原摘要、允许严格证明的历史epoch回读，不接受旧epoch作为新写入），明确独立最新floor/registry/Story/backend/IDB digest的联合恢复证明、reserved/prepared和未确认/claimed外部状态的处理、缺floor/实际allocator旧备份/错误scope/旧IDB或仅丢最后编辑/错媒体/未停writer均拒绝且保留marker/fence。检查点应绑定准确原origin/profile及外部保存证据；不证明全部旧writer隔离则不解封。成功恢复仅在可信当前同namespace完整性成立、实际writer均止写且不回退身份的限定fixture中验收新epoch写入、旧窗口拒绝、旧receipt保持、下个ID超过已分配历史、恢复流程中断保守处理；不实施任意旧备份回滚自动合并。不允许直接利用N3c-2a inspection proof解除旧门。随后N3c-3完整回归冻结，N4正式transport接线；WAR-164保持In Progress，WAR-159阻塞不变。
