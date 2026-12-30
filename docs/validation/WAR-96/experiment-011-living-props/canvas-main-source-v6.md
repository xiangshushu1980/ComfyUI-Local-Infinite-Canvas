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

## S3–S4 · 语义假设 → Blender 独立白模
- 关键物体 ID 独立可编辑；真实同一 Blender 场景 4 视图，初版 .blend SHA 0969176f2bd967972ce556013fbba4e733a2fa73a2ffcfe890b464addf7bdb7a。
- 实测 Blender Workbench 脚本内耗时 1283 ms；相机 main/top/reverse/detail。
- 源图不符合的空间关系和未知物体仍以 S1 冲突记录为准。

## S5 · 道具变化 / 保持矩阵冻结
- 剧情目标 tv_remote 已单独移动；其他指定道具变换不变，移动版 SHA 27ac57d61e17df8e7a886e6224cca51b590365b1d06a961ab4fc38c473687373。
- 实测 Blender Workbench 脚本内耗时 468 ms；相机 main/top/reverse/detail。

## S6–S8 · 代理 Blocking 与复盘
- Proxy: LIMITED_PROXY_PASS_WITH_IMAGE_CONFLICT，检查 146 个位置点，简化碰撞问题 0。
- 图片仍有 Prompt 违例，完整网格、真实人物/摄影机 Blocking 与用户导演审阅均未通过或未做。
- Canvas 公共 API 回读通过后可称发布，但用户浏览器像素审阅仍 UNKNOWN。

## S3 补充｜真实场景构建前的支撑修订历史
- tv_remote: [-0.22, -0.08, 0.502] → [-0.22, -0.08, 0.49] / only Agent A contact-support correction
- magazine: [-0.23, -0.1, 0.474] → [-0.23, -0.1, 0.468] / only Agent A contact-support correction
- bowl: [0.38, 0.2, 0.53] → [0.38, 0.2, 0.515] / only Agent A contact-support correction
- 本轮是后补 Canvas 展示，底层 Stage S3 UTC 见 stage-events.jsonl；未伪装为实时发布。
