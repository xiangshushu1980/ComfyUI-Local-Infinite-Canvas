# WAR-108｜V4 近物高斯光斑修复 A/B 对照（2026-11-22）

## 用户目标与实验设计

用户批准继续执行两种编辑语义的真实对照，优先检查相机靠近屋檐、树木等 GS 覆盖边缘时出现的白色光斑与半透明抹影。A 组仅要求画面自然、真实、完整，让 H3 自行识别异常；B 组明确标记左侧屋檐下方白色半透明高斯伪影及目标结构。共享原始 GS-only 视频、同一 Ref2VA 模型、seed、步数、分辨率、帧数和空间保留契约。两条都按 Video Editing 任务输入，不提供额外风格图，不引入人物。

## 新 GS 视频源：R0

- 原始 Blender 场景 I:/BlenderAssets/Incoming/WAR105-gaussian-hybrid-yard-20261120/WAR105_S0_projection_selected_proxy.blend；冻结输入 SHA256 c3a7f69a0953cc17d34dbfe945070a26730a598ee9f125aac74be1c34ab43480。
- Blender 5.3；新建独立 26mm 相机序列；源场景 1,801,850 splats 原样保留，隐藏已有角色代理，未覆盖 WAR-105 源文件。
- 离线预检两条候选相机轨迹 roof_approach 和 roof_lateral，均 3/3 样本帧成功。选择 roof_approach，左侧屋檐白色半透明光斑由首段明显存在到末段逐渐移出画面。证据 R0_close_preflight_contact.jpg。
- Blender 实际 141/141 帧成功，960×540、24fps、5.875 秒。原始帧、独立可编辑 Blend、逐帧相机轨迹保存在 I:/BlenderAssets/Incoming/WAR108-r0-close-20261122/roof_approach/。
- 原生视频 R0_roof_approach_GSonly_141f_24fps.mp4，SHA256 0f40c4267a97d3cb135ab09554f60ea179a3fa28ec90404c8e0fa72708d3901f。R0_GSonly_6frame_contact.jpg 已经看图确认缺陷。视频已复制到 ComfyUI input，SHA 保持相同。
- Blender GPU 租约 ef95856e-9ec7-4372-8a5e-d9ff420ffad7 已在实际 141 帧成功后释放。

## A/B 实验规格

- A_generic：通用要求自然、完整、真实的电影庭院外观，不点名任何局部白斑。
- B_explicit：明确指出左前景屋檐下方高亮半透明白色抹影，恢复连续瓦面、檐口、邻近墙体及叶片。
- 两条完全相同的 Video 1，0 张 Picture，使用 Ref2VA INT8 + turbo 8-step v1.1、seed 34001、8 steps、141帧、1024×576 输出。
- 各子目录独立保存 prompt.txt / workflow_execution.json / execution_freeze.json / request.json / History / output Sha 和租约证据；旧 G1/G2/G2w/V0–V3 均冻结不覆盖。
- 必须在原视频缺陷最明显的 0.2s、中段 2.1s 和末端 5.4s 对比三画面；判定光斑是否消除且屋檐真实、几何是否改变、花木/桥/篱笆位置是否稳定、时间上是否闪烁。不能仅凭整帧变暗或画面美化判定修复成功。

## 当前结果

本文件先冻结测试方法，真正 H3 A/B 结果待 ComfyUI History 成功和 Agent 视觉审阅后补录。

## A 组真实执行与 Agent 首轮审阅

- ComfyUI 真实提交 a0010cbe-695e-49b7-88b8-0c0801772326；History SUCCESS，视频 /home/sean/projects/ComfyUI/output/WAR-108/V4-close-GS-A_generic/V4_A_generic_seed34001_00001_.mp4，SHA256 5f31d18155d880e066e7139554f50fddaeb7511984737cc7d6a80d220d3a4e02。
- 执行时间约 256 秒，独立 Hive lease 38414642-5c92-4b7f-9adb-c165145974fa 在完成后正常释放。视频 1024×576 / 24fps / 141帧 / 5.875秒，时序与源片对齐。
- 抽帧证据 GS_vs_A_6frames.jpg 和 GS_vs_A_roi_0_2.jpg，源片的左侧屋檐白色半透明抹影在 A 输出里仍几乎原样出现；屋檐边缘和邻接植被未见明显的真实补全。园林桥、石板路、围栏、树木等大结构基本保持。
- 阶段判断：A_EXECUTION_SUCCESS / GENERIC_REPAIR_NOT_OBSERVED。这个结论仅表示宽泛真实化编辑未能去除**当前显著存在**的白斑，不意味着 H3 所有编辑能力失败。
- B 组用完全相同的视频、模型、seed 和采样参数，六段式中明确指定屋檐白斑及应恢复结构；只有真实输出和 Agent 看图后才能判定。

## B 组真实执行与最终 A/B 审阅（2026-11-22）

- B 真实 ComfyUI 提交 0fa55dba-9f2a-43b4-b431-d5fc0d900659；History SUCCESS；输出 /home/sean/projects/ComfyUI/output/WAR-108/V4-close-GS-B_explicit/V4_B_explicit_seed34001_00001_.mp4，SHA256 aa1b3354ac6ed9f869eac0b3b35a7e7385dcdc6071adb5277d629382ad823301；推理约 245.2 秒；独立 GPU lease 91461181-06c5-4a0d-a2d3-e6d2a75fd597 正常释放。A 历史为 SUCCESS，约254.1秒，lease 亦已释放。
- 原生 GS 输入、A、B 三者全部 141f、24fps、5.875秒；原生源 960×540；A/B 1024×576。相同 0.2 / 1.1 / 2.1 / 3.1 / 4.1 / 5.4 秒抽帧；证据 GS_A_B_six_times.jpg、ROI_left_roof_t0_2.jpg、ROI_left_roof_t2_1.jpg、ROI_left_roof_t5_4.jpg、GS_A_B_synced.mp4，附 qc_metrics.json、A/B 的 request/history/outcome/workflow/prompts。
- A generic：画面多数区域和庭院空间与屋顶外观基本原样延续；左侧屋檐下方显眼的大白色半透明高斯斑块未被修复。判定 A_GENERATION_SUCCESS / ARTIFACT_NOT_REMOVED。
- B explicit：可见改动出现在指定的左侧灰瓦屋顶：瓦片纹理明显更细致、规整且边缘外观有所改变，说明明确文本驱动了一部分对象表面编辑。但在光斑本体覆盖的左中区域，大面积白色半透明抹影仍存在，0.2s 和 2.1s 放大 ROI 均未见恢复连续的瓦面、植物或屋檐。判定 B_GENERATION_SUCCESS / ROOF_APPEARANCE_EDIT_PARTIAL / ARTIFACT_NOT_REMOVED。
- 近似辅助统计：固定左侧屋檐 ROI 0.2s 高亮低饱和像素比例，原 GS 0.4269、A 0.4115、B 0.4087；2.1s 原片 0.3271、A 0.3111、B 0.3090。这个指标混合了曝光、颜色、天空和真正光斑，不能把百分比略降低解释为缺陷修复。视觉看图优先。
- 空间/时间：六时点都保留园林桥、石板路、竹篱、松树及两侧花木的大体方位和相机移动趋势，未出现额外人物；但未做精确光流/几何真值或全帧手工连续性验收，不宣称逐像素/运动精确保持。
- 两条都采用同一 H3 Ref2VA 条件视频编码而非原片像素锁定；B 重新演绎的瓦面缺乏 GS 缺失区域真实真值，不能将外观改动冒充准确的真实场景补全。
- 结论：对这种巨大的高斯白色透明覆盖瑕疵，宽泛自然化 Prompt 和明确指出屋檐缺陷的 Prompt **本轮都没消除光斑**。B 明显比 A 更能改变目标物体瓦片外观，但未实现本任务的光斑修复验收。

## 下一步策略建议

1. 不继续重复泛化“更真实、更自然”的提示词，或把“减少白斑亮度”当作成功。需保留 R0 作为真实有缺陷的稳定基线，今后在同样画面重新验证。
2. 若仍优先 H3，下一轮选一张真正去掉白色高斯覆盖、具备合理屋顶、瓦片、叶片的干净目标关键帧（可由 Qwen 图像编辑或确定性局部修补制作），输入 Reference Picture，明确图片只提供视觉目标，Video1 继续控制空间/时间，再观察“白色覆盖是否消除且边缘跨帧稳定”。注意新增图片可能导致整体屋顶/树木布局变化。
3. 更精确可控的路线是先研究局部/时序 Mask、对象分割和保护非编辑区域，或在 3DGS 上游清理浮点/覆盖异常；Eric 当前原生 H3 Video Editing 没有像素级遮罩强约束接口。以上尚未运行与验证。
4. 当前 ComfyUI queue idle、Hive occupancy 无 active lease；用户画布原项目浏览器未连接（Canvas Agent hasCanvas=false, clients=0），因此此次不能安全发布新 V4 节点。已经准备可回读、幂等的 publish_canvas.py，仅当目标画布 projectId=xLMUasAgHWezkFDYIm0_2 且有 connected client 时执行。原有34节点和历史视频没有改动。

## V4 画布实际发布（2026-11-22）

DCR 经本会话实测在线可用，Canvas Agent /health hasCanvas=true、clients=1；发布前项目 xLMUasAgHWezkFDYIm0_2、34节点。使用 publish_canvas.py 幂等追加 6 节点（title/source/A/B/triptych/roi），V4_CANVAS_OK/PASS_READBACK；回读项目与全部 ID，节点由34变40，原节点未删除/覆盖。回执 canvas_receipt.json。发布过程仅调用画布 API，没有 GPU 生成。
