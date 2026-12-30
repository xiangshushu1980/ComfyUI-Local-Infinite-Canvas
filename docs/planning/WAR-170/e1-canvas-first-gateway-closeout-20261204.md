# 用户确认：Gateway 退出运行与 Canvas-first 界面（2026-12-04）
## WAR-169 实际核查与停用
开发主线 war-159-i4e-v1-20261204 HEAD fb91b43，NG4 e7b4b0f 为祖先。原生 workbench models/http.ts -> /api/models/local-workflow/task -> ModelTasks -> LocalWorkflowExecutor -> createComfyClient，保留 Hive provider、journal、registry 等必要实现（仍从 comfyui-gateway/src/local-workflow-runtime.js 导入），不经旧 Gateway HTTP 服务或兼容插件。原 NG4 真实 Qwen/H3 通过，见 Linear WAR-169。旧 canvas-lab-gateway.service inactive/static/PID0，8190 无监听，canvas-lab.target 不依赖它。用户明确要求脱离后关闭；已通过正常 PUT /api/plugins/canvas-lab-gateway/enabled 设置 false，回读确认，其他三插件保持 true，Web health ok、clients1/hasCanvas true；未重启、未卸载包或删除源码、未改自启、未运行 GPU。
当前实际生成就绪未证：catalog 返回 executionAvailable=false（执行权/准入校验独立于资源元数据），resourceState unknown/元数据超时；ComfyUI status available、queue0/0、4090 可见；随后直接 /object_info HTTP200 0.543s / 5764062 bytes。需定向核实 native journal 独占/当前实例 receipt admission 及元数据查询，不能绕过 Hive 或假称恢复；不以此恢复旧 Gateway。旧插件历史代码保留，运行停用已完成。无需重复历史昂贵生成。
## WAR-170 用户确认的产品边界
当前一项目一画布，全部业务创作对象/专业成果在画布内；原生 Group 组织章场与区域，实体跨章节共享，画布和领域数据分离。未来一项目多画布可共享部分业务对象；不按章节强制划分，不在当前实施共享同步。
侧栏没有必要功能就不新增。复用原生目录/搜索/定位；不另造 AI Director 业务目录、任务面板或第二编辑器。原有侧栏仅开发调试入口；逐步移走正式操作，最终无独立必要功能可取消。剧本 Markdown 原文节点承载显式 Process；成果 Markdown/Group；Agent 活动 NPC（P3/P4）；聊天复用原生；内部 ID/回执/权限/模型设置按需开发或设置入口，不默认暴露。具体节点设计逐项讨论，不提前 E2/E3。多格式渲染器已启用，实际 E1 投影仍待验证；Owner 正常入口仍未完成真实 S/N 验收。此为用户确认边界及设计入口，未实施 UI、未改冻结原件。
