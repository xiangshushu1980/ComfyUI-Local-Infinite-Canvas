# WAR-164 · N4a-2 — 正式普通 Canvas 操作接线

2026-11-28 · scoped PASS / Ready for N4a-3。Eric DCR kshell，隔离工作树 war-164-p05-20261128，ChatGPT 直接执行。未提交、合并、部署或修改生产。

## 实现与范围
复用 N4a-1b3 的正式 IntegerCanvasProject/Store/HTTP/SSE/Runtime/IDB/Host、CAS、分配器及回执。解除普通节点、内容、位置/尺寸、连线、组关系、节点与整画布复制、删除及最新删除撤销的最小阶段 UI 限制。共享普通 graph create/edit 策略贯穿服务及浏览器 adapter；复用 makeProposal 在写入 marker 之前检查普通创建草稿与现有引用（仅计算不持久化的验证编号，不分配第二套身份）；真实 IDs 仍唯一来自 SQLite authority。重复连接在实际分配前拒绝。组控件复用原媒体组件的 groupOnly 模式，未接新媒体 bytes 或专业视图/生成/Agent。已知 pending fence 仍禁写，不扩展对账/容灾。原 8 个 MCP 工具不变。

## 验收
- 新真实 Chrome 专项最终 28/28，22218ms，fresh Workspace Rev0→18，C1/C2、N1–N8、L1/L2、七个 published CMD。真实 UI 文本节点创建、拖动、标题与正文、resize、两节点连接、N3 组及 N2 group 关系、N4 复制、删除保留原记录/同 ID 撤销、整 C2 复制重映射/删除/同 ID 撤销、返回 C1、浏览器与 service 重启图完全一致。重复边在 marker 前拒绝、generation 拒绝，最终无 pending marker、无 page error、无旧 DB 或 fixture Port。
- 首轮 13 项通过但测试等待错误的组菜单中文标签“分组”而超时；修正为实际“组”后新副本整轮通过。首轮失败 evidence 和截图保留，临时 token 已清除。
- 正式 HTTP/SSE/stdio MCP 协议 78/78，Agent build、Web typecheck/build PASS（既有 chunk 警告保留），SQLite registry/sequences/backend 3/3 integrity/FK。未重跑全量 Agent、旧诊断写入、异常恢复或旧 Bun 测试。
- 4148 前序源码基线：4142 未改路径逐项一致，6 改动前版本 SHA 一致；新增1测试，7路径增量 patch reverse-check 与独立实际重建一致。原 I4c 4045/4045、前序稳定证据4273/4273，已知历史空 WAL 缺失仍单列，无新增差异。
- 未调用真实 GPU、H3、Codex。此次实际 DOM 样本为文本与组；空图片/音视频节点接线共享相同普通契约，未逐一实测。媒体上传/共享资产/主内容切换、ZIP 导入、聊天/生成、专业、正式 Agent 和应用启动器仍待接线/验收。普通视图、混合内容复制、超大图/跨设备/异常解锁不在本轮实际验收。撤销仅当前 Workspace 最新删除，不是通用历史回滚。

## 冻结入口
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-2/
- N4a-2-source.patch SHA256 2c2a54b23262408a4620278e2123138185454058a9ce08acb2db18304924d6b6
- source-manifest.json SHA256 668f2fcfdfeac7c087becf608460e895c32eed0be02004413e1c9ddcefd29ad9
- evidence-manifest.json 28文件 SHA256 a66fdbf63e73183402543d0908483ecc579cd2180aa7b277044d3418c5eb8b39
- live-r2/evidence.json、editor.png；live-r1/evidence.json、failure.png；protocol.json；sqlite-check.json；protection-recheck.json。

## 下一步
N4a-3：复用已有媒体/内容/共享资产、CH/MSG/G 与生成计划/受控 dispatch 能力，接正式 Port，优先正常使用路径；不执行真实 GPU/H3/Codex，先受控验收。随后 N4a-4 专业、N4a-5 Agent、N4b/c 短引用与上下文精简、N5/N6。异常恢复不阻塞主线，WAR-164 仍 In Progress，WAR-159 仍暂停。
