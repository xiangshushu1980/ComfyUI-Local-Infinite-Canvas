# 012 · WAR-96 / 餐厅 / 多个相似小道具与方向

## S0–S1 · 冻结 Prompt 与真实 Qwen 图
- 模型: Qwen Image 2.1 Turbo INT8，seed 96111942，1024×576 / 8 steps，纯文本无参考图。
- 原图 SHA256: 88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28。
- Qwen UTC: 2026-11-19T13:49:52.664450+00:00 → 2026-11-19T13:49:56.063936+00:00，总墙钟 3400 ms（非 GPU-only）。
- **图像合规：部分通过，但存在冲突**；图像关键身份可辨，失败不抹去。
- exactly four chairs not independently supported by pixels: three visible; one possibly off-frame/occluded
- 初步白模尺寸为 Agent 假设，既非 Qwen 像素真值也非 DA3 米制重建；导演视觉批准待审。

## S2 · DA3 真深度 / 可见 2.5D GLB
- UTC 2026-11-19T13:55:14.714089+00:00 → 2026-11-19T13:55:18.262974+00:00，总墙钟 3549 ms。
- GLB SHA256 950970dc5e27f797bc253af55aff35be4140602fb1751a2e6eb98831eed280b0；保留为独立未米制配准参考，不可恢复遮挡小道具/隐藏面。

## S3–S4 · 语义假设 → Blender 独立白模
- 关键物体 ID 独立可编辑；真实同一 Blender 场景 4 视图，初版 .blend SHA c504138c45c78d2371461668c6d80533f3eb7308567536758473fcca3f403dad。
- 实测 Blender Workbench 脚本内耗时 1054 ms；相机 main/top/reverse/detail。
- 源图不符合的空间关系和未知物体仍以 S1 冲突记录为准。

## S5 · 道具变化 / 保持矩阵冻结
- 剧情目标 napkin 已单独移动；其他指定道具变换不变，移动版 SHA 73281d36c0b25f4b1ffec2bff59595a3a2b86f9e2cb8ca0437dcc54a7a6de556。
- 实测 Blender Workbench 脚本内耗时 462 ms；相机 main/top/reverse/detail。

## S6–S8 · 代理 Blocking 与复盘
- Proxy: LIMITED_PROXY_PASS_WITH_IMAGE_CONFLICT，检查 146 个位置点，简化碰撞问题 0。
- 图片仍有 Prompt 违例，完整网格、真实人物/摄影机 Blocking 与用户导演审阅均未通过或未做。
- Canvas 公共 API 回读通过后可称发布，但用户浏览器像素审阅仍 UNKNOWN。

## S3 补充｜真实场景构建前的支撑修订历史
- napkin: [-0.46, 0.12, 0.801] → [-0.46, 0.12, 0.759] / only Agent A contact-support correction
- plate: [0.12, -0.02, 0.79] → [0.12, -0.02, 0.7625] / only Agent A contact-support correction
- glass: [0.37, 0.32, 0.862] → [0.37, 0.32, 0.845] / only Agent A contact-support correction
- fork: [-0.16, -0.27, 0.792] → [-0.16, -0.27, 0.76] / only Agent A contact-support correction
- 本轮是后补 Canvas 展示，底层 Stage S3 UTC 见 stage-events.jsonl；未伪装为实时发布。
