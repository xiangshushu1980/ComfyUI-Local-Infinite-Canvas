# WAR-96｜Hive-ComfyUI DCR 轻量适配只读与短租约烟测

**执行机器**：Eric。**任务边界**：验证 Hive ComfyUI 专项 readiness 与 ChatGPT→DCR 无 Codex/Pi 身份时的合法 lease 生命周期；**没有执行 GPU 模型推理、没有调用 ComfyUI `/prompt`、没有重启服务或修改生产代码**。

## 证据

- `hive-resource inspect --for comfyui --json` 由 `docs/agent/scripts/hive_comfyui_dcr.py check` 转发：`readiness=eligible`、`runtime=running`、`workload=idle`、Hive leases `known`，队列 0/0。
- `docs/agent/scripts/hive_comfyui_dcr.py acquire --task WAR-96-DCR-SMOKE --ttl 120000 --run-dir docs/validation/WAR-96/hive-dcr-adapter-smoke-20261119`：Hive 实际授予 `gpu:0` lease `22dc5a34-2d8f-40aa-a9b5-d92aadbf1a72`，owner=`canvas-lab-chatgpt-dcr-WAR-96-DCR-SMOKE`，未使用或伪造 `CODEX_THREAD_ID`。
- `heartbeat --ttl 120000`：Hive 响应续租成功。
- `release`：ComfyUI `/queue` 检查 0/0、lease owner 与 resources 经 occupancy 验证，释放成功，复查 `hive-resource occupancy` 租约数 0。

原始证据保留：`hive-dcr-preflight.json`、`hive-dcr-lease.json`、`hive-dcr-released.json`；本目录只服务 WAR-96 验证，不覆盖其他历史实验，也不把烟测写成模型执行成功。

## 结论与限制

**PASS（仅资源接口）**：ChatGPT→DCR 可以直接使用 Hive 现有的 ComfyUI 专用 readiness、真实 GPU lease acquire/heartbeat/release；不需要新 GPU 管理 Skill。该适配目前不尝试打通 `hive-resource prepare --for comfyui` 与现有 `workflow.py` 的真实 host session identity 契约，因此并非宣称通用 runner 已被 ChatGPT 验证。实际 Qwen / DA3 / H3 提交仍必须按 `docs/agent/hive-comfyui-dcr.md` 完整执行准备、单次提交、history/recovery 与 terminal release。

未来若 Canvas Agent 正式支持插件类型创建，可按用户截图改用 Markdown/SVG/HTML 做实验标题/展板；当前注册表编号仍为 `001`–`006`，下一独立实验 `007`。
