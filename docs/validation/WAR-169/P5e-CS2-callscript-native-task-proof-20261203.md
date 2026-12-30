# WAR-169 P5e-CS2 · 原生服务端任务验证与 Astra 审阅输入
日期 2026-12-03；候选 8525971c548a9da0d1d1511a23265e63864be492。
用户确认优先研究取消独立 Gateway 的方向，并要求方案初步确认后由 Eric Codex Astra 独立审核。此处确认方向，非授权实现/删除/正式切换。
## CS2 核心实验：限定 PASS
实际官方 FsStorage、ModelTasks、executeModel 和 localModelRequestSchema，真实 Qwen inpaint 图，模拟 ComfyUI HTTP（随机 loopback 端口）。
证据目录 /home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-callscript-direct-20261203
server-probe.mts SHA256 57544bf82c3856df3fa4d3a508daf5c774f2bea4b4e2bf5474e3627e60647839
server-probe.log SHA256 98ee8733e083c3de4e2a349dfdb596f8974a1419e90cd8d8f6db129dc17224d3
隔离持久存储 server-storage-Q5baY3；Node v24.18.0；node_modules/.bin/tsx。
1. 空 API key 被真实服务端拒绝，MODEL_CONFIG_MISSING，上传和提交均为零。测试使用明确合成 key 进入其余路径，不是生产设计。
2. Qwen 原图/遮罩从真实素材存储读取，两次 multipart；任意 options CFG2.5/seed42、prompt 修改原图；轮询返回 PNG，原生存储实际写入，字节一致。
3. 同 taskId 同 request 不重发；同 ID 修改 options 拒绝冲突。
4. 合成视频提交、远端 ID 与原脚本冻结持久化，正常 close 后 reopen 自动恢复查询并保存测试字节，无重复提交。
2 uploads, 2 submits, 4 history queries; 2 /view. 视频仅模拟字节非可播放视频。未走真实浏览器、HTTP route、用户交互、GPU、真实租约、实际 ComfyUI。没有修改产品代码。
## 建议待审架构（目标不是强行取消）
官方线上节点、渠道和 SIWC 原样；ComfyUI 工作流目录（API graph + 参数/输入输出描述 + 可选专用 JS）由独立 Plugin 管理，可由 Agent 修改；普通工作流共用逻辑、特殊工作流允许代码。优先复用官方 Call Script runtime、原生任务及素材存储，不复制完整 OpenAI 兼容服务。插件的动态 UI/编辑可用现有 nodes/Panel/nodeTools 等。原生模型节点接入不是必要前提，保留最少宿主改动。若不需要独立后台服务，则停用旧 Gateway 但保留原代码/证据，不提前删除。
## 必须解决的缺口及审阅焦点
- SDK builtin models 的严格固定参数与 reference 仅图片，官方服务 HTTP options 与 typed arrays 更通用；如何最小接入，含动态字段、LoRA、图/视频/音频、首尾帧角色、Qwen mask/outpaint UI，多输出。无密钥必须明确本地渠道策略而不是假 key 或全局关闭检查；比较专用插件调用与原生渠道方式，避免大改宿主。
- Call Script new Function 非隔离沙箱；raw axios 和直接 fetch 可以调用 HTTP。官方 AbortSignal 只停止等待。现有 Hive gate 基于 AsyncLocalStorage run 包围提交与终态；原生 ModelTasks video submission 与后续 query 独立，不能简单在一次 script 调用外围 acquire/release。现有 gate/Comfy client 有 intent/receipt/journal、实例核验、lease heartbeat、终态/队列证据及 reconcile；复用而非重做。考虑在官方受信服务进程实现执行适配器、或在已有 Hive service 中承担受控提交（先核查实际支持），不强制新增服务。防止取消/超时/网络未知导致提前释放或重发。image task restart 未知结果缺少远端 receipt 恢复；native duplicate protection 仅相同 taskId，不解决未知远端提交。真实 GPU/租约必须保持授权。
- 任务绑定、工作流/脚本版本冻结、图与素材映射、结果下游消费；维持个人本地工具最小复杂度，不做商业级隔离或通用调度系统，不虚构实际支持。
- 单独核验现有 Gateway 已有其他有价值能力（如资源可用性、LoRA 发现、预览、编辑、自由工作流），列出保留/替换/暂缓和证据。不盲迁移旧 UI。
## 停点
CS2 服务端限定通过，动态 UI/SDK真实调用、Hive 生命周期和最终方案尚未验收。安排独立 Astra read-only 审阅：结论应区分采用/有条件采用/不采用，给出最小改动路径、P0/P1风险、文件级证据、实验顺序、能否完全停用 Gateway。若必要保留窄服务，说明边界。审阅后再收口方案，不提前进入正式开发。
