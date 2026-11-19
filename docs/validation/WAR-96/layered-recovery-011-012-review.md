# WAR-96 · 011 客厅 × 012 餐厅｜操作手册 v0.1 独立回归

日期 2026-11-19。两图为 Qwen 实际一次生成，DA3 Base 真实运行并遵守 Hive 获取/释放；Blender 四视图和移动前后共享研究脚本生成；Canvas 实验 ID 011/012 均已发布。

## 011 living
Qwen 27945ms，DA3 18524ms，Blender 初版 1283ms，移动版 468ms；这些为不同阶段墙钟，不能相加视作独立单次推理。
图像违例：remote/magazine occlusion order reversed: image shows remote ON magazine, prompt asked remote partly UNDER。
源图 SHA 1ac48c010c6924cc863b2ec87d97235767dac6d138c8b70d840e6c17fa0ff045；DA3 GLB SHA 7b0ee40c8b0be1b003656f6d2938f419426ed1ce3b797fb0d4c82cbde0f2e411；Blender 两版 SHA 0969176f2bd967972ce556013fbba4e733a2fa73a2ffcfe890b464addf7bdb7a / 27ac57d61e17df8e7a886e6224cca51b590365b1d06a961ab4fc38c473687373；当前 Canvas 16 个节点。

## 012 dining
Qwen 3400ms，DA3 3549ms，Blender 初版 1054ms，移动版 462ms；这些为不同阶段墙钟，不能相加视作独立单次推理。
图像违例：exactly four chairs not independently supported by pixels: three visible; one possibly off-frame/occluded。
源图 SHA 88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28；DA3 GLB SHA 950970dc5e27f797bc253af55aff35be4140602fb1751a2e6eb98831eed280b0；Blender 两版 SHA c504138c45c78d2371461668c6d80533f3eb7308567536758473fcca3f403dad / 73281d36c0b25f4b1ffec2bff59595a3a2b86f9e2cb8ca0437dcc54a7a6de556；当前 Canvas 16 个节点。

## 核心复核判断

- S1 **两例均非完全 Prompt PASS**：011 遥控器在杂志上而非部分藏在下面；012 三把椅子可见，第四椅由 C 用户约束 + A 假设补建，不是从像素自主恢复。
- S2 DA3 真相对深度/可见 GLB 两例 SUCCESS，仍不能判定小道具独立三维网格、隐藏面或准确公制。
- S3 保留原始 scene-proposal.json 和接触支撑修订 v1，修订前后物体 Z 与 provenance 可追查。
- S4/S5 同一个 Blender MCP 研究脚本在两种完全不同的房间里通过：稳定对象 ID、四视 Workbench、编辑对象、两个 .blend 版本、仅目标 matrix 改变。这里的几何 **来自人工/Agent 设定**，不是自动 image-to-Blender 度量恢复。
- S6 两例 2D AABB 简化通道代理和桌面支撑 LIMITED_PASS，并非真实网格/身体碰撞、摄影机轨迹或导演正式验收。
- S7 通过研究用 Canvas Agent 发布器逐阶段发表：每例 16 节点和真实输入输出，全部只新增/更新自己的主 Markdown，不影响已有节点。011/012 在运行完模型与 Blender 后才补发历史阶段，**仍未达到真正边运行边实时发布的 SOP 要求**。
- S8 下一步：明确 S1 有缺口时的可继续范围；强化 S3 使用可见关系优先于旧坐标模板；研究脚本参数化支持新案例；浏览器像素/正式 Director Blocking 仍有缺口。无 H3/生产代码修改。
