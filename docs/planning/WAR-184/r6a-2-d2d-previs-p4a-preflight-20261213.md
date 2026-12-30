# WAR-189 Previs · P4a · 实际预检与资源准入阻塞
2026-12-13。用户明确进入 P4a，视为 P3 所列独立实验范围获准；不扩展到共享资源治理、安装或其他模型。P4a 部分完成、运行阻塞，不能标 PASS。P3 权威协议 r6a-2-d2d-previs-p3-e01-plan-20261213.md SHA256 d4bbe89d1a71f8e3995985be68ff266e8843da1f073cba6136cc6b606f2b9f9d。
## 已完成
- Eric DCR 在线；3d docs/blender-mcp-pool.md 和 hive-resource/SKILL.md 本轮读回。历史 2026-11-22 已真实验证 Blender 5.3.0 + MCP 2.3.1/addon 2.0/protocol16 的隔离、场景读取、执行、look，池9879–9899；并非本轮 live。当前 venv 实际查询 mcp-for-blender=2.3.1。3d AGENTS 强制 MCP-only。
- 独立目录 /home/sean/projects/3d/.production-runs/war189-previs-e01-20261213/ 新建成功，vendor/ 和 preflight/，不覆盖既有文件。
- 真实 git ls-remote 确认 Scenario HEAD a0dcdb3e8fddec61804d28351c930729b98ea398；按固定 SHA 下载 LICENSE、bx_blockout.py、bx_kits.py。MIT Copyright 2026 Scenario Inc.。SHA256: LICENSE 26f54ae8c2f3d1fb0e3f810a599e6fb51852d1f176b97578961826be3bb98cef；bx_blockout fd5011762c6c58b51495a21522be6d572d47dd574510eedba47c0e1742a3e95a；bx_kits 17cc4ea523106604c07327a291a921cdff2c20636896d2d8b84724fff7c9a992。源文件 AST 可解析，分别758/1239行。检查 imports、主要调用与关键函数，发现本地 bpy/bmesh/mathutils/标准库，未见外部网络/子进程调用；静态抽查非全面安全审计、未 import/执行。make_scene 切换所有窗口，必须隔离；box 实际仅新建时 link，纠正此前重复link推测；walk_path 直接逐帧程序步态，pose 支持13关节。尚未确认 Blender 5.3 运行兼容。
- 资源快照实际 RTX4090 24564MiB、used 0MiB、GPU utilization 0%、无 compute app 输出；Hive occupancy 无有效租约，WSL 内存状态 normal。RDC 按 WAR-190 生成独立执行身份，保存在 preflight/identity.json，后续同任务复用，不伪造 Codex/PI 会话。
## 实际阻塞
- 现行 /home/sean/projects/hivemind/bin/hive-resource 304行明确：存在 HIVE_RDC_EXECUTION_ID 时，低层 lease acquire 拒绝，要求 prepare。不得移除身份绕过。
- config/resource-backends.json services.blender 只有 lifecycle.provider=external、resources=[gpu:0]、明确说明会话级 MCP pool，无共享 HTTP health/queue/Hive0 lifecycle。hive-resource/SKILL.md 同样明确 Blender 统一 prepare 阻断，资源准入与 pool 分离。
- 实际只读 hive-resource inspect --for blender --json 已保存 preflight/blender-inspect.json；execution.status=blocked，reasons SERVICE_RUNTIME_UNSUPPORTED / API_NOT_HEALTHY / WORKLOAD_UNKNOWN。并非 GPU 忙碌、Blender 服务崩溃或 MCP 连接失败；是 RDC 身份治理与 Blender 外部 runner 准入契约不匹配。未发出 prepare/acquire，未启动 MCP 实例、Blender、GPU，未 import Scenario，未生成 smoke 文件或截图；收尾 occupancy 仍空。未修改共享配置、未用 comfyui 假装 Blender、未启停服务、未调用 Codex/其他模型。P4b/c 未开始。
## 推荐下一步（待独立授权）
优先修复共享资源治理的窄缺口（WAR-190 相关）：为 RDC 外部 Blender runner 建立受支持、真实 workload 识别的 GPU 准入路径，保留身份、原子仲裁、续租及退出后释放；MCP pool 自己维护实例隔离/生命周期，不把 Blender 伪装为 ComfyUI 服务，不以健康探针虚假通过。先读取实际 readiness/身份规则再提出候选补丁与独立审核，不在当前 Previs 隐式修改生产资源系统。另一条已有 Codex/PI 身份路径改变了本轮 Chat 直接驱动的目标，不作为默认替代。资源问题修复后同一 E01 目录/身份继续 P4a：就近准入→MCP tool/schema/实际独立实例→最小 jointed/box→look真实图片→保存重开→清理→验收。若用户另定授权/路径则明确记录。当前 D2d 主线不受影响。

