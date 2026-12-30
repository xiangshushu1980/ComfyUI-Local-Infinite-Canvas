# XIA-56 · H3 官方 Skill 对话 Beat 粒度 / 观察焦点：真实 8-step Ref2VA 对照

## 输入与运行边界
- 日期：2026-11-06，Linear XIA-56。只使用官方兼容本地 h3-prompt-writing Skill；Codex Agent 在独立日志中真实加载规则并自主写 4 份完整六段 Ref2VA Prompt。
- 保持同一咖啡馆、人物、左右席位、白杯位置、固定两句中文对白；原设想公园长椅调整为已验证参考图中的咖啡馆，避免资产不一致。
- 4 版共享情节及完整台词；1 Beat 整体问答，2 Beats 提问/迟疑+回答，3 Beats 粗为问/迟疑/答及反应，3 Beats 细增加眼神/嘴唇/手指/吸气/反应的**观察关注点**而非强制 Shot 指令。
- 由同一参考母图裁切 Picture 1 (女性身份)、Picture 2 (男性身份)，Picture 3 保留双人空间全景；三资产均来自一张母图，不能代表独立多源身份绑定性能。
- 固定 ComfyUI H3 Ref2VA INT8、LoRA `minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors` strength_model=1.0、8 steps、res_multistep、1024×576、24fps、192帧8秒、seed 34001、ref_image_size=match；LoRA 文件名含768p，但本轮沿用576p输出规格以控制其余变量，不将其称为实际768p视频。
- 仅 ComfyUI 一次直出，不使用 Add Guide、Hybrid、DirectorSKILL，也不修改 Canvas/模型架构。

## 版本与来源
- Skill path: `/home/sean/projects/comfy-ops/.pi/skills/h3-prompt-writing/SKILL.md` SHA256 `12f813d46f7c120c033d538b6c785837b94bdafd41498ed865a099c29331985d`
- 8-step LoRA path: `/home/sean/projects/models/comfy/loras/minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors` SHA256 `e56863a7524e0300729cbb7b64cc8b548d90698c1abbf7d83898b0122fbe1e81`
- Picture 1: `/home/sean/projects/ComfyUI/input/XIA56_ref1_woman.png` (490x535) SHA256 `8b846eabbc58600c43c36d322ab341ab13034cdbca38cfb3c1f91ea18b4ae5d7`
- Picture 2: `/home/sean/projects/ComfyUI/input/XIA56_ref2_man.png` (504x535) SHA256 `d70ec498a488d6ee57710162e12606e993a3deeb41a3286f183e69ca0c949554`
- Picture 3: `/home/sean/projects/ComfyUI/input/XIA56_ref3_cafe-two-shot.png` (1024x576) SHA256 `721617ab9d9f761c4c515da270de72fe3c7087b381a1a35e34412c4dbada75bf`

## 结果
| 版本 | Skill 自主 Shot | Skill cut | H3 scene>0.3 发现的帧 | 抽帧观察 |
|---|---:|---|---|---|
| beat1 | 1 | 无 | [] | 保持双人同框，左右/杯子稳定；未见明显硬切 |
| beat2 | 2 | 00:03.600 | [] | 虽规划 2 Shot，实际画面仍几乎始终双人同框，未检出强切 |
| beat3_coarse | 3 | 00:02.700, 00:03.800 | [65, 93] | 约第3秒切到强调男方的构图，再约第4秒切回双人同框；角色/杯子基本稳定 |
| beat3_focused | 3 | 00:02.700, 00:03.800 | [65, 93] | 同样切到偏男方中近景并切回双人同框；男方手部与目光重点有所强调，但微表情动作完整性不能仅凭9帧确认 |

- 自动强切检测 `scene > 0.3` 与抽帧人工目测互补；[65,93] 对应约 2.71、3.88 秒，接近 3 Beats 规划的2.70/3.80秒。未检出切点**不等于**不存在任何软切/运动变化。
- 8-step LoRA 的四个视频实际生成成功，容器 H.264 视频 + AAC 音轨，8s/192帧，每例保存提交与真实 history。抽帧时点为0.25、1、2、3、4、5、6、7、7.7秒。
- 暂未完成全片逐帧审核、音频听审或语音转写：不宣称中文逐句准确、发声顺序、口型同步和全部细微关注点已经通过。
- 单 seed 测试，样本量不足以推断稳定概率；Beat 描述粒度与最终 Prompt 复杂度/镜头具体性一起变化，不将差异单因子归因于 Beat 数量。

## 关键解释
1. **Beat 不等于 Shot**：Skill 面对一场简单狐狸跨溪选择1 Shot，面对相同双人对话随 Beat 表达需求产生1/2/3 Shot 规划，有实际规则敏感性的证据。
2. **模型执行镜头设计并非必然**：2 Beats 版本把 Shot 2 写成与 Shot 1 类似的平衡双人构图，H3 没产生明显画面切换；3 Beats 版因中间切到男方倾向构图而更容易执行硬切。镜头之间的视觉差异可能比只写 Shot 标签更重要。
3. **观察焦点可作为 Beat 内结构**：细节版没有多加 Shot，但改变中间镜头构图，便于看男方视线/手指；细节是否真实达成仍需定向 QC。
4. **音画与连续性仍需人审**：包含中文声线、说话者与表情对齐，尤其在跨 Shot 处，不可由静态抽帧认定通过。

## 全量可复现材料
- `agent-task.txt`、`codex-agent.log`、`agent-output.raw/json`、`references.json`、`comparison.json`。
- 每版 `*-prompt.txt`、`*-api.json`、`*-submission.json`、`*-history.json`、`*-contact.jpg`；`results.json` 原始视频/hash/执行参数/自动场景候选。
- beat1: `/home/sean/projects/ComfyUI/output/XIA-56/beat1-s34001-8step_00001_.mp4` SHA256 `8ee8132bb4ae850360b04e004b06ae82769f37e75d52eff0b2d88bbe45e2fb54`。
- beat2: `/home/sean/projects/ComfyUI/output/XIA-56/beat2-s34001-8step_00001_.mp4` SHA256 `1c8dcceca41b378e264144dc2cd8771152bbfcc56d662386f8dcfed7023a9ca3`。
- beat3_coarse: `/home/sean/projects/ComfyUI/output/XIA-56/beat3_coarse-s34001-8step_00001_.mp4` SHA256 `85e47d275908c2bd2c62eb34cbb271f48ba9afa3b50a07a1799dc41cadf4f74b`。
- beat3_focused: `/home/sean/projects/ComfyUI/output/XIA-56/beat3_focused-s34001-8step_00001_.mp4` SHA256 `ba2a4cfcb729dce3a63859fd3d58d53fdeca7a801d6948ff6ed2e4cf07ff801a`。

## 建议下一轮
- 用户完整观看 4 条视频，重点听审两句中文原话、说话人/口型、3 Beats 第2镜头反应和细节版手指动作。
- 再做一组**固定3 Beats、相同台词**的视听焦点变体，不硬性指定Shot数，以确认观察焦点影响表现是否跨 seed 稳定；之后才考虑向 Canvas Beat IR 增添可选 `observation_focus` 字段。
- 不因这些结果引入 Add Guide，也不修改 Canvas 架构。
