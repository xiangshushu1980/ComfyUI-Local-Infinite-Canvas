# WAR-164 · N4a-3 — 正式媒体、聊天工作台、受控生成及 ZIP

2026-11-28 · scoped PASS / Ready for N4a-4。Eric DCR kshell，隔离工作树 war-164-p05-20261128，ChatGPT 直接执行；未提交、合并、部署或修改生产。

## 实现
复用现有普通 Port、Store、IntegerMediaControls、IntegerChatGeneration、内容 ZIP 与 CanvasPublicationHost；共享普通策略扩至 M/F/IT、CH/MSG、G 受控计划，仍拒绝专业 view 和非受控 generation。文件字节只在请求浏览器临时持有，不经过本机服务 HTTP/SSE 双向复制：浏览器预核 SHA/长度，服务对草稿/引用/媒体元数据限额预检，使用原 authority reserve/prepare/publish，浏览器以同 intent 精确匹配临时字节批次、原子 IDB 提交并校验 SHA，Host 真实独立读回确认后标记发布。无新身份或存储权威；沿用单文件32MiB、总媒体64MiB限制，metadata HTTP/SSE限8MiB，未扩大恢复范围。正式 generation status/dispatch 复用 CanvasGenerationHost 和 Registry 的 durable claim/complete，受控 adapter 仅对固定输入作 SHA 证明，不生成素材、不调用模型、不外部派发。旧公开8个 MCP 工具未变；普通回归中原受控计划拒绝测试改为外部模式拒绝（本阶段受控计划已开放）。

## 实测
- 新正式 Chrome 专项29/29，21943ms，从空Workspace Rev0→12，C1–C3、N1–N7、F1–F8，11 published CMD。两PNG实际像素/Blob渲染与精确SHA，追加内容不分配N，IT2主内容切换，WAV与WebM真实文件持久化，跨C共享M/F只分配N/IT；CH1/MSG1引用N1、G1计划无自动claim、旧rev拒绝、查询、实际受控claim/complete、重复请求同回执、图不变。ZIP真实下载/导入四份媒体及聊天，重新分配ID与重映射引用，不复制G计划；重启完整图/回执/媒体相等，实际CH/MSG和G已完成状态恢复。无fixture Port、旧DB、pending marker、page error。
- 正式普通 Chrome 回归28/28，22525ms，外部生成仍拒绝；正式协议78/78；Agent build/Web typecheck/build PASS，原chunk/dynamic import warning保留；两个新副本SQLite registry/sequences/backend 6/6 integrity/FK。
- 4149前序源码基线：4144未改路径一致、5改动路径原版SHA一致、新增1测试，6路径增量重建/反向检查通过。原I4c 4045/4045、前序稳定证据4301/4301，已知历史空WAL缺失仍单列，无新增差异。
- 本阶段媒体实测为小型图片/WAV/WebM文件，音视频只验证持久化与节点类型，未逐帧/试听或压力测试；既有大文件限额和5秒单RPC时限未专项实测。未重跑全量Agent、旧诊断、异常恢复；未调用真实GPU/H3/Codex。受控完成不是实际生成Take；真实生成、正式Agent、专业视图与应用启动器待后续。无生产修改。

## 冻结入口
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-3/
- N4a-3-source.patch SHA256 22d9fc7b7d59366f3b74b63c2bb45dbe86b8c6050ebe690f705eede2b6457002
- source-manifest.json SHA256 93c0a7c490f02590f74f61a278fb00ccb78605f4045b38f9b3bbc0ad0618ec5e
- evidence-manifest.json 33文件 SHA256 9a6bf552893f4b2e15828bbf51c905a6d1d789fe93e0319c31dd7b374b7d3c82
- live-r1/evidence.json、editor.png、source-content.zip；tone.wav、clip.webm；ordinary-regression/evidence.json；protocol.json；sqlite-check.json；protection-recheck.json。

## 下一步
N4a-4：正式 Director 专业视图、Story/Canvas 路由和专业领域读写/执行接线，复用已冻结专业能力和受控样本，不调用真实GPU/H3/Codex，不重复已完成领域实验、不改生产。随后N4a-5 Agent、N4b/c短引用及上下文、N5/N6。WAR-164仍In Progress，WAR-159仍暂停。
