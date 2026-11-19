# 014 · WAR-96 / 餐厅·S3 语义独立阶段发布与跨会话 Blender 复测（012 素材复用）

## S0–S1 · 冻结 Prompt 与真实 Qwen 图
- 模型: Qwen Image 2.1 Turbo INT8，seed 96111942，1024×576 / 8 steps，纯文本无参考图。
- 原图 SHA256: 88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28。
- **014 复用 012 冻结图片，未运行新 Qwen**。原 012 Qwen UTC: 2026-11-19T13:49:52.664450+00:00 → 2026-11-19T13:49:56.063936+00:00，总墙钟 3400 ms（非 GPU-only）。
- **图像合规：部分通过，但存在冲突**；图像关键身份可辨，失败不抹去。
- exactly four chairs not independently supported by pixels: three visible; one possibly off-frame/occluded
- 初步白模尺寸为 Agent 假设，既非 Qwen 像素真值也非 DA3 米制重建；导演视觉批准待审。

## S2 · DA3 真深度 / 可见 2.5D GLB
- **014 复用 012 DA3，未运行新 DA3**。原 012 UTC 2026-11-19T13:55:14.714089+00:00 → 2026-11-19T13:55:18.262974+00:00，原 012 墙钟 3549 ms。
- GLB SHA256 950970dc5e27f797bc253af55aff35be4140602fb1751a2e6eb98831eed280b0；保留为独立未米制配准参考，不可恢复遮挡小道具/隐藏面。

## S3 · Blender 建模前独立审阅与发布
- 复核 012 冻结视觉观察：三把椅子 O+A，第四 chair_right_far C+A，保留图像数量违例。
- 新 S3 检查 UTC 2026-11-19T16:25:07.259874+00:00；S3 发布时间另见 canvas-s3-receipt.json。
- S3 proposal SHA256 6515689c6383b5d848f7dd3df90d289663b75e27293afae5bd1f2576e27977d2，所有度量姿态是 Agent 假设。

## S3–S4 · 语义假设 → Blender 独立白模
- 关键物体 ID 独立可编辑；真实同一 Blender 场景 4 视图，初版 .blend SHA 209558924e7b380ec2e99b36dd1c152588b145d1268fe47f4f1e87ca9c9258ef。
- 实测 Blender Workbench 脚本内耗时 1122 ms；相机 main/top/reverse/detail。
- 源图不符合的空间关系和未知物体仍以 S1 冲突记录为准。

## S5 · 道具变化 / 保持矩阵冻结
- 剧情目标 napkin 已单独移动；其他指定道具变换不变，移动版 SHA 000dbe3c9ec5bb0ce9760b4cae8a89f8948a22c24e00bc0278b721166f44a199。
- 实测 Blender Workbench 脚本内耗时 900 ms；相机 main/top/reverse/detail。

## S6–S8 · 代理 Blocking 与复盘
- Proxy: LIMITED_PROXY_PASS_WITH_IMAGE_CONFLICT，检查 146 个位置点，简化碰撞问题 0。
- 图片仍有 Prompt 违例，完整网格、真实人物/摄影机 Blocking 与用户导演审阅均未通过或未做。
- Canvas 公共 API 回读通过后可称发布，但用户浏览器像素审阅仍 UNKNOWN。
