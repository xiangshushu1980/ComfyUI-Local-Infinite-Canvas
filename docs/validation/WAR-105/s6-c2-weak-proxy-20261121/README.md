# WAR-105｜S6-C2 中性代理、人物尺寸与 H3 弱运动参考实验

执行日期：2026-11-21，Eric，默认团队 WAR。当前状态以本地 h3_run_C2/outcome.json、真实 ComfyUI history、Hive 租约和 Canvas 回执为准；此文档阶段生成先于 H3 完成，不预断画面质量。

## 为什么重做 C

用户已经审阅 A/B/C：A、B 行走比较自然，但 A 的庭院会额外想象木门等并非输入的结构；C 人景比例不合理、运动僵硬、后期穿帮。用户决定**先重做 C**，不重做 A/B：代理的职责降到明确人景大小、朝向、前后、路径、速度、弱摄影机趋势，动作和人物外观由 H3 的人物 Ref 与 Prompt 负责。用户明确指定**女主 1.62m、男主 1.76m，由 Blender 代理的实际几何高度决定**。

## Blender：原 S6 冻结工程未改动

- 输入原件：I:\BlenderAssets\Incoming\WAR105-s6-formal-h3-handoff-20261121\WAR105_S6_dual_walk_B_6s_FORMAL.blend。
- C2 Blender 工程：I:\BlenderAssets\Incoming\WAR105-s6-c2-weak-proxy-20261121\WAR105_S6_C2_neutral_1p62_1p76_6s.blend；同目录 frames/ 共 144 张 960×540、24fps PNG。
- 生成脚本：本目录 c2_proxy_blender.py。原有 S6 Camera、Look-at、人物 Root 关键帧完全不改动；对帧 1、72、141、144 的摄影机、女主、男主 12 个世界位置逐点与旧 S6 evaluated_trajectories_144.json 核对 **PASS（误差低于 0.00015 BU）**，P0→P5、B 中速 0.20 BU/s 与后方跟拍也原样保留。
- 女主领先代理按身高 1.62m 映射到**几何高度 0.72900009 BU**；男主随后代理按身高 1.76m 映射到**0.79200000 BU**；两者高度比 1.08642。脚点各自为本地 z=0，单物体几何高度误差不超过 0.00015 BU。
- 同一中性灰 PBR 材质，两个代理均只有简化头/躯干/四肢几何，去掉所有肢体动作关键帧（每人 limbAnimationCount=0），消除低模模板步态的指示。前后 Root 运动保持，因此空间和方向、速度可视化，但这个视频**不是真实步行动作参考**。
- **重要尺度界限：** 用户确认的是人物目标身高，不代表来源 3DGS 自带可标定米制。使用此前 0.45 BU/m **视觉工作比例**得到 .729/.792 BU，绝非 ground-truth 或 METRIC_CONFIRMED；后续可在用户确认其他尺度后重新计算对应 BU，但原本镜头/路径均冻结。
- preflight/ 三帧和 blender_preflight_report.json 通过；正式 blender_formal_report.json 状态 PASS、frameCount=144、渲染约 42.86 秒。源工程不覆盖。

## H3 参考与 Prompt：C→C2 的联合变化

- H3 输入：Picture 1 = 原 XIA-56 绿开衫女主裁切图（不见咖啡杯）；Picture 2 = 蓝外套男主裁切图；Picture 3 = 同场景无人物庭院第 1 帧；均**复用 S6 已冻结输入路径与 SHA**，未重新生成照片或换场景。
- Video 1 = C2 新代理 Blender 预演。编码到 960×540、24fps、**141 帧 / 5.875 秒**，3 帧截尾适配官方 17n+5 帧网格，不改变前 141 帧；与完整 Blender 144 帧/6秒 MP4 同时保存。文件 SHA、输入名、ffprobe 及路径见 input_manifest.json；原始 PNG/完整动画在 I 盘。
- Prompt 见 h3_run_C2/prompt.txt：明确 **近景后方是 1.76m 蓝衣男性 Subject 2，远处先行是 1.62m 绿衣女性 Subject 1**；Video 1 的匿名同材质灰模只提供**弱的人景比例、前后/面向、相对大小、走速、路线、镜头推进趋势**；禁止复制灰模的冻结手脚、方块身型、僵硬步态、白洞；由 H3 生成真实行走、自然重心和落脚；场景优先来自 Picture 3，禁止想象新门/房间。
- 同 C：H3 Ref2VA INT8、Qwen3-VL、8-step Turbo LoRA、seed 34001、1024×576、24fps、141 帧、res_multistep/simple，无 Guide/First Frame/Last Frame、无音频输入。冻结 workflow.json/preflight.json/SHA 见 h3_run_C2，均是新实验副本，不修改 C 冻结原始工作流。
- **不是单因素消融**：同时改变代理人物几何比例、材质中性化、取消肢体动作和简化 Ref 语义。若质量改善，不能归因某个单独变量；若失败，也不表明 Blender 作为弱空间参考的技术路线不可行。

## 资源、安全与执行回执

- 当前承接时 ComfyUI 原共享服务 active、队列 0/0，hive-resource inspect eligible，租约领取工具来自 docs/agent/scripts/hive_comfyui_dcr.py。
- 本 C2 专属 Hive 真租约在 lease_C2_once/hive-dcr-lease.json；只提交一次 POST /prompt（不重试），prompt id e4ef6022-ba50-42ee-b7c3-befce29cbf69；模型加载与生成期间由独立 runner 轮询历史并每约 90 秒续租，详见 h3_run_C2/runner.log、before_submit.json、submit_receipt.json。
- 只能在 history 确认 finished 后根据 SaveVideo 节点 15 检索 MP4（避免将节点 19 LoadVideo 输入文件错当 H3 输出），并核对 SHA/视频元信息。运行终态核实完成且队列清空后才释放租约，保留记录。
- H3 真正生成的 MP4、首中尾截图和缩小画布预览都将由 postprocess_h3.py 导出；Canvas 脚本 publish_c2_canvas.py 在历史及 SHA 可验证后运行，逐项回读项目 ID 和节点，不覆盖 S6 C 原件。

## C2 实际执行结果与对照（2026-11-21，机器已完成、人工审阅待确认）

**成功执行**：ComfyUI prompt id `e4ef6022-ba50-42ee-b7c3-befce29cbf69`，真实 `/history` 返回 status=success、completed=true，输出只从 **SaveVideo 节点 15** 检索，不使用节点 19 LoadVideo 的 Blender 输入。真实 H3 源为 `/home/sean/projects/ComfyUI/output/WAR-105/S6-C2/C2_neutral_1p62_1p76_seed34001_00001_.mp4`，SHA256 **`a1bac1fa17ebee660bfbe793898e754e60a403f4fb0f4cda28c2a306f3faacfc`**，ffprobe 证实 H.264 1024×576 / 24fps / 141 帧 / 5.875s。GPU 实际任务约 **268.6 秒**，Hive 租约 **已成功释放**，服务未重启或清队列。相关 `h3_run_C2/history.json`、`outcome.json`、`postprocess_receipt.json`、`lease_C2_once/`、runner.log 保存，真实 MP4 与原始 PNG/Blend 保存在 I 盘。

**C2 原输入证据**：新 141 帧 Blender Video 1 输入名 `WAR105_S6_C2_video1_neutral_141f_24fps.mp4`，SHA256 `4ae444886c9d8c36e23bebb56c5ef6cb2e5d76739c4d77ff3a6b41cc96a21dc5`；完整 144 帧 Blender 预演 SHA256 `c9356ea40224d6a19aa7018bd5db4298f81f5e933202782083e91142d0290c6f`。Prompt SHA、workflow SHA 和三张不变人物/环境 Ref 的路径与 SHA 在 `h3_run_C2/preflight.json`，用户指定 1.62/1.76m 及场景视觉 0.45 BU/m 明确区分。

**多时间点审阅**：额外从旧 C 与新 C2 的各自真实 SaveVideo 视频提取 **12 个时间点**（0.12s 至 5.50s），原始帧与联系表 `C_12frame_temporal.jpg`、`C2_12frame_temporal.jpg`，来源 SHA 记录 `temporal_qc_receipt.json`。助手初步观察：

- C 旧版在首中尾大多为 **蓝衣男主在前、绿衣女主在后**，并有僵硬或比例不自然的现象（后者由用户反馈）。
- **C2 前段成功恢复了绿衣女主在前、蓝衣男主在后**，相对人景尺寸视觉上更合理，外观为真人而不是灰模，保留木桥、竹篱、石板、粉花等已知庭院结构。
- **C2 中后段仍失败**：约 2.5s 以后两人距离收窄/重叠，男主在画面中逐渐超过女主；至末尾两人前后关系未稳定维持，人物遮挡和落脚自然性仍需用户完整观看确认。不能宣称身份/Blocking 通过，也不能据此认为 H3 已学会严格的代理比例与行进速度。
- C2 场景看起来没有再引入 A 版多出的室内大木门/入口，仍有高斯背景白区和细节纹理，未完成真实人物与场景碰撞/光照修复。自然步态是否比 C 显著改善须用户观看完整 MP4，而非只凭抽帧判断。
- 因 C2 同时修改人物几何、材质、局部动画及 Prompt，所以“C2 前段改善”**不能归因为单独某项因素**；一场景、一 seed 各一次仅能建立候选研究观察，不构成普遍有效性声明。

**Blender 工程独立重开审计**：`reopen_audit.log` 表明源 Gaussian 1,801,850 点、144f/24fps、两个 Root 存在准确 0.729 和 0.792 BU 代理高度，12 个 mesh 无 limb 动画 Action；已冻结源 S6/S5 不覆盖。

**Canvas Lab 发布**：原浏览器一度在 17:28 断开 SSE，Canvas Agent API 500 返回“没有已连接画布”；没有重试有副作用写入。当时仅尝试只读查询而失败，`publish.log` 为失败证据。随后在 Eric 重新打开**原默认 Chrome profile 的原项目 URL**，SSE 恢复，确认 Canvas project `coD6mFizSohl4Bl0sx_mm`「无限画布 3」，旧数据仍 90 节点且原 C 视频节点存在，才通过 `publish_c2_canvas.py` 一次性新增 8 个节点；正式 API 回读 **90→98 节点 PASS**。包含旧 C H3、新 C2 H3、C2 Blender 视频和各自首中尾、实验 Markdown、审阅卡。原有节点均保留，详细节点 ID/来源见 `canvas_intent.json`、`canvas_receipt.json`，`publish_after_reconnect.log`。

**判定**：C2 H3 技术执行/可复现证据完成；C2 画面效果**部分改善、明显未全部通过**；当前是 `AWAITING_USER_VIDEO_REVIEW`，不可将身份顺序、步态、接触或准确比例标为验收成功。下一步优先看 Canvas C/C2/Blender 三条完整视频；再考虑是否分别隔离“人物颜色身份暗示”与“参考视频对走位的控制”，或使用距离曲线/角色语义锚点补充运动参考，**不自动追加 GPU 轮次**。

## 下一阶段 C3｜仅头部和朝向的极简代理（用户决定，尚未执行，2026-11-21）

### 用户审阅反馈（覆盖前文 C2 的“待用户审片”状态）

用户已经审阅 C2，明确表示**此前关注的总体视频效果/人物外观等满足当前要求**，但指出**新视频的人物移动路线与 Blender 参考视频差得较多**。旧 C 及此前实验还存在动作僵硬、路线破损、后续人物不动（或冻结）等问题。这说明当前最需要优先攻克的不是再优化外貌，而是**保留输入路线上持续自然行走、不破损、不停顿**。用户没有宣称角色轨迹、全程动作或脚底接触均已验收通过。

### 已确认的下一轮方向

实验名称：**WAR-105 S6-C3｜Head + Facing Minimal Proxy**。**尚未创建/渲染 C3 Blender 视频，尚未提交 C3 H3，也未修改生产代码。**

- **保留现有“有问题”的路径**：仍使用 S5/S6 的 P0→P5 轨迹、B 中速 0.20 BU/s、原 Camera 36mm 跟拍/时长，**不要在这一轮修复、重画或平滑路径**。这有利于观察 H3 对路径本身的遵循程度；“路线破损/穿帮”列为评审关注点而非允许结果。
- **代理物再次极简化**：不再使用 C2 的身体、四肢、服装/灰人形态；每人仅用**一个代表头部位置的简模标记 + 清晰的面向方向提示（例如小箭头/前向楔形）**，持续沿原人物 Root 位置行走。**绝不制作/保留四肢动作关键帧或僵硬人偶动画**，不增加身份颜色暗示。标记不能被 H3 当成最终人物的头/面部或身体。
- **比例继续沿用已经讨论的 1.62m 女主 / 1.76m 男主**：用已知 C2 世界站位和视觉尺度假设 0.45 BU/m 在对应人物头部位置/标注中**表达身高**，但由于 C3 只有头和朝向标记、没有完整实体，不能用“头球的直径”冒充真实人物总身高；优先让摄像机投影的标记位置代表身高和路径锚点。原高斯场景真实米制未标定，不宣称已验证实际物理比例。
- **输入 Reference 维持固定**：Picture 1=女主外观、Picture 2=男主外观、Picture 3=无人物庭院；Video 1=由极简头部/面向标记产生的 Blender 参考视频（截为 141 帧/24fps），保持 seed 34001 / 8-step / 1024×576 / H3 Ref2VA 条件，以便与 C2 可比；逐项保存真 SHA 和 Input/Output。
- **Prompt 重点改为动作自然且持续、轨迹尽量按视频**：视频作为两人沿原路线的相对位置、前进方向、步速、先后关系、弱跟拍趋势的参考；但**不参考代理物的外观或“头球漂移”作为动作模板**。H3 应自行生成连贯、放松、自然的步态（自然脚步与重心）、持续走到片尾、后续人物不停住/不原地冻结，避免不合场景的动作和空间/尺度突然跳变；同时要求路线接近 Video 1 的路径，但不声称这是硬轨迹控制。明确不能为“自然”而彻底丢失参考路线。
- **对照重点**：①C2 与 C3 人物轨迹偏差（按 0/中/末段及 12 帧抽样或图像位置标注），②两人前后距离与是否停住，③人物面向和尺寸，④动作是否更自然且无后段穿帮，⑤场景和弱 Camera 是否继续保留。优先从完整视频判定，而不只看首中尾。
- **执行边界**：下一对话依据项目 Skill 检查 Eric 当前服务/已有冻结工程/Hive 资源；独立复制 C2 基线生成 C3，预检 3 帧、正式 144 帧 Blender，压缩 141 帧 Video 1，**只运行一条 C3 H3**，保存 ComfyUI 真 SaveVideo、history/lease/hash、实际视觉对照，发布到 Canvas Lab 原「无限画布 3」，不覆盖冻结 S5/S6/C2 节点与媒体。不扩成新场景，不做大量抽卡。
- **已知风险**：H3 是弱视频参考，未必能从只有头/方向的 Video 1 正确推断人体步伐和脚底位置；“路线遵循”和“自然动作”可能有冲突。本次是一种新输入语义的最小实验，不预设成功；C3 与 C2 同时改变代理几何/提示词，不能视为严格单因素因果证明。

### 新对话必要入口

- Linear Issue：`WAR-105`（状态 In Progress，Eric 本地正文为权威）。
- 当前 C2 权威目录：`docs/validation/WAR-105/s6-c2-weak-proxy-20261121/`。
- 路径与机位冻结依据：`docs/validation/WAR-105/s5-dual-walk-follow-20261121/README.md` 和 `docs/validation/WAR-105/s6-h3-handoff-20261121/evaluated_trajectories_144.json`。
- 已验证 C2 Blender 源工程：`I:\BlenderAssets\Incoming\WAR105-s6-c2-weak-proxy-20261121\WAR105_S6_C2_neutral_1p62_1p76_6s.blend`。
- H3 可复用脚本：C2 下 `prepare_c2_h3.py`、`run_h3_once.py`、`postprocess_h3.py`、`publish_c2_canvas.py`，必须建立 C3 **独立副本并确认输入变化**。
- Canvas Lab 已连接画布项目 ID `coD6mFizSohl4Bl0sx_mm`，截至上一轮 API 读回 **98 节点**；任何新对话必须现场重新核对已连接画布与节点数，不能直接假定。

## 人工评审重点与下一步

1. C2 是否正确恢复**女主在前、男主在后**，且整个视频不交换？
2. 人物相对场景/彼此的身高与比例是否比 C 好？是否在临近末尾突变？
3. 人物动作是否由 H3 自主生成更自然的步态，抑制低模僵硬和脚滑/穿帮？
4. 庭院石板路、拱桥、竹篱、粉色花木和弱前推是否稳定？是否创造了场景外的新物体？
5. 白色高斯空洞/浮点有无遗留？比较时以 Blender、旧 C 和 C2 三条实际视频为准，不以单帧截图代替整段审片。

**状态规则**：机器输出 PASS 不等于导演/人物动作验收 PASS。用户在 Canvas 观看之前不把 C2 视频记为视觉通过。若有效，后续考虑把代理高度与视觉场景比例设为前置审阅产物；若无效，分离视频与图片参考策略，不继续盲目加长 Prompt。已有现成 Mesh 场景方向仍按 docs/study/scene-asset-first-director-strategy-20261121.md 保留，当前先收口此高斯试验。
