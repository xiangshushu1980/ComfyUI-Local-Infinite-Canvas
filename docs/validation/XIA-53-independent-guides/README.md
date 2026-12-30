# XIA-53 · 独立分镜参考：H3 直出多镜头 B/C 对照

## 目标与范围

本实验专为验证“先用图像模型独立制作分镜，再用 MiniMax H3 的 Prompt + Ref / Add Guide 单次直出视频”而设。**不是视频接长或 latent continuation**。所有生成均在 ComfyUI 直接执行，不修改 Canvas/Gateway。两场景 × B/C × seeds 34001/34002 共 8 条真实 H3 视频，均已成功完成；本报告为两种子的初步对照，尚未逐帧与完整音频人工验收。

- 图像参考模型：当前安装 Krea2 Turbo `krea2_turbo_fp8.safetensors`，文本编码器 `qwen3vl_4b_fp8_scaled`，独立输入 Prompt/seed 53204（狐狸）/ 53205（对话），1536×896，四格 2×2，8 steps。源图位于 `ComfyUI/output/XIA-53/independent-{fox,dialogue}-storyboard_00001_.png`。原 Prompt 在 `independent-storyboard-prompts.json`，工作流在 `*-imagegen-workflow.json`。
- 图 QA：狐狸四格中第四格未表现“已经到对岸落地”，故**刻意不用于 Guide**；其余取建立/蓄力/腾空三个画面。对话四格身份和空间基本一致，取建立/男方/女方反打。
- 图片裁切为 1024×576，存于 `ComfyUI/input/XIA53_independent_*`，图像 SHA256、原四格位置保存在 `assets-sha256.json`。
- H3 生成：`minimax_h3_ref2va_pruned_int8_convrot`，`minimax_h3_ref2v_turbo_4step_v0.1_comfyui_bf16`，原生 `MiniMaxH3ReferenceToVideo`、`MiniMaxH3AddGuide`、`BasicGuider`、`SamplerCustomAdvanced`，1024×576、8 秒/192 帧、24fps、4 steps，`res_multistep`。
- B：Prompt + **独立** master Reference；C：严格复用同样 Prompt、master Reference、模型、seed，额外 AddGuide：狐狸 crouch 65f、air 110f；对话男方反打 75f、女方反打 140f。两个 scene 的 B/C API JSON 已单独保存。
- 注意：Prompt 里 `<Picture 1>` 对应 master Reference；中间 Guide 只接 AddGuide，没有同时作为文本 `ref_images` 输入，因此不能说文本编码器理解中间参考图。

## 第一轮 seed=34001：真实输出

| 场景 | 方式 | 指定时点图像 MAE（0–255） | 强切候选（ffmpeg scene>0.3） | 初步抽帧观察 |
|---|---|---|---|---|
| 狐狸 | B 仅 Ref | 65f: 69.793、110f: 41.705 | 46、86、129 | 画面布局一致，但缺乏清楚的整个腾空轨迹，后段狐狸一度离开画面 |
| 狐狸 | C Ref + Guide | 65f: **5.682**、110f: **6.042** | 无强切候选 | 关键姿态和腾空清楚，但镜头变化偏软；尚未通过四镜头 hard-cut 验收 |
| 对话 | B 仅 Ref | 75f: 45.290、140f: 47.258 | 55、121 | 可见双人建立、男方、女方反打，身份/轴线/杯子初步稳定 |
| 对话 | C Ref + Guide | 75f: **4.590**、140f: **4.031** | 55、121 | 对话反打保持，Guide 指定构图命中更精确 |

MAE：输出指定帧与独立参考图片在 256×144 同尺度 cover-crop 后逐通道绝对差的平均值。越低越接近目标构图，但**不是**运动自然度、动作完整性或台词同步分。强切点由自动算法阈值 0.3 判断；无候选不等于绝对没有镜头变化，需要逐帧人审。

首轮视频：`ComfyUI/output/XIA-53/independent-{fox,dialogue}-{B,C}_00001_.mp4`；六组/先前试验完全独立保存不覆盖。对应全 SHA256、尺寸、耗时、Guide MAE、自动切点均在 `independent-results.json`。视频抽帧联系图：`{fox,dialogue}-{B,C}-contact.jpg`。

## 重要反例与下一步

1. “错误的落地 Guide”被剔除，否则即使像素命中也会放大错误叙事状态；**图的语义审核在 Guide 选择之前**。
2. 狐狸 C 在确定姿态方面明显优于 B，但强切检测从三处降为零，可能存在 **Guide/动作与剪辑语言之间的张力**。要测试 Cut 提示词的精准度、Guide 与切点距离，以及强切/软切对评价的影响；不能仅靠 scene>0.3 认定切镜不存在。
3. 对话场景 B 已有良好正反打结构；C 的价值主要是反打构图精度，不能假定 Guide 总能提升对白口型/语义正确性。
4. 第二种子 34002 的 B/C 全对照已完成，详见下一节。所有实验应保留音轨并进行完整回放听审；未进行完整听写和逐帧人审，不能验收台词、口型与全片运动物理连续性。
5. 目前没有验证动态时变 Guide 权重；原生 AddGuide 暂无 strength 参数。不能将 `frame_idx` 误称为动态权重。

## 6. 双 seed 完整结果（seed=34001 与 34002）

| 场景 | 控制 | Seed | 指定帧图像 MAE | 0.1 阈值候选帧 | 0.2 阈值候选帧 | 0.3 阈值候选帧 | 耗时 |
|---|---|---|---|---|---|---|---|
| fox | B | 34001 | 65f: 69.79, 110f: 41.70 | [46, 86, 129] | [46, 86, 129] | [46, 86, 129] | 87.76s |
| fox | C | 34001 | 65f: 5.68, 110f: 6.04 | [46, 86, 130] | [46, 86, 130] | [] | 69.27s |
| dialogue | B | 34001 | 75f: 45.29, 140f: 47.26 | [55, 121] | [55, 121] | [55, 121] | 69.66s |
| dialogue | C | 34001 | 75f: 4.59, 140f: 4.03 | [55, 121] | [55, 121] | [55, 121] | 69.71s |
| fox | B | 34002 | 65f: 60.66, 110f: 42.37 | [46, 47, 87, 131] | [46, 87, 131] | [46, 87] | 70.33s |
| fox | C | 34002 | 65f: 6.05, 110f: 5.75 | [46, 86, 130] | [46, 86] | [] | 69.49s |
| dialogue | B | 34002 | 75f: 48.27, 140f: 39.08 | [55, 118] | [55, 118] | [55, 118] | 69.09s |
| dialogue | C | 34002 | 75f: 4.09, 140f: 3.63 | [58, 118] | [58, 118] | [58, 118] | 68.94s |

**按两个种子、两个锚点整体平均的像素误差：**

- fox：B=53.63/255 → C=5.88/255，显著提高**指定帧构图锚定**；这不是动作质量的定量评级。
- dialogue：B=44.98/255 → C=4.09/255，显著提高**指定帧构图锚定**；这不是动作质量的定量评级。

**切镜的重要解释：** 狐狸 C 在两种子均有 3 个 `scene>0.1` 候选切点，第 46、86、130 帧（目标 44、88、132，误差 ≤2f）；在 `scene>0.3` 均为 0。说明不是“完全没有切镜”，而是相对 B **切点画面强变化幅度被弱化**。这可能与 guide 或其他观感差异相关，本轮 B/C 单因子设计支持 Guide 相关性，但若要确定成因仍需改变 Guide 时间/数量做控制试验。狐狸 B 两种子都出现明显硬切，但人工抽帧发现一次跨溪的腾空轨迹表现较弱；狐狸 C 清楚展示空中姿态，但从腾空到着陆仍需全片逐帧检视。

对话 B/C 在两个种子中 `scene>0.3` 均保留两处明显切点，人物身份、座位和场景基本连续。Guide C 的作用主要是指定男/女反打构图的锚定，并未证明对白语义、口型同步或自然表演更好。

所有 8 条 MP4 都在 `ComfyUI/output/XIA-53/`，文件名 `independent-{scene}-{B,C}`（seed34001）或 `independent-{scene}-{B,C}-seed34002`；视频 hash、文件大小、视频和音频元数据、ComfyUI prompt ID 与执行时间完整记录在 `independent-results-two-seeds.json`。所有 8 条配有联系图，第二 seed 文件 `*-seed34002-contact.jpg`。

### 下一步决策（仍在 ComfyUI，不接 Canvas）

1. **Prompt 生成方法 A/B**：基于 `prompt-method-candidate-v1.md`，与 MiniMax 官方 Skill、DirectorSKILL 的真实产出对比，冻结 shot deck / state ledger / dialogue cues，独立测试纯 prompt 与配对 Guide。不能把人工仿写当真正 Skill 调用。
2. **Guide 与切点的关系**：锁模型/refs/seed/prompt，仅移动 Guide 的 frame_idx 或减少一个 Guide，测剪辑峰值变化与动作里程碑；同时进行人工逐帧切点、动作、道具/台词音频 QC。
3. **参考图生成 QA**：将角色身份、地理位置、动作阶段作为强制验图项，错误落地图须丢弃或重新生成，不能因为视觉好看而作为 Guide。
4. 用户已明确提示词生成法确认前**不接入 Canvas**。本轮没有变更画布或 Gateway 应用代码。
