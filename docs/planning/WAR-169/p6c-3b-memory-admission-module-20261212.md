# WAR-169 · P6c-C3b · Hive 内存准入模块恢复（2026-12-12）
状态：模块定向 PASS，尚未接线、未合 main；下一 C3c。

## 恢复与整改
输入 main 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5，候选 64645238f3d3851e428832a907e1f3ccbd0eae1d。从 C3a 已核对的 P6a 保护字节恢复 hive-memory-admission.ts（原 SHA 2875dda1262e763d12b90218e604c354ddcb0385e7ef1c7d2b0916413c7f3c28）。仅模块及专用测试两个文件提交。保持 Hive 权威分类、全部五个数值字段校验、normal/warning、critical/unknown、20s总等待、2s轮询及单请求上限、10s样本有效、2s未来容差。未调整阈值或模型配置。
旧模块实际失败 6/6：超时后正常结果、截止时额外读、恰好截止误放行、墙钟回拨、未缩短剩余HTTP预算、等待中取消原因丢失。最小修复：生产 elapsed 使用 performance.now，sample age 使用 Date.now；读取前后验证 deadline、按剩余预算限制真实 fetch（含 body），caller signal 与请求超时合并且 body 返回后检查，sleep 中保留取消原因。注入 fetch 便于隔离与 C2 real IO 复用。不新增资源 Controller，不进入清理链。

## 验收
旧版定向6项 exit1，修正后完整新模块27/27、0 fail/skip/cancel，exit0，总耗时6237.75ms（Node v24.18.0）；含 fake clock、非法/缺失字段、采样时效边界、normal/warning直接准入、critical/unknown恢复及持续、取消、deadline、HTTP非2xx、真实回环随机端口不完整body超时并恢复。回环 fixture 约4.016s，503模拟约2.001s；无真实 Hive/外部网络请求。候选本地复制原 zod 版本并链接自身 shared，测试只读复用 main 已有 tsx loader，无依赖安装。完整候选依赖、C2全回归及 typecheck 留 C3d；无真实后端接线验收。真实 fetch 是合作式取消；事件循环长阻塞时不能保证物理墙钟准点，但超出总体截止的返回不能授权。无内存 watchdog。

## 边界
main 与候选 clean，正式四服务 PID/NRestarts 与测试前一致，外部PI server/bundle指纹一致。没有 GPU、Hive 写入、卸载、重启、部署、PI 修改、main 合并或推送。C3a 历史证据定位缺口仍待处理，不重复声称 C2 新鲜通过。C3c 分 Comfy（含冷启动/submit）、Tela、Strata 最小接线；等待后复核 C2 租约、GPU、身份和取消；禁止 free/recovery/drain 内存阻断。新计算含热驻留 run；仅已批准范围，真实迁移/部署另批。

## 证据
evidence/p6c-3b-20261212-BM59fC/SHA256SUMS。原始旧失败日志、模块测试、源码差异、commit、环境、服务及PI前后指纹。
