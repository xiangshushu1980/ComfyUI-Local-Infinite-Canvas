# 012 · WAR-96｜餐厅 / 多个相似小道具与方向

采用操作手册 v0.1 做跨场景回归，已冻结请求 seed=96111942；详细状态由 stage-events.jsonl、原图、Qwen/DA3/Blender/Canvas receipts 与语义审阅决定。任何缺失/遮挡道具都应原样记录，不得冒充图像重建。


## 2026-11-19 · S0–S8 操作手册 v0.1 跨场景实测

- 真实输入：Qwen Image 2.1 Turbo INT8 / Prompt-only / seed 96111942 / 1024×576 / 8 steps；
  Qwen UTC 2026-11-19T13:49:52.664450+00:00 → 2026-11-19T13:49:56.063936+00:00 / 总墙钟 3400ms。原图 SHA256 88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28。
- **图像合规 PARTIAL_PASS**：exactly four chairs not independently supported by pixels: three visible; one possibly off-frame/occluded；图像直接观察与后续 C/A 补充已在 semantic-observations.json 和 scene-proposal*.json 分开标识。
- DA3 Base fp16 mono 504px 单次真实执行：UTC 2026-11-19T13:55:14.714089+00:00 → 2026-11-19T13:55:18.262974+00:00 / 总墙钟 3549ms；GLB SHA256 950970dc5e27f797bc253af55aff35be4140602fb1751a2e6eb98831eed280b0；只作为未注册的可见相对结构参考。
- Blender MCP 通过 **共享研究脚本** scripts/blender_build_layered_from_proposal.py + scripts/mcp_run_layered.py：初版脚本执行 1054ms，状态版执行 462ms。初版/移动版 SHA256 c504138c45c78d2371461668c6d80533f3eb7308567536758473fcca3f403dad / 73281d36c0b25f4b1ffec2bff59595a3a2b86f9e2cb8ca0437dcc54a7a6de556。
- 关键移动道具 napkin；固定 plate, glass, fork：实际 Blender matrix-diff 核对仅目标对象发生变化，其余不变。共 4 机位 / 状态（主视、俯视、反打、桌面细节）。
- S3 支撑高度修订在 scene-proposal.json → scene-proposal-v1-support-corrected.json 和 stage-events.jsonl 保留；全部真实位置、房间米制和遮挡的隐藏结构属于 **A 假设**。
- S6 半径 0.27m 的简化 2D AABB 通道、桌面支撑复核：**LIMITED_PROXY_PASS_WITH_IMAGE_CONFLICT** / 采样 146 点；不等于真正可走通的 Blender mesh、导演镜头 PASS。
- Canvas 正式 Agent API 发布主 Markdown、原始 Prompt/Qwen 图、语义冲突、DA3 深度/置信、Blender 4视初始与移动、对照联系图；回读 16 个实验节点。浏览器独立像素审阅未做。详细调用/时长/事务 receipt 位于 canvas-*-intent/receipt.json。
- 当前不进入 DIRECTOR_APPROVED；所有媒体/GLB/.blend 仅 Eric 本地，Git/远端备份未完成。
