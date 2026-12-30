# WAR-169 P5b-3b4 实例回执与真实 Hive 租约验收（2026-12-02）

**限定 PASS；P5b-3 Gateway 自主维护门收口，允许进入 P5c-1 隔离 Agent 接入。** 不代表正式部署、真实模型/GPU、真实 cancel/free 或长任务已验收。

用户手动重启 WSL 后恢复 RTX4090 CUDA 通道，ComfyUI、Canvas Web/Agent/Gateway 自动恢复。按用户关于切换视频线与指定4090的需求，添加独立 systemd drop-in ~/.config/systemd/user/comfyui.service.d/4090.conf，Environment=CUDA_VISIBLE_DEVICES=GPU-96dab581-460c-8495-1f64-3edb36b3af91；先真实 CUDA 元数据查询确认唯一4090，无推理，再确认26条 Gateway 历史任务均终态、队列空、Hive 无租约，重启 ComfyUI 一次。未改原 unit 或上游代码。Windows/WSL UUID 和 PCI 地址 0C:00.0 一致，Hive gpu:0 指向4090。此配置只能固定 CUDA 设备选择，不能防止 WSL dxg 通道失效。原生缓存维护已获用户授权。Chrome Windows GPU 进程存在，不干涉。WSL重启原因未确证。

## 真实测试

- 既有候选 commit 10fc57cc2ef208253b7e7db9f6d19195c346b8fb；ComfyUI HEAD 10cdd12609eb17e8a90f2a2dd811b1c82f6107e7；8项源文件 SHA 匹配，源码契约 fixture PASS，现场 object_info 确认原生 PrimitiveString、SaveText。实际实例 127.0.0.1:8188|201ba55edc9647b3b06153d8a188b941|3148，cwd/环境/版本/源 SHA 验证；使用一次性测试 harness 调用未改动候选 gate/client/provider，显式且仅针对上述 invocation 的 receipt attestation；未启用正式 standalone verifier。
- 复用真实 journal 与内核 flock，maxPrompts=1、allowFree=false；唯一真实 CPU 图谱 PrimitiveString→SaveText，只执行字符串和文本文件写入，输出内容精确匹配。ComfyUI 原生日志 0.02s，harness 含健康/租约/回执/收尾约12.08s。输出保留在 ComfyUI/output/WAR169-P5b-3b4-5491d17d-9eb6-4c74-97a8-53d810a7fd5d/receipt_00001.txt。
- 唯一 POST acquire HTTP201，lease ea417321-3925-4c76-8b88-317624da3ed9；唯一 POST /prompt HTTP200，prompt 5cd40790-2832-496e-9f03-5e3a4acd9116，预分配 UUID、client、receipt 一致；v3 requestGraphSha256/acceptedGraphSha256 同为 d160594bb18540b49cfa45510b137d8e1dcb2b1b1246d26348b3d41604e29e69，terminal success，journal released；唯一 DELETE 原租约 HTTP200；lookup null、unresolved=0、最终 occupancy 0、队列空、健康正常。真实短任务无需 heartbeat；长任务与失败恢复仅先前隔离测试。
- HTTP trace 恰好三次写入（acquire/prompt/release），0 cancel、0 /free、0 模型推理、0 GPU 推理、0 正式切换。授权的一次租约已消耗。取消与主动 free 默认 deny，不为签收补做无必要的真实动作。普通原生 CUDA 查询/缓存维护允许，不声称完全无 CUDA API 调用。
- 正式根 d6b6731、I4e 0d05520、候选10fc57c 不变。旧/冻结 Gateway 源文件 1655/1655 各匹配；WSL重启后正式 web/agent/gateway PID417/415/416 active，未重新部署。ComfyUI PID3143脚本/3148监听，健康。
- 非本次回执阻塞：启动日志至少3个 custom nodes import failed（SeedVR2_VideoUpscaler、TE-Speed-MOSS、ComfyUI-llama-cpp_vllm），Breeze-TTS 文档警告；未修复，未证明历史是否已有。P5e 对实际需求及节点/资源/许可核对，禁止不必要的依赖安装。真实 cancel ID 不复用和原子 receipt 绑定仍未证；生产 verifier 配置及资源真实部署留 P5e/正式切换门。

## 接续

P5b-3a/3b1/3b2/3b2R/3b3 隔离与独立复核证据，加本次真实最小回执与租约闭环，满足 P4b 所定义的 Gateway 门限定范围。进入 P5c-1：原 Canvas Agent transport/UI 复用，先 mock read/command/project scope/取消；保护已有原 Agent、I4e、正式数据与认证，不新建替代 Agent，不调用真实模型，先检查 SDK 挂载点，若必须改宿主则先提出最小补丁决策。P5e 继续真实模型/GPU、资源/许可与实际 verifier 部署核对；P6 正式切换须用户授权。建议新对话干净接续。

证据目录：/home/sean/projects/canvas-lab-worktrees/war-169-gateway-maintenance-20261202/evidence/P5b-3b4-final
manifest SHA：a13d3f2e5d0536af86c2c2b05180f0fb5a4a4692d5a86805146f40df36d60017
