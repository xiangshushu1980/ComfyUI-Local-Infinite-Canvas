# WAR-169 · P6c-C3d-R2 · 全量累计回归与 Astra 独立增量复审（2026-12-12）
状态：累计回归 PASS；Astra TARGETED-REVISION（1 P1 + 1 P2，0 P0），不接受合main/部署。下一 R2a 定向复现并修复CPU proof准备取消的未确认custody、原始拒绝原因优先级，再累计回归和独立复审。

## 固定基线与实际回归
候选 f368caf2161299daee6a15d65f3f889d87fab55e，tree ae303ee552fa522a163da424c7eaeac1cdc2d72b；main 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5；两树clean，无源码更改。复核C3d/R1a/R1b/R1c原manifest 95+45+38+40=218/218。沿用固定C3d新鲜测试族，Gateway以git archive固定SHA及C2现存依赖私有副本执行；无安装。全测试组env -i、私有HOME/TMPDIR/XDG、测试模式、超时限制。Node版本及实际命令保留。回归127.22s。
- 原471通过逐组逐名multiset全部保留，17原skip逐名一致；新增R1a13/R1b8/R1c8=29/29，匹配族500通过/17skip；补Preview5/5，最终522项=505通过、17skip、0失败、0取消。
- Server基础51、H3基础1、Director142、Server资源183、Gateway93、PI3、native25+17skip、progress2、preview5。
- tsc exit2，原C2三诊断逐字节一致。固定SHA双包diff -r一致、7/7 exports、5/5 hash，未安装。
- 历史C2原297项原始日志缺口仍存在；本轮证明新鲜C3d 471名集，不将条件skip计作通过。原始日志/compare脚本/comparison.json/包/输入SHA保留。

## Astra 6.3 Medium 独立增量复审
codex-cli 0.177.1，真实调用 gpt-6.3-astra medium，read-only ephemeral、独立空目录，无工具/命令/文件写入事件，exit0，turn.completed，97s，input100158/cached9472/output3404/reasoning47 tokens。原审阅b387148、增量差异、关键源码、实际回归摘要均输入，保留原review、events、input、stderr。静态独立评审不是独立实测。
- 原P1 freshness 已 RESOLVED；实际Comfy fetch、冷启动、Tela start/render、Strata load/execute边界及PI候选打包通过；C2资源、持久intent/FIFO恢复、cleanup独立保持。
- 原P1原生cancel PARTIALLY RESOLVED。新剩余P1：on-demand CPU receipt proof在持租约等待期间heartbeat失败置reconcile，随后用户abort。gate.finish在reconcile返回且保留未确认租约，gate.run保留原取消错误；activate的finally suspendClosedRun停原heartbeat，无普通任务record；submitLocal可能返回MODEL_TASK_CANCELLED、cancel返回204，实际未确认custody。修复要求：只在无proof journal或已验证绑定且released空attempt时确认取消；未确认优先custody pause/waiting-only，适用时复用既有恢复接管或保护，不能无条件DELETE、重放、加控制器。真实隔离proof gate故障注入（heartbeat失败+cancel，零POST，未确认不报取消，核实journal/heartbeat/恢复归属），同时成功清理正例。
- 原P2 release ACK丢失后内存原因恢复 RESOLVED原反例。新P2：原始memory refusal后释放ACK丢失，reconcile期间才收到用户取消，空released journal分支先检查当前signal.aborted，晚到取消覆盖已保存的memoryRefusal；普通释放分支按原始原因判断，语义不一致。记录原始准入失败一次，确认释放空journal后统一优先级；新增延迟reconcile+晚取消保持内存pause，保留真正取消+lost ACK通过。未确认custody优先。
- 0 P0、1 P1、1 P2，TARGETED-REVISION；不将测试通过当成独审通过。原review对caller-internal execute之后、真实GPU、PI迁移、standalone Gateway、部署及C4不作结论。

## 现场边界与异常
Web、SIWC、Strata backend PID/NRestarts未变，外部PI server/bundle SHA前后一致。Strata Caller在本轮期间由PID33466变为inactive/dead（19:54:02 CST，Result=success，退出码0，NRestarts=0）。只读journal核实19:54:01 unload成功、status idle none，19:54:02 caller exit no resident backend idle。未判明触发卸载/退出的调用者；不声称所有服务PID不变，不将正常退出归因于本轮或其他任务。此次执行命令无显式生产启停、真实推理、Hive资源写入、PI安装、合main、push或部署，所有测试在隔离环境。未擅自恢复Caller。现场差异和日志保存；后续切换前重新核实。
R2a未通过独审及用户合并审批前，不进入C3e。证据 evidence/p6c-3d-r2-20261212-QevhrS/SHA256SUMS。
