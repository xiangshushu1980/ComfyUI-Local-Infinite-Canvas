# WAR-169 · P5e-NG-D1 原生生成节点与工作流注册接入设计
日期 2026-12-03；用户已确认总体方向，冻结实施边界，尚未实施。新对话从 NG1 开始。
## 目标与基线
用户实际登录已成功（用户确认）；canvas.localhost 已切换至官方新版；用户发现独立 ComfyUI 工作流节点粗糙、无法执行，明确讨论并同意原生图片/视频节点作为日常入口、独立工作流作为辅助。首版仅 Qwen 2.1 文生图 + H3 PDD8 生视频，工作流和参数会持续变化/扩展，模仿旧 Gateway 即可，不做大而全框架。
Eric 候选 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202 HEAD 6c0596c84e6ebc819173fcbd75be42717af64dd2，tracked clean（原 plugin node_modules untracked 保留）。正式访问 http://canvas.localhost/canvas/，现行 native host :3000、SIWC :17392，原验收 workspace；旧 Gateway/独立 Agent 停止，不恢复、不重建替代服务。旧根 /home/sean/projects/canvas-lab 是研究文档与历史代码权威入口，禁止改旧工作树产品代码。
前置报告：
- P5e-N1-native-bridge-design-20261203.md SHA256 2477d061ea270fcde85045161540a96bd2a1c91e6a3f35b4f7161bb3f8a0a4f9（旧 registry 与官方 SDK/渠道研究，原三扩展点方向，执行路线已由 CS 系列修订，不再用 HTTP Gateway）。
- P5e-CS5a-1-real-readiness-and-workflow-sources-20261203.md、P5e-CS5a-2-current-h3-fixed-workflow-20261203.md（ComfyOps 现行 H3 配方、离线图等价、资源边界）。
- P5e-CS5b-1-real-qwen-20261203.md、P5e-CS5b-2-real-h3-and-long-poll-20261203.md SHA256 9068a3d6b860eb100b3999783549edf267ed2c529fa3e0f8219f03ee560f2f6c（真实生成、播放、回填、长轮询）。
- P5e-CS5c-canonical-entry-20261203.md SHA256 69e1df63ce80a2c1e5cf72f84439e6aeb61c5ec72d8fe601e5a7e76af5775909（canonical 入口与旧服务停止）。
- 用户反馈后只读 GET 实际目录 executionAvailable=true 但 8 条 resourceState=unknown；management sources 6、imported 0。此前就绪证据不能代表当前就绪。怀疑 object_info 读取超时/错误，尚未确定原因。第一步复现诊断。
## D1：工作流唯一注册源，复用 Gateway 已有结构
现有源码：comfyui-gateway/src/registry.js inferBindings/schema/importWorkflow，bindings.js/free-workflows.js 等；packages/server/src/models/workflow-catalog.ts 已从 registry、fixed-workflow.ts、free workflow 导出 Descriptor，local-workflows.ts 已执行并持久化任务。保留这套机制，不再建第二套模型配置库、第二套 workflow runner 或独立 HTTP Gateway。
统一面向 UI 的描述契约，以现有 Descriptor 扩展为准，字段名以下为语义示意而非新建强制文件格式：
- stable workflowId（唯一精确 ID）、label/description、revision（graph bytes + binding/schema/defaults/output/input roles 的确定性内容版本）、output.kind、output node/field；内部 API graph 由服务端管理。
- parameters[]：稳定 key、label、type(number/text/textarea/select/boolean)、default、min/max/step/options/required/description；可选显示策略（首版默认暴露已登记必要字段，可选 advanced/hidden/顺序；不强求完整 GUI 编辑器）。绑定仍使用旧 registry 的 node/input/from/transform 等，以及共享固定配方 target；必要复杂绑定可用现有可信适配函数（例如 qwenSigmas、H3 参考列表插入）；不要创建通用脚本语言。
- inputs[]：role、kind(image/video/audio)、min/max/label、顺序语义；原生参考素材列表映射到角色/slot，使用 storageKey 和 collection，服务端冻结 bytes/hash。输出保留真实 media 类型、节点与字段，首版一个结果/次，允许现有扩展定义未来多输入多输出。
- 启用/用途元数据：将 workflow 标记为普通 image/video 生成入口或独立处理；首版明确仅投影 image-qwen21:t2i 与 h3-fast-v1，其他现有工作流、历史 ID、原始源文件保留，不自动向普通节点发布。资源状态和可执行状态独立于配置版本，未知/缺失显示明确原因，不冒充 ready。
- 保留旧 Gateway 参数推断辅助登记；不能仅凭 class_type 或字段名自动猜全部素材语义、模型用途和可运行性。通用字段用自动识别，复杂字段显式绑定。已有固定 H3 definition 保留字节来源 hash；后续更新配方需同步登记并校验。现行 Qwen registry 参数及 H3 共享定义直接投影，避免 UI 手写另一份模型参数清单。
## D2：工作流更新与简易管理
ComfyOps 保持研究/配方来源；Canvas Lab 登记实际用于创作的图及映射。现有自由工作流导入/同步、目录/侧栏能力优先复用。首版只需明确名称、来源、用途、启用、字段及参考输入信息，刷新与变更提示；管理入口可复用官方插件设置或现有侧栏，不重做设置体系，不做可视化 ComfyUI 节点图编辑器。参数变更可以修改登记 JSON/受控本地工具，未来 Agent 通过已有接口或最小登记工具修改；本次不实现全量 Agent 编辑器。
新增/更新：读 graph+definition -> 自动推断候选字段 -> 明确绑定/输入输出 -> 校验实际资源和类型 -> 登记有效版本 -> 发布启用模型。源文件变化不应静默改正在运行任务的冻结图；明确刷新/同步后生效；可兼容同 key 参数保留用户已设值，新字段显示 schema 默认值，删除/不兼容字段提示重新设置，禁止静默替换工作流或模糊映射权重。目录查询失败保留已知登记与选择，状态 unknown；不得清空模型列表或自动 fallback 到付费线上模型。实际提交必须再次校验当前版本和资源。旧运行任务按 taskId 与已冻结图/回执恢复，不依赖当前 catalog ready。不为未来任意图设计全能解析器。
## D3：官方宿主最小扩展
现有 ModelPicker、stores/use-config-store.ts、canvas-node-prompt-panel.tsx、canvas-generation-helpers.ts、canvas-node-factory.ts、shared canvas/schema/canvas.ts、pages/canvas/hooks/use-node-generation.ts、services/api/{image,video}.ts 与 tasks.ts 是接线入口。ModelPicker 当前以 groupId/name 字符串编码，ChannelModel 仅 name/capability/scriptId/agentSettings，原生参数固定，getModelConfigIssue/execute.ts 需要真实线上渠道密钥。设计：
1. 本地模型贡献：由统一 WorkflowCatalog 读出启用且声明 image/video 用途的条目，在 canvas 原生 ModelPicker 显示“ComfyUI”来源；模型选择持久化独立稳定命名空间的 workflowId，推荐派生只读本地选项（不把虚拟渠道写进用户线上渠道配置，防止整表 PUT 覆盖 SIWC/用户渠道），利用原 picker 的搜索/选择 UI。最终编码随现有 selection helper 实际契约确定，严格区分 local/online；不可只按同名、URL 或是否有 API Key 猜测路由。失联的已选本地模型留诊断，不能 fallback。首版只向已接线的画布 image/video 入口提供选项；其他页面、聊天模型等不误显示。
2. 参数/素材贡献：原生图片/视频 settings popover 当选本地模型时渲染通用 Schema 字段，复用 prompt、现有引用栏及顺序，复杂输入仅在需要时新增最小通用 role selector。原生 metadata 保存独立 localWorkflow 配置快照（workflowId/revision/values/必要的引用角色及顺序），使用现有 node schema/持久化，不另建节点类型；重开、切模型、retry 时保留准确配置。普通线上配置不受本地参数污染；切换时各自设置可保留，绝不把不兼容本地参数发送到线上。固定原生尺寸/秒数归一化不能改写已登记工作流真实尺寸/请求帧数。参数字段不出现特定模型名称的宿主分支；模型专用规则留在 catalog/adapter。
3. 执行分支：用户明确选择已登记本地模型时，在既有 canvas generation/task 提交接缝将原生 prompt/参数/引用构造 LocalWorkflowRequest，复用 POST /api/models/local-workflow/task、ModelTasks.submitLocal、原生 target(page/projectId/nodeId/slotId/sourceId 以实际契约为准)、native task binding、查询/恢复、媒体回填。服务器原生 ModelTasks 已分别保存 record.local 与普通 executeModel 分支；无需让本地工作流绕 Call Script、伪造 apiKey 或增加 Gateway HTTP 服务，也不改线上 executeModel/Call Script。优先复用原生 task applyResult/asset metadata，避免先生成插件节点再插入普通素材造成第二次操作。检查现有任务 result 形状与 applyResult 契约；适配数据，不重写任务调度。所有本地生成通过现有 Hive 门、原 lease/journal/flock/receipt；禁止盲重试和隐式线上 fallback，复用现有长任务处理。首版本地单次单成品（count=1，避免双层 batch 与并行租约）；线上批次行为保持原样。
若官方 SDK 本身无充分扩展点，允许小范围通用宿主补丁；优先插件贡献/官方存储/现有 task 路径，不直接改内部 store 实现专用模型、也不为了通用性先实现巨量扩展。测试新增普通参数 schema 的展示和传递（模拟，不真实新增第三模型），证明无需修改通用组件。独立 ComfyUI 节点保留，非首版主入口，不重做。
## D4：首版能力
- image-qwen21:t2i，已有实际 registry variant 与 graph。显示 Qwen Image 2.1；原生 prompt；schema 提供 width/height、seed（原定义留空可随机）、steps 默认8、CFG默认1、negative（可放高级/按原绑定）。实际参数名称/范围/默认值由 catalog 决定；不推断所有变体参数，不支持参考图的 t2i 必须明确提示。先验一张原生图片节点的真实生成与刷新恢复。
- h3-fast-v1，已有共享 definition/API graph，复用 PDD8/Sage/音视频 VAE，精确来源 SHA；原生 prompt（当前配方六段式，Picture N 有序引用），width/height/seed/length 请求帧数；固定8步与24fps，不将其他 SelfLift/H3 模式误映射。实际定义范围：width256..1344/height256..768，32对齐；length96..355；引用0..4按已验证定义保留，不额外开发多模态/首尾帧，首轮真实验收用1张 Qwen 成品作为参考图。实际输出帧数由模型对齐，界面不把请求帧数等同成品时长；保留音频，输出原生 video 节点。无需为了接线重复真实生成多套素材。
- 其他 Qwen edit/inpaint/outpaint、Krea、旧 H3、自由工作流继续保留现有登记或辅助入口，不在本期普通节点发布。后续按实际创作需求新增。
## NG 执行顺序（新对话）
NG1：当前 canonical 状态与资源读取修复。核实真实 host/instance/queue/lease，测量 object_info GET 完整响应及错误、节点级 metadata GET、超时/并发，明确失败原因。必要时针对已登记 class 做定向查询或有限共享缓存、合并并发查询；保留新鲜提交校验，offline=unknown，不盲目提高 timeout 或标 ready。当前实际两模型目录 ready、旧缺失如实显示，UI 状态明确、刷新可恢复。记录真实原因和证据。
NG2：统一注册描述投影与最小管理。保留既有 registry/fixed/free、字段/版本、用途/启用，只有2模型原生发布；模拟新增字段、改范围/默认值/顺序/源版本、禁用/离线恢复、重开、选择留存；不改实际 ComfyOps 工作流/模型文件。先离线/真实只读 metadata。
NG3：原生 ModelPicker + schema 面板 + 引用 + 本地 task 接线，两个原生节点共用通用实现。真实宿主隔离浏览器 mock 端到端，云/本地选择、切换、配置快照、刷新、失败状态、长期任务、exact original task 恢复；验证错误参数/版本/素材在 submit 前拒绝，单次提交、正确回填到原目标。线上路径原样，保留用户 SIWC 渠道、API key 和 Call Script；用 mock 线上 image/video 分别验证调用参数/请求/返回，缺 key 仍拒绝；当前 ChatGPT 订阅登录不被覆盖，不为回归执行额外付费云请求。实际构建及现有关键测试回归。保留原生节点类型、既有画布行为及 Director，绝不重写编辑器。
NG4：使用用户已授权 GPU，现行实例和资源核验后从官方原生图片节点单次真实 Qwen t2i，结果直接回填；复用该图从官方原生视频节点单次 H3 fast-v1，验实际媒体/音频/播放/刷新/同 key/原租约释放；遇未知提交/超时对账原任务，禁止盲重试。优先隔离工作区/端口，不能与正式宿主争共享锁；真实执行需明确单一 owner，必要时临时停正式 native host（不改旧服务，不丢现有聊天/画布），保存状态后切换测试；尽量在稳定的正式候选上做限定验收，明确影响。重要切换/用户体验时停靠。
NG5：人工验收 canvas.localhost 两个官方原生节点；检查参数显示、参考素材、线上模型仍可用、工作流变更后 UI 动态更新；确认后部署候选补丁到 canonical，清理临时体验入口/旧启动健康检查（Hive helper 原8190/17373，实例变更后的 receipt 问题只做必要修复），旧 Gateway 保持不运行；历史 Director 数据接续另按既有 WAR-159/169 边界完成。无需全面工作流清理、批量迁移、备份导入同步、云模型扩展、Agent 新功能。
## 停靠
设计完成，尚未动产品代码、服务、画布、GPU。本轮设计选择：派生只读本地模型选项、复用独立本地 task 分支而不是强制 Call Script、首版 count=1、仅 canvas 原生 image/video 展示；是已确认总体设计下的最小技术实现建议，后续若实际契约不支持则先提出具体取舍。未声称官方 SDK 已具备这些扩展点，未证明线上兼容/资源修复完成。新对话从 NG1 继续，以本报告、实际源码及 Linear 为准，GPU持续授权，非正式发布授权。
