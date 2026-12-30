# WAR-164 · N3c-1b — 整数内容 ZIP 导入导出

2026-11-28；N3c-1b scoped PASS，N3c-1 尚未收口。Eric/DCR kshell，ChatGPT直接实施；隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128。N3c-1a冻结源码5/5，初始reverse-check PASS。Graph/IDB4、Registry5保持不变。不提交、合并、部署，不调用真实GPU/H3/Codex。

## 契约和实现

复用 fflate 与 N3c-1a 的 typed copy draft：新增 integer-content-zip.ts，显式 canvas-lab-integer-content/1，ZIP 内 content.json 与 media/<index>.bin。仅局部类型索引，无源 namespace、持久身份、CMD、receipt、执行/授权或专业业务事实。导出使用当前有效普通创作内容及源 C 所属/引用的 M，收集对应 F 并验证实际字节、SHA256、MIME；不导出孤立 F。原 ST、专业 VW、G 执行计划不继承。导入新普通 C 和全部包内 N/L/IT/普通VW/CH/MSG/M/F；与目标同数字或同 SHA 的对象不自动合并，同一包内共享关系保留。包内不允许 raw workspace ID，仅显式局部 index；导入预检使用纯 synthetic graph 校验引用、所有权及循环，不构成真实 allocator 权威。正式创建仍经统一 Store create、Runtime allocation、严格 CAS、原子 IDB 与可信回读。导出前后核对当前图，导入/导出使用 Store busy 约束。UI 新增显式导入文件控件、导出按钮。

个人工具最小格式边界：stored-only ZIP，64MiB 总包、2MiB manifest、单媒体32MiB、最多1022对象；仅 content.json/media 数字索引路径；拒绝压缩方式、未知或重复条目、缺失/多余媒体、非法 MIME/SHA/关系、未知内容字段和专业/执行数据。不做旧 ZIP 自动转换；旧格式显式拒绝，若未来需旧数据重建需独立设计白名单。未增加通用恶意 ZIP 安全审计或 ZIP 兼容性承诺。相同 Workspace 复用 M/F 仍用1a复制操作；ZIP为便携内容重建，不是恢复备份或故事克隆。

## 现场验收

真实 Chromium、独立源/目标 Workspace 和 Backend、独立持久 Profile，实际 SQLite、IDB、文件下载及上传。真实 ST 源引用另一 C 的 M/F，目标预先分配同数字对象；包内共享媒体各一次，导入原子创建新 C 及10对象，目标旧记录不变，重映射分组、连线、主内容、普通 VW、Chat/Message；文字中类似N1/F1的字面内容不误替换。实际 PNG 解码，文件 SHA 核验、receipt 回读、源及目标关闭重开均通过；同包再次显式导入新身份，旧窗口导入被 CAS 拒绝。负例包括旧 ZIP、路径、压缩、篡改/缺少/多余媒体、原始 workspace ID、越界索引、生成计划、额外 provenance、未知嵌套字段、非法角色、循环、错误 primary owner、非法 MIME、重复 ZIP 条目。第二轮在隔离目标故意注入孤立 F5，双文件导入 F4/F5 发生实际 IDB ConstraintError，图与原记录不变、F4 回滚；仅实验注入项清理后再次显式导入，分配新 C5/F6/F7，旧失败数字不复用。故障注入不是产品入口或自动修复。

| 测试 | 结果 | 耗时 |
| --- | --- | --- |
| ZIP首轮 | 34/34 | 23.423s |
| ZIP最终 | 42/42 | 30.432s |
| 复制专项回归 | 30/30 | 32.676s |
| 媒体回归 | 31/31 | 28.939s |
| 普通页面回归 | 24/24 | 23.033s |
| 合计（不重复首轮） | 127/127 | — |

Web typecheck、隔离 Web build PASS；最终源/目标 SQLite integrity_check 7/7 ok；GPU/external均0。Agent源码未改，本轮未重跑Agent完整测试/构建、IDB/Store/Generation/专业视图全套，沿用前序冻结证据，不冒充本轮全量复验。媒体实际解码样本仅PNG，较大包/其他媒体类型未逐一实测；性能分项仍归1d。

## 冻结与保护

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N3c-1b/。
- N3c-1b-source.patch SHA256 6a2f4d1c20c3f51cdd47cb7f6bbc91dcc433227d47dcd895cd03d9b3c2fc67e2；5路径，reverse-check及scratch patch重建SHA 5/5。
- source-manifest.json SHA256 b71e78de9e7137590bf1ff6f0ba70c767d8b7d03ab9c42b0f074e9f9a6b7cc83。
- evidence-manifest.json 114文件 SHA256 e693a22459e85379b9c9d9100af4724fc731152b367e05343ba8e43e39f4c333，冻结回读一致。包含两轮ZIP、源/目标SQLite/IDB、报告与回归日志，不含浏览器缓存及构建目录。
- live-final/source-content.zip SHA256 eaf36f5ecba30b3ba0a185253760611ba40c237e177432f5ef0dda32a624e894；live-final/evidence.json SHA256 9c779cf4596b82d73763fbe0d37363016b26e78cb13ed61319154c51d1c15e1f。
- N3c-1a源码基线5/5；原I4c源码4045/4045、前序稳定保护2570/2570，既有零字节WAL缺失口径不变。一次保护检查工具调用被拦截，随后独立只读哈希校验成功。未发现新增差异。
- 生产3000/8190/17373监听，隔离固定候选3324/17474未监听。未部署生产。

## 下一步

N3c-1c：删除与 Undo。先核查 immutable creation、关系完整性、恢复操作与既有 IDB graph journal/CAS 契约；明确删除对象及关联引用策略、Undo恢复原身份而不重新分配、历史记录保留、并发拒绝和媒体保留/回收边界，最小实现后做真实浏览器与持久化回归。不改变旧生产数据。随后1d断线/WebDAV拒绝及性能验收。WAR-164保持In Progress，WAR-159阻塞不变。
