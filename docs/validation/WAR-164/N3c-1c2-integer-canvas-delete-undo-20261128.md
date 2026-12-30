# WAR-164 · N3c-1c2 — 普通画布删除与 Undo

2026-11-28；N3c-1c2 scoped PASS，N3c-1c限定收口，Ready for N3c-1d。Eric/DCR kshell，ChatGPT直接实施；隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128。N3c-1c1冻结源码5/5、初始reverse-check PASS。Graph/IDB4、Registry5不变，不提交/合并/部署，不调用真实GPU/H3/Codex。

## 契约与实现

沿用1c1不可变记录、严格CAS与最新删除Undo。GraphEdit生命周期增加显式delete_canvas，不以删除节点列表隐式表达C删除。普通C及所属有效普通内容从currentRecords投影移除，原始C/N/L/IT/普通VW/CH/MSG、创建CMD及历史回执均保留。所有M/F（即便当前无引用）均保留在workspace有效共享媒体池，原canvasId为归属溯源，不改写、不迁移、不重新分配、不清理文件。生命周期重放允许已有M/F的原C不在有效投影，但每批新建记录仍须属于当时有效C或同批新C，禁止把已删除C作为新建或编辑scope；原C不可重新bootstrap。历史creation inventory仍由Runtime验证，receipt重建不受影响；消费者C可以继续渲染、共享、复制和ZIP导出原M/F。保留媒体的标题修改也不得经已删除C的scope执行。暂不提供物理媒体清理或归属转移。

Host reserve/makeProposal/Store拒绝已删除C新建；Host directorTargets拒绝不存在的有效C；原有CAS拒绝删除前准备好的过期publication和其他窗口过期编辑。Graph层保护G及专业VW；Host层额外核查Runtime Story注册绑定，拒绝无专业VW的已绑定Story以及任何Story C删除，且对已注入的历史Story删除拒绝可信读取。纯graph无法独立判断外部Story绑定，必须经可信Host，正式transport归N4。实验过期prepare保持历史未确认状态，恢复/围栏最终归N3c-2；不自动取消或补发。

项目列表复用现有卡片增加带确认的删除操作；取消不变更。仅当当前Workspace最后一个revision为画布删除时提供“撤销画布删除”，恢复原C和精确有效内容，revision递增，跳转原C。删除后直接访问旧URL无编辑器，刷新/重开保持状态。后续任何提交使该删除不再可撤销，沿用1c1有限Undo口径，不是通用多级Undo/Redo。UI未提供Story预标记，尝试删除会被可信Host拒绝。普通G所属C及专业VW不可通过普通删除入口删除。此处媒体全部保留及列表确认是保守实施决策，不做清理或Story生命周期扩展。

## 实测

真实Chrome独立profile及实际SQLite/IDB/可信loopback Host。首轮8/9，已准备创建的提交实际上被拒绝（stale or mismatched graph reservation），测试错误匹配缺少该文案；仅调整测试断言，不改产品逻辑，原始失败记录保留。第二轮36/36（42.332s），包含取消确认、列表隐藏、普通C内容全部退出有效投影、M/F归属不变、消费者有效记录及文件字节不变、源/消费者旧receipt均通过、prepare后删除导致旧commit拒绝、第二窗口旧edit拒绝、reload后旧URL无编辑器、Agent/Host新建拒绝、原C不可bootstrap、M编辑scope拒绝、错误C和重复删除/Undo拒绝、directorTargets拒绝、重启后UI Undo恢复精确C及媒体、再次删除后消费者实际渲染及ZIP导出、继续共享及复制新C、新提交后旧Undo拒绝、带G普通C保护、无专业VW的真实Story C保护、空C删除与Undo。SQLite integrity_check 4/4 ok。未尝试生产、真实推理或外部执行。

| 测试 | 结果 |
| --- | --- |
| 整C删除/Undo最终 | 36/36 |
| 普通对象删除/Undo | 47/47 |
| 复制 | 30/30 |
| 媒体 | 31/31 |
| 页面 | 24/24 |
| Director专业视图 | 32/32 |
| 受控Generation | 47/47 |
| IDB | 41/41 |
| Store | 32/32 |
| ZIP | 42/42 |
| 合计（不重复首轮） | 362/362 |

Agent npm test 375 PASS、2 gated skip、0 fail（80.919s）；Agent build、Web typecheck、隔离Web build PASS。旧Web Bun全套未重跑。大规模删除历史性能及断线/WebDAV仍待1d；未证明完整维护恢复/正式transport，不将限定验收等同生产部署。

## 冻结及保护

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N3c-1c2/。
- N3c-1c2-source.patch SHA256 4c8e7a9c89679740e09677d5382e4e313d383e755bb648010dab7084f77cdb12；5路径，reverse-check及scratch重建SHA 5/5。
- source-manifest.json SHA256 eaa0171c30ddbd2f0af7eef1979cd0d903465c1187e011d0be4fe9fca599bf44。
- evidence-manifest.json 202文件 SHA256 d6bdd6869de15d6e192f8b315044fc45484b628dc6f732d31bf200e1652848fa；冻结回读一致。包括失败及最终专项、回归、SQLite/IDB及ZIP/截图，不包含全部缓存或构建目录。
- live-r2/evidence.json SHA256 ebb0c0a7157a2cebd7e85ac7d30b8417c79d49b96a7308acb590d2cad9fe5bd8。
- 原I4c源码4045/4045、前序稳定证据2878/2878，旧零字节WAL缺失口径不变；无新增差异。正式environment文件0，生产3000/8190/17373监听，固定隔离候选3324/17474未监听。

## 下一步

N3c-1c1/1c2限定通过，N3c-1c收口，N3c-1未完整收口。进入N3c-1d，核查旧WebDAV写路径对整数新格式明确拒绝、实际断线及失败路径、真实Chrome若干规模批次创建的分配/commit/端到端延迟及窗口竞争（不预设性能阈值），区分未绑定/断线/过期/维护围栏，禁止随机回退。完成后收口N3c-1，随后N3c-2完整停写/恢复与N3c-3回归冻结；N4正式接线。WAR-164保持In Progress、WAR-159阻塞不变。
