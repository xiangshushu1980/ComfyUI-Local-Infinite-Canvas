# WAR-169 · P6c-C3d-R1b · 原生ComfyUI未派发取消（2026-12-12）
状态：R1b 定向 PASS；C3d整改仍未全部完成，禁止合main或部署。下一 R1c 内存拒绝+release ACK异常成功对账后保留暂停原因、补第二次Tela/resident Strata状态漂移故障覆盖；然后固定SHA累计回归及Astra复审。

## 基线及实施
输入 9d8158646ee05d15a839e67b50d2a84884f56eeb；候选 2440e28f218af5641aeed42f5cfe49c17b1b1873；main 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5 不变，两树clean。12文件204新增28删除。旧代码真实隔离 HTTP cancel 在准备等待及持租约memory-submit等待两项均返回202而非204，负例2/2按预期失败，保留原日志。准备fixture用可中断的有限等待模拟压力恢复，实际启动机制由独立注入冷启动测试覆盖；没有启动真实Comfy或Hive。
- ModelTasks 每个新Comfy任务独立取消context，贯穿opening、prepare和worker，取消不再先等opening；同任务并发opening重新检查，不能覆盖已创建context。保持host shutdown的独立signal，不改变Tela及非local常规取消语义。准备阶段成功清理后取消：原submit返回400/admitted:false/MODEL_TASK_CANCELLED，cancel返回204，不建立任务记录。
- LocalWorkflowExecutor 新任务preDispatchSignal 与原worker transport/recovery signal分离；素材上传前、memory gate、最终intent verify和permit检查后同步标记onDispatch，只有尚未派发的新任务可被用户abort。之后请求/ACK/轮询/下载/恢复不受用户cancel影响，保持waiting-only；恢复旧任务没有新取消context。终态取消只在准确取消原因且无journal或已释放空journal，或对账证实已释放空journal时保存；任务已建立后重复submit/restart不重发。未知派发、未知租约或清理仍未确认不报已取消。
- 冷启动与CPU receipt准备：启动清理失败保留租约并报告paused，不冒充取消成功。CPU receipt仅派发前接收用户取消；一旦派发，以既有独立预算及对账机制完成证明，之后prepare停止业务提交。只改候选，不调用真实CPU证明。实际前置start已经执行且无法证明停止时不能声称取消成功。
- 设计选择：HTTP确认等待上限3s（每次opening/worker确认），未确认返回202/waiting-only，原worker继续按C2规则对账；不是取消对账，不新增Controller/watchdog。持久空journal+release确认后可转cancelled；已派发的用户cancel保持202/remoteCancelled:false。不增加对已派发远端任务的interrupt。恢复原任务不重新生成。客户端/UI专门呈现、真实GPU/真实服务和外部PI迁移未验收。

## 证据与验收
最终Server 80项=63 pass+17原条件skip、Gateway 81/81（含preview），合计161项=144 pass+17 skip，0 fail/cancel。R1b新增8项全部通过：真实native HTTP准备和submit等待取消（恢复后零prompt、准备零dispatch、已建立任务持久cancel/restart不重发）；release延迟返回waiting-only后确认取消、release ACK丢失成功对账为cancelled、prompt已派发但ACK未返回保持原intent并重启恢复一次交付；冷启动清理未确认不释放；最终intent前取消零派发、跨过边界后preDispatch abort不传到transport。原已提交waiting-only、C3内存暂停/host shutdown及完整native额外测试族复验通过。初轮5/5；最终tsc exit2，与原C2三诊断逐字节一致。固定SHA两次独立候选包一致，7/7 exports、5/5 hash，未安装。第一轮取消负例失败的证据保留，不声称本轮完成累计全量或独立复审。

## 边界
四正式服务PID/NRestarts、外部PI server/bundle SHA前后一致。无真实GPU/Hive写入、服务启停、外部PI、正式配置/数据、部署、合main或push。候选测试仅mock/私有HTTP与临时工作区。用户未批准main整合；R1c和累计回归+独审尚阻塞。证据 evidence/p6c-3d-r1b-20261212-cexshB/SHA256SUMS。
