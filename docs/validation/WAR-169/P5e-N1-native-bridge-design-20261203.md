# WAR-169 · P5e-N1 原生生成节点桥接源码研究与宿主决策门（2026-12-03）

状态：静态研究完成，方案 C 下的最小宿主扩展待用户确认；未实施产品代码、未执行模型/GPU/租约、未切换服务。

## 基线与现场
Eric DCR 实际 kshell@live.cn 在线；旧根 /home/sean/projects/canvas-lab，候选 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202 HEAD 8525971c548a9da0d1d1511a23265e63864be492，status 仅原有 plugins/canvas-lab-gateway/node_modules 未跟踪项。独立 catalog、人验、SIWC 及正式三服务 is-active 均 active（本轮未做浏览器/HTTP 全链验收）。读取 Linear 当前正文、近期评论（返回空）、linear-task-collab/project-docs/remote-control。前置两份 SHA 与 Linear 完全匹配：native-node-integration-direction b06923d6e4cb40a32a939625a5b59db8811b9b439395ae87d13ad0bdf1c826bc；real-catalog 0b721822f79a2a6184f2d7fad8e5bef1a0ae0aa240dd50b162e9525737bb1e48。

## 源码证据与取舍
- 旧 infinite-canvas/web/src/lib/local-gateway-sync.ts：模型 metadata.type/ID/label/workflowId/variants 解析；ready 空快照可清空、scanning/degraded/未确认保留、poll 空不清、instance/revision 识别旧响应。旧 video-model-mode.ts 将 -novdn 归类作 UI 模式映射（不应改实际提交 ID）。沿用语义，不移植旧 store/UI。
- 新 packages/shared/src/channels.ts 与 workbench stores/use-config-store.ts：ChannelModel 只有 name/capability/scriptId/agentSettings；updateChannels 整表写入，SDK builtin:models 只有 list/default/生成能力，没有注册/更新接口。原生 ModelPicker 基于 groupId+name；选择与服务端 findChannelGroup 必须一致。不可用插件私改 store、直接整表 PUT 竞争 SIWC 或把所有渠道重新生成。
- 新 packages/plugin-sdk/src/builtin.ts、workbench lib/plugins/registry.ts、stores/use-call-script-store.ts：官方 callScripts workspace contribution、settings、canvasSideTabs 可直接复用。nodeTools/nodeResources 不是原生模型参数扩展点。插件 scripts 由原生保存机制同步。
- 新 workbench components/canvas/canvas-node-prompt-panel.tsx：ModelPicker、固定 Image/VideoSettingsPopover、原生引用栏与 nodeGenerate；buildNodeConfig 只取固定字段。lib/canvas/canvas-generation-helpers.ts buildGenerationConfig 与 canvas-node-factory.ts buildImageGenerationMetadata 只保存固定字段；use-node-generation.ts 正常生成、重试、媒体提交/任务归属逻辑可复用。
- 新 shared/model-execution.ts ImageModelRequest/VideoModelRequest options 固定，services/api/image.ts 与 video.ts 构造固定 options；后者 clamp 秒数/normalize 尺寸/resolveVideoMode 仅 frames/reference。shared/model-http.ts localModelRequestSchema.options 已是 z.record(z.unknown())；model-runtime/src/script.ts runScript 已接收 model/prompt/images/videos/audios/options、utils.toBlob/toDataUrl/http/request/poll/signal。server/src/models/execute.ts 将 options 原样交给 runtime，并用真实资产存储；不需要重写执行器/增加另一套媒体存储。execute.ts normalizeResult 支持 image URL数组、video id及video-query pending/completed/failed。宿主任务查询恢复已有 channelFingerprint、固定脚本及归属校验。
- 宿主前端 getModelConfigIssue 和 server/models/execute.ts 均要求 group.apiKey；Gateway server.js 未见普通生成路由认证检查。不能伪造 hasApiKey 或全局取消密钥校验。建议采用宿主明确的 managed local channel 无密钥类型（仅对插件拥有、显式选择的 loopback endpoint 和已注册脚本；浏览器/服务端一致检查），若需真实网关访问凭据，复用官方密钥保存、另行评估，不读取旧 Agent 凭据。此为待确认设计，不是生产认证方案已经验收。
- 已有插件 plugins/canvas-lab-gateway/src：catalog/client、sidebar/catalog、request-plan、execution。侧栏已有目录、可用性、自由导入/同步；缺启停与自动模型同步。Gateway server.js POST /api/workflows/:id/visibility 已有，内置 hidden 不可启用；隔离 catalog 18197 当前仅开放配置子集，启停先隔离 mock，后受控开放。execution.ts 目前限制 17379/18199 + mock marker，不能直接删除。
- request-plan.ts 当前精确支持旧 H3 ID/Qwen/Z-Image；server.js /v1/videos 2054–2089 精确旧 ID 分支会漏掉 -novdn 的模式与严格素材校验。必须先改自主 Gateway 契约及 mapper，不用改提交 ID。基于明确 workflowId/模式映射或 registry binding；请求端与服务端都验证，非白名单未知模式 fail closed。不要把未知模式走通用 H3 文生分支。

## 实际六模型快照
独立 evidence/P5e-gateway-real-catalog/models-final.json setup ready rev1，5/14 workflows，6 model IDs；schema-*.json 6份。本轮重读快照并核对字段。
- video-h3-ref2va-novdn：6图上限、视频/音频绑定；frames-novdn：2图上限、params.frameMode；t2v-novdn：无素材。共用 seed/steps(default8)/cfg(1)/transition_step(6)/lowres_scale(0.6)/rho(0)/w_min(0.3)/w_max(1)；length 由 seconds 转换，LoRA H3 家族。
- image-qwen21：edit/inpaint/outpaint/t2i，最多4图，seed/cfg/steps/resolution，LoRA Qwen 家族。变体逐项核验 availability；不能根据模型名推断全部可用。
- image-krea2-turbo 与 img-k2t-krea2-turbo-fp8 共享 workflowId image-krea2-turbo，unet 默认分别 krea2_turbo_fp8_scaled.safetensors、krea2_turbo_fp8.safetensors，seed/sampler/scheduler；schema size/count/quality fields 与 Krea2 LoRA filter。必须按精确模型 ID 取 schema，保留 alias/unet，不能按 workflowId 合并。
- 原生图片节点逐 slot count=1 执行；避免额外 Gateway n 导致重复批次。视频现有任务回执仅支持 pending/completed/failed 的标准化；进度/预览及远端 cancel 不作为已证能力，先保留原任务生命周期；中断/未知提交不得自动重发。

## 建议冻结的最小通用宿主扩展（待确认）
A. workspace 级插件模型渠道贡献/更新接口：宿主拥有持久化和写入串行化，插件声明稳定 owner/channel/group ID、显示名、baseUrl、明确 capability/name/scriptId、目录状态与 revision；仅增量 reconcile 自己的条目，保留其他渠道和默认选择。采用原生 channel store/服务端存储，不另建模型列表。失联/扫描/旧 revision retain 诊断，权威 ready 缺失才撤下；历史选中 ID 不自动换另一模型执行，历史视频任务可继续用冻结身份查询（撤下模型与历史查询兼容需专项验）。显式 loopback 无密钥策略如上；管理通道不允许通用插件覆盖用户渠道。停用/卸载只影响自身，禁止隐式付费 fallback。
B. model generation configuration contribution：按已选 channel/group/model/script identity 解析参数面板/模型描述、模式、素材约束；宿主在原生设置 popover 挂载（标准云模型原样）。Gateway 拥有 schema/LoRA/variant/参考角色及映射；宿主不出现 H3/Qwen/Krea 字符串。每节点 namespaced JSON option snapshot（owner、model、schema revision、values、必要有序素材角色/槽引用），明确验证与默认值；切模型不得误继承，旧 schema 变化提示修订。原生请求构造在 image/video options 新增通用扩展字段，贯通 buildGenerationConfig、metadata、retry、server/browser 执行与持久任务，不改现有服务端通用 options record。宿主基础媒体输入复用；明确角色绑定只有在原生引用排序不能表达时由插件补最小选择控件，不另做引用系统。原生固定尺寸/时长转换不能覆盖插件已验证值；原生 count/任务归属始终由宿主管理。
C. 插件官方 image/video Call Scripts：执行前读取当前目录/精确 schema 与配置校验，复用 mapper 纯逻辑或共享 bundle 生成脚本，runtime utils.toBlob 将资产转 multipart；标准化图片 URL 和视频 task id/query；只允许明确的隔离模拟服务和 marker，真实路径仍 deny。Gateway 后端仍执行资源/模式门，不能信任客户端。结果用原生媒体回填，不写另一套附件生成节点。现有自由工作流节点保留，先验证其独特多输入文本/尺寸/输出契约是否可映射普通节点。
 
## 实施顺序与验收门
N2（插件/Gateway 独立契约）：冻结实际六模型 fixtures（目录+schema+workflow+LoRA）及 SHA；修 H3 -novdn 精确模式/媒体/服务端验证与 Krea2 两 alias/LoRA/尺寸质量，Qwen 现有变体回归；mock execution + 零真实网络写入；工作流 visibility 自动同步策略测试（旧/新 revision、失联、禁用）。不需重做专用生成 UI。
N3（确认后宿主最小扩展）：managed channel + local auth 策略、模型设置贡献 + options snapshot/metadata/retry；用独立非 Gateway 插件示例证明通用性，原生云模型、SIWC、Director 三者无回归；固定组/模型/脚本、切换和并发写入、重启/卸载、不可用及历史查询拒绝/恢复。先静态、单元、构建，后隔离真实宿主。
N4（原生 Call Scripts 端到端）：六模型全部请求与无效模式负例；隔离真实浏览器→官方模型渠道→原生节点→真实宿主任务→假 Gateway→原生图片/视频结果与持久化；素材顺序、首尾帧、模态、LoRA、alias、批次、重试、项目切换/任务归属、断线/刷新；避免无回执重复提交。验证普通节点无专用 UI。工作流启停/自由导入侧栏和自动同步一并验收。
N5：真实目录只读接入/人工配置验收；独立真实执行 verifier/Hive 门审查及回归，不直接解除模拟门。需实际资源授权才做真实最小生成、任务结果证据；正式切换另确认（P6）。暂不扩大预览/真实取消、模型安装、Agent/MCP、多 Agent、Director 新功能。
 
停靠理由：N3 触及上游公共 SDK、channel/auth 和原生节点参数持久契约，是明确要求的重要技术决策；建议确认 A+B+C，再连续实施 N2–N4。当前未声称运行 PASS，无源代码改动、无测试生成、无新资源授权使用。
