# WAR-169 · P5b-3a 前置核查：旧维护路径缺口（2026-12-02）

**缺口已复现，P5b-3a 未通过。** P5b-2d3b 11/11 综合回归限定 PASS，v1 HEAD a7b4e60eea1b9d58b217fcf6b456c21cb324773c。此处不因创作路径 mock 通过而开放生产。

## 证据

使用原隔离副本的实际 update.js/config.js，经 run-v1-isolated.sh 运行独立 probe，仅在 namespace /tmp 新建并删除合成目录；没有真实更新、网络请求、服务重启、推理/GPU。脚本断言：
1. updateEnabled=false 时 applyUpdate(dryRun) 返回 update_disabled。
2. 同一配置直接调用 recoverWorkflowBackups，合成工作流 LIVE 被 OLD-BACKUP 覆盖。
3. 同一配置 restoreInterruptedUpdate 将 LIVE-SECOND 覆盖为 PENDING-BACKUP。
4. 删除测试进程 URL 环境覆盖后，loadConfig 仍保留第三方 update/index 默认地址；仅读配置未访问这些地址。
服务端实际 createGatewayApp 启动时无条件调用 recoverWorkflowBackups；POST /api/update/recovery/restore 无禁用检查；checkForUpdate 在禁用下仍可检查远端。resources.refresh(forceRemote=true) 和本地索引缺失时存在远端/缓存回退。静态证据和函数实际复现，不声称真实正式服务发生覆盖。
证据 /home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202/evidence/P5b-3a-preflight/，manifest SHA 60aeea54056d4e6c29fbef2bac341390aa936ac97d6ff6fc991d1d636c0b04a9。原/隔离 Gateway 1655/1655 SHA一致；三服务与回归结束状态一致，无隔离端口残留。

## 接续

下一步在干净对话完成 P5b-3a：按 P4b 冻结范围，以原隔离副本为只读来源、独立服务候选迁入自有版本分支。先核对 tracked/资源/许可/相对依赖，避免提交 node_modules 或数据、盲目搬运大资源；不得修改原 Gateway 或正式启动。独立模式默认禁用整仓更新、启动恢复和手动恢复/应用；本地自主资源索引刷新不隐式远端覆盖，保留必要只读状态及显式授权资源下载路径。对照复现脚本验证合成文件不变及无远端访问；保留通用 API 回归。然后 P5b-3b 共享副作用门：原 comfy-client submit/cancel/interrupt/freeMemory 及 runner/optimizer/interpolation/OOM/任务取消调用点，明确请求身份和租约、实例、次数、未知提交与终态，用 fake lease/loopback 实证。既有 Hive 仲裁和 Director native H3 保持；禁止伪造身份/申请真实租约/GPU；真实取消和生产切换另验。不能用临时环境 marker 作为生产资源授权。

用户已授权无实质错误连续推进自动测试，不需每步用户点网页或确认；本停靠是实质维护缺口和新的代码边界，建议清洁上下文后自动接续，保留原始证据。无正式合并/部署/推送。
