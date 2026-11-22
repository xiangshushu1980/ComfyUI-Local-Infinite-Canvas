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


## comfyui-gateway/prompts/skills/h3-prompt-writing/references/ref-en.txt

# Full-Reference Mode Rewrite Output Format Guide

This guide explains how rewrite outputs are organized and written in full-reference mode.

Write all six rewrite sections in English. Preserve the original language only for dialogue and lyrics inside `<d>` and for text visibly present in the scene.

**Description detail:** Make `detailed_description` as detailed and explicit as possible. For each shot, clearly establish the current composition, subject appearance and position, environment and lighting, actions and state changes, camera movement, current sound, and the points where referenced content actually appears or takes effect. Avoid reducing the description to a plot summary or a list of reference relationships.

> The basic formats for shots, camera movement, speakers, dialogue, and ordinary sound are shared with the Video Prompt Writing Guide (T2VA / I2VA / FL2VA / L2VA). This guide focuses on the reference labels, analysis sections, and format differences specific to full-reference mode.

## 1. Overall Structure

A complete rewrite output consists of six sections in the following order:

| Section | Purpose |
| --- | --- |
| `subject_definitions` | Defines referenced content and its reference labels |
| `summary` | Summarizes the task type, target video, and main reference relationships |
| `retention_analysis` | Describes how referenced content is preserved, transferred, or reused |
| `detailed_description` | Describes visuals, actions, shots, sound, and dialogue in playback order |
| `overall_soundscape` | Summarizes ambience and physical sounds |
| `non_diegetic_music` | Describes background music audible only to the audience |

## 2. Reference Labels and Definitions (`subject_definitions`)

Full-reference rewrites use four types of labels to identify the source and role of referenced content:

| Label | Meaning |
| --- | --- |
| `<Subject N>` | Visible content abstracted from reference assets that can be reused or modified in the target video |
| `<Picture N>` | A reference image used as a concrete target frame or shot-planning anchor |
| `<Video N>` | A reference video that provides an editing source, continuation starting point, or whole-video temporal structure |
| `<Audio N>` | An audio signal that is copied or referenced |

> Once a reference label is assigned to a piece of content, it keeps the same meaning across `subject_definitions`, `summary`, `retention_analysis`, `detailed_description`, and the audio sections.

`subject_definitions` defines each piece of referenced content that must be tracked separately later, such as a person, an environment, a source video's structure, or an audio track. Give each item its own line and explain what its label denotes, its reference role, and the main features to follow; name the corresponding source asset when its provenance needs to be made explicit. If `<Picture N>` or `<Video N>` only identifies the source of another referenced item and will not be analyzed or used separately later, cite it inside that item's definition without adding a separate line. `retention_analysis` records where each referenced item appears and whether it is fully preserved, partially preserved, transferred, or reused.

### 2.1 `<Subject N>`

`<Subject N>` is used for reusable visible content, including:

- People, animals, or objects
- Scenes, backgrounds, or environments
- Clothing, props, interfaces, or visual effects
- Styles, actions, expressions, or poses

It represents a content unit that will actually be used in the target video, rather than the source file itself. One subject may be defined by multiple reference assets, and one reference asset may provide multiple subjects.

```text
<Subject 1> is the young woman in <Picture 1>, with long dark hair, a blue cardigan, and a thin silver necklace.
```

When the same subject comes from multiple assets, combine the sources and state what each asset provides:

```text
<Subject 1> is the woman whose appearance comes from <Picture 1> and whose walking motion comes from <Video 1>.
```

### 2.2 `<Picture N>`

Use a standalone `<Picture N>` when the reference image itself serves as a shot's first frame, keyframe, last frame, edited keyframe, or composition anchor:

```text
<Picture 2> is the first frame of [Shot 1], showing a woman seated beside a café window.
```

If an image is used only to define a character, scene, costume, or style, do not create a standalone picture entry. Instead, cite the image source inside the corresponding `<Subject N>` definition.

When an image acts as a storyboard or shot-planning reference, state which shots it maps to and what planning information it provides:

```text
<Picture 3> is a storyboard reference for [Shot 1] and [Shot 2], defining their viewpoint, subject placement, and shot order.
```

### 2.3 `<Video N>`

`<Video N>` is reserved for whole-video relationships, such as:

- Editing an original video
- Continuing from the end of an original video
- Referencing the original video's camera movement, cuts, rhythm, or temporal structure

```text
<Video 1> is the source video for the target video edit.
```

If a person, object, scene, action, or effect from a reference video is reused as visible content, it still belongs under `<Subject N>`. `<Video N>` identifies the asset or structural source and does not replace subject labels.

### 2.4 `<Audio N>`

`<Audio N>` represents a standalone audio asset or an enabled synchronized audio track from a reference video. Common uses include:

- Copying all or part of an audio signal
- Referencing a background-music style
- Referencing a speaker's voice timbre and delivery
- Using dialogue, lyrics, or sound effects from the original audio
- Referencing beat, rhythm, or audio continuity

When an `<Audio N>` explicitly corresponds to a target speaker, reuse that speaker's global ID in the definition: write `<Subject N> (Sx)` when the speaker maps to a defined subject, or use a stable voice description followed by `(Sx)` otherwise. The ID comes from the target video's global speaker order and is not independently assigned or renumbered in the audio definition. See Section 5.4 for the speaker-numbering rules:

```text
<Audio 1> is the voice-timbre reference for <Subject 1> (S1).
```

When one audio asset serves multiple roles, describe those roles in one natural sentence rather than creating additional subsections.

### 2.5 Visual and Audio Tracks from the Same Reference Video

`<Video N>` and `<Audio N>` are numbered independently. Each index indicates only the label's order within its own category and does not encode a pairing between the two categories. The same reference video may therefore correspond to `<Video 1>` and `<Audio 2>`; different indices do not prevent them from coming from the same source asset.

An ordinary reference video does not create `<Audio N>` merely because the file contains sound.

An `<Audio N>` definition primarily states the audio's role and does not have to name the `<Video N>` it comes from. State the shared source only when needed to remove provenance ambiguity, for example:

```text
<Video 1> is the source video for the target video edit.
<Audio 2> is the synchronized audio track of <Video 1> and is reused in the target video.
```

## 3. `summary`

This section uses one short English paragraph to summarize the target video and its reference relationships. It begins with a square-bracketed task-type prefix:

```text
[reference generation] ...
[video editing + reference generation + audio reuse] ...
```

Choose task types according to the actual role each reference asset plays in the target video:

| Task type | When to use it |
| --- | --- |
| `keyframe completion` | An image serves as the target video's first frame, keyframe, last frame, edited keyframe, or another concrete frame anchor |
| `reference generation` | An image, video, or audio asset provides generation guidance for a character, scene, style, action, camera movement, storyboard, and so on, without serving as a concrete frame or as the source video being edited or continued |
| `video editing` | An existing source video is directly modified; editing an image or generating between still keyframes does not belong to this type |
| `video continuation` | New content continues, extends, resumes, or transitions from an existing source video |
| `audio reuse` | The same audio signal is reused in full or in part |
| `audio reference` | The audio signal is not copied directly; only its music style, timbre, dialogue or lyric content, sound-effect texture, beat, or continuity is referenced |

When a task satisfies multiple relationships, combine the task types with ` + ` and do not repeat a type. For example, continuing from a source video while using an image as the last frame is written as `[video continuation + keyframe completion]`. Editing a source video while retaining its original audio may be written as `[video editing + audio reuse]`.

The mere presence of video or audio does not automatically create a corresponding task type. If a reference video provides only camera movement, cuts, or rhythm, it normally belongs to `reference generation`. Use `video editing` or `video continuation` only when that video is directly edited or continued.

When editing a source video, use `audio reuse` as well if its original audio remains audible. When continuing a source video without directly copying the audio signal, use `audio reference` if the new audio only continues the original track's audible characteristics.

The summary uses the previously defined `<Subject N>`, `<Picture N>`, `<Video N>`, and `<Audio N>` labels to describe the main subjects, shot flow, and roles of the reference assets. Do not introduce new reference labels in this section.

For video-editing tasks, begin the summary after the task-type prefix with:

```text
The target video is an edited version of <Video 1>.
```

## 4. `retention_analysis`

This section describes how each piece of referenced content is preserved, transferred, copied, or referenced in the target video. Use one line for each reference label and preserve the meaning established in `subject_definitions`.

### 4.1 Visible Content

`<Subject N>`, `<Picture N>`, and `<Video N>` use the following relationship markers. These markers are fixed English values in the output format:

| Relationship marker | Meaning |
| --- | --- |
| `fully_preserved` | The defined role of the referenced content is fully preserved |
| `partially_preserved` | The referenced content is still used, but some defined characteristics are changed or only partially retained |
| `attribute_transfer` | Referenced characteristics are transferred to a different identifiable target subject |
| `weak_reference` | Only broad similarity in style, category, composition, or atmosphere is retained |

Subject entry:

```text
<Subject 1> (appears in [Shot 1], [Shot 3]): fully_preserved - ...
```

Picture entry:

```text
<Picture 2> ([Shot 1] first frame): fully_preserved - ...
```

Video-structure entry:

```text
<Video 1> (cut and pacing structure): weak_reference - ...
```

### 4.2 Audio

`<Audio N>` uses the following relationship markers:

| Relationship marker | Meaning |
| --- | --- |
| `fully_copy` | The complete source audio serves as the target video's complete final audio track |
| `partially_copy` | Only part of the timeline or selected audio layers are copied, or other sounds are added, removed, or replaced after copying |
| `reference` | The signal is not copied directly; only timbre, rhythm, music style, dialogue content, or sound texture is referenced |
| `weak_reference` | Only broad similarity in category or atmosphere is retained |

```text
<Audio 1>: fully_copy - <Audio 1> is reused 1:1 as the target video's complete final audio track.
```

```text
<Audio 2>: reference - the target speaker follows <Audio 2>'s voice timbre and measured delivery without copying the original signal.
```

Choose each relationship marker only within the reference role already defined for that label in `subject_definitions`. Do not treat newly added actions, backgrounds, or plot events in the target video as losses of reference fidelity.

## 5. `detailed_description`

This is the main body of a full-reference rewrite. It describes visuals, actions, sound, and dialogue shot by shot in target-video playback order and inserts reference labels where they apply.

### 5.1 Basic Format

The basic format follows the Video Prompt Writing Guide (T2VA / I2VA / FL2VA / L2VA):

- Write the body in English. Preserve the original language of dialogue, lyrics, and visible text.
- `[Shot 1]` marks the opening shot and has no timestamp. Later shots use `[Shot N] At MM:SS.mmm, ...` to mark cut times.
- Write camera movement as natural English within the current shot, including movement type, amplitude, and speed when they need to be expressed.
- Give vocal sources stable `(S1)`, `(S2)`, and subsequent IDs. Write dialogue and lyrics as `<d>[Language] ...</d>`.
- Use `<scenetrans>`, `<cutoff>`, and the corresponding continuity descriptions for dialogue crossing a cut, speech truncated by the video ending, and continuous audio across shots.

For complete rules and examples covering camera vocabulary, group speech, voice-over, dialogue across cuts, and visible text, see the Video Prompt Writing Guide (T2VA / I2VA / FL2VA / L2VA).

### 5.2 Full-Reference Mode Differences

| Dimension | T2VA | Full-reference mode |
| --- | --- | --- |
| Main field | `integrated_multimodal_description` | `detailed_description` |
| Style opening | Written after `[Shot 1]` | Established in one or two English sentences before `[Shot 1]` |
| Reference information | Does not use full-reference labels | Inserts `<Subject N>`, `<Picture N>`, `<Video N>`, and `<Audio N>` at their first appearance and where their roles apply |
| Audio relationships | Describes the target video's own sound | Cites `<Audio N>` in the corresponding shot or audio phase and states whether the signal is copied or referenced |

Opening example:

```text
The target video is in a cinematic, literary music-video style with soft lighting and a slightly desaturated color palette.
[Shot 1] The scene opens in a crowded urban street...
[Shot 2] At 00:09.000, the shot cuts to an extreme close-up...
```

For generation tasks, `detailed_description` is normally 350-500 English words. Dialogue-dense content prioritizes fitting the complete spoken timeline rather than mechanically reaching a word count. Video-editing descriptions scale with the complexity of the source video and do not have to follow the generation-task range. A single shot does not automatically justify a shorter description; distribute detail across multiple shots according to their information load.

### 5.3 Using Reference Labels in Shots

At the first clear appearance of an important `<Subject N>`, describe its referenced characteristics, position in the frame, and current action within what is actually visible in the shot. Continue using the same label in later shots without redefining what the label represents.

Use natural phrasing for concrete frame anchors:

```text
the shot begins from <Picture 1>
the shot's keyframe corresponds to <Picture 2>
the shot ends on <Picture 3>
```

When editing or continuing an original video, cite `<Video N>` naturally where its source state, structure, or continuation relationship applies. Cite `<Audio N>` in the shot or semantic phase where the audio relationship is active.

### 5.4 Speakers, Audio Sources, and Dialogue

The basic speaker-ID and `<d>` formats follow T2VA. When a referenced subject physically speaks, retain both the visual reference label and the speaker ID:

```text
<Subject 2> (S1) turns toward the woman and says, <d>[English] Last summer, I went to my grandfather's house. He talked about you.</d>
```

`<Subject N>` identifies the referenced subject, while `(Sx)` identifies the actual speaker. When the subject speaks, write `<Subject N> (Sx)`. If the same subject speaks off-screen, keep the same form and mark it as `off-screen`. When the speaker does not correspond to a defined subject, use a stable voice description followed by `(Sx)`.

When verbal content is only a cue within a directly reused BGM or complete soundtrack, and no person, character, narrator, or other independent vocal source physically produces it, use `<Audio N>` as the audible source and do not invent an additional `(Sx)`. If a concrete person, character, narrator, or other independent vocal source produces the voice, assign and reuse `(Sx)` for that source:

```text
When <Audio 1> reaches the phrase <d>[English] I'm lonely lonely lonely lonely lonely I'm lonely</d>, <Subject 1> performs the corresponding hand gesture without becoming a separate speaker source.
```

When dialogue, narration, or lyrics from reference audio are directly reused, or when the input prompt explicitly requests their reperformance, preserve the exact source words and original language inside `<d>`. Write `[unclear]` for unintelligible spans instead of guessing or paraphrasing them. Standardize punctuation to the basic written marks needed to express the sentence, such as `,`, `.`, `?`, and `!`; remove repeated tildes, emoji, bullets, and repeated or decorative punctuation. End complete statements, questions, and exclamations with `.`, `?`, or `!` respectively before `</d>`.

When only timbre, rhythm, emotion, or delivery is referenced, do not carry the original dialogue from the reference audio into the target video.

Assign `(Sx)` once according to the order of actual vocal events in the target video. Reuse the corresponding ID at every actual vocal event in `detailed_description`; an `<Audio N>` definition bound to a target speaker in `subject_definitions` also reuses the same `(Sx)` but never assigns a new one independently. Do not write `(Sx)` in `retention_analysis`. Verbal cues that exist only within a directly reused BGM or complete soundtrack use `<Audio N>`; voices physically produced by a concrete person, character, narrator, or other independent vocal source use `(Sx)`.

## 6. `overall_soundscape` and `non_diegetic_music`

The definitions of these two sound categories follow the Video Prompt Writing Guide (T2VA / I2VA / FL2VA / L2VA).

`overall_soundscape` summarizes ambience and physical sounds across the full video. Dialogue, singing, and sound events synchronized to a particular shot remain in `detailed_description`:

```text
overall_soundscape: Quiet indoor room tone and a low ventilation hum continue throughout the video.
```

`non_diegetic_music` describes background music that the characters cannot hear and that is audible only to the audience. When music is present, state its instrumentation, tempo, and dynamic development:

```text
non_diegetic_music: A restrained solo-piano score at a slow tempo, with sustained low cello underneath and no swell.
```

When reference audio is used, state its copy or reference relationship only in the section that matches the audible layer: ambience and sound effects belong in `overall_soundscape`, while audience-only score belongs in `non_diegetic_music`. If the same audio provides both kinds of content, describe the corresponding relationship in each section:

```text
overall_soundscape: The copied ambience layer from <Audio 1> continues throughout the target video.
non_diegetic_music: <Audio 2> is directly reused as the complete audience-only score.
```

Write complete dialogue and lyrics only inside `<d>` in `detailed_description`; do not repeat them in these two sections.

## 7. Complete Example

<details>
<summary>Show the complete example</summary>

```text
subject_definitions:
<Subject 1> is the coffee-shop environment in <Picture 1>, featuring an exposed brick wall, an orange tufted sofa with patterned pillows, a neon sign, and a wooden coffee table.
<Subject 2> is the fluffy white Samoyed in <Picture 2>, <Picture 3>, and <Picture 4>, with thick white fur, pointed ears, a dark nose, and a curved tail.
<Subject 3> is the young blonde woman in <Video 1>, with long blonde hair and a light-pink button-down shirt with rolled-up sleeves.
<Subject 4> is the young man in <Video 2>, with short wavy brown hair and a dark-grey hoodie with drawstrings.
<Audio 1> is the voice-timbre reference for <Subject 3> (S1), containing a spoken English vocal layer.

summary:
[reference generation + audio reference] The target video shows <Subject 3> eating a cookie in <Subject 1>. <Subject 4> enters with <Subject 2>, which lunges toward the cookie. The three-shot exchange uses <Audio 1> as the voice-timbre reference for <Subject 3> and ends with a canned audience laugh.

retention_analysis:
<Subject 1> (appears in [Shot 1], [Shot 2], [Shot 3]): fully_preserved - the exposed brick wall, orange tufted sofa, patterned pillows, neon sign, and wooden coffee table are retained.
<Subject 2> (appears in [Shot 1], [Shot 2]): fully_preserved - the Samoyed's thick white fur, pointed ears, dark nose, and curved tail are retained.
<Subject 3> (appears in [Shot 1], [Shot 2], [Shot 3]): fully_preserved - the blonde woman's identity, long hair, and light-pink shirt are retained.
<Subject 4> (appears in [Shot 1], [Shot 2]): fully_preserved - the young man's short wavy brown hair and dark-grey hoodie are retained.
<Audio 1>: reference - its vocal timbre guides the dialogue delivery of <Subject 3> without copying the original signal.

detailed_description:
The target video uses a realistic multi-camera sitcom style with warm indoor lighting.
[Shot 1] A medium shot establishes <Subject 1>, the coffee shop with its exposed brick wall, orange tufted sofa, patterned pillows, neon sign, and wooden coffee table. <Subject 3> (S1), the young woman with long blonde hair and a light-pink button-down shirt with rolled-up sleeves, sits on the sofa holding a chocolate-chip cookie. From the left, <Subject 4>, the young man with short wavy brown hair and a dark-grey hoodie with drawstrings, enters holding the leash of <Subject 2>, the thick-furred white Samoyed with pointed ears, a dark nose, and a curved tail. The dog lunges toward the cookie and pulls the leash taut. <Subject 3> (S1) jerks her hand back and, using the clear youthful voice timbre referenced from <Audio 1>, exclaims with light annoyance, <d>[English] Hey! Watch your dog!</d> She closes her lips and guards the cookie while <Subject 4> pulls the dog back.
[Shot 2] At 00:03.000, the shot cuts to a close-up of <Subject 4> (S2), the young man in the dark-grey hoodie from Shot 1, sitting beside <Subject 3> on the sofa and holding <Subject 2> securely in his arms. <Subject 4> (S2) says in a casual young male voice with a playful tone and an easy conversational pace, <d>[English] He just likes cookies more than me.</d> He closes his mouth into an apologetic smile and strokes the dog's thick white fur.
[Shot 3] At 00:05.000, the shot cuts to a close-up of <Subject 3> (S1), the blonde woman in the light-pink shirt from Shot 1. Her annoyance softens as she looks toward the Samoyed. <Subject 3> (S1) replies in the same clear youthful voice referenced from <Audio 1> with an amused cadence, <d>[English] Well, he has good taste at least.</d> She smiles and raises the cookie in a small toast-like gesture. A classic canned audience laugh begins immediately after the line and continues through the final frame.

overall_soundscape:
Soft indoor coffee-shop room tone continues throughout the scene.

non_diegetic_music:
N/A
```

</details>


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

模式 Ref2VA
一个8秒 Ref2VA 单元，24fps、192帧。仅绑定随请求提供的 Picture 1，实际图像供赤狐外观、林溪光色和相对位置参考；不用作指定帧。无额外控制、声轨或对白。

## 原剧本

《风过溪面》 8秒，自然观察短片。赤狐从左侧林岸往一块苔石上探身。对岸灌木沙响，赤狐停住，把耳朵转向声音。稍等，灌木安静了。赤狐收回探出的前脚，仍留在这一岸。水一直往下游流。不要揭示声源。希望观众先期待它渡溪，最后看出它选择留下。
