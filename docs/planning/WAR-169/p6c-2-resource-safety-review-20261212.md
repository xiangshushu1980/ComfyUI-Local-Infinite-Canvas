# WAR-169 · C2 前置独立资源安全审核（2026-12-12）
状态：独立审阅完成，CONDITIONAL（允许隔离实施，不是代码验收或部署许可）。C1 main 0d7064a / clean 保持。用户已批准P6c整合方向；无需重复批准普通隔离代码实施。真实模型/GPU、配置策略、生产切换、外部PI改动另行授权。
## 审核证据与范围
Astra High gpt-6-astra/high；codex-cli 0.175.0，临时独立cwd、read-only、ignore-user-config、ephemeral，直接输入静态源码和已批准C2/C3范围，禁止工具读取；exit0、turn.completed，事件仅thread/turn/agent_message，无command/MCP调用，输出完整。上一轮exit124不作为通过证据。审核输入包含已提交b8379da gate/实际IO/hook、相对0d7064a的GPU相关差异、现行Tela lifecycle及约束；非全仓库或实际硬件验收。review SHA e29228d8edba577d5985e054cf6d63d4e93dc01ede3dcaa713687dd6c4216170。完整原文见evidence/p6c-2-review-20261212/astra-review.md。
## 六项P1约束及实施准入
1. 所有权/共享lease文件：仅名称前缀不足；证明Canvas caller、leaseId、owner、PID/bootId/startTime、文件身份。check/renew/release不能只校验owner；未知、外部、PID复用、过期及不匹配fail-closed。恢复不能误释放外部；DELETE失败/丢响应需对账，保留恢复证据；防止check-read/unlink与并发替换竞态。注意当前实际strata-caller持有gpu:0，外部controller复用pinned WAR-179 gate，不能假定旧caller参与新增锁。C2a先核对实际共用文件与gate pin/协议；不能只给Canvas加锁就宣称跨进程安全。优先在已有Hive所有权与私有状态下避免越权共享文件写删，验证可兼容旧caller；如必须统一外部锁/协议、修改PI或hook部署，停靠用户确认，不绕过审核条件。测试外部同前缀、缺元数据、PID复用、并发续租/恢复/替换、DELETE丢响应。
2. 续租/释放：清理未证完成仍有有效自有租约时维持续租；续租失败停止新计算并取消本次执行；TTL到期不是终态，禁止无权卸载或释放，残留GPU阻断其他计算。显式release按leaseId，busy拒绝；后台卸载后仅在已证终态、同一所有权下安全回收；不增加闲置定时器，不改外部600s。测试续租超时/错误ID、cleanup中断、卸载/释放失败、host close、已卸载但租约残留。
3. 健康与GPU：健康确认卸载、服务确实已停（独立systemd/listener/GPU/租约证据）、未知三态。不能凭health超时认定已停，不能只靠进程名排除Strata。Comfy允许的GPU进程须属于已确认受控实例；错误服务/模型、GPU查询失败、未知进程停靠；Strata控制服务未启动且已证资源空闲可进行图形作业。
4. 副作用前复核：acquire后重读；load、stop/start、render/submit前紧邻复核租约和互斥，避免预检与实际动作竞态；现有回执、journal、恢复路径保持去重，回执缺失不自动重发。测试租约失效/状态改变、已提交恢复、响应丢失。不得将free/取消/清理误作为新计算。
5. 释放路径与准入分开：C2不要把Strata健康在线强行塞入所有noGpuProcess或free检查；C3内存只保护新计算。必要的自有身份、终态/GPU证据仍必须验证；可证安全释放不被critical/unknown memory或服务离线阻塞；不误停运行任务。
6. 接线/正式行为：从0d7064a做最小增量，保持Tela实际安装路径/async API/认证/帧对齐/取消/下载进度及WAR187关闭归档保护。实际Strata默认禁用，启动不触发真实恢复/副作用；不引入controller、不恢复旧业务架构。模拟默认禁用、未授权release、关闭/归档/取消和进度回归；受控测试先行。
## 下一检查点
C2a：从干净main建立临时任务分支及隔离worktree（或经同等隔离的开发树），先精确梳理现有PI caller/固定hook与Hive ownership、租约文件协议、受控fixture；形成最小兼容方案与测试，必要时停靠外部变更决策。C2b：资源模块/续租/释放/恢复与图形准入的最小实现和模拟故障回归；C2c：独立增量复审、回归通过后才合入main，仍不启用真实Strata。C3/4后续独立批次。不得以本次CONDITIONAL替代C2代码审查。PI及正式Web19456/SIWC427未重启、正式健康正常，未更改源码、分支、模型、生产数据、外部配置或GPU租约。
