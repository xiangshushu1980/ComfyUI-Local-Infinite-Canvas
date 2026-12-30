# WAR-169 P5b-3b4 真实能力最小验证：前置阻塞（2026-12-02）

## 结论

**BLOCKED，未进入真实执行。** 用户授权一次真实 Hive 租约及小型无模型 CPU 工作流，禁止 GPU 推理、真实取消、自动显存释放、正式切换。该授权尚未消耗：0 acquire、0 prompt、0 heartbeat、0 release、0 cancel、0 free；未启动或重启服务、未改候选代码、未修改正式配置，不把只读检查当作真实能力 PASS。当前候选仍 10fc57cc2ef208253b7e7db9f6d19195c346b8fb，P5b-3整体仍未签。

## 实际检查

- Eric 上共享 ComfyUI systemd active，MainPID 433（启动脚本），实际端口 127.0.0.1:8188 listener Python PID485，InvocationID aec0a60425f34490b9a454cc5f772ad5；启动时间 12:39:53 CST（日誌时区显示 CST），当前启动参数未包含 --cpu。ComfyUI HEAD 10cdd12609eb17e8a90f2a2dd811b1c82f6107e7；上一阶段四份相关文件 SHA 全一致。
- Hive inspect 2026-12-02T13:31:27Z: runtime running，workload idle，leases {}，hardware known，execution blocked，reason API_NOT_HEALTHY。独立 GET /system_stats 复现 HTTP500，Content-Type text/plain；服务日志明确 server.py:795 → model_management.py:325 → torch.cuda.mem_get_info → torch.AcceleratorError: CUDA error: unknown error。非候选 Gateway 所致，根因尚未诊断。不可绕过 Hive 健康门，也不为测试自动启动/重启共享服务。
- 同一时刻 Hive RTX4090 指标 963MiB/24564MiB、46% utilization，不能从租约空或队列空断言 GPU 空闲。未发起额外 GPU 计算或释放。后续 occupancy 再查仍0租约；未创建正式执行账本。无租约冲突也不等于可用。
- live object_info 确认 PrimitiveString 和 SaveText 存在，计划两节点图谱保存在 evidence/planned-cpu-graph-NOT-SUBMITTED.json；只做字符串和小型文本输出，未提交。代码显示普通 worker 执行之后 need_gc=true，之后可调用 soft_empty_cache；共享 GPU 模式下即使节点本身仅 CPU，也不可保证不会触发 GPU cache housekeeping。因此严格禁止 GPU/自动显存释放时不应拿当前 GPU-mode worker 强行试验；此与 Gateway 不调用 /free 是不同边界。
- 正式 Canvas Lab root HEAD d6b6731e44b21260885160bd9e6825a7ed274143、I4e 0d05520c44bd6c2547fa4a77cf081cce8c1f2b37、web/agent/gateway/comfyui service PIDs 432/430/431/433 及启动时间未改变。未启用真实 verifier，不放宽准入。

## 接续与决策

P5b-3b4 保持 In Progress / BLOCKED，先解决实际共享 ComfyUI CUDA 健康异常。建议仅在确认所有外部工作均已结束、队列及资源安全并获得共享服务维护授权后，诊断并视必要性重启现有 ComfyUI（不是正式切换）。重启本身可能清除原模型缓存，故不在本轮现有授权内擅自执行。健康恢复之后，明确用户禁止的自动显存释放是否仅指 Gateway /free 或包括 ComfyUI 内部正常 cache housekeeping；若后者，另行设计隔离 CPU-only 实例及其资源绑定测试，不把其结果冒充正式实例验收，不更改正式服务配置。待满足约束后续用本轮未消耗的一次真实租约授权，禁止重复 acquire；其他资源/变更需单独授权。不因阻塞跳过 P5b-3 真实门进入 P5c。若需将健康修复独立成维护任务，先查已有任务避免重复登记。

证据目录：/home/sean/projects/canvas-lab-worktrees/war-169-gateway-maintenance-20261202/evidence/P5b-3b4

manifest SHA：0e8992fc119c88fa98d741e976d744baeb374d0beeb8bad8a56b70be3107ba4b
