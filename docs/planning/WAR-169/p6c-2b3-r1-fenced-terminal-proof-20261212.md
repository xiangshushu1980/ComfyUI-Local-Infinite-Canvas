# WAR-169 · C2b-B3-R1 · 撤销加载许可与FIFO终态屏障（2026-12-12）
状态：R1a候选协议/HTTP屏障受控PASS，B3仍CONDITIONAL；实际运行身份的可信初始边界、真实IO适配器与图形门禁接线、异常恢复/旧writer迁移约束尚未完成，禁止合main或部署。下一R1b，不跳过B4/C2c。
## 现场源码与边界
Strata control 0.1.78 实际运行PID33427，Qwen4控制端源码及配置/Hook指纹见installed-contract-observation.json。ensure_loaded在当前单并发路径持FIFO调用before_load，strict Hook失败禁止加载；/load获取FIFO期间queued可先归零，health loaded=false不能推断终态。/unload默认非阻塞获取同一FIFO，409 busy是明确拒绝；200 unloaded/not loaded才是屏障回执，仍需同实例health及真实GPU空闲核验。旧Hook可能已读取凭据、等待Hive后返回成功，因此单纯删除文件或查询health均不够，先撤销后获FIFO成功回执才可建立候选终态证明。现有独立vision._vision_up支路可能绕过主模型Hook；现场runner配置vision.gpu=false，CPU reader；image_generation=false、serving=1/requested=1、lazy=true。此契约只针对经核实的控制版本和配置，不可推广到GPU视觉、其他并发/模型或变更后的源码。还发现实际runner文件idle_unload_s=0，无CLI idle override，和此前600s目标不一致；未修改设置，后续单独核实策略，不能宣称当前10分钟自动卸载已生效。
## 实施
C2分支8eca240db56992eb028dbd4c6e1367476799780e，从89581cf独立提交，6文件322新增10删除，main0d7064a、两树clean。原生产Hook与PI bundle均未变。
- strata-lease-protocol：在原共同flock及恢复目录内加入graphics-handoff持久证明；任何新获取意图/发布旧或新Strata凭据前使旧证明失效。fenceAndConfirm要求实际自有独占租约和同一完整身份，先持久化draining并原子撤销匹配Hook pointer（私有恢复证据保留），再写barrier-intent、发一次FIFO屏障；明确busy可在仍持有效租约时重试，未知ACK保留barrier-intent不得盲重试，续租不得重建加载凭据，失权无证明。确认ACK/完整身份且租约有效后写drained与同实例卸载证明。只有Hive释放确认、同租约released记录、无任一caller未确认获取意图、无共享pointer且完整实例/契约指纹一致，verifyStrataGraphicsHandoff才返回true。该函数还要求调用者已持自己的有效唯一GPU租约，不能取代B3实际探针。旧release路径不会生成新证明。
- strata-lifecycle：可显式注入drain适配器，清理及现有idle轮询复用上述屏障，不增定时器/Controller；未知loaded归属仍拒绝擅自卸载。旧fixture兼容路径保留但不发布卸载证明；实际调用必须接新版屏障。旧owner recovery、初始边界和无法确认控制动作的恢复仍需R1b严格解决，绝不允许旧writer绕过共同协议。
- 新strata-drain-barrier：回环HTTP适配器，无自动重试/重定向、POST /unload不wait；仅确切409 busy认作未执行，200 unloaded/not loaded后验证同一受信控制身份、health真实unloaded/模型/image_generation=false以及GPU空闲。identity必须由可信部署适配器构建，尚未绑定真实生产配置、服务实例、双writer切换证明；本轮测试仅注入fake request/probe。
## 验收
新增16项（原35项Strata协议/lifecycle到51项，含HTTP屏障5项），加原Tela15项为Server66/66；Gateway72/72，共138/138，0 fail/skip/cancel；类型检查与main原3诊断逐字节一致（双方exit2）。原Hook子进程+随机回环Hive夹具复现已经读取旧指针的Hook在撤销后仍可能成功，模拟FIFO busy不产生证明，终态回执后释放才准入。覆盖新获取失效、身份变更、TTL/丢ACK、续租不得重新发布、DELETE未确认等。非真实Strata运行测试；原完整104项留B4。
## R1b必须完成
在不改变当前生产环境前提下，构建明确可信运行契约（controller源码/配置/strict Hook哈希及单并发CPU vision/lazy约束，绑定实际systemd invocation/boot/PID/startTime），不将当前磁盘哈希单独当运行时证明；约定双方writer与已部署gate一致的初始激活边界。实际HTTP/Hive/进程检查适配器接B1/B2并保证所有释放/恢复路径使用fence屏障、不会丢ACK后凭空清除；将验证接入B3真实Comfy/Tela准入（持有效唯一图形租约后），模拟完整切换与旧/新writer漂移、配置/实例漂移和恢复。未确认旧writer或控制动作不允许生成正常放行证明。未知卸载ACK目前保留阻塞，可能需要一次明确授权的服务终止/重新启动来证明旧请求不可能继续，不能把它变成日常策略。真实PI pin升级、Hook部署（若需）、正式服务切换、GPU实测、idle配置变更另行批准。此轮无须修改第三方Strata或原Hook接口，尚不具备生产准入。
## 运行状态
Web19456/SIWC427/Strata33427 active/NRestarts0，health正常，GPU仍strata-caller。未触发真实POST/load/unload、未获取/释放/续租实际资源、未改变模型/配置/服务或远端。仅候选代码及审阅文档。
