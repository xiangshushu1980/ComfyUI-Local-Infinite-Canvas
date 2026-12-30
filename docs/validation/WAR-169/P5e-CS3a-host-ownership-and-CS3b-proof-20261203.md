# WAR-169 P5e-CS3a / CS3b-0 · 宿主执行所有权与回执交付原型
2026-12-03；用户确认采纳 Astra 整体架构意见。候选 8525971c548a9da0d1d1511a23265e63864be492；不改正式运行、无真实推理/租约、无正式切换。
## CS3a 限定 PASS：优先内嵌
官方 CLI apps/cli/src/cli.ts 使用 packages/server/src/index.ts startLocalServer；Desktop apps/desktop/main.mjs fork CLI，窗口关闭时 disconnect 后关闭宿主。FsStorage 锁为单 dataDirectory，不是跨工作区资源锁。原 standalone-hive.js lockStandaloneHiveJournal 使用 kernel flock，生产约定同一持久 journal 目录/锁文件；不能因宿主切换新建独立生产 journal 或绕开旧进程。
实际测试 host-probe.mts 启动原生 startLocalServer（隔离目录、端口0、跳过第三方插件、最小静态页），以现有 flock 做外部包装。4 个实际进程，A/B 不同目录均 health/channels 200，但仅 A 持锁；A SIGKILL 后同目录重开获取；B 健康；正常关闭后 C 能取锁。证明 WSL 官方 Node 宿主可持机器级执行所有权，非生产接线、未测试实际线上生成或 Desktop 打包/Windows flock。
设计选择：优先在官方 Node server 内嵌本地执行模块（独立插件 backend 逻辑、最小 host 生命周期/HTTP 入口），不新增独立服务。首版个人工具使用显式指定的单个本地执行工作区，其他工作区保留线上渠道；不要多工作区迁移或自动启动备用调度器。原有 Gateway 与新执行模块不得同时拥有生产同一锁。若未来多工作区/桌面关闭生命周期经证据不适合内嵌，再保留窄执行服务。此限定是本轮设计选择，并非用户额外授权生产切换。
证据目录 P5e-CS3a-host-ownership-20261203:
- host-probe.mts f6b67c3e90a8b39a9e5bd0e5a5fa3911ffdf4f376abd7f05da0226438567a99f
- probe.mts a7bb5e5175212023b0664a0beaafca68a6de5693a082590bbbb14b223ad5c478
- probe.log 81c449627cb765717aceac38520f9a290bb8f2f7d2781aa4694a5a7b78bb1252; exit 0, runtime 3.02s.
## CS3b-0 限定 PASS：真实进程 SIGKILL、未知提交与业务交付
复用实际 createHiveExecutionGate/createExecutionJournal/createComfyClient/lockStandaloneHiveJournal、官方 FsStorage 和 ModelTasks。仅隔离 loopback 随机端口、mock Hive/Comfy server；合成图及 PNG。worker 在执行前冻结 taskId、project/node/slot、runId、graphSha、固定 outputKey； gate 真实预分配 prompt ID/nonce/receipt，mock 接受而不回 ACK；真实 SIGKILL。重启现有 gate.recoverInFlight，原 lease heartbeat，远端未终态不 release；终态后原 gate 正常释放，按已匹配 terminal history hash 和 output 文件获取素材。写入素材后再次 SIGKILL；第三次启动检查相同 hash、复用唯一 asset key，将原 native task snapshot 发布完成；第四次启动只读已完成结果。真实 ModelTasks 默认恢复无 remote 的 running 为 interrupted，此处原型明确通过 fixture 直接更新 native task storage，而非已实现新的产品 ModelTasks dispatch/API。真实 UI 回填、node 删除/换 run、视频输出等尚未证。计数：prompt 1、acquire 1、release 1、heartbeat 2、download 2，唯一素材，原 target/taskId 匹配；不存在真实租约或 ComfyUI。
证据目录 P5e-CS3b-receipt-delivery-20261203:
- worker.mts 772ec9314b91760e7c0f8207fc235438fa46ee964c846bb09d89bfd1a0f62fb6
- probe.mts 305a7a1b782ed1454a2c684e6e3397863416076ae62a0820d6699bc280e844ed
- probe.log eeaee55f58753566438ed3840a465c0f305d3aebd27a250898145dfeb2051fa9
- run-XagPBl; runId a5956e59-27ec-44d8-8e58-f209b3c3f967; output SHA 6b1048f8a6d40bac0b2954c18fefa40c4ea7a96120fc2e54b7317c0e43c2bbec.
## 既有门回归
首轮 57 PASS，standalone-hive 文件无法加载（候选 Gateway 无 express），非行为断言失败；保存原始 gate-regression.log f9aa541c6a1e84f7f29d25c1f132008ba55e98cb6bde67ad8d78ab63043fb776。第二轮 git archive HEAD comfyui-gateway 到隔离证据目录，复用已存在 war-169-gateway-isolation-20261202/comfyui-gateway/node_modules；不安装、不修改候选。node --test 4 个 hive/standalone test 文件 60/60 PASS，1.688s。gate-regression-r2.log 0f8045d0f188d2ffb2ec31ac84e79554705430216f5a03d89b9caec4caf2be3f。
## 下一步 CS3b-1 实施最小接线（既有批准方向）
- 复用现有 gate/client/provider/journal/flock，不重写资源管理，不使每次 query 变成新的 lease。主机显式配置一个执行工作区，宿主启动时获得原机器级锁，恢复前本地提交不可用；锁争用/恢复阻塞不得影响线上。Windows/桌面打包仅有需求时处理，不承诺本轮。
- 在官方 server 以显式 local workflow task 分支接入 ModelTasks/原生任务快照；仅增本地任务 payload/dispatch/recover seam 和同源受控 API（放入现有保护命名空间）。不能把原型的直接存储篡改当生产路径。冻结 workflow graph、描述/参数/typed media 与 project/node/run，提交身份在远端写入前持久绑定；资源终态与结果交付分开，复用稳定 asset key，拒绝未知提交重发。不要引入第二套 scheduler 或对线上 model channel 做通用修改。允许先只支持单输出 image/video，后续实际需求扩展；不要要求跨工作区自动迁移、商业级容灾。
- 优先做现有宿主真实 HTTP route + mock：正常 submit、实际 SIGKILL 关键窗口、cancel=停止等待而非远端已取消、重复提交、原 target 对账及云路径回归。使用真实不同输入素材/可解码输出时再声明产品闭环。最小保留现有 verifier fail-closed；真实 instance receipt 证明、真实 GPU/lease、正式切换另行授权。当前不删除 Gateway，不新增其他服务。
