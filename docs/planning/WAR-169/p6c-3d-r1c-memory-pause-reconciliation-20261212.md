# WAR-169 · P6c-C3d-R1c · 释放异常后暂停原因保留及第二次准入故障覆盖（2026-12-12）
状态：R1c 定向 PASS；R1a/R1b/R1c 实施完成，进入 R2 固定SHA累计全量回归与Astra 6.3 Medium独立增量复审；尚未审核接受或批准合main，不部署。

## 基线及实现
输入 2440e28f218af5641aeed42f5cfe49c17b1b1873；候选 f368caf2161299daee6a15d65f3f889d87fab55e；main 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5 未改变，两树clean。4文件85新增3删除，生产仅local-workflows.ts。
- 先复现真实隔离native HTTP内存拒绝+release ACK丢失，零prompt及已释放空journal，但任务failed而非paused，原代码新增负例0/1（预期失败）。
- 在comfy.submit异常处、gate.run finish前独立保留同worker的HiveMemoryAdmissionError；正常失败分支验证journal绑定（若存在），或same-worker恢复证实original run released且零attempt后才恢复原始内存暂停原因。保留R1b用户取消优先级；未知lease/释放、未知已提交状态仍优先对账。未改gate release/recover、任务记录schema、阈值/轮询、持久化机制，不自动重放。原因只在原worker内保存，跨进程恢复仍使用原有中断/不重放语义，不承诺跨重启保持memory detail。
- Tela第二次render memory wait：注入替换运行InvocationID、租约失效、外部GPU进程；实际start/ready/render/stop adapter使用隔离fixture，零render。替换/租约丢失不stop、不release；GPU冲突仅stop已证明自有Tela，未证明GPU空闲不release。
- Strata resident inference memory wait：真实HTTP adapter fixture在第3次采样（首轮两次后resident下一次）修改实例、删除租约、注入foreign GPU。三者零新execute、零新增load、零unload/DELETE，faulted保留原归属证据；不操作陌生实例/租约。覆盖Astra要求的6个故障点。

## 验收
R1c首轮8/8通过；最终累计定向269项=252pass+17条件skip，0fail/cancel（Server185项=168pass+17skip，Gateway81/81含preview，PI adapter3/3）。本轮新增8项，R1a13+R1b8+R1c8累计29项新增测试；尚未完成全部C3d基线471通过名集的累计验证。tsc exit2与原C2三条诊断逐字节一致；完整SHA独立双包逐文件一致，7/7 exports、5/5 hash，未安装。保留原负例、最终日志、命令、源码diff、commit和包。
R2 以C3d原证据95/95及固定SHA 471pass+17skip为新鲜基线，重跑全测试族、同组逐名比较及补充preview/progress，保持之前62项新增和本次29项，不把条件skip视为通过。原C2历史297项证据缺口仍明确。随后由Astra 6.3 Medium read-only review b387148..新SHA及关键边界、真实测试摘要，未经ACCEPT及用户批准不得合main。

## 现场
四正式服务PID/NRestarts、外部PI server/bundle SHA前后一致。无真实GPU、Hive写入、服务启停、PI迁移、生产配置/数据、部署、合main、push；所有故障用隔离fixture。证据 evidence/p6c-3d-r1c-20261212-lQFP6W/SHA256SUMS。
