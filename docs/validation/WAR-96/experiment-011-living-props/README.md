# 011 · WAR-96｜客厅 / 遥控器部分遮挡

采用操作手册 v0.1 做跨场景回归，已冻结请求 seed=96111941；详细状态由 stage-events.jsonl、原图、Qwen/DA3/Blender/Canvas receipts 与语义审阅决定。任何缺失/遮挡道具都应原样记录，不得冒充图像重建。


## 2026-11-19 · S0–S8 操作手册 v0.1 跨场景实测

- 真实输入：Qwen Image 2.1 Turbo INT8 / Prompt-only / seed 96111941 / 1024×576 / 8 steps；
  Qwen UTC 2026-11-19T13:48:40.712065+00:00 → 2026-11-19T13:49:08.656864+00:00 / 总墙钟 27945ms。原图 SHA256 1ac48c010c6924cc863b2ec87d97235767dac6d138c8b70d840e6c17fa0ff045。
- **图像合规 PARTIAL_PASS**：remote/magazine occlusion order reversed: image shows remote ON magazine, prompt asked remote partly UNDER；图像直接观察与后续 C/A 补充已在 semantic-observations.json 和 scene-proposal*.json 分开标识。
- DA3 Base fp16 mono 504px 单次真实执行：UTC 2026-11-19T13:53:07.584681+00:00 → 2026-11-19T13:53:26.108196+00:00 / 总墙钟 18524ms；GLB SHA256 7b0ee40c8b0be1b003656f6d2938f419426ed1ce3b797fb0d4c82cbde0f2e411；只作为未注册的可见相对结构参考。
- Blender MCP 通过 **共享研究脚本** scripts/blender_build_layered_from_proposal.py + scripts/mcp_run_layered.py：初版脚本执行 1283ms，状态版执行 468ms。初版/移动版 SHA256 0969176f2bd967972ce556013fbba4e733a2fa73a2ffcfe890b464addf7bdb7a / 27ac57d61e17df8e7a886e6224cca51b590365b1d06a961ab4fc38c473687373。
- 关键移动道具 tv_remote；固定 magazine, bowl：实际 Blender matrix-diff 核对仅目标对象发生变化，其余不变。共 4 机位 / 状态（主视、俯视、反打、桌面细节）。
- S3 支撑高度修订在 scene-proposal.json → scene-proposal-v1-support-corrected.json 和 stage-events.jsonl 保留；全部真实位置、房间米制和遮挡的隐藏结构属于 **A 假设**。
- S6 半径 0.27m 的简化 2D AABB 通道、桌面支撑复核：**LIMITED_PROXY_PASS_WITH_IMAGE_CONFLICT** / 采样 146 点；不等于真正可走通的 Blender mesh、导演镜头 PASS。
- Canvas 正式 Agent API 发布主 Markdown、原始 Prompt/Qwen 图、语义冲突、DA3 深度/置信、Blender 4视初始与移动、对照联系图；回读 16 个实验节点。浏览器独立像素审阅未做。详细调用/时长/事务 receipt 位于 canvas-*-intent/receipt.json。
- 当前不进入 DIRECTOR_APPROVED；所有媒体/GLB/.blend 仅 Eric 本地，Git/远端备份未完成。
