# WAR-171 D1 — Tela 正式视频后端接入（冻结）
2026-12-05 用户确认 Q1=C、Q2=C、Q3=C、Q4=C、Q5=C、Q6=C。
依据：Linear WAR-171 T1–T9、docs/study/tela-h3-*、tela-model-storage-20261205.md、运行 worktree war-159-i4e-v1-20261204 HEAD d1d28ea、Tela v0.4.4 cli.md、T6 原始请求响应和日志。

## 冻结设计
1. 按需启动 loopback HTTP serve，同启动配置连续生成保持热缓存；配置变化按需重启。服务/进程由本地宿主管理，不开放远程端口。无额外空闲计时器。
2. 原生视频节点模型目录增加 Tela H3 Ref2VA，保留 ComfyUI/线上模型；复用有序参考图（最多9张）、H3六段 prompt、素材 ID、seed、24fps、音频生成、分辨率/时长。基础配方 INT8 DiT + LightX2V 8-step + INT8 TE，INT4 TE 为已验证候选；高级参数含 VRAM、LoRA 有序名称/权重。仅暴露实际支持且验收的参数，启动级参数改变时重启；不把任意 CLI 参数交给客户端。模型仍从 /home/sean/projects/tela/models 及中心模型目录读取。额外 LoRA 组合、其他分辨率、显式预算须验证，不冒称已支持。
3. 默认完整序列 243f/10.125s、1024x576、Auto VRAM；显式可选固定窗口243f、overlap39f、blend auto（T6 pin）、rope local。已验证直接 362f/15.083s 与固定窗口481f/20.042s；447f/18.625s待测。不得静默切换模式；检测自动回退并明确报告。窗口质量未验，不作为默认。
4. GPU: Hive gpu:0 独占租约覆盖卸载、启动、推理与终态确认。同行后端热缓存，跨后端优先原生 /free 并实测是否充分，否则停止空闲服务。未确认队列/进程终态不得释放资源或切换。空闲缓存持有与执行租约分离，但所有本地执行入口须通过统一切换检查；不得让闲置 Tela 阻塞 Hive 其他合法使用者。ComfyUI 现有 provider/CPU receipt 绑定实例，进程变化须重新获得合法回执，不绕过验证。无并行 GPU 推理。
5. ModelTasks 与画布现有 task binding、进度环、结果回填复用。Tela POST /render 同步 JSON；真实日志 window_step/step 提取采样进度，不伪造阶段百分比。输出以实际 path/尺寸/帧数/媒体检查为准，走现有 browserVideo/FsStorage 与 result.applied。任务取消需确认受控进程真正退出并释放 GPU；HTTP abort 不等于取消。未证明原生 cancel API。持久化冻结请求及运行身份，恢复优先对账现有产物/进程，不盲目重跑。
6. AI Director 统一视频生成工具及模型目录能力定义，不直接操作 HTTP、文件路径、GPU 或 LoRA CLI。首版不改 WAR-170 专业 Agent 业务；本地适配为唯一执行入口。保留 Call Script 线上协议和 Plugin SDK；不复活旧 Gateway。当前 LocalWorkflowExecutor 深度绑定 Comfy graph/prompt/history，保持原实现，增加薄 Tela 执行分支与共享任务管理，而非伪造 graph。

## 实施及验收
E1: 独立 Tela 协议/配置/进度/结果契约与 mock，继而接入 ModelTasks 持久化、恢复与交付。
E2: Hive 双向切换与回执，实测 free/取消、失败恢复。未完成 E2 不开放真实 Tela 入口。
E3: 原生视频模型目录、参数、引用、状态、取消、回填；保护现有工作流及线上模型。
E4: 真实热运行/10s直出/固定窗口/多图、Comfy→Tela→Comfy 与人工体验；长片质量单列。
不新建通用架构、不启动旧 Gateway、不破坏 WAR-170。开发按独立可审阅提交；正式服务切换以前完成测试。未证的能力不标记 PASS。
