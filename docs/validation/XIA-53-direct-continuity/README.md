# XIA-53 · 单次直出多镜头 2×3 初次真实实验（2026-11-06）

**状态：第一轮 6/6 生成成功；不是连续性最终验收。** 在远端 ComfyUI 使用原生 `MiniMaxH3ReferenceToVideo`、`MiniMaxH3AddGuide`、`BasicGuider`、`SamplerCustomAdvanced`；无 continuation、无跨段拼接，无 Canvas/Gateway 生产改动。

## 1. 控制变量与限制

- 两场景：`fox`（XIA-34 狐狸跨溪，切点 44/88/132 帧，4 shots）；`dialogue`（咖啡馆两人 A→B→A，切点约 56/125 帧，3 shots）。
- A：结构化多 Shot Prompt，**无参考、无 Guide**；B：结构化 Prompt + 一张角色/空间参考；C：和 B **完全相同 Prompt/Reference/seed**，额外加入时间点的 Add Guide。B/C Prompt 增加了 `<Picture 1>` 的角色语义段，所以 **A→B 不只改变图片条件，也改变了提示词**；只能作为工程级对照，不是严格单因子归因。
- 模型均为 `minimax_h3_ref2va_pruned_int8_convrot.safetensors` + 本机 `minimax_h3_ref2v_turbo_4step_v0.1_comfyui_bf16.safetensors`，`qwen3vl_32b_minimax_h3_nvfp4_awq`，视频/音频 VAE；4 steps，`res_multistep`，seed 34001，1024×576，24fps、192 frames/8 秒、AAC。均单次生成而非拼接。
- **非常重要：B 的参考图以及 C 的 Guide 图均从同场景的 A 组输出视频抽取，属于自举参考 / in-sample 对照，并非独立制作的分镜图**。它验证“参考是否被采纳”，不能证明独立 storyboard 指引、跨种子泛化或真正制作流程的可靠性。C 与 B 的 guide 增量能量化构图锚定，但它不能公正比较最终叙事质量优劣。
- 每个组合只有一次实际生成（n=1），尚未至少两次重复；不能推断稳定性、成功率/失败率或 Guide 在不同种子中的平均提升。

## 2. 六条真实视频与生成指标

| 场景 | 组别 | Comfy prompt ID | 推理端到端耗时 | MP4 SHA256（前 16 位） | ffmpeg scene>0.3 候选帧 |
|---|---|---|---:|---|---|
| fox | A | `d215a94c-8388-468c-a0a2-9f852bb9b032` | 100.75s | `f6ce997b2390a8d9` | [46, 88] |
| fox | B | `a4b79fd7-b6ad-4ea1-8b3d-586fc8fbee57` | 74.08s | `a6351f081c61fa20` | [46, 88] |
| fox | C | `b69da4e7-fccc-4c70-aafa-1758003a7ae8` | 72.86s | `15ce58294160d6d6` | [46, 89] |
| dialogue | A | `7deea2ce-5418-441a-802a-c58669fb006d` | 65.24s | `ea5be379a983c48d` | [58, 121] |
| dialogue | B | `84db543c-2901-4bf6-be35-414d22fefb1f` | 70.51s | `fd47ae3d639674d2` | [56, 117] |
| dialogue | C | `c077011b-75a9-4465-963e-62289e49670f` | 68.77s | `09d206bf4d491b08` | [55, 118] |

6/6 `history.status=success`，六条 MP4 均已存在于 `ComfyUI/output/XIA-53/`；全部 H.264、1024×576、24fps、192f/8.000s，带 AAC 音轨。**有音轨不等于对白正确或音频质量合格。** 全哈希、文件路径、ffprobe、开始/结束 timestamp 在 `suite-results.json`。

`ffmpeg select=gt(scene,0.3)` 的自动强切点只是候选，不能将其等同于人工确认的全部剪辑点（包括软切或转场）。狐狸三组都只检出两处强变化（约 46、88/89 帧），第三个目标 cut 132 **没有在此阈值下检出**；对话三组均检出两处转场，落在目标 56/125 附近（差异数帧）。

## 3. 中间 Guide 命中率（真实输出帧）

方法：抽取每条 MP4 的指定 `frame_idx`，与对应输入 Guide 图片统一 cover-crop 至 256×144，在 RGB 三通道计算 MAE（绝对差 0–255；越小越接近）。因为 Guide 图直接从 A 视频同帧抽取，A 列按定义接近 0，仅做基准，不算成功证明。

| 场景／帧 | A，无参考 | B，仅 Reference | C，Reference + Guide |
|---|---:|---:|---:|
| fox / 65f (2.71s) | 0.00 | 49.91 | **3.83** |
| fox / 110f (4.58s) | 0.00 | 57.02 | **3.82** |
| fox / 132f (5.50s) | 0.00 | 44.77 | **5.24** |
| dialogue / 75f (3.12s) | 0.00 | 34.72 | **3.62** |
| dialogue / 140f (5.83s) | 0.00 | 41.43 | **2.92** |

**可确认的结论：** 与相同参考和 Prompt 的 B 组相比，C 组能在目标时间点大幅提高画面与指定 Guide 的像素一致性；这是 **frame anchoring** 的直接证据。尚未证明全片动作物理合理性、对白语义正确或总体连贯性必然提高。

## 4. 抽帧初查（人工，非音视频完整审核）

- 狐狸 A：可见溪边接近、石头上的脚部/肩部蓄力、一次明显的腾空跨溪、对岸行走并回望；和 XIA-39 A2 “没有可信腾空” 相比是改进，但模型和采样设置也变化了，**不能归因于 Prompt**。B/C 同样出现大致四阶段，C 指定姿态匹配更精确。尚未逐帧审核运动物理、左耳缺口、每个切镜的连贯过渡；第三个硬切未被 0.3 阈值检出。
- 对话 A/B/C：可见双人建立镜头→男子过肩反打→女子过肩反打，人物服装、座位、背景及杯子大体保持；C 两个指定反打画面锚定更精确。**是否台词内容准确、口型和说话人同步，需要播放原视频并听审**。A/B/C 静帧不能作为语音验证。
- 图片证据：`fox-{A,B,C}-contact.jpg`、`dialogue-{A,B,C}-contact.jpg`。所有 Prompt、API JSON、提交结果均单独存储。

## 5. 决策与后续实验

1. 已通过的技术能力：原生 H3 `ref_images` 和 `MiniMaxH3AddGuide` 共存，并能对两个类型场景在任意帧锚定画面。无需先修改 Canvas。
2. 尚未证实的技术能力：独立制作 Guide 对动作连续性的增量收益、真正的时变 Guide `strength/weight`；原生 AddGuide 没有单独 strength 输入。
3. **下一轮关键任务**：用独立制作的狐狸蓄力/空中/落地参考和对话反打图，不从 A 视频截取；在 same Prompt/seed/模型/采样中重复 B/C（≥2 次），QC 逐帧检查跳跃唯一性和切点，完整听审台词/口型和杯子/视线。
4. 产品方向：先确立“哪些场景需要中间 Guide、几个 Guide 最合适”的基于证据的准则；再把轻量时间轴 guide points 接入 Gateway。当前没有更改 Gateway、Canvas 代码或重启服务。
