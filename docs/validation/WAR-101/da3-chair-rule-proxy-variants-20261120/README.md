# WAR-101｜S12：YOLO + DA3 空间软约束 + 可编辑规则化完整椅子白模（2026-11-20）

工作机器：Eric。任务：[WAR-101](https://linear.app/xiangshushu/issue/WAR-101)，状态 **In Progress**。画布：<http://canvas.localhost/canvas/coD6mFizSohl4Bl0sx_mm>，本轮 **39 节点／35 连线 → 42／38**，正式 Canvas Agent API 发布及回读通过。

## 目标、输入与约束

复用 S9 既有同一前左椅 YOLO11m 的椅子可见 Mask、DA3 内部同源相机/地面平面、已有完整 12 部件椅子先验，以及 S11 DA3 局部锚点留一姿态结果。原始 Qwen 图片、DA3 `surface.glb`、YOLO 原始结果只读，不重跑推理、不用 GPU/云端、不动 WAR-96/016、生产代码或原有 S9/S11 .blend。只有 **一个物体、四套假设**，不是四把真正不同的椅子；不能把四套当作物体数量或 3D 真值。

S9 已有完整、可编辑的两套椅子白模 A/B。本轮的**增量**是：在同一 Blender 工程把 S9 A/B 与 S11 的两个不同锚点子集姿态 C/D 排列成 **4 套真正的、可编辑的低模完整结构**，用源相机和统一斜侧相机各渲染一次，直观检查深度锚点敏感性如何影响实体模型。

## S12 四种姿态（均为同一椅子，不是四个物体）

| 版本 | 空间信息来源 | 相同原图可见 YOLO Mask IoU | yaw | 解释 |
| --- | --- | ---: | ---: | --- |
| A：mask_only | YOLO Mask + **共用 DA3 相机和地面**；未再用局部锚点 | 0.835 | −45.9° | 轮廓优先基线，不是完全无 DA3 |
| B：all_DA3 | A + 3 个局部 DA3 椅背锚点 | 0.814 | −44.5° | 局部 3D RMSE 更小，图像 IoU 反而下降 |
| C：stable_two | A + 横梁/左立柱两个局部点 | 0.822 | −44.8° | 近似 B 的候选，名字不表示已证明稳定 |
| D：yaw_ambiguous | A + 横梁/右立柱两个局部点 | 0.807 | **−79.3°** | 局部点去留使 yaw 跳变约 35° |

该表中 IoU、yaw 都来自冻结的 S9/S11 **既有数值**，S12 只是将姿态真实建成 Blender Mesh 并实际双机位渲染，**不是再跑新的独立 3D 测量**。IoU 来自同源可见 YOLO Mask 和代理投影，不能验证不可见背面或真实方向。

## Blender 实证

- `build_blender.py`：Blender 5.2.3 Workbench CPU，统一 DA3 → Blender 坐标转换，复用同一个相机、地面坐标框架、假定比例及椅子局部形状。
- 每个版本 **12 个独立封闭盒状 Mesh**：座面 1、椅腿 4、椅背立柱 2、顶/底横梁 2、竖条 3；四个 Collection 共 **48 个 Mesh**。每个封闭部件 8 顶点/6 四边面，有材质颜色。**没有整椅拓扑焊接、无 PBR、无碰撞体/UV/骨骼。**
- 两个相机 `CAM_DA3_ORIGINAL_PROJECTED` 与 `CAM_SIDE_CLEAN_PROXY`，实际生成四套 × 原图/斜向 = **8 张 Blender Workbench PNG**，统一机位，不再用点云散点图代替 Blender 结果。
- `reopen_blender.py` 由**第二个 Blender 进程**打开 `WAR101_S12_four_full_proxy_candidates.blend`，验证四组各 12 个 Mesh、两个相机、每部件 8 点/6 面和文件 SHA：`REOPEN_PASS`。
- 展示图 `four_candidates_original_actual_blender.png`、`four_candidates_side_actual_blender.png` 来自 8 张**真正 Blender 渲染图的拼版**（拼版步骤使用 PIL，仅添加标签/排版）；与 S11 的 CPU 几何投影叠图严格区分。
- .blend SHA256：`8084541d60b52a628e6416f1f3ab94663fa3d011aaf4a24a749107f3d2349e41`。
- 源机位拼版 SHA256：`ff52db8f7cdbb551c31acab6ed321bf0fd091af6bb445938296efc6c51af431e`；斜视拼版 SHA256：`94417a7c82685f50b1849640f8f5f2f0763f1eaf10bcae1a75b185438659e709`。
- `canvas-publish-intent.json` 和 `canvas-publish-receipt.json` 保留目标、输入与节点/连线读回数据。
- 过程失败：第一次启动 Windows Blender 时直接传 Linux 绝对路径，Blender 误解析为 Windows 工作目录下的无效路径；改为 `wslpath -w` 转换后一次完整执行成功，原失败日志已被同路径新输出覆盖（这一步是**启动路径错误的前置尝试**，未生成 Blender 产物，不宣称错误原日志单独保留）。

## 判断

1. **模型编辑路径 PASS**：规则化资产先验可以把 DA3 残缺单视角表面**替换成完整结构的低模部件**，可从各角度观看、移动/编辑、保存和重新打开；但这些隐藏面是**假定形状**，不是“DA3 精准重建出的整个椅子”。
2. **DA3 对物体方向的可靠增益未通过**：少数手工局部锚点改变了 Root XY、比例与 yaw；去掉其中一点可让 yaw 相差约 35°，而原图可见轮廓 IoU 还可能下降。不能仅凭局部锚点内误差宣称更精准。
3. **空间信息的合理作用**：当前 DA3 的相机相对坐标、地面/桌面可辨平面、可见椅背结构可作**有置信度的软约束**；物体完整形状、尺寸比例和遮挡背面仍由模型先验/图像轮廓负责，需留下候选和不确定性。
4. **目前没有独立 3D GT**：即使一张源相机投影很接近图片，也不代表其他机位是真实的。绝对米制、准确的物体中心/朝向、遮挡面的几何、原 Blender Agent 房间配准仍未知。

## 下一步

不要继续简单增加同源 DA3 点约束或更换减面比例。对于 WAR-101 是否值得继续投入 DA3，下一步最有信息增益的测试应是：取得一张**已知真实几何和相机**的 Blender CPU 合成椅子场景，输出 2D 图片作为参考，给 DA3 同种任务跑一次（GPU 另获授权）或在现有 Blender 场景上做几何参照，再检验 DA3 是否比纯图片轮廓改善 Root XY / yaw / 尺寸；**不能用 DA3 自身作为自身准确率 GT**。若新 GPU 授权暂缺，也可以继续评估完全基于结构先验与多解 YOLO 2D 的交互可编辑流程，明确它解决的是工程编辑性而非深度真实精度。

**本次不新增 Linear Issue**，属于 WAR-101 对象级重建主目标的后续验证阶段；新独立研究目标/确有外部依赖时才拆分。
