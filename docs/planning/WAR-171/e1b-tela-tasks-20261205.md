# WAR-171 E1b — ModelTasks 限定 PASS
基线 2302f9a（含 WAR-170 R2）；本次只修改 models/tasks.ts、新增 tela-tasks.ts 与 tela-tasks.test.ts。
- 独立 TelaRun 冻结参数、引用顺序与内容 SHA、配方、身份；任务保存后执行。客户端不能指定路径/CLI；此阶段仅 1024x576、24fps、Auto、INT8/INT4 TE、LightX2V、48–362 直出/48–481 窗口参数边界，不意味着所有帧数已实测。其他分辨率、额外 LoRA/显存预算暂不开放。
- ModelTasks 注入执行器，复用任务查询/进度/结果/暂停/恢复；原任务参数冲突拒绝；原执行回执绑定身份和输出 SHA，恢复只对账不重跑；缺回执时即使文件存在仍暂停。ffprobe 核验实际视频尺寸、帧数、24fps 和音轨，browserVideo/FsStorage 确定性素材交付。
- 测试 node --import tsx --test src/models/tela-tasks.test.ts src/models/tela-protocol.test.ts src/models/local-workflow-progress.test.ts：6 pass / 0 fail（含 CPU ffmpeg 音视频 fixture 与 mock driver，不是真实推理）。全 server tsc 仍有未修改 src/server/models.ts:153 TS2769 HeadersInit 错误；本次文件无 tsc 诊断。
- 未注册生产 driver/HTTP 入口；E2 负责 Hive 执行权、互斥启停、真实进程终态与取消；当前取消仅 waiting-only，不宣称已中止 GPU。无真实 GPU、无服务重启；未修改 WAR-170。
- D1 新增互斥增补文档。E2 后才开放真实任务，E3 接 UI，E4 真实推理及主观质量。
