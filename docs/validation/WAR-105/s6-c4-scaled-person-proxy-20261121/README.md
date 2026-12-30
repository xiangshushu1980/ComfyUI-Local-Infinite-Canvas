# WAR-105 · S6-C4 固定全高人形代理 → H3 最小验证

2026-11-21，Eric。用户决定在独立空白 Canvas Lab 画布只运行一条 H3 验证。旧 S5/S6/C2/C3 资料、画布节点和原始工程不覆盖。

## 目标与范围
验证**给定场景视觉尺度 + 代理完整站立高度与轨迹**能否通过 H3 弱 Video 1 参考约束真人相对庭院的比例、前后关系和持续移动。不再继续缩减成 C3 的浮动头/方向三角。H3 只自行补完真人外观、手脚与自然步态，不新增建筑或更换场景。实验不旨在数值标定来源 3DGS 的物理米制。

## 冻结空间约束
- 来源 Blender：`I:\BlenderAssets\Incoming\WAR105-s6-formal-h3-handoff-20261121\WAR105_S6_dual_walk_B_6s_FORMAL.blend`
- 角色尺寸：女主 1.62m → **0.729 BU**，男主 1.76m → **0.792 BU**；以旧阶段 **0.45 BU/m 的视觉候选**计算。它不是通过真实测绘确认的场景米制。
- 人形简模：每人 3 个中性灰 Mesh：锥形躯干、头部球、极小圆形朝向提示；根节点脚底到头顶的真实 mesh 高度分别 0.729 和 0.792 BU，**无手脚动画/关键帧**。Root 动画使模型持续沿路径移动，朝向由原 Root 控制。
- 路线原 P0→P5、B=0.20 BU/s、相机 36mm/Look-at，未修正路径；核对 S6 的 1/72/141/144 帧共 12 处角色/摄影机世界坐标，误差均 <0.00015 BU。
- 原庭院 3DGS 1,801,850 高斯点；Blender 5.3 Windows EEVEE 960×540/24fps/144f 实际渲染通过（`blender_formal_report.json`）。3 帧预检 `preflight/` PASS。
- 代理工程：`I:\BlenderAssets\Incoming\WAR105-s6-c4-scaled-person-proxy-20261121\WAR105_S6_C4_scaled_person_proxy_1p62_1p76_6s.blend`，对应 `frames/` 144 张 PNG；脚本 `c4_proxy_blender.py`。
- 生成输入 Video 1：`/home/sean/projects/ComfyUI/input/WAR105_S6_C4_video1_scaled_person_proxy_141f_24fps.mp4`，141f/5.875s；SHA256: `d23c2477d4c26be49c5548c5e76cf4101372435e2968dfd01db81d5f0f25ff32`。
- Blender 144f 完整视频 SHA256: `547555a5ec9d9799afe4765c782caa2e59f16d4f8560f91e3553586432fcbccb`。

## H3 输入
- 同 S6 图片 Ref：女主绿开衫，男主蓝外套，庭院无人场景；图源与 SHA 见 `h3_run_C4/preflight.json`。
- 同 S6/C2/C3 H3 Ref2VA、Qwen3VL、Turbo 8-step、seed 34001、8 steps、1024×576、24fps、141f、res_multistep/simple，无 Guide 或 首末帧。
- 唯独更改 Video 1（固定完整高度人形运动参考）和提示词（职责明确地强调全高比例、路径、自然持续行走、不得想象门及新建筑）。不是严格单变量实验。
- Prompt/Workflow 的 SHA、来源和输入文件 SHA 见 `h3_run_C4/preflight.json` 和 `input_manifest.json`。
- GPU 单条执行：Hive 真租约 `lease_C4_once/`；ComfyUI prompt ID `25f522e0-953f-4b2a-a889-9fd427c1d56f`。核验必须使用 `/history` 节点 15 SaveVideo，节点 19 是输入。
- 新 Canvas project ID `0IUCMQLGZknVwSKr2durI`，先核实当前画布再发布；旧画布 `coD6mFizSohl4Bl0sx_mm` 完全不修改。

## 结果与审阅
执行状态：Blender 144/144 帧 PASS；H3 SaveVideo 真实编码 PASS；**导演效果 FAIL（场景幻觉与 Blocking 偏离）**。
重点审阅 C4 Blender 与真实 H3：两人相对庭院尺寸，女前男后，P0→P5 路线偏差，2.5s 以后是否持续移动与自然迈步，是否新增门/建筑。若仍偏移明显，将弱视频参考的轨迹约束能力记录为未通过，不无限循环改 Prompt。


## H3 真实执行终态与画布发布（2026-11-21）
- H3 ComfyUI prompt: `25f522e0-953f-4b2a-a889-9fd427c1d56f`；`/history` success/completed true；真实 SaveVideo **节点 15** 输出，节点 19 是输入而非生成。
- 原始生成：`/home/sean/projects/ComfyUI/output/WAR-105/S6-C4/C4_scaled_person_proxy_1p62_1p76_seed34001_00001_.mp4`。
- 实际输出 SHA256 **`73dfa434b3aa746f7b3d10f201a3d2382477e0c65aad8ba06327d5fcb1489b35`**；ffprobe H.264、1024×576、24fps、141f、5.875s；单条推理约 **290.7 秒**。归档在 `I:\BlenderAssets\Incoming\WAR105-s6-c4-scaled-person-proxy-20261121\H3_results\C4\`；预览 `S6_H3_C4_SaveVideo_canvas.mp4`，三帧采样 `S6_H3_C4_SaveVideo_filmstrip.jpg`。
- Hive GPU 真租约 `ff4d1bd3-9368-4f7f-9585-8563acbf70ba`，已在任务结束、ComfyUI 队列归零后释放。仅提交一次，没有重试。
- 新画布 project `0IUCMQLGZknVwSKr2durI`，API 读回 **0 → 6 节点 PASS**，包含 Blender 预演视频、真实 H3、两份首中尾、说明及审阅清单。回执 `canvas_receipt.json`；旧项目 `coD6mFizSohl4Bl0sx_mm` 无写入。入口 `http://canvas.localhost/canvas/0IUCMQLGZknVwSKr2durI`。

## 助手初步视觉审阅（与 Blender frame 1/72/141 对照）
- **场景结构未通过**：Blender 预演从始至终只有花园石板路、竹篱、花木和桥；H3 开头明显生成庭院 Ref/Blender 不存在的室内房间和开着的玻璃门/门框，镜头相当于从室内向花园移动。中段仍有门框，后段才更多露出花园。
- **前后关系未通过**：冻结 Blender 是女主先行、男主在后；H3 中段可见绿衣女性在蓝衣男性后面，末段男主仍在更前方，人物左右走位也变了。因此 Video 1 没有锁定两条轨迹及女前男后。
- **尺寸目标未获验证**：Blender 代理本身全高 0.729/0.792 BU 确定无误，但 H3 输出没法仅凭三帧证明真人严格匹配目标身高/人景比例。缺少独立深度或像素标定，不能称尺寸通过。
- **运动连续性仅部分可见**：首/中/末三帧姿势和地点变化证明有总体移动，无法仅凭采样判断是否全程自然迈步、无脚滑/停顿。完整成片仍需连续观看。
- **判断**：此结果足以否定“给固定身高的可视人形代理，H3 就会可靠保持原场景及严格走位”的强假设。作为一场景一 seed 单条样本，只能判断本次失败，不等同断言 H3 在任何设置都无法达成。按照用户决策，**不再为弱视频参考方案追加 GPU 抽卡**，保留证据，结束此最小轮次；如需硬空间轨迹，应另行研究更强条件/后处理方案。

## 可追溯性
- Blender 执行：`blender_preflight_report.json`、`blender_formal_report.json`、`formal.log`、独立 .blend、144 帧。
- H3：`h3_run_C4/preflight.json`、`workflow.json`、`prompt.txt`、`history.json`、`outcome.json`、`postprocess_receipt.json`、`runner.log`。
- GPU：`lease_C4_once/`；画布：`canvas_intent.json`、`canvas_receipt.json`、`publish.log`。

## 2026-11-21 新对话接续：输入污染诊断与千问三待确认

**当前暂停，不再运行新 H3 或改动工作流。** 用户认为 C4 的 Blender 预演与 H3 成片镜头差距过大，不能简单认定模型运动控制必然失败；应先核验输入是否按预期使用。用户最后提出“你直接用千问三生成，呃…”，语句未完整说出；上一轮助手追问是“千问三抠人物/生成无背景人物参考”还是“千问三直接生成视频”。**用户未回答这个二选一，新对话必须明确生成对象，不要把未完成的语音句子当作授权推理或图像生成。**

### 已核验的 C4 实际输入与节点连线（不是猜测）

原始 workflow：`h3_run_C4/workflow.json`；提交后的实际 history：`h3_run_C4/history.json`；Prompt：`h3_run_C4/prompt.txt`；资源、输出哈希见本目录上述章节。

- Picture 1，`/home/sean/projects/ComfyUI/input/WAR105_S6_20261121_picture1_woman_lead.png`：425×398 RGB，女主绿开衫，**完整人物裁切中仍带室内墙面、窗、桌椅**，SHA256 `0db06fb77dee17283b43addd4b1a22da179560be096d1711e2970995d3ad5957`，节点16→节点5的 `ref_images.ref_image_0`。
- Picture 2，`/home/sean/projects/ComfyUI/input/WAR105_S6_20261121_picture2_man_follow.png`：451×381 RGB，蓝外套男主，**仍带室内窗、室内背景**，SHA256 `d9ea2cfa7691f3c0352555e5635c8963e49031271a7bfa6787a4efb0d151d6e8`，节点17→`ref_images.ref_image_1`。
- Picture 3，`/home/sean/projects/ComfyUI/input/WAR105_S6_20261121_picture3_courtyard_cleanplate.png`：960×540 RGBA，原 Blender 庭院第1帧，无人物，**无室内房间/玻璃门**，SHA256 `71c80efaf9737115dfea9af6572d2b1b78c0d5ac7ce717b8867ddbe6fca195c6`，节点18→`ref_images.ref_image_2`。
- Video 1，`/home/sean/projects/ComfyUI/input/WAR105_S6_C4_video1_scaled_person_proxy_141f_24fps.mp4`：960×540/24fps/141帧/5.875s，原庭院两个人形代理及相机跟随，SHA256 `d23c2477d4c26be49c5548c5e76cf4101372435e2968dfd01db81d5f0f25ff32`，节点19 LoadVideo→节点20 GetVideoComponents→节点5的 `ref_videos.ref_video_0`。
- 所有参考进入 ComfyUI `MiniMaxH3ReferenceToVideo` 节点5，再进入采样/解码及节点15 SaveVideo。节点5同时接 CLIP、Video VAE、Audio VAE； `ref_image_size=match`；1024×576/141f；seed34001、8step。无 First/Last Frame、单独人像抠图/蒙版或摄影机/路径硬控制节点。接线顺序**核对正确，未发现交换**。
- 实际源码 `/home/sean/projects/ComfyUI/comfy_extras/nodes_minimax_h3.py` 的 `MiniMaxH3ReferenceToVideo.execute` 将**完整参考图**作为视觉输入，并经 VAE 编码为参考潜变量；视频也经 VAE 编码，且 Qwen 视觉部分按约 **2 fps** 采样视频帧。**Prompt 写“Pictures 1/2 only for identity”“DO NOT create doorway”不等于模型机制真的屏蔽了室内背景**；Video 1 是生成参考而不是逐帧重绘/替身替换硬约束。
- H3 输出首段出现室内房间和玻璃门框，但 Picture 3 与 Blender Video 1 都没有。人物 Ref 里的室内环境是**高度可疑污染源**；仍属因果假设，尚无单因素重新实验，不能宣称唯一来源。输出里保留白色柱状代理/门柱的解释也仅是假设。

### 下一步（仅在用户明确后执行）

1. **先确认千问三的用途**：用户可能打算使用 Qwen Image 3（或其指称的“千问三”）为两位人物制作无背景/统一中性背景的干净 Ref；也可能指生成其他输入或直接视频。必须确认具体模型/生成对象，不自行替换成 H3 等其他模型。
2. 若是准备人物 Ref，优先确认人像身份、服装一致性以及背景是否确实消除；保存原图、变换输出与 SHA、实际 Prompt/工作流，再核对 Video 1 与三张图。不要未审先提交 H3。
3. 若获授权重测，只单条控制变量，仍复用 C4 原 Blender、原庭院、相机及轨迹；一轮测试后对比**新门框、双人前后关系、人物大小、代理残影**。如无必要不再耗 GPU。
4. 新画布（**不同于旧106节点画布**）：`http://canvas.localhost/canvas/0IUCMQLGZknVwSKr2durI`，已读回6节点，Blender和H3并排；原旧画布ID `coD6mFizSohl4Bl0sx_mm` 未改。C4 真 H3 输出 `/home/sean/projects/ComfyUI/output/WAR-105/S6-C4/C4_scaled_person_proxy_1p62_1p76_seed34001_00001_.mp4`，SHA `73dfa434b3aa746f7b3d10f201a3d2382477e0c65aad8ba06327d5fcb1489b35`。
5. 尺度约定：女1.62m对应0.729 BU、男1.76m对应0.792 BU，当前0.45 BU/m只是**视觉工作候选**，未获 USER_VISUAL_APPROVED/真实物理米制；标准1.73m的人物应为0.7785 BU（仅按该候选比例）。尺寸在Blender确定不等于H3自然服从。

## 2026-11-21 用户补充：下轮输入、提示词与 Canvas 呈现规范

- **重要接续背景**：C4 的验证目的、完整输入和参数已经在本文件「目标与范围」「H3 输入」「已核验的 C4 实际输入与节点连线」记载。现阶段先查人物 Ref 背景污染，不改变「输入正确接线≠参考职责已隔离」判断；不要把它误记为已证因果。
- **Canvas 文本节点排版**：说明/提示词/参数文字框应按实际内容自适应宽高，避免不必要的宽大空白或任意宽度；先使用现有 Canvas 节点 API 可支持的尺寸与布局策略，实际界面行为需要验证，不为排版改动历史冻结实验。
- **Canvas 视频审阅**：用户希望直接摆放可播放的 Blender 输入视频和 H3 输出视频（适合并排对照），不需要首/中/末三帧 filmstrip 或额外截帧图。历史证据里的采样图仍保留，但新的审阅展示默认不放。
- **H3 Prompt 原则**：尽量少写限制性/否定式提示（例如「禁止室内」「不要生成门」），使用简明的正向职责说明：Picture 1/2 为人物外观/服装参考；Picture 3 为庭院环境参考；Video 1 是人物相对尺度、位置、前后、移动路径/方向及摄影机的**弱**视觉/运动参考，不是精确硬控制。必要时用简短自然语言说明双人动作（例如沿路自然持续行走、欢送）；输入未提供的事实/动作不编造、不增加约束。保留模型自由补全自然步态及未规定的细节。
- **后续操作边界**：本条仅记录展示与提示词原则，未授权千问或 H3 的 GPU 生成；先核实具体 Qwen 模型及用于制作何种干净人物 Ref，待确定后再决定是否重测。原 Blender 3DGS 庭院、人物高度、P0→P5、0.20 BU/s、36mm 相机、已有视频与 SHA 保持不变。

## 2026-11-21 · S6-C5 干净人物参考复测（已执行）

用户授权：无需再次审批两张人物参考，直接处理并运行单条 H3，生成后将 Prompt、参数、人物参考及 Blender/H3 可播放视频放到画布。延用 C4 庭院、女 1.62m/0.729BU、男 1.76m/0.792BU、P0→P5、0.20BU/s、36mm 相机及 141 帧 Video 1。Picture 3、seed 34001、8 steps、1024×576、24fps 保持一致。

- Picture 1：原绿开衫女性经 OpenCV GrabCut 前景提取，改为中性灰背景。ComfyUI input/WAR105_S6_C5_clean_person_1.png；SHA256 7bf030690fdcb8b06cc15766a665c4f7afa7b8411369638e7c90e7634c6dfd7d。
- Picture 2：原蓝外套男性初次 GrabCut 错删身体，提交前改为手工多边形软边遮罩，保留外套及手臂，背景灰色；肩部附近仍可能保留原背景细边，不能称完美抠图。ComfyUI input/WAR105_S6_C5_clean_person_2.png；SHA256 4387f45f5c8f95cf83474258cb430b2388a2a3f55e7e53d966d81852fb4ddeff。clean_ref_manifest.json 的男图 method 为初稿，最终制作方法以本节更正为准。
- Prompt：简洁正向角色职责说明，全文 h3_run_C5_cleanrefs/prompt.txt。人物 Ref 与 Prompt 同时更改，因此不是严格单变量实验。
- 证据：同目录 h3_run_C5_cleanrefs/ 中 workflow.json、preflight.json、before_submit.json、submit_receipt.json、history.json、outcome.json、canvas_receipt.json；执行日志 h3_c5_execution.log。C4 原资产未覆盖。
- Hive GPU 真实租约 770ab55f-cca1-4cf3-a79f-b516a69db9ba 已释放；ComfyUI prompt ID 3b5fc031-fa8d-4ca2-bf76-3a90513f6a9a，实际节点15 SaveVideo /history success。
- H3 原输出：/home/sean/projects/ComfyUI/output/WAR-105/S6-C5/C5_clean_person_refs_seed34001_00001_.mp4；SHA256 6ec01fa3284b8c632b4b92a15adc678a440bf101fd78917daf27db2fc10bf087。
- Canvas：C4 独立项目 0IUCMQLGZknVwSKr2durI 新增7节点，回读 4→11 PASS；两张人物图片、实际 Prompt、参数与审阅说明、Blender/H3 两个可播放视频；没有新增首中尾图片。入口 http://canvas.localhost/canvas/0IUCMQLGZknVwSKr2durI。
- 当前状态：机器执行与画布发布 PASS；导演视觉效果仍需用户直接播放完整视频验收，重点检查室内/门框、男女前后关系、路线、比例、自然动作和代理残影。不得将机器执行成功等同视觉通过。

## 2026-11-21 · C5 审阅补充：Picture 3 与 Shot Guidance

用户确认 Picture 3 是庭院参考，要求在画布显示；并指出实际 C5 Prompt 的 Video 1 仅以笼统的 weak visual reference 描述，缺少具体 Shot Guidance。经核对，C5 已执行 Prompt 确实只有 subject_definitions / summary / reference_guidance / overall_soundscape，没有单独 Shot Guidance。已通过 Canvas Agent 正式 API 将**实际 Picture 3 庭院输入图**及**明确标为提案、未用于 C5 的 Shot Guidance**增补进原独立画布，节点数 11→13，读回 PASS；Picture 3 SHA256 71c80efaf9737115dfea9af6572d2b1b78c0d5ac7ce717b8867ddbe6fca195c6。提案强调 Video 1 的镜头起始、中段推进、结尾、人物前后/画面比例与路径方向的视觉参考作用，保留弱约束边界。提案文件 `h3_run_C5_cleanrefs/shot_guidance_proposed.txt`，回执 `h3_run_C5_cleanrefs/canvas_picture3_shot_receipt.json`。**本次仅修改画布展示与研究说明，未改已执行 Prompt、工作流、输入或视频，未提交 GPU。**

## 2026-11-21 · C6 候选：移除 Picture 3，场景与镜头均参考 Video 1（未运行）

用户审阅 C5：两人及庭院可辨，但生成镜头与原 Blender 参考明显不一致；认为 Video 1 没有实现预期镜头指导，决定下一候选去掉 Picture 3 独立庭院图片，使 Video 1 同时提供庭院环境、空间、人物运动及摄影机镜头参考。保留 C5 历史真实输入的 Picture 3 和原始成片证据，不将历史节点误删或改写。

已核对 Eric 实际 `ComfyUI/comfy_extras/nodes_minimax_h3.py`：`MiniMaxH3ReferenceToVideo` 接受独立的图像/视频参考，图像与视频通过 VAE 进入 ref_blocks；视频的 Qwen 视觉输入约以 2fps 采样，**属于参考条件，不是轨迹/摄影机逐帧硬约束**。因此不能直接得出“Video 1 未被模型使用”，但本次 C5 的输出没有满足镜头遵循目标。去掉 Picture 3 减少背景来源冲突，但无法仅凭 Prompt 保证镜头复制。

已准备只读/待审候选：`h3_run_C6_video_scene_only_proposal/workflow_proposed.json`、`prompt_proposed.txt`、`proposal_manifest.json`。节点5的 `ref_images.ref_image_2` 解除连接，同时删除孤立节点18；保留 Picture 1/2、Video 1 及其他参数；提示词明确 Video 1 作为唯一庭院视觉来源，在 `shot_guidance` 描述镜头起点、向前跟拍、中途构图变化、人物前后、与参考结尾构图相应的收尾。**本轮移除图片并更新提示词两项同时变化，不是严格单变量实验；当前不提交 GPU，亦未修改 C5 实际工作流/视频。** 如要求进一步区分因果，可分别对比只移除 Picture 3 与只增加 Shot Guidance 的候选，但不默认追加耗时的 H3 抽样。

## 2026-11-21 · S6-C6 Video 1 唯一场景/镜头参考实验（执行中）

用户授权直接以 C6 候选两张干净人物图与 Blender Video 1 生成 H3，并要求从此实际提示词在生成前先放画布。C6 删除 Picture 3 对节点5的引用和孤立节点18；保留 C5 Picture 1/2、原 C4 141f Blender Video 1、seed34001、8steps、1024×576、24fps、Blender 摄影机与人物坐标轨迹。新 Prompt `h3_run_C6_video_scene_only_proposal/prompt_proposed.txt` 用 `shot_guidance` 强调参考视频镜头起点、前进过程、人物前后/画幅比例与结尾构图，Video 1 同时作为庭院视觉来源。图片移除与 Prompt 修改是联合干预，**非严格单变量实验**。

Canvas `0IUCMQLGZknVwSKr2durI` 已先发布**本次实际提交** Prompt 和关键参数，13→15 节点回读 PASS。Hive 租约 `1ef34254-76eb-453d-b09c-b6dfd2a37f19`，ComfyUI prompt ID `de3425dc-4360-4b37-a712-4d1c52f74090` 已取得单次提交回执。后续必须以 `/history` 节点15 SaveVideo 终态、输出文件 SHA、租约释放及 Canvas 回执确认结果。完整执行与后续状态证据保存于 `h3_run_C6_video_scene_only_proposal/`，原 C5 与 C4 不覆盖。实验结论要区分场景识别、镜头角度、人物 Blocking/尺度和连续性。

### C6 执行终态与初步审阅（2026-11-21）

C6 H3 单次实际执行成功：ComfyUI prompt `de3425dc-4360-4b37-a712-4d1c52f74090`，节点15 SaveVideo `/history` success，文件 `/home/sean/projects/ComfyUI/output/WAR-105/S6-C6/C6_video_scene_shot_guidance_seed34001_00001_.mp4`，SHA256 `c8042ee1c0a144c1fa0754b9957173ac9955eff25b3f967562c70daf9114c85e`；1024×576、24fps、141 视频帧。Hive 租约 `1ef34254-76eb-453d-b09c-b6dfd2a37f19` 已释放。Canvas 同项目已在生成前发布实际 Prompt/参数（13→15），生成后添加两条可播放 Blender/H3 视频并回读（15→17）PASS；无新三帧采样图节点，旧 C4/C5 历史证据不覆盖。证据 `h3_run_C6_video_scene_only_proposal/{execution_freeze,before_submit,submit_receipt,history,outcome,canvas_prompt_receipt,canvas_video_receipt}.json` 和 `execution.log`。

**助手视觉审阅（仅内部对照抽样 0.25s/2.8s/5.55s，完整连续运动待用户查看）**：与 Blender 原镜头相比，H3 仍引入左侧建筑和木框玻璃门，起始从房屋门口看庭院；Blender 原镜头是庭院高处俯视的镜头。H3 的构图/视角/镜头轨迹明显不一致，Video 1 没有达到期望的镜头指导效果；画面保留可见的灰色柱状球头代理（中后段仍明显），出现代理物泄漏。中后段人物更接近并行，而不是 Blender 原女前男后小路队形；人物衣服与大致场景风格可辨。稀疏帧无法断言全程步态或精确人物高度，须以完整视频人工审阅。**结论：机器生成 PASS / 导演场景和镜头控制 FAIL / 代理残影 FAIL，非严格单因素，不应把这一条解释为 Video1完全没被编码。**

本轮已使用两张清洁人物 Ref + Video 1（无 Picture3）并具体化 Shot Guidance，仍未解决场景幻觉和镜头偏移。建议停止同一弱 ref2va 组合的 Prompt 抽样，讨论加强摄影机控制的机制，例如视频编辑/视频到视频条件、首帧/多帧强约束、独立人物替换/合成等，不擅自发起更多 GPU。需要用户直接在画布审片，尤其确认完整镜头连续性与人物动作。

## 2026-11-21 · C6 失败后的官方规范与替换路径复核（研究，未生成）

用户指出 C6 的 Video 1 定义没有把两个灰色代理各自映射到 Picture 1/2，目标实际是**保留 Blender 原视频的庭院和摄影机，只把两个灰代理换成真人**。本轮复读 Eric 保存的 S6 A/B/C 与 C6 Prompt，并检索 MiniMax 官方 H3 Ref2VA Guide、官方 H3 Skill、ComfyUI Wan VACE 与 Diffusers Wan-Animate 文档。

- **核实：C6 Prompt 有职责缺口**：虽然文字提到 `two moving person proxies`，但 `<Subject 1>`/`<Subject 2>` 只指明图像和身高，没有绑定 Video 1 中的**领先代理→女主**、**跟随代理→男主**，没有将原视频“保留环境/摄像机/时间与轨迹、只替换代理外观”表达为任务的主轴。
- **核实：C6 不符合官方推荐 Ref2VA 六节结构**：实际为 `subject_definitions`、`summary`、非标准 `shot_guidance`、非标准 `reference_guidance`、`overall_soundscape`，缺官方 `retention_analysis` 与 `detailed_description`，也没有 `[reference generation]` 等任务类别前缀。官方要求 `<Subject N>` 表示具体人物/场景/动作等可见内容，`<Video N>` 是整段视频结构来源，并明确 `fully_preserved`、`attribute_transfer`、`weak_reference` 等关系。资料： https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md 及 https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/SKILL.md 。
- **历史对照**：S6 A/B/C 原 Prompt 有 `retention_analysis` 和 `[Shot 1] detailed_description`，B/C `motion_reference` 将 Video 1 作为松散 Blocking。A 无视频参考但有更符合前后次序的结果，不能据此推断 H3 曾精确复制视频镜头。C6 与原 A/B/C 同时改变场景来源、人物清洁度、代理形式及文字等多变量，不能单独归因于字段格式。
- **关键机制边界**：Eric `ComfyUI/comfy_extras/nodes_minimax_h3.py` 的 Ref2VA 视频经 VAE 形成参考潜变量，Qwen 视觉部分约每秒抽2帧，未把视频像素逐帧作为不可更改背景或 mask；因此即使强制性文字写“只换人”也不是硬视频编辑。C6 场景/镜头大量改动与残留球头灰柱符合该机制风险。
- **推荐双路线**：①仅为最后一次低成本机制诊断，可把 H3 Prompt 修为官方六节格式，明确 `Subject1=Picture1外观 + Video1前方灰代理的轨迹`、`Subject2=Picture2外观 + Video1后方灰代理的轨迹`、`Subject3=Video1庭院背景`，`Video1` 作为原镜头时间与构图，保留环境/机位/Blocking，转换代理外观，别再使用“整体 weak reference”笼统掩盖保留目标；仅归为**reference generation 想实现的编辑意图**，不保证真正编辑原视频。②实现真正需求应优先研究视频 masked inpainting/Video-to-Video：固定 Blender 背景和相机，用按帧代理 mask 只生成/替换人物；参考官方 ComfyUI Wan VACE Inpainting/Control Video 或 Wan-Animate Replacement Mode。Wan-Animate 标准流程还要求预处理姿态、面部视频；当前 Blender 简模无肢体动画，不能假设有可提取真人姿态，需先选择 Blender 角色骨骼动画或定位/尺度+其他驱动方式。官方资料：https://github.com/Comfy-Org/docs/blob/main/tutorials/video/wan/vace.mdx 和 https://huggingface.co/docs/diffusers/api/pipelines/wan 。
- **状态**：研究与结论保存，未新提交 H3/GPU，未改历史 C6 工作流或画布；待确认以纯 Prompt 一次诊断，还是转向 masked video edit 技术验证。

## 2026-11-21 · C7 H3 Ref2VA 提示词候选已发布画布（尚未执行生成）

用户确认研究方向仍为 **H3 Reference-to-Video**，而非局部人物替换，不转向 VACE。按要求比较原 S6 的保留关系结构与 C6，重新撰写完整 Prompt：人物主体绑定 `<Picture 1>` 女性↔ `<Video 1>` 先行灰代理、`<Picture 2>` 男性↔随后灰代理；Video 1 负责庭院场景、高位起始视角、镜头构图与移动、人物相对位置/视觉大小/路径及时间进展；H3 自然补充真人动作。恢复 `subject_definitions`、`summary`、`retention_analysis`、`detailed_description` `[Shot 1]`、`overall_soundscape`、`non_diegetic_music` 结构，避免整体笼统的 weak-reference 描述或过多禁令。这是正确表达意图的**候选**，不是对 H3 必然遵从的保证。

权威候选：`h3_run_C7_reference_prompt_review/prompt_review.txt`（SHA256 e68057843539371a185ee841bb1ea72897cdf8d496f3cad7787eba12ec40dd6d）及 `workflow_review.json`（SHA256 38b793a53d1694ff239379e02083a25c33206b976936b8fdc2d8b23171720f42）；继承 C6 的两张干净人物图和原 Blender Video 1、不接 Picture 3。已在 C4 独立画布 `0IUCMQLGZknVwSKr2durI` 发布独立说明卡和完整 Prompt 卡，**17→19 节点正式 API 回读 PASS**，回执 `h3_run_C7_reference_prompt_review/canvas_receipt.json`。当前处于**提示词人工审阅阶段**，未提交新 H3/GPU，不改变 C6 已完成的视频和历史证据。

## 2026-11-21 · S6-C7 官方参考格式 Prompt 单条复测（真实执行已完成）

用户确认采用在画布上审阅过的 C7 H3 Ref2VA Prompt 直接验证一次。对照 MiniMax H3 官方 `docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md`：`[reference generation]` 可引用原视频的运动、镜头、时间结构而不直接编辑原片；C7 采用六段格式并明示 Picture1 女主↔Video1 领先灰代理、Picture2 男主↔跟随灰代理、庭院与相机来自 Video1，不使用 Picture3。**这属于符合官方参考语义的人工编写候选，不是官方逐字 Prompt，也不等于 H3 一定严格保持原视频。** C6→C7 保留两张人物图、Video1、seed34001、8 steps、1024×576、24fps、141帧及 Blender 摄影机/路径；实际改变 Prompt（SaveVideo 输出前缀另设），因此更接近对提示词的单因素验证。

- 实际输入与 Prompt：`h3_run_C7_reference_prompt_review/prompt_review.txt`、`workflow_execution.json`、`execution_freeze.json`、`before_submit.json`、`submit_receipt.json`、`history.json`、`outcome.json`、`execution.log`；原 C7 审阅候选与历史 C6 不覆盖。
- Hive 真租约 `0bc7c077-7e1b-47b9-bd93-f32befeede0d`，已于生成后释放；ComfyUI 单次真实 prompt ID `e92888ac-7989-49ed-a87b-8e02451ad69e`，/history 节点15 SaveVideo success。
- 原视频 `/home/sean/projects/ComfyUI/output/WAR-105/S6-C7/C7_official_ref_structure_seed34001_00001_.mp4`；SHA256 `fe090860ca9fcef21d34d36ddede8712be18c164fa4b42001a20531f41f16e87`，1024×576、24fps、141帧。
- Canvas 独立项目 `0IUCMQLGZknVwSKr2durI`：原 C7 实际 Prompt 保留，追加 Blender/H3 两个可播放视频，节点数 **19→21**，回读 PASS，证据 `canvas_prompt_receipt.json` / `canvas_video_receipt.json`。
- 助手初审只抽取 Blender/C6/C7 三组同时间的 0.25s、2.8s、5.55s，内部对照文件 `internal_C6_C7_vs_Blender_review.jpg`（不发布首中尾截图到画布）。C7 画面**高位俯视比 C6 的近人跟拍更接近 Blender**，但仍新增大型玻璃门框/垂直透明结构；园景布局虽可辨却明显被插入的门框遮挡。灰色球头立柱代理依然可见；两位人物分离到不同纵深和方向，女人中段在下方向镜头移动，男人向庭院远处移动，**与 Blender 原先女领先、男跟随沿路径前进的 Blocking 不一致**。稀疏帧不能验证整段步态/高度，需用户看完整视频。
- **阶段判断**：机器执行 PASS，镜头高位视觉有局部改善，但场景保留、代理消除、人物路线/身份时空关系仍 FAIL。此样本仅证明该 Prompt 没解决目标，不意味着 H3 根本无法参考视频；后续不擅自追加 GPU 抽样，应依据用户审阅选择是否继续 Prompt 或另行研究 H3 本身的视频参考解读机制。

## 2026-11-21 · C7 中文对照审阅卡

用户要求把**当前实际使用的 C7 英文提示词**译成中文，并排放于画布供逐段审阅，强调不添加否定式约束。已保存中文忠实译本 `h3_run_C7_reference_prompt_review/prompt_zh_review.txt`；源英文 SHA256 `e68057843539371a185ee841bb1ea72897cdf8d496f3cad7787eba12ec40dd6d`，译本 SHA256 `dca22779040b8b62e7d8ae0d60db096f24dcdafd21254ac723b1d41b3ac49c32`。Canvas 项目 `0IUCMQLGZknVwSKr2durI` 在英文 C7 Prompt 节点右侧新增中文翻译卡，正式 API 回读 **21→22 节点 PASS**，回执 `h3_run_C7_reference_prompt_review/canvas_translation_receipt.json`。英文实际执行 Prompt、工作流、生成结果均未修改，未调用 GPU。译注中特别明确 `opening viewpoint` 是镜头开头的视点而非开门指令。

## 2026-11-21 · C8 双颜色代理 + 极简摄影机提示词复测（执行完成）

用户要求给 Blender 的两名代理染不同颜色，通过颜色对应 Picture1 女主 / Picture2 男主；Video1 镜头说明极简为 **`Use the camera shot in Video 1 as a weak reference.`** 不再写 `opening viewpoint` 或分段镜头路径；人物动作只用对应代理的位移与面向，其他交给 H3 自然生成。用户此前授权同轮准备新参考并生成单条 H3。C8 使用绿色女主代理、蓝色男主代理，人物照片沿用 C7 两张干净灰背景照片；无 Picture3。

- Blender 5.3 从原冻结 C4 `.blend` 开独立副本，**只更改 3+3 个 C4 代理 mesh 的材质颜色**，不改尺寸、位置、运动关键帧、速度与相机；144 帧 960×540 正式渲染 PASS，四个采样时间点 12 组相机/人根节点位置与冻结轨迹差异小于 0.00015 BU。Blender 资产：`I:\\BlenderAssets\\Incoming\\WAR105-s6-c8-colored-proxy-20261121/`，包含 `c8_blender_color.py`、`blender_report.json`、`WAR105_S6_C8_colored_proxy_6s.blend`、144 帧 PNG。
- H3 输入 Video1 为该次渲染 141 帧 960×540/24fps：`/home/sean/projects/ComfyUI/input/WAR105_S6_C8_video1_green_woman_blue_man_141f_24fps.mp4`。Prompt 完整原文 `h3_run_C8_color_proxy/prompt_review.txt`，仅写颜色代理的身份映射、位移/面向、视频庭院与一句弱相机参考；不加负面提示。生成参数依旧 1024×576、141f、24fps、8steps、seed34001。
- ComfyUI 单次 prompt ID `ff8697a7-58e6-45d7-979f-427bd32d121f`，/history SaveVideo SUCCESS，输出 `/home/sean/projects/ComfyUI/output/WAR-105/S6-C8/C8_colored_proxy_minimal_camera_seed34001_00001_.mp4`，SHA256 `c5691e89d87c564013c51a40e99b60e0ddcc91bb214cee1874645f7f84649c3e`。Hive 真实租约 `44a29cb5-ea88-4638-a4e4-39a24fb8b05b` 已释放。
- Canvas：实际 C8 Prompt/参数卡先发布（22→24），生成后发布 C8 Blender 与 H3 两段可播放视频（24→26），全部 API 回读 PASS；**不发布三帧图**。画布 `http://canvas.localhost/canvas/0IUCMQLGZknVwSKr2durI`。
- 助手抽样对比 `h3_run_C8_color_proxy/internal_C7_C8_Blender_review.jpg`（Blender/C7/C8 各 0.35s、2.8s、5.45s，仅内部分析）：C8 前中段直接将巨大的绿/蓝球头立柱重现于真实庭院，后段过渡为真人；H3 摄影机采用低位、近人视角，偏离 Blender 原庭院高位俯视，庭院出现房屋入口背景。人物身份可辨但代理替换与原镜头遵循失败。只看三帧不足以判断整段动作及运动持续性，仍需用户完整视频审阅。
- **阶段结论**：颜色绑定并未使 Ref2VA 遵循原相机与路径；简短提示没有改善镜头，但这是同时改变代理颜色与提示词的联合干预，不证明“颜色没有作用”，亦不证明模型未读取 Video1。保留全部输入 SHA、实际 Prompt、workflow、history 和回执于 `h3_run_C8_color_proxy/`，下一轮先讨论，勿反复添加随机提示词。用户指定的简洁镜头描述将作为后续偏好。

## 2026-11-21 · 回看最早正常结果：S6 A/B/C/C2 与 C3–C8 分界（只读审阅，无 GPU）

用户指出最早视频虽动作机械，但人物与庭院/镜头大致正常，要求回看。助手读取 Eric 冻结的 S6 A/B/C、C2/C3/C4 真实 H3 视频及 C8 成片，按约 0.25/2.7/5.2 秒并排取样，内部对照 `early_A_B_C_C2_C3_C4_C8_internal_comparison.jpg`（仅用于检查，不作为画布三帧展示）。核对各自真实 workflow/prompt 和 C2 README。

**重要观察**：最早 B、C 和 C2 输出有明显更好的庭院高位观察视角、真人身份与沿石板路前进的可辨画面，虽然动作僵硬/路线不稳定；C 是完整场景的图片与 Blender 视频混合参考，尚不能说镜头轨迹逐帧正确。A 虽无 Video1，也生成合理人物及庭院，但早期片头有明显木门入口，因此不能笼统认为最早每一条都没有幻觉。C2 前段女在前男在后、背景无明显新门，后段男追上/越过女主、Blocking 失败，此事实已有 C2 README 用户审片记录。C3 开始可见门框与头部代理残留，C4 更明显是从室内入口拍庭院的门框和灰色圆头柱代理，C8 低位近景且绿蓝柱直接复现。

**输入机制分界**：B/C 使用 S6 原 Blender Video1；C2 用有全身比例、僵硬四肢动作的中性灰人形代理；C3 改成只有头部位置/朝向标记；C4 又改成**完整身高的圆头锥柱**、但完全没有自然肢体行走动画；C8 仅在 C4 锥柱上染绿/蓝，仍无肢体。所有这几轮同种 H3 Ref2VA INT8/Qwen3VL/8step/seed34001。直到 C4 都输入三张图片（包括 Picture3 庭院），而 C5+ 才移除/清理/调整；因此人物参考图室内背景污染不是 C3 以后失效的**充分单因解释**。

**Prompt 分界**：B/C2 的主体指令主要让参考 Video1 的人物前后、相对尺寸与移动趋势作为弱 Blocking，另给 H3 合成自然动作的空间；C3 强调头部轨迹和持续行走，C4 升级为精确完整身高包络/足底接触/位置方向/轨迹并加大量限制；C6/C7 长篇叙述开头/终点镜头；C8 极简且颜色对应仍失败。由于 C2→C3→C4 各自同时改代理几何和 Prompt，无法断言“某个单词”或者“弱参考”是失败根因。**更有证据支持的工作假设是视频里代理形式与运动信息质量被改变后，H3 更容易把灰/彩色几何当可见物体或重演场景，而非推断自然走路**；同时过度明确精确镜头与角色关系可能使任务难以达成，仍须严格控变量。

**优先建议**：暂停用 C4/C8 圆头柱继续调整词句；以曾表现较好且用户认可的 C2 冻结 workflow/video/prompt 作为恢复基线（保留其已知后段线路/步态缺陷），随后若要验证，仅改变一个维度，如 C2 原样视频+一处简短正向 Prompt、或 C2 代理视频不变先直接复播审阅；不要在没隔离变量前将失败直接判为 H3 完全没有视频参考能力。用户意图仍是 H3 Ref2VA 参考生成，不改成视频 mask 替换。未提交生成。

## 2026-11-21 · S6-C9 恢复 C2 基线 + 单句后半程行走指导（已执行并审阅）

根据用户认可的 C2 基线执行一次单变量 Prompt 对照。**C2 原模型、三张参考图（原人物图含室内背景 + Picture3 庭院）、C2 141帧灰色全身人形 Blender Video1、原始人物/摄影机参数、H3 1024×576 24fps 141f、8step、seed34001 均完整恢复**，原 C2 Prompt 只在 `detailed_description` 之前插入一句英文正向后半程持续行走指令：`In the second half and final seconds, both people continue progressing forward along their respective reference-video paths at a natural, continuous walking pace; keep the woman ahead and the man following, with smooth footfalls and relaxed motion.` 与 C2 比较唯一有效意图变化是此 Prompt 内容，不另改代理几何、参考职责或采样参数。

- 权威执行证据 `h3_run_C9_C2_late_motion/{prompt.txt,workflow_execution.json,execution_freeze.json,before_submit.json,submit_receipt.json,history.json,outcome.json,execution.log,canvas_prompt_receipt.json,canvas_video_receipt.json,canvas_comparison_receipt.json}`，内部四时点对照 `internal_C2_vs_C9_4time.jpg`（不作为画布 filmstrip 展示）。
- H3 ComfyUI 单次 prompt `6d7b5692-2df4-4f75-9b78-0239fcee45aa`，真实 /history 节点15 SaveVideo 完成；结果 `/home/sean/projects/ComfyUI/output/WAR-105/S6-C9/C9_C2_late_motion_seed34001_00001_.mp4`，SHA256 `de2c18dc1bcf8556512119148e318d70d5ee3399e7d4a968221db73e2660cb4d`。Hive lease `722a8a9b-6c6f-4dfd-87ea-bfd72abedd95` 已释放。
- Canvas 独立项目 `0IUCMQLGZknVwSKr2durI` 先发布 C9 实际 Prompt/参数（26→28），再发布 C2 Blender 参考视频+C9 H3（28→30），最后补历史 C2 H3 和结论卡（30→32），正式 API 回读 PASS。用户可直接并排播放 C2 vs C9，未在画布发布首中尾截图。
- **视觉对照**：C2 和 C9 都有相似庭院高位俯视、真人行走、无大玻璃门及巨大代理残留；二者的 H3 像素并不一致（帧0、12、45、75、105、130、140平均绝对色差约12–15/255），但镜头和人物 Blocking 的宏观行为类似。C9 后半段女性逐渐被男性遮挡、视觉消失，结尾主要只见男主；原 C2 也有此问题。所添加正向提示未实现明显改善，用户完整视频审阅仍为最终动作判断。
- **判断**：复现早期 C2 输入形式可稳定找回更合理的画面，但简单追加后半段文字不能解决人际位置/持续独立路线。应把接下来问题限定为 C2 代理实际运动信息与 H3 理解能力：检查原 Video1 代理轨迹是否本身小/近重叠，和生成视频的动作对应，不自动反复抽卡。仍是 H3 Ref2VA，不是视频编辑替换。

## 2026-11-21 · S6-C10 C2 提示词 + C8 彩色无肢体动画代理（执行完成）

用户批准 C10：去掉 C9 后半段持续行走新增句，恢复 C2 全部其他实际参考图、工作流参数和提示词；Video1 换成现成 C8 彩色圆头锥柱无肢体动画代理（绿女、蓝男）。仅为对齐真实输入，将 C2 Prompt 里“两个相同灰色代理”改为“绿色前方女代理、蓝色后方男代理”，并把“冻结肢体”改为“没有肢体动画”；其余 C2 文本不变。C2 三张图（包含庭院 Picture3）、8steps、seed34001、1024×576、24fps、141帧均恢复；Blender 代理路径、尺度与相机使用 C8 已冻结资产，不重新渲染。与 C2 对比同时变了代理形状、颜色及必要描述，不是严格的单变量。

- 执行：ComfyUI prompt ID `9513fbb1-46bf-46b3-9c86-32b8c3f76268`，SaveVideo /history SUCCESS；真实 H3 `/home/sean/projects/ComfyUI/output/WAR-105/S6-C10/C10_C2_prompt_C8_colored_proxy_seed34001_00001_.mp4`，SHA256 `92a941c69b2b870767eb7a4edf516ef60f888ab1b9a2c004ab077da23911fe3c`。Hive 租约 `e090c98f-a8fc-4e03-a835-a63739ff3c33` 已成功释放。
- 画布：C10 真实 Prompt 与参数先发布（32→34 节点）；生成后 C8 双色 Blender Video 1、C10 H3 两段可播放视频发布（34→36），API 回读 PASS；不发布首中尾样张。Canvas `http://canvas.localhost/canvas/0IUCMQLGZknVwSKr2durI`。
- 证据：`h3_run_C10_C2_prompt_C8_color_no_animation/{prompt.txt,workflow_execution.json,execution_freeze.json,before_submit.json,submit_receipt.json,history.json,outcome.json,execution.log,canvas_prompt_receipt.json,canvas_video_receipt.json}`；内部对照 `internal_C2_C9_C8_C10_review.jpg`，未作为画布截图。
- **初审（抽样 0.35/2.75/5.4 秒，完整动作待用户播放）**：C10 恢复接近 C2/C9 的庭院高位视角、石板路线及绿衣女主/蓝衣男主真人。相较 C8 低位近景且两个彩色锥柱占据主画面，镜头表现大幅改善。但 C10 仍在园路前方生成了一个巨大蓝色球头锥柱，贯穿这三个时间点，代理残留 FAIL；人物在其后方向前移动，后段男女站位又接近并行，不能认为已遵守相应代理精确轨迹。提示词沿用 C2 的大量负面限制，因此结果不能用于证明删去负面限制的效果。**结果：相机与庭院观感有所恢复，代理物没有被完全解释为代理**。不进一步自动提交 GPU；下一步让用户比较 C2/C10 完整视频，决定是否针对代理可见性/颜色混淆另设测试。

## 2026-11-21 · 用户决定恢复原代理：C2 灰色人形（配置已恢复）

用户在 C10 审阅后明确要求“换回原来的代理”。根据最近的 C2/C9/C10 上下文，将“原来的代理”解释为 **C2 冻结的灰色人形代理**（非 C4 灰圆头锥柱，非 C8 双色圆头锥柱）。已经把 C2 冻结 `workflow.json` 和 `prompt.txt` 复制到独立配置 `restored_C2_active_baseline_20261121/{workflow_active.json,prompt_active.txt,active_baseline.json}`，验证与原文件对应；Video 1 恢复 `WAR105_S6_C2_video1_neutral_141f_24fps.mp4`，三张原参考图及 C2 Prompt 全恢复，seed34001/8steps 不变。C2 实际生成成片与全部证据已存在，**没有重复 GPU 作业，也没有覆盖 C2/C10 历史实验**。已在原 C4/C10 Canvas 项目 `0IUCMQLGZknVwSKr2durI` 增加恢复说明节点，正式 API 回读 35→36 PASS，回执在上述目录；此前 C2 真实视频仍在画布的对比区。后续以 C2 作为有效基线研究后半段路线问题。

## 2026-11-21 · C11 去除 3DGS 后检验相对位置（已完成）

用户决定：恢复 C2 原灰色人形代理，先验证原位置移动；若不遵守，就把高斯场景替换成纯白色地板并设置两个固定参照物，检查相对位置。C2/C9 已有同代理/相机/视频的真实结果，两者后半段路径偏离，且 C9 新单句不改善，因此不重复相同的 H3；直接执行第二级 C11 场景简化。

**Blender**：从冻结 C2 `.blend` 独立复制，保留两名灰色完整人形（每人6 Mesh、无肢体动画）和原 S5_CAMERA 36mm、原人物路径/运动关键帧/高度。隐藏原 3DGS 和旧环境，新增一块纯白地板与两根不动参照柱（红：x=-2.25 y=1.2 z≈-0.46；黄：x=-0.15 y=1.75 z≈-0.46；皆为细长方柱），新增中性面积光。144帧 960×540 Blender 渲染 PASS；4 个采样时间的两根代理与相机共12组坐标和源 C2 完全一致（容差 <0.00015BU）。Blender 正式资产和样张、报告在 `I:\\BlenderAssets\\Incoming\\WAR105-S6-C11-white-floor-20261121/`；代码 `c11_blender_white_floor.py`。输入视频为 `/home/sean/projects/ComfyUI/input/WAR105_S6_C11_video1_white_floor_two_landmarks_141f_24fps.mp4`。

**H3**：只用 C2 原两张人物参考图片和白地板 Video1，不接原 Picture3 庭院图。Prompt `h3_run_C11_white_floor_spatial/prompt.txt` 按实际输入说明人物对应、相对于红黄固定柱的位置、位移/面向、镜头仅弱参考，未增加负面禁令；seed 34001、8 steps、141f/24fps/1024×576。ComfyUI 单次 prompt `9ed2623a-8d0d-48b4-92f1-3dbe0e85f3e5`，真实 `/history` SaveVideo SUCCESS；原视频 `/home/sean/projects/ComfyUI/output/WAR-105/S6-C11/C11_white_floor_spatial_seed34001_00001_.mp4` SHA256 `b351e09d7bac0ae4dc2808fca9e777a933150af853a90dc4c80cc0841289b62b`。Hive 租约 `cddfde17-22ae-4325-8691-a518eb50bb88` 已释放。冻结工作流/输入SHA/提交回执/历史/执行记录在 `h3_run_C11_white_floor_spatial/`。

**Canvas**：独立画布 `0IUCMQLGZknVwSKr2durI`，C11 Prompt 与参数 36→38；Blender/H3 两段可播放视频 38→40；助手审阅结论卡 40→41。均由正式 Canvas Agent API 回读 PASS，无三帧图放上画布。内部抽样审阅对照 `h3_run_C11_white_floor_spatial/internal_C11_3times.jpg` 仅用来辅助推断。

**初步结果**：尽管红黄两根固定参考柱大体保留，H3 却在真实人物前方继续生成两个灰色人形代理，并没有单纯把代理转换成真人；真人相对于静止参考物的空间位置/前后关系、行进路径和镜头尺度显著偏离 Blender。技术执行 PASS；人物相对位置控制 FAIL；代理残留 FAIL。白色环境不含 3DGS，因此**复杂 3DGS 不是唯一原因**，但当前样本不足以断言 H3 任何形式的视频参考都无效。下一步先让用户对照完整 C11 两段视频，不擅自再次 GPU 抽样。

## 2026-11-21 暂停存档｜C11 → C12 接续

用户明确要求暂停。当前研究为 MiniMax H3 Ref2VA 参考生成（不是视频人物替换工作流）。下一步未经恢复授权不得提交 GPU、修改 Blender 或继续新实验。

### 已完成
- C2 原灰色人形代理（每人6 Mesh，无肢体动画）、原三张图片及 141f Blender 视频：真人/庭院与前段走位大致正常，后段 Blocking/路线偏移。源文档 docs/validation/WAR-105/s6-c2-weak-proxy-20261121/ 。
- C9 在 C2 基线上仅加一句后半段持续沿原轨迹行走，没有明显改善。
- C8/C10 换双色球头锥柱，C8 有严重代理残留与近景镜头，C10 配 C2 提示词恢复高位镜头但蓝色代理仍残留。
- C11 从 C2 灰色人形与原轨迹、原36mm相机独立生成白地板+红柱黄柱 Blender 视频，移除3DGS与庭院 Picture3；C2原两张人物图。Blender 144帧、1/72/141/144 帧人/相机12组坐标核对 PASS。H3 使用 Video1 141f、8steps、seed34001、1024x576、24fps；真实 Comfy prompt 9ed2623a-8d0d-48b4-92f1-3dbe0e85f3e5，SaveVideo success，输出 SHA256 b351e09d7bac0ae4dc2808fca9e777a933150af853a90dc4c80cc0841289b62b；Hive租约已释放。
- C11 结果：红黄柱大体可见，但 H3 同时生成真人+灰色代理，真人朝向镜头移动，路径/人物相对柱子的位置与 Blender 不符。复杂3DGS不是唯一干扰源，但不能仅据此否定所有 H3 视频参考能力。
- C11 证据：docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121/h3_run_C11_white_floor_spatial/；Blender 资产 I:\BlenderAssets\Incoming\WAR105-S6-C11-white-floor-20261121/。Canvas 项目 http://canvas.localhost/canvas/0IUCMQLGZknVwSKr2durI 已有 C11 Prompt/参数及两段可播放视频、初审卡，最后确认节点数41。

### 当前明确的提示词问题与未执行候选
- C11 原文只写 grey proxy represents person，不够明确表达灰代理仅是占位符、最终一对一呈现为真人，可能导致人和灰代理同时生成。
- C11 只写 front/back、walking、facing direction，没有直说两人背向摄影机沿参考路径前进。生成方向相反可由此提出修正假设，但尚未证明唯一因果。
- C12 **英文**候选保存在 h3_run_C11_white_floor_spatial/prompt_C12_candidate.txt。关键句：Render each stand-in as its corresponding realistic person, one for one；Both travel forward away from the camera along their respective routes shown in Video 1。相机仍一句 Use the camera shot in Video 1 as a weak reference。白地板、固定红黄柱、人物身份与视频保持一致；减少无意义负面限制。
- C12 候选没有运行 GPU，之前尝试发布到画布遭拦截，未确认画布中已显示；不应声称中文翻译文件或 C12 画布节点已保存。

### 下次对话从此接续
1. 读取最新版 /home/sean/.pi/agent/skills/linear-task-collab/SKILL.md、WAR-105 Linear 正文、本节以及 C11 实际 prompt.txt 与 C12 prompt_C12_candidate.txt。
2. 不重复 C2/C9/C11；先检查 C12 提示词与 C11 精确差异，必要时将中英文候选置于同一 Canvas 画布供审阅。
3. **用户当前暂停**。仅在用户恢复并授权实验后，才冻结相同 C11 输入（原灰人形白地板红黄柱参考视频、人物图、相机、141f/24fps、seed34001/8steps），只换 Prompt，运行单条 H3。审阅代理是否消失、真人运动方向及相对两柱位置。
4. 仍遵守 Hive 租约和 GPU 权限、真实 history/SaveVideo/输出 SHA、画布回读及 Linear 状态维护，不重启其他服务。

存档结论：C11 已完成；C12 仅英文 Prompt 候选，未跑生成；工作暂停。
