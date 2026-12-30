# M5 · 轻量专业画布标签
日期 2026-12-12；用户批准下一步 M5。
## 结果
候选实现、真实隔离 Chromium 验收 PASS。独立维护树 /home/sean/projects/canvas-lab-worktrees/war-187-maintenance-20261212，2b1917b → 22030990c49b798426b0c9c6c4931c8e74389226，6 文件（4 前端源码、2 文档），本地提交未推送、clean。diff --cached --check 通过，本次提交禁用 hooks。
## U01/U02
- 复用 useAgentChatStore 已加载的 threads，useProfessionalProjectIds 根据 managedRole 一次遍历得到 projectId Set，useMemo 随会话数组更新；画布库、首页最近画布共用 CanvasProjectCard。含托管专业会话的卡片显示「专业」文本小标签、indigo 浅深主题色，非交互元素；不新建 Space、画布类型、会话属性、API、存储或轮询。
- 普通画布及 M2c 脱离管理关系的审阅快照不标记。标签表示当前已加载归档含专业会话，不是实时运行状态，不作为删除/任务保护依据。若尚未载入或载入失败，不假定没有专业会话；现有存储错误提示仍适用。跨窗口不增加同步机制，刷新重新确认；同窗口原生 refreshManagedChat 等更新会反映。未测海量会话性能，不承诺跨窗口即时同步。
- U02 历史 UI TODO 无本轮真实新缺陷，未扩范围。
## 验收
evidence/m5-20261212：
- Modern Web Guidance 实际 search/retrieve accessibility,color 成功，文字标记不单靠颜色，测量对比度。
- browser-probe.log：真实隔离候选 Vite+FsStorage+Chromium；2 专业/1 普通、长标题，首次 CDP Network 仅1次现有 GET /api/storage/chats，无逐卡查询；light 8.9886:1，dark 10.7347:1，360px 长标题截断且标签可见、无页面横向溢出。原生 copyCanvasProject 审阅快照不标记；刷新正确；同窗口现有 store 移除 fixture 再 refreshManagedChat 读回正确。共用删除按钮打开原对话框，未实际删除。首页最近3张标记一致。首次探针 Resource Timing 0 非可靠请求计数，修正为 CDP 网络事件，原失败日志保留。
- workbench-tsc.log：22 个既有诊断，4 修改源码无诊断；不宣称全量类型通过。
- SHA256SUMS 4a2f458357af13ff27323069b81db9374874cd4301a0ac73c3cc9e38146b0404；browser-probe.log f916211524f877cef018f14966d16ccbc2f576876fb52d9846840472c988aca7；workbench-tsc.log 8a240af5d77681b2d1ad318f666b11a675216214eda92db9632a4bf77b51514c。
## 边界及下一步
本轮开始正式 Web/SIWC PID426/427（相较 M4 现场已变化，非本轮启动），结束不变，active/NRestarts0；health HTTP200 protocol12 clients0。正式路径不变；无正式写入、部署、重启、GPU、模型调用。下一 M6 综合回归、Astra 定向独审、发布门、回滚方案与实际使用验收，待用户确认；正式部署仍需独立批准。真实订阅/多窗口及发行构建、现行项目设置 v3 尚未应用等未证项继续保留。
