# WAR-169 · P5e-NG5-R2 实施接续检查点（未验收）

2026-12-03 23:43:27 +08 / Eric。用户明确要求连续推进 R2/R3/R4、复用旧 Gateway、保护体验工作区及素材、不重复生成、不提前正式部署。依据 Linear WAR-169、NG5-R1 报告。隔离候选 war-169-native-generation-20261203 起始 HEAD a3aabbef2c0b819f2a26ae9269c8dc6ed665d178，既有未跟踪 plugins/canvas-lab-gateway/node_modules 保留。

跨 Gateway/Server/Workbench 的实现采用 Eric 本机 Codex gpt-6.2-sol Medium、workspace-write、approval never、ignore-user-config、MCP 空；禁止真实 prompt/upload/lease/cancel/free、禁止修改运行预览和正式服务及其数据。实际 shell PID 98357、Codex PID 98368，23:38:51 启动；23:43:27 已运行 4m35s、尚无 exit 文件，HEAD 未变。已见候选未提交改动：system-stats（GPU 标识/陈旧读数）、local-workflow-status、只读状态 HTTP 契约、preview-hub/comfy-client 严格 prompt/client 绑定与提交前订阅、task observation、Workbench local-task-progress。仅中间源码观察，不是功能验收。尚未确认环形 UI、R3、构建/回归、R4。

原始执行记录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-NG5-R2-R3-20261203/（prompt.md、start.txt、events.jsonl、stderr.log、result.md；结束后核查 exit/end.txt、最终 SHA/测试日志，日志仍写入时不冻结 manifest）。接续先核实该现有 Codex 是否退出，禁止重复启动 Agent 并行写同一工作树；若已退出按实际 diff/结果验证 R2/R3，未通过不更新预览。R4 仅在测试通过后检查 lease/queue/owner 和客户端，保留同一体验 workspace 与既有用户新增节点/素材，再更新隔离预览；canonical 正式部署另行确认。

只读实际探测：ComfyUI 0.46.2、队列 0/0；目标 RTX 4090，PATH 内 nvidia-smi 不存在，WSL fallback /usr/lib/wsl/lib/nvidia-smi 成功，瞬时 16436/24564 MiB；Comfy allocator 独立口径。23:43:27 原 preview PID92388 active，正式 Web inactive。未启动旧 Gateway 或新真实执行器，未重复生成，未操作现有体验数据/素材及正式服务。
