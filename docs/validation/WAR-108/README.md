# WAR-108｜H3 Ref2VA × Blender 白模视频参考：证据索引与视频编辑验证 v1.3

更新：2026-11-22｜机器：Eric｜最新发布：用户重新打开目标画布后，V0–V3 四组视频及并排对照已成功追加，画布节点18→34（新增16个），原节点保留；已回读确认，见 §22.9。历史阶段：§22 新增连续 Video Editing V0–V3 四条真实 H3 实验：V0 蓝调黄昏明显生效，V1 泛化材质重绘未见明显改善，V2 指定粉花替白花明显生效但出现对象范围漂移，V3 加静态目标图仍未观察到范围精度改善。全部历史原片冻结、租约已释放。详细状态以 §22 与各实验 README 为准。历史（2026-11-21）：§12 白地板和 §13 高斯庭院各一次六段式 Ref2VA 真生成均获用户视觉认可；§14 冻结成功基线。用户最新调整：§15 优先验证高斯视觉瑕疵修复和植被/必要时已有水面的自然动态，暂缓复杂运动轨迹与运镜。R0/R1/R2 是候选方案，本轮未新增 H3/GPU。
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

### 9.3 GitHub 白模／参考视频初始线索（跨模型方法；Scenario 的 H3 Max 实测另见 §10.2）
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

## 10. 第二轮研究复核：官方格式、H3 白模实测及控制边界（2026-11-21，v0.3）

**本节是公开文献及 Eric 已有实验的只读研究；没有运行 H3/GPU、安装项目、生成视频或修改既有参考资产。** 社区结果只按作者原始报告记载，并未对社区视频独立逐帧核验。

### 10.1 MiniMax 官方规范：参考语义与物理控制能力不同

原始来源：https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md

| 官方明确规定 | 对当前任务的意义 |
| --- | --- |
| Subject 是要复用的可见内容，可同时来自多份素材。官方举例：人物外观来自 Picture 1，walking motion 来自 Video 1 | 两个真人要分别明确绑定“身份外观”和“哪一个代理的运动”；Video 标记不能代替 Subject 定义 |
| Picture 仅当它独立承担首帧、关键帧、末帧、构图锚点时才独立作为 Picture 条目；只提供人物身份时在 Subject 定义里引用即可 | 不能误把人物图当已批准的首帧或路线锚点；人物图也可能带来姿势、背景、取景混杂 |
| Video 适于来源视频整体的相机、切镜、节奏、时间结构；视频里要进入新片的人、动作、场景仍应归在 Subject | 代理本体不应成为额外演员；替换关系需要具体清楚 |
| [reference generation] 是从资产获取生成指导；[video editing] 是直接修改既有视频 | 仅引用 Blender 视频并不自动获得逐帧锁定和视频编辑能力 |
| fully_preserved、partially_preserved、attribute_transfer、weak_reference 是关系标记的固定值 | 不是已证明能够连续调节运动控制强度的隐藏参数；格式合规和实际轨迹服从应分别判断 |

原有 §9.1 对 Picture 的概括较粗，本次按官方原文补充了“身份来源 vs 独立关键帧锚点”的区别。官方没有保证普通 Ref2VA 按 Blender 世界坐标或逐帧像素精确跟踪。

### 10.2 最有价值的外部 H3 直接实测

**A. ai-muninn：本地 H3 Ref2VA 双人白模（优先）**

https://ai-muninn.com/en/blog/blender-blocking-h3-ref2va-rtx5090

作者提供 Blender 建模脚本、ComfyUI API 工作流、六段英文 Prompt 和参考/成片对照。两位角色：红色高胶囊女性移动并从蓝色矮方块男性面前经过，后者基本站立。约 5.2 秒，124f/24fps、864×480、14 steps res_multistep/simple、RTX5090、NVFP4、Spectrum。作者报告抽查 5 个时点左右顺序与前后遮挡符合参考，代理没有保留；但两人向画面中心漂移、身高差被缩小，男性的小幅转身完全没有被继承。只一个 seed。

**价值：**最直接证明“某些 H3 配置下：人物照片 + 彩色抽象代理 + 明确替换/运动来源 Prompt，可以保留宏观移动和遮挡”的案例；同一案例同时说明**细节动作和相对距离不是必然准确**。它不是“双人同时持续行走”的证明，也不能因该案例成功便推断 WAR-105 的 Prompt 是唯一问题。

**B. Scenario Blender Blockout：包含 H3 Max 的多人物代理造型实测**

https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-blockout/references/cast.md
https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-blockout/references/examples.md

作者在五名孩子奔跑、桥梁、跟拍/近景的样本中，比较 jointed 关节简模、capsule 胶囊、featured 胶囊等样式。H3 Max 3D-to-Video（768p）约 6 秒样本多数将代理转为儿童，宽景中前后顺序有成功例；近景出现过身份次序差异、部分镜头变得更紧、另有一次胶囊主体被渲染成圆柱的失败例。样本每条件仅一条，作者也不把结果当统计测量。步态方面，关节模型可能把僵硬的预演肢体节奏传给模型；无肢体胶囊则让模型自行生成步态。

**价值：**白模“是否有肢体/身份特征/明显色彩”和 Prompt 的人物身份一对一映射，都是重要变量。**限制：托管 H3 Max 的 3D-to-Video 与 Eric 本地 H3 Ref2VA 并非同一配置，不能直接把该仓库的控制效果当作本地模型能力。**

**C. ComfyUI-H3-LongTake：普通 Reference 与更强 Guide 是不同条件通道**

https://github.com/mark9009/ComfyUI-H3-LongTake/blob/main/docs/PROMPTING.md
https://github.com/mark9009/ComfyUI-H3-LongTake

作者称其插件的 reference 路线可以保留人物外观，但动作只松散跟随参考（作者自报相关性约 0.6、滞后可达约 0.5 秒）；人物图片取景与来源视频差异过大时，约 1–2 秒后构图可能偏向图片。作者另有 guide / guide+reference 模式，使用自有 latent 锚定及其他 LoRA/节点条件，报告更高的视频动作保留。

**关键区别：**source_role 等字段属于 LongTake 插件接口，并不是官方 H3 六段式 Prompt 的关键词。不能通过把 reference 改写为 guide 就在当前 Ref2VA 节点获得 Guide 控制；本项目当前也没有授权引入 Add Guide。数值属于作者自述，未经本地复核。

**D. H3 社区与原生参考节点资料**

- https://github.com/fblissjr/ComfyUI-h3-explorations/blob/main/docs/wiki/h3_uses.md：分列 camera/cuts weak reference、Video→Picture motion transfer、character swap、edit、continue 和不同 ComfyUI 节点路径。仓库里标示 shipped 是其工程已提供，不是 WAR-105 已验收。
- https://github.com/Comfy-Org/ComfyUI/issues/16516：一位用户发现其 inpainting 路线虽然输入视频 latent，却漏连 MiniMax H3 Reference to Video 的参考条件时保真度下降；恢复 reference conditioning 后主观改善。提醒“视频存在于工作流中”不等于进入了正确的 positive conditioning。**此问题是其他人的遮罩流程，WAR-105 的 Ref2VA 连线已有记录，不能擅自断言我们丢线。**
- https://www.reddit.com/r/comfyui/comments/1wqybjk/i_used_a_blender_mannequin_clip_to_guide_minimax/：Blender MCP 人偶 5s + 摄影机动画、人物图和环境图、H3 无 Turbo 的 20 steps，作者提供素材/Prompt/工作流链接，但未给出完整轨迹误差报告。
- https://www.reddit.com/r/comfyui/comments/1xqm7ma/3d_blockout_to_ai_video_blender_minimaxh3_ref2vid/：作者采用 Blender 预演、ComfyUI H3 每镜头分段生成、CapCut 拼接；是生产流程示范，没有双人持续轨迹控制的定量结论。

**非 H3 的工程资料：**https://github.com/dj-kim-flora/blender-previs-with-flora 、https://github.com/friscodanconia/greybox-director 、https://github.com/Pluviobyte/previsforge 、https://github.com/phantomfjh/camsketch 。项目网址均已核验，提供 playblast、相机、颜色代理、数据打包和 QC 思路；不作为 H3 效果证据，也不需要安装。

### 10.3 Eric 2026-10 与 WAR-105 对照：哪些是真的观察、哪些不是因果

| 案例 | 已有真实证据及观察 | 对当前问题的解释力 |
| --- | --- | --- |
| 2026-10 递茶 Prompt 弱/强 | /home/sean/projects/3d/docs/research/blender-h3-action-transfer-prompt-comparison-2026-10-20.md：相同人图和 Blender 视频下，两个配对 seed 的简短/强化普通递茶指令均未产生用户可见明显差异；后续明确“把杯举高”则被用户确认明显生效 | **不能说 Prompt 无用**；普通已自然完成的动作，重复写细节未必改变成片；明显可见、与基线不同的动作更容易观察 |
| 2026-10 茶杯路径文字强弱 | /home/sean/projects/3d/.production-runs/blender-h3-cup-trajectory-comparison-2026-10-20/generation-report.md：弱/强轨迹提示均没有复制 Blender 杯子悬在桌上方直至结束的奇特运动，而是正常完成递杯 | **模型可能更偏向熟悉的叙事动作，而不是硬复现异常轨迹**；但受 PDD6 预览等条件限制 |
| 2026-10 motion pattern 单条 | .production-runs/blender-h3-cup-motion-rule-single-2026-10-20/rule/prompt-en.txt；用户看过成片，觉得杯子路线“更直”，交接动作保持 | 有“某些运动规律可通过语义部分迁移”的单条正向观察；不是同期配对、没有毫米级轨迹保真证据 |
| 2026-10 r001–r007 预演镜头研究 | .production-runs/blender-to-h3-skill-trial-20261018/README.md：即使把 Video 定义为镜头结构权威，实际生成也不总保留所有镜头顺序/末镜；部分归档 workflow 采样器信息与实际执行口述冲突 | Prompt 的职责分配不是物理强锁；不应直接用此旧工作流与 2026-11 的 8step 实验做性能对比 |
| 2026-10 H01 64 条 | .production-runs/blender-h3-handoff-factorial-2026-10-19/h01-v003-eight-seed-extension/：8 seeds × 2 种参考视频 × 4 Prompt 组合，64 条生成已完成；盲审表仍未填完 | 有价值的历史实验样本库，但目前**不能据此判定某种 Prompt/代理更好** |
| WAR-105 C2 | 全身灰代理 + 3DGS 庭院与 Picture3；前段外观/镜头/前后关系较好，约 2.5s 后靠近、遮挡或超越；C2 同时改几何、动画和 Prompt | 证实“可以部分借鉴视频”，但中后段仍偏；不能单独归咎高斯或 Prompt |
| WAR-105 C9 | 恢复 C2 冻结输入，只加后程继续走的一句，后半段问题未明显改善 | **单句持续行走提示不够**，不代表全部文字修改无效 |
| WAR-105 C10 | C2 类文案加 C8 双色锥柱，无肢体动画；场景/俯视镜头有所恢复，但巨大蓝色代理残留 | 镜头/场景表现与“代理被替换掉”属于两个独立成功条件 |
| WAR-105 C11 | 从 C2 轨迹与相机复制，白地板/固定红黄柱、两张人图，移除 3DGS 与庭院 Picture3；仍有真人与灰代理同时出现、相对柱位置和方向显著偏离 | **复杂高斯场景不是唯一必要原因**。C11 同时换环境、Reference 和 Prompt，不能倒推出单项根因 |
| WAR-105 C12 | 已写候选 Prompt，但从未生成 | 只有假设，没有成片，没有性能结论 |

重要历史配置差异：2026-10 多为 PDD6 + LightVAE、1344×768、124f；WAR-105 C2–C11 主要 8-step、1024×576、141f；外部 ai-muninn 为 14-step NVFP4；Scenario 还采用 H3 Max 托管接口。任何单例好坏都不能跨条件当结论。

### 10.4 对“为何双人走路失控”的暂定解释与研究结论

**假说 H1：Prompt 身份/替换语义有缺口（可修但未证）。** C11 写了“灰代理代表某真人”，但没有像 ai-muninn 案例一样将“代理应消失、终片只有其对应真人”写成清楚的变换。新增一对一替换语义可能减少残留；即便成功，也不能证明相机与路径精确跟踪。

**假说 H2：参考输入之间互相竞争（外部有线索、本地未定因）。** 人物图可能带来自身半身取景、背景和姿态；Video 又包含灰代理、固定柱、原始环境与摄像机。LongTake 作者报告画幅不一致导致 1–2s 后构图向图片漂移。应在现有图片和 Video1 上做离线构图核查，不能仅凭其报告断定 WAR-105 是同一原因。

**假说 H3：普通 Ref2VA 对运动信息并非硬条件（最一致的跨来源线索）。** ai-muninn 保留宏观遮挡却丢掉小转身和精确距离；十月未复现杯子长时间悬停；C2/C9 后段移动偏离，C11 白地板仍偏。这些均符合“语义迁移优于逐帧复制”的可能性，但**不能推出两人持续走路在 H3 上必定做不到**。

**假说 H4：条件链、帧长、缩放、工作流不同（可排除性核查，不是现有定因）。** 要离线看真正的 RefVideo 节点连线、positive conditioning、141f 有效帧、尺寸裁剪、采样器与 LoRA；不要因为 workflow 里有 LoadVideo 就假定 H3 收到了正确的参考条件。当前 C11 已有连接与执行记录，不足以断言连接丢失。

**假说 H5：环境复杂度会放大偏差，但不是唯一原因。** C11 白地板失败不支持“只有高斯花花绿绿才造成失控”；也未证明复杂度完全无关。

**本阶段判断：** 两种简单定论均不成立——“Prompt 一定无效”和“Prompt 写好就能精确跟踪 Blender”。过去研究确实有 Prompt 对显著动作生效的正向样本，也有参考视频在简单位置与遮挡关系上生效的外部 H3 例子；控制上限、输入冲突、代理语义和采样设置尚有待排查。

### 10.5 新对话以前的交付界限

- 本对话到此完成**初轮公开证据分类、原始来源核验与 Eric 历史/当前实验差异的理论研判**；没有新的 GPU 生成，没有取得新的轨迹对照数据。
- 如果要进入下一轮，先由用户审阅本结论，离线核验人物图/Video1/Prompt 一对一绑定和有效帧/连线，然后决定唯一可检验问题；**不能直接把 C12 当作最佳 Prompt 执行**。
- 若后续授权新实验，推荐把“灰代理是否一对一转换为两名真人”“人物与固定柱的相对位置/运动方向”“摄影机”分项 QC，而非一条片整体主观好坏；不要同时改 Prompt、几何、人物图片与相机。
- LongTake 的 guide/guide+reference 和 Scenario H3 Max 属于不同技术通道；只能作为备选研究路线信息，不能在当前项目未经批准切换。
- 仍有缺口：用户口述的更早“落体/控制词”实验尚未找到确证原件；H01 的 64 条盲审未完成；外部案例未独立逐帧复现，且绝无可直接迁移到 WAR-105 的“精确遵循率”。

## 11. 本轮审阅结论与待批准的最小假说（2026-11-21，v0.4）

### 11.1 输入事实复核（新增确证，非因果解释）

- 回读 C11 的 `h3_run_C11_white_floor_spatial/execution_freeze.json` 与 `workflow_execution.json`：Node 5 `MiniMaxH3ReferenceToVideo` 实际载入两张图片（节点16/17）及 C11 的 141 帧 Video 1（节点19→20），并已将 Prompt 送入 Node 5；冻结的三份输入文件均存在且当前 SHA256 与清单一致。**没有观察到这些输入的路径或内容被悄悄替换**。这并不等于已独立验证模型对参考条件的注意力或严格追踪能力。
- 两张 C11 人物图**不是 C5 以后的干净抠图**，而是 C2 原始女图 `WAR105_S6_20261121_picture1_woman_lead.png`（SHA `0db06fb77dee17283b43addd4b1a22da179560be096d1711e2970995d3ad5957`）与原始男图 `WAR105_S6_20261121_picture2_man_follow.png`（SHA `d9ea2cfa7691f3c0352555e5635c8963e49031271a7bfa6787a4efb0d151d6e8`）；其室内背景在 WAR-105 C4 预检中已记录。因此 **C11 排除了 3DGS/庭院 Picture3，但没有排除人物图片的室内背景及构图干扰**。此点是输入事实，不代表它造成了人物路径失控。
- C11 既有文字用 `represents` 建立人物与灰代理的身份对应，**未明确最终只有两名真人、代理需一对一转为真人**。C12 是同时改动多处章节的整体改写，不能用于逐句归因。
- 官方 [MiniMax Ref2VA 指南](https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md)明确区分 Subject（人物/动作来源）与 Video（整体时序/摄影），不承诺逐帧轨迹硬控制；[ai-muninn H3 本地双人白模](https://ai-muninn.com/en/blog/blender-blocking-h3-ref2va-rtx5090)展示写清一对一替换可获得宏观遮挡，但精细距离、转身仍有偏差。两者与本案版本/样本不同，不能单独构成因果证明。

### 11.2 优先级：分开回答“代理留下”和“路线失控”

| 问题 | 当前最符合证据的解释 | 排除状态 |
| --- | --- | --- |
| 真人与灰代理同时出现 | Prompt 未明确“对应代理即最终真人”的语义缺口；视频中的代理本体也可能被当成需要保留的可见对象 | **优先可检验**，非已证因果 |
| 前后顺序、路线在中后段偏离 | 普通 Ref2VA 的运动条件较弱，外加可能存在 Picture/Video 构图冲突、投影重叠、动作自然化偏置 | 多因素未分离，**不能直接判模型绝对做不到** |
| 场景/镜头偏移 | 人物图的原始室内背景未从 C11 移除；弱镜头参考不等于硬路径；C11 还改变了场景 | 输入污染待测，非独立结论 |
| Workflow/采样遗漏 | 本轮核实 C11 真实文件 SHA、Node5 输入路径与 141f；暂未发现引用文件错配 | 非完全验证：可继续静态审查 conditioning/裁剪，不需 GPU |

### 11.3 推荐验证顺序（截至本轮均未执行）

1. **P0 纯离线：**核对 C11 Node 5 下游 positive conditioning、Video1 的有效帧与比例/裁剪；逐帧观察 Blender 的两名代理相对红黄柱的投影是否存在遮挡或前后判别歧义；单独记录两张人物图的取景与室内背景。所有步骤不修改冻结源。
2. **若另行授权最多一条 H3：**保持 C11 两图、Video1、工作流、seed、141f、8step 完全不变。只在 C11 `summary` 末尾**追加一条正向、可审阅的“exactly two real people / each stand-in becomes the corresponding person”语义**，其他字词不动，作为候选 C12a；不在同一次试验中同时修改方向、固定柱、相机、六段格式或图像。原 C12 保持未执行。
3. **分项 QC：**全程是否恰好两名真人、灰代理是否残留；0/约1/2.5/4/末尾秒的角色顺序、相对红黄柱归一化位置及遮挡、持续走路、摄影机视角分别记录。用真实 SaveVideo，而不是 Blender LoadVideo 或只看三个截帧。
4. **停止条件：**若代理依旧残留，停止继续改写同类语义句，回到条件/参考造型研究；若代理消失但路径仍偏离，视为“身份替换通过、运动条件未通过”，转而评审参考视频轨迹可读性或更强 Guide 类条件（需另立授权），不靠无穷 Prompt 重抽；若本次通过，也只能证明一个 seed 的结果，不推断稳定可靠。

**执行边界：**本轮仅研究、记录与 Linear 维护，没有调用 GPU、ComfyUI 推理、重制 Blender 视频或修改任何冻结输入；下一次生成必须等用户明确批准。

## 12. 官方六段式 Prompt 实测（2026-11-21，v0.5）

**授权及边界。** 用户在本对话明确授权直接进行一次 H3 生成、不需要 Prompt 审阅。本次在 `docs/validation/WAR-108/run_official_six_part_20261121/` 创建独立输出，保留 WAR-105 C11 及未执行的旧 C12 冻结文件，未重制人物图或 Blender 视频，未改 ComfyUI 生产工作流。

### 12.1 方案及输入

- 官方规范：https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md 。采用六段顺序 `subject_definitions / summary / retention_analysis / detailed_description / overall_soundscape / non_diegetic_music`，在 retention_analysis 采用 `attribute_transfer / fully_preserved / partially_preserved` 固定关系标记。
- 任务类型是 `[reference generation]`：视频作为两个人形代理的动作及位置、时序和摄影参考，并非在像素层对原视频直接编辑。人物分别来自 `<Picture 1>`、`<Picture 2>` 的外观；灰色代理提供各自运动；红黄柱提供空间参照。摄影保持用户此前指定的弱参考。
- 复制 C11 工作流，仅更换 Node5 Prompt 和 Node15 独立输出前缀；seed `34001`、8 steps、141f、24fps、1024×576 及两图片一视频参考均不变。完整 Prompt 在 `run_official_six_part_20261121/prompt.txt`；工作流及输入证据在同目录 `workflow_execution.json`、`execution_freeze.json`、`request.json`。输入三件文件 SHA 与 C11 `execution_freeze.json` 全部一致，人物图片依旧带室内背景。

### 12.2 确认执行

- 唯一 ComfyUI Prompt ID：`54ea5191-03b7-4942-8a9f-487679372051`；`history.json` 显示 success，SaveVideo Node15 正常输出；执行后 ComfyUI 队列为零，独立 Hive GPU 租约已释放。
- 真成片：`/home/sean/projects/ComfyUI/output/WAR-108/official-six-part/C12_official_six_part_seed34001_00001_.mp4`，SHA256 `bc5a4f42910c81cd3a012c77a63d134bc0a5b91caefead2371774be5b345438e`。ffprobe：1024×576、24 fps、141 帧、5.875 秒。运行用时约 298.6 秒。
- 同步对照视频：`/home/sean/projects/ComfyUI/output/WAR-108/official-six-part/C12_official_vs_Blender.mp4`，SHA256 `615b0d3fd3c6c560eaa195eccb0c6643ae7a409e74c42cc9e69a8c411e5c1156`，左侧 Blender，右侧 H3；本机已验证 HTTP 200 video/mp4，直达 http://127.0.0.1:8188/view?filename=C12_official_vs_Blender.mp4&subfolder=WAR-108%2Fofficial-six-part&type=output 。资料目录含抽帧对照图、日志及冻结清单。上述 localhost 仅为 Eric 本地服务入口。

### 12.3 初步视觉研判（抽样帧，不等于全帧验收）

1. **代理一对一替换显著改善**：C11 旧片两名真人之外仍有灰模；新版在 0–5 秒抽样帧可见两名真人、未见额外灰模。
2. **行进方向显著改善**：C11 旧片人物面向镜头走，新片人物背向镜头、朝场景远处行走；保留白色地板、左侧红柱、右侧黄柱及整体高位画面。
3. **屏幕空间与参考视频更接近**：白模与成片并排抽样中，角色大体位于左后/右前两个轨迹附近，红黄柱空间关系得到保留。**尚未计算每帧脚点误差**，不可声明精确路径跟随。
4. **角色前后语义有待核实**：画面里蓝衣男主要在左侧较远处，绿衣女在右侧较近处，与白模抽帧屏幕分布接近，但未直接证明符合文字中的女前男后。必须回读原 Blender Root/Camera 与朝向，区分沿世界路线领先、相机远近和代理高矮三个概念。
5. **单次结果不能代表稳定率**。输入、采样器不变时，完整 Prompt 改写与输出改善相关；无法据此归因某句、某 marker，也不能排除普通 Ref2VA 的精细运动控制边界。

**下一步建议：** 用户先观看 Blender/H3 同步视频；如仍有顺序或轨迹偏差，优先离线核查冻结 Blender 两人 Root 与镜头投影、辨认运动方向，再决定是否有必要下一次 H3。没有授权第二条生成。

## 13. G1｜按成功六段式复跑 3DGS 高斯庭院并建立独立画布（2026-11-21，v0.6）

**用户决策与授权：**用户确认 §12 白地板 H3 结果“非常好，这就是我们想要的”，随后明确要求按同样方式使用此前高斯庭院渲染参考再生成一条，并将参考与结果放到一个新的 Canvas Lab 画布。本节为新一轮独立授权；未自动追加其他 H3 生成，也未修改旧 C2/C11 或既有 Prompt、图片、视频。

### 13.1 输入与方案

- **底本**：WAR-105 S6-C2 的真实庭院 3DGS Blender 预演，`/home/sean/projects/ComfyUI/input/WAR105_S6_C2_video1_neutral_141f_24fps.mp4`，SHA256 `4ae444886c9d8c36e23bebb56c5ef6cb2e5d76739c4d77ff3a6b41cc96a21dc5`。
- Picture1 绿衣女 `0db06fb77dee17283b43addd4b1a22da179560be096d1711e2970995d3ad5957`；Picture2 蓝衣男 `d9ea2cfa7691f3c0352555e5635c8963e49031271a7bfa6787a4efb0d151d6e8`；Picture3 无人物庭院 `71c80efaf9737115dfea9af6572d2b1b78c0d5ac7ce717b8867ddbe6fca195c6`。均与 C2 冻结清单一致。
- **Prompt**：使用 §12 成功经验，完整六段式的 `[reference generation]`、主体外观与各自灰模运动一对一关系、`attribute_transfer/partially_preserved` 关系标记、完整开中末运动描述，且场景外观主要来自 Picture3；镜头仍为 Video1 弱参考。正文在 `run_gaussian_official_six_part_20261121/prompt.txt`，本轮没有使用 Add Guide。
- **工作流**：克隆 WAR-105 C2 `h3_run_C2/workflow.json`，只更改 Node5 Prompt 和 Node15 新输出路径；两个人物图、庭院图、141f Video1 的文件名与 SHA 不变。1024×576、24fps、141f、8 steps、seed 34001。已冻结 `execution_freeze.json`、`workflow_execution.json`、`request.json` 与其它运行记录。

### 13.2 GPU 运行与成片证据

- 单次真实 ComfyUI Prompt ID：`c35e6364-2e5c-4884-9488-3fea755d7448`；`history.json` 为 success，SaveVideo 节点 15 真输出。独立 Hive gpu:0 租约已获取、续期且在运行终态后释放；提交后 ComfyUI 队列已回零。
- **H3 新片**：`/home/sean/projects/ComfyUI/output/WAR-108/gaussian-official-six-part/G1_gaussian_official_seed34001_00001_.mp4`，SHA256 `69a9f9505a6b6e4c37ed4950b2a915b914f1a1cf6b87a69ea19cdaec2de3a189`；ffprobe 1024×576、24fps、141f、5.875秒。
- **同步对照视频**：`/home/sean/projects/ComfyUI/output/WAR-108/gaussian-official-six-part/G1_gaussian_vs_Blender.mp4`（左 Blender、右 H3），SHA256 `7b95668c0f5a9c38559c881847ddc948af18e4032020ff7809278c7c3471392d`。运行证据与抽帧图片、画布回读 receipt 存在 `docs/validation/WAR-108/run_gaussian_official_six_part_20261121/`，所有原片留存于 ComfyUI input/output 并保持不动。

### 13.3 抽样观察及限制

- **两名真人替换可见成功**：0–5 秒的抽样图中两人均以真人外观出现，灰色代理未见残留；没有证据称所有 141 帧已人工逐帧验收。
- **高斯场景及方向保留**：桥、石板路、粉色花木、竹篱笆等空间结构基本维持，整体仍是高位单镜头，两人向画面远处行进。和 C2 老版相比，不再把重点局限于人物外貌，而是有明显的一对一视频空间参考表现。
- **两条屏幕轨迹大体接近**：在对照抽样时点，真人与左右两条灰模轨迹相对路径和植被位置的关联基本一致，前后遮挡和人物间距也有近似表现；但**尚未量化脚点像素误差**，不能称逐帧精确锁定，更不能凭单 seed 声明可靠成功率。
- **角色领先关系待独立确认**：新片常见蓝衣男位于左侧偏远、绿衣女位于右侧偏近，这接近灰模的画面分布，但和文字“女性领先、男性跟随”的世界路径定义未做 Root/Camera 几何核对。须将屏幕前后与沿路径真实领先分开判断。

### 13.4 新画布

- 用户要求**新建独立项目**，已由现有 Canvas Agent `site_navigate('/canvas?mode=new')` 在 Eric 当前连接的用户浏览器新建，实际项目 ID `xLMUasAgHWezkFDYIm0_2`，界面名称“无限画布 4”；入口 `http://canvas.localhost/canvas/xLMUasAgHWezkFDYIm0_2`。
- 使用正式 Canvas Agent `canvas_apply_ops` 发布，并回读确认 `projectId` 一致，**10 个节点**：白地板标题与三个视频（Blender / 新 H3 / 同步对照），高斯庭院标题与三个视频（Blender / 新 H3 / 同步对照），另加旧 C2 真成片及 Picture3 庭院原图。正式内容是本机视频缩略编码供画布播放，metadata 保留真实原片 SHA；`canvas_white_receipt.json`、`canvas_gaussian_receipt.json`、`canvas_old_c2_receipt.json`、`canvas_picture3_receipt.json` 可回读。
- Web/Canvas Agent/Gateway 三项基础服务均 active，ComfyUI 已无运行或待运行任务；没有为了发布重启服务，也没有操作旧画布节点。

**后续：** 用户直接在独立画布观看两组可播放完整视频。若要对高斯版按成功标准进行“路线完整度”最终验收，建议先离线核对 Blender Root/Camera 每帧脚点投影和各自人物角色路线，必要时再讨论授权下一条视频；本轮没有获得自动批量生成授权。

## 14. 用户双样本视觉验收及下一阶段验证建议（2026-11-21，v0.7）

### 14.1 已得到的用户确认

- 用户已经完整观看 WAR-108 白地板 C12-official：反馈“效果非常好，这个就是我们想要的”；随后要求复用成功六段式方法制作高斯庭院版。
- 本轮又对高斯庭院 G1 完整成片作出明确视觉反馈：“高斯版的结果非常的好，就是我所希望的。”
- 因此标记 **TWO_SAMPLES_USER_VISUALLY_ACCEPTED / REUSABLE_BASELINE_CANDIDATE**，不是机器自动评分，也不等于逐帧 Root 路径、演员身份领先关系、摄影机轨迹或跨 seed 成功率全部验证。
- 新独立画布 `http://canvas.localhost/canvas/xLMUasAgHWezkFDYIm0_2` 当前包含白地板三条可播视频、高斯庭院三条可播视频、历史 C2、庭院 Picture3、两个分区说明（10节点）；正式 API 回读已通过。现不需要重复生成相同条件。

### 14.2 已验证的成功组合（候选 Golden Baseline）

1. **六段式 Prompt 是作为整体成功的**：`subject_definitions → summary → retention_analysis → detailed_description → overall_soundscape → non_diegetic_music`；强调 `[reference generation]`，按主体分配参考来源，并用 `attribute_transfer`、`partially_preserved` 等关系明确保留/转移职责。不能单独归因某个标签。
2. **一对一演员代理映射**：Picture1/2 给女/男人物外观，Video1 中各自灰色简模给屏幕位置、面向和运动时间轴；连续 Shot 中两人各占其对应代理，不让灰模作为第三、第四名角色。
3. **环境/摄像机引用解耦**：白地板用视频内固定柱作视觉锚；高斯庭院 Picture3 负责场景外观而 Video1 指导动态空间，摄影为弱参考。两种场景都被用户视觉认可。
4. **固定运行参数**：H3 Ref2VA / 8 steps / seed 34001 / 141 帧 / 24fps / 1024×576 / 一条连续镜头。源视频和两张含历史背景的人物图未重制。新旧素材、Prompt、workflow、ComfyUI history、SHA、对照视频分别冻结于 §12/§13 的目录和输出路径。
5. **观察到的进步**：相比 C11 的灰代理残留和真人朝镜头走，两条新实验的抽帧无灰代理残留，人物向场景深处连续行进，整体场景与镜头和代理屏幕轨迹相近；用户已认可最终视觉效果。
6. **尚未证明**：六段式是不是唯一改善因素、人物相对轨迹误差、世界坐标前后关系、镜头 FOV/精确位姿、跨 seed 统计稳定性、在真实人际接触/复杂动作下的泛化能力。

### 14.3 推荐的分阶段验证顺序（只提案，不运行）

**P0：离线冻结成功方法（CPU/Markdown；无需 GPU）。** 保存“Golden Prompt”原文、人物代理角色映射、Picture/Video 输入职责、模型和帧数参数及原始 SHA；定义双人路线检查指标：各自主轨迹/朝向、转弯时点、距离变化、对固定景物相对位移、灰模残留、自然步态、镜头一致性。原片一律不覆盖；不为了归因而重做这两个被认可的样本。

**P1：优先一条“转弯+两人错位”新 Blocking（1 条 H3，需另授权）。** 仍保持双人、现成庭院/简单场景、摄影机连续镜头与当前成功六段式格式；由 Blender 新建有清晰节点的路径：前行→可见转弯→两人距离/相对位置改变，不首先增加新人物、复杂场景或镜头切换。主要问题：H3 能否继续遵守两个各自不同的运动轨迹，而不是只复制“朝前走”的整体印象。判断以首中末位置、拐点时刻、转向方向、是否交换轨迹/停走、景物相对方位为主。出现身份错置、额外灰模或拐点完全丢失时暂停同类文本堆叠，回到代理标识和参考视频可读性分析。

**P2：稳定性验证（先选一条已认可的配置，改变 seed 再做一次；需另授权）。** 观察参考路径、身份、场景和自然动作是否跨 seed 仍可复现。一个额外 seed 只能是探索性复核，不能声称获得成功概率。

**P3：摄影机与角色控制边界（按条件分离；需另授权）。** 用同一已知路线分别验证明显侧移或改变角度的摄影机、角色相向/交叉、两人递物或接触、双人转成多人；复杂度逐级增加，不把镜头切换、接触、多人和大场景一口气混进首轮。若目标转向强路径/精确镜头控制，再评估专门 Guide/视频编辑条件，而不把普通 Ref2VA 弱参考误称为逐帧硬约束。

**阶段决策：** 本轮**研究归因及成功基线阶段可收口**，不继续 C11/C12 的旧 Prompt 微调；如果用户希望暂时进入创作使用，可以先按 Golden Baseline 做已有类型的镜头。是否开启“复杂 Blocking 能力边界”新阶段/独立 Issue，由用户后续确定。未经新授权不产生额外 GPU/H3 任务。

## 15. 下一阶段调整：3DGS 场景瑕疵修复与环境生命感（2026-11-21，v0.8；方案阶段）

### 15.1 用户明确调整目标（覆盖 §14.3 原先建议的实施优先级）

用户确认白地板 C12-official 与高斯庭院 G1 均达到预期，**现阶段暂缓复杂运镜与复杂人物路径的测试**，先考察 H3 Ref2VA 的两个独立能力：

1. **Scene Restoration / 场景视觉修复**：把原 3D Gaussian Splatting（3DGS）渲染视频作为可理解的场景参考，而不是所有像素必须照搬。保留庭院空间布局、桥、石板路、竹篱、树木、花丛和演员移动关系，尝试让 H3 将白洞、浮点噪声、破碎边缘、模糊/贴片纹理与不自然材质过渡恢复为连贯、可信、专业的真实画面。原始高斯几何本身不会因为 H3 生成而被修复；这里测试的是**最终视频的视觉补全/重建**。
2. **Environmental Motion / 环境动态**：让画面中**已经存在**的树枝、树叶、地表草木等有轻微、自然、时间连续的风致运动。若原画面可明确识别有溪流/水面，则可测试流动与反射；**无证据的水面不得凭空创造**。环境变化应服务于画面真实感，不改变场景空间、人物行动路线或镜头。

这不是新增 Blender 动作/摄影机研究，也不是重新设计 WAR-105 的 3DGS Mesh 场景；优先使用现有 G1 冻结素材与已被用户认可的 H3 六段式。

### 15.2 技术语义与风险

官方 Ref2VA Prompt 规范允许将视频/图片明确分配为参考生成的镜头、场景与主体来源，`retention_analysis` 记录哪些内容保留、部分保留或转移。可沿用 G1 的 `[reference generation]` 和 `<Subject 3>: partially_preserved`，使背景空间布局保留、物体外观可被重建、环境细节可做指定变化；**这属于可验证的 Prompt 策略而非可靠的去噪/三维补洞算子**。官方文档：https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md 。

需要明确区分：
- 视觉修复 ≠ 几何修复：H3 只生成新像素，不能为源 3DGS 创建真实 Mesh、遮挡真值或修正 Blender PLY。
- 视觉补全可能是“重新想象”而不是真实恢复：有些破洞/遮挡区域缺乏信息，模型可能补错景物、移动桥和石板位置、发明枝叶、造成跨帧纹理游动。
- 植物细微运动可能有时间闪烁、漂浮、形状变形；水面区域若不存在则只能保留静态环境，不额外创造“溪水”。
- Picture 3 庭院 cleanplate 与 Video 1 都来自历史场景，可能同时含原始 GS 缺陷，不能假设只靠改变 Prompt 必然修复。若纯 Prompt 不充分，下一阶段再考虑清理背景参考图或独立视觉修复流程，绝不修改 G1 冻结输入。

### 15.3 推荐测试顺序（待下一对话授权，**本轮未运行 GPU**）

**R0｜CPU 离线定义问题点（无生成）：** 对 G1 的输入 Video1、Picture3 和用户已认可的 H3 成片选取约 0/中/末段抽帧，按缺陷类型标注可观察区域，区别真实庭院布局、确实存在的水/植物、Gaussian 白洞、噪点、破损边缘、静态植被。画布和原视频继续保留原状。

**R1｜优先“修复背景、不加动态”一条 H3：** 以 G1 完整 Prompt 和三张 Picture + Video1、Seed 34001、141f/24fps、8 steps、1024×576、摄影/双人路线为固定基线，只改与环境有关的六段式段落：`<Subject 3>`、`retention_analysis` 的场景参考职责、`detailed_description` 的专业化外观重建；用正向措辞强调“相同庭院的可信真实表面与连续植被，补足遮挡缺失处，石桥/石板路/竹篱等位置不变，时序稳定，没有新的建筑/路径/人物”。本轮**不加入树叶风、水流等环境运动**。并排审阅 G1 与 R1：瑕疵是否减少，庭院结构是否漂移，人物路径/比例/镜头是否被扰乱，背景细节是否随帧闪烁。若风格改善伴随大量场景重造或人物控制退化，标为不通过。

**R2｜仅在 R1 被接受后，增加环境自然动态的一条 H3：** 保持 R1 的空间/修复目标与已有角色/镜头参考不变，增加“gentle breeze softly moves visible branches, leaves, grasses, and flowers; motion remains subtle and temporally coherent”。**仅当 R0 证据确认画面中原有可见溪水/水面**，添加自然流动、反射/细微波纹；不存在则跳过水。视频对比 R1/R2，重点看动植物真实节奏、连续性、静物固定、角色/路径/摄影保持。

**停止与分叉：** 若 R1 已修复效果足够，直接归档为可复用的“GS Background Restoration”六段式场景模板。若 R1 失败，不直接叠加 R2 的动态，先分析 Picture3 与 Video1 的双重 GS 瑕疵输入责任，考虑只改变背景参考图的条件实验。若 R2 动态引发场景扭曲，则保持 R1 作为最佳输出，推迟更复杂动画。暂不做复杂人物路径、交互、多机位、换 seed 大规模抽卡。

### 15.4 建议审阅指标和任务边界

- **Restoration**：白洞/浮点/破损数量变化，桥、石板、花丛、竹篱位置与身份保持，纹理跨帧稳定，环境光/材质的真实感。
- **Environmental motion**：可见枝叶、草木在帧间小幅移动且连续，地面/桥/建筑和镜头不发生无关运动；水仅在原场景有水时测试。
- **Actor/camera regression**：确保两位真人身份、一对一代理位移、角色相对顺序/大致运动方向和相机构图不明显回退。
- **证据**：新独立输出目录、Prompt diff、SHA、ComfyUI SaveVideo/history、Hive 租约与完整同步对照，在现有 WAR-108 新画布单独追加审片区；不覆盖已获用户认可的两段成片。
- **授权**：截至本节只是研究计划/任务目标调整，**尚未申请或执行 R1/R2 GPU 生成**。每条新 H3 需得到当次明确授权。

**当前决策：** 保持 WAR-108 为主任务，不为紧邻的 H3 Ref2VA 场景 Prompt 验证重复新开 Issue。建议当前对话先更新权威 Markdown 和 Linear，再在新对话从 §15 的 R0→R1 开始，按结果决定 R2。原 §14.3 的转弯/摄影机/复杂 Blocking 测试改为**后续阶段候选**，不再是近期首选。

## 16. G2/G3/G4 Prompt 研究与实验推荐（2026-11-21，v0.9；仅方案，未授权 GPU）

### 16.1 基线与官方规范复核
- 当前权威版本为 v0.8/Git `5b22058`，用户提示所附 v0.7 是先前版本。G1 的原始 Prompt：`run_gaussian_official_six_part_20261121/prompt.txt`，读取时 SHA256 `9f3861abe06a6749eefb7e0dce95e96cd2b18b161ebd9bcb297449c3c9b635be`，不得改动。C12/G1 视频和工作流均不得覆盖。
- 官方：https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md 。官方六节次序不变。官方 `fully_preserved` 表示**已定义引用职责**整体保留，并非像素锁；`partially_preserved` 表示引用中允许明确的变化；`attribute_transfer` 用于人物特征迁移；`weak_reference` 表示广义相似。当前 G1 的 <Subject 3> 使用 `partially_preserved` 合理，不要机械改成整座庭院 `fully_preserved`。
- G1 已明确 Picture 1/2→演员外观、Video 1 两个代理→演员空间/时间、Picture 3→庭院外观、Video 1→弱摄影参考；尚未指定 GS 伪影可重建，也未指定环境风动。应沿用这套已经成功的职责，不改动作/相机/音频。
- 如果强调强保留的项目，只在 `partially_preserved` 同一行内写具体的稳定结构锚点（桥、路径、篱笆、植被分布及其遮挡关系）；许可变化是材质完整性、局部纹理、叶片视觉自然化。不要为 `<Subject 3>` 拆成互相冲突的两个关系标记。

### 16.2 最小候选语义（以下是新增/替换句候选，不是独立完整 Prompt）
**G2 / R1：仅修复（优先）**
- Subject 3 定义补充：`The courtyard's spatial layout and recognizable landmarks are defined by <Video 1>; <Picture 3> guides the intended natural appearance, while imperfect rendered surfaces may be reconstructed as coherent live-action materials.`
- Summary 在原有演员/路线/弱镜头语义后补一句：`Render this same garden as a natural, visually complete live-action environment, preserving the placement and relationships of its existing landmarks.`
- Subject 3 retention 替换建议：`<Subject 3> (visible in [Shot 1] throughout): partially_preserved - Preserve the existing stone path, arched bridge, bamboo fence, shaped trees, flowering shrubs, their relative locations, scale, occlusions, and the walkable route seen in <Video 1>. Reconstruct imperfect Gaussian-rendered surfaces into coherent natural stone, foliage, soil, and wood materials, using <Picture 3> for the garden's identity, colors, and atmosphere.`
- Detailed description 可在原场景导入段追加：`The garden looks like a continuous real outdoor location: stone surfaces have physically plausible texture and edges, leaves and flowers form coherent natural clusters, and partially incomplete background surfaces are filled consistently with the existing courtyard. As the shot progresses, the same bridge, path stones, fence, plants, and their relative placements remain visually recognizable and temporally stable.`
- 不加入任何 breeze、流水或额外镜头运动。保留原六节及原演员位置/行走文字的原文作为其余部分。

**G3 / 纯动态诊断候选（不作为默认第二次真生成）**
- 从冻结 G1 直接增加有限的风动语义，不添加修复语义，用于严格单变量识别环境动态能力。示例：`A gentle breeze moves the existing leaves, bamboo foliage, flower stems, and small grasses with subtle, continuous, locally coherent motion while the rooted plants and fixed courtyard landmarks retain their locations.`
- G3 可以区分「风是否由 Prompt 引入」，但如果 G2 成功，为减少 GPU 成本可以先跳过单独 G3，用 G4 直接测试组合。此时 G4 相对 G2 是“新增风动”的单变量，不可对 G3 的独立效果作结论。

**G4 / R2：G2 成功后组合**
- 以 G2 Prompt 完整原文为基线，只在场景环境描述增加：`A light, intermittent breeze gives the existing tree branches, bamboo leaves, blossoms, and low grasses subtle, organic movement. The motion stays anchored to the same plants and flows smoothly through time as the two people walk along their reference paths.`
- 水流必须在 R0 画面证据确认有水面后才加入。否则水相关短语不出现；不能假设桥下必有河流或溪水。

### 16.3 推荐运行顺序与判定
1. **R0 / CPU**：用 Video1、Picture3、G1 的 0/中/末段同位置抽帧建立缺陷/稳定地标 ROI 清单。分别标 GS 白洞、漂浮点、轮廓破碎、模糊材质、真实可见植被和水体；标注“输入缺陷是否已经被 G1 自发改善”，避免没有基线的主观评价。检查水体实际可见性。
2. **G2 / R1**：仅 Prompt 的场景修复语义变化，冻结 G1 三张 Picture、Video1、模型、seed=34001、8 steps、141 帧、24fps、1024×576、所有人物/摄影语义及 workflow 其他参数；新输出目录保存完整 Prompt/diff/history/SHA/耗时。检查瑕疵减少与布局失真是否同时发生。用户审阅通过才进入 G4。
3. **G4 / R2**：以通过的 G2 为基线，只加现有植被的轻微自然风动；观察 0/中/末及连续播放的植被真实性、时序连贯、固定结构稳定和演员路线保持。水面未确认则不测试。
4. **G3（可选）**：仅在 G2 未通过、需要独立回答“纯 Prompt 微风能否生效”，或 G4 失败需要进一步区分修复+动态耦合问题时执行。G3 与 G1 比是纯动态对照，不拿来替代成功 G2 的组合对照。

**审阅维度（人工分项，记证据 ROI、等级和时间）：**
- 背景：高斯破洞/浮点/破边在相同 ROI 的明显减少或保留；是否补出不属于同一庭院的大物体；路径、桥、竹篱的屏幕位置与拓扑一致；细节是否跨帧闪烁/纹理游动。
- 动态：至少识别 2 个画面已有植被 ROI；枝叶细小且连续风动，根/主干固定；石桥/石板/地面不随风扭曲。水仅在确定存在时评估。
- 基线回退：两名真人、身份服装、人数、各自运动方向/大体屏幕轨迹/相互遮挡、相机构图不明显回退，不能把照片级美化代替角色/结构一致性。
- 区分 **可改善的像素观感**（纹理衔接、局部边缘、少量小空洞、植被细节）与 **上游必须处理**（大面积缺失的几何/新视角遮挡、错误物体布局、严重视差/深度漂移、持续显露的错误遮挡关系）；H3 不会修复源 3DGS 几何。
- 若 G2 的改善伴随桥/道路/围栏重排或演员路线回退，停止 G4，先报告 G2 失败和 Picture3/Video1 双源缺陷风险；若 G4 导致明显形变，则回退到 G2 成果。**官方格式不保证物理或逐帧执行精度，所有效果结论等待真实审片。**

**本轮边界：**仅研究并写方案；不运行 ComfyUI、H3/GPU，不创建/修改冻结的 G1/C12 媒体、工作流、Prompt，不发布新的实验成片到画布。新生成必须另获用户明确授权；在现有 WAR-108 画布独立区追加对照，不覆盖旧节点。

## 17. G2｜通用背景再诠释真生成（2026-11-21，v1.0；待用户视觉验收）

- **授权与边界**：用户于本对话明确“好的，开始吧”，授权 G2 单条 H3。检验是否可用**无需逐物体诊断**的通用场景再诠释语言改善同一庭院的真实感；暂不做风动 G3/G4。绝不覆盖已认可的 G1/C12。
- **严格 Prompt 最小差异**：直接复制冻结 G1 Prompt，**仅替换** `retention_analysis` 中 `<Subject 3> ... partially_preserved` 的一行。新语义：`Use the environment and background from <Picture 3> and <Video 1> as references for the same location. Preserve the recognizable scene, its major landmarks, and its spatial relationships, while naturally reinterpreting and completing its visual appearance as a coherent, realistic live-action environment.` 其他五个段落、演员/路线、摄像机弱参考、声音保持 G1 原文。该实验**没有**加入逐物体缺陷描述或环境风动。
- **输入与模型冻结**：G1/C2 三张 Picture、一条 Blender Video1、seed=34001、8 steps、141 帧、24fps、1024×576、各工作流节点与 G1 一致。仅变化 Node5 Prompt、Node15 唯一输出前缀。G1 Prompt SHA256 `9f3861abe06a6749eefb7e0dce95e96cd2b18b161ebd9bcb297449c3c9b635be`，G2 Prompt SHA256 `8a0b74142a6f1098aa6d3fd03736b32a9cac8acfc6f1b182eb79537e719d9b00`。
- **运行事实**：Hive preflight eligible/idle，独立真实 gpu:0 租约已获取；ComfyUI `prompt_id=a3c66aa3-a022-4d98-b49c-da2c90ac5487`，22:50:41 单次提交，22:55:41 History Success、SaveVideo 输出；记录耗时 299.6 秒。队列归零、租约已释放。
- **视频证据**：`/home/sean/projects/ComfyUI/output/WAR-108/G2-generic-reinterpretation/G2_generic_seed34001_00001_.mp4`；G2 SHA256 `df1e1398350affd26207c4ae556883e288df5f81688cee55b17b77fae4f6bca3`。G1 SHA256 `69a9f9505a6b6e4c37ed4950b2a915b914f1a1cf6b87a69ea19cdaec2de3a189` 未修改。
- **保存目录**：`docs/validation/WAR-108/run_G2_generic_reinterpretation_20261121/` 包含完整 G2 Prompt、G1→G2 diff、原生 Workflow、request、before-submit、history、outcome、Hive lease receipt、日志、逐视频接触表及 `G1_vs_G2_comparison.mp4`。比对视频 SHA256 `3d023e14f88a648dfb56290e4e9ca0302ef1f80d7865b6afb86a1242179402c7`。
- **Canvas**：`http://canvas.localhost/canvas/xLMUasAgHWezkFDYIm0_2` 已在独立 G2 区追加标题、G1 原片、G2 成片、同步并排对照共 4 个节点；回读 PASS（10→14），原节点不动。
- **结论状态**：**已完成一次受控生成，不等于修复成功。** 尚未获得用户对 G2 的正式视觉验收；应重点审阅石路、桥、竹篱、植物与背景是否更完整，布局、演员路线、构图是否退化，以及连续帧是否稳定。**G3/G4 未运行**，后续只在用户审阅结果后决定。

### 17.1 G2 用户视觉审阅（2026-11-21）
- **用户直接观察**："至少我看到视觉上有问题的部分它都没有修，实际上两个看起来没有区别。"（G1/G2 并排审阅后）。
- **结论**：G2 通用场景再诠释 Prompt **未观察到可辨认的瑕疵修复收益，按本轮视觉修复目标未通过验收**。这是针对 G2 这次输入/Seed/Prompt 的实测反馈，不代表 H3 无法通过更具体的指令修复，也不代表其它种类场景无效。未逐 ROI 定量或全帧确认，故不声称像素完全一致。
- **执行决策**：暂停沿 G2 Prompt 继续叠加 G4 风动，也不重复跑仅替换同义形容词的 GPU 实验。保留 G1/G2 冻结证据。下一步先离线核实用户指出的具体瑕疵与其是否出现在 Picture3 / Video1 中，再准备 **G2b：极少量、明确可视对象和修复目标的局部语义**，与 G1 固定输入对照；必要时判断应由上游 3DGS / Blender 修复。任何新 H3 生成仍需用户单独授权。

## 18. 在线检索：背景弱参考与视觉重生成方案（2026-11-21；只研究，未运行 GPU）

### 18.1 对 G2 的归因限制
G2 真正只将 `retention_analysis` 的 Subject 3 改成「naturally reinterpreting and completing」，但 `subject_definitions` 仍把 Picture3 的高斯图像作为 realistic surfaces、vegetation、visual appearance 来源，`detailed_description` 仍强调 exact/same garden、具体石桥/花木/围栏；这可能让模型继续强烈依赖输入高斯外观。G2 未见改善只能否定这一条单句策略，**并未充分测试一致的「背景弱参考、重生成外观」语义组合**。这个机制是待检验假说，不是 H3 内部权重已知事实。

### 18.2 官方依据
MiniMax 官方 Ref2VA 六段式：https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md
- `weak_reference` 意为只保留 broad similarity in style/category/composition/atmosphere；`partially_preserved` 是部分特征改变。
- `[reference generation]` 适用于参考图/视频作为人物、场景、动作、镜头生成指导，而非直接像素编辑。
- 同一引用 Label 在所有六段中语义应一致。官方 marker **不是可测的图像条件强度滑块**，弱参考也可能损失空间忠实度。

### 18.3 外部技术参考与边界
- NVIDIA GenAI Creator Toolkit 07 Playblast to Video: https://github.com/NVIDIA/NVIDIA-GenAI-Creator-Toolkit/blob/main/workflows/07-video-to-video/README.md ；3D render→Depth+Canny→独立 Style Image→Wan2.2 Vid2Vid，分离结构和外观；官方全量环境推荐 32/48GB 以上 VRAM，不应直接假定 4090 可在当前环境高效复现。
- Wan VACE 文档：https://huggingface.co/docs/diffusers/api/pipelines/wan ；支持 depth/pose/sketch 等 control-to-video 与 inpainting、video-to-video；属于替代路线，不代表 MiniMax H3 同样支持这些精细条件。
- 3DGS 专项：ArtifactWorld https://fyting.github.io/ArtifactWorld/ ；GSFixer https://proceedings.mlr.press/v306/yin26m.html ；研究使用空间/视频扩散先验修复 Gaussian 缺陷，说明无像素标注的可扩展修复方向存在，但与当前 H3 Prompt-only 能力不同。
- 结构与外观控制的研究：https://openaccess.thecvf.com/content/ICCV2023/papers/Esser_Structure_and_Content-Guided_Video_Synthesis_with_Diffusion_Models_ICCV_2023_paper.pdf 。结构约束强弱与外观重绘存在权衡；不能假定「弱化背景」无成本。

### 18.4 建议下一候选（只方案，待用户授权）
**G2w｜Weak-background reinterpretation**：
1. 继续三个 Subject，不拆桥、树、草等非拍摄主体。
2. Picture1/2 人物外观与 Video1 的代理/运动/时间/镜头弱参考保留成功 G1 原文。
3. 同时调整 `subject_definitions`、`summary`、`retention_analysis`、`detailed_description` 的**同一组背景职责语义**：Picture3 仅作为庭院类别/场景识别/大致外观的 weak reference；Video1 保留地标相对布局和演员路径的空间指导；H3 生成真实户外照片式场景材质/植被细节，不强调 repair/GS/noise/具体缺陷。
4. 重点验证弱化外观是否给 H3 留下重绘空间，是否造成桥/路径/篱笆/演员相对关系偏移。
5. G2w 是**一项背景职责重定义**而非单句细项微调；不能归因于单一 marker。暂不添加自然风、水流、额外场景图或改其他采样参数。
6. 若 G2w 背景仍不变，则优先尝试“将 Picture3 替换为非高斯瑕疵的独立真实化风格/场景图”或明确区分布局控制与视觉外观参考；这是**输入方案变化**，须另提实验并授权。若空间明显漂移，说明弱背景与布局约束有冲突，应改走结构控制/上游处理，不继续盲目堆形容词。

**当前状态：** G1 Golden Baseline 仍冻结；G2 用户视觉验收失败；G2w、G3、G4 均未执行 GPU。先与用户讨论方向。

## 19. G2w｜背景弱参考、布局/尺度保持 H3 真生成（2026-11-21；待用户视觉验收）

- **授权**：用户在本对话确认“好的.继续执行.”，授权 G2w 一次 H3 Ref2VA。沿用 G1 三 Subject、人物图片、Video1 代理路径与弱摄影、原工作流及参考素材；未改 G1/C12/G2 历史输入或视频，未做 G3/G4 风/流水。
- **目的**：不逐个标注高斯缺陷，不使用 repair/GS/noise。Picture3 仅作园林类型、氛围、宽松背景外观参考；Video1 负责地标位置、物体相对比例/尺度及人物路径；H3 自行重生真实植被、材质和细节。
- **Prompt 边界**：Subject3 仍使用 partially_preserved，因为布局/尺度需保留；明确 Picture3 的背景外观为 weak reference，避免整个庭院 weak_reference 导致布局也放松。subject_definitions、summary、retention_analysis、detailed_description 同步修改背景职责，其余人物/镜头/音频与 G1 一致。Diff 另存。
- **冻结输入与参数**：G1 Prompt SHA256 9f3861abe06a6749eefb7e0dce95e96cd2b18b161ebd9bcb297449c3c9b635be；G2w Prompt SHA256 c0b33efea2ec26caf9918cf76904d611017af1c022a6f887104ad96392180b1e。Picture1/2/3、Video1 未改，seed=34001、8steps、141f、24fps、1024×576，只变 Node5 Prompt 与 Node15 唯一输出前缀。
- **一次真实生成**：Hive readiness eligible，ComfyUI 队列空闲，真实 GPU lease 通过占用核验。23:11:26 唯一一次 ComfyUI POST，prompt_id=4c24476b-f4bb-4d37-b2f8-4f660fec376b，23:16:31 H3 History Success 和 SaveVideo 存盘，耗时 305.6s，23:16:32 释放租约；结束后 queue running=0/pending=0。
- **新片**：/home/sean/projects/ComfyUI/output/WAR-108/G2w-weak-background/G2w_weakbg_seed34001_00001_.mp4，SHA256 056fb81a9b2a993bbd5574b57e261594c65ba02515a72901703d1cb4557ece67。G1 原视频 SHA256 69a9f9505a6b6e4c37ed4950b2a915b914f1a1cf6b87a69ea19cdaec2de3a189 未变。
- **对照**：docs/validation/WAR-108/run_G2w_weak_background_20261121/G1_vs_G2w_comparison.mp4，SHA256 f6eedb747c78fc7f7c3faadc90c89cba2e22185eb23fb75119aa73a7de695442。实验同目录保存 Prompt/diff、workflow/request、submit/history、outcome、日志、lease receipt、接触表、Canvas receipt。
- **Canvas**：http://canvas.localhost/canvas/xLMUasAgHWezkFDYIm0_2 独立 G2w 区新增标题、G1、G2w、同步对照四节点，读回 14→18 成功；原节点不动。
- **待验收**：运行成功不代表弱参考成功。需要用户判断瑕疵减少、布局/尺度保持、人物路径与镜头以及跨帧背景稳定性。G3/G4 未运行；不自动重复 GPU。

## 20. H3 参考视频编辑玩法｜官方优先、社区次之的独立调研（2026-11-21；研究阶段，不运行 GPU）

### 20.1 研究目标与结论边界

用户正式反馈 **G2w 不起作用**，和 G2 一样未看到高斯瑕疵改善。暂不试具体树木或逐点修复、不要立刻换模型或输入图；先深入研究 H3 如何将 **已有视频作为被编辑对象**，改变画面风格、替换物体、修改背景。此时的目标是弄清可行的编辑手段和语义，不是验证复杂运动/运镜、场景 GS 原始几何或新的 GPU 方案。

**核心发现：** G1/G2/G2w 的 summary 都以 [reference generation] 开头，把 Video1 描述成动作/空间/摄影视觉指导。而 H3 官方区分 [reference generation] 与 [video editing]：当参考视频是**直接修改的源素材**，summary 应为 [video editing]（可与 [reference generation] 组合），并明确写 The target video is an edited version of <Video 1>. 如果 Video1 只提供运动、节奏或构图，则仍是 reference generation。此区别是**官方提示词/任务意图定义**，不能推断两者在本地使用不同扩散网络或保证视频编辑成功：两者可能都通过同一个 Ref2VA 节点。官方文档：https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md （summary task type、retention_analysis 和 Video 引用规则）。

### 20.2 官方已证的能力与可核对的案例

1. **MiniMax 原厂模型研究博客（官方）** https://www.minimax.io/blog/minimax-h3 ：明确采用 generalized reference and editing，引用关系通过自然语言表达，包括视频编辑、视频动作参考、人物/场景多模态组合。该内容属于能力说明，不能代替当前庭院实测。
2. **MiniMax Code 官方产品文档** https://code.minimax.io/tools/minimax-h3-video ：官方写明可通过输入已有视频更换背景，须说明「替换成什么」以及「人物运动、光线方向、构图等哪些内容保留」，而不只写变漂亮；同时可编辑服装、道具、背景。
3. **MiniMax 官方六段式规范** https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md ：
   - summary 需先标明 [video editing] 或 [video editing + reference generation]；编辑原片的开头应直述 The target video is an edited version of <Video 1>.
   - subject_definitions 对场景、物体等可见内容用 Subject；Video1 说明是直接编辑的源片，不用 Video 标签代替场景对象。
   - retention_analysis 指定可见内容的 fully_preserved/partially_preserved/attribute_transfer/weak_reference，明确哪些对象保留哪些变化。weak_reference 是宽泛相似，而非参数化的修改强度。
   - detailed_description 开头可明确目标视觉风格，逐镜头说明改变发生的位置、时间和保留状态。
4. **原厂 GitHub/HF README** https://huggingface.co/MiniMaxAI/MiniMax-H3 ：公开的 Ref2VA 案例是一段男子抱羊视频的台词/嘴型编辑，六段式使用 [video editing + audio reference + audio reuse] 且 Video1 作为编辑源。该案例证明官方正视视频编辑任务，但**不是背景改写的直接实测**。
5. **官方案例的第三方索引（来源为官方宣传，二次整理并非原厂站点）** https://minimaxh3.app/showcase/video-editing 和 https://github.com/ecomimagelab/awesome-minimax-h3-prompts ：列出猫→狗、日变夜、绿幕换场景、窗外景物换 Image1、同时替换报纸/沙发/眼镜等案例。**官方营销内容经第三方转录，不等同有工作流、输入/输出 SHA 的可复现实测**。对本任务最有价值的是「日变夜（整体视觉变化）」「窗外风景替换（图片外观）」「绿幕环境替换（有明确待替换区域）」；但不能将绿幕方案直接推广到有丰富纹理的 3DGS 庭院。

### 20.3 社区可复核案例：按证据等级排列

- **H3 真实社区操作：Reddit 作者提供完整 six-part、默认 ComfyUI 与演示视频** https://www.reddit.com/r/StableDiffusion/comments/1vp9nvj/pushing_minimax_h3_v2v_to_the_absolute_limit/ ：输入参考影片+恐龙图+夜间房屋图。作者定义房间 Subject 的**布局/门位置来自 Video1**，但**灯光/夜间色板来自 Picture2**；Summary 为 [video editing + reference generation]，detailed_description 明确白天变夜间、人物变恐龙。比单纯 weak reference 更像明确的有目标外观的编辑。其 Prompt 有个非官方 marker「reference」用于 Subject3，不能盲目照抄，须按官方固定 marker 规范重新实现。
- **ComfyUI 社区示例与工作流说明** https://comfyui.nomadoor.net/en/basic-workflows/minimax-h3/ ：专设 Video Editing，写明 ref2va 可把输入视频当待编辑源，Prompt 直接说 remove person、change visual style；也提供 mask/SAM3.1 的局部物件替换方案。其输出图和示例有参考价值，但不是经本项目复测。
- **Reddit 独立创作者角色+背景改变** https://www.reddit.com/r/comfyui/comments/1xcxdz5/i_tried_ai_character_swapping_with_minimax_h3_in/ ：表示在保留动作的同时改环境，提供教程/工作流素材，属于自述实测；未从该帖子独立量化几何保持。
- **Runware H3 供应商示例** https://runware.ai/docs/models/minimax-h3/guides/editing-video ：提供源视频 + Prompt 的白天→夜间重光照、咖啡杯换冰抹茶例子；形式为清楚的「replace X with Y / keep motion, camera, rest unchanged」；供应商文档是示例与设计原则，并非 Eric 本地实测。
- **局部可控替换** https://www.youtube.com/watch?v=L5mreKEfyTw ：社区展示 Ref2VA + SAM3 跟踪 mask 的对象替换。说明有必要时可使用空间局部编辑，但已超出本轮「不逐项列举、先全局改变画面」的目标。
- **另一社区工作流** https://github.com/LarryQian/ComfyUI-MiniMaxH3-Contex-Loop/blob/main/example_workflows/README.md ：视频参考驱动现有演奏者动作同时删除源卡片/水印的实验；属于项目描述的实验性范例，不宣称跨场景已验证。
- **非官方实务指南** https://github.com/ethanfel/ComfyUI-MiniMax-H3-Guide/blob/main/REFERENCE_MEDIA_PRACTICAL_GUIDE.md ：建议白模可以只传递构图与运动，忽略未完成的纹理/造型，适合背景草稿思路，但不证明能让高度细致的 3DGS 背景自动重绘。

### 20.4 可迁移方法分类（暂不批准方案或 GPU）

**I｜全帧视频编辑 + 明确目标变化**：将 Video1 定义为 source video for target edit；summary 标注 [video editing + reference generation]，明确整体目标，例如把庭院场景的光照/视觉风格转换到某个*确定的新表现*，并锁定桥/石路/围栏/演员位置/尺度/镜头。适合首先回答「H3 对这个 Video1 的背景是否能够改变」，而非要求模型自主识别所有 GS 错误。

**II｜视频编辑 + 新外观图片**：Video1 是空间/时间结构源，另一张可靠且足够清晰的目标风格图明确提供希望得到的新外观，人物图仍为身份来源。最贴近社区房间变夜景案例；会改变输入变量，需要后续单独授权，且目标图片有可能引入结构漂移。

**III｜明确对象替换/添加/删除**：Prompt 清楚说 replace / remove 某个物体，强调其它内容保持；官方/社区案例较多。可作为视频编辑机制的简单能力验证，**不是目前海量 GS 场景主要自动修复手段**。

**IV｜Mask 区域编辑**：SAM3.1 或人工区域掩膜配合 Ref2VA，保留未编辑区域。仅在必须修某类较大、可稳定分割对象时考虑，工作量、遮挡、时序代价较高，不能提前作为大规模 GS 默认方案。

### 20.5 下一轮研究前先确认的风险与开放问题

- **最重要**：G1 已成功白模代理→真人，G2/G2w 背景未改，可能是 [reference generation] 任务语义、双重同源背景输入、复杂背景缺乏明确目标、或模型偏向保护已有外观的组合；现不能分别证明哪个单独造成失败。
- **不应夸大官方标签**：[video editing] 是官方建议的意图声明，**不是证据证明切换某个独立编辑模型/原生 mask 或可调参考权重**；下一步须核对当前 Eric MiniMaxH3ReferenceToVideo 节点如何处理 Video1 与 image 条件，避免把语言标记误当工作流开关。
- **能改变 ≠ 自动识别并修复瑕疵**：日夜、对象替换有明确“新目标”，GS 破纹理修复是一组没有明确定义的跨帧缺陷，属于更难任务；可能仍需要目标风格图、3DGS 专用算法或前处理。
- **可扩展性判断**：最希望的是一个视频级「场景统一视觉编辑」Prompt，不依赖逐个手工圈瑕疵；如果不能驱动，则考虑与目标风格图结合；只有必要时才过渡到局部对象编辑。
- **保持目前边界**：用户要求先独立研究官方/社区参考视频玩法，**不形成即刻执行的 H3 提交**。G3/G4、复杂运动/运镜继续暂停。G1/C12/G2/G2w 的实验和证明均原位保留。

**建议后续继续研究问题**：「在 H3 Ref2VA 同一视频输入下，哪些 prompt 任务定义和明确改动目标能改变全帧风格，同时锁住空间？」先核对官方案例源、社区正反证据和 Eric ComfyUI 节点实际条件处理，不直接跑更多 GPU。


## 21. H3 Video Editing 深入核查｜官方语义、社区方法、Eric Ref2VA 源码与最小验证（2026-11-21；纯研究）

### 21.1 本轮范围与证据结论

- 用户指定仅研究，**无 GPU、无 ComfyUI 提交、无 Canvas 发布、无 G1/G2/G2w 冻结实验改动**。本节是 §20 的核验与实验方案深化，不覆盖 §12–§19。
- **官方明确**：`reference generation` 表示视频只提供人物/场景/运动/镜头指导，不是源片编辑；`video editing` 表示直接修改现有 Video1。官方要求编辑任务 summary 以 "The target video is an edited version of <Video 1>." 开始；组合图参考可用 "[video editing + reference generation]"。这是一套任务意图与提示词格式，不代表本地 ComfyUI 自动切到独立的 video edit 模型。
- **本地源码明确**：`MiniMaxH3ReferenceToVideo` 同一节点接收图片/视频/文本，没有 "editing mode"、编辑强度或区域锁定开关。输入视频编码成**参考条件**，生成端建立空 AV latent；不是原视频 latent 原位去噪，也不是逐帧 pixel-locked 视频处理。所以视频编辑能力是模型的**条件生成服从性**，需单独实测；`fully_preserved` 也不是像素钉死。
- **既有实测**：G1 六段式成功实现白模代理→真人、场景构图参考，但 G2 与 G2w 的场景变漂亮/弱外观参考指令用户均认为没有明显改变；三者都以 "[reference generation]" 为任务类型，**没有检验编辑 G1 成片本身的能力**。
- **研究判断**：优先区分 "明确的、容易验证的整体外观编辑" 与 "自动识别并修复 GS 瑕疵" 两个难度不同的问题。若前者通过，后者仍可能需要独立的干净目标外观图片/更强空间条件/3DGS 专项恢复。不得将广告示范等同稳定精度证据。

### 21.2 官方一手资料（2026-11-21 在线核查）

1. MiniMaxAI 官方英文规范：[VIDEO_PROMPT_WRITING_GUIDE_ref_en](https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md)。`subject_definitions` 将人物/环境/道具抽象为 Subject，`Video 1` 负责编辑源片或整段时间结构；summary 任务类型需按真实输入职责选取；`retention_analysis` 的固定可见内容 marker 是 "fully_preserved / partially_preserved / attribute_transfer / weak_reference"。同一标签跨章节含义一致。视频编辑详细描述可根据编辑复杂度伸缩，不必机械遵守生成类 350–500 词建议。
2. 官方 [H3 模型卡（case-Ref2VA）](https://huggingface.co/MiniMaxAI/MiniMax-H3)：粉衣男抱羊视频作为 "<Video 1> source video for editing"，summary 明确 "[video editing + audio reference + audio reuse]"，改变口型/对白并保持人物、布景、镜头；有原厂 Prompt/输出示例，**不是高斯/大场景重绘实证**。
3. 官方 [MiniMax H3 研究博客](https://www.minimax.io/blog/minimax-h3)：架构主张将视频编辑、参考生成等任务合并到多模态上下文；可参考动作、摄影机与人物外观来源。属于能力/设计主张，不能推导对像素和轨迹的硬约束。
4. 官方 [MiniMax Code H3 页面](https://code.minimax.io/tools/minimax-h3-video)：可描述要替换的人物、衣着、道具、背景，同时规定要保留的动作、方向、光照与构图。**强调同时写出 "改变什么" 和 "保留什么"。**
5. [MiniMaxH3.app 非官方整理](https://minimaxh3.app/showcase/video-editing) 标注独立第三方，并称案例源自官方宣传（猫→狗、日转夜、绿幕更换背景、窗外背景替换、多元素变更）；属于**二次展示**，非本项目可复现的源码/输入 SHA 证据，不能将绿幕轻量背景替换外推到复杂 GS 纹理修复。

### 21.3 社区案例与可迁移性

| 来源/级别 | 实际任务及可核查内容 | 对 WAR-108 的价值 | 限制 |
| --- | --- | --- | --- |
| [Reddit 创作者本机实测（2026，源码 Prompt）](https://www.reddit.com/r/StableDiffusion/comments/1vp9nvj/pushing_minimax_h3_v2v_to_the_absolute_limit/) | 默认 ComfyUI Ref2VA，源视频 + 恐龙图 + 夜间房间图；`[video editing + reference generation]`；房间**布局/门位置取 Video1**，夜间色调/灯光取 Picture2，人物替换恐龙，明确原先开门时间 | **最佳可借鉴：空间/运动与外观来源分离**，不是通用 "weak_reference" 一词 | 作者自述与展示，非逐帧量化；Prompt 使用非官方 "reference" marker，应改用正式 marker |
| [ComfyUI 社区 Video Editing 文档](https://comfyui.nomadoor.net/en/basic-workflows/minimax-h3/) | "Video Editing" 与 "Reference Generation" 都用 ref2va，工作流基本相同；源视频 + "remove the person / change the visual style"；另有 SAM3.1+mask inpainting | 与 Eric 同节点编辑意图吻合；支持先文字编辑，必要时才 mask | 非官方本地案例，mask 是**额外工作流**，不是 Eric 当前节点输入 |
| [Reddit ComfyUI 角色/背景替换实测](https://www.reddit.com/r/comfyui/comments/1xcxdz5/i_tried_ai_character_swapping_with_minimax_h3_in/) | 本地运行作者称可保持源动作并替换角色/背景，提供教程/素材 | 进一步支持换内容、留运动的任务方向 | 作者同时报告快动作拖影、远景面部不清；未验证几何相对坐标 |
| [Runware H3 供应商示范](https://runware.ai/docs/models/minimax-h3/guides/editing-video) | 源视频 + 明确修改：公园日转夜、咖啡杯换冰抹茶、添加道具；强调保留镜头和其它对象 | 推荐采用 "In Video1, change X to Y; keep A/B/C" 类正向目标描述 | 供应商示范/说明，不能视为 Eric 的服从率数据 |
| [SAM3 区域跟踪与 H3 视频替换](https://www.youtube.com/watch?v=L5mreKEfyTw) | 社区展示车/物体跟踪 mask+替换 | 若全局编辑失败，局部替换可作为独立路线 | 比本轮更复杂，不作为首测 |
| [NVIDIA Playblast→Video](https://github.com/NVIDIA/NVIDIA-GenAI-Creator-Toolkit/blob/main/workflows/07-video-to-video/README.md) | 其它模型用深度/Canny 保结构、独立 Style Image 定外观 | 解释为什么视觉外观与几何约束最好解耦 | **跨模型**，不证明 H3 当前节点已有相同控制接口 |

**证据分层**：官方文档＝任务规范/示例；Reddit＝单人真实操作自述；供应商/第三方＝宣传或示例；Eric G1/G2/G2w＝本机冻结观察。不能据营销 "保留完全一致" 推断像素或 3D 运动百分百一致。

### 21.4 Eric 现有 ComfyUI 工作流的静态检查（无执行）

核查文件：
- 输入证据：`docs/validation/WAR-108/run_gaussian_official_six_part_20261121/workflow_execution.json`、`run_G2w_weak_background_20261121/workflow_execution.json` 和各自 `prompt.txt`；源码 `/home/sean/projects/ComfyUI/comfy_extras/nodes_minimax_h3.py` 的 `MiniMaxH3ReferenceToVideo.execute()`（静态只读核验）。没有启动 ComfyUI。
- G1/G2w 的 Node5 是同一个 `MiniMaxH3ReferenceToVideo`；Node1 模型均为 `minimax_h3_ref2va_pruned_int8_convrot.safetensors`；Node2 Qwen3-VL 32B 文字/图像理解；Node3 视频 VAE；Node4 音频 VAE；Node6 `minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors`；Node8 seed 34001；Node10 8 steps；Node5 1024x576、141f；Node14 24fps；Node15 输出视频。原工作流 Node16/17 人物图片、Node18 庭院 Picture3、Node19 LoadVideo → Node20 GetVideoComponents → Node5 `ref_videos.ref_video_0`；Node5 里没有连接输入视频音轨，不能无依据宣称原音频已被复制。
- 源码路径：参考图片通过 `ref_items` 供 Qwen/CLIP，并在有 VAE 时写入 `ref_blocks`；参考视频做适配尺寸、限制帧数与 17k+5 网格，Qwen 端采用约 2fps 带时间戳的视频摘要帧，视频 VAE 端编码完整输入帧后作为 `minimax_refs` 每步参考条件；主输出 latent 用 `_empty_av_latent` 构建，**不是把 Video1 复制到输出 latent 作为硬底图**。
- **可执行性判断**：本地具备将 Video1 当 edit source 并填入官方完整六段式 Prompt 的技术输入通路；不必改节点或换模型。由于 `summary` 类型和 `retention_analysis` 只作为文本交给 `clip.tokenize(prompt, minimax_ref_items=...)`，源码里不存在独立 Video Editing Mode 开关、strength 参数或局部 mask 入参；实际编辑保真力未知。
- **关键输入歧义**：现有 Node19 Video1 是 `WAR105_S6_C2_video1_neutral_141f_24fps.mp4`，里面是**灰色代理人物 + 3DGS 庭院**。若声明“直接编辑 Video1”并同时要求“完整保留人物运动、灰模换真人、背景整体换画质”，就同时做**人物置换 + 场景重绘**，不是简洁的 scene-only edit 测试；原 gray proxy 还可能被模型当作要保留的源内容。
- 冻结的 G1 最终成片可用作另一种 Video1（**只读引用，不覆盖**）：`/home/sean/projects/ComfyUI/output/WAR-108/gaussian-official-six-part/G1_gaussian_official_seed34001_00001_.mp4`，SHA256 `69a9f9505a6b6e4c37ed4950b2a915b914f1a1cf6b87a69ea19cdaec2de3a189`。此视频已经是两名真人，保留用户认可的 Blocking；首先只编辑其背景/光色有助于把“代理→真人”的干扰移除。**但源视频从 Blender 换成 G1，本身是输入方案变化，不能拿新输出对旧 G2/G2w 作只有标签变化的单变量归因**。

### 21.5 可复用 Prompt 设计：先编辑目标，再定义保留项

1. **Source first**：用 `<Video 1> is the source video for the target video edit.` 定义源片，不再把它描述为 merely weak camera/motion reference。
2. **One observable change**：`[video editing] The target video is an edited version of <Video 1>.`，明确“原来的 X → 目标 Y”；初次选择**明显日→蓝调黄昏**而不是“更自然/更专业/弱参考”这类不易判定指令。真正检验 GS 瑕疵时，第二轮才改为对画面的材质/植物/石板连续性重建。
3. **Preservation contract**：在 Subject 中保留女/男演员身份衣着、两人位置/动作时间、路径相对地标次序、石板路/桥/篱/花木相对布局和画幅；改变项独立归给场景 Subject 3 的光照/视觉表现。不得在另一段又写“源高斯所有材质必须忠实复刻”，避免同一资产承担冲突职责。
4. **Fixed markers**：Subject1/2 可选 `fully_preserved`（只谈身份/运动职责），Subject3 为 `partially_preserved`（结构保持、光色改变），Video1 仅保留其完整 shot/time/movement role，按角色可使用 `fully_preserved`；不要把整段视频原始像素都要求 fully preserved，也不要使用社区非官方 marker `reference`。
5. **Reference image only when needed**：先不喂原有带 GS 瑕疵的 Picture3；如果无图编辑能改变日夜但难以自动修复画质，再准备**独立、无 GS 伪影的目标外观图**，用 `[video editing + reference generation]`，Video1 控制空间/时序，Picture1 定目标光色/材质。这是下一轮另一次输入变量实验。
6. **Audio responsibility**：若只传视频帧，不写 `audio reuse`；`overall_soundscape` 只描述重新生成的庭院自然环境声。需要原声逐段复制时，需另行明确接入配对音轨并以真实输出核验。

**候选 A：Video1＝冻结 G1 真人成片；仅改整片“日光→蓝调黄昏”（完整六段式，待授权，未提交）。**

    subject_definitions:
    <Subject 1> is the woman in a green cardigan walking away from the camera in <Video 1>.
    <Subject 2> is the man in navy clothing following her in <Video 1>.
    <Subject 3> is the Japanese garden courtyard visible throughout <Video 1>, including the existing stepping-stone path, arched stone bridge, bamboo fence, trees, grasses, and pink flowering shrubs.
    <Video 1> is the source video to be edited. It defines the single shot, camera framing and motion, the timing and paths of both people, and the relative placement and scale of the existing garden landmarks.

    summary:
    [video editing] The target video is an edited version of <Video 1>. Change only the garden shot's clear daytime lighting into a clearly visible cinematic blue-hour dusk with cooler sky ambience and soft residual warm light on the same surfaces. Keep <Subject 1>, <Subject 2>, their clothing, movement, pacing, apparent size and spacing, and <Subject 3>'s landmark locations, proportions, and shot composition as in <Video 1>.

    retention_analysis:
    <Subject 1> (throughout [Shot 1]): fully_preserved - Keep the same woman, clothing, apparent size, location, facing, and walking rhythm throughout the video.
    <Subject 2> (throughout [Shot 1]): fully_preserved - Keep the same man, clothing, apparent size, location, facing, and walking rhythm throughout the video.
    <Subject 3> (throughout [Shot 1]): partially_preserved - Preserve the geometry, recognizable objects, apparent proportions, landmark placement and occlusion ordering of the source courtyard; change its overall lighting and color appearance from daylight to blue-hour dusk.
    <Video 1> (source editing, [Shot 1]): fully_preserved - Preserve the continuous shot duration, camera composition and motion, people trajectories, relative landmark positions and temporal progression as the structural foundation for a lighting-only edit.

    detailed_description:
    The target video has a cinematic, realistic blue-hour dusk color and lighting style, visibly distinct from the daylight source, while depicting the same courtyard and the same two walking people.
    [Shot 1] The opening frame retains the elevated view, the stone path, arched bridge, bamboo fence, and flowering shrubs in their original positions. The woman in green and the man in navy occupy their source-video positions and continue their original walk away from the camera. The blue dusk illumination falls coherently across stone, leaves, fence, clothing, and ground. Across the middle and end of the same unbroken shot, keep the identical garden landmark arrangement, perspective, people scale, walking timing and camera movement. Only the overall time-of-day lighting and color rendering is transformed; the visual treatment remains consistent from frame to frame.

    overall_soundscape:
    Quiet, natural garden ambience with unobtrusive footsteps.

    non_diegetic_music:
    N/A

**候选 B（随后才研究，非本轮执行）**：若 A 的全帧外观明显改变且空间保持可接受，再用同一 G1 视频源、相同模型/seed/采样参数，把唯一明确修改目标从“日转黄昏”改为“仍是白天，但石材、泥土、竹木、植物表面真实自然且连续；原高斯破损纹理、孔洞、飘点在时间上被合理重建”；预先选择 3–5 个可见异常 ROI，优先盲审。B 与 A 改变的是编辑目标语义，不证明标签本身影响；**A 能改变 ≠ B 能修复**。

### 21.6 推荐的后续最小验证顺序（全部等待新的 GPU 明确授权）

- **V0｜一次醒目视觉改变（优先；单条 H3）**：使用 G1 认可成片作为 Video1，先只接一个视频、不接三张 Picture（让 G1 自己承担人物和背景来源），官方六段式 `[video editing]`，目标是 daylight→blue-hour dusk，保持原镜头、空间、两个真人运动；沿用已验证 Ref2VA weights、LoRA、seed=34001、8 steps、141f、1024×576、24fps。全新 workflow 快照/输出路径，**不修改 G1/G2/G2w 文件或其工作流 JSON**。它检验“整片视频可否按明确指令改变外观”，而不是 GS 自动修复成功率。
- **V1｜白天局部画质重绘（V0 通过后才考虑）**：同一 G1 源片，编辑目标改为自然真实的白天庭院材质和植物细节统一，空间与运动不变。要求先对照 G1 标定具体 GS 瑕疵 ROI；如果改变细节但地标漂移，判失败。若 V0 没动，**不建议立即 V1 重跑同义词**。
- **V2｜目标风格图作为单独参考（若 V1 不动/需要更明确外观）**：另取干净、无 GS 瑕疵、具有期待风格的庭院图作为 `Picture 1`，任务 `[video editing + reference generation]`；Video1 决定空间/运动，Picture1 只决定新材质/色彩/氛围。谨防图片中的新物件误污染源布局；只在必要时考虑遮罩/结构控制。此方案改变输入，不与 V0/V1 视为同一条件。
- **Blender 视频直接编辑（后置专项）**：原来的灰模+3DGS Video1 若需直接作为待编辑对象，应单独建“代理逐一换真人 + 明确场景整体改造”的流程，含额外演员映射消歧；不要与 V0 场景-only 实验混为一谈。
- **G3/G4**：环境风吹、流水、复杂演员运动、复杂运镜继续暂停；水体存在性未确认不加入水。

**V0 QC（预注册，不制造虚假的定量精度）**：
- 修改生效：同一画幅至少多个连续时点出现明确蓝调黄昏色温/天空/表面光线变化，而非只是轻微饱和度波动；若几乎与 G1 一样，标记 FAIL。
- 布局/尺度：桥、石板路、竹篱及两处稳定植被地标相对位置、遮挡顺序、尺寸关系没有明显重排；两演员无新增、无消失、不交换身份。
- 动态/镜头：0s、约1.5s、3s、4.5s、结尾，以及完整连续播放，比较人物脚点在地标附近的相对移动、行动方向、主体屏幕比例、镜头高度/视角和背景纹理闪烁。若有明显回退，不能以改色成功代替总体验收。
- 分离两个问题：A 改色成功而场景乱动，结论是“可改画面、不满足可控编辑”；A 完全不改，检查任务语义、参考条件、视频时长/原工作流连接，不直接判 H3 没有编辑能力；A 与后续 B 都改但 GS ROI 不改善，说明“外观风格转化 ≠ 自动 GS 修复”。
- 保存：独立 request/workflow/Prompt、输入真实 SHA、输出 SaveVideo/history/SHA、两视频同步比较、用户视觉审阅、Hive lease 与耗时记录。任何提交都需用户本次独立授权。

### 21.7 阶段决策与未证问题

- **推荐先 V0 一条**，原因是可观察、单目标、最小额外媒资、能快速区分“尚未尝试 video editing”与“明确编辑仍不响应”；V0 不会破坏 G1 Golden Baseline。
- V0 若通过，优先 V1；若 V1 静态材质仍不改，再考虑 V2 的干净外观参考。避免反复修改 `weak_reference` 词句。原始 3DGS 几何不会因 H3 视频编辑修复。
- **未证**：强空间保持的跨帧稳定性、视频原音频复用、同 seed 稳定成功率、复杂摄像机/人物运动时的编辑保真率、无图情况下 GS 破洞自动补全能力、以及 H3 相关第三方示范的可复现性。
- **状态**：研究/计划完成，实验 V0/V1/V2 均未执行。需先更新 WAR-108 下一步与资料索引；无需新 Issue、不动 WAR-105、WAR-33、不自动进入 GPU。


## 22. 实际 Video Editing 连续 GPU 验证（2026-11-22；用户本轮授权，Agent 直接视觉验收）

### 22.1 本轮授权与设计

用户本轮明确授权在当前会话中**连续进行 H3 视频真生成，由 Agent 直接查看图片/视频判定结果，无须逐条再确认**。此授权覆盖本轮 WAR-108 视频编辑验证，不代表其它任务或未来不受限 GPU 自动运行。旧 G1/G2/G2w 的历史输入和已认可视频、生产工作流均不可覆盖。实验在 Eric 使用 DCR+真实 Hive `gpu:0` lease+原生 ComfyUI HTTP 单次提交；每条独立 preflight/lease/request/history/outcome/SHA/原视频对照，单任务结束释放租约，不能并发。

从冻结 G1 真人成片作为共同的待编辑 Video1（SHA256 `69a9f9505a6b6e4c37ed4950b2a915b914f1a1cf6b87a69ea19cdaec2de3a189`），参考图片 0 张，H3 Ref2VA INT8 / turbo 8step v1.1 / seed34001 / 141f / 1024x576 / 24fps。与 G2/G2w 的“灰模 Video1+三图 reference generation”不是只换任务类型的单变量对照；本轮比较分别以**相同 G1 源片**评估实际视频编辑效果。

### 22.2 V0 · 改为蓝调黄昏：完整生成且通过初步视觉验证

- 独立证据：`docs/validation/WAR-108/run_V0_video_edit_dusk_20261122/`，正式 Prompt、workflow、request、History、SHA、Lease receipt、六帧与十二帧接触表、G1/V0 同步视频、Agent QC。
- ComfyUI prompt `54f4e2ba-cc5c-49fc-9ef6-8abd9232069c` History SUCCESS；视频 `/home/sean/projects/ComfyUI/output/WAR-108/V0-video-edit-dusk/V0_G1_to_dusk_seed34001_00001_.mp4` SHA256 `a6ff2a2fc6d99f25961649061b055a130ee634412f91b8d7444d9d7b549aeb42`；约 287.9s，租约已释放。
- Agent 观测：全段从明亮白天变为冷蓝黄昏，石灯显现暖光；六帧 HSV 亮度均值 G1 约 115–121 vs V0 约 59–64，B/R 通道比 G1约0.71 vs V0约1.17–1.20。演员持续两人并背向行走，桥/石板路/竹篱/大花丛与主要景物位置/比例大致保持，12 帧采样不见额外人物或灰代理。
- **判定：EDIT_PASS_AND_LAYOUT_PASS（定性）**：证明在本地 H3 Video Editing 下可改变源片整体视觉光色；**不证明**逐帧像素级结构和精确运动坐标保留，也不证明 GS 瑕疵修复。更详细风险/时间点见 V0 README。

### 22.3 V1 · 保持白天但重建真实材质：完整生成，修复目标未通过

- 证据：`docs/validation/WAR-108/run_V1_daylight_surface_edit_20261122/`。ComfyUI prompt `e29649df-93d6-4c3c-a367-66092e3ff3b4` History SUCCESS；视频 `/home/sean/projects/ComfyUI/output/WAR-108/V1-daylight-surface-edit/V1_daylight_surface_seed34001_00001_.mp4` SHA256 `fed13dde3474f6d32e1e79fb97a255716ff519f70d838088c279ea42949cea02`；约265.5s，租约释放。
- Prompt 明确 [video editing] 原视频、保持白天光照、人物/空间/镜头不变，并要求园林石材/植物/竹篱/草地明显重绘为自然细致表面。独立四类 ROI：桥与石头、石板路/花丛、右侧竹叶、松树与竹篱；在 1.5s、4.5s 左右 G1/V1 并排检查。**景物总体仍和 G1 很接近，未看到明显瑕疵修复**；只有局部微小亮度/色彩差异；演员、场景结构保持大致一致。
- **判定：EXECUTION_SUCCESS / SURFACE_REWRITE_NOT_OBSERVED**。表明抽象“重建园林材质”即使加 video editing，仍不足以产生显著变化。不能推导模型完全无法改特定物体；后续需可观察替换目标或额外干净风格图，不继续堆同义形容词。

### 22.4 画布发布限制（与生成独立）

尝试发布 V0 到原 WAR-108 画布前，Canvas Agent `/health` 显示 `hasCanvas=false, clients=0`，原因是用户浏览器 SSE 页面已断开，`canvas_get_state` 返回 HTTP 500「当前没有已连接画布」。为了避免创建错误画布/多个窗口/覆盖，**未发布新节点、未重启任何基础服务**。新视频、对照与 QC 已完整在 Eric 原目录；浏览器重新连接目标 `xLMUasAgHWezkFDYIm0_2` 后可幂等发布各组。

### 22.5 V2 · 明确花丛物件替换：完整生成并生效，但对象编辑范围存在漂移

- 证据：`docs/validation/WAR-108/run_V2_flowering_shrub_swap_20261122/`。ComfyUI `2e2f83b0-5893-4beb-a6c6-891210ef0024` History SUCCESS，输出 `/home/sean/projects/ComfyUI/output/WAR-108/V2-flowering-shrub-edit/V2_white_hydrangea_seed34001_00001_.mp4` SHA256 `f837491d09bc9202a57e5b4ec48809a7492bc73f0648ca73e08ac734e38e0680`；约263.4s，租约正常释放。
- Video1 仍为同一 G1 真人成片，未添加图片；六段式 `[video editing]` 明确将石板路边粉红花灌木替换为同位置同规模的奶白绣球花。实际六时点粉红簇基本变成白花，目标色彩与种类变化清晰；HSV 选定花丛区域高饱和洋红近似比例 G1 0.057–0.110 → V2 0.000，证实显著色彩变化。
- 视觉 QC：演员双人、石桥、园路、竹篱和镜头总体保持；**部分原深棕红色大灌木被错误重诠释成白花区**，目标植物体积/边缘也未精准复现。判定 `CONTENT_EDIT_PASS / OBJECT_SCOPE_DRIFT`，不能把软条件冒充图像掩膜锁定。

### 22.6 V3 · Video Editing + 图片外观参考：完整生成，但未改善选择性

- 证据：`docs/validation/WAR-108/run_V3_image_guided_white_flowers_20261122/`。图参考是由 G1 第0.5秒帧仅将粉色花朵改为浅奶白的 CPU/OpenCV 版本 `target_white_flower_style_v2.png`，SHA256 `c9566815a4af1335df4eef4699732bdff8531fc2e63c5c18fa4e32cce8acd377`。它未重建材料或增加 3D 信息，目的仅是检验局部外观分工。
- 官方格式 `[video editing + reference generation]`：Video1 控制空间布局、时间、动作、镜头；Picture1 作为目标白花外观参考。其它模型/seed/长度/步数同 V2。预提交脚本字符串检查出现过一次 AssertionError，**发生在租约/GPU POST 前**；修订检查后真正只有一次提交。
- ComfyUI `20cab5ca-df2c-405e-a180-d5f12b5d87a1` History SUCCESS；视频 `/home/sean/projects/ComfyUI/output/WAR-108/V3-image-guided-white-flowers/V3_image_guide_white_flowers_seed34001_00001_.mp4` SHA256 `797492d7f8a776cfb629c8c30420be7fd2586c3360074dcb8d8a91d8e6a95db0`；约270.5s，租约已释放。
- `G1_V2_V3_six_times.jpg` 在0.5/1.5/2.5/3.5/4.5/5.5秒三联对照：V3 与 V2 的白花变换都明显、两真人/镜头/空间大体保持；**原深棕灌木仍被大面积改写成白花，图片没有带来肉眼可辨的范围选择性改善**。局部颜色统计近似与 V2 一致。判定 `CONTENT_EDIT_PASS / IMAGE_GUIDANCE_PRECISION_GAIN_NOT_OBSERVED`。该组同时改变任务组合标记和参考图输入/职责，不能归因到单一图片因素。

### 22.7 本轮四组实测矩阵与可复用方法

| 阶段 | Video1 / Picture | 明确编辑目标 | Agent 观察 | 结论 |
| --- | --- | --- | --- | --- |
| V0 | G1成片 / 无图 | 明亮白天→蓝调黄昏 | 冷色变暗、石灯暖光；两人和大布局近似保持 | **光照/全局视觉编辑 PASS** |
| V1 | G1成片 / 无图 | 保持白天，但重绘完整真实石材/植物/竹篱 | 四个 ROI 与原片几乎相同，未见明确 GS 缺陷修复 | **泛化材质重建 FAIL** |
| V2 | G1成片 / 无图 | 粉红花丛→白色绣球花 | 白花明确出现，原深色灌木也被改动 | **指定对象编辑 PASS、范围漂移** |
| V3 | G1成片 / CPU改色关键帧一张 | 同 V2，Picture1 指导白花位置/外观 | 效果与 V2 接近，编辑范围漂移依旧 | **图片额外控制收益未证** |

四条 H3 GPU History 均 SUCCESS（每条提交一次）且独立 lease 正常释放，ComfyUI 队列归零。单次 H3 观察耗时约 **263–288秒**，四条总推理时间约 **1087秒（18分钟）**，不含资料准备、CPU 视频对照和 Agent QC。原 G1/G2/G2w 均未改，原有 Web/Canvas Agent/Gateway 不重启。所有运行源 SHA、Prompt、Workflow、History、同步片与 QC 按运行目录分存。

**可复用 Video Editing 提示方法（来自本机实测而非保证）：**

1. **`[video editing]` + 编辑版源视频的定义**：`The target video is an edited version of <Video 1>.` 后紧跟可观测的变化目标；不是单写“更漂亮/更真实”。
2. 对人、镜头和结构写保留契约，目标外观与保留几何分开引用；本地 `MiniMaxH3ReferenceToVideo` 在所有任务下仍是同一个条件生成节点，既有引用 marker 不是像素硬约束。
3. 全局光照风格改变和高对比物件置换容易验证；自动 GS 补洞/纹理修复与精准局部选择仍不能据本轮通过。静态改色图不能代替真正的高质量新场景外观，也不是 SAM/mask。
4. V2/V3 花朵对照表明**图片增加不必然解决对象局部漂移**。若需要保持布局/尺度可靠，需独立控制结构，必要时引入局部 mask、可编辑区域或上游确定性修复；不能从一条成功的外观更换推断所有场景重绘稳定。

### 22.8 下一步建议、未验证事项与发布状态

- **优先路线 A（更贴近可规模化 GS 修复）**：先对 G1/Gaussian 输入定义几处真实异常 ROI 并制作**一张新的、高质量干净目标庭院外观图**（不是仅对原图改色），之后在相同 Video1 上尝试 Video Editing + Picture-style-reference，观察能否既重绘高斯破损表面又保持布局和人物。此时照片可能引入新的布局/道具；需分项 QC、冻结 Prompt 与输入，避免再次泛化形容词。若要准确选定局部物体，转到独立 mask/时序区域控制路线，不把 `weak_reference` 当作强度旋钮。
- **路线 B（对象选择精度）**：若编辑范围漂移不可接受，先研究现有 ComfyUI H3 与 SAM/Mask 或控制视频节点能否锁定原未编辑区域，再使用 V2/V3 相同花丛作为验证；避免第一轮就把整座庭院所有植物逐项人工圈选，优先找可扩展机制。
- 本次**不再继续无边界 GPU 抽卡**；复杂人物运动/运镜、风吹/水流仍暂停，别把编辑范围实验当成动态能力测试。
- **Canvas 发布阻塞**：Canvas Agent `hasCanvas=false, clients=0`，用户页面断开；因此本轮四条新片只存 Eric，未对用户的旧 18 节点画布发布。只读确认服务 active，不重启或擅开第二个浏览器。已准备幂等发布脚本 `docs/validation/WAR-108/publish_video_edit_series_20261122.py`，待同一目标画布连接后可运行，脚本会验证 `xLMUasAgHWezkFDYIm0_2` 并只添加不存在的节点。

### 22.9 画布补发完成（2026-11-22；原 §22.4 / §22.8 中连接阻塞已解除）

- 用户明确表示已可打开画布并要求添加 V0–V3；本轮通过 Eric 的 DCR 复用已运行的 Web/Canvas Agent/Gateway，不新增服务、不运行 GPU。
- **发布前预检**：Canvas Agent `/health` 为 `hasCanvas=true, clients=1`；`canvas_get_state` 返回项目 ID `xLMUasAgHWezkFDYIm0_2`、18 节点、且无 V0–V3 记录。仅在确认当前连接的正是指定目标画布后，复用经过验证的 `docs/validation/WAR-108/publish_video_edit_series_20261122.py` 发布。
- 每个 V 组新增四节点：`title`（标题/说明）、`g1`（已冻结 G1 源片）、`edit`（该轮 H3 输出）、`compare`（G1 与该轮同步并排）。顺序 V0/V1/V2/V3，位置 y=5500/6800/8100/9400，横向排列媒体；无旧节点覆盖。
- **逐组写入回读**：V0 18→22、V1 22→26、V2 26→30、V3 30→34，四组均 `PASS_READBACK`，各自 `run_V*/canvas_receipt.json` 存储新增节点 ID、画布 ID 与时间。再次 `canvas_get_state` 确认 34 节点，全部 `war108-V0..V3-{title,g1,edit,compare}` 16 个新增 ID 存在，旧的 G2/G2w 全部 ID 仍存在。
- 验收后使用 Canvas Agent API 将 viewport 调整到 V0 实验段（x=120，y=5380，zoom=0.65），供用户自 V0 向下审阅 V1–V3。
- **画布入口**：`http://canvas.localhost/canvas/xLMUasAgHWezkFDYIm0_2`。本轮仅媒体节点增量发布，视频原文件、旧实验、模型参数均未改。§22.4 / §22.8 记述的是**当时浏览器尚未连接的历史阻塞状态**，不再是当前状态。


## 23. 用户补充：3DGS 瑕疵的真正暴露条件（2026-11-22；先做缺陷定位，未运行新 GPU）

### 23.1 纠正前一轮“修复失败”的验收归因

- 用户审阅 V0–V3 后反馈：“**编辑都成功了**”，但“瑕疵和细节”可能无法确认。重点不是任意物体看起来粗糙，而是**相机靠近场景边缘或实体物体时，高斯渲染出现明显的光斑**。
- 这一区分非常重要：V0–V3 的 V1 用的是经过 H3 再生成、从较远处俯视的 G1 成片。用户指明的“靠近物体/场景边缘才出现的光斑”在 V1 测试画面中未被明确标注并证明存在，所以 **V1 只能认定“抽象材质重绘未产生明显可见变化”，不能得出“H3 无法修复真正光斑瑕疵”的结论**。早先 §22 把 V1 的修复目标判 FAIL，是就当时的宽泛 Prompt 目标而言；针对用户新定义的缺陷，应改为 **NOT_TESTED / 缺陷输入条件不足**。
- V0 的明显照明修改和 V2/V3 的花朵替换仍是能力实证；但它们测试的不是 GS 边缘伪影，不能借此宣称 GS 修复成功或失败。

### 23.2 现有 Eric 实证定位（仅 CPU 抽帧 + Agent 图像审阅）

- WAR-105/S0 原始 3DGS 素材 A/B/C 机位联系图 `docs/validation/WAR-105/s0-gaussian-hybrid-yard-20261120/contact_A_B_C.jpg`，**B mid（底排中图）** 左侧前景屋檐与场景空白/灌木交界处，有大块不自然的发白、半透明、拉伸模糊区域。这是目前找到的**很符合用户“靠近边缘出现光斑”描述的候选瑕疵**，未证明是特定 GS 渲染机理；也不应视为现实的正常镜头光晕。已另存从既有拼图裁出的证据 `roi-artifact-audit-20261122/S0_B_mid_existing_edge_ghost.jpg` 及近景 2× `S0_B_mid_bright_boundary_roi_2x.jpg`。
- WAR-105/S4 原生 3DGS 四条已存在的相机镜头（6s/144f/24fps），`A_push`（推进）、`B_pull`（拉远）、`C_pan`（摇）、`D_truck`（平移），现已从原有 Canvas 800×450 压缩预览 CPU 抽帧，`roi-artifact-audit-20261122/{A_push,B_pull,C_pan,D_truck}_filmstrip_6s.jpg`。左侧屋顶—天空交界与边缘植被确有不完整/发白迹象，但普通镜头距离较远，**没有稳定呈现 S0 B mid 那样足够明显的大块光斑**。因而它们尚不是理想的“有清晰待修复 ROI”输入视频，不能直接用来重复 H3 以测试光斑清理。
- 两种素材都应保留同一相机运动中的原始帧作为完整证据；不能仅用 CPU 放大的压缩图推断像素级缺陷面积、空间外延或已完成实际 H3 修复。

### 23.3 新的目标定义与更有效的最小验证

**目标不是“把整个庭院变漂亮”，而是消除随相机接近而暴露的非真实 GS splat 光斑、白色半透明片、拖影/漂浮区域，同时保留未损坏的屋檐、石桥、竹篱、植物和相机视差。**

1. **R0-close / 先见缺陷，再提交生成**：优先复用 S0 B mid 这一局部**作为已知瑕疵方位线索**；从原生 Blend/PLY 只读核查机位，设计独立、干净的 5–6 秒 Blender GS-only 测试镜头。可从较远的可辨布局逐步靠近屋檐/树叶/石桥等，确保出现持续至少一段时间且足以肉眼定位的白斑，再离开。只做新镜头和新输出，绝不覆盖 S0/S4/G1/G2/V0–V3；在新 GPU 或 Blender 渲染前先遵循 Hive 当前资源规则。单独保存相机 XYZ/FOV、原始帧、视频、SHA、明确 ROI 的时点与范围；若当前已有完整原始 GS 视频足够呈现瑕疵，优先直接复用而不重渲。
2. **V4 / 一次 H3 明确视频编辑**：在上述源片具备真实缺陷后，才将原始 GS 缺陷视频（而非已被 H3 修过一次的 G1）作为唯一 `<Video 1>`，六段式 `[video editing]` 明确编辑**可见的光斑/边缘涂抹状漂浮物**：`remove unnatural bright semi-transparent gaussian splat blobs/smears at the roof–foliage boundary as the camera approaches; reconstruct visually coherent roof edges and surrounding vegetation; preserve the existing geometry, framing, camera trajectory, natural daylight and timing`。原有模型参数优先沿用已验证基线，单条新 Seed/Workflow/输出隔离。
3. **严格 QC**：同时间点对比原始 GS 与 H3，在“光斑出现前/光斑最明显/离开后”至少三点逐帧或连播审阅。分别标 **defect removed / defect persisted / environment drift / hallucinated geometry / temporal flicker**；不能用整帧平均亮度下降代替修复成功，也不能用看起来更美丽或改变色调冒充填补真实屋檐、树叶或遮挡边界。
4. **条件分叉**：若 V4 光斑能去除且背景稳定，才继续更复杂近物镜头；若光斑只是变暗、变成另一块漂浮斑或空间失控，则先采用干净目标外观图、局部掩膜/时序跟踪或上游 GS 清理，不反复堆“真实、漂亮”同义词。运动/运镜新测试只用于**暴露缺陷**，不扩张原来后置的双人 Blocking 和复杂摄影控制研究。

**阶段状态**：本轮仅完成历史实证核对、CPU 抽帧和候选 ROI，**没有新 Blender GPU 渲染、没有 H3 ComfyUI 推理，也未新增画布节点**。V0–V3 仍保留，不改变历史结果。后续首先要确认源视频确实包含清晰、可复现的光斑，之后才有资格判断 H3 是否能修复。


## 24. R0-close 原生高斯光斑 Video Editing 双提示词验证（2026-11-22）

### 24.1 目标与冻结输入

用户批准继续做两个 Video Editing H3 真生成：A 是通用自然化（让 H3 自主判断哪里应该修复），B 则明确指出高斯白斑以及应恢复的屋顶、墙壁、植被。源片必须真正包含用户提出的“相机靠近物体/场景边缘后出现大块高斯光斑”，不能再用上轮已被 H3 真人化的 G1 远景作为错误输入。原 G1/G2/G2w/V0–V3 均冻结不覆盖。

本轮复用 WAR-105/S0 的原生 1,801,850-splat 场景；源 Blend SHA256 c3a7f69a0953cc17d34dbfe945070a26730a598ee9f125aac74be1c34ab43480。Blender5.3 使用独立 R0-close 新镜头，预检 roof_approach/roof_lateral 两条 6 帧，选择 roof_approach。左侧屋檐与植被边界的大块半透明白色抹影非常明显，并随着相机位移逐步退场。完整生成 141 帧 / 960×540 / 24fps / 5.875s 的 **GS-only、无人、无遮罩的原始视频**，视频 SHA256 0f40c4267a97d3cb135ab09554f60ea179a3fa28ec90404c8e0fa72708d3901f。原 PNG、镜头轨迹和独立 Blend 保存在 I:/BlenderAssets/Incoming/WAR108-r0-close-20261122/roof_approach，原 WAR-105 工程不改。渲染耗时约 52秒，GPU lease 正常释放。缺陷区域和近景证据见 run_V4_close_splat_20261122/R0_defect_ROI_annotated.jpg、R0_GSonly_6frame_contact.jpg。

### 24.2 实际 H3 A/B：相同视频与模型，不同编辑目标

- A_generic：H3 Ref2VA、[video editing]、通用画面自然/完整/真实清理，不指出局部白斑；Prompt SHA256 52bc70ead6134418203063e44318c9319f2a771ed5880ed84e7ca3d43e08c4f7。ComfyUI prompt_id a0010cbe-695e-49b7-88b8-0c0801772326，History SUCCESS；输出 V4_A_generic_seed34001_00001_.mp4，SHA256 5f31d18155d880e066e7139554f50fddaeb7511984737cc7d6a80d220d3a4e02；约254.1秒。
- B_explicit：仅在编辑目标段点名**左侧屋檐下的亮白半透明高斯斑块/拖影**，要求恢复连续瓦面、屋檐、邻近木墙与植被；其余共用同样 141f Video1、0 张 Picture、seed34001、8steps、1024×576、相同模型与源布局/镜头保留契约；Prompt SHA256 f3aa88a3bf3a8e996792d049d18c41b4d9d709c1174a1ddc67560349362e3610。ComfyUI prompt_id 0fa55dba-9f2a-43b4-b431-d5fc0d900659，History SUCCESS；输出 V4_B_explicit_seed34001_00001_.mp4，SHA256 aa1b3354ac6ed9f869eac0b3b35a7e7385dcdc6071adb5277d629382ad823301；约245.2秒。
- 两次提交独立 Hive GPU lease，顺序执行、没有并发；均以 /history 成功结束后释放租约。总 H3 推理约499.3秒，不含准备/审片。最后 Hive occupancy 为空、ComfyUI queue idle；不修改生产模型/服务和之前的测试文件。

### 24.3 Agent 视觉 QC（光斑为主要验收目标）

已检查 GS/A/B 的 0.2、1.1、2.1、3.1、4.1、5.4秒三联图 GS_A_B_six_times.jpg，同步视频 GS_A_B_synced.mp4，以及放大屋檐局部 ROI_left_roof_t0_2.jpg / ROI_left_roof_t2_1.jpg / ROI_left_roof_t5_4.jpg。结果：

| 项目 | A 通用 | B 明确 |
| --- | --- | --- |
| History/输出视频 | SUCCESS | SUCCESS |
| 局部屋顶纹理变化 | 很小 | **明显新增规整瓦片纹理** |
| 左侧大块白色半透明光斑 | **仍存在** | **仍存在** |
| 大园林结构/镜头趋势 | 基本保持（定性） | 基本保持（定性） |
| 修复验收 | **FAIL** | **FAIL：部分相关对象外观改变≠消除光斑** |

近似诊断仅用于辅助：固定左侧屋檐 ROI 的高亮低饱和像素比例，0.2秒原GS 0.4269、A 0.4115、B 0.4087；2.1秒原GS 0.3271、A 0.3111、B 0.3090。比例下降可能来自全局亮度和颜色微调、窗外天空混入或瓦片外观改变，不是高斯白斑面积分割/修复百分比。Agent 看图可清楚发现大白斑没有被替换为瓦片/绿植，B 改的是*原本已经可见的瓦片区域*。未严格验证逐帧相机真值和所有植物小细节；不能声称像素级结构保护或跨 seed 稳定率。

### 24.4 方法结论、后续分叉与已知边界

- V0 改黄昏、V2 换花表明 H3 确实能进行较明确的视频语义编辑；V4 B 进一步表明明确对象改动比泛泛真实化更容易触发**屋顶可见表面外观变化**，但**即使明确指出并说明目标，也未能修复这块巨大的高斯透明白斑**。因此不能简单说“只要指出瑕疵位置便可修复”。
- 单靠提示词和当前 Ref2VA 视频条件，在这个实际输入上尚未证明能补出被高斯光斑遮住的真实材质和遮挡边界。不能用 V4 A/B 一次同 seed 失败推导所有 H3 编辑都无法修复此类问题，更不能认为本机 GS 原始几何已被修改。
- 下一步更有信息增益的是**一张确实已经修好屋檐/树木的干净目标关键帧**（可能需要局部 Qwen Edit 或受控绘制），Video1 保持时间/空间、Picture1 提供具体新外观，再做一次受控的 video editing + reference generation；或研究局部/时间 Mask、SAM 跟踪/上游清理以避免未经控制的全画幅重绘。此阶段不再反复堆“真实、自然、补全”同义词，也不恢复复杂人物/风水动态实验。
- 发布：2026-11-22 当前 Canvas Agent 报告 hasCanvas=false / clients=0，未在未连接的项目上尝试写入。待目标画布 xLMUasAgHWezkFDYIm0_2 重新连接时，执行独立幂等发布脚本 run_V4_close_splat_20261122/publish_canvas.py；四视频+三联+ROI 均已在 Eric 备妥，不能声称画布节点已添加。若用户随后打开，按脚本先校验 projectId 并只加缺失节点。
- 实验权威明细与可复现输入：docs/validation/WAR-108/run_V4_close_splat_20261122/README.md 及 A_generic、B_explicit 子目录的 Prompt/Workflow/Request/History/Outcome/SHA、Hive 租约回执；原始大视频放在 Eric 的 I 盘及 ComfyUI/output，不提交二进制模型或原帧到 Git。

### 24.5 V4 画布发布与 DCR 连接排查（2026-11-22）

- 用户已重新打开原项目画布，并要求将 V4 结果发布。此前 assistant 误称当前会话不能操作 Eric/Canvas；**本轮实际 DCR 排查证实该说法不正确**：当前 Remote Desktop Commander（hotmail 连接）可调用 Eric，设备 Online，远端命令执行正常，Canvas Agent /health HTTP 200，hasCanvas=true、clients=1，canvas_get_state HTTP 200，且目标 projectId=xLMUasAgHWezkFDYIm0_2。故并非服务、设备或远程连接故障。上轮错误没有真实失败的 DCR 调用证据，不能将其归因于账号配置。
- 在确认正确项目且已有 34 节点后，复用本任务独立幂等脚本 run_V4_close_splat_20261122/publish_canvas.py 直接执行画布追加。成功输出 V4_CANVAS_OK / PASS_READBACK，新增 6 个节点：war108-V4-{title,source,A-generic,B-explicit,triptych,roi}。发布后回读画布总节点数 40，6 个新 ID 全部存在。
- 本轮追加 GS 原生光斑源视频、A 通用编辑、B 指定屋檐编辑、三条同步视频、0.2s 局部 ROI 与说明文字；用户可从 V4 区域查看“B 瓦面变清晰但白斑仍存在”的实际视觉结果。画布入口 http://canvas.localhost/canvas/xLMUasAgHWezkFDYIm0_2。
- 发布回执保存在 run_V4_close_splat_20261122/canvas_receipt.json；源视频、Prompt、工作流、原始历史 SHA 和旧 34 节点不作修改。本轮没有新 GPU 生成，也没有重启 Canvas/ComfyUI 服务。§24.4 记述的是发布前的历史浏览器断连，已由本节更新。

## 25. V5｜有缺陷 GS 视频 + Qwen 清洁参考帧 + H3 编辑（2026-11-22）

### 25.1 目标与冻结输入

用户授权本轮一轮实验：探究当输入的参考视频存在明显 GS 光斑，能否先恢复单帧正常外观，再以 Video 1（带缺陷原片）+ Picture 1（无缺陷目标帧）让 H3 恢复整段。与“让庭院更美观”不同，本轮严格以白斑本体是否消失、跨帧时序一致性、原构图/位置关系是否保留为验收；不覆盖 V0–V4、R0 或生产工作流。

- R0 原始 GS-only Video 1：141帧、24fps、5.875s、960×540；SHA256 0f40c4267a97d3cb135ab09554f60ea179a3fa28ec90404c8e0fa72708d3901f。
- CPU 帧提取：源第5帧（0.208s，有明显屋檐白斑）、第130帧（5.417s，相同庭院后续视角，较完整瓦面）；第50帧（2.083s）保留用于跨帧 QC。独立工作目录 docs/validation/WAR-108/run_V5_clean_frame_20261122/。
- H3 参考视频和模型、旧 A/B 输出均只读；所有新证据新路径，原始媒体 SHA 冻结。

### 25.2 先执行的 Qwen Image 2.1 静态修复

- Eric 本地共享 ComfyUI qwen-image-v1/general 同类工作流，Qwen Image 2.1 Turbo INT8 ConvRot + Qwen3VL-8B INT8 + BF16 Qwen VAE；按序接入上述 0.2s 源图片与 5.4s 同庭院参考图；1024×576、8steps、CFG1、seed1085001。
- Prompt 精确要求将左前景屋檐下的巨大白色半透明高斯抹影恢复为连续瓦片、檐口、木墙、真实植被；其余地标从早期帧保持，后期帧仅提供真实屋瓦和场景参考。
- 唯一一条 Qwen /prompt：8075cd85-2305-4f63-8e12-58ae78940784，真实 History SUCCESS，实测约 61.99 秒；输出 qwen_raw_target.png，SHA256 ffa692175cb67dac9ba243bea63314f03e80538f6ba4ecf8135f49341abd9a02。Hive 单独 GPU lease 已正常释放，队列归零；实际 request/workflow/history、模型/参考/时间与哈希证据见该目录 qwen_* 文件。
- Agent 审片：原白色大块在 Qwen 完整图中消失，出现连续的灰瓦屋顶、檐口、木墙、绿色植被，视觉修复目标单帧达成（QWEN_CLEAN_FRAME_VISUAL_PASS）。但左侧屋顶扩大重塑且植物/边缘形态有改变，**不表示忠实还原被遮挡的真实 3D 几何**。
- 还尝试 CPU 粗掩膜拼回原帧，保存 qwen_local_composite_target.png 和 qwen_target_selection.jpg；粗局部拼接留有残余模糊和边界痕迹，没有达到完整图的干净程度。**V5 Picture 1 选择 Qwen 完整图**，并明确记录其全画面结构漂移风险。

### 25.3 H3 真生成：输入和执行规格（最终结果见 §25.5)

- Video 1 使用原 R0 GS-only（不是已经 H3 修过的 G1）；Picture 1 使用完整的 Qwen 修复 PNG；官方组合格式 [video editing + reference generation]。Video 1 负责单镜头时序、相机/空间与园林地标；Picture 1 提供修复后的屋瓦、木墙、自然植被目标外观。
- V4 模型、Turbo LoRA、seed34001、8steps、141f、24fps、1024×576 保持不变；新增 H3 Prompt 图像职责与目标图两个组合变化，故不能归因为严格单变量试验。
- 唯一一次 H3 /prompt 已被 ComfyUI 确认：039a549c-4f04-4740-89b8-4bb50b918dd4。h3_prompt.txt、h3_workflow.json、before-submit、GPU lease 及后续 history/outcome 全部独立保存；**生成成功并不等于光斑修复成功，必须下列视觉 QC 审阅后才能判定。**

### 25.4 预注册 QC

对齐 R0原片 / V4-B 文字编辑 / V5-Qwen+H3 三者在 0.2、2.1、5.4 秒连续视频及左屋檐 ROI；主要观察白色大斑是否真正被替换，瓦面/檐口/植物有无恢复，桥/篱笆/花丛与原相机运动有无漂移；不能把纯色调或瓦片细节改变当作缺陷移除，也不能将 Qwen 单帧成功外推至全段 H3。后续结论、同步视频与 Canvas 发布另补 §25.5。


### 25.5 H3 真生成、视觉 QC 与 Canvas 结果（2026-11-22；V5 阶段收口）

- H3 真实 /prompt：039a549c-4f04-4740-89b8-4bb50b918dd4，History SUCCESS，SaveVideo 1024×576 / 141f / 24fps / 5.875s，实测生成约 **282.93秒**。独立输出 h3_v5_output.mp4，SHA256 c57cac98f1395b83557ff1580ecb77cc2d427b0d72c5727f74cb5e21779f9057。Hive 独立 H3 lease 在完成后释放；Qwen与H3的推理合计约 **344.92秒（5.75分钟）**，不包括准备、QC、Canvas 发布。ComfyUI 最终队列 0。
- 真实对照证据：V5_contact_three_times.jpg（R0/V4B/V5 全图的 0.2、2.1、5.4秒）、V5_ROI_three_times.jpg（左屋檐局部对应时间点）、V5_triple_synced.mp4（三视频同步回放）、V5_H3_dense_12frame.jpg（每 0.5s 共12帧）及 V5_roof_transition_2p75_to4p25.jpg（2.75–4.25s 密集局部观察）。原视频和 V4 B 均只读且 SHA 校验通过，V5 不覆盖历史。
- Agent 视觉观察：0.2s 和 2.1s 的大块白色半透明 GS 光斑在 V4 B 仍可见、在 V5 则**明显消失**；V5 相应位置出现完整暗灰瓦面、檐口、木墙及植被/地面视觉内容。相比 V4 B 只改动可见瓦片纹理，V5 确实去掉了**白斑本体**。5.4s 的 V5 画面中也未见同样大块白斑；密集12帧未见白斑重新出现。
- 但 V5 **明显重新解释左侧屋顶的形状和尺寸**，并将原白斑附近部分未知内容生成深色地面/屋旁植物；Qwen 单帧本来就有这些改动。主桥、围栏、松树、花丛等大地标基本保留，相机整体平移/推进趋势延续，但没有像素、真值三维、光流或细小相对位置误差保证。约3.5–5.5s 左屋顶从深色较清晰的瓦面逐渐退到较灰、较软的边缘，不能以12帧抽样断言全段材质完全一致或无闪烁。
- 分离验收：**QWEN_CLEAN_KEYFRAME_VISUAL_PASS**；**H3_ARTIFACT_REMOVED_AT_SAMPLED_TIMES / MAJOR_LANDMARKS_QUALITATIVE_PRESERVED / LOCAL_GEOMETRY_REINTERPRETED / PIXEL_GEOMETRY_EXACT_UNKNOWN / FULL_TEMPORAL_QC_LIMITED**。因此总体应写作 **视频级视觉修复阶段性成功（带局部空间漂移及边缘稳定性限制）**，不能写成修复原始 3DGS 数据、忠实还原屋檐真实几何或跨 seed 稳定成功率。单次成功也不保证所有 GS 瑕疵均可这样修复。
- Canvas Agent 远程 API 实测目标 projectId xLMUasAgHWezkFDYIm0_2、已有连接客户端；V5 publish_canvas.py 仅追加6个节点：war108-V5-{title,source-frame,clean-picture,h3-output,sync-triptych,roi}，节点 **40→46**，全部 PASS_READBACK，原V0–V4节点不变。回执 run_V5_clean_frame_20261122/canvas_receipt.json；入口 http://canvas.localhost/canvas/xLMUasAgHWezkFDYIm0_2。
- **方法结论：** 对本次确实有白斑的 GS 源视频，先通过两张同场景时点让 Qwen 生成完整正常外观图，再作为 Picture 1 与原 Video 1 组合，引导 H3 重新解释受损区域，明显优于 V4 的单纯文字描述。由于本次既增加图片又调整 Prompt 引用职责，不能严格证明“仅靠加图片”的因果量。更严格的验证可固定 Prompt/图片组合对照，或在其他 GS 缺陷与另一个 seed 上复核，但不应忽略明显的屋顶结构漂移。
- **后续推荐：** 影片画面只需视觉自然、允许局部补创的情境可优先尝试这一两阶段候选路线；若需要高保真位置/轮廓、精确透视与跨帧稳定，应进一步研究视频级时序掩膜跟踪 + 局部视频 Inpainting，或在上游修整 3DGS splat 浮点和光斑后再出 Video 1。保留 V5 Golden candidate 与失真清单，复杂人物路径和风/水动态仍暂缓。用户在 Canvas 的全片主观审阅可作为下一步独立确认，不由 Agent 三联抽帧替代。

