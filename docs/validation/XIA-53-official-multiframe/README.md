# XIA-53 原生 Multiframe Add Guide 首次 GPU 冒烟测试（2026-11-06）

## 范围

**不是 M1.5 狐狸连续动作或 A→B→A 对话正式成绩**。本记录验证官方时尚四镜头样例的原生 `MiniMaxH3ReferenceToVideo → 3×MiniMaxH3AddGuide → BasicGuider → SamplerCustomAdvanced → AV decode → SaveVideo` 端到端链路。

- 模板来源：`Comfy-Org/workflow_templates/templates/video_minimax_h3_multiframe_reference.json`。保留 `official-multiframe-ui.original.json` 与 `official-prompt.txt`，并以不修改 Gateway 的独立 API 图 `official-multiframe-api.proposed.json` 提交。
- 机器：RTX 4090 24GB，ComfyUI core `2c75dc1b`。`ref2va_pruned_int8_convrot`、`qwen3vl_32b_minimax_h3_nvfp4_awq`、video/audio VAEs。
- 提交：`prompt_id=8a8f705d-489b-4365-995f-e59f1dc6d68a`，1024×576，192 frames，24fps，8s，seed 34001，20 steps，sampler `res_multistep`。
- 参考：`<Picture 1>` 的 `ref_images.ref_image_0`；独立 `AddGuide` at 36、72、120 帧，分别绑定官方素材图 2、3、4。图像 hash 见 `official-assets.json`。**Guide 图 2–4 只接 AddGuide，没有再接 `ref_images`，但 Prompt 中引用了其标签，因此标签语义可见性不应假定成立**：后续对比应补同图双输入路线。
- 接口响应：HTTP 200，`node_errors={}`，history `completed=true`、`status=success`。
- 输出：`/home/sean/projects/ComfyUI/output/XIA-53/official-multiframe-ref3-8s_00001_.mp4`。H.264 1024×576，24fps，192 帧，8.0s；AAC 音轨。2,017,174 字节；SHA256 `3eb4b61f65e6544699965c498cd0575156c8af68809a89f5941a552412070926`。
- 官方静帧锚点像素比较：在视频指定帧与对应输入图同尺寸 cover-crop (256×144) 后逐通道平均绝对差，36f=7.65/255、72f=5.75/255、120f=5.08/255。说明 **锚点图视觉高度匹配**，但这不是动作连续性、镜头切点、角色身份或音频质量评分。抽帧概览见 `contact-sheet.jpg`。
- 执行日志时间戳：ComfyUI history execution_start 1793899821175ms → execution_success 1793900173251ms；wall 约 352.1s（含加载/解码/编码）。运行过程 GPU 使用约 23GB，未计连续峰值。

## 未验证项

- 官方样例为不同造型、布景的时尚片，不代表跨镜头动作/身份一致。
- 未逐帧人工标注切点，未完整播放和听审音轨。
- 未验证 Guide 同时作为 `ref_images` 时的效果；未验证动态随时间变化的 guide strength。原生 Add Guide 没有 `strength` 参数。
- 未做无 Guide / 仅 Reference 的配对实验，也未重复运行；不可下稳定性结论。

## 下一步

1. 固定对话与狐狸基准，准备同种角色与空间状态下的相容图像；不要用官方不一致时尚参考当连续性案例。
2. A/B/C 配对单次直出：纯 Prompt；Prompt + Reference；Prompt + Reference + 中间 Guide。每组固定模型、seed、steps、resolution、fps、时长，保留 artifact hashes 和人工 QC。
3. 确认 Gateway 薄适配方案前不修改生产 JSON。
