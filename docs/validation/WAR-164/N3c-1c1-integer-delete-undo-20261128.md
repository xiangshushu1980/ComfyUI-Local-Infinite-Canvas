# WAR-164 · N3c-1c1 — 普通创作对象删除与 Undo

2026-11-28；N3c-1c1 scoped PASS，N3c-1c 尚未完整收口。Eric/DCR kshell，ChatGPT直接实施；隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128。N3c-1b基线5/5及初始reverse-check PASS。Graph/IDB4、Registry5保持不变，不提交/合并/部署，不调用真实GPU/H3/Codex。

## 契约

沿用D2/N3a单一权威整数、不可变创建记录、原对象复原不是重新创建、CAS、媒体保守保留的要求。N3c-1c分为c1普通创作对象删除及Undo、c2普通画布删除及其Undo/共享媒体归属与保护边界，之后才完整验收c。此拆分是为避免把整C删除的媒体归属问题混入对象删除。

GraphEdit新增可选lifecycle，delete/undo均经同一严格CAS journal，revision仅前进，不申请新CMD或业务ID；原始记录与回执不变。无lifecycle历史沿用原验证路径，有lifecycle历史按revision逐批重放并校验当时有效关系；旧格式读取器不能处理新lifecycle事件，不允许接入旧writer，不宣称旧软件兼容。历史删除对象保留在creation inventory，用于receipt/identity验证，currentRecords为业务有效投影。普通N、L、IT、普通VW、CH、MSG支持typed删除；组包含子树，删除N时级联所属IT、L、普通VW，删除CH时级联MSG。删除IT解除primary；删除节点/IT时过滤MSG相关reference但保留消息文字。上述变化仅有效投影，Undo恢复精确原值。M/F不删除、不物理清理；G及有G关联的节点/祖先组保护拒绝；专业VW仍走现有hide，普通删除拒绝。GenerationHost和Store查询使用有效投影。新对象不能引用已删除对象，旧L删除后同端点新L有新身份。Undo仅同C且指定当前Workspace最新delete revision，无中间写入，避免撤销覆盖其他窗口；不是通用多级历史Undo/Redo。此最小策略及组级联为本轮实施选择，待用户反馈可调整。UI提供普通节点删除、撤销删除；其他typed对象删除经同一Agent/Store边界；整C删除、媒体回收、G生命周期及专业删除未实现，不声称生产可用。

## 实测

真实Chromium独立profile、SQLite/IDB和loopback可信host。首轮41/41（28.641s）；第二轮47/47（48.920s），验证节点/IT/L/VW级联删除、DOM消失、CH/MSG保留与引用过滤、跨C共享M/F、原记录/回执不变、错误scope与重复删除拒绝、真实重开后UI Undo原身份/原内容/媒体、组子树、过期第二窗口Undo和Delete、错误C Undo、新L新ID、历史Undo过期拒绝、直接IT/CH删除及Undo、G/专业VW/共享M/F保护、删除后新建引用拒绝与新N不复用、copy和ZIP仅有效内容、实际ST绑定与原专业视图保留、跨C共享图片恢复。最后SQLite integrity_check 4/4 ok。未调用真实推理。

| 实测项目 | 结果 |
| --- | --- |
| 删除/Undo最终专项 | 47/47 |
| 复制 | 30/30 |
| 媒体 | 31/31 |
| 普通页面 | 24/24 |
| Director专业视图 | 32/32 |
| 受控Generation | 47/47 |
| IDB | 41/41 |
| Store | 32/32 |
| ZIP | 42/42 |
| 合计（不重复首轮） | 326/326 |

并行ZIP首轮Vite临时端口45224冲突，在测试前退出0/0，原始日志保留；独立新profile复跑42/42。Agent npm test 375 PASS/2 gated skip/0 fail（88.167s）；Agent build、Web typecheck、隔离Web build均PASS。旧Web Bun全套未重跑。实际删除历史增长后的性能尚未量化，N3c-1d测量。当前只实现最新删除撤销，不冒充全编辑历史Undo。

## 冻结与保护

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N3c-1c1/。
- N3c-1c1-source.patch SHA256 644a3d3908663db91a5b30b57df87ee70eaa1bdcdc493d8fdc207fa3f1ad334c；5路径，reverse-check和scratch实际重建5/5。
- source-manifest.json SHA256 2b2e3b8d6f488b5462ed9ee3997a7e00db1b716aff3c67a7fe503d7f99ad80ca。
- evidence-manifest.json 194文件 SHA256 f052048c7dfe173753dd78b1eb550f36274a3442e7ba1660b3504f5049d3a7e9，冻结回读一致。包含原始失败及成功日志、SQLite/IDB、关键截图及ZIP等，不含全部缓存/构建。
- live-final/evidence.json SHA256 6060fc0f04fc920abd7c75689e4a9437da43558a87aa26b24b01e3438cb4a7ff。
- 原I4c源码4045/4045、前序稳定证据2684/2684，既有零字节WAL缺失口径不变。生产3000/8190/17373监听，固定隔离候选3324/17474未监听。

## 下一步

N3c-1c2：基于本轮journal实现普通画布删除/Undo；源C拥有但其他C仍使用的M/F必须保留且不破坏身份/归属及历史receipt；不允许普通入口删除Story绑定或带受保护G的C。明确列表隐藏、删除后写入拒绝、有效C恢复、双窗口CAS与共享媒体跨C实测。必要时通过最小扩展而非改动持久身份，继续保留不可变文件和记录。整C功能未实施前不判N3c-1c PASS。随后N3c-1d断线、WebDAV旧写拒绝和真实延迟，WAR-164保持In Progress、WAR-159阻塞不变。
