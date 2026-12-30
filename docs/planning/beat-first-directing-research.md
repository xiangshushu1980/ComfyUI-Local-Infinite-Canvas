# Beat-first 影视生成：前人经验、现有证据与下一轮边界

> Canvas Lab · 2026-11-06 · 研究决策备忘录 · **不是已实施的 Canvas 架构规范**  
> 关联 Linear：[XIA-33](https://linear.app/xiangshushu/issue/XIA-33)、[XIA-55](https://linear.app/xiangshushu/issue/XIA-55)、[XIA-56](https://linear.app/xiangshushu/issue/XIA-56)。下一轮优先接续 XIA-56。  
> **新 Agent 最小阅读：本文 → [XIA-56 实验 README](../validation/XIA-56-dialogue-beat/README.md) → 按需查原始 Prompt 和视频。不要默认读全部 XIA-33 评论和所有实验文件。**

## 一句话目标与用户确认的方向

先验证 **“直接用自然语言 Beat（发生什么 + 可观察重点 + 情绪/关系变化）→ Agent 读取官方兼容 H3 Prompt Skill → 原样 Ref2VA Prompt → ComfyUI H3 直出”** 的能力上限。Beat 本身承载导演要表达的内容；镜头是模型/Agent 为表现 Beat 选择的手段，不应强行一 Beat 一 Shot。不提前引入独立导演意图层、Shot Planning 模块、Add Guide、DirectorSKILL 运行时、Hybrid，亦不改 Canvas 架构。**只在证据显示必要时**，讨论隐含状态检查、镜头约束或更重的规划。

评估分两层，不能混淆：

1. **Prompt 规划层**：只看 Agent 依据 Beat 自己生成的六段 H3 Prompt、[Shot N]、切点、人物/道具/状态交接、观察焦点；此层可不跑 GPU。
2. **生成执行层**：用固定模型/参考/seed 的 ComfyUI 视频验证 H3 有没有执行切镜、动作、对白、站位、道具及焦点；自动场景分数只能找明显切点，**不能**用“无强切”否定同机位剪辑。用户在 XIA-56 完整观看 2 Beats 后确认有同机位切镜，此修正优先于仅依赖 scene>0.3 的判读。

## 前人 Skill 的可复用原则（核对过本地原文）

### 1. Beat ≠ Shot，Beat 是有因果的状态变化

DirectorSKILL 2.1.0 的 Beat Sheet 把 Beat 定义为角色目标与场景压力之间的**变化**，要求 *state in ≠ state out*、能指出推动变化的行动者、外在动作可被拍到；它明确写道 **“Camera is not a beat”**。例如“拉近摄影机”不是一个 Beat，但“回避目光导致关系紧张升级”是可以表现的 Beat。Shot Family 可作为表达功能提示，但与最终 Shot 数、机位并非一一对应。

证据：`../validation/XIA-33-actual-skill-comparison/director-skill-upstream/assets/beat-sheet-template.md`（What makes a beat a beat, Seven rules, Shot family）。**该 Skill 自带的 beat 数/shot 数/时长经验范围是其作者工作启发式，并不是已在本机 H3 上验证的最优值。**

### 2. 先人物与空间，再摄影机：Blocking 是隐藏的连续性基础

DirectorSKILL 的 `references/blocking-and-staging.md` 主张明确人物身体位置、面对方向、人际距离、是否移动、左右/视线关系，再决定如何拍摄。一段双人对话可能用一个好的稳定构图就能表达；糟糕的空间关系不能靠增加镜头数量补救。对 AI 视频而言，相对位置和持物状态若已固定在参考图中，往往比仅用抽象气氛词更容易保持。

**本项目的轻量用法**：自然语言 Beat 不必手工写焦距/站位图；Agent 在编译 Prompt 时应保留已给 Reference 决定的左右位置、角色 ID、道具所属与视线，不应凭空改变。

证据：`../validation/XIA-33-actual-skill-comparison/director-skill-upstream/references/blocking-and-staging.md`。

### 3. Continuity Bible 解决跨 Beat/跨 Shot 的状态漂移，不是单纯增加形容词

DirectorSKILL 的 `references/continuity-bible.md` 有身份、头发、服装、道具、湿度/脏污、光照、时间、天气、空间地理、运动方向、视线等检查轴。特别容易失败的是：物件交接后换手/消失、镜头切换时人物位置反转、同一连续动作被重新执行、湿衣服突然变干、回应者与说话者错位。

**有用的最小原则**：每个关键 Beat 允许有可观察的输入状态、动作变化、输出状态；下一 Beat 不应违反前一 Beat 的输出。复杂物件交接可以用临时的状态记录帮助 Agent 思考，但**不需要现在建立持久化 Continuity Bible 数据库**。

证据：`../validation/XIA-33-actual-skill-comparison/director-skill-upstream/references/continuity-bible.md`。

### 4. H3 Skill 是最终模型格式的接口，不等于专业导演规划器

本机官方兼容 `/home/sean/projects/comfy-ops/.pi/skills/h3-prompt-writing/SKILL.md` 指定 Ref2VA 的六段：
`subject_definitions`、`summary`、`retention_analysis`、`detailed_description`、`overall_soundscape`、`non_diegetic_music`；要求稳定 Picture/Subject 引用、镜头的构图/动作/相机/声音/时间，保留原文对白。

从真实对照 XIA-33 看，DirectorSKILL 产物擅长镜头连续性描述但不能自动视为 H3 格式合规；官方兼容 Skill 负责 H3 表达/标签。**不要把两者拼成新的运行时管线，除非直接 Beat→Skill 的实验失败并获得用户同意。**

证据：`../validation/XIA-33-actual-skill-comparison/README.md` 与本机 H3 Skill 原文件。

### 5. 行业经验的适用边界

此前讨论的 Sora/Runway 等视频生成指导与 DirectorSKILL 的方向相容：描述清晰可见动作、镜头中的主体和状态、参考资产、减少单次片段内无序并行任务，并审看生成结果。然而**本备忘录没有重新逐条核验那些平台文档的版本、发布日期或原文**，故此条仅列为待核对的外部实践，不能视为同等于本机 Skill 源码或 GPU 测试的证据，也不应据此声称特定模型必然成功。

## 复杂性边界：不是 Beat 个数，而是依赖关系

| 复杂度 | 示例 | Beat-first 可先尝试什么 | 最值得 QC 的失败 |
| --- | --- | --- | --- |
| 单人、单动作 | 狐狸接近、蓄力、跳过溪流 | 直接给动作、可见蓄力/体态、明确右岸终态 | 重复跳跃、瞬移、落岸未稳定 |
| 双人、稳定空间 | A 发问，B 迟疑回答 | 直接给主体与关系、观察焦点，保留参考图左右与声线 | 谁说话、反应镜头、视线错位 |
| 道具状态转移 | A 把杯子递给 B，B 接过后回答 | 明确杯子交接的前后归属和何时交接 | 杯子复制/消失、换手、镜头重置状态 |
| 并行动作/交错因果 | B 说话同时 A 起身离开，B 停下回头 | 标出动作是否同时发生、触发事件及谁先谁后 | 动作错误排序、台词与人物错位 |
| 多空间/长时序 | A 离开房间，B 随后追出，第三人进门 | 先把关键空间/时间状态表述清楚，短段验证后再扩展 | 地理、时间、物品/人物跨段漂移 |

**研究假设（尚未证明）**：动作依赖、人物关系、道具状态迁移、跨镜头动作连续性，对直接 Beat→Prompt 的可靠性影响可能大于 Beat 数量本身；仅增加描述长度未必足以解决状态歧义。需要后续受控对照证实，不能把它宣布为规律。

## 本地实测：已知与未知必须分开

### XIA-55：狐狸（4-step 历史基线 + 8-step 之前的 4-step 受控单跳）

- [首轮](../validation/XIA-55-beat-baseline/README.md)：1/2/3 Beat，Agent 自主选择均为单 Shot；1 Beat 实际被解释为涉水，2/3 Beat 为跳跃，属于动作机制混杂变量。用户完整观看后认为三条都到右岸，不能只凭自动抽帧将其判失败。
- [单跳受控复测](../validation/XIA-55-controlled-jump/README.md)：统一单次跳跃且右岸站稳，1/2/3 Beat 均能生成连贯的主要叙事；Agent 仍自主选择单 Shot。说明单一连续动作无需为 Beat 数强行增加镜头。**两轮均为先前 4-step LoRA，不可直接用于比较新 8-step 的质量。**

### XIA-56：咖啡馆双人对话（8-step v1.1）

见 [完整实测报告](../validation/XIA-56-dialogue-beat/README.md)。固定 3 张从同一母图派生的 Reference、同一中文问答/角色站位、8 秒、H3 Ref2VA、`minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors` strength 1.0、**实际 8 steps、1024×576、seed 34001**。LoRA 文件名里的 768p 不代表本轮输出就是 768p。

| 条件 | Agent 原始 Prompt 规划 | 视频初审 |
| --- | --- | --- |
| 1 Beat 整体问答 | 1 Shot | 双人稳定同框 |
| 2 Beats 问/答 | 2 Shots，3.6s | **用户确认确有同机位切镜**；自动强切阈值未检出，不应判“未切镜” |
| 3 Beats 粗 | 3 Shots，2.7/3.8s | 65/93 帧检测到明显切镜，双人→偏男方→双人 |
| 3 Beats 细 | 3 Shots，2.7/3.8s | 同样切镜，男方焦点更明确；具体指尖/口型尚未完整审看 |

**谨慎解释**：这几条 Prompt 确实由 Agent 读 Skill 后直接生成并原样提交；没有手写/修改 `[Shot N]`。**但当时 Agent 任务说明明确提醒其“根据 Beat 自主选择 Shot、不要默认一个 Shot、考虑人物反应”**，所以尚不能声称“仅输入 Beat 而无镜头意识提醒就自然得到了多 Shot”。后续“纯 Beat”无提示对照是首要未解问题。

音频中两句中文是否逐字正确、speaker→lip sync 是否正确、细节关注是否全达成尚未完整听审。不能用自动 scene>0.3 判定所有切镜，更不能推断跨 seed 成功率。

## 下一 Agent 的最小实验顺序（先少后多）

### P0｜纯 Beat → Prompt 静态对照（**先做，不必 GPU**）

复用 XIA-56 的完全一致的人物、场景、两句台词、三张参考素材和四份 Beat 输入；只去掉对 Agent 的**镜头数量、切镜、主动导演设计等元引导**，任务保留“读取 H3 Skill 并产出合规完整 Ref2VA Prompt”。不指定 shot 数和切点，且不添加“必须多镜头”。比较新/旧版本：
- Prompt 是否自动包含 `[Shot N]`；是否自主增加切点、采用反应/关系构图；
- 是否准确保留 A/B 的台词归属、座位左右、杯子位置、时间；
- Beat 细节版是否明确表现关注点，但不由人工改写 Prompt。
- **只检查 Prompt** 的镜头规划问题和对 Beat 的覆盖；H3 是否执行应作为另一次独立 GPU 试验。

**重要的控制提醒**：原 1/2/3 版本除了 Beat 数不同，分配的事件边界与描述长度也不同，现有样本规模不足以提出因果结论。

### P1｜关系复杂度阶梯（先 Prompt，再择优 GPU）

同一咖啡馆双人场景按难度逐步增加：
1. 问答/迟疑/反应（稳定关系基线）；
2. 杯子由 A 递给 B、B 接过、继续回答（道具归属转移）；
3. B 说话时 A 起身走开，B 停止回答并转头（并行动作与因果交错）。

每级先核查 Prompt 的状态迁移、动作次序、身份/视线/道具连续性；有明确、有价值的差异再生成 GPU 视频。保持参考图和 Seed 的可复核性；在需要动 Reference 前必须记录更换资产导致的变量变化。复杂度不应一次增加多个维度。

### P2｜何时增加“额外规划”的决策

仅当 Prompt 层系统性遗漏必须保持的关系/状态时，才尝试 Agent 在**内部、临时**检查 Beat 的起始状态→变化→结束状态、人物/物件约束，然后仍通过同一 H3 Skill 产出最终 Prompt；不创建第二套生产 IR，也不自动升级成 DirectorSKILL / Add Guide。若 Prompt 正确而 H3 视频未遵守，则优先研究模型能力、模型参数和参考资产，不把错误归咎于 Beat 结构。

## 评价口径、停止条件

- **A. Beat/Prompt 静态**：Beat 全部保留、原文对白精确、角色/道具状态不冲突、所需重点能找到、六段 H3 格式/引用/时间正确、自选 Shot 记录清楚。
- **B. H3 视频动态**：实际镜头（包含同机位硬切）、动作和状态迁移顺序、空间和身份一致、声音/说话者/口型、观察焦点的可见性；注明人工完整审片还是抽帧还是自动检测。
- **C. 实验变量**：Prompt 版本、Reference SHA256、Skill 版本、LoRA 版本/strength、steps、采样器、seed、长度、画幅、视频 SHA256；每次只改变目标变量。
- **不得**把单 seed/九点抽帧当作模型稳定性统计证明。
- **边界**：不引入 Add Guide；不调整 Canvas 架构；不手工修正 Agent 原样 Prompt 后再宣称是 Skill 自主结果；需修改设计时先向用户呈现发现并讨论。

## 路径与引用（读原文，避免将二手总结当官方保证）

- DirectorSKILL 冻结副本：`../validation/XIA-33-actual-skill-comparison/director-skill-upstream/SKILL.md`，版本 2.1.0。
- Beat 原义：`../validation/XIA-33-actual-skill-comparison/director-skill-upstream/assets/beat-sheet-template.md`。
- 空间/人物关系：`../validation/XIA-33-actual-skill-comparison/director-skill-upstream/references/blocking-and-staging.md`。
- 连续性状态轴：`../validation/XIA-33-actual-skill-comparison/director-skill-upstream/references/continuity-bible.md`。
- Shot 功能和镜头语言：`../validation/XIA-33-actual-skill-comparison/director-skill-upstream/references/cinematic-language.md`。
- 本机官方兼容格式 Skill：`/home/sean/projects/comfy-ops/.pi/skills/h3-prompt-writing/SKILL.md` + `references/ref-en.txt`。**兼容 Skill 不等于官方托管 Context-IR 完整功能。**
- 原始 GPU/Prompt 证据：[XIA-33](../validation/XIA-33-actual-skill-comparison/README.md)、[XIA-55](../validation/XIA-55-controlled-jump/README.md)、[XIA-56](../validation/XIA-56-dialogue-beat/README.md)。

## 给新 Agent 的接手指令

请先阅读本备忘录与 XIA-56 README，并查看 `agent-task.txt`、`agent-output.json`（需要时才展开四个完整 Prompt）及 `references.json`；然后执行 **P0 纯 Beat Prompt 静态对照**。先输出新旧提示词中的 Shot、切点、角色/道具、焦点对照与证据，和用户讨论是否已经足够；不要自动进行 GPU，也不要直接重构 Canvas。Linear 关联 XIA-56；保持前期 XIA-33/55 研究为只读历史基线。
