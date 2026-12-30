# WAR-169 · P6c-C3a · 内存准入来源核验与候选基线（2026-12-12）
状态：C3a 静态基线限定 PASS；C3b 待实施。没有修改应用源码、执行测试、真实 GPU/Hive 写入或部署。

## 输入与保护
Linear WAR-169 当前 C2 main 整合记录一致，近期评论为空。main 和新建候选均为 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5，tree d486ef2d72ca003f48aacf173f38083bdd41f4ee，均 clean。候选分支 war-169-p6-c3-20261212，目录 /home/sean/projects/canvas-lab-worktrees/war-169-p6-c3-20261212。P6a manifest 4/4，WAR-179 五份受保护文件及历史工作树原字节 5/5 对照通过；四接线差异从原未提交文件与 b8379da 基线重建保存，不覆盖保护文件。C2 main 和 R4a 报告 SHA 与 Linear 一致；此前 104+193 核心与附加回归数字仅引用历史验收，未重跑。此前 R4a/main 原始证据目录按报告相对路径及项目/治理目录查找未定位，C3d 前补定位或用固定 SHA 新鲜回归补证，不把报告当原始日志。新树尚无依赖目录，后续沿用隔离依赖方案，不改正式依赖。

## 接线取舍
- 历史模块 Hive 为阈值权威，Normal/Warning 通过，Critical/Unknown 等待后暂停；20s/2s、10s freshness、未来偏差 2s。保留数值字段合法性检查。历史代码在 read 返回后先判断状态再检查 deadline，可能接受超时后的好样本；测试中明确 deadline/cancel 与每次 HTTP 预算，避免等待无限延伸，不调整 Hive 阈值。
- C2 的 hive-execution-gate.js 已在 submit 专门调用 verifyGpuAdmission(lease)，并前后 verify；free、cancel、reconcile 独立。不能原样覆盖旧 wrapper（旧版遗漏 lease 参数且先 GPU probe 后等待）。只在新 submit 执行内存准入，等待后复核原 GPU admission(expected lease)、实例、取消及租约；保留 C2 proven-unsent settlement 与未知 ACK custody，正确传播 MODEL_TASK_PAUSED。恢复路径不再调用新计算门禁。
- Strata C2 已拆分 strata-real-io 与 lifecycle；通过可注入的准入 hook 和现有 live/health/GPU/idle 检查接入，不还原旧 realStrataLifecycle，不改 FIFO drain/lease protocol。新计算包含 resident 新 run 的实际推理入口，冷 load 前另需检查；不把内存当运行中 watchdog，不进入 unload/drain/recovery。现有 Canvas Strata 真实路由仍未启用，不提前 C4/C5。
- Tela：启动前等待后再核验 GPU、租约、取消和实例归属，保持 onDispatch/InvocationID/未知 ACK。render 是独立新计算，加载后再检查，release/stop 无内存门禁。Comfy 冷启动 ensureComfyForGeneration：保留独占租约、GPU/实例验证与未启动清理；评估 prepare 的取消信号传递及确定未启动时的释放；已有运行实例的任务由 submit 再判定。
- 外部 PI 当前 server.mjs 的 io.load 包装已直接 GET 同一 Hive memory-pressure endpoint，冷加载 20s/2s、年龄 -2s 至 10s，normal/warning；仅时间/状态判定，未校验全数值字段，warm run 未见独立采样。当前仅源码核查，未真实运行，未修改或迁移外部 PI。现行候选 package 的接线仍以未来审批激活为边界。
- Hive 只读采样及实际服务 PID/NRestarts、PI 指纹保存。当前正式 Web release 仍 unified-0d7064a-war187；不启动/重启/卸载或发放 activation。

## 分阶段检查点
C3a：来源/基线/接线审计，本报告；C3b：模块及 fake clock/HTTP 故障注入（fresh/warning、critical 恢复/持续、unknown/字段非法/过期/未来、取消/在途超时和 deadline）；小提交。C3c：按上述三后端分组最小接线，重点等待中失租约、取消、GPU/实例变化、明确未发送、warm 新计算、free/recovery 独立；保留原 C2 safety tests，新增定向反例。C3d：隔离复跑原 104+193、附加套件及新增测试，逐名对照，tsc 基线诊断对比、固定 SHA 产物，Astra 6.3 Medium 独立增量审核。发现问题先定向修复并复审。C3e：冻结差异、证据与回滚点，用户批准后才 fast-forward main。不提前 C4/C5/C6；真实 GPU/外部 PI 迁移/服务重启/正式部署均另批。

## 证据
evidence/p6c-3a-20261212-PGP6kM / SHA256SUMS。新候选无应用代码修改；已选取 C3b 下一步，不新增 Controller，不修改内存/Swap/模型配置。
