# WAR-164 · N4a-1b3 — 正式整数编辑器 Port 与空 Workspace 最小闭环

2026-11-28 · scoped PASS / N4a-1b 限定收口，Ready for N4a-2。Eric DCR kshell，隔离工作树 war-164-p05-20261128，ChatGPT 直接实施；未提交、合并、部署或修改生产。

## 实现
复用既有 IntegerCanvasProject、Zustand Store、HTTP/SSE 和 CanvasPublicationHost。同一个 Runtime/SQLite allocator、浏览器 IDB、CAS 与真实独立读回确认，不建第二权威。新增正式 browser graph/port-write 路由及 nullable workspace 路由目标；旧公开 MCP 八工具和限定摘要契约不变。正式 integer-canvas.html 默认进入现有整数编辑器，旧诊断页保留显式 diagnostic launch 选项，两个历史测试的启动元数据相应标记。显式 initializeEmpty 启动参数仅在未存在整数 IDB 时初始化；不覆盖已有 DB、不回退旧存储。首个普通 C 无需预有 C 锚点。编辑器导航更新连接目标，真实 readback 同 Store 验证 receipt、CAS。此阶段仅允许创建空普通 C、单文本 N、标题 edit；媒体/复杂对象/专业/Agent/离线编辑未开放，其他普通操作归 N4a-2。正式 Port 已知 pending fence 禁写；不扩展异常恢复或人工解锁。

## 实测
- 最终新正式 Chrome/空 Workspace 16/16，9515ms：Revision 0/Epoch 1 空图、C1/CMD1、N1/CMD2、标题 CAS Revision 3、真实 DOM 短引用、导航 C1/列表、旧 revision 拒绝且图不变、Chrome + service 重启完整图一致、两个 published 命令、无 pending marker、无 page error。未注入 fixture port、无 legacy DB；只注入已存在可信 launch 元数据。
- 正式诊断写入回归 30/30，23376ms，实际双 tab、旧 MCP/HTTP、并发一成功一拒绝、旧媒体/回执与重启均通过；未重跑 lost-create/lost-edit（沿用已冻结前序结果）、旧读独立专项或全量 Agent/旧 Bun。
- 正式协议 78/78（HTTP/SSE/stdio MCP，8 工具）；Agent build、Web typecheck/build 通过，Web build 保留既有 chunk size/dynamic import warning；两次成功 fixture 的 registry/sequences/backend SQLite integrity/FK 6/6。无真实 GPU/H3/Codex。
- 首轮 Agent build 因 Zod unknown 推导 intent optional 类型错误，已显式传递修复；首轮 live launcher 未预建 canonical profile 目录，service 退出后测试清理等待卡住，只终止该测试进程并保留失败记录。第二轮新副本完整通过，不算首轮 PASS。失败轮临时 token 已清除，未改旧证据。
- 前序累计4147源码基线：4139未修改路径逐项一致、8个修改路径前版本用冻结 index/逐阶段 patch 真实重建验证，新增1测试；最终9路径增量反向检查及实际重建一致。原 I4c 源码4045/4045、稳定前序保护4247/4247，已知历史空 WAL 缺失仍单列，无新增差异。

## 冻结入口
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-1b3/。
- N4a-1b3-source.patch SHA256 dbb908025d9ffd352d2b21d40888d5b4f28fe9b05bfa76225fb831f7ff839f63
- source-manifest.json SHA256 60621e3871ec5d1b10bf3fcbf563e033f8628d582d9f722688104a389bf345f4
- evidence-manifest.json（26文件）SHA256 2c7f973e73a6371712ba671022dffce96311a20a2c989015cf1901004d777209
- live-r2/evidence.json、editor.png；write-regression/evidence.json；protocol.json；sqlite-check.json；protection-recheck.json。

## 下一步
N4a-2：解除正式 Port 的普通 Canvas 最小功能限制，复用已有 Store/图契约/Host，接通普通节点、位置/尺寸/内容、连线、复制/删除等实际需要功能；优先最少修改及必要 Chrome 验收。随后 N4a-3 媒体/生成，N4a-4 专业，N4a-5 Agent，N4b/c 与 N5/N6 短引用、默认上下文对照与最终收口。暂不扩展容灾、对账解锁、跨设备停写；不调用真实 GPU/H3/Codex 或改生产。实际应用启动器/全普通产品/专业与 Agent 上下文、最终切换未验。WAR-164 仍 In Progress，WAR-159 仍暂停。
