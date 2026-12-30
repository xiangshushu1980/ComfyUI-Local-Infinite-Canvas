# WAR-169 · P6c-C3c · 三后端内存准入接线与定向验收（2026-12-12）
状态：接线定向 PASS；未合 main、未部署。下一 C3d 完整回归及 Astra 6.3 Medium 独审。

## 输入及实施
C3b 64645238f3d3851e428832a907e1f3ccbd0eae1d；C3c 候选 a410720c4cc7062f7f8cf0b8dbbf02049bedf230。main 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5 不变，两树 clean。仅候选复制 main 已有依赖目录和相对 workspace 链接，无安装、无正式依赖变化。
- Comfy 原生：新计算 beforeSubmit 进入现有 gate，持独占租约等待，随后重查队列、实例、receipt attestation、GPU admission 及 lease；确定未 dispatch 的取消仍走 C2 settlement。原生真实配置和 CPU receipt 证明路径均接入；free/cancel/terminal/recover 无内存 hook。内存拒绝传播暂停原因，释放空 attempt journal，不自动重新生成。恢复原任务不重入 submit；旧 Gateway 独立服务未激活、不另行迁移。
- Comfy 冷启动：复用原有启动租约、独占核验和 systemd 行为；用可注入 IO 验收真实控制流，内存等待后重查 GPU、Tela、Comfy stopped/listener、租约、取消。已有服务不重启，由 submit 检查。未启动则只清理自身有效租约，不停止外部实例；已启动仍使用原 C2 stop/terminal 检查。准备阶段新增 shutdown AbortSignal，既有用户 cancel waiting-only 语义不变，不对已发送 prompt 强行取消。
- Tela：stop idle Comfy 属于释放，之后才进行 cold start 内存等待；启动/Render 两个新计算位置分别检查；等待后复查 GPU、租约、取消、实例，保留 onDispatch/InvocationID/ready/auth guard。render 的轮询/下载/DELETE 不绑定内存门禁。正常或取消仍按既有 stop/terminal/release。
- Strata：C2 lifecycle 增加可注入 waitMemory，冷 load 与每次新 inference（含 resident warm）前检查；之后重核健康、GPU/idle、有效租约；真实 IO 复用已注入 fetch；FIFO drain/unload/recover/lease release 不查内存。现行外部 PI 仅只读核对，未修改其代码和配置；候选共享包仍需未来批准激活。无新 Controller、无阈值/Swap/WSL/模型参数变化。

## 定向验收
最终 Gateway execution/recovery 71/71，Server module/lifecycle/real IO/protocol/config 126/126，真实隔离原生 host 定向2/2；合计199/199（包含C3b 27项；本轮新增35项），0失败/跳过/取消，三次命令均exit0。初轮Server102通过；增量故障注入覆盖拒绝与正常释放、丢ACK恢复、已有终态receipt保留、等待期间失租约/外部实例/GPU/queue/取消、receipt attestation漂移、Tela冷启和Render分别拒绝、Strata resident与冷载/推理、真实HTTP mock及native paused重启不重发、shutdown取消准备。所有网络 fixture 隔离，不使用真实Hive/GPU。初轮tsc发现新 Comfy IO admit 返回类型与Promise<void>不匹配，已修复；最终tsc exit2，与main原三诊断逐字节相同。本轮不是 C2 全量回归，不声称原104+193已新鲜通过。

## 限制与下一步
内存准入是就近采样、非原子运行授权，之后仍执行原 C2 资源核验；不能保证采样与实际 OS/HTTP 副作用之间完全没有竞态，不扩大既有运行中 watchdog 或控制器。C3a 的历史 C2 原始证据目录定位缺口仍待 C3d，完整原104+193及附加回归、测试名称覆盖、固定SHA可重建候选包、Astra 6.3 Medium 独审尚未完成。C3e 必须经用户批准后方合 main。真实GPU、外部PI迁移、服务重启、正式部署另行批准。四服务 PID/NRestarts、外部PI指纹前后相同，无生产资源写入。

## 证据
evidence/p6c-3c-20261212-yv11Uz/SHA256SUMS。保留初轮和最终日志、初轮类型错误、整改后tsc、源码diff、提交及服务/PI指纹、命令和新测试清单。
