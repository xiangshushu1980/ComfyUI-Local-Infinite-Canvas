# WAR-169 · P6c-C4e-R2 · 资源安全与模型协议整改（2026-12-12）
状态：R2限定开发及定向验收PASS（P1-3/4、P2-4）。R1/R2合计7/10项整改通过，仍待R4独审；C4不可合main。下一R3正式任务身份及界面兼容。

## 固定输入与边界
输入5cf5d1f11865db454d86a163baa55b587bae478a，候选d1eefdd5ffc090748ef77c1d7fd2130bf7ab8070，tree8ad2b93b28e15894f5049c5978a9f16a9948e759；main d7213856e2c629769d042c7d01cc6cd39e2137f4不变，两树clean。14文件332新增64删除；R1b证据26/26复核。仅候选开发，不改实际Strata profile、GPU、运行服务、外部PI、生产配置/数据，不创建activation receipt、不安装gate包、不合main/push。

## 三项修正
- P1-3：真实Canvas adapter最终profile样本必须满足cold load的loaded=false或Responses dispatch的loaded=true。前置和执行阶段健康矛盾显式停止、quarantine未知归属；仅可信load adapter在进入transport前的失败标记StrataLoadNotDispatched，gate还原loadAttempted=false并抛原始原因，不将未送达误认为已获得模型归属；一旦进入transport，ACK丢失仍按原C2/C3 FIFO drain和租约终态确认。保留最后route/key、live lease、signal/permit检查；已观测矛盾不自动卸载/DELETE，显式release只在现有完整终态条件成立时结算。没有把多次异步探针宣称为硬件原子事务。PI候选共用load预检未发送标记和保守loaded检查，外部PI未迁移/安装。
- P1-4：Strata流式Responses成功HTTP必须有body且精确media type text/event-stream（大小写及参数兼容）；错误/缺失MIME、204拒绝并取消body，非2xx原样留给SDK，401保持本地认证语义。SSE非JSON/无效对象拒绝；completed receipt必须对象，若显式status必须completed，error及incomplete_details非null即拒绝；保留历史无status但其他字段合法的回执，SDK仍校验剩余结构；原EOF/DONE/冲突尾帧/推理去重/合法failed/incomplete通路保留。实际stream signal在错误、abort和读取结果前检查，区分本地超时与用户停止，禁止不完整上下文成功归档。不承诺已执行的业务工具副作用回滚。
- P2-4：仅只读探测使用有界race+取消，provider health含读取body单独2s，本地attest/status/health总3.5s，远程探测立即并行；超时本地admitted=false、unavailable，远程候选正常返回。gate新增inspectStatus，居住租约通过原protocol.check可取消的只读验证，晚到失败不标记实际资源fault或写租约；实际执行/release不使用race超时。真实contract.identity部分系统调用不支持取消，已发出的只读工作可能继续至自身超时，取消后不能进入后续探测或变更归属；非对资源控制的完成保证。Workbench/正式插件信号与10s deadline组合，保留请求调用者取消。未修改地址规则（R3）。

## 验收
原专项首轮142=141pass+1fail：原直接io.load测试预期内存permit异常文案，新增未发送包装改变文案；保留原因后复测157/157（15新增），原类型诊断不变。旧“HTTP errors and non-SSE responses pass through without consuming body”测试名为逐名证据保留，断言按新安全契约改为仅非2xx原样通过、成功非SSE必须拒绝。
新增实际DirectorTextRuns+真实gate/adapter模拟：cold/首请求/第二次工具步最新loaded矛盾分别0 load/0 responses或1旧responses，原上下文不变、faulted且保留自有lease，未知模型不卸载不DELETE，确认卸载后可结算；六种成功envelope错误（错误/缺MIME、空body、failed状态、error、incomplete_details）均failed STRATA_PROTOCOL_ERROR，单次请求、无assistant成功归档、资源安全释放；晚到只读inspect失败不改变resident。模块级精确MIME/矛盾terminal、实际SDK TimeoutError不重试、挂起local与body的预算测试。新增实际HTTP候选超时测试（3.5s总预算，本地不可选、远程默认保留、无任何load/acquire/Responses/unload），Workbench和插件各1取消合并测试。
最终Server264/264（R1b 248逐名+16，27.31s），Workbench262/262（261+1，2.08s），Director插件13/13（12+1，0.50s），正式4/4（23.45s）均0fail/skip/cancel；Server原3/Workbench原22诊断逐字节不变、插件tsc0。PI controller3/3，固定SHA双gate构建逐文件一致、7 exports/5 hash；候选未安装。R2不重复浏览器/完整843+历史17skip、Web构建，R4统一验收；需在原脚本外明确加入R1b新文件和所有R2/R3新增。未在真实Strata后端做加载/超时或真实GPU故障实验；release与Host close复杂并发尚待后续定向审阅，不宣称已全证。

## 下一步
R3=P1-5正式Process/D7身份及副作用前校验（保留正式remote-only及旧记录兼容，必要服务端保证，不引入旧stage binding），P2-1共享地址规范化/一致的registry/health/provider，P2-3未确认资源状态显示（不可释放）。R4联合全量逐名、浏览器/构建和Astra Medium定向复审，ACCEPT后用户批准才合main；C5/C6真实激活、PI迁移、真实GPU另阶段。五服务及PI指纹见before/after/delta，无本轮服务操作。
证据 evidence/p6c-4e-r2-20261212-6wlbp5/SHA256SUMS。
