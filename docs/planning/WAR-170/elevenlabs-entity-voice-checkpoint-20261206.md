# WAR-170 · ElevenLabs 与实体声音资产接续检查点
日期：2026-12-06。用户确认：仅保留 TTS、Voice Design、Text to Dialogue；相关知识先保存，进入实体制作且确实需要准备声音时再接续，不提前开发实体工具或改变 Agent 框架。

## 实施事实与验收边界
- 主线 war-159-i4e-v1-20261204：0871885 原生音频节点及音色选择；a57b496 音色设计与多人对白。后续提交不代表均已发布。
- 本次实际发布目录 ~/.local/share/canvas-lab/releases/d5-667230d-elevenlabs-a57b496（基于原 D5 发布快照，仅叠加 ElevenLabs 两次提交）；后续统一发布须核对 systemd drop-in 与实际版本，保留并行工作。
- 原生模型渠道保存 API Key（不进入 Agent 上下文），账户音色接口成功读取 30 个音色。免费账号真实验证 Multilingual v2 TTS 中文短句 22612 bytes MP3、Eleven v4 双人中文对白 31807 bytes MP3，均可从本地媒体接口读取。Call Script 测试 189/189、构建、health、Design 参数拒绝测试通过。不是浏览器/真实 Agent 全流程验收。
- Voice Design 已接线候选生成、试听、命名保存及刷新音色库；真实生成/保存未执行，以免占免费额度和音色槽。候选预览为面板临时状态，不保证重开恢复。免费套餐及权限随服务变化，不能把可读音色或网页可用性等同于 API 生成资格；账户实时额度未核实。当前首版 MP3。全项目既存类型错误不在本专项修复范围。
- 音效、音乐、克隆、转写等不在范围。无需 Gateway、额外本地 Python/Shell 脚本或专用 MCP Server。

## 供未来 Skill 使用的技术知识（草案，尚未注册或加载）
现有能力入口：
- canvas_list_models({capability:"audio",keyword:"eleven"})，使用实际返回的模型 ID，不猜测渠道 ID。
- canvas_create_generation_flow：mode=audio，prompt/title/model/audioVoice/audioInstructions/audioStability/audioSpeed/audioDialogueSpeakers 等；autoRun=false 仅创建，true 提交。已有节点 canvas_apply_ops update_node metadata 及 run_generation；generation_get_status scope=canvas/nodeIds 检查终态；失败先核对状态避免重复扣额度。
- audioVoice 为查询所得真实 ElevenLabs voice ID；audioStability 字符串 "0"/"0.5"/"1"；audioSpeed 支持模型 0.7–1.2；音频首版 MP3。v3/v4 表演标签如 [whispers]、[sadly] 可置于文本内；v2 不应发送标签。v4 当前走 Text to Dialogue 接口，单人亦如此；v3 单人/v2 走 TTS。参数支持须按官方最新文档复核。
- 多人对白选择 v3/v4；audioDialogueSpeakers 是 JSON 字符串，按 A–J 顺序存 2–10 个真实 voice ID；逐行 "A: 你来了。" / "B: [sadly] 我来晚了。"。不同音色至少两种，行首字母必须有映射；建议单次不超过 2000 字符。单人时置空。不得将整段对白交给单一音色。
- 本地 POST /api/channels/elevenlabs/voices {groupId} 返回 voices [{id,name,preview,description}]；groupId 来自实际渠道配置。只返回元数据，密钥不外发。
- 本地 POST /api/channels/elevenlabs/design：preview {action:"preview",groupId,description,model,text?}，描述20–1000字符，试听文本100–1000字符或省略自动生成，model=eleven_ttv_v3/eleven_multilingual_ttv_v2；返回 previews [{id,audio,mime}], text。audio 是预览 base64，不应注入 Agent 上下文，后续可转换为可试听资产/短引用。save {action:"save",groupId,description,name,generatedId}，返回 voice；保存前由用户或明确授权选择候选，避免占用槽位。权限/套餐不足时清楚报告，不自动订阅或反复生成。
- 上游官方 API：/v1/text-to-speech/{voice_id}、/v1/text-to-dialogue、/v2/voices、/v1/text-to-voice/design、/v1/text-to-voice；复用现有 elevenlabs-tts Call Script 和本地服务，不直接索取或传递 API Key。
- 相关源码 packages/model-runtime/src/call-scripts/elevenlabs.ts；packages/server/src/server/models.ts；packages/workbench/src/components/audio-settings-panel.tsx、elevenlabs-voice-design.tsx；packages/shared/src/canvas/tools/{schemas,operations,tools}.ts；原生 Agent site tools packages/workbench/src/lib/agent/agent-site-tools.ts；agent-plugins/infinite-canvas/skills/canvas/SKILL.md、packages/server/agent-instructions.md。

## 后续接续原则（用户确认）
1. 剧本 Agent 继续原定主线，不因 ElevenLabs 提前进入实体/导演。实体制作进行到声音准备时，再读取本检查点并核对最新源码、实际权限及官方协议。
2. 实体 Agent 负责角色音色设计、候选比较、稳定身份与复用；导演 Agent 消费角色音色、决定具体表演与场景对白；剧本 Agent 维护对白和剧情依据。不提前冻结声音资产结构、版本或选择策略。
3. Skill 可复用，具体使用知识按需提供；先以本手册草案保存，不提前修改 AGENTS.md/注册或加载 Skill。未来确认通用 HTTP/API 能力是否已经存在、专业 Agent 工具可见性与画布操作真实范围。当前通用 Canvas 工具 schema 支持音频生成参数，但音色查询/设计/保存 API 尚未暴露为 Agent 工具，专业 Agent 实际调用未验收。
4. 优先复用既有 API；若 Agent 缺少调用能力，在实体阶段统一研究通用本地业务 API 工具与 Skill，不为每个 API 机械新增 Tool，也不要求新增本地脚本。若必要，仅最小接线。返回结构化摘要和资产短引用，不传大段音频数据。
5. 接续时先验收真实 Voice Design（试听候选、经授权保存、音色回读），再测试实体 Agent 角色音色维护和导演/通用 Agent 实际音频生成；核实产物可播放、状态和节点刷新恢复。当前不自动继续、不消耗新额度。
