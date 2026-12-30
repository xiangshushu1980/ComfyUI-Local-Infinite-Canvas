# WAR-171 E1a — Tela 协议基础检查点
D1 Q1–Q6 全 C 冻结后进入 E1。实际开发 worktree war-159-i4e-v1-20261204，初始 HEAD d1d28ea。
新增 packages/server/src/models/tela-protocol.ts / tela-protocol.test.ts；复用共享 ModelExecutionError/LocalTaskProgress。冻结 T6/T8 启动配方构造、loopback ABI2 health、同步 render、free、响应尺寸/帧数/输出路径核验、有序 refs 原样交付、固定窗口日志采样进度。HTTP 中断不代表 GPU 终止；无自动重试。T8 直出日志未观察逐步事件，不能宣称真实直出百分比。CLI 高级参数构造仅内部模块，尚未接入客户端校验或模型注册。
实际测试：cd packages/server && node --import tsx --test src/models/tela-protocol.test.ts，3 pass / 0 fail。覆盖启动配方、T6 进度与非法窗口、真实 loopback mock health/render/free、参考图顺序、响应不匹配拒绝。不是 GPU 或端到端验收。
E1a 限定 PASS。E1b 仍需 ModelTasks 冻结计划、任务身份/恢复、素材文件处理/结果持久化；E2 仍需 Hive 进程生命周期、显存释放验证、Comfy实例回执恢复与取消终态；E3 原生节点；E4 实测。当前协议未接线至运行服务，没有新增可点击入口；未启动 Tela、未占用 GPU、未重启现有服务。WAR-170 文件未修改。正式服务保持现状。
