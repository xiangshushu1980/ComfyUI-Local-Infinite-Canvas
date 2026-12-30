# WAR-171 E4b — 模型可选、运行后端互斥（用户澄清）
用户明确：图片依旧使用 ComfyUI；H3 视频可以选择 ComfyUI 或 Tela。两个后端可同时注册/配置，不同时运行。此决定覆盖 E4a 的 host 配置互斥与 Tela-only 目录，以及 D1 增补中只在显式需要时手工启用 ComfyUI 的理解。不得将运行互斥误作功能或目录互斥。
## 最小实现
- 合并原生目录，图片保留 Qwen ComfyUI，视频保留 H3 ComfyUI 与 Tela H3 Ref2VA，稳定 model/workflow ID 分流；线上渠道保持。目录读取不得因为冷停 ComfyUI 而唤醒服务；区分已登记、待启动资源核验、实际缺资源，提交前核查。
- 用户选择模型仅改变参数；点击生成才进入统一 Canvas 本地任务准入槽，已有任务/外部 Hive GPU 占用时拒绝新任务，不新增 Canvas 队列。ComfyUI 现有原生队列和任务恢复保持。
- Hive gpu:0 是唯一机器资源权威。受控启停前确认原后端任务终态、队列和实际进程/GPU；不能同时运行，不能强停他人的任务。两后端按需启动，不默认开机启动 ComfyUI，不复活 Gateway；不做静默失败切换。先沿用 E4a 单任务停启；热缓存跨任务复用后续验证，不作为此修复前置。
- 已查实 ComfyUI 当前 createRealWorkflowConfig 的 instance/receiptRunId 与具体 systemd InvocationID、监听 PID 绑定，重启后旧回执不可用；需复用已通过的 CPU receipt 验证流程自动生成新实例回执（证据 P5e-NG4-native-real-20261203/cpu/cpu-receipt.mts、reconcile-cpu.mts），复用现有 journal/provider，不假冒旧授权。避免切换期间竞争和未对账任务遗失；资源租约取得和移交须清楚，不重复占用同一 gpu:0。
- 顶部共享显示一个后端（空闲无运行后端时显示本地/空闲）、任务状态、实际显存；ComfyUI 活动时显示原生队列，Tela 活动时显示生成中；Hive 状态 tooltip，不新增后端开关或管理面板。
## 验收
合并目录与旧节点兼容；真实 ComfyUI 生图 -> Tela 视频 -> ComfyUI H3（必要时再次生图）切换，每次无双开、真实 Hive 授权/回收、结果回填及顶部状态；忙时拒绝，不影响 WAR-170、线上模型及既有成品。验证服务重启后的回执及失败停止逻辑。
当前检查：HEAD 8b1e620，Canvas active，ComfyUI/Tela inactive，Hive 无占用。已部署版本仍为 Tela-only，上一轮10秒视频验收有效，但尚未实施或部署本纠正。此文档先记录用户澄清。

## 顶部状态栏用户修订（已实施前端）
只一排：连接图标（只有实际连接的 ComfyUI 或 Tela，未连接全部隐藏，不显示后端文字）/统一运行数和等待数/4090全局显存。Tela 活动任务1/0，空闲0/0；ComfyUI使用实际队列，Canvas准备阶段计一次，已入队不重复计数。Hive外部占用不冒充生成任务；Tooltip保留详细信息，未知或过期不冒充实时0。用 Workflow、Film SVG 区分两个后端，保留原队列与显存图标。前端单独发布，无服务重启、无GPU测试：6项测试通过、Vite构建成功、真实空闲浏览器0/0 0.0/24G且无连接图标，模拟Tela和Comfy连接及计数浏览器均PASS。E4b后端双模型目录与自动切换仍待实施；当前正式host仍Tela-only。

## E4b 双目录正式接线及模型选择验收
- 主线正式配置工作流目录修正到当前开发工作树的 registry；旧 integration worktree 缺 nativeGeneration 发布标记。合并目录 image-qwen21:t2i (Qwen Image 2.1 · ComfyUI)、h3-fast-v1 (H3 PDD8 · ComfyUI)、tela-h3-ref2va (Tela H3 Ref2VA)，冷停也可选择，按需启动后实际核验资源；模型选择器渠道标记/图标修正。
- 统一 ModelTasks 准入槽，Comfy 启动/回执/正式任务与 Tela 互斥；Comfy 按需 systemd 启动（Hive 启动租约，后续原 gate 领取执行租约），使用已有 journal 和原 CPU 回执流程。ComfyUI 当前版本 0.47.0，4ff9e843；对比 v0.46.2 三个变化源码，server.py CSS，main.py 缺目录容错，model_management.py 显存清理，执行/回执相关文件未变。精确指纹支持两个版本，不跳过验证。当前真实实例验证通过，CPU receipt 8649e835-6e6c-418e-8e7a-653dc02d5bad 已写正式配置。ComfyUI 空闲保留运行及缓存，选 Tela 时在租约下确认队列空、停止并确认 GPU 清理才启动 Tela；Tela 当前仍单任务退出。Comfy 自启仍禁用。
- 15 项服务端测试（含双后端目录/Comfy准备期间Tela拒绝）PASS；Vite build PASS。正式浏览器验收画布 WAR171-E4B-SWITCH-R2 实际下拉框仅两本地视频模型，Comfy H3 切换选择成功，Qwen Image 2.1 实际生成 512x512/8step，任务 ca3c4e6b-0d20-43fa-9fe6-638a1b92196f，素材 comfy-2d9409b7475290dfd504a580a6e05ab416169f438b59d3ff 回填成功，浏览器操作约40秒（含CPU回执），Hive租约释放。真实Comfy从停止启动已观察到；首轮因版本校验拒绝，修复后通过。Tela已在E4a真实直出。当前 E4b 双目录和生图通过；完整 Comfy生图→Tela视频→Comfy视频连续真实切换与H3 Comfy真实视频验收未做，保留为待验，不宣称通过。
- 证据 /home/sean/projects/tela-lab/WAR-171/v0.4.4/evidence/E4b-selectable-20261205/ ，browser-models-r2.log、qwen-submission.json、qwen-completed.json、视频选择及回填截图。正式访问 http://canvas.localhost/canvas/WAR171-E4B-SWITCH-R2 。未改 WAR-170 业务。
