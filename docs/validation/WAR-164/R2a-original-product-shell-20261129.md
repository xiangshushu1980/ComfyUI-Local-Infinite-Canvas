# WAR-164 R2a 原产品外壳接线（限定验收）
日期：2026-11-29。R1 后直接实施；本阶段不是完整 R2 收口。
## 结果
- 从原 CanvasTopBar、CanvasSidePanel 提取共用展示层 CanvasTopBarSurface、CanvasSidePanelFrame、CanvasNodesTab，原入口仍复用这些组件；整数入口不挂载旧系统状态、旧资产 Store 或旧 Agent Bridge。
- 复用原 CanvasToolbar、CanvasZoomControls、Minimap、CanvasNode、ConnectionPath、NodeCreateMenu、CanvasNodeContextMenu。整数页新增可选 ui=product 展示，诊断默认入口保留，尚未切换正式候选默认路由。
- 原顶栏标题双击编辑、底部节点创建/删除/最近删除撤销、节点树、拖动、四角缩放、内容编辑、连线选择、上传、整画布导出、背景设置、平移/缩放、小地图、媒体预览、按 namespace/C 的 viewport 偏好均接整数 Store 或局部展示状态。原专业视图和 Agent Panel 已接到同一整数页，Director/资产/聊天操作收纳在侧栏，真实专业及 Agent 路径仍需定向验收。
- 保留不支持的完整 redo、自由卡、PoseAtlas、插件、清空等能力的显式缺口；侧栏选中导出暂不支持。多选、全量 Undo/Redo、原素材库完整语义、生成操作及原 UI 视觉等价未宣称完成。
## 证据
实施树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/web；未提交、未合并、未部署。R1 基线 integer-project.tsx 32685be141ee25b6b052f9f56d1e590db39090582fb8ccb039455511ac0344b4；integer-main.tsx a600129b0b11cffd76d166b25abb461eb252883cd1f9cb43fd7a64a478a99034。本阶段9个源/测试路径；原文件备份与修改后SHA见证据根。
证据根 ~/.local/share/canvas-lab-validation/WAR-164/R2a-product-shell/。
- 初次 typecheck 连接选择回调类型错误，修复后 npm run typecheck 和 npm run build（独立 outDir）均成功；build 1.67s，仍有现有 chunk 体积和动态 import 提示。日志 typecheck.log、typecheck-final.log、build.log。
- 新定向测试 tests/integer-product-original-shell-live.mjs；隔离 fresh Chrome profile、独立 workspace/SQLite/IDB、真实 IntegerDirectorRuntime + CanvasPublicationHost fixture Port；实际 15/15 PASS，15726ms。验证原 dock、诊断顶层不显示、树侧栏挂载、整数N1/N2分配、标题/拖动/内容/缩放持久化、刷新恢复、明确禁用未支持功能、无旧 Canvas writer/Asset Store/Agent Bridge 请求及旧 DB、无页面错误。测试未调用 GPU、H3 或真实 Codex。证据 live-1/evidence.json SHA256 4a7f460293cce406b30a3e237b2e9b658409d9fc9d9995d1b2f013a377eb5809，截图 live-1/canvas.png SHA256 7258d3418aa4b9c2105c4fde383e0705aee33fb38791050e68ad990cb1cfc0ed。截图已产生，但本轮未取得可视回读，不宣称视觉审阅。Fixture 是新工作区，不是正式 C1。
- 候选 canvas-lab-p05.service 与原 canvas-lab.target 均 active；3318 入口及17468健康200；未改服务或正式候选 C1 数据，未做实际正式 Port 连接验收。
## 下一步
R2b：针对 I4d 真实必要路径最小补齐原专业卡片、Agent 交互与原产品普通交互的实际缺口；评估多选等阻塞项，避免把短ID演变为整套产品重做。仅在完成后发布到隔离候选并以同一真实 C1 核对布局/专业引用/Agent连接与保存；不重建数据，不调用GPU/H3/真实Codex，不重复旧全矩阵。R3 最小实际验收通过才关闭 WAR-164 并解除 WAR-159 I4d。当前 R2a 限定 PASS，R2 尚未完成。
