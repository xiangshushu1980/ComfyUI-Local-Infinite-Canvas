# WAR-169 · C2b-B3-R1b · 实际资源适配器及运行契约候选（2026-12-12）
状态：R1b限定PASS（候选实际IO、显式运行契约、配置入口与端到端模拟），B3仍CONDITIONAL；未激活生产/未合main。下一R1c：离线迁移/恢复方案与候选发行接线收口，然后B4/C2c。
## 本次提交
C2临时分支 d981db4430d95564baf88fd644e0bea7c6111b0d，8文件464新增34删除；main 0d7064a不变，双方clean。仅本地commit，无远端变更；正式Hook与PI bundle不变。
- strata-runtime-contract.ts：明确由经授权切换流程提供的可信activation receipt，绑定已审阅发行SHA、模型、三个systemd实例及五类artifact的绝对路径/SHA；验证invocation/PID/bootId/startTime/cmdline digest/cgroup及Strata listener、配置strict hook/lazy/CPU vision、实际health/model/image_generation、serving/requested=1，前后二次身份复核。不会根据当前磁盘/健康快照自行发启动证明。信任边界仍是同一用户控制的正式发行程序；artifact摘要不是独立运行时加载证明，必须由停旧writer、安装不可变发行、核验完整发行清单、新启动实例的受控过程签发。任一writer或控制实例重启、配置/版本漂移均拒绝，需未来受控重新证明，非自动放行。
- strata-real-io.ts：显式注入可信contract及共同leaseFile后构造实际Hive acquire/heartbeat/delete/occupancy及Strata load/health/status/FIFO barrier/GPU归属适配器，固定本机回环，无自动请求重试，不走旧直接unload。assertBackendIdle仅前置busy检查，最终释放仍需FIFO证明。createStrataTransitionVerifier供持有效图形独占租约的Comfy/Tela复用；initializeActivatedStrataHandoff仅显式初始迁移API，无任何启动调用。正常现行runtime不被激活。
- strata-lease-protocol：真实获取要求上一份可信卸载/初始证明，两个caller互相阻断未确认acquire，检查恢复目录全部记录终态，不能覆盖旧未知状态。真实模式禁止独立publish及held直接release，明确RESOURCE_BUSY且查无本次精确租约才允许撤销本次获取意图和恢复旧证明，其他未知ACK保持阻断。初次初始化仅允许无既有记录/无共享pointer，核验可信fresh start/空GPU与空Hive，重复初始化禁止；不删除旧证据。恢复函数在真实模式下仅针对精确自身已证死亡owner，已知卸载时同样经FIFO屏障，未知/仍loaded/失权不擅自卸载。未知barrier ACK恢复仍需专门离线流程，不能靠删除文件。
- real-local-workflows/Tela：新增可选同一Strata verifier输入，覆盖正常及CPU receipt用的Comfy provider、Comfy cold start、Tela启动/渲染门禁；缺参仍默认不证明运行中的Strata已卸载。现有释放/对账路径不引入新计算门禁。正式native/host.mts是发行生成物（不在Git tracked source），当前并未向它注入生产契约；standalone独立入口不自动打开此能力。
## 验收
新增10项实际HTTP适配器注入模拟：未经初始化不获取、Canvas/PI顺序完整交接、严格版本/进程/命令行/并发/CPU vision验证、明确409恢复、未知acquire阻断双caller、丢load ACK经屏障安全清理、丢unload ACK不释放/TTL过期也不准入、空GPU及禁止重复初始化。真实网络调用均由fake fetch替换，GPU操作均mock，读取本进程/proc身份及临时文件。Server76/76、Gateway72/72，共148/148，0失败、0跳过；tsc与main三个原有诊断逐字节一致，双方exit2。原104项完整基线仍留B4。独立只读现场探针真实核实三个服务身份/监听，health loaded=true、concurrency1/1；仅观察，不签发任何可信激活证明。
## R1c收口清单（候选准备，不实施生产）
1. 将共享gate的构建来源由WAR-179历史树切换候选到经验证的固定main SHA，产出新PI bundle及caller adapter候选；保留标准PI直连、现有caller资源职责、内存门禁、固定版本及调用约定。检查旧controller在hot模型额外load及reconcile路径是否全由新版gate保护，避免绕过；不直接改 ~/.pi 运行文件。
2. native发行host生成入口统一注入同一contract/verifier/leaseFile；默认禁用真实Strata，未知/未激活不得伪造证明。实际host生成物、PI候选bundle、完整发行manifest与共享Hook路径建立匹配验收；standalone仍不开放额外未授权计算。
3. 定义显式切换检查点：先停止接受新任务，确认外部PI空闲、已有任务正常结束，核对真实租约并由其所有者安全释放；不抢占当前外部租约。只在用户另行批准后停止旧writer/必要时旧Strata实例，确认旧进程与监听消失、GPU/Hive空闲、保护所有历史证据；安装固定版本并启动fresh lazy controller及两writer（尚未激活），核验真实已启动实例和完整发行，再显式签发一次激活凭证；初始记录不存在且验证成立后才启用。失败回滚必须同样停新writer并撤销激活，绝不允许新旧writer混用。正常生产计算不要求反复重启。
4. 未确认acquire或barrier-intent、过期旧记录、writer/控制重启导致的契约失效：建立明确只读诊断与经批准的离线恢复证据流程，不能通过强制删除、盲重发或单凭health猜测；若无法无副作用证明终态，停靠用户确认。当前没有自动清理工具；不把永久阻断当成正常可用性。明确重新证明启动边界及历史记录的处理规则。必须通过受控故障测试及独立审核。
5. B4全面回归、C2c独立审阅后才能讨论合main及上线；生产启用/实际GPU联合测试/PI或Strata服务重启、600秒idle策略调整均另行授权。当前B3仍conditional。
## 现场状态
Web19456、SIWC427、Strata33427、PI caller33466 active/NRestarts0，health正常，gpu:0仍归strata-caller。现行bundle和Hook指纹保持不变。未发真实POST/load/unload，未获取/续租/释放真实资源，未修改PI、模型、配置、生产数据或服务。此前发现idle_unload_s=0仍未调整。
