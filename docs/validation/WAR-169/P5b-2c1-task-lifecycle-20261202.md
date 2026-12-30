# WAR-169 · P5b-2c1 任务生命周期核心验证（2026-12-02）

**限定 PASS**：隔离 CLI 浏览器运行中刷新恢复、明确任务取消、失败与显式重试、真实提交回执丢失后禁止重复提交。非 P5b-2c 全部收口。

## 基线与实现

继承 P5b-2b 1ceb45a；隔离工作树 war-169-v1-integration-20261202 提交 a889a1950832a1aab4e14a11158f248b464d4621，4 文件 98 增/43 删。继续官方 SDK、原 Gateway taskId 查询/取消接口；无宿主或 Gateway 修改。运行归属检查 projectId/nodeId/runId，局部互斥，同一节点的明确回执可查询恢复，未知提交禁止补发；任务进度读原服务状态，明确 failed/cancelled 后允许显式重试。保留先前结果附件；不自动恢复无回执任务。

## 实测

隔离证据目录 /home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202/evidence/P5b-2c1/；r1 exit0，21.88s。构建、类型检查、离线打包通过。复用真实 Gateway、独立 mock 4秒延迟及真实浏览器，5个 mock prompt，0浏览器错误，0真实模型/GPU。

- RESUME_PASS: task_cbd68e18-b642-472b-95b7-4207c734ccb4，提交后刷新，只查询原 taskId，完成并保存2483字节模拟MP4，未补发。
- CANCEL_PASS: task_519329a4-5e75-4324-b5d0-079a6821f189；运行中定向取消；原 Gateway 两组 queue delete/interrupt 均仅目标 prompt 9fb6b0db-1031-4a7d-b8ad-6b823738e844。重复取消底层调用来自原服务路径，未修改原 Gateway；尚不能证明真实 ComfyUI 并发时全局 interrupt 的安全语义。
- FAIL_PASS: task_eec13f54-fa95-46f2-ba41-b8ef74b7f327，真实 history error 注入，服务与画布均 failed，错误信息保留。
- RETRY_PASS: task_36a67837-ef7e-4905-bc14-2f99c472248d，新 runId/taskId，完成并保留旧附件。
- UNKNOWN_NO_RESUBMIT_PASS: task_a0f23c80-3bea-40c4-91c6-17c203270113；服务真实接收，浏览器丢弃响应；画布 unknown 无 taskId，刷新后禁用执行与取消，不自动补发；测试侧查证原任务完成。

项目 fZi2TTKjKcnQJFcXrhB7D，节点 canvas-lab-gateway:workflow-1796207103268-nitfm。完整回执、状态快照、取消请求、graph、日志与截图归档。最终包 SHA c691997e84f9865dd7000d80e5f1a4430c72175dc1b4a80f621d96770a0c20b9；证据清单 SHA 4d0f645b88a6ea5e59a9a786e9b3944e7042062380420cae5f5a9992d30720ae。

## 边界

报告写入前正式根与 I4e HEAD/status/diff SHA 一致，正式三服务 PID/状态不变，Gateway 原件和副本各1655文件SHA通过，隔离端口无残留。仅本地提交，未切换生产。当前为单项目单节点顺序验证；未证跨项目、复制/删除节点、并发提交/取消、任务回执持久化异常、附件写入失败、图片长请求恢复、真实实时预览。mock WebSocket 未连接，ffprobe 未安装于隔离环境，兼容转码跳过。未知任务没有自动关联回执能力，需保持锁定直到有可信核对路径，不能称为完整恢复。后续在隔离 mock 中验证并发与预览，保持原服务与 SDK 边界，不执行真实 GPU。若真实取消不能保证任务隔离，先明确限制而非直接上线。

## 下一停靠点

P5b-2c2：跨项目/节点归属和并发任务、取消隔离与预览/进度专项；必要时明确原 Gateway 契约缺口，随后继续自由工作流、多素材/下游消费及整体回归。P5b-3 资源租约另验，正式切换另授权。
