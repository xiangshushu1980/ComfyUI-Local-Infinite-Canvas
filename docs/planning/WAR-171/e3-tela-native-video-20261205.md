# WAR-171 E3 — 原生视频入口代码限定 PASS
基线 9a1faa6。新增 tela-catalog.ts、协议/HTTP测试；原生模型目录 ID tela-h3-ref2va、revision tela-v0.4.4-ref2va-v1，沿用现有原生视频节点、动态参数、六段提示词、参考图连接、原任务进度及回填机制。没有新的专用节点或 Gateway。
显式 host options.tela 与 localWorkflows 互斥，Tela 模式目录仅注册 Tela；在线渠道不变。正式 host 未切换，仍运行原 Comfy 模式；E4 使用真实 driver 连接正式运行入口并人工验收。Comfy 模式保持原有生图/生视频功能，切至 Tela 模式不并行启动 Comfy。
参数：1024x576、24fps、INT8 DiT、LightX2V 8-step、Auto预算、生成音频，1–9张有序参考图（生产 driver 参考图固定0.34MP，源于 T4 多图配方，迁移环境需真实验收）。124/192/243/260/294/362帧直出；481帧243/39固定窗口；默认243直出，INT8/INT4 TE 可选。额外LoRA、显式VRAM、其他分辨率、更多帧数及447帧待验，不开放未证参数。组合不是全部交叉实测。服务端拒绝越界、错模式、未知字段、版本错误、错误提示词/引用类型。
复用 /api/models/local-workflow/catalog 与 /task；新增 Tela request 转换、admission:false 和原有ModelTasks身份/恢复。复用节点任务绑定，支持 tela-<48hex> 原生素材结果、原有资产登记与 result.applied；前端 Tela 停止调用服务端取消并查询终态，Comfy 保留停止等待。未重新实现进度环；状态栏仍为原 Comfy 状态栏，Tela 专属服务状态与显存显示待 E4。
实际测试：server node --import tsx --test tela-catalog.test.ts tela-lifecycle.test.ts tela-tasks.test.ts tela-protocol.test.ts local-workflow-progress.test.ts（src/models下），12 PASS/0 FAIL，含真实隔离HTTP host、CPU音视频 fixture、素材GET、重复提交、拒绝错误版本、取消回执；workbench tests/native-workflow-values.test.ts 3 PASS/0 FAIL。全 server tsc 仍有未改 src/server/models.ts:153 TS2769，新增文件无诊断。查阅 modern-web-guidance js，沿用现有 AbortSignal.any/timeout 与状态机制。
E3 为代码/HTTP/CPU测试限定PASS，不是浏览器实际操作、正式部署或真实GPU通过。未修改 WAR-170 业务、未构建/覆盖正式前端、未停启服务。E4 需补实机状态、真实 GPU 迁移环境、进度与回填/取消、连续热运行、固定窗口质量及人工验收。
