# WAR-151 · I0 工具整合架构决策

2026-11-24，用户明确确认方案 A：轻量专业工具 + 现有 Blender MCP/AutoCam + Director Skill。I0 设计收口，I1 待实施；本记录不是生产验收或 GPU 授权。

## 目标与原则

个人主力功能优先，其次操作便利与交互；不另造摄影机系统、不另建 Agent 或常驻服务、不扩大商业安全整改。SceneMap 持久化复用，按需补采；导演自然语言理解、创作选择与视觉审阅保留给 Agent，不另造自然语言解析器。

## 职责分界

- 原生复用：Blender MCP/bpy 场景读取、对象/Camera/Empty、原生关键帧、视口；AutoCam camera_to_curve、build_camera_rig、bake_autocam；EEVEE 渲染；WAR-121 已有代理几何/BVH。AutoCam 负责运动，不负责理解语义或认证通行。
- 专用工具：候选逻辑操作 scene_register、scene_query（沿用 find/nearest/camera-target/structures）、scene_observe（按需，I1 不必自动化）、shot_plan、shot_apply、shot_preview、shot_check。名称、参数及是否独立暴露 MCP 待实现验证，不强制七个独立工具。复用现有 scenemap_query_readonly 与契约，复用 R3c-3 planner/executor 和 R3c-7 局部路径，不重新实现已有能力。
- Skill/手册：短 Skill 说明工具选择、意图结构化、镜头运动类型、参数默认及歧义/错误处理；按需手册记录术语、例子、限制与实际经验。美学、导演选择、用户修订由 Agent 处理；固定可复用计算与批量执行交给工具。
- Director Plan 管叙事/Shot/Blocking/Timing/Review；Camera Review Plan 关联 Shot ID、SceneMap revision 与执行证据，不重写 WAR-35 RC4（阶段 A Accepted，整体未冻结）。Canvas 是交互审阅入口，不是空间地图的唯一存储。每次绑定显式项目/客户端、场景/版本及输出；同一地图可被不同项目引用。

## 分期及验收

I1：统一三场景注册与持久查询入口，复用冻结输入与现有契约；明确资产 ID、源 SHA、世界坐标/BU、版本、证据及项目绑定。先比对主树与隔离研究树，隔离实施，避免重跑推理；三场景四类查询及无匹配/歧义/旧版本/未注册/跨场景失败回归。已有研究结果保持只读，第三场景结构假设不能提升为确定事实。
I2：统一可审阅镜头计划与执行，固定机位/局部平移复用 MCP 与 AutoCam；分离语义中心、视觉关注点、构图点、物理代理；真实画面确认之前不标可见性或通行通过。
I3：真实用户 Canvas 上自然语言→空间查询→镜头计划→Blender→预览→局部修订；包含第三场景实际绑定。低成本关键帧/视口先审阅，再按授权渲染；保留原结果及独立修订。
I4：依实际使用反馈精简工具和手册；关键实现按需 Astra 审阅。记录端到端耗时、工具往返、临时代码、人工干预、重试、渲染及修订成本。已有查询70–167ms，固定机位规划0.555–0.825s，局部规划8.145/9.890s，97帧渲染105.582s，分别来自不同实验，不是端到端基准。

## 依据与未证边界

- Eric 研究工作树 /home/sean/projects/canvas-lab-worktrees/war-126-r2k2-isolated-20261124，研究冻结 fd2e30c5eb811c6649676e401a622cb0c168f355；移交 HEAD 896189fd275a3169f77d5d2ba012d19d1fdc14db。
- R3c8 权威文档 docs/validation/WAR-126/R3c8-research-closure-and-integration-handoff-20261124.md，SHA256 aa0c7c3dfd3b624c026abae2203cd1aff15005c1ef77bb6a933312553bfb782a；R3c2/3/7 文档提供 live MCP、通用固定机位及第三场景局部移动证据。第三场景仍需人工辅助提示，未证完整自动地图、任意通行、真实用户 Canvas 绑定及统一 live 执行器。
- 主项目 /home/sean/projects/canvas-lab HEAD 3f78ef4，其他未提交修改存在，不直接合并部署或重启。WAR-116 摄影机工作流、WAR-35 RC4 独立验收、Canvas Agent 远程规范已读取。I0 只读核实历史证据，未重新运行 Blender、GPU 或服务测试。
