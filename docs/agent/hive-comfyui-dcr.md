# Canvas Lab｜Hive Resource × ComfyUI × ChatGPT/DCR 调用约定（v1）

本文件是 **Canvas Lab 业务调用约定**，不复制 Hive 的资源仲裁实现，不另建 Skill，也不修改 ComfyUI 或 Hive 生产代码。适用于 ChatGPT→DCR→Eric、Eric Codex 或 Canvas Agent 提交 GPU 工作流时。权威资源政策由 Eric `/home/sean/projects/hivemind/config/resource-backends.json` 与 `server/lib/resource-readiness.js` 管理；ComfyUI HTTP 契约由用户级 `/home/sean/.pi/agent/skills/comfyui/SKILL.md` 及其 `references/api.md` 管理。源代码随时可能变，以实时 inspect 为准。

## 一、优先复用 Hive 专门策略

`hive-resource inspect --for comfyui --json` 综合检查：**Hive0 的 `comfyui.service` 生命周期**、ComfyUI `/system_stats` 健康、`/queue` 当前任务、硬件采样、Hive 资源租约。Hive 在 ComfyUI 分支**不以总设备剩余 VRAM / utilization 简单拒绝**，因为模型常驻缓存可能由 ComfyUI 回收。默认 profile 需要 `gpu:0`；不能再把旧 X1 的 15 GiB 实验性预检视为 Hive 或 DA3 硬门槛。Hive 的 eligible 是资源层判断，不替代具体模型运行能否成功的验证。**本项目默认单生成测试还需 ComfyUI 队列完全空闲**；若 Hive 允许少量并发队列，不表示本项目单次 GPU 实验应挤入队列。

ComfyUI 由已存在的 `comfyui.service` 提供：不要从 DCR 启动第二个实例；服务确需启动时走 Hive0 的服务卡片/已有运维入口，并遵守当前授权。无特别授权不重启、不清队列、不 interrupt、不删除其他用户文件、不随意调用 `POST /free`。若在持有 **本任务真实 Hive lease**、队列经两次查询确认为零且无并发风险时，才可经过具体任务授权选择 ComfyUI 官方 `POST /free` 释放空闲模型缓存；`/free` 不是 Hive 守护进程提供的自动隔离能力。

## 二、真实执行者的身份与路径

| 执行者 | 租约路径 | ComfyUI 提交路径 | 已验证边界 |
| --- | --- | --- | --- |
| Eric Codex / Pi（具有真实 `CODEX_THREAD_ID` 或 `PI_SESSION_ID`） | 优先 `hive-resource prepare --for comfyui --owner <task> --ttl 600000` 及返回的 lease | 现有 `pi-skill-run comfyui workflow.py run --execute --lease-id <ID> --keep-lease` | 按用户级 Skill 和真实身份验证 |
| ChatGPT → DCR（**本身没有 Codex/Pi 主机会话身份**） | **先 Hive `inspect --for comfyui`；之后 `hive-resource lease acquire --owner canvas-lab-chatgpt-dcr-<task> --resources gpu:0 --ttl ...`**；再次 `occupancy` 验证 | 原生 ComfyUI HTTP API，沿既有任务工作流，提交之前记录意图 | X2 2026-11-19 真租约 + 原生 API 曾成功；**并不等同于成功执行带会话身份要求的 `prepare`/runner** |
| Canvas 内 Agent | 视其所在真实 Codex/Pi 会话使用对应身份、同样经 Hive | 符合其可调用能力的 Skill / MCP | 不因 Canvas Agent 已装 Skill 就假定当前线程真实通过 GPU 生成 |

不能伪造 `CODEX_THREAD_ID`、`PI_SESSION_ID` 或 `HIVE_CONVERSATION_ID`，也不能把 DCR 设备 UUID 冒充真实对话 ID。现有用户级 `workflow.py run --execute` 调用 `resource_identity.resolve_identity()`，DCR 无此身份时会在提交前失败。**这是 runner 对接缺口，不是 Hive 没有管理或 ComfyUI 模型 OOM。** 当前经过验证的 DCR 路径是 Hive 独立真实租约 + 原生 ComfyUI API；将来若升级通用 runner 支持由平台提供的真实 ChatGPT 线程凭证，必须先重新验证再改变规则。

### DCR 轻量助手（可选）

`docs/agent/scripts/hive_comfyui_dcr.py` 是*仅转发 Hive CLI 的调用辅助*：只做 `check / acquire / heartbeat / release` 与本地 receipt，不重写任何资源仲裁逻辑、不发送 `/prompt`、不控制服务、不生成图片。不调用它也可以直接调用同样的 Hive CLI。所有操作在 Eric 执行且需指定独立的任务证据目录；首次提交前保证租约有效且队列空闲。

```bash
# 只读检查，返回原始 Hive readiness 摘要
python3 docs/agent/scripts/hive_comfyui_dcr.py check
# 前提：有本任务明确的 GPU 生成授权和独占资源，任务证据目录为空
python3 docs/agent/scripts/hive_comfyui_dcr.py acquire --task WAR-96-X3 --run-dir docs/validation/WAR-96/<new-run>
# 成功后从 <new-run>/hive-dcr-lease.json 取 ID；生成期间定期 heartbeat
python3 docs/agent/scripts/hive_comfyui_dcr.py heartbeat --run-dir docs/validation/WAR-96/<new-run>
# 仅在已确认该 lease 下所有生成终止（包括不确定提交回查）后释放
python3 docs/agent/scripts/hive_comfyui_dcr.py release --run-dir docs/validation/WAR-96/<new-run>
```

这些只是接口示例；**不能擅自执行示例的 X3 生图**，也不得将一次 `check` 当作真实 GPU 推理通过。未核实正在运行的 workflow 终态时，不自动释放 lease 或重新提交，记录待恢复状态并持续处理；TTL 过期也不代表 ComfyUI 计算被终止。

## 三、每次 GPU 工作流的严格执行顺序

1. 确认用户授权、输入冻结、当前 ComfyUI 实例、工作流节点及模型文件版本。先 `hive-resource inspect --for comfyui --json`；检查 `execution.status` 和 blocker，非 eligible 不提交；检查本任务的单次实验通常要求 `/queue` 空。
2. 经 Hive 取得真实 `gpu:0` lease（Codex/Pi 优先 `prepare`；DCR 使用既有 `lease acquire` 并验证），输出 leaseId / owner / TTL 到本任务 receipt。资源未知时停止，不能只凭 `occupancy={}` 判断全局可用。
3. 提交前重新核验 lease、ComfyUI 队列与工作流的所有图像上传校验。对 DCR 原生 API，冻结实际 `request.json`、`workflow.json`、输入 SHA、seed/模型参数，写 **before-submit** 意图记录，然后只发 **一次** `POST /prompt`。
4. 保存 `prompt_id` 和实际 `/history/{prompt_id}` 终态及 outputs SHA。若 POST 超时或掉线，先查队列 / 历史 / receipt，**不得不确定时重试**。单张图片成功，不代表其风格/关系/DA3 深度验证通过。
5. 长任务续租 `hive-resource lease heartbeat <ID> --ttl <ms>`，即使 HTTP 客户端断开，也须检查在途执行。只有确认全部工作及子进程结束时，才 `lease release <ID>`，并回查 Hive occupancy。其他人的 lease、队列与服务禁止改动。

## 四、证据边界与验证

- **X1**：没有 DA3 Base 实际 OOM；先前 15 GiB 人工门槛致提交前阻塞，DA3 根本未执行。
- **X2**：使用同一 Eric 4090，经官方闲置缓存卸载后 7.9→17.3→22.3 GiB，原生 ComfyUI 实际单次 Qwen 提交成功；此前 Codex/Pi 身份限制的 runner 在提交前失败。证据：`docs/validation/WAR-96/controlled-x2/README.md`。
- **本文件的 v1 适配**：只复核当前 Hive readiness 与安全 lease 转发，不运行新模型，不修改 ComfyUI/Hive/Canvas Agent 生产代码。后续真正使用仍必须按具体任务保存工作流与生成证据。

## 五、Canvas 实验展示（与 GPU 执行互相独立）

客户端截图已证实画布的「选择节点」包含 Markdown、SVG、HTML、便利贴、组、导演 Beat 等节点。**不是只有 TXT 可用**。然而 2026-11-19 当前 Canvas Agent API `src/canvas/schemas.ts` 的 `nodeTypeSchema` 仍只接受 `text / image / config / video / audio`；**经浏览器安装插件 != Agent 能直接创建插件节点**。未验证的专用节点不能强行走 `canvas_apply_ops` 冒充成功。

后续新独立实验在 Canvas Lab 当前共用画布上使用 `docs/validation/WAR-96/canvas-index/experiment-number-registry-v2.json` 分配固定递增的 **007、008…**。在 Agent 原生工具能力下，**每个实验默认只添加一张文本标题卡**（字号 28–32，内容首行是 `007 · WAR-96 / X3`，下行短标题，其他媒体/数据节点另计），用一次批量 `canvas_apply_ops` 提交，成功后回读。浏览器端若已启用 Markdown 插件，可用 Markdown 单卡的标题层级来组织说明；不能宣称当前 DCR Canvas Agent 已验证创建 `markdown:doc`。未来若正式扩展 agent 节点类型，再改为一张 Markdown/结构化卡，避免两张编号 TXT。**001–006 已在用户授权下合并为每组一张原生 TXT 标题卡，原始图片与研究结果均未改动；详见 `canvas-index/reflow-v2/README.md`**。
