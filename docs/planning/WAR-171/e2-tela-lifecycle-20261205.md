# WAR-171 E2 — 互斥生命周期代码限定 PASS
基线 f6ed373（WAR-170 R3），仅提交 WAR-171 四个文件，保留并行 WAR-170 未提交文件。
新增 tela-lifecycle.ts：复用 Hive daemon /api/leases、occupancy、heartbeat、release；真实 owner、gpu:0、独占租约。启动前验证 ComfyUI 监听 cgroup/队列，停止旧服务后确认端口/计算进程退出；不启用两套服务，不自动恢复 ComfyUI。Tela 使用用户级 systemd transient unit canvas-lab-tela.service，绑定 RTX4090 UUID，使用已迁移根目录和 E1a 配方，限定单次服务运行 900s/租约1200s（每30s续租），同一租约内执行；就绪核验实际监听 cgroup 和 health。真实日志提取窗口采样，模式不匹配则暂停；HTTP abort 不算退出，必须 stop/端口退出/GPU进程为空，再释放租约。清理失败保持租约至超时，不声明取消完成。ModelTasks 仅在显式 canCancel driver 下允许取消，关闭时保留待对账；默认等待型旧路径不变。
本阶段先按任务启动/停止，跨任务热缓存暂未实现；原因是尚未验证空闲常驻与 Hive 其他资源使用的互斥契约。后续 E4 需验证连续热运行方案，不把冷启结果当热运行。生产 adapter 代码存在，但未注册到正式 server 或开放客户端；真实 systemd、GPU/取消/lease 释放及迁移环境尚待验收。现有 ComfyUI 未停、Hive 未改动、无真实 GPU 请求。
测试：node --import tsx --test src/models/tela-lifecycle.test.ts src/models/tela-tasks.test.ts src/models/tela-protocol.test.ts src/models/local-workflow-progress.test.ts，10 PASS/0 FAIL。覆盖协议、任务、CPU 素材、互斥操作顺序、忙拒绝、取消确认、清理失败不释放、启动回执丢失。不是实际 GPU 或生产验证。
下一步 E3：限定显式 Tela 配置、native task HTTP/model catalog/视频参数/进度及回填，不打开双后端常驻，测试后 E4 实际部署与验收。未修改 WAR-170。
