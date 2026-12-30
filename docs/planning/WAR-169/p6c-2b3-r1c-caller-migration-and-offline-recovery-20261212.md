# WAR-169 · C2b-B3-R1c · 候选迁移及离线恢复收口（2026-12-12）
状态：R1c限定PASS（候选代码、构建、模拟验收和迁移边界）；进入B4完整回归及C2c独立代码审核，尚未许可合main或正式激活。生产切换仍另行授权，不能用本次模拟替代真实联合验收。
## 关键兼容性修正
现场确认PI caller为strata-caller.socket按需启动，Restart=no，server.mjs无连接/任务/租约时主动shutdown，旧R1b固定PI PID/InvocationID导致正常退出/再启动后图形门禁失效。实际KillMode=mixed，socket在caller活跃时SubState=running（而非始终listening）。候选v2激活契约固定Strata与Web实例，但PI按可信发行的service/socket定义SHA、命令行SHA和实际运行身份检查，允许已证inactive/dead且socket listening以及正常重新启动；未知/过渡/错误命令、unit变化拒绝。新增piEntry/piController artifact核验，旧v1凭证不能直接启用。所有未确认租约记录仍由共享协议保护，PI正常退出不能抹除它们。现场探针最初因错误假定KillMode和socket状态被拒绝，按实际契约调整后只读观测成功，未签发激活凭证。Web或Strata重启仍使凭证失效，需要显式重新证明；不得日常自动重签或猜测终态。
## 代码和候选包
C2临时分支647b2d50200bd9ed78f52b534859339c268adcee，10文件529新增17删除，main0d7064a不变、双方clean。未push/merge。
- strata-runtime-contract.ts：v2稳定PI launch契约、双次systemd unit/状态核验、当前活跃实例/PID/cgroup/boot/startTime与命令行摘要；private activation receipt reader拒绝软链接、宽权限、不可信路径。可信发行/初始切换前提保留，不以文件摘要冒充正在执行的代码证明。
- strata-real-io.ts：deferred verifier供native host在receipt尚未建立时启动并默认拒绝运行中的Strata交接；实际生成host接线方式写入scripts/strata-caller/README.md，正式native生成物未修改。C5/C6由发行构建统一注入，C4实际Canvas Strata模型路由另批。
- strata-lease-protocol.ts：archiveStoppedStrataEpoch显式离线API，持共同flock确认旧controller/双方旧writer与全部旧租约owner已退出、不同可信fresh lazy controller、GPU/Hive空闲；保留旧journal及匹配pointer，通过rename封存，二次核验后建立新初始证明。未知acquire intent、未知文件/指针、仍活跃owner/仍占用/同一controller一律拒绝；中途失败保持无有效证明。无服务stop、无DELETE真实Hive、无自动调用；可信旧运行已终止等证明由另行批准的部署流程提供。未知获取请求必须先有Hive权威接受/未接受证据，当前没有自动清除路径；不可把空occupancy或超时当终态。
- scripts/strata-caller/从现场已核验server/controller提取候选，保留socket启动、标准PI/Worker请求协议、原memory admission及空闲退出逻辑；移除hot run额外raw io.load，所有load经共用gate；reconcile委派gate.reconcileIdle，显式unload先处理自有pending intent。未改原运行文件、未实际启动候选socket。移除额外热load触碰计时器行为是本次安全设计选择，推理本身触碰后端；实际600s目标/当前idle_unload_s=0策略差异另行核实，不在本轮变更。
- build-gate.sh从完整固定commit git archive构建，复制当前隔离依赖zod3.25.76、使用esbuild0.28.2，生成包及source/package SHA manifest；候选包在evidence/p6c-2b3-r1c-20261212/candidate-package，重复两次隔离构建bundle和package checksums逐字节相同，7/7导出、5/5包指纹通过。此前d981db4初始build仅用于证明旧树依赖可移除，不用于部署；现包不依赖WAR179历史worktree源码。两次本机同依赖构建验证，不代表任意机器/依赖的供应链完全证明。
## 验收
Server81/81（在R1b76基础新增5：PI正常重启/异常退出、离线恢复2、私有receipt）、Gateway72/72、PI controller3/3，总156/156，0 fail/skip，TypeScript与main原3诊断逐字节一致。首轮最终测试脚本在Server通过后因未赋值T退出，随后补跑Gateway/tsc通过。模拟HTTP/GPU、临时文件和只读现场身份观测；没有真实POST或GPU计算。尚未重跑完整原104项，B4进行。代码与迁移说明必须由C2c独立复核，尤其可信离线证明/未知acquire停靠、PI启动身份与单边旧writer防护、正常host重启及生产cutover/rollback。候选API和README不是已经执行的生产迁移工具，真实激活凭证仍不存在；实际C5/C6 native生成物接线、PI安装/切换和真实联合测试须另批批准。不得以R1c限定PASS标作已生产就绪。
## 现场
Web19456/SIWC427/Strata33427/PI33466 active/NRestarts0，health正常，gpu:0仍strata-caller。旧server/controller/bundle/Hook SHA完全不变。无服务、GPU租约、模型配置、数据、远端变更。下一B4：完整原104项与本批故障回归、必要Gateway/构建复核，C2c独审前不得合main。若独审发现需改正式运行边界或真实GPU/PI操作，停靠用户批准。
