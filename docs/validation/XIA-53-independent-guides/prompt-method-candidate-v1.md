# M1.5 / XIA-33 · H3 直出多镜头 Prompt 生成方法（候选 v1；尚未验收）

## 背景
本候选方法基于 Comfy H3 官方 Prompt Guide（`[Shot N]`、每个切点一处 `At 00:xx.xxx`、`integrated_multimodal_description` + `overall_soundscape` + `non_diegetic_music`）、DirectorSKILL 的 Shot Plan / Continuity Bible / 180-degree Axis 等思想，结合 XIA-53 真正 H3 生成经验。**目前是人工整理的薄 Prompt 规则，并没有声称已经通过运行 DirectorSKILL Agent 产生或验收。** 研究重点是先确认 H3 能否依靠提示词组织镜头，而非先集成 Canvas。

## 输入与编译输出
输入：
- `scene_anchor`：固定角色身份描述、服装、左右关系、轴线、环境/物体地理、光源、声场；必须可观察/可验证。
- `narrative_goal`：8 秒观众必须读懂的因果事件（狐狸一次跨溪 / A→B→A 对话）和禁止的叙事重做。
- `shot_plan[]`：每镜头 `cut_at_frame`、机位/景别、`entry_state`、`unique_action` 或 `dialogue_cue`、`exit_state`、不可重复事项；第一镜头从 0 起，之后用单时点 `At 00:xx.xxx`。
- `reference_catalog`：稳定 identity reference，若用 `<Picture N>` 必须真的接入 `ref_images.ref_image_N-1`。不允许只写标签却未接入文本编码器引用输入。
- `guide_plan[]`：`asset`, `frame_idx`, `semantic_state` 及 QA 结果；一个图描述一个目标状态，不拿错误姿态/空间当强制锚定，`frame_idx` 属于视频时间，不是去噪 step 强度。
- `audio_plan`：对白 speaker、原句、时间点；`<d>` 内写 speech；环境音在 `overall_soundscape`，无音乐 `non_diegetic_music: N/A`。

输出：一条 H3 原生综合 prompt + 可独立复现的 Ref/Guide 条件列表。**每个 Shot 只写一次状态推进；同一行为不得在相邻 Shot 重新开始。** 第一轮视频验证指出需要将“指定时点构图一致”和“剪辑切点强度”“动作自然度”独立验收，不能靠任意一个指标推定另外两个。

## 两类场景策略
- **双人对话**：优先纯 Prompt + 统一 scene/axis/character + `speaker <d>`；需要身份稳定时加统一 master Reference。没有特定构图要求时先不加 Guide，只有需要确定某个反打机位/道具位置时在该 shot 内部插少量 Guide。
- **连续动作**：明确 `prepare → takeoff → airborne → land` 的单调状态，避免 Shot 1 和 Shot 3 都写“跳”而导致重做。Reference 锁角色与空间；Guide 锁可确认的特定状态（蓄力、空中），**错误的落地素材必须在提交前拒绝**。Guide 可能弱化视觉强切强度，所以必须结合阈值 0.1 / 0.2 / 0.3 和人工逐帧切点核验。

## 试验中不得忽略的约束
- B/C 在同一场景内完全相同 Prompt / Ref / seed / H3 checkpoint / LoRA / sampler / steps / 视频尺寸与帧数，C 仅多 Guide；跨种子至少两次。
- Image source prompt、图像模型、抽取 panel、图像 SHA 与视频 prompt SHA 全保留。
- `AddGuide` 原生节点无独立 `strength` / `weight` 输入；时间变化强度仍是独立待研究技术问题。
- 若不完整听审，不判定对白/口型通过；若不完整逐帧审核，不判定连续动作完成。生成成功只表示 pipeline 成功。

## 后续研究问题
1. Prompt 的**镜头职责/状态表**是否比简单 `[Shot N]` 自然语言在不同 seed 下改善动作阶段唯一性？固定其它条件做 prompt-only 对照。
2. Guide 应放在 Shot 中点还是刚切换后的关键姿态点？仅改 `frame_idx` 实验以减少镜头变化软化。
3. 对话与动作是否应由 Agent 选择不同策略；当纯 Prompt 已足够时自动不给 Guide？
4. Skill 运行比较：与 MiniMax 官方 Skill / DirectorSKILL 真正由相同输入产出的 prompt 并行，与本候选方法对照，不将手工模拟冒充 Skill 运行。
