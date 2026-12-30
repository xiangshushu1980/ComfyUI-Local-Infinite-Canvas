# XIA-33 · 官方 H3 Skill 与 DirectorSKILL：真实 Agent → Prompt → H3 视频对照（2026-11-06）

## 任务定义

相同固定输入 `fixed-input.json`（SHA256 `d62509c1daa39db7d6db21375915c9484ce917b26981c0afa358d67e51bd4d34`）：狐狸 8 秒/四镜头，双人 A→B→A 对话 8 秒/三镜头。每个 Agent 真实读取自己的 SKILL 和关联规范，并把最终 prompt 输出为 JSON，禁止读取对方 Skill/已有候选法。**这不是人工仿写 Skill，也不是一个已执行的原生 Skill API**。

- 官方兼容 Skill：`/home/sean/projects/comfy-ops/.pi/skills/h3-prompt-writing/SKILL.md`，本机 SHA256 `12f813d46f7c120c033d538b6c785837b94bdafd41498ed865a099c29331985d`；加载原生 Ref2VA 六段格式指南。
- DirectorSKILL：只读固定 Git clone `director-skill-upstream`，upstream HEAD `c65ae0d14457053efb1e354c7e7f7e120d97fad1`，MIT，SKILL 2.1.0；使用 continuity bible、blocking、video prompt、模型 adapter。
- 模型：两 Skill 路线均用 MiniMax H3 Ref2VA int8 + 本地 4-step turbo LoRA，1024×576、192 frames/8sec、24fps、seed 34001、4steps `res_multistep`；同一 Krea2 独立 master reference Picture 1；不加中间 Guide。原 Prompt 不经过后处理，目的为观察真实 Skill 产物的兼容差异。
- ComfyUI 前序停机后由用户已启动，现场确认空队列；四条 `/prompt` 均 HTTP200 node_errors={}；全部真实 GPU 成功；未改 Canvas/Gateway 生产代码。

## 真实 H3 输出与自动转场对照

| Skill | 场景 | prompt 长度 | 强切候选 scene>0.3 (24fps) | 目标切点 | 运行耗时 | Video SHA256 前16 |
|---|---|---:|---|---|---:|---|
| official | fox | 3818 | [45, 86, 126] | 44 / 88 / 132 | 86.44s | `ac3d81263feda356` |
| official | dialogue | 4041 | [58, 117] | 56 / 125 | 70.24s | `46200b1fd8592478` |
| director | fox | 1987 | [54, 100] | 44 / 88 / 132 | 68.69s | `6fab7bd088e240c1` |
| director | dialogue | 1978 | [46, 113] | 56 / 125 | 68.06s | `58a42f443906fad5` |

**ffmpeg `scene` 是有阈值的画面变化检测，不等于所有真实切镜；位置误差不能单纯归咎于格式。** 具体候选见 `skill-h3-video-results.json` 的 0.1/0.2/0.3 三个阈值，保留视频 hash/时间。四个场景都得到 8秒 192帧的原生单次直出视频，含音轨。

## Skill 原生输出 QA

### 官方兼容 H3 Skill
- 狐狸：六字段完整且有 [Shot 1–4]、At 00:01.833/00:03.667/00:05.500；但存在多写的 `<Picture 2> is not used`，即使说“不使用”，它仍是不合法的额外引用标签，**必须在 compiler linter 报警**。
- 对话：六字段、三镜头、两个切点、三句原台词都完整，使用 `<d>[English]...` 结构；身份、轴线和持杯手约束存在。
- 狐狸 GPU：镜头强变化出现在第 45、86、126f，接近 44、88、132，抽帧显示从接近/蓄力/单次腾空至远岸。严格动作物理和 132f 的状态交接仍需人审。
- 对话 GPU：第 58、117f 发现两处强切点，近似 A→B→A；人物/服装/杯子和坐姿在抽帧中基本保持。未完整听审台词及唇同步。

### DirectorSKILL 2.1.0
- 两条 prompt 都明确规定同一个人物、动作进入/离开状态、方位/轴线、每个动作只做一次和原文对白；但是 **输出为连续自然语言，没有 H3 的六字段、`[Shot N]`、`<d>`/`<Picture 1>`标签**。不能把这些视作 H3 官方格式合规；原始视频实验刻意不修复以保留真实差异。
- Upstream adapter 的 MiniMax/Hailuo 描述较泛化，Agent 的 `notes` 说明它没有模型级保证 H3 可准确遵守 shot 时间点。需要单独写极薄 H3 格式适配，不能原封不动使用 DirectorSKILL 的模型适配层。
- 狐狸 GPU：生成有明确可见腾空/远岸落地，电影视觉成立；强切候选 `scene>0.3` 为第 54、100f，与目标 44、88、132 更偏离且第三目标硬切未检出。0.1 阈值还有 94/96/97/135/136f 等相邻候选，需人工复核镜头切换形态。
- 对话 GPU：`scene>0.3` 检出第 46、113f，比官方版本的 58、117f 更早；人像身份、左右位置和杯子静帧表现仍好。对白内容/口型还未人工听审。

## 初步复用决策（待用户确认正式实施）

**候选架构：DirectorSKILL 的 Shot Plan/Continuity Bible → 轻量 Scene/Action/Shot/Guide IR → H3 官方 Skill 字段/标签/精确切点格式编译 → 静态 linter → ComfyUI 单次直出 → XIA-54 QC。** 只复用 Skill 的高价值模块，不引入第二套时间轴或视频延续技术。

前置校验至少包括：未提供的 `<Picture N>` 标签、时间点按帧换算并递增、[Shot N] 完整、动作一次完成的阶段状态、speaker 与 `<d>`/原台词、`ref_images` 真正接入、Guide 图片的语义状态 QA。

证据不足处：仅各一条 34001 seed 的真实 Skill 生成输出，未有两种子重复；从主观抽帧推断动作自然性需谨慎；没有全片听审，因此不能认定任何方案的对白/口型通过。两 Skill 的输出自由度/字数不同、提示词并未匹配同字数，不能把所有差异单因子归因于某一模块。后续需要 Hybrid A/B、seed 重复，才能验证组合真有增量收益。

## 全部产物

- `fixed-input.json`：固定输入；`official-skill-output.json`、`director-skill-output.json`：两个独立 Agent 真正产出；`*-skill-run.log` 与 `*-agent-task.txt`：执行证据。
- `skill-static-qa.json`：字段、标签、镜头和对白格式静态校验。
- `*-api.json`、`*-submission.json`：原 H3 Prompt 无后处理的真实 ComfyUI 提交记录。
- `skill-h3-video-results.json`：四视频哈希、生成时间、切点阈值。
- `*-contact.jpg`：各 14–15 帧抽帧概览；原 MP4 保存在 `/home/sean/projects/ComfyUI/output/XIA-33/{official,director}-{fox,dialogue}-s34001_00001_.mp4`。
- 未修改 Gateway / Canvas；ComfyUI 队列本轮结束归零。
