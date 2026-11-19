# 013 · WAR-96 / 客厅·阶段发布与 Blender 重开验证（复用 011 冻结输入）

## S0–S1 · 冻结 Prompt 与真实 Qwen 图
- 模型: Qwen Image 2.1 Turbo INT8，seed 96111941，1024×576 / 8 steps，纯文本无参考图。
- 原图 SHA256: 1ac48c010c6924cc863b2ec87d97235767dac6d138c8b70d840e6c17fa0ff045。
- **013 复用 011 冻结图片，未运行新 Qwen**。原 011 Qwen UTC: 2026-11-19T13:48:40.712065+00:00 → 2026-11-19T13:49:08.656864+00:00，总墙钟 27945 ms（非 GPU-only）。
- **图像合规：部分通过，但存在冲突**；图像关键身份可辨，失败不抹去。
- remote/magazine occlusion order reversed: image shows remote ON magazine, prompt asked remote partly UNDER
- 初步白模尺寸为 Agent 假设，既非 Qwen 像素真值也非 DA3 米制重建；导演视觉批准待审。

## S2 · DA3 真深度 / 可见 2.5D GLB
- **013 复用 011 DA3，未运行新 DA3**。原 011 UTC 2026-11-19T13:53:07.584681+00:00 → 2026-11-19T13:53:26.108196+00:00，原 011 墙钟 18524 ms。
- GLB SHA256 7b0ee40c8b0be1b003656f6d2938f419426ed1ce3b797fb0d4c82cbde0f2e411；保留为独立未米制配准参考，不可恢复遮挡小道具/隐藏面。

## S3–S4 · 语义假设 → Blender 独立白模
- 关键物体 ID 独立可编辑；真实同一 Blender 场景 4 视图，初版 .blend SHA 90e6250637410549677b036de1ac7704cb85171ff8ebf4bdf2d241cc8b7c1390。
- 实测 Blender Workbench 脚本内耗时 1315 ms；相机 main/top/reverse/detail。
- 源图不符合的空间关系和未知物体仍以 S1 冲突记录为准。

## S5 · 道具变化 / 保持矩阵冻结
- 剧情目标 tv_remote 已单独移动；其他指定道具变换不变，移动版 SHA 2a64b9db23e31d0e40adeb01e300dcc5ca341f0ae1187cdba0377a0e94062a68。
- 实测 Blender Workbench 脚本内耗时 935 ms；相机 main/top/reverse/detail。

## S6–S8 · 代理 Blocking 与复盘
- Proxy: LIMITED_PROXY_PASS_WITH_IMAGE_CONFLICT，检查 146 个位置点，简化碰撞问题 0。
- 图片仍有 Prompt 违例，完整网格、真实人物/摄影机 Blocking 与用户导演审阅均未通过或未做。
- Canvas 公共 API 回读通过后可称发布，但用户浏览器像素审阅仍 UNKNOWN。
