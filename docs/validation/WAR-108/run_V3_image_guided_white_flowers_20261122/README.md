# WAR-108 · V3 | G1 Video Editing + 编辑后的关键帧图片引导白花

## 实验契约与实际结果

- 用户当前对话授权连续 H3 视频验证。
- 目标：验证在 V2 已确定“文字能够使粉红花丛变白但替换范围漂移”之后，加入**一张精确修改过的目标样式图**是否可使变化更集中于原粉花的位置。
- Source Video1：冻结 G1 成片，SHA256 `69a9f9505a6b6e4c37ed4950b2a915b914f1a1cf6b87a69ea19cdaec2de3a189`。相同 1024×576/24fps/141f/seed34001/8 steps/Ref2VA INT8+turbo 8-step v1.1。
- Picture1：由 G1 第 0.5s 帧用 CPU/OpenCV HSV 局部重着色得到的目标参考图。原图其他区域、结构和人物不变，所见洋红花朵变为浅白/奶白色；没有生成新的三维几何和高质量材质。输入文件 ComfyUI/input/WAR108_V3_target_whiteflowers_style_20261122.png，SHA256 `c9566815a4af1335df4eef4699732bdff8531fc2e63c5c18fa4e32cce8acd377`，原始来源及并排图见 `target_white_flower_style_v2.png` / `source_vs_style_image_v2.jpg`。此参考图本身**不是无瑕疵的高质量真实照片**，只能用来检验局部外观转移。
- Summary 标记 `[video editing + reference generation]`；Video1 控制动作、镜头、结构和空间；Picture1 只描述想要的白花外观。完整 prompt/workflow/request/输入 SHA 在本目录文件中。更换图片输入和职责语义，是一项**组合变量实验**，不能断言是图片而非任务说明独立造成结果变化。
- 运行脚本首次调用因预提交字符串检查误以为 `[video editing]` 必须完全匹配而抛 AssertionError，发生在 Hive check/lease/Comfy POST 之前，**零 GPU 提交**；已经修复为检查真实组合任务标记。随后真实预检通过，唯一一次 ComfyUI POST `20cab5ca-df2c-405e-a180-d5f12b5d87a1`；执行状态以 `history.json` / `outcome.json` 为准，未在此提前宣布成功。
- 计划 Agent 审阅：与 G1、V2 在同一六个时间点做三联图 `G1_V2_V3_six_times.jpg`，检查白花覆盖原位置、原深棕灌木是否被不当替换、两真人是否发生静帧/多余人物/运动停止、摄像机是否漂移；颜色区域统计只作辅助，不等于准确语义分割。
- Canvas 仍需原目标浏览器重连后才能正式新增节点；不得创建第二个错误画布或覆盖历史。


## V3 执行证据和 Agent 审阅（2026-11-22）

- **实际执行**：唯一 ComfyUI POST `20cab5ca-df2c-405e-a180-d5f12b5d87a1`，History `SUCCESS`；视频 `/home/sean/projects/ComfyUI/output/WAR-108/V3-image-guided-white-flowers/V3_image_guide_white_flowers_seed34001_00001_.mp4`，SHA256 `797492d7f8a776cfb629c8c30420be7fd2586c3360074dcb8d8a91d8e6a95db0`；约270.5 秒；Hive lease 正常释放、队列清零。
- **审阅证据**：`G1_V2_V3_six_times.jpg` 三联图（0.5/1.5/2.5/3.5/4.5/5.5s），`source_contact.jpg`、`V3_image_contact.jpg`、`G1_vs_V3.mp4`，以及 HSV `flower_roi_stats.json` 和 `qc_metrics.json`。
- **内容编辑观察 PASS**：显眼的原粉红花丛改为持续出现的白花团；全六采样点近似洋红阈值比例为 0.000，和 V2 的局部统计相近。两名真人仍在场景中行走、摄像机大构图和石桥/园路/篱笆基本保持。
- **图片引导收益不明显（控制精度未通过）**：三联图中 V2 文本编辑与 V3 图片编辑极为接近，原本深棕红色的大灌木区域仍出现大片白花；白花占地、几何与原粉色灌木也未见被图片强锁。**未观察到图片让修改更精准**，不能将差异归因到静态图本身。
- **解释边界**：V3 改的是任务组合：[video editing + reference generation] + Picture1 + 对应的六段式引用职责；并非只加图片的严格单因素对照。Picture1 来源于源视频的 CPU 改色，含原有结构和缺陷，不可据此否定高质量重绘参考图的可能性。
- **阶段判断：V3_CONTENT_EDIT_PASS / IMAGE_GUIDANCE_PRECISION_GAIN_NOT_OBSERVED。** V0 照明风格、V2/V3 明确花丛修改都已证明 H3 有编辑能力；V1 泛化材质修复不响应。后续如要真正完成 GS 视觉缺陷修复，需要高质量独立目标外观/结构控制或局部掩膜；应另定义具体可见缺陷 ROI，不能再无限重复宽泛 Prompt 语义。
