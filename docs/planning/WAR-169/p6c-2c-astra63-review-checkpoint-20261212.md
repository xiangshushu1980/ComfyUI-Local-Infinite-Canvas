# WAR-169 · C2c · GPT-6.3 Astra 接入及专项独审（2026-12-12）
状态：C2c CONDITIONAL / TARGETED-REVISION（核心专项发现两项P1；全量审核未完成）。不允许合main；下一C2c-R1两项定向修复/故障回归，然后分段完整独审与综合裁定。没有生产部署授权。
## 固定候选
647b2d50200bd9ed78f52b534859339c268adcee；main0d7064ab85b449fd67469b034720afe71e950379，双方clean；B4证据36/36已校验，278通过17条件跳过，核心260/260。当前未改业务源码/配置。
## 新模型接入和实测
OpenAI公开发布说明 https://openai.com/index/introducing-gpt-6-3-astra/ ，实际模型ID gpt-6.3-astra；https://help.openai.com/en/articles/20001275-chatgpt-work-and-codex 明确ChatGPT登录CLI最低0.177.1，分阶段开放。实际原0.175.0第一次High调用6s exit1，服务端拒绝该模型；未自动换旧模型。使用官方npm registry固定@openai/codex@0.177.1仅临时目录隔离安装，耗时50s；全局CLI仍0.175.0，未改项目或外部PI/服务。新CLI模型缓存显示gpt-6.3-astra及272000 context。API 1.05M不能当本地CLI实际配置。
三次执行均新临时会话、ephemeral、ignore-user-config、read-only、无工具/委派指令，JSON原始事件和固定输入留证：
1. 原CLI完整296581字节包，High，6s exit1，模型不支持，未完成。
2. 0.177.1同包High，241s exit124，只有thread/turn started，报告0字节，无usage，无独审结论；不推断实际消耗为0。
3. 新CLI同候选48,075字节专项包（strata-lease-protocol、strata-lifecycle、strata-drain-barrier完整源码），Medium，47s exit0，thread.started/turn.started/item.completed/turn.completed，完整5701字节报告。usage input24882（cached9472）、output1179（reasoning94）。无工具调用、无GPU。独审限定3文件，不代表全量通过；没有同输入旧模型对照，不能据此断言新版速度/智力提升倍数。High与Medium同时改变任务规模和effort，无法归因单因素。
## 专项审阅与主流程裁定（静态核对，尚未新增故障复现实验）
P1-1 续租挂起/最后确认有效期：strata-lifecycle.ts 71-89、196-198；正在执行时仅依赖renew异常中止，renewing未完成时后续heartbeat跳过，无独立expiry watchdog，可能跨越最后确认expiresAt。接受补充deadline安全约束。实际strata-real-io.ts 21-24/39已给每次HTTP请求10s timeout（默认TTL1200000、续租30000），故不能声称实际生产网络请求无限挂起已复现；通用注入契约、锁中多阶段请求、近到期/延迟场景仍缺明确最后有效期边界。最小修复：依据已确认到期时间独立中止当前任务并fault，确认续租才移动deadline、迟到续租不得恢复已失权的执行；明确有界续租及取消清理，避免单用Promise.race丢失持锁IO；取消本身不等同GPU终态，不解除图形准入。新增可控时钟/deferred renew、成功renew、延迟返回与expiry、残留GPU保护测试。
P1-2 DELETE后崩溃：strata-lifecycle.ts 248-267只枚举pending与Hive活跃lease，空占用直接return0；strata-lease-protocol.ts 294-302先持久release-intent、DELETE、最后写released；315-336要求所有记录released。确认存在已完成FIFO/DELETE、进程在终态写入前退出，重启后无法从活跃Hive发现该记录，普通恢复永久阻断的逻辑缺口。接受为P1。仅枚举自身caller严格validated且dead-owner的release-intent持久记录，在锁内核对实际原ID已不存在后复用既有release reconciliation，不发二次DELETE/卸载、不碰新owner指针、不扩大至acquire/barrier-intent；补崩溃后空占用/新外部lease/活owner/不确定占用测试。
独审认可未知acquire与FIFO ACK保守停靠、共享锁与fenced续租/释放、死owner不擅自卸载的现有方向。两项修复均可在已有协议内完成，无需新Controller。报告未审阅其他23文件或生产适配器整体，不能替代C2c全量审阅；仍需检查默认图形准入/正常host重启、实际PI/发行切换和回执兼容等全量问题。建议分主题冻结小包由6.3 Medium/High审阅，综合审阅不依赖一次超大包，并记录同范围对照如有需要。
## 现场
Web19456/SIWC427/Strata33427/PI33466 active/NRestarts0；health正常；原PI server/controller/bundle/Hook指纹与B4相同；main与候选均未修改；无实际GPU/资源操作、无生产切换、无全局Codex升级。两项P1未修复，全量审核未完成，C2不能结项。
