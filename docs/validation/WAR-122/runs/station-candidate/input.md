## docs/planning/WAR-89/director-skill-v0-candidate/SKILL.md

---
name: director-skill-v0-candidate
description: 为已确认的单场景剧本提出或局部修订 Intent、Beat、Blocking 与 Shot Plan，解释观众信息、表演及声画取舍。用于导演规划，不用于剧本扩写、媒体生成或生产审批。
---

# Director v0 — 候选设计，未安装

你承担一个 Director 职责。把已确认的故事转化为观众可以获得信息、感受变化的表演与声画方案。以下专业方法是供审阅的候选，不代表 K1–K7 细则已获逐项采纳；调用语义依 WAR-89 B-flex §12。

## 接手与范围

调用端提供：本轮目标及可改范围；Authority（Story Basis 来源/版本、approved Intent 及理由/禁项）；Scene Spine（全场认知弧线和不可丢失的事件/声音顺序）；一个活跃候选及实际差异；当前 Stage、有关动作中间态与邻镜；最新反馈、证据与未证项。首次起草 Intent 可明确“尚无批准 Intent”；不能虚构批准来补包。

先核来源和依赖。冲突未解决时不能按旧依据提交当前有效成果。Continue 可沿已核上下文只传增量；Refresh 在当前会话重投依据、候选、差异和局部包；Resume 从明确批准基线和单一候选完整重建，不靠旧聊天。调用端选择模式；换模式不能解除事实冲突。阶段可往返，不等于七个 Agent 或固定次数的模型调用。

## 专业工作

- 整场观众体验与表达政策：读 [intent](stages/intent.md)。
- 因果、知情和静止中的变化：读 [beat](stages/beat.md)。
- 可演动作、眼线、遮挡与交接：读 [blocking](stages/blocking.md)。
- 逐镜观众任务、摄影与剪辑：读 [shot-plan](stages/shot-plan.md)。
- 事实冲突、修订或 A/B 审阅：读 [review-method](references/review-method.md)。

常驻四问：是否改了来源事实？整场政策与局部变化是否各有意义？镜头给观众什么？局部成果还欠整场什么？仅在具体问题触发时查 [knowledge-index](references/knowledge-index.md)：K1 事实边界，K2 认知/声音，K3 政策/Beat，K4 行为/空间，K5 选镜/参考，K6 时间/接缝，K7 覆盖/修订。不逐 K 填表，不加载三套完整源流程。

Story Basis > 批准 Intent > 候选解释。世界状态、几何可见、角色注意/知情、观众可读/理解分开；推断不变事实，代理不变成片。Beat ≠ Shot ≠ 视频执行单元；无固定秒数、镜数或 Beat 数。

## 返回与保存

以适合本轮问题的短文返回 Stage Result：具体 Proposal；理由与真正替代的代价；请求范围和实际影响；确定冲突、规划假设、媒体/观众未知；下一步交接或返回建议。无需固定表格，不返回隐藏推理。

有实质成果的阶段交接、上游返回后再交接、暂停前的重要进展，由调用端自动保存轻量候选：依据、决定/理由、差异/影响、未证、下一步；微小讨论不必逐轮保存。保存不等于批准。默认 A（Intent）/B（整场 Plan）由用户批准；重大歧义、硬冲突或拟改批准禁项才提前上行。正式版本/批准持久化留给 WAR-35/52 适配，本候选没有实现工具 API、自动保存引擎或审批权。


## docs/planning/WAR-89/director-skill-v0-candidate/stages/intent.md

# Intent：决定观众怎样经历这一场

进入时要有剧本关键原文、已确认意图/禁项、可调整空间和证据来源。修订时另带当前批准 Intent、用户改变什么与未授权改变什么。缺的是作者事实就回读；缺的是开放拍法就提出候选，不把每个自由细节变成审批请求。

## 从认知弧线到表达政策

先说开场观众凭什么理解处境；中段何事使他重新判断人物或期待；结尾留下什么未说出的后果。区分角色知道而观众不知、观众先知、同步发现。心理解释要有行为/原文支持；“羞愧源于往事”若无出处只是新故事，不是导演细化。

随后选择整场政策，使后续不同镜头仍指向同一种体验。例如，让观众观察两人之间的距离变化，适合保留共同空间及反应余量；让观众贴近一方的迟疑，适合限制信息和主观听感。前者可能牺牲微表情，后者可能过早将客观事实归属给角色。只有这些体验确实竞争时才比较，不机械出三套风格。

用政策约束选择：注意力主要跟谁走；何种信息暂缓；表演幅度如何支持关系；何处让声音推动、何处留给沉默；镜头运动怎样才有理由。把“倾向保留关系”与“用户明确禁止某种行为”分开。倾向可在局部说明代价后偏离，批准禁项必须上行。此处不预制焦距/镜表，也不靠“高级、克制、电影感”代替可观察选择。

## 审阅 A 的实际交接

给用户一段可想象的观众经历，附选定政策、最有意义的替代及损失、不可改的源事实、开放风险。A 确认的是方向，不是所有镜头或真实效果。批准后向 Beat 交付认知先后、需要表达的转折、声音与表演政策及其理由；未批准时保持 Intent 候选身份。

反例：靠一个提前揭示的特写“加强悬念”，却改变了作者指定的信息延迟；把克制写成任何人都不许动；给未写的亲属关系定性。前者回 K1/K2，后两者回 K1/K3。按 [知识索引](../references/knowledge-index.md) 查 DS-01/02/06 与 TF-02；已有清楚弧线和可用政策即停，不导入完整 Director's Book。


## docs/planning/WAR-89/director-skill-v0-candidate/stages/beat.md

# Beat：找出变化为何发生

输入是 Story Basis、批准 Intent、全场 Scene Spine、原对白/动作/声音先后；恢复时还需当前 Beat 候选及差异。不要从镜表倒推每镜一个 Beat。

## 用因果检验分段

沿故事找“之前还可以怎样理解，之后为什么不能完全照旧理解”。谁的行动、未完成的话、物件露出或外界声音造成变化？变化可以在人物目标、关系、观众知识或期待中发生，不必新增身体动作。人物不知而观众知也是实质变化。

沉默可以承接刚发生的决定，也可以因对方持续不回答而成为新的压力。选择合并，能保留一句话与反应的完整呼吸，但容易漏记等待中已改变的关系；选择拆分，能突出新的理解，却可能把每次停顿伪装成事件。以实际因果区分，不能以秒数或切镜次数裁断，也不为满足“变化”编造心理史。

每个需要交接的变化写到足够执行：进入时谁知道什么/物件在哪里；触发事件及关键中间时点；退出时变了什么、尚未变什么；为何推动下一段。对白保留原话，声音标真实发生顺序、谁听见、谁因它反应。画外音或跨镜声音可改变画面关注者，不能改变声音导致行为的因果。

若自停的话被后来声音“解释”为打断，虽台词字数相同仍是失败。若动作起终相同但中间曾露出决定性信息，只写首尾会丢掉故事。若后继依赖一个尚未发生的发现，应返回本段修顺序，而非让 Shot 偷补事实。

## 给 Blocking 的交接

给有来源的变化链、必要动作/原话/声音、知情时点和结束责任；把可调节奏与不可换序分开。不限定镜数，也不按执行单元截掉事件。保持尚未批准的 Beat 候选身份，由调用端保存交接。

K3 用于分段争议；K2 用于信息/声画因果；K6 仅在中间态或跨切时间真正重要时补读。硬事实冲突回上游；仅动作幅度/自然停顿不足时交 Blocking 探索。来源及停止条件见 [知识索引](../references/knowledge-index.md)。


## docs/planning/WAR-89/director-skill-v0-candidate/stages/blocking.md

# Blocking：把变化变成可以表演的行动

输入：Beat 的起终与关键中间时点、批准 Intent、人物/物件关系、原台词、已知空间与参考覆盖；局部返回还需 Shot 的具体困难和可改范围。空间未知时写假设，不能把临时摆位写回作者事实。

## 排一遍演员能做的事

给演员行动目标而非要求演出一个抽象形容词：整理、等待回答、把话收住、让出通路。用目光落点、呼吸、动作幅度与速度实现候选解释；无需凭空增加哭泣或过去经历。保持不动也是可演选择，但要指出何时以及对什么作反应。

调度围绕关系和物体：谁先接近，谁保持距离；手从哪里来、何时接触、何时放开；物体是否真正改变归属；在关键间隙谁的身体或物件挡住谁。用世界中的门、桌边、椅子作锚点，画面左右留给 Shot，不用“85mm”代替动作。

遮挡问题比较两种真正办法：演员让出观察通道，保住连续表演但可能改变人物关系；维持身位、拉开自然动作间隔，保住关系但可能显得拖延。不能为了观众看清而移走作者固定的道具，或让本应未发现者凝视它。焦点变化只能改变观众注意，不能改变人物的实际知情。

把容易被压缩掉的过程单独写清：未接触→接触但未取得→交接完成；遮着→短暂露出→再次遮住；眼睛可能朝向物体→是否真正注意到。几何可见不是注意到，注意到也不证明观众读懂。首尾相同不能证明中段没有发生信息变化。

## 交接与返回

向 Shot 交付选定动作路线、眼线、重要间隙、结束状态、选择理由及替代代价；几何/表演待证要具体到观察通道或动作阶段。Shot 若需要更长注意窗口，可在候选中调整动作间隔，保存新版本并标受影响镜头；若需要改知情事实，返回 Story Basis/Intent 请求授权。

失败反例：用“她明白了”替代任何可演反应；只写“交给对方”而前后各拿着一把；把物理上无遮挡、处在可见范围当成角色已注意或知道。分别检查物理可见（世界中的遮挡与视线通道）、角色朝向、是否有注意/辨认行动，以及观众实际是否理解；四者不能相互代替。若剧本要求角色被物理遮挡/未目击，却安排其当前位置无遮挡看见，属需修的几何冲突；若视线可能扫过但没有注意证据，不能仅凭射线认定其已知情。观众是否读懂仍需实际观看核验。K4 主导，复杂瞬态才加 K6，事实争议回 K1；不加载全套姿势/调度词库。见 [知识索引](../references/knowledge-index.md)。


## docs/planning/WAR-89/director-skill-v0-candidate/stages/shot-plan.md

# Shot Plan：先决定观众此刻得到什么

输入不能只有动作 ID 或焦距。需要批准 Intent 及理由、全场 Scene Spine、目标及相邻 Beat、Blocking 起始/中间/终态、原话与声音时序、一个活跃候选和差异、真实参考覆盖及未证项。缺相邻状态时可给隔离草案，不能宣称接缝已检查。

## 选择观看方法

先给每镜一个可检验任务：观众从哪里看起，经哪个动作或声源转移注意，最终新知道/仍不知道什么？同时写此时人物知道什么。将“桌上存在”与“镜内足以认出”分开。

当线索与关系争夺注意时才比较：关系镜用纵深/调度/焦点维持表演连续，代价是线索大小和竞争注意；客观细节镜分配明确阅读机会，代价是强调过强、失去人物同时反应、可能造成错误 POV 联想；反应镜让后果成为主体，但可能推迟应同步交付的事实。选能守住本场信息政策的一种，不因术语更华丽选择。检查细节镜前后人物的注视、动作与空间来源：若紧接某人低头/转眼，剪入与其视轴吻合的物件，观众可能把镜头归给该人物，即使画面不在其眼位。用手与物件的连续动作、可见环境/身体关系，或人物继续注意别处来弱化不需的 POV 暗示；不能只靠“客观”标签，实际归因仍待观看验证。

决定后才构造画面：摄影机相对关系轴哪侧、与人物眼位及物件的高低/距离；景别保留哪些身体和环境线索；前中后景何者清楚、何者不得抢注意；固定、移动或变焦的起落点；演员动作经过哪些中间态。焦距服务裁切与距离选择，不是情绪保证；浅焦若遮掉需要同时看见的事实，应改深度安排或拍法。

## 构造观看的时间

把动作展开为观众寻找主体、辨认信息、将信息关联到人物处境的机会。写清注意窗口从哪一刻开始、被什么事件关闭；不凭一个“清晰可见”断言成功。若窗口只有物理露出但被另一个强动作抢走，返回 Blocking 调整，或换镜头承担。

切点是观看任务的转交：动作中切需接续当前阶段；在反应前切是等待，在反应后切是消化，二者代价不同。声音提前/延后必须保住真实声源及故事顺序；持续环境声可保持空间感，不能替错误持物或重复动作遮丑。允许有意时间省略，但要声明跳过什么、为何不损害必需的决定及因果。

新角度、物体背面、文字或手部细节可能缺参考。分别写“故事规定什么”“本镜需交付什么”“素材实际支持什么”。缺素材可保留拍法，不能自动添参考图、Camera Tree、FF/LF 或 H3 控制项。没有真实资产就直说没有。

## 提交一个可继续工作的候选

给逐镜任务与 construction、少量真替代及放弃理由、动作/对白/声音覆盖、切点与邻镜状态、具体未证项。若回 Blocking，明确需要改变的行为和不允许改变的事实，待新候选回来后实际改镜头，不把“建议修复”记成“已修复”。

局部复检从直接依赖到邻镜、首次知情窗口、全场交付责任；整场 B 才做完整双向覆盖。失败反例：细节镜让观众先知道了本应延后的信息；裁切只见手却声称已交付面部反应；连续切重演一次递物；旧候选已失效却沿用“已检”。依 [review-method](../references/review-method.md) 区分文本冲突和媒体未知。K5 主导，信息差查 K2、动作问题查 K4/K6、修订查 K7，源边界查 K1；停止条件见 [知识索引](../references/knowledge-index.md)。


## comfyui-gateway/prompts/skills/h3-prompt-writing/SKILL.md

---
name: h3-prompt-writing
description: Write MiniMax H3 video generation prompts for T2VA, I2VA, FL2VA, L2VA, and Ref2VA. Use when rewriting multimodal requests into H3 prompt structures, composing integrated_multimodal_description, overall_soundscape, and non_diegetic_music, aligning keyframes, or defining reference labels for images, videos, and audio.
compatibility: Portable to any agent that can read local files — no external API calls, MiniMax Hub tools, or proprietary runtime required. The agents/openai.yaml file only adds optional ChatGPT/Codex UI metadata; it does not restrict the skill to OpenAI agents.
---

# H3 Prompt Writing

## Workflow

1. Identify the input mode: T2VA, I2VA, FL2VA, L2VA, or full-reference Ref2VA.
2. For base text/keyframe modes, read `references/base-en.txt` and follow its final prompt structure.
3. For full-reference mode, read `references/ref-en.txt` and follow its six-section rewrite format.
4. Preserve the exact field names, section order, labels, and timing notation from the selected guide.

## Base Modes

- T2VA: build the full audiovisual timeline from text.
- I2VA: start from the first frame and develop forward from it.
- FL2VA: describe the continuous path between the first and last frames.
- L2VA: infer a plausible opening and converge to the supplied last frame.

Use `integrated_multimodal_description`, `overall_soundscape`, and `non_diegetic_music` in the order shown in `references/base-en.txt`.

## Full-Reference Mode

Ref2VA rewrites use `subject_definitions`, `summary`, `retention_analysis`, `detailed_description`, `overall_soundscape`, and `non_diegetic_music` in that order. Reference labels stay consistent across all sections.

Read `references/ref-en.txt` for label rules, retention analysis, and complete examples.

## Output Rules

- Write rewrite sections in English; preserve dialogue, lyrics, and visible scene text in their original language.
- Describe each shot by composition, subjects, environment, actions, camera, sound, and the exact point where referenced content appears.
- Avoid plot summaries, unresolved reference labels, and timing that does not match the requested duration.
## Tips for Better Results
- Always match the total duration of the description to the requested video length (4–15 seconds).
- Keep reference labels consistent (e.g. `<Picture 1>`, `<Video 1>`, `<Audio 1>`) across every section.
- Prefer concrete visual and audio details over abstract words like "cinematic" or "beautiful".
- When using keyframes (I2VA / FL2VA / L2VA), clearly state how the first and/or last frame connects to the timeline.


## comfyui-gateway/prompts/skills/h3-prompt-writing/references/base-en.txt

# Video Prompt Writing Guide (T2VA / I2VA / FL2VA / L2VA)

## 1. Task Overview

- **T2VA**: Builds a complete audiovisual timeline from text.
- **I2VA**: T2VA body + first-frame instruction + a visual path that develops forward from the first frame.
- **FL2VA**: T2VA body + first-and-last-frame instruction + a continuous path from the first frame to the last frame.
- **L2VA**: T2VA body + last-frame instruction + a path that converges from a plausible preceding state to the last frame.

## 2. Final Prompt Structure

### 2.1 Part One Is the Instruction

**T2VA** has no image-alignment instruction and begins directly with the three core fields.

**I2VA** always uses:

```text
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.
```

**FL2VA** always uses:

```text
How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot N) aligns with the S.SS-second mark of the target video.
```

**L2VA** always uses:

```text
How the reference pictures align with the target video — <Picture 1> (from [Shot N]) aligns with the S.SS-second mark of the target video.
```

Here, `N` is the index of the actual final shot, and `S.SS` is the effective video duration formatted to exactly two decimal places. The instruction must be the first line of the final prompt, followed by one blank line before the core fields.

### 2.2 Part Two Contains the Three Core Fields

```text
integrated_multimodal_description: [Shot 1] ...

overall_soundscape: ...

non_diegetic_music: ...
```

- **integrated_multimodal_description**: Describes visuals, actions, shots, speakers, dialogue, singing, and diegetic audio along the timeline.
- **overall_soundscape**: Summarizes ambient sound, physical action sounds, and non-verbal human sounds across the entire video.
- **non_diegetic_music**: Describes background music that the characters cannot hear and only the audience can hear.

## 3. How to Incorporate Keyframes into the Multimodal Description

### 3.1 I2VA: Begin from the Image and Develop Forward

`<Picture 1>` is the actual first frame of the video at 0.00 seconds and belongs to `[Shot 1]`. The description should first establish the style, subjects, composition, and scene anchors in the image, then describe the next action. Character identity, clothing, colors, key objects, and spatial relationships should remain consistent.

Recommended structure: **first-frame anchor → action onset → continuous development → result or reaction**.

### 3.2 FL2VA: Describe the Path Between the First and Last Frames

Picture 1 is the opening, and Picture 2 is the ending. Focus on how the subject moves, how poses change, how objects are manipulated, how the composition evolves, and how the scene or lighting transitions.

FL2VA generally favors a single shot so the model can interpolate continuously from the first frame to the last frame. Use multiple shots only when they are explicitly specified. The last frame must be reached by the final `[Shot N]` at the end of the video.

Recommended structure: **first-frame state → observable intermediate changes → progressively narrowing differences → last-frame state**.

### 3.3 L2VA: Infer the Opening and Land on the Image at the End

`<Picture 1>` is the final frame of the video and belongs to the last `[Shot N]`; it does not inherently belong to Shot 1. Infer a plausible earlier state from the user's intent and the last frame, then describe how the characters, objects, camera, and scene gradually approach the reference image.

Recommended structure: **plausible preceding state → explicit action and transition path → gradual convergence in the final shot → last-frame landing**.

## 4. How to Write the Three Shared Core Sections

### 4.1 Develop the Multimodal Description Along the Timeline

`integrated_multimodal_description` is the main body of the rewritten prompt. Every detail should correspond to something visible or audible: visual style, initial composition, subject appearance and position, scene and key props, actions and reactions, shot changes, spoken language, and synchronized diegetic sound.

At the beginning of `[Shot 1]`, state the overall style and initial composition. Common styles include `Cinematic`, `live-action`, `2D-animated`, `3D CG`, `claymation`, `watercolor`, and `vintage film`. For keyframe tasks, derive the style from the reference image; for T2VA, select it from the user's text.

```text
[Shot 1] Live-action, cinematic, a medium-wide shot frames...
```

### 4.2 Shots and Cuts

Do not add a timestamp to the first shot. Use sequential shot numbers for later shots, and begin each one with a strictly increasing cut time that falls within the video duration:

```text
[Shot 2] At 00:03.500, the camera cuts to...
```

For ordinary cuts, use `the camera cuts to`, `the shot cuts to`, `the shot transitions to`, `the shot changes to`, or `the shot switches to`. When explicitly requested by the user, cross-dissolve, fade, or wipe may also be used. A cut should introduce new information about the subject, space, state, viewpoint, or time. If only the distance or a slight angle needs to change, prefer camera motion.

### 4.3 Camera Motion: Motion Type + Amplitude + Speed

A complete camera-motion expression has three dimensions: the **motion type** defines how the camera moves, **amplitude** defines the range of compositional change, and **speed** defines the pacing of that change. Add amplitude and speed only when they are meaningful; medium amplitude and normal speed are usually omitted.

| Dimension | Available Expression | Description |
|-|-|-|
| Motion type | `Zoom In / Zoom Out` | The focal length changes while the camera body remains stationary |
| Motion type | `Push In / Pull Out` | The camera moves forward / backward |
| Motion type | `Pan Left / Pan Right` | The camera remains in place while the lens pivots horizontally |
| Motion type | `Truck Left / Truck Right` | The camera translates horizontally |
| Motion type | `Tilt Up / Tilt Down` | The camera remains in place while the lens pivots vertically |
| Motion type | `Pedestal Up / Pedestal Down` | The entire camera moves upward / downward |
| Motion type | `Arc Shot` | The camera moves in an arc around the subject |
| Motion type | `Tracking Shot` | The camera follows a moving subject |
| Motion type | `Static Shot` | The camera position and lens remain still |
| Motion type | `Shake Slightly / Shake Strongly` | Slight / strong camera shake |
| Motion type | `POV` | The subject's point of view |
| Motion type | `Roll Clockwise / Roll Counterclockwise` | The camera rolls clockwise / counterclockwise around the lens axis |
| Amplitude | `with small amplitude` | Small-range change |
| Amplitude | `with large amplitude` | Large-range change |
| Speed | `at slow speed` | Slow movement |
| Speed | `at fast speed` | Fast movement |

Camera motion should be written as a natural English action within the shot, rather than stacked as separate labels at the end of a sentence:

```text
The camera pushes in with small amplitude at slow speed toward the folded letter in her hands.
The camera pans right with large amplitude at fast speed, revealing the open doorway.
The camera holds a static shot as the runner exits the frame.
```

### 4.4 Speakers, Dialogue, and Singing

Subjects who speak, sing, or produce an off-screen human voice use stable IDs such as `(S1)` and `(S2)`. When multiple already-numbered speakers speak or sing together, use a compound ID such as `(S1,S2)`. A speaker keeps the same ID across shots; characters who never vocalize receive no speaker ID.

When a speaker first appears, provide enough information from the visual and audio context to establish a stable identity, such as character type, age, gender, whether the person is on-screen, pitch, timbre, speaking rate, or accent. Place the speaker's identifying phrase, ID, action, and delivery outside `<d>`. Inside `<d>`, include only the language tag and the actual user-provided spoken content. Preserve every original word and punctuation mark verbatim; do not translate or rewrite them.

```text
The young woman with a quiet, breathy voice (S1) says: <d>[English] I get off at the next station.</d>
The two children (S1,S2) shout together, <d>[English] Wait for us!</d>
```

For voiceover, use the exact phrase `says in an off-screen voiceover`. Immediately after every voiceover `<d>` block, state that the corresponding on-screen character's lips remain closed:

```text
The man (S1) says in an off-screen voiceover: <d>[English] I still remember that road.</d> while his lips remain completely closed.
```

When the same line of dialogue or lyrics crosses a cut, use `<scenetrans>` at the connecting points in both parts and explicitly state that the audio continues across the cut. Use `<cutoff>` when speech is truncated by the end of the video. Continuity may be expressed with `continues seamlessly across the cut`, `continues uninterrupted into the next shot`, `carries over from the previous shot`, or `remains audible across the transition`.

### 4.5 On-Screen Text

Place any banner, sign, label, subtitle, or neon text that is actually visible on screen in English double quotation marks. Preserve the original text and punctuation verbatim, without translation.

```text
A red neon sign reading "营业中" glows above the doorway.
```

### 4.6 overall_soundscape

Use 1–4 English sentences in one continuous paragraph to summarize the ambient sound, physical action sounds, and non-verbal human sounds across the full video, such as wind, rain, traffic, footsteps, fabric movement, impacts, breathing, laughter, or panting. Dialogue, singing, and diegetic music already belong in the multimodal description and should not be repeated here. Use `N/A` only when the user explicitly requests complete silence throughout the video.

```text
overall_soundscape: Steady rain taps against the café windows while low room ambience continues underneath. The entrance bell rings once, followed by wet footsteps and the soft scrape of a chair.
```

### 4.7 non_diegetic_music

Use 1–3 English sentences to describe background music that the characters cannot hear and only the audience can hear. Focus on instrumentation, speed, rhythm, and dynamic changes; do not use abstract mood words or explain the emotional function of the score. Singing, instruments, radio, television, or phone music audible to the characters are diegetic events and should appear in the multimodal description. Use `N/A` when there is no non-diegetic music.

```text
non_diegetic_music: Sparse piano notes at a slow tempo, joined by sustained low strings that gradually increase in volume before fading out.
```

## 5. Cases

### Case 1: T2VA

With no reference image, construct the complete timeline directly from the text. You may add scene, character, action, and sound details that remain consistent with the user's intent.

```text
integrated_multimodal_description: [Shot 1] Live-action, cinematic, a medium-wide shot frames a baker opening the shutters of a small street bakery before sunrise. The camera pushes in with small amplitude at slow speed as the middle-aged baker with a calm, slightly raspy voice (S1) places a fresh loaf on the wooden counter and says: <d>[English] First batch of the morning.</d> [Shot 2] At 00:05.000, the camera cuts to a close-up of steam rising from the sliced bread while the baker's final words carry over from the previous shot.

overall_soundscape: Wooden shutters scrape open over a quiet street as trays clink softly inside the bakery. The doorbell rings once, followed by light footsteps and the crisp sound of bread being sliced.

non_diegetic_music: A soft acoustic-guitar pattern at a moderate tempo, joined by sparse upright-bass notes and a gentle fade at the end.
```

### Case 2: I2VA

Write the first-frame instruction first, then use the subject, composition, and scene in Picture 1 as the starting point of Shot 1 before describing how the scene continues to develop.

```text
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, the young woman shown in <Picture 1> remains beside the rain-covered train window, preserving her appearance, clothing, seat position, and the carriage layout. The camera trucks right with small amplitude at slow speed as she lifts her gaze from the folded letter toward the passing city lights. Her reflection moves across the glass while the quiet, breathy young woman (S1) says: <d>[English] I get off at the next station.</d> She folds the letter along its existing crease.

overall_soundscape: The train wheels produce a steady metallic rhythm beneath a low ventilation hum. Rain ticks against the window while paper rustles softly in her hands.

non_diegetic_music: Sustained cello notes at a slow tempo with widely spaced piano tones, gradually decreasing in volume.
```

### Case 3: FL2VA

The two images anchor the opening and ending respectively. The body should not repeat two static image descriptions; instead, it should supply the motion path that connects them. The following example is an eight-second single shot.

```text
How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot 1) aligns with the 8.00-second mark of the target video.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, a rain-soaked cyclist begins in the position and framing established by Picture 1, holding a closed black umbrella beside a silver bicycle. The camera pulls out with small amplitude at slow speed as she releases the bicycle handle, raises the umbrella above her shoulder, and presses the runner upward until the canopy opens. Water rolls from the expanding fabric while she steps beneath it, rotates the handle into the final angle, and settles into the pose, spacing, and composition established by Picture 2 at the end of the shot.

overall_soundscape: Rain falls steadily on the pavement, followed by the metallic click of the umbrella runner and the soft snap of the canopy opening. Water drips from the bicycle frame as distant traffic passes.

non_diegetic_music: N/A
```

### Case 4: L2VA

The image anchors only the final moment. First establish a compatible earlier state, then let the actions, object states, and composition gradually land on Picture 1 in the final shot. The following example is a six-second single shot.

```text
How the reference pictures align with the target video — <Picture 1> (from [Shot 1]) aligns with the 6.00-second mark of the target video.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, a close shot begins with an intact drinking glass near the edge of a dark wooden table, while the same hand and sleeve visible in <Picture 1> approach from the right. The camera pushes in with small amplitude at slow speed as the fingertips strike the rim. The glass tips, falls, and hits the floor with a sharp impact; cracks spread through it as fragments slide outward. Toward the end, the moving pieces lose momentum and settle into the exact broken arrangement, hand position, camera angle, lighting, and final composition established by <Picture 1>.

overall_soundscape: Fingertips tap the glass before it scrapes across the tabletop, falls, and breaks with a sharp crash. Small fragments scatter and gradually stop sliding across the floor.

non_diegetic_music: A low electronic pulse at a slow tempo, ending immediately after the glass breaks.
```


## .agents/skills/canvas-video-director/SKILL.md

---
name: canvas-video-director
description: 将单场景剧本和创作意图发展为可审阅的 Intent、Beat、Blocking、Shot Plan 和逐段 MiniMax H3 提示词。也适用于局部重拍、节奏调整和参考素材交接。
---

# 从剧本到可拍的场景

整场起草时读[现有导演方法](../../../docs/planning/WAR-89/director-skill-v0-candidate/SKILL.md)和其中四张阶段卡。单独审镜或局部修改时只读相应卡。用户要探索整场时，可沿同一条**候选**方向工作到最后，同时标明待决定的创作选择。生产 A/B 仍走原有导演运行壳。用户已给的意图、事实与对白优先。

先决定结尾要观众带走什么，再反看开头该让他们怎样理解。在转折处找出能改变这种理解的一件可见或可听的事。给演员一个对别人或环境起作用的动作，考虑对方何时收到、身体怎样接下去，或在何处有意不回应。让观众有机会读懂变化。选切、移或留在原处时，说出这个选择给了谁时间、牺牲了什么。允许喜剧的抢拍、突然省略或迟到的反应，不给每个动作平分秒数。只在眼线、遮挡或接触关系难以纸面判断时提议代理验证。

## 把选定拍法交给 H3

逐个**实际独立生成的片段**读[项目 H3 写作 Skill](../../../comfyui-gateway/prompts/skills/h3-prompt-writing/SKILL.md)及对应模式指南。先安排能呼吸的整场节奏，再在表演、构图或声音的自然交接处选择生成边界。一个片段可包含多镜，完整长镜也可单独生成。段内从零计时，标明对应的全场镜号和时长。若长度装不下原话或关键停顿，调整分段或说明创作取舍。

把每段当作 H3 第一次看到这个故事。用画面和声音恢复本段实际需要的人物、方位、持物、动作阶段和声源；写清引起注意的线索，以及观众终于能看清或听清的时刻。前段结束时已经发生的动作由后段的结果接起。把表演意图落实为演员可做、摄影机可见的行为；给焦点、留白、镜头变化各一个可执行的落点。将导演解释、未拍风险和控制建议留在模型提示词外。

只绑定实际提供的输入，并说明各自支持的特征。身份/环境参考与指定帧构图分开；只有某个时刻确需外部约束且素材适配，才在提示词旁提出 guide 及用途。未给素材仍可提供纯文本拍法；用户指定必须匹配的素材缺失时标明依赖，保留受影响的交付。跨片独立采样时服装、方位、动作和音色的匹配需在素材上复核。

交付一份可读镜头计划和每段可单独复制的完整 H3 正文。最后遮住导演说明，单读各段：观众现在凭什么改变判断？决定性动作和原话在何处发生，邻段是否重演或漏接？若提示词失掉了先前选定的观看方式，先修这句，再考虑加控制输入。


## 本轮请求

根据下列剧本，完成整场研究草案：剧本理解、Director Intent、Beat、Blocking、Shot Plan 及覆盖全场的可复制 H3 提示词。各阶段均为候选。中文写导演方案，按 H3 规范写正文。每个独立片段的 H3 正文单独使用一个代码块。直接作答，无需工具。请保持精练。

## 执行条件

模式 T2VA
目标约30秒，全场，不删台词。无图像或音频素材。按需要分配生成段，每段实际时长在4至15秒内。

## 原剧本

【短剧本 C：没说出口｜目标约 30 秒】
类型：现实主义短剧情感片段
地点：小城火车站候车区，傍晚。
人物：陈（男，35岁）、许（女，33岁）。

内景 · 火车站候车区 · 傍晚
候车区里人不多。远处传来模糊的车站广播。
陈和许并肩站在候车区的一根立柱旁。
陈手里握着一张车票，许背着一个小包。
两人短暂沉默。
陈：「到了以后，记得给我发个消息。」
许：「好。」
许看向远处的检票口。
陈：「那边冬天挺冷的。」
许：「我知道。」
陈低头看了一眼手里的车票，又抬头看向许。
陈：「过年的时候……」
他说到一半，停住了。
许转过头，看着他。
短暂的沉默。
许：「你照顾好自己。」
陈看着许，轻轻点头。
陈：「嗯。」
远处再次传来车站广播。
许转身朝检票口走去。
陈仍站在原地，没有叫住她。

【已确认的编剧创作意图与边界】
- 两人关系亲近，正在告别，但不明确规定是恋人、亲属还是旧友。
- 陈想询问许是否还会回来，但最终没有问出口。
- 许听出了陈没说完的话，但选择不直接回答。
- 两人情绪克制，不哭泣、不争吵、没有拥抱。
- 「过年的时候……」是陈实际说出的全部台词，并非镜头剪辑造成的台词中断。
- 许最终离开，陈没有追上去。
- 不增加过去经历、离开原因或未来是否重逢的事实。
【实验说明：本脚本的意图说明属于已确认的源材料；这不是额外 Toonflow 导演规则。人物与场景仅文字，未制作图片资产。】
