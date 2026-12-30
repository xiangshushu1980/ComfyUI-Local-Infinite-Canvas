# WAR-164 · N4a-4a — 正式 Story/Canvas 绑定、领域对象与专业投影

2026-11-28 · scoped PASS / Ready for N4a-4b；N4a-4 整体未收口。Eric DCR kshell，隔离工作树 war-164-p05-20261128，ChatGPT 直接实施；未提交、合并、部署或修改生产。

## 实现与分包
按 N4a-0 正式接线计划将 N4a-4 先分出可用的 Story 与视图基础，再接专业执行/SceneMap。复用原 IntegerDirectorRuntime、SQLite registry、CanvasPublicationHost、IDB、Store 及 IntegerDirectorViews；不创建第二权威。operator token 专用 Story provision API（真实 reserve/complete），正式 graph read 返回已 ready 的 ST/C 绑定；项目列表支持已注册 ST/C 初始化，短引用 URL 同时保存 ST 与 C、返回普通画布清除 ST；拒绝未匹配路由。普通浏览器没有 operator/owner token；owner 专用 scoped domain object API 接 list/current/read/create/commit，使用 runtime 现有类型、父版本与权限校验，不开放 Take 的通用创建/commit；通用 commit 仍由原领域限定为 entity/scene。Shot/Segment/Take 的专业版本路径归 N4a-4b。正式 browser Port 按绑定接专业 target 列表、主/副 VW、布局与隐藏/恢复；预检查目标归属和 graph CAS，拒绝跨 ST 的 VW，保护 Story canvas 不被普通删除；普通节点、媒体、聊天/受控生成仍保留。旧公开 8 MCP 工具未更改，新领域 HTTP facade 尚未注册 MCP；N4a-4b/5 完成专业操作与 Agent 接线后统一审计。

## 验收
- 新正式 Chrome 专项27/27，18823ms，真实 operator 创建两个 ST/C、浏览器初始化 Story C1/C2；owner HTTP 创建 E1/SC1/S1、E1 V1→V2 与读回，旧 parent 拒绝，浏览器不能冒用 owner/operator，owner 不能 provision。真实 VW1 主视图幂等、VW2 副本/拖动、隐藏/恢复、两视图同步读取 V2 而不写 graph、VW3 Keyframe 独立投影、跨故事拒绝且无 pending marker、ST2 target 隔离、普通 C3 导航清除 ST、重启图和专业内容一致。最终 graph rev9，无 fixture Port/旧DB/page error。Keyframe 是只读投影，不宣称已有真实渲染媒体。
- 媒体/工作台真实回归29/29，20713ms；正式既有协议回归78/78；Agent build、Web typecheck/build 通过；两副本 SQLite registry/sequences/backend/story domain 8/8 完整性及 FK 通过。未重跑所有普通 DOM、全 Agent、旧诊断及异常恢复。
- 4150 前序累计源码中4145未改路径逐项一致、5改动路径前版SHA一致、新增1测试；6路径增量实际重建及反向检查通过。原I4c 4045/4045、前序稳定证据4334/4334，历史空WAL缺失仍单列，无新增差异。无真实GPU/H3/Codex，不改生产。
- 专业 View 采用已存在只读业务投影及显式刷新，不另建大型编辑器；当前真实样本 E/SC/S，实体版本实际读写；未接 Plan/revision、Process/Task/Attempt、Gate/workflow/batch、camera/offline、Take review/choice/media、SceneMap 正式路由及 MCP 工具。这些仍是 N4a-4 剩余能力，不以本次 PASS 替代。Story创建暂为 operator API 而非普通浏览器直接 provisioning，已有绑定初始化是正式 UI。

## 冻结入口
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-4a/
- N4a-4a-source.patch SHA256 a34dfec67c472a96d495faa8db6951930ff60d55a637be6b03969501250498a8
- source-manifest.json SHA256 e038139dddae7dbb6706b015998c20a96659fc7a90285966f13c524dfe00b541
- evidence-manifest.json 35文件 SHA256 86e75ac4df6901a99d61b968a2262beb46387d91cfdc603307feb215f05ab774
- live-r1/evidence.json、editor.png；media-regression/evidence.json、source-content.zip；protocol.json、sqlite-check.json、protection-recheck.json。

## 下一步
N4a-4b：复用既有已验证专业 runtime、领域契约及冻结 CPU/受控证据，按 N4a-0 剩余专业 facade 分组接 Plan/revision、Process/Task/Attempt、Gate/workflow/batch、camera/offline、Take media/review/choice 与 SceneMap；区分 owner/operator/reviewer，不开启真实GPU/H3/Codex或外部发送，不重复领域实验；以必要正常路径正式 transport 验收后收口 N4a-4，再进入 N4a-5。WAR-164 In Progress，WAR-159 暂停。
