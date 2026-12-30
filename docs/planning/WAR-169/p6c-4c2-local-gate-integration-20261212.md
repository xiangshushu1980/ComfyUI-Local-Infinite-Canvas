# WAR-169 · P6c-C4c-2 · Strata 可信执行门接线（2026-12-12）
状态：C4c-2 PASS（实际Host+SDK+资源门的隔离模拟联合验证）。C4c完成限定开发/定向验收；下一C4d模型选择、status/release UI/API。未生产激活/真实模型推理/合main。

## 固定输入与边界
输入e0027af1db81bd1304171a5602f6973c1dc8e87d，候选137ed79bc67c47cd565a8addb05d0941d853baf7，tree581c2ec3487217f93cfa9b265f77cadf6ec4650c；main d7213856e2c629769d042c7d01cc6cd39e2137f4不变，两树clean。6文件361新增32删除；复核C4c1证据27/27。仅可信进程通过startLocalServer directorStrata/DirectorInteractiveOptions注入原createActivatedStrataResources的Canvas caller、指定模型、gate、profile attest、transport；未注入或错误caller/model不可选本地，无自动创建旧gate、激活凭据签发、真实运行配置改动。默认ChatGPT，Strata仅已显式绑定的Script/Entity interactive；正式Process/stage、导演、未绑定直接提交拒绝；用户不能从HTTP传入可信gate或执行身份。保留原业务任务/归档/历史约束，未引入旧专业任务架构。
## 实施
- 实际Host在现行DirectorTextRuns复用C4b provider和当前route binding；在进入gate前及Canvas cold load最终边界核验运行契约、精确模型、524288 context、image_generation=false，若health显式effort非XHigh拒绝；实际wire XHigh由C4b适配器约束，health缺失effort不声称服务实际思考级别已证。没有关闭现有视觉。
- C2/C3 gate新增仅在自身callback有效的可选StrataDispatch，整轮准入保留。每个Responses POST重新waitMemory、核验加载状态/GPU/backend idle/runtime profile、当前保存route和key、同一有效自有lease；最后同步许可检查后直接send，失败不发送，不重试/回退，旧dispatch闭包不可复用。现PI caller不使用新增dispatch/profile路径；候选包有变更但外部PI未安装。不是OS/API原子事务证明，既有租约/FIFO和恢复机制继续负责归属。
- Generate/stream/tool execution用gate signal，完整SDK response/finishReason stop/有效完整tool pairs验证在gate内；gate返回后再按现行CAS归档，失败/取消不追加成功模型上下文。用户停止传递，Host close先abort及等待worker再关闭自有gate。资源终态不明保留原C2故障/租约/证据，禁止误释放；完整回答后清理失败保持内容完成并另记STRATA_RESOURCE_CUSTODY_UNCONFIRMED及活动提示，防止把已完成内容当失败重跑。不承诺所有工具业务副作用事务回滚（现行工具授权和CAS语义保留）。
- 本地401等分类不触发订阅恢复，内存暂停、缺终态协议错误、配置漂移明确。11ac830原bounded safeValidationDiagnostic仅结构白名单/路径长度/issue数，不存SDK原值/消息/任意工具名；接入原正式diagnostics terminalError，不改原stage契约。
## 验收
首轮90/90，新SDK message TS不匹配修为归档Schema解析，后续tsc exit2与原3条历史诊断逐字节相同。扩展13/13，进一步109/109及最终新20/20：实际HTTP startLocalServer+真实C2/C3 gate及固定SDK两步工具完整回放（4次内存样本，1 acquire/1 load，resident→host.close安全unload/delete），无激活/正式/导演/未绑定拒绝；初始和冷load前profile漂移、第二步profile/memory/config/instance/lease/GPU漂移、permit过期、401、incomplete/合法failed/无终态、流内及等待时stop、清理ACK丢失、旧dispatch失效、脱敏。实例/租约/外部GPU不明不发送第二步、不unload/delete；仅清理失败保存完整答复及资源警告，Host close报告未确认。每个负例对未追加成功归档/错误码/零重复请求/资源状态作断言。部分故障在真实adapter mock层注入，memory拒绝/过期用模拟许可避免20秒等待，不等于真实系统压力实验。
最终17文件221/221（17.05s），C4c1 201逐名保留且新增20/20；正式宿主4/4（23.50s，逐名保留），0fail/skip/cancel。固定SHA双候选包逐文件一致、7/7 exports、5/5 hash，未安装。全C3累计510pass+17skip的联合验收、Workbench/插件、Astra独立审查仍C4e。真实Strata推理、实际生产激活、PI迁移/真实GPU未证。五服务与PI文件前后指纹见原始证据；无真实模型/GPU/Hive写入/服务启停/PI迁移/部署/push/合main。
## 下一C4d
接现行模型选择UI/候选API、status与绑定当前自有lease的显式release。复用同一个可信gate，不创建第二个控制器；未激活则本地不可admit，子会话继承，不提交全局默认；保留正式Process远程及现行UI交互，展示本地失败和resourceWarning而不误报ChatGPT登录/重跑；浏览器及HTTP隔离验收。C4e累计回归、Astra 6.3 Medium独审、用户批准后合main，C5/C6另阶段。证据 evidence/p6c-4c2-20261212-ranb6i/SHA256SUMS。

现场差异补记：2026-12-12 21:13:48→21:21:21（北京时间），ComfyUI由inactive PID0变为active PID252231，NRestarts仍0；其他四服务及外部PI指纹一致。本轮没有服务启停命令、真实推理或真实资源写入；变化触发者未核实，不归因、不介入。
