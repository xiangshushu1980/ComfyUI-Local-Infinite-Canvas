# WAR-169 · P5e-NG5-R1 人工反馈与原生任务生命周期修正

2026-12-03 / Eric。用户人工体验未通过：图片工作流无法选择入参，生成无进度，结果刷新才显示；视频提交无反应；要求 ComfyUI 状态、显存占用、队列摘要和旧 Gateway 节点周边进度环。NG5 禁止正式部署直至整改与再次人工确认。

## 实际现场证据

23:25:31 +08，war169-ng5-preview active PID92388，health protocol12 clients1/hasCanvas true。体验工作区已有用户新建图像及视频节点。新增 Qwen 真实 task 2a7cbb21-bd52-4acd-9f1a-109053cf20be completed；target image-1796311000329-28ho6 原slot，结果 comfy-a19e85bac668a2c06eb8e48af753ecc4115efe77d82358b5；Comfy prompt 296d94e8-f83a-4de3-b766-cbaa3de98e8f success，execution start→success 43.365s，task 54.276s；journal fb30e43b-a7f1-44c9-8cd5-364025ab3d55 released。画布持久化为 success，任务绑定清除。用户反馈刷新才显示。新增视频 video-1796311049763-o3t3e 已连 image-node，H3选择及默认参数保存（1024x576 length121），保存提示词/任务均无，status idle，无新视频提交。不得把用户未提交的视频描述为后台失败或正在执行。H3 六段提示词校验及空输入路径确有静默体验风险，用户当时精确点击/编辑过程未记录。现场 queue idle/leases0；8条 journal released。

现行原生发布仅 image-qwen21:t2i 与 h3-fast-v1，T2I inputs=[]，并非参考图功能已经接入但失效。标量参数通过参数面板登记。Qwen edit 已有注册/后端能力，原生输入角色需正确映射 source / reference，不能把同一组连线素材自动复制给每种 role。对“图片入参”的理解为需补清楚参数与图片输入角色；候选建议仅补 Qwen edit，不自动扩大其他工作流。

## 已完成 R1

复现：NodePanel 的 view binding 随切换节点 abort，generateLocal 观察 controller 绑定 command.signal，因此后台提交已接纳而前端观察失效，需重新打开恢复。用原构建复现 hold→切换节点→完成同一 mock task→等待回填失败（18.884s，exit1）。修改仅 builtin 原生生成/查询入口：项目级 host action 捕获并验证 projectId、节点及本地选择，按项目生命周期运行，不将任务绑定参数面板；保留 session、资源、目标/slot、显式停止与已有 task identity 约束，非全局放宽 plugin scope。空提示词本地按钮给明确提示，格式/校验错误显示于当前参数面板和 toast。未承诺节点级持久错误提示或所有取消边界已复验。

修改四文件：native-generation.browser.test.ts、canvas-node-prompt-panel.tsx、host-actions.ts、use-node-generation.ts。HEAD e7b4b0ffa19fefd86d71fcfa8ecdbc086a0483f7 → a3aabbef2c0b819f2a26ae9269c8dc6ed665d178，本地提交，未合并/部署。专项 after-r1 PASS 8.837s：image/video 各单次 mock 提交，切换节点完成自动回填无需刷新，空及无效 H3 prompt 明确错误无提交，取消0/云提交0。NG3 focused PASS 10.444s（SDK/Agent/Create 隔离、mask/angle、result.applied 一次等）。Workbench 223/223 PASS，首次误从根目录执行有2个 alias module-not-found，按 package cwd 复验通过，原始日志留存。CLI UI build 12.15s PASS，git diff --check PASS。未运行完整 NG3 长等待套件、新 Web build 或重新真实 GPU；尚未更新实际预览服务。本次无新增实际模型任务/租约，未改正式 Web/Director 配置及数据。

证据目录 war-169-v1-isolation-20261202/evidence/P5e-NG5-R1-human-feedback-20261203/，manifest SHA256 3bba0b234f149dcb6dd9f1353bdfb5d94e286665722c6284b3b0dbb279c7fe21，校验通过；ui-r1 仅隔离构建。23:33:05 +08 preview active PID92388/clients1，正式Web inactive，Hive eligible/queue idle/leases空/8条 journal released。保护用户实际新增测试节点和素材。

## 后续整改顺序（用户要求，不作正式部署授权）

R2 状态与任务进度：优先复用旧 Gateway 源码 comfyui-gateway/src/system-stats.js（nvidia-smi WSL fallback/缓存/合并读取/stale标记）、preview-hub.js、step-plan.js，以及原 infinite-canvas/web/src/components/canvas/canvas-node-progress-ring.tsx、lib/canvas/progress-ring-skins.ts。复用已有 native executor 与同一任务体系，不启动旧 Gateway HTTP 服务、不新增执行器、不绕过 Hive。真实状态仅本地 host 只读聚合：ComfyUI连接状态、目标GPU实际占用/总量（区分GPU全局与Comfy allocator口径）、queue running/pending数、读取时间/不可用或过期状态；合理共享轮询，非每节点独立高频查询。节点状态区分校验/提交中、等待/已接纳、加载/采样、下载/回填、完成、失败、暂停/未知回执，确切 taskId/promptId/clientId 关联；核实原 WS 订阅及步数计划在 submit 前的时序，事件不能串任务，只有真实步数或可靠计划才显示数值；未知阶段用不定进度，不能以墙钟伪造完成率。环绕节点非阻塞、切换选择不消失，失败/完成/重开/停止等待一致；不新增多皮肤需求。先 mock 真实事件、断连、同任务恢复、状态过期、无串线、无重复提交、无云路径侵入，再必要时真实轻量验收；不要为每次UI修改重生成。R1 的项目级观察是前置。

R3 输入 UX：明确每模型所需输入及标量参数、已有连接/缺少/多余/不支持原因；H3 六段式提示词提供可编辑示例或模板，校验前置且可见，不自动调用云LLM/改变 prompt 契约；若补 Qwen Image 2.1 Edit，仅复用已有后端注册及 source/reference 明确角色选择与排序，补注册投影及版本快照、角色校验、真实绑定 mock，先验证后必要时一次真实生成。原生 T2I 保持无图片输入，不能把 reference 接线伪装为支持。不要扩展无关工作流/原生线上编辑入口。

R4 集成验收：构建后在停止旧预览前查真实活跃任务/lease及连接，保留现有用户测试画布，用户可重新体验；正式 canonical 仍停靠（Director stale lock 与新实例 receipt 部署另行确认）。完整受影响回归，用户确认进度、输入、回填、视频提交状态之后再恢复正式入口。
