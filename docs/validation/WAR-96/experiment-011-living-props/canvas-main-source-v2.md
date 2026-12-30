# 011 · WAR-96 / 客厅 / 遥控器部分遮挡

## S0–S1 · 冻结 Prompt 与真实 Qwen 图
- 模型: Qwen Image 2.1 Turbo INT8，seed 96111941，1024×576 / 8 steps，纯文本无参考图。
- 原图 SHA256: 1ac48c010c6924cc863b2ec87d97235767dac6d138c8b70d840e6c17fa0ff045。
- Qwen UTC: 2026-11-19T13:48:40.712065+00:00 → 2026-11-19T13:49:08.656864+00:00，总墙钟 27945 ms（非 GPU-only）。
- **图像合规：部分通过，但存在冲突**；图像关键身份可辨，失败不抹去。
- remote/magazine occlusion order reversed: image shows remote ON magazine, prompt asked remote partly UNDER
- 初步白模尺寸为 Agent 假设，既非 Qwen 像素真值也非 DA3 米制重建；导演视觉批准待审。

## S2 · DA3 真深度 / 可见 2.5D GLB
- UTC 2026-11-19T13:53:07.584681+00:00 → 2026-11-19T13:53:26.108196+00:00，总墙钟 18524 ms。
- GLB SHA256 7b0ee40c8b0be1b003656f6d2938f419426ed1ce3b797fb0d4c82cbde0f2e411；保留为独立未米制配准参考，不可恢复遮挡小道具/隐藏面。
