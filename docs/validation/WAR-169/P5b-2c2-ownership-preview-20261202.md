# WAR-169 · P5b-2c2 跨项目/节点归属、并发与预览（2026-12-02）

**限定 PASS**：官方 CLI 实际浏览器、原 Gateway 与隔离 WebSocket mock 完成跨项目恢复、排队取消隔离、复制节点归属保护、运行中删除不回写、视频预览与步数显示。非生产并发取消/真实模型验收。

## 实现及来源

继承 a889a1950832a1aab4e14a11158f248b464d4621，隔离 v1 提交 7e2a965c76bde242ee6892a719e15dc94d5938b4，2 文件 39 增/15 删。execution.ts 的视频轮询显示原服务 steps，按任务回执 prompt_id 构造唯一允许的同源预览路径，读取图片 Blob 并再次核对归属；不持久化临时预览。取消/完成清除预览，组件回收 object URL。owner 额外校验已保存 taskId。复制节点的原回执保留但明确标示外来归属，禁止执行、查询、取消及显示原结果。暂不提供复制后重置配置功能。宿主与原 Gateway 不改。
Mock 新建 ownership-fixture.mjs，复用原 mock、catalog 和冻结输入，使用 v1 已有 Next 编译依赖 ws（无安装）增加独立 WebSocket upgrade，每400ms按模拟 run.clientId/promptId 发送 progress_state 和 kj_preview_override，运行延迟10000ms，预览为冻结 ref-a.png，不模拟真实采样质量。原 Gateway preview-hub 正常处理并经实际 HTTP /api/previews/:promptId 返回。

## 真实浏览器验收

隔离目录 /home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202/evidence/P5b-2c2/。
命令 ./run-v1-browser-isolated.sh node /tmp/lab/real-workflow-mock/v1-ownership-harness.mjs r1；exit0，32.25s；typecheck/build/离线包通过。3次视频 POST、2次实际 mock prompt（排队任务未提交 Comfy），96条 WS 事件（两个 prompt/client）、19次预览 HTTP GET、0浏览器 pageerror。0真实模型/GPU。
- PREVIEW_PASS: A 项目 7Dit_iC1vdA23ptmynmG5，task_cf6b1e36-426c-4e52-bd99-caa0b4a78146。实际浏览器预览解码，ref-a.png SHA b00e99d72db618cb54b36bff8c37ec6b5ee9755066a0fc1b0ad68b7f06d51006，显示真实 Gateway steps。
- QUEUED_CANCEL_OTHER_PROJECT_PASS: A运行时新建 B 项目 QP4w4eub2aMdGhVeWTJ0P，task_1f1c08a3-12a1-4992-b441-52c984033836 经实际 Gateway 确认为 queued；只取消 B，B终态 cancelled，mock queue/interrupt 请求 0，A未取消/失败。验证的是并发存在的运行与排队任务，并非多 GPU 同时推理。
- CROSS_PROJECT_RESUME_PASS: 返回A，查询原 taskId/runId 289d6133-2853-4937-8aa1-f6f40f9a943d，保存预制2483字节 MP4，SHA 2227c68f6499a5c58f0f79744dc65fa30fa0b74104fed1ea0360666f6516547e；B保持 cancelled。
- COPY_FOREIGN_BLOCK_PASS: A 新任务 task_e2357185-2eac-4210-800a-31b7babb6922；使用宿主 Ctrl+C/V 复制，copy 6hXtjLVmaeAe9Tnvx3Bfu 带原 nodeId/runId，UI 外来归属提示且无法执行/恢复/取消。
- DELETE_NO_WRITEBACK_PASS: 真实删除 copy 与 A 原节点；测试侧只查询已提交任务完成，A项目磁盘 nodes=[]，没有重新创建或结果回写。删除节点不代表取消服务任务。
- 最后 mock 关闭 WebSocket 时 Gateway 输出两条断开警告；先前事件、HTTP预览和解码通过。ffprobe 缺失的原隔离限制仍在。最终源码仅去掉打包后发现的行尾空格，不改变运行逻辑。
- 包 SHA d74b0679bd22790f586ca463e97f2286ec1ab2514da979c59caf653a96434845；证据清单 SHA bad4cb83475127197d52e6abcb9a55eb49f0aeb2ab3b5223d57d59fe486461f1。完整浏览器快照、截图、原 graph、请求和 WS 事件归档。

## 取消契约及生产边界

只读核查 Eric /home/sean/projects/ComfyUI/server.py（HEAD 10cdd12609eb17e8a90f2a2dd811b1c82f6107e7），/interrupt 有 prompt_id 时检查目标是否为当前运行任务，无匹配跳过；无 ID 时全局中断。原 Gateway comfy-client.cancel(promptId) 同时队列删除与带 prompt_id 的 interrupt；P5b-2c1 重复底层取消调用保留。这个本地版本具备定向检查，不代表 Hive 远程每个部署版本或并发竞争窗口都已验证。排队取消在 Gateway 任务 store 本地完成，不调用 Comfy。实际生产启用取消前在 P5b-3 逐部署核对能力及租约隔离，未知/旧接口不开放运行中取消。
复制节点只做保护，尚未实现“仅复制配置后创建新任务”；删除运行中节点服务任务继续存在，避免误认为取消。未证多标签页并发同节点、撤销/重做与附件异步提交竞态、跨项目同时采样、真实实时进度/preview、图片长请求中断恢复、自由视频、真实资源租约。当前未知提交继续锁定，不自动补发；无需扩大宿主改造。

## 保护与接续

报告写入前正式根/I4e HEAD/status/diff 一致，三正式服务状态/PID/启动时间不变，原 Gateway 与副本各1655/1655 SHA 一致，隔离端口无残留。未安装依赖、未启动生产、未推理、未 push。
下一停靠点 **P5b-2d1 自由工作流执行与多素材 UI**：实际浏览器导入/绑定/执行自由 image/video，最新来源版本门，补 Qwen 四模式/H3 首尾帧与多媒体素材顺序等，逐步验收下游原生素材消费、多结果/复制配置体验及综合回归。保留上述限制，P5b-3 资源租约及真实取消边界单独验收，不执行真实模型/GPU，正式切换另授权。
