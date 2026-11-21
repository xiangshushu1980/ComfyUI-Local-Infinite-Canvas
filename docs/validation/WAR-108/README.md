# WAR-108｜H3 Ref2VA × Blender 白模视频参考：证据索引与根因排查 v0.2

更新：2026-11-21｜机器：Eric｜状态：v0.2 已开展官方／社区／GitHub 及 2026-10 Eric 历史资料考证，详见 §9；根因仍待判断，**未新增 H3/GPU 运行**。
父任务：WAR-105（3DGS 场景与 S6 H3 验证）；相关任务：WAR-33（H3 官方 Skill/Prompt/Reference 复用研究）。此文为 WAR-108 唯一研究正文；冻结视频、Prompt、JSON 与 Blend 仍留原目录，不复制或覆盖。

## 1. 问题与任务边界

目标不是仅让单段 Prompt 变“更好看”，而是定位：Blender 参考视频传给 H3 Ref2VA 后，为什么会出现新增的门/室内结构、代理残影、两人前后交换、画幅偏离、后半程走位/停顿异常。分别检验文字语义、人物/环境图污染、代理视觉形状和弱运动条件本身。不能在未排除其他变量前定论为“提示词就是根因”。

冻结基线：WAR-105 S5 的石板路 P0→P5、B=0.20 BU/s、36mm Camera；C2 女性 1.62m/0.729BU、男性 1.76m/0.792BU，庭院视觉换算 0.45BU/m **不是真实米制**。H3 对照基线 141f、24fps、1024×576、8-step、seed=34001（核验各运行的实际 workflow 为准）。未经用户另行授权不运行 GPU、不生成新图、不改服务或生产代码。

## 2. 官方 H3 Ref2VA Prompt 参考规范：初步核对

来源：MiniMaxAI 官方 Hugging Face 仓库、Full-Reference Mode Rewrite Output Format Guide：
https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md
相关现有本地作业规范：docs/planning/h3-ref2va-reference-preflight-v0.1.md；更广泛 Skill/Prompt 复用见 WAR-33。官方文档属于**写法与任务语义**，不是模型服从精确轨迹的保证。

- 完整结构六段依次为 subject_definitions、summary、retention_analysis、detailed_description、overall_soundscape、non_diegetic_music。Ref2VA 的 summary 用 [reference generation] 等真实任务类型；若视频只借摄像机运动/节奏或动作参考，不等于 video editing 或硬条件。
- Subject 标记人物、环境或可复用可见内容；Picture 是参考资产或关键帧/构图锚点；Video 主要标原视频整体关系、摄影机、切镜、节奏、时间结构。来自视频的可见人物/灰模对象，仍需要语义清楚地定义为 Subject 关系，不能把“视频＝轨迹”当作模型必定理解的约束。
- retention_analysis 对每个标签一行，官方可见内容关系标记为 fully_preserved、partially_preserved、attribute_transfer、weak_reference；人物外观留存、代理外形不留存、动作路径参考，必须语义分开。相同标签在各段含义应稳定。
- detailed_description 应在播放顺序中描述实际画面、初始位置、动作、人物与场景、镜头，而非仅列参考用途。官方对生成类给出较丰富的详细描述范例和通常 350–500 英文词的指导，但**不等于本案加长文字就能改善**；不能机械套用到只有一镜的实验。
- 本地既有 Entity Reference 预检明确：“说只继承人物身份”**不能真正隔离**背景、姿势、手持物、构图干扰。每次实际提交前核对 Picture/Video 真 SHA、主体职责、污染风险和 Prompt 映射。
- 本案不要把“相机弱引用”误写为必须匹配相机轨迹；用户已选择用一句 Use the camera shot in Video 1 as a weak reference. 作对照，应保持语义及基线明确。

## 3. 已完成 Blender → H3 真生成序列（优先证据）

原始资料（不复制）：
- docs/validation/WAR-105/s6-h3-handoff-20261121/README.md（A/B/C）
- docs/validation/WAR-105/s6-c2-weak-proxy-20261121/README.md（C2）
- docs/validation/WAR-105/s6-c3-head-facing-20261121/README.md（C3）
- docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121/README.md（C4–C11、C12 候选）

| 阶段 | 关键差异 | 实际观察（非因果结论） | 信息价值 |
| --- | --- | --- | --- |
| A | 两人物 + 庭院图，无 Video1 | 女前男后较合理，但会虚构木门/入口 | 没有视频不代表场景稳定 |
| B/C | 加人形 Blender Video1、不同职责强度的 Prompt | 庭院/镜头更接近，但女男前后错位；C 强文本未纠正 | 弱视频有帮助但不足以绑定双人 |
| C2 | 灰色完整人形、实际身高、去肢体动画 + Prompt 联合修改 | 真人外观/高机位改善；约 2.5s 后路径重叠/超越 | **当前值得恢复的基线**；不是单变量 |
| C3/C4 | 头部或球头柱状全高代理，Prompt 同期改动 | 镜头偏移、室内门/框、代理残留更明显 | 代理“太不像人”或语义失配是假说，不是定论 |
| C5/C6/C7/C8 | 干净人物图、Picture3 去除/恢复不同组合，结构 Prompt、双色柱代理 | 场景/高机位局部变化，仍有代理本体残留与 Blocking 偏离 | 改颜色、结构和文案没有单独解决 |
| C9 | 恢复 C2 冻结输入，只增加后半程继续向前行走的一句指导 | 总体外观恢复，但后程人物位置/遮挡问题未明显改善 | 单句延长运动指导不足以纠正路径 |
| C10 | C2 文案/三图 + C8 彩色无肢体柱代理 | 高机位/真人部分恢复，但巨大蓝柱仍残留 | 文案可影响画面，代理视觉泄漏仍存在 |
| C11 | C2 灰色人形，去 3DGS/Picture3，白地板+固定红黄柱；新 Prompt | 灰代理与真人**同时出现**，空间/人物相对柱的位置明显偏离 | 高斯复杂环境不是唯一失败来源 |
| C12 | 完全沿用 C11 输入、计划只改 Prompt | **未生成/未发布确认** | 尚无结果；不能声称已修好 |

比较条件：A/B/C 与 C2 的变量不是完全单因素；C9 相对 C2 是较干净的新增一句文字对照；C11 也改变了场景和图片连线，故 C11 失败不能倒推出单一原因。每版多为同一 seed 的一条，不能由单例推断普遍规律。

**追溯要求：**所有评审只读取 ComfyUI SaveVideo 节点15 的真实输出，不把节点19的 Blender LoadVideo 输入误判为 H3 成片（S6 曾发生并已纠正）；实际 SHA/history/outcome、Blender Video1/input_manifest、Prompt/workflow/preflight 均以原目录为准。画布候选项目：0IUCMQLGZknVwSKr2durI。无需重跑相同生成。

## 4. 更早 Blender 白模经验：区分有无 H3 成片

- WAR-72（docs/validation/WAR-72/README.md）：简模的遮挡/眼线/路径几何检验，**未运行 H3**；可借鉴摄像机、人体空间与视线测量方法，不能算白模→H3 成功经验。
- WAR-95（docs/validation/WAR-95/README.md）：Blender MCP + bpy 的双摄影机、Blocking 和局部修改技术闭环，**未运行 H3**；可借鉴相邻镜头坐标/像素比较。
- WAR-42（docs/validation/WAR-42/r2-four-shot-visual-run-20261118/README.md）：四镜白模 15 张关键帧与可视审阅，**未运行 H3**；可借鉴可读性/时间状态跟踪。
- WAR-105 S5/S6/C2–C11 是本轮近期已核验的 H3 真生成对照主体。另于 Eric 的 /home/sean/projects/3d/.production-runs 找到 2026-10 的白模→H3 真生成、Prompt、workflow 与用户审阅，详见 §9；旧测试的工作流不能与本轮混为一谈。纯几何/静帧记录不能冒充成片经验。

可复用的 Blender 侧方法：明确比例与脚点、相机及两人 Root 轨迹冻结；保留逐帧 Camera/Root 世界变换和屏幕投影；视频严格使用 141f H3 输入网格；以单一现成参考场景作基线；渲染/编码/原 .blend/H3 输出均分别冻结且记录 SHA。关键导演指标不能只看前中末 3 帧。

## 5. C11 → C12 实际 Prompt 离线核查（2026-11-21）

文件：docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121/h3_run_C11_white_floor_spatial/prompt.txt 与 prompt_C12_candidate.txt；已按原文逐行 diff。

C11 已写：前灰代理=绿衣女，后灰代理=蓝衣男；两人走在白地板上，保持与红/黄柱的位置，生成自然行走；Camera 弱参考一句。**未明确表示灰代理需逐一变为真人，而不是保留为额外演员**，也未直接写“背向摄影机沿各自参考路径离开”。

C12 候选新增或强化：one for one 对应替换、stand-ins are abstract guides ... not additional scene participants、both travel forward away from the camera、两人始终相对两根柱维持位置。**它改变了 subject_definitions、summary、retention_analysis 和 detailed_description 多处，不是“只加一句”的微小消融**。输入与推理参数可保持一致，但若结果变化，只能归因“整套 Prompt 更新”，不能归因某个具体句子。

**规范差异（观察，不证明造成失败）：**C11、C12 两版都没有在 retention_analysis 使用官方 fixed markers（如 attribute_transfer / weak_reference），反而拆成多条自由格式的 Video1 environment/camera/movement 行；detailed_description 极短，未在正文复用完整的 Subject 标签与明确当前屏幕位置/动作时序。六个章节名虽有，却不等同完全遵循官方 Ref2VA 写作格式。应先提出独立的结构兼容性检查，不将结构化提示词视为万能硬约束。

## 6. 根因假说（按可检验性优先排序）

1. **代理替换语义缺口，P1：**C11 没有明确“替换并且只出现两名真人”，可能允许保留灰代理。C12 一对一语义是可测试修正；但即使代理消失，也不证明镜头/路径跟踪成功。
2. **参考内容视觉泄漏，P1：**C3/C4/C8/C10/C11 代理外形显著残留；直接把视频里的柱状物体解释成可见主体可能强于文字规定。改 Prompt 未必能彻底抑制。
3. **运动/摄影条件强度不足，P1：**C2/C9 后半段失控、C11 固定柱也失控，提示弱视频参考不保证逐帧路径、屏幕坐标、相机复现。不能仅凭这一组排除更强条件与重制参考的可能性。
4. **输入图背景污染，P2：**早期咖啡馆人物图含室内背景，可能引入门框；但 C5 清洁图及 C11 简化场景仍有偏差，不支持“它是所有失败的唯一原因”。
5. **Prompt 结构与实际 H3 节点处理不一致，P2：**固定 marker 缺失/文本过简、参考标签职责重复；需静态核对实际 workflow/节点如何传递 Prompt，不猜测模型一定解析失败。
6. **跟拍投影与人物路线自身冲突，P2：**世界 P0→P5 与屏幕前后排序可能在中后段靠近、遮挡；应在冻结 Blender 轨迹做每帧投影定量对照，先排除“要求本身在镜头里歧义”。

## 7. 后续最小验证设计（均未启动）

**离线 P0（现在可以继续）：**核对 C11/C12 SHA、文字差异、Picture1/2 与 Video1 配对和 ComfyUI 节点5真实连接；用 Blender root/camera 逐帧投影与红黄柱锚点，在 0–5.875s 各时段记录相对次序/速度/可见性。另写一份官方结构兼容性检查表，归类“语法异常 vs 语义不明确”，不在这一阶段复写冻结 Prompt。

**GPU 候选（需用户再次授权，至多一条）：**优先在 C11 **同一两图+同一白地板双柱人形 Video1+同 workflow/seed/steps** 上只改 Prompt，测试一对一代理替换与“背向相机、沿参考路线走”。可从 C11 改一句最小语义补丁得到 C12a，或将 C12 的完整改写作为一个整体对照；**两者二选一**并在执行前声明归因粒度。不要同时再换素材、颜色、肢体、摄影机或帧数。此前 C12 尚未执行。

**QC 分项而非笼统“好/坏”：**
- 主体：0～全程是否恰好两名真人；是否同时出现灰代理/额外演员（任何持续代理残留单独 FAIL）。
- 时间动作：前/中/后各至少 4 个抽样点，绿衣女主始终前行、蓝衣男主跟随；两人是否在后半段停止/逆行、相互超越；脚点/步伐完整视频人工复核。
- 屏幕空间：以 Blender 逐帧人脚点和两根柱中心的归一化屏幕坐标为基准，记录距离偏差与前后次序；不虚构硬轨迹精度阈值。
- 摄影：前/中/后高低机位、主体景别、画幅移动方向单独打分；不能将“庭院大体一样”当机位 PASS。
- 声明：机器 history 成功、画布发布与视觉导演验收完全独立；每次真实 SaveVideo 输出保留 SHA、完整输入、工作流和视觉 QC。

**停止条件：**若同一白地板双柱、完整人形代理且 Prompt 明确一对一替换后，仍同时存在灰代理/真人或主体位置与固定柱严重偏离，则先暂停文字微调；报告弱视频参考的控制上限，另行评审强视频条件/分段拍摄/可编辑合成技术，不继续无计划抽卡。

## 8. 待决与维护

- 本节是 **v0.1 的历史验证候选**，已由 §9 的“先官方／社区／历史资料考证，新对话再议实验”取代其执行优先级；C12 仍未运行，不可写成成功。
- 用户没有授权新的 H3 生成，WAR-105 冻结原件和画布不要修改；如果后续要在画布发布候选，需依 Canvas Agent 操作指南确认项目与连接后实施。
- 此阶段不修改生产代码、ComfyUI workflow 的正式版本、Linear WAR-33 的 Scope；本任务自有文档更新后，Linear WAR-108 只保留摘要和路径。
## 9. 2026-11-21 补充：第一阶段转为官方／社区／历史经验考证（v0.2）
用户确认：**本对话仅做已有资料收集、官方／社区研究、静态证据核对、研判及文档/Linear 更新**；不运行 H3/GPU，不制作新素材，不修改工作流或生产代码。完成研究后在**新对话**决定实验。现阶段根因未知，不能预先认定“提示词一定无效”或“改 Prompt 一定能修复轨迹”。

### 9.1 官方：H3 Ref2VA 的实际语义
官方 [Ref2VA 写作指南](https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md)与[Prompt Skill](https://github.com/MiniMax-AI/MiniMax-H3)：
- 六段英文结构：subject_definitions、summary、retention_analysis、detailed_description、overall_soundscape、non_diegetic_music。
- Subject 标签用于要进入成片的可见人物／物体／动作／场景，可以明确“外观来自 Picture 1，行走动作来自 Video 1”；Video 标签用于来源视频整体的摄影机、切镜、节奏和时间结构，不代替 Subject 语义。
- [reference generation] 是角色、动作、场景、摄影机的生成参考；[video editing] 则是直接修改已有视频。单纯送入参考视频，不构成视频编辑，也**不承诺逐帧脚点、相机和轨迹对齐**。
- retention_analysis 的 fully_preserved、partially_preserved、attribute_transfer、weak_reference 是格式中的关系词，不能把它们当作控制强度开关。detailed_description 仍须说明实际发生的画面、起点、动作时序及摄像机。
- WAR-105 中应分别定义角色外观、代理映射、动作来源、镜头及场景职责；规范遵循程度与运动精度是两个独立问题。

### 9.2 H3 社区／工程资料
| 仓库或文档 | 可借鉴的具体信息 | 证据边界 |
| --- | --- | --- |
| [fblissjr/ComfyUI-h3-explorations](https://github.com/fblissjr/ComfyUI-h3-explorations)／[用途索引](https://github.com/fblissjr/ComfyUI-h3-explorations/blob/main/docs/wiki/h3_uses.md) | 视频弱参考摄影机、动作迁移、角色替换有不同样例工作流，便于检查 H3 的参考职责与 ComfyUI 节点接线 | 仓库标为 shipped 不等于 Canvas Lab 已验证 |
| [mark9009/ComfyUI-H3-LongTake](https://github.com/mark9009/ComfyUI-H3-LongTake) | 作者报告 Picture 构图与 Video 冲突时，普通 Ref2VA 在约 1–2 秒后向图片构图漂移；用其他 guide/LoRA 路线测得更强的镜头相似性 | 单社区作者、自有样本与工作流，不能把数值直接套入 WAR-105 |
| [WanGP H3 handler](https://github.com/deepbeepmeep/WanGP/blob/main/models/minimax_h3/minimax_h3_handler.py) | 区分 Reference Video、in-context control、aligned guide、denoise control、ControlNet；普通 reference 并非逐帧硬控制 | 不同模式对应不同条件通道、训练或 LoRA，不是换个 Prompt 标签就能切换 |
| [InvokeAI H3 guide](https://invoke-ai.github.io/InvokeAI-7/users-guide/video-generation/minimax-h3/) | 记录早期 4-step Ref2V Turbo LoRA v0.1 使用参考视频时持续右移的异常，提示版本是不可忽视的变量 | 当前 8-step/v1.1 是否存在同样偏差未知，不能当原因 |

### 9.3 GitHub 白模／参考视频资料（其他模型的经验，不当作 H3 实测）
| 项目 | 方法与有用工件 | 限制 |
| --- | --- | --- |
| [scenario-labs Blender blockout Skill](https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-blockout/SKILL.md) | 不同代理形式（彩色胶囊／有特征简模／有肢体人偶），尺寸身份、相机、镜头、遮挡和 handoff；提醒肢体散件可能被误识为额外人物 | 针对其它视频模型；其默认胶囊方案不能直接迁移 H3 |
| [blender-previs-with-flora](https://github.com/dj-kim-flora/blender-previs-with-flora) | README 提供 Blender whitebox before 与 AI render after 视频，含编辑的 Blender 场景和相机预演 | FLORA 管线，不能替 H3 作能力担保 |
| [greybox-director](https://github.com/friscodanconia/greybox-director) | Blender 彩色简模，先把第一帧真实化，再输入真实化首帧＋参考视频；配有代码和 QA 思路 | Seedance 2.0，效果主要为作者报告 |
| [previsforge](https://github.com/Pluviobyte/previsforge) | SceneSpec、Blender 场景、GLB、白模视频、验证清单及 handoff，重视可追溯输入 | alpha；不提供直接 H3 成片有效性证明 |
| [camsketch](https://github.com/phantomfjh/camsketch) | 不用 Blender，程序化生成三维人形＋摄影机轨迹的视频；明确把镜头参考和身份图分开 | 非 H3，主要 Seedance |
| [3D-Agent motion reference tutorial](https://3d-agent.com/docs/tutorial-motion-reference) | 5 秒关节灰模走路、停步、挥手、跟随摄影机后退的教程及图片 | Seedance，非 H3 |

**资料可信度分级：**官方格式说明 ＞ 本地实际 H3 输入/工作流/生成结果加人工审阅 ＞ 有工作流及量化对照的 H3 社区实验 ＞ 跨模型白模前后对照 ＞ 只有代码或经验说法。任何非 H3 项目的“严格复制镜头”都不能改写为 H3 的官方能力。

### 9.4 Eric 2026-10 白模→H3 历史原始资料（本次新定位）
权威旧材料保留在 /home/sean/projects/3d，不转移视频及原件：
- docs/research/blender-h3-action-transfer-prompt-comparison-2026-10-20.md：弱与强递茶措辞配对，10 月 19 日和 20 日两轮用户均未见明显动作差异；10 月 21 日明确错愕表情相对形容词可见生效；10 月 24 日“明显举高杯子”被用户确认有可见效果。
- .production-runs/blender-h3-cup-trajectory-comparison-2026-10-20/generation-report.md：强、弱遵循茶杯轨迹的文字对照均未复现参考视频在桌面中间长时间悬停；H3 改成普通递杯。
- .production-runs/blender-h3-cup-motion-rule-single-2026-10-20/rule/output.mp4：要求遵循 Video1 里杯子运动规律，用户观察相较以往杯子更直且交接完成。此为单条与历史比较、不是同期配对。
- .production-runs/blender-h3-handoff-factorial-2026-10-19/h01-v003-eight-seed-extension/：最终 8 seeds × 2 个参考视频 × 4 Prompt 组合，共 **64 条生成**；截至检查，用户盲审成绩尚未完成，不得称为有效性结论。
- .production-runs/blender-to-h3-skill-trial-20261018/README.md：r001–r007 实际多轮参考视频的机位／切镜语义，r001–r006 保存的 workflow 采样器信息与用户历史运行记忆不一致，必须标记冲突。
- docs/research/blender-to-h3-stepref-2026-10-18.md：早期阶段性移除视频参考的 StepRef 是理论方案，尚无 H3 实测。
- 用户口述早期“落体／控制词”经验，本轮关键词检索尚未定位具体原始证据，不应伪称已找齐。

**当前研判：**Prompt 可以对某些明显可见的动作生效，但普通动作的细微强化不一定看得出区别；“读懂参考中的运动规律”与“严格复制轨迹”不是一回事。旧递茶是近静态两人单镜，WAR-105 则是双人持续移动、机位、前后关系、复杂环境联合控制，**无法仅凭前者成功判定后者失败原因**。历史 PDD6+LightVAE／其它 sampler 与当前 8-step 等配置不可直接混同。

### 9.5 本阶段研究交付与新对话边界
1. 先读官方完整规范，逐项建立“Subject／Picture／Video 的角色语义”和 WAR-105 输入职责的核对表。
2. 汇总有真实参考素材、Prompt、workflow、生成片、用户评语的 H3 社区与 Eric 历史证据；跨模型项目只借鉴代理造型、镜头、首帧锚点和 QC 工程方法。
3. 与 C2、C9、C10、C11 建立输入／模型版本／Prompt／预期／实测差异表，区分角色代理泄漏、脚点轨迹、摄影、背景污染，不虚构单因果结论。
4. 对新对话交付“现有证据能证明／不能证明／可检验假说／可能的最小单变量实验”，而不是直接生成 C12。
5. 当前对话仅授权研究、更新本研究 Markdown 与 Linear。**不启动新 H3/GPU、不制作新视频、不替换冻结素材、不改生产代码或工作流。**
