# WAR-164 · N3c-1a — 整数内容复制与共享媒体

2026-11-28；N3c-1a scoped PASS，N3c-1 尚未收口。Eric/DCR kshell，ChatGPT直接实施，隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128。N3b-3c3冻结基线13/13核验，初始reverse-check PASS。Graph/IDB4、Registry5均不变。不提交、合并、部署，不调用真实GPU/H3/Codex。

## 契约与实现

将N3c-1分为1a内容复制、1b显式ZIP导入导出与跨workspace内容重映射、1c删除/Undo、1d断线/WebDAV旧写拒绝与延迟测量/本阶段收口。此拆分仅为验收边界，不改变D2整体目标。1a新增 integer-copy.ts 纯draft转换，使用 currentRecords 而非不可变创建快照；按类型临时index重映射，不持久化双ID映射。Store copy_nodes 与 copy_canvas_content 经过既有统一UI/Agent action、CMD预约、严格CAS、原子IDB及可信回读。真实UI添加复制节点和复制画布内容两个操作；未接旧入口、剪贴板多选UI或正式transport。

选择节点时包含其IT、内部L、普通VW，选中组包含所有子孙；单独复制子节点时不携带未选中的父组，边界外连线不复制。布局偏移35。整体普通内容复制新C，保持当前创作布局，复制普通N/L/IT/VW/CH/MSG并重映射其引用；M/F为同workspace已发布共享对象，不重复分配或复制字节。数据字段白名单、嵌套未知内容拒绝、1022对象原子批次上限。明确选择不隐式克隆ST、专业VW、G执行计划、授权、外部回执和选择历史；Story源只能复制普通内容到新普通C。专业同对象VW复制继续走N3b-3c3既有操作。整体复制是内容复制，不是完整故事克隆；新G可由用户显式创建，不默默携带旧生成意图。

CanvasPublicationHost新增共享F验证，在prepare前读真实既有F（包含M间接引用），confirm时核对实际F SHA/bytes/MIME，复用已有IDB immutable read；新F仍在原子发布后验证。失败的预约保持未发布、不回收数字。故障发生在prepare之后的其他恢复路径仍按后续完整恢复门验收。

## 现场验收

初次Web typecheck有flatMap泛型推断错误，显式DraftLink类型后通过，首次源码/日志保留。最终Agent build、Web typecheck、隔离Web build通过。真实Chrome独立profile与loopback可信host；实际SQLite/IDB、实际DOM。首轮26/26（23.744s），在末尾故意破坏实验F，故该profile不作为干净输入。第二轮完整30/30（29.573s）：验证UI新N/IT共享实际M/F、图片真实解码、组子树新N/L/IT/VW、当前内容、原创建记录不变、过期窗口拒绝、非法/跨C身份拒绝、整画布复制CH/MSG、新C无ST/G、重开一致、损坏共享F拒绝且graph revision不变。第二轮使用原fixture输入恢复被故意破坏的实验F并核实SHA，随后新复制跳过失败预约ID；真实ST源普通内容复制到新普通C、原ST/VW不变。此直接IDB故障注入/恢复仅用于测试，非产品修复入口。最终fixture四SQLite integrity_check ok，GPU/external=0。

| 实际回归 | 结果 |
| --- | --- |
| 复制专项最终 | 30/30 |
| 媒体 | 31/31 |
| IDB | 41/41 |
| 普通页面 | 24/24 |
| Director专业视图 | 32/32 |
| 合计（不重复首轮） | 158/158 |

本子阶段未重跑完整Agent npm test、Store/Generation专项或旧Web Bun全套；沿用上一阶段基线，不宣称本轮全量复验。最终两次端到端样本：组子树复制1262ms、整画布内容复制3270ms（含实际UI/host读回及等待）；首轮1218ms/2125ms。未拆分分配/IDB/端到端计量或构成规模对照，非N3c-1性能验收。后续1d专门实测。

## 冻结及保护

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N3c-1a/。
- N3c-1a-source.patch SHA256 e4a0624a8bfa6eeb0fe92345d2d7913e19f00cdb6c07e4b63d03ce7d60c73f4b；5路径，reverse-check和scratch实际patch重建hash均5/5。
- source-manifest.json SHA256 80d79990896c23ea3f1006c5f9d35e457077a9a77eb299018fef785ebd5626bc。
- evidence-manifest.json 109文件 SHA256 55375bde1efb3a5d2810b76452a4e48b199ea1b669264b4d4b6f41dc5f580258，冻结回读一致；关键日志、SQLite、IndexedDB及测试证据，不包含全部浏览器cache或构建目录。
- 原I4c源码4045/4045、前序稳定保护2461/2461，旧零字节WAL缺失沿用既有口径。前阶段13/13源码以before及未改源码核验。
- 生产3000/8190/17373监听，隔离固定候选3324/17474未监听，正式environment文件0。未更改生产。

## 下一步

N3c-1b：基于本阶段typed remap，实现明确内容包ZIP导入导出，支持新workspace重分配C/N/L/IT/CH/MSG/普通VW及需导入的M/F，校验媒体SHA与关系，既有已验证M/F共享须明确归属；拒绝旧历史/授权/外部执行、恶意或未知包内容；新身份只通过现有预约，失败保持原源。旧格式导入的兼容范围需以N3a/D2契约核对，不启用旧自动迁移。随后1c删除/Undo、1d断线和实际延迟/WebDAV拒绝，完成后才判N3c-1 PASS。WAR-164保持In Progress，WAR-159阻塞不变。
