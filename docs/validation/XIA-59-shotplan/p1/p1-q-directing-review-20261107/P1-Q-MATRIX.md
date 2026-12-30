# XIA-59 P1-Q · 三场景四路静态导演对照证据

2026-11-07；非盲审，单样本，纯文本。P0=DeepSeek Flash thinking off；P1 初稿/v2=Codex 手工编译。ViMax=源码 Prompt replay，不含 Camera Tree。Picture 1/2/3 在原实验均仅有文字描述；无真实图片绑定、口播测量或 H3 成片证据。**成立**=文字自洽，**冲突**=指令不相容，**风险**=取决于未测时长/构图，**未知**=需导演决策或额外证据。逐镜出处均以 P0 JSON 的 `shots[].{shot_id,start_s,end_s,purpose,framing,angle,camera_motion,visible_action,dialogue,blocking,state_in,state_out,continuity_handoff,cut_reason}` 与 P1 v2 的 `detailed_description/[Shot n]` 为准。

## 场景 01：提问—迟疑—回答—担忧

输入：[Beat](../../inputs/01-dialogue.json)；所有方法须 A 左 B 右、两句原台词、唯一白杯在 A 前且不动。

| 路线及原件 | 逐镜时间、表达、新增信息 | 空间/连续性 | P1 v2 逐镜证据、判断 |
|---|---|---|---|
| [Native P0](../../p0/batches/20261106-deepseek-offline/01-dialogue/native/raw-output.txt) | S1 0–3.2 双人问；S2 3.2–6.0 B 避眼/吸气/停顿；S3 6–7.2 回双人说「还好，只是有点累。」7字仅1.2s；S4 7.2–8 A 单人担忧0.8s。S2 迟疑占时较长，S3/S4 紧迫；S4 特写有反应增量。 | S1/S3 同框复现，S2/S4 对应特写，杯始终在 A 前。S3 回视并回答需要分配动作时间。 | [v2](../01-dialogue/native/prompt-v2.txt) Shot2 `breathes in ... then pauses`，Shot3 `looks back ... says`，Shot4 `growing concern`；03.2/06.0/07.2 原切点保留。**时间压力而非绝对不可能；编译保留风险。** |
| [Toonflow P0](../../p0/batches/20261106-deepseek-offline/01-dialogue/toonflow/raw-output.txt) | S1 0–3 双人问；S2 3–6 过肩 B 迟疑、吸气、答；S3 6–8 反打 A 担忧。三镜比 Native 减少回答后回双人镜，给 A 2s 完整反应；B 3s 仍需容纳停顿及7字。 | 左右过肩反打与眼线轴明确；S1 `固定。轻微幅度缓推` 同时出现，机位运动未决，杯未动。 | [v2](../01-dialogue/toonflow/prompt-v2.txt) Shot1 `camera is fixed and also makes ... push`；Shot2 `pauses ... says`；Shot3 反打/皱眉。**表达成立；运动歧义与口播条件风险。** |
| [DirectorSKILL P0](../../p0/batches/20261106-deepseek-offline/01-dialogue/director/raw-output.txt) | S1 0–3 问；S2 3–5 回避、吸气、停顿、答；S3 5–8 担忧。3s 反应有表现空间，但 S2 仅2s 完成多个动作加7字。 | 同轴、杯不动、位置固定。S1 固定「或」极缓推近没有选定；S2 A 前景边缘或画外也未决。 | [v2](../01-dialogue/director/prompt-v2.txt) Shot1 `fixed, or a very slow slight push`；Shot2 `draws breath, pauses, looks back and says`；Shot3 担忧3s。**成立＋时间风险；未决镜头参数。** |
| [ViMax P0](../../p0/batches/20261106-deepseek-offline/01-dialogue/vimax/raw-output.txt) | shot_1 0–3.5 问、B 避眼吸气；shot_2 3.5–6 还要「停顿数秒」再说7字；shot_3 6–8 A 担忧。若“数秒”≥2.5s且发声>0则硬冲突；若假设停2s，剩0.5s至少14字/s。源未给下界，不能无条件宣告不可能。 | shot_1 B 已回看，shot_2 再下视、停顿是额外演出；固定机位＋轻推描述有歧义；杯不动。 | [v2](../01-dialogue/vimax/prompt-v2.txt) Shot2 `after a pause of several seconds he says`，03.5/06.0 未变。**高风险；假设触发时硬冲突，编译未修复也不应越权修复。** |
| [Beat-direct](../01-dialogue/beat-direct/prompt-v2.txt) | 独立 0–8 单镜，依次问、避眼吸气停顿、答、A 担忧；不靠反打表达，省去切点压力。 | 同框与杯位置天然连续，面部特写不足属于表达取舍。 | [Shot 1] `briefly looks away ... then answers`，`expression turning concerned`。**低复杂度视觉控制基线；8s 口播仍未知。** |

**跨方法新增判断**：Toonflow 把 B 迟疑与回答纳入同一观察镜、A 留2s反应，是较 Native 可指明的非冗余时长/叙事增量；Director 则给 A 3s 但将 B 压至2s；ViMax「数秒」使原本可观察的表演目标变成未定预算风险。均非方法总体胜率。

## 场景 02：问答—右推左接—道谢和笑

输入：[Beat](../../inputs/02-handoff.json)。唯一次 A→B 杯归属变更；A 右手推、B 左手接；交后 B 左手持杯。

| 路线及原件 | 逐镜时间、表达、新增信息 | 空间/连续性 | P1 v2 逐镜证据、判断 |
|---|---|---|---|
| [Native P0](../../p0/batches/20261106-deepseek-offline/02-handoff/native/raw-output.txt) | S1 0–3 A 问；S2 3–5 B 答；S3 5–7 手/杯交接；S4 7–8 B 抬眼、道谢、A 笑。同框反应镜有新信息，但1s 内完成动作+三字道谢+看清 A 笑容压力较大。 | S3 A 右手起始未触杯、B 左手在桌旁，终 B 左持；S4 杯 B 持不重递。边缘的 A 笑容可见性未知。 | [v2](../02-handoff/native/prompt-v2.txt) Shot3 `right hand has not yet touched` → `he holds ... with his left`，Shot4 `raises his eyes ... says ... smiles`。**一次性交接成立，末镜时间/构图风险。** |
| [Toonflow P0](../../p0/batches/20261106-deepseek-offline/02-handoff/toonflow/raw-output.txt) | S1 0–2.2 问；S2 2.2–4.6 答且提前抬眼；S3 4.6–7 交杯2.4s；S4 7–8 再次抬眼道谢/笑。交杯比 Native 早0.4s，但 S2/S4 双次抬眼是非必要重复，损害后一反应增量。 | S3 手/杯持续可见、A 撤手、B 左持；S4 还需 A 边缘笑容可读。 | [v2](../02-handoff/toonflow/prompt-v2.txt) Shot2 `raises his eyes`、Shot3 `withdraws after pushing`、Shot4 再 `raises his eyes`。**状态成立＋冗余演出＋1s 末镜风险。** |
| [DirectorSKILL P0](../../p0/batches/20261106-deepseek-offline/02-handoff/director/raw-output.txt) | 01 0–3.5 问答同镜；02 3.5–6.5 手杯独立3s；03 6.5–8 抬眼致谢/笑1.5s。三镜兼顾连续动作与收尾，相比 Native 减少对话反打并延长动作/反应。 | 02 从 A 右手推→释放撤回、B 左手接住并持，杯由 A 前移 B 前、单次转移。30–40°摄影角/一前臂距离/抬头30°是未实测规划目标，参考几何未知。 | [初稿](../02-handoff/director/prompt.txt) 对比 [v2](../02-handoff/director/prompt-v2.txt) Shot2 `one forearm's distance`, `releases ... withdraws`、Shot3 `left hand holding`；Shot1 `upright` 是由后镜提前推断。**结构可追踪＋量化过约束风险；非实测。** |
| [ViMax P0](../../p0/batches/20261106-deepseek-offline/02-handoff/vimax/raw-output.txt) | shot_01 0–3.5 问答；shot_02 3.5–6 杯交接2.5s；shot_03 6–8 抬眼致谢笑2s。S1 A 右手准备抬向杯，是动作承接增量。 | S2 轻横移跟杯有追踪目的但增加运动复杂度；S1 固定+轻推需澄清机位变焦；B 左手持杯、A 不再递。 | [v2](../02-handoff/vimax/prompt-v2.txt) Shot1 `right hand begins to rise`；Shot2 `tracks slightly ... with the cup`、`Do not repeat`；Shot3 B 左手持杯。**成立＋运镜风险，无证据证明横移比固定好。** |
| [Beat-direct](../02-handoff/beat-direct/prompt-v2.txt) | 0–8 单镜依次三句问答/致谢，夹一次交杯，A 笑；未给动作时段。 | 无跨镜状态交接；所有人物手、杯、情绪的同框可读性待测。 | [Shot1] `then pushes`, `receives ... keeps holding`, `not passed again`。**低复杂度对照；不可称手部画面一定清楚。** |

**跨方法新增判断**：四路**全部**明示 A 右推/B 左接/一次交接，不能把它算成 Director 独有增量；Director 值得复用的是「完整3s交接观察、A撤手及末态、1.5s 收尾」；ViMax 跟随杯是需真实参考才知收益的镜头选择；Toonflow 两次抬眼可作为新候选删减，原版绝不改。

## 场景 03：未完台词与起身并行、转身沉默

输入：[Beat](../../inputs/03-overlap.json)。唯一白杯留在 A 原座位前；A 离开 B 留座；全文「我以为你会留下来。」是**剧本原句**，实际说到哪个字未定。

| 路线及原件 | 逐镜时间、表达、新增信息 | 空间/连续性 | P1 v2 逐镜证据、判断 |
|---|---|---|---|
| [Native P0](../../p0/batches/20261106-deepseek-offline/03-overlap/native/raw-output.txt) | S1 0–4.2 同框 B 说话中 A **已起身并左移**；S2 4.2–8 B 发现停声转向、A 继续左走。第一镜已经可见并行动作，第二镜有反应焦点增量。 | A 左至出口、B 右坐、杯不动；S1 dialogue 全句，但 state_out「话语接近结束」，S2 才中断，实际可听字数未知。 | [v2](../03-overlap/native/prompt-v2.txt) Shot1 `begins the source line` / `Before his speech ends ... rises`；Shot2 `speech cuts off`。**视觉因果成立；声文未决。** |
| [Toonflow P0](../../p0/batches/20261106-deepseek-offline/03-overlap/toonflow/raw-output.txt) | s1 0–4.2 A 看向B、低头、重心移椅外；s2 4.2–8 A 站起离开、B 停话转头。第二镜中远景容纳完整离席路径，属于有效空间信息增量；A 起身晚于 Native。 | s1 和 s2 dialogue **各有全文**，continuity_notes 又要求「s1 完整说出、s2 延续中断、不重复」，是**明确内在冲突**，不能只算未定。杯始终原位。 | [初稿](../03-overlap/toonflow/prompt.txt) 曾保留重复全文；[v2](../03-overlap/toonflow/prompt-v2.txt) Shot2 改 `His speech continues ... then cuts off`，**非无损编译选择**；Shot1 仍全文 `<d>`。**P0 冲突＋P1 未授权消歧；不可直接生成作为音频答案。** |
| [DirectorSKILL P0](../../p0/batches/20261106-deepseek-offline/03-overlap/director/raw-output.txt) | SH01 0–4.5 B 说话 A 仍坐；SH02 4.5–8 A 起身离席、B 停话转身。宽构图补出口信息，但要严格实现「说话尚未结束时起身」，B 需跨切点持续发声。 | SH01 dialogue 全句，SH02 dialogue 空，而 SH02 动作称句中截断；未指定跨镜实际口播或切点。杯不动、轴线成立。 | [v2](../03-overlap/director/prompt-v2.txt) Shot1 `speech is still in progress` / Shot2 `ongoing speech stops mid-sentence`，只前镜有全文 `<d>`。**视觉条件成立，声桥接未知。** |
| [ViMax P0](../../p0/batches/20261106-deepseek-offline/03-overlap/vimax/raw-output.txt) | S1 0–4.6 双人同桌，purpose 称「承载完整台词」而 state_out 又说「仍在进行」；S2 4.6–8 A 起身、B 中途停口。宽镜可见出口路径，但先前双人镜已表现关系，切镜必要性非绝对。 | 「完整台词」与「还在说、后镜句中断」直接冲突；位置、杯子文字延续成立。 | [v2](../03-overlap/vimax/prompt-v2.txt) Shot1 全句 `<d>` 且 `still in progress`；Shot2 `stops midway`。**P0 指令冲突继承，缺可执行口播片段。** |
| [Beat-direct](../03-overlap/beat-direct/prompt-v2.txt) | 0–8 单镜 B 说话中 A 起身、B 停口转身；同框连续展示并行因果，反应特写不足。 | 唯一杯原位，B 留座；但全文仍写 `<d>` 且同时说「mid-sentence」：真实发声位置未知。 | [Shot1] `starts saying` 全句 / `voice stops mid-sentence`。**单镜视觉控制可留，音频必须另决策。** |

**跨方法新增判断**：Native 在首镜直接让 A 于 B 发声时起身，最少依赖跨镜声桥接；Toonflow、Director、ViMax 都把起身放到第二镜（Toonflow 首镜只有重心准备），因此要通过明确发声跨镜衔接才可严格维持故事因果。Toonflow 宽景补充离席路径确有增量，却不能抵消两镜对白全文冲突。E2-A/B 是新增导演候选，不得回填四路原始评价。

## 编译与来源总核对

12 份 v2 的镜数/切点与 P0 相同（已有机械核查）；本次检查重点是 **动作、关键状态、镜头职责的语义**。每份 v2 的英文 `[Shot n]` 如各行所引，可追踪主要动作；但 **不等于全字段无损或 H3 真能执行**。初稿压缩后 v2 的修订记录：[历史复核](../review-20261107/RESULTS.md)。例外：Toonflow 03 v2 非无损消歧；Director 02 v2 S1 提前补杯口朝上，room tone/N/A 是编译默认而非输入事实。Subject 1/2 的 S 编号依据首次发声分配；03 只 B 发声所以 B=S1，不能误读为人物变更。Picture 1=A、2=B、3=空间是**文字映射**，不是已输入并验证过的参考图片。未做音频测量、没有 H3 视频，也不得对方法做统计排名。
