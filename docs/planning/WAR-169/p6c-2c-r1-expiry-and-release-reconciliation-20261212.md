# WAR-169 · C2c-R1 · Codex 6.3正式升级与P1定向修复（2026-12-12）
状态：R1限定PASS（故障复现、修复、受控回归及候选构建）；C2c仍待分主题完整独审及综合裁定，不合main、不部署。用户明确批准正式升级Codex及推进下一检查点。
## Codex
Eric现有用户级npm前缀从0.175.0固定升级为已试用0.177.1（官方npm registry、精确版本、无额外全局更新）；install exit0耗时5s，login status Logged in using ChatGPT。旧安装包复制至本机私有rollback目录（路径见codex-rollback-package.txt），不声称独立备份完整账户或全部平台依赖。未主动修改登录配置、未重启现有会话。新全局6.3 Medium实际审阅成功（见下）。
## 定向修复
固定起点647b2d50200bd9ed78f52b534859339c268adcee，提交39308f7e1f8a23e528d12e38085be30f838562d4，5文件244新增32删除；main0d7064a不变，两树clean。本轮不新增Controller，不改生产配置/资源策略。
P1-1：strata-lifecycle新增以最后确认expiresAt为准的独立watchdog，过期中止当前执行、fault并取消在途续租，不接受迟到续租恢复执行权限；已确认续租移动截止时间，释放确认后清理watchdog。LeaseProtocolIO占用/续租传播AbortSignal，真实HTTP仍保持每请求10s时限、整个续租使用35s cooperative deadline且过期会提前取消；不Promise.race脱离持锁IO，不声称能强制结束不遵守取消的注入适配器。中止不代表GPU终态，原FIFO和GPU保护仍有效。
P1-2：新增锁内reconcileAbsentReleaseIntents，仅精确自身caller、已证dead owner、有效release-intent记录且权威Hive原ID确认不存在才落released；两次核对owner/占用，不二次DELETE/unload，保护外部pointer；活owner、其他caller、未知occupancy不清理。恢复时先窄范围对账这些已经释放的记录，不扩大到acquire/barrier-intent。
两项原始故障在修复前测试2/2按预期失败、修复后2/2通过。补充成功续租、迟到ACK、外部新owner/存活owner/未知占用等测试，Server87/87。
## 独立复审与追加修正
全局0.177.1、gpt-6.3-astra Medium，静态输入80534 bytes，22s exit0，input32757(cached9472)、output497(reasoning31)，无工具、完整报告。裁定TARGETED-REVISION：认可P1-2及有界续租IO，但发现定时器回调尚未执行、最终占用返回晚于原确认expiry时，协议可能先写新Hook receipt再由Lifecycle判过期。追加测试在旧修复上明确失败，随后在锁内使用调用者确认、旧journal与pointer expiry最小值，逐步检查原截止时间，临时写入及fsync后、原子rename前再检查；若journal写入后过期，在仍持锁时恢复旧journal、拒绝发布Hook pointer，保留watchdog及后置检查。新增两项可控时钟测试通过。最终该追加修正未再单独发起无限递归审阅，纳入后续完整独审。
## 验收
Server89/89、Gateway72/72、PI3/3，总164/164（相对R1c新增8），0失败0跳过。原B4基线104及补充测试本轮未重复运行；仍保留其证据。TypeScript候选与main原3诊断逐字节一致。新固定提交的PI候选包构建成功、7/7导出、5/5包校验，不安装。未进行真实GPU/模型联合验收，不将受控回归视为生产安全证明。全量26文件与R1增量仍需C2c分段独审；原全量High超时的结论不变。
## 现场及下一检查点
Web19456/SIWC427/Strata33427/PI33466 active/NRestarts0，health正常，现有gpu:0仍strata-caller，旧PI及Hook指纹与B4一致，未执行真实GPU/资源写入、服务切换。下一C2c-R2：分主题6.3 Medium独审当前冻结版本（共享协议/生命周期及最后expiry修正；图形准入及回执/真实IO；迁移恢复及发行/runtime契约），原始独立结论综合裁定并处理阻塞；不要求本轮再次开启全量High。生产native/PI接线、激活、真实GPU联合验收仍另行授权。
