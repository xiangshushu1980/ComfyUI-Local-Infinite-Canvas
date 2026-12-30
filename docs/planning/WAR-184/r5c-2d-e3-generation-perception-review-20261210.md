# WAR-184 · R5c-2d E3 · 生成与实际媒体感知核查
2026-12-10，Chat直接定点只读核查，Conditional Pass（源码/部署边界核查，非媒体质量验收）。用户确认继续；未启动GPU、生成或模型调用，不改业务/Skill/部署。
## 1 版本与证据
systemd active，当前发布R=/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1，V1开发D HEAD 0ce98ac。R/D抽查 workflow-catalog.ts、tela-lifecycle.ts、text-agent.ts、shared/canvas/tools/tools.ts、create-agent-tools.ts逐字节相同。director-text.ts存在后续开发差异，不假定未部署成果。首页HTTP200；local-workflow/status请求超时（HTTP000/JSON未返回），不能认定当前Comfy/Tela资源ready或已实测；GPU观察5302MiB/9%，不干预。
## 2 生成后端
- R packages/server/src/models/workflow-catalog.ts:57–84 Qwen Image 2.1 t2i/edit/inpaint/outpaint；:92–118 H3 t2v/首尾帧/ref2va，有序图0–6、视频0–1、音频0–2；:282–325参数/绑定/视频音频验证/资源检查。固定h3-fast-v1多模态另有入口，不能混同各配方的上限。Comfy实际资源在线和当前组合生成未测。
- tela-catalog.ts:6–43当前发布明确为tela-v0.4.4-ref2va-v4，图0–9、视频0–1、外部音频0–1；24fps，direct/window，音频auto/generate/forced/external/none；外部音轨不等于多音频语义参考；参数/角色/集合/图序/模式冲突校验。tela-lifecycle.ts:196,223有Hive互斥，实际当前资源状态未知。历史WAR-171 E4d commit a16d8f8、29/29定向测试、CPU媒体准备，非真实多模态GPU验证；当前已部署目录确实含v4代码，不能再笼统说Tela只支持图片，也不能声称音视频真实推理已验。
- packages/model-runtime/src/call-scripts/elevenlabs.ts及packages/server/src/server/models.ts:101–144 TTS/多人对白、音色查询/设计；WAR-170 elevenlabs-entity-voice-checkpoint-20261206.md记录历史中文TTS 22612B MP3、双人对白31807B MP3可读取、30音色；Voice Design实际创建/保存未测。音效、音乐、克隆、转写未证当前接入。SeedAudio历史独立产出不能算当前工具集成。未调用账户接口。
## 3 Agent路径（分别判断）
- 创作页 packages/workbench/src/pages/create/create-agent-tools.ts:45–58 generate_image/video/audio仅创建awaiting_confirmation卡片，不代表已生成；状态后续流程另行处理。
- 普通画布 packages/shared/src/canvas/tools/schemas.ts:18–25,85–92,101–108生成流程/模型列表/状态；workbench/src/lib/agent/canvas-tools.ts:13–28,31–58注册并执行全套builtin及plugin工具；agent-site-tools.ts提供site tools。普通agent-chat.ts:17–28支持用户图片文件part，:43–45明确managed professional会话另走宿主。canvas-tools.ts:35–40 canvas_view_image把真实图像bytes转换为模型file内容；services/api/text-agent.ts:121–135下载/stream。源码/调用链可见，模型真实识别效果未测。
- 专业Agent packages/server/src/models/director-text.ts:69–79请求为文本prompt、原文、role、stage等，无媒体附件；:800–811,956–962只读画布状态/节点、文本草稿、布局和呈现；:966–1009知识/skill/旧分析工具，不含模型列表、生成提交、状态、canvas_view_image。:1016文本用户消息、:1040 ToolLoopAgent；不能把普通画布工具自动视作专业工具。shared/canvas/tools/tools.ts:39–79节点读取白名单输出文本、提示、状态、图片storageKey/尺寸等，明确不序列化图像编码或临时链接，非真实视觉。当前源码未发现专业Agent视频、音频、帧序列、转写或声画同步感知入口。模型本身可能有能力，但当前产品路径无证据；不得以模型名或文件可播放推断真实感知。
## 4 最小感知与生成候选
复用现有生成后端、参数和媒体存储；专业运行器需按任务授权接入生成请求/状态/结果引用及真实图片内容，不机械为每API建新工具；保持主会话/Side/Node权限、GPU互斥、用户控制。专业意图与实际请求、素材与结果引用分离。图片优先复用普通Agent canvas_view_image的内容返回模式，先验证实际目标模型识别；视频可先使用带时间位置的首中尾/动作关键帧（候选，不是完整运动感知），必要连续帧/视频输入由真正支持的模型验证；对白可选转写但不代表音色/语气/环境音；音频与声画同步须真实音频及时间对齐的感知验证，用户实际观看试听仍是首片验收。程序ffprobe/ffmpeg负责轨道、时长、解码与格式，R video-delivery.ts:9–57现有技术检查及转码不证明专业质量。禁止把计划或元数据标为媒体观察E；记录实际证据与观察范围。无需独立自动审片系统，模型选型/是否引入额外VLM按实测缺口，不在此冻结。
## 5 后续
E4核查时间线/裁剪/音画分离/混音/粗剪播放/导出，区分生成拼接与电影剪辑。E3本轮只静态/部署核查和历史证据定点回查；未生成、未听审、未调用专业Agent或模型、未实测后端状态、未改业务，当前模型视觉/连续运动/声音/同步均不得声称已验。E3 Conditional Pass，待用户讨论确认进入E4。
