# WAR-101｜S10：餐桌四物件 YOLO/2D + DA3 高度 A/B（2026-11-20）

机器 Eric；Linear [WAR-101](https://linear.app/xiangshushu/issue/WAR-101)，保持 **In Progress**。复用 WAR-96 012 冻结 Qwen 图片、DA3 Base fp16 的 surface.glb，以及 S7 已运行的 YOLO11m 结果；**没有重跑 DA3/YOLO、没有 GPU、云推理、生产代码修改或 WAR-96 数据变更**。

独立研究画布：[Canvas Lab · WAR-101](http://canvas.localhost/canvas/coD6mFizSohl4Bl0sx_mm)。新阶段 S10 的正式发布回读为 **37 个节点／33 条连线**（从 S9 的 30／26 增加 7 张/文节点与 7 连线），回执：`verified_masks_v2/canvas-publish-receipt.json`。

## 目的、范围

延续 S9 前左椅「图像可见轮廓基线 A vs A + DA3 局部空间约束 B」的诊断方法，改为桌上 **玻璃杯、白盘、叉子、红色餐巾**。本轮仅针对各物体在同桌面的**相对高度**补充 DA3 深度，不将 A/B 伪装成全自动多自由度重建。桌面平面、相机信息在 **A/B 两组均依赖 DA3**，不是 DA3 vs 完全无 DA3 的盲测。

S7 既有 YOLO11m COCO 检测实际有 **cup（0.9012）、fork（0.9346）**，但此前只分件了三椅一桌；S7 的保留检测不包含盘子/餐巾。为同一实验涵盖全部四件，采用原图人工核对的**四套候选多边形 Mask**（杯、叉根据 YOLO 的框确认对象区域），**不可将这四套 Mask 称为 YOLO 自动实例分割**。所有候选多边形输入、人工校对叠图和后续算子都冻结保留。

## 验证数据

- 原图：WAR-96/012 `qwen_source.png` 1024×576，原 SHA256：`88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28`。
- DA3：`da3_run_01/surface.glb`（132,307 顶点／257,148 三角面，SHA256 `950970dc5e27f797bc253af55aff35be4140602fb1751a2e6eb98831eed280b0`）；3D 世界尺度不明。
- 桌面平面：从修正版人工排除四物件后的桌面区域取 28,628 个候选三角面中心，CPU RANSAC 固定阈值 `0.006` DA3 相对单位，**25,384 内点（88.7%）**；其法线与 S3 地面法线点积 **0.999457**。这是原源数据内部的一致性，不等于真实物理尺寸/平面 GT。

## A/B 控制条件

- **A**：原图四个轮廓反投影到**共同 DA3 桌面平面**，求桌面 XY、尺寸、朝向。薄物体厚度使用明确的简模假设；杯子高度通过原图杯顶/杯底像素几何估计。
- **B**：**完全保留 A 的 XY、宽/深、朝向、相机和简模类型**，仅以对应 DA3 可见表面相对桌面的高度 **P90** 代替竖向尺寸。P90 是样本统计量，**不是**物体的物理高度，尤其玻璃/遮挡/反射区域不保证可信。此设计只隔离「额外 DA3 物体高度」的效果，**尚未验证额外 DA3 对 XY/角度有无正收益**。
- Blender 5.2.3 CPU 创建 4 个物件/版本 × 2 版本的可编辑简模、原 DA3 内部相机、共享正交侧机位；实际渲染 4 图，新进程打开 .blend 检查 **REOPEN_PASS（4 A + 4 B Mesh，2 相机）**。
- IoU 用保存的 Blender Mesh 重新投影同源相机，再与**这次粗人工 2D 多边形**比较。这是轮廓代理内部对照，非独立物体 Ground Truth、非真实 3D/米制误差。

| 对象 | A 厚度/高度 | B: DA3 高度 P90 | A: 代理轮廓 IoU | B: 代理轮廓 IoU | 判断 |
| --- | ---: | ---: | ---: | ---: | --- |
| 红餐巾 | 0.0020 | 0.0151 | 0.826 | 0.772 | B 抬高，不改善 |
| 白盘 | 0.0040 | 0.0145 | 0.797 | 0.662 | B 不改善 |
| 叉子 | 0.0010 | 0.0019 | 0.342 | 0.342 | 几乎相同 |
| 玻璃杯 | 0.0435 | 0.0630 | 0.345 | 0.300 | B 不改善 |

**以上高度是 DA3 相对单位、非米制**。杯顶人工像素锚点的投影残差：A **3.35 px**，B **约 15.3 px**（详见 `evaluation.json`）；也不是绝对三维精度。

## 结果和决策

1. **DA3 有用之处：** 在这张图上，桌面法线稳定且与地面近乎平行。叉子可见表面基本贴桌面，杯子可见表面明显高出桌面；从物体位置到桌面支撑平面有实质空间线索。
2. **DA3 局限：** 单张图的局部可见点深度，不足以自动得出盘/餐巾/杯子的准确物理高度。只把可见表面 P90 当参数，会让 A/B 的图像轮廓更不匹配，这不等于 DA3 对真正三维高度一定错，但说明不能直接拿这个统计量作为最终建模高度。
3. **限制：** A/B 都使用 DA3 的共同相机/平面；后续若要检验 DA3 帮助相对 XY/朝向，需另设计独立几何/物理真值对照。粗掩码、简单白模、透视与遮挡会影响上表 IoU，不能将模型/人工掩码缺陷归咎于 DA3。
4. **建议：** 保留 DA3 提供**桌面/地面、支撑关系、粗层次**的能力；对象高度/尺寸/朝向由图像轮廓和结构先验决定，仅在几何置信可靠时使用 DA3 锚点。当前不重复同类深度推理，也不继续修补 DA3 破损可见 Mesh。

## 证据和复现

修正版（权威）：`verified_masks_v2/`

- `analyze_da3.py`、`inspect-result.json`、`four_proposals_overlay.png`、四个 `*_candidate_mask.png`；
- `compare.py`、`compare-result.json`（A/B 三维相对参数）、`evaluate.py`、`evaluation.json`、`four_props_AB_source_contact_sheet.png`（图像投影对照与内部伪 IoU）；
- `build_blender.py`、`blender-result.json`、`WAR101_S10_four_props_AB.blend`、A/B 同视角四张 Blender 图；`project_mesh.py` 和 `projected_shapes.json`；`reopen.py`、`reopen-result.json`；
- `publish_canvas.py`、`canvas-publish-intent.json`、`canvas-publish-receipt.json`。

此前 **S10 初版** `inspect.py` 名称覆盖 Python 标准库 inspect 导致导入失败，保留 `inspect.log` 和禁用后的源脚本。之后第一组人工盘子/餐巾 ROI 偏下，被可视化发现；保留根目录初版对照作为失败证据，另起 `verified_masks_v2/` 重新计算和渲染，不冒充初版可信结果。

后续阶段仍需显式比较最终模型与真实相机/几何对齐，不能因这一次对照宣布整个 WAR-101 完成。
