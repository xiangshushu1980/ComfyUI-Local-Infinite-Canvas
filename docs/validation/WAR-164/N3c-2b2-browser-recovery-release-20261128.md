# WAR-164 · N3c-2b2 — 受控恢复解封与连续 Epoch 验收

2026-11-28；N3c-2b2 scoped PASS，N3c-2 在已知同 namespace、同 origin/profile 的隔离受控恢复范围内收口，Ready for N3c-3。不是生产灾难恢复验收。Eric/DCR kshell，ChatGPT直接实施。隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128。N3c-2b1冻结4路径初始SHA及reverse-check PASS，读取用户级linear-task-collab/project-docs和D2/N3a。Graph/IDB4、Registry5不变；无真实GPU/H3/Codex推理、无生产修改、提交、合并或部署。

## 最小恢复协议

- web/src/lib/canvas-persistence-integer.ts 新增内部withIntegerRecoveryMaintenance，持有实际浏览器origin级独占writer Web Lock，从真实IDB读取完整fenced inventory；受信本机维护callback只能在此锁范围内发起release。release检查独立可信inventory SHA、再次完整IDB读取一致性，strict IDB事务CAS原graph，仅改变fenced=false，不变epoch/revision/记录/回执/文件。实际完整readback再次验证。不接UI、HTTP/MCP、普通Agent入口；N4需落实真实受信adapter、writer清点、生命周期与调用权限。该内部adapter并非不受信任客户端的安全边界，原始IDB操作本就属于本机可信环境。
- IntegerWorkspaceAuthority.finishBrowserRecovery只接受受信operator，以exclusive WorkspaceLease贯穿重新准入、浏览器实际release、读回归一化核查（仅把fenced还原为true用于核对原checkpoint）、再次registry/story/backend与真实allocator floor验证、marker inode/摘要检查，然后清除服务端marker并同步目录。浏览器独占锁必须覆盖整次调用，不使用旧admission作为可重放授权。先浏览器release，最后服务端marker。已知成功后才允许正常Runtime重开。无独立proof或错scope不release。旧fence/receipt/command CAS仍有效。
- 锁和callback依赖可信本机操作者保证单一已清点的profile/origin及所有transport/worker停写。本轮用实际隔离fixture绑定实际page、scope与锁，非任意设备或外部客户端停写证明。未完成正式产品transport及跨设备维护编排。
- 检查点保存失败的server marker标记为browser-checkpoint-pending/1，旧底层恢复门拒绝该marker；保存回调成功后才绑定canonical digest。未宣称物理断电时跨系统原子提交。浏览器release后响应丢失时浏览器fenced=false但server marker仍在，旧epoch离线编辑CAS拒绝，冷启动无法可信加载，禁止自动重试/解封，须人工重新核对；未实现此不确定状态自动续恢复，也未模拟真实掉电。
- 泛化受控checkpoint支持后续维护epoch；历史创建receipt按原intent epoch重新核验，校验各creation/edit epoch顺序非递减且早于当前维护epoch；新写入仍严格当代epoch。兼容旧首轮inspection入口，只读旧proof不授予新解封。已reserved/prepared但未发布的空号保留不回收；实际IDB已提交而registry尚未确认直接拒绝checkpoint，真实claimed generation同样拒绝（未发出外部执行）。拒绝状态下浏览器保持fenced，若尚未创建server marker须由可信操作者保持Runtime停止。

## 实际验收

所有专项使用新独立Chromium/SQLite/IndexedDB fixture，前序冻结实验未改动。初始成功专项33/33与中断20/20后扩展第二次维护和三种真实异常；最终五个fixture：
1. 成功42/42（27.366s）。实际独占browser lock贯穿server release；exclusive WorkspaceLease阻止其他Runtime启动；实际浏览器先解封而server marker仍存。新Runtime同namespace重开，原receipt确认，旧epoch1离线窗口和原reserved/prepared请求拒绝。真实Epoch2创建和编辑，N/CMD超过checkpoint floor，旧预约状态原样保留。再次实际维护epoch2→3，旧checkpoint在marker不存在或新marker不匹配时拒绝。Epoch3真实创建、原epoch2离线窗口拒绝。三代receipt在实际Runtime/Chrome重启后仍可验证；旧业务记录、文件和摘要不改写。
2. 确认丢失20/20（13.917s）。实际浏览器release提交后fixture丢失返回，server marker仍阻断Runtime；旧离线写入拒绝，冷启动无可信写图，自动重试拒绝。保留此独立fixture，不自动修复或声称双层fence均仍为true。
3. claimed 9/9（14.274s）。真实受控G及Registry durable claim，无模型或外部调用；checkpoint拒绝未结claim。
4. unconfirmed 9/9（13.202s）。真实IDB strict commit但未进行Registry ack；checkpoint拒绝未确认身份，不自动补发。
5. preserve-failure 11/11（14.450s）。独立保存回调失败，tagged pending marker及browser fence保持，旧底层allocator release拒绝，Runtime启动拒绝。
最终专项91/91，恢复inspection回归38/38、admission回归27/27、IDB回归41/41，合计197/197（不重复首轮53项）。最终Agent全套375 PASS/2 gated SKIP/0 FAIL（76.009s），Agent build、Web typecheck、隔离Web build PASS，五个专项SQLite integrity_check 15/15。无真实GPU/H3/Codex及外部模型推理。仍未在新browser checkpoint路径实际替换物理旧SQLite/IDB备份；N3c-2b1工具拦截物理替换测试，未绕过或重新尝试该操作。旧allocator/N2实际回滚回归及N3c-2a实际IDB故障和N3c-2b1旧候选/低floor反例仍是限定证据，不能等同新路径的整套灾难备份还原。未证明其他profile/device停写、掉电、物理备份独立性与正式维护transport；完整未证范围在N3c-3冻结及N4/N6切换说明明确保留，不能在缺floor或无法清点writer时开放生产恢复。

## 冻结与保护

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N3c-2b2/。
- N3c-2b2-source.patch SHA256 58f1ed30bc3863614e22cf72f0d80ca27db66f7bf62defd79e123e802fbaccb2；5路径reverse-check及scratch重建5/5。
- source-manifest.json SHA256 babb615c8c6a0e705aa207fc0f210f15b59a7ff80d632e731e00a6f98d783b85。
- evidence-manifest.json 170文件，SHA256 b17fa83a5788de693ba8e3284a37fc63334f684247fc8d74e6b736bb079effdc；冻结回读一致，含实际检查点/独立摘要/两轮结果、SQLite/IDB选定证据、失败保护与regression。
- final-success/evidence.json SHA256 f3d5847f13896cf423d49d8292bb39b48bb84e961898da93944f745e1300912d。
- 原I4c源码4045/4045，前序稳定证据3365/3365，既有零字节WAL缺失口径保持，无新增差异；生产3000/8190/17373仍监听，固定隔离候选3324/17474未监听。

## 下一步

N3c-3：完整N3关键正/负例、N2全套相关回归及累计源码/文档/证据冻结，验证阶段变更相互兼容；清点尚未证明的物理旧备份恢复、真实writer清点、维护adapter与实际transport等边界，不将其冒充通过。若发现阻断则最小整改，不修改生产。通过后进入N4正式API/MCP/Agent/Web产品接线；N5真实创作闭环及上下文对照、N6独立复核与切换。WAR-164 In Progress、WAR-159阻塞不变。
