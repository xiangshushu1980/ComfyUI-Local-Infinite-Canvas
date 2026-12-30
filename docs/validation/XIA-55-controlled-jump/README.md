# XIA-55 · 统一单次跳跃受控复测（2026-11-06）

## 用户决策与前轮复核
用户完整观看首轮三条 MP4 后认为均已到达右岸。此为用户人工完整目测结论，先前 Agent 仅抽帧认为右岸干地不明确；两类证据并列。用户同意统一“跨溪动作为单次跳跃”复测，不改变 Canvas 架构，不使用 Add Guide。

## 方法
- 实际由 Codex Agent 读取本地官方兼容 `h3-prompt-writing` SKILL.md、Ref2VA 原文指南和项目 overlay，记录在 `codex-agent.log`；Skill SHA256: `12f813d46f7c120c033d538b6c785837b94bdafd41498ed865a099c29331985d`。
- Agent 输入 `agent-task.txt`、原样输出 `agent-output.raw`/`agent-output.json`、三份逐字 Prompt `one-prompt.txt`/`two-prompt.txt`/`three-prompt.txt`。
- 三个版本固定“同一狐狸从画面左岸一次跳到右侧干燥地面、四爪落地、末尾站稳”，变化仅为 Beat 的描述粒度：1=跳跃+落地；2=蓄力+跳跃落地；3=接近+蓄力+跳跃落地。
- Agent 自主选择三个版本均为单个 [Shot 1]，没有硬性剪辑目标；该结果不能评价跨切镜连续性。
- 三张 reference 沿用 `../XIA-55-beat-baseline/references.json`，按 Picture 1 身份、Picture 2 环境、Picture 3 狐狸/溪流关系顺序逐一接线。三张来自同一母图的派生，非独立拍摄素材。
- MiniMax H3 Ref2VA INT8 + `minimax_h3_ref2v_turbo_4step_v0.1_comfyui_bf16.safetensors`（LoRA strength 1.0），4 steps、res_multistep、seed 34001、1024×576、24 fps、192 frames（8 秒）、ref_image_size=match。与首轮相同；无 Add Guide/剪辑拼接；未动 Canvas。

## 实际结果
| 版本 | 镜头计划 | 视频实际长度 | 抽帧观察 | 自动强切 scene>0.3 |
|---|---|---|---|---|
| 1 Beat | 1 Shot | 8.00s | 跳跃/跨溪可见；右岸泥地可辨；约 7s 起站定；但抽帧中飞跃到触地包含较多连续跨步，需全片人工确认恰好一次起跳。 | 0 |
| 2 Beat | 1 Shot | 8.00s | 左岸短暂停顿/压身、约 4–5s 单次飞跃、6–7s 右岸泥地站定；按抽帧基本满足。 | 0 |
| 3 Beat | 1 Shot | 8.00s | 左岸接近、短暂压低/蓄力、约 5s 单次飞跃、6s 右岸、7–7.7s 静止；压身姿态短暂但可观察。 | 0 |

三条 GPU 输出均实际成功，H.264 视频和 AAC 音轨，ComfyUI /prompt 无 node_errors。抽帧在 0.25/1/2/3/4/5/6/7/7.7 秒，见每版 `*-contact.jpg`。没有全片逐帧审查或声音听审，因此“动作恰好一次”的完全合规仍需人工播放复核。

## 全量证据
- one: `/home/sean/projects/ComfyUI/output/XIA-55-controlled/1beat-jump-s34001_00001_.mp4` SHA256 `95c78a2562b245f2e70238f1b7eb203d900557999f917da445182f912dedca4b`；`one-api.json`、`one-submission.json`、`one-history.json`、`one-prompt.txt`、`one-contact.jpg`。
- two: `/home/sean/projects/ComfyUI/output/XIA-55-controlled/2beat-jump-s34001_00001_.mp4` SHA256 `12fd28365570397b62f34d7b6ed51243e973711b62299166d5fc2778e8888b2f`；`two-api.json`、`two-submission.json`、`two-history.json`、`two-prompt.txt`、`two-contact.jpg`。
- three: `/home/sean/projects/ComfyUI/output/XIA-55-controlled/3beat-jump-s34001_00001_.mp4` SHA256 `54819aa0a9860e18122d6430ac4c61b885a9979ecb1332024110d596a822643b`；`three-api.json`、`three-submission.json`、`three-history.json`、`three-prompt.txt`、`three-contact.jpg`。

## 结论与限制
- 统一跳跃动作之后，3/3 样本在抽帧中表现为向右移动、空中跨溪及站上右岸干地，末尾大致静止；比首轮“涉水 vs 跳跃”更易比较。
- 仍然只是固定一个 seed 的小样本；三个版本 Prompt 字数和动作细节依然不同，不能推断统计优劣。
- 官方 Skill 仍自主选择单镜头，因此跨镜头连续性问题尚未被本组实验覆盖。
- 不建议据此引入 Add Guide 或改 Canvas 架构。下一步宜用户逐条播放与评定起跳次数、压身是否足够明显、末帧四爪稳定，再决定是否需要跨 seed 或更明确镜头需求。
