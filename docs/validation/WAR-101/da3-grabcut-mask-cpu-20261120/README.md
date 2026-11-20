# WAR-101｜第四轮：CPU GrabCut 椅子实例掩码反证｜2026-11-20

状态：**GUIDED_GRABCUT_FAIL_TO_SEPARATE_CHAIR_FROM_UNDERTABLE_BACKGROUND**。只针对本地餐厅冻结图前左可见椅子，独立于 WAR-96 / 016。未改生产文件、不调用 GPU/ComfyUI/云端、不新安装库或模型，不覆盖前几轮输出。

## 目标与输入

检验低成本传统图像分割能否在**桌椅木色相近、局部遮挡**条件下，优于之前手工窄区域过滤，并改善 DA3 座面三维数据污染。

- 固定输入：`docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png`（SHA-256 `88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28`）及其 `da3_run_01/surface.glb`（`950970dc5e27f797bc253af55aff35be4140602fb1751a2e6eb98831eed280b0`）。
- 复用第三轮 **六块前左椅背/座面人工核心 polygons** 作为前景种子；添加人工桌面四边形硬背景 exclusion 及限定的椅子搜索框。模型仍是 OpenCV GrabCut 局部 RGB GMM，**不是自动语义实例分割/CAST**。
- 复用 Eric 已有 Python `/home/sean/.venvs/qwen3-omni-vllm030/bin/python` 的 OpenCV 5.0.0、NumPy、Pillow，仅 CPU 1 线程，固定随机种子 101，迭代 7 次；无新安装，无 GPU 调度。
- 运行：`/home/sean/.venvs/qwen3-omni-vllm030/bin/python grabcut_test.py`（代码防止覆盖 `grabcut-result.json`，重复应新建实验目录）。

## 真实结果

| 量 | 观察 |
| --- | --- |
| 人工部件核心像素 | 16,886 |
| GrabCut 保留像素 | **53,213** |
| 相比核心扩展像素 | **36,523** |
| DA3 GLB 反投影落入新 mask 的可见点 | 11,312 |
| 连通块 | 1 个主要连通块；10 个像素小碎片剔除 |
| 桌面多边形内部漏选 | 0，**因明确硬背景禁止而成立，不能作为自动分割准确率** |
| 原人工座面 ROI 的 DA3 点 | 1,201，平面法线对地面绝对点积 **0.75633** |
| GrabCut 选出的同一座面区域 DA3 点 | 1,212，平面法线对地面绝对点积 **0.75628** |
| 落在最密地面平行 ±0.006 高度带的座面比例 | **25.90% → 25.91%**，基本不变 |
| 仅此脚本 CPU 时间 | **约 2.02 秒**，不含人工标注/研究、写报告 |

**看图判定**：`grabcut-chair-overlay.png` 中绿色扩张不仅覆盖椅子，还明显进入桌下深色空隙和阴影，呈连续的大块假前景。它不是可靠的椅子完整 mask，不能将保留 53,213 像素当作成功增加椅子几何；新反投影的 11,312 点存在严重语义污染。人工硬排除桌面虽然避免直接选桌面像素，却不等于算法能理解两种木质物体的边界。

**座面约束无增益**：DA3 座面局部平面方向的绝对点积和水平高度带比例均几乎不变。像素层颜色分割没有修复三维座面深度/形状问题；此结果没有再跑整椅位姿拟合，遵守失败停止条件。

## 证据

- `grabcut_test.py`：初始化方式、六块手工椅子 core、人工桌面 background、GrabCut 固定参数、面积与点云/平面分析，可复现。
- `grabcut-result.json`：所有计数、参数、失效说明、耗时与冻结输入 SHA。
- `grabcut-visible-mask.png`、`grabcut-chair-overlay.png`：像素 mask 及源图叠图（绿色新增前景、黄色原核心、橙线桌面 exclusion）。
- `grabcut-visible-points.ply`：反投影候选点，**混合了椅子与非椅子的错误样本；禁止作为真实椅子 Mesh**。

## 判断与下一步

1. **简单木色规则 + PCA / GrabCut 前景扩展不是充分的对象级实例分割**；桌椅同材质、局部遮挡、深色桌下空间导致图像层 GMM 泛化严重失控。
2. 后续候选优先检查已有本地语义实例分割能力（或在明确授权新模型时试轻量实例分割），并结合 DA3 的 3D 不连续/相机视线、支撑关系而不是仅 RGB 扩张。当前不能宣称已排除桌面/遮挡污染。
3. 如果干净实例 mask 仍无法使座面法线、深度/接地符合几何，说明缺的不只是分割，还有对象形状/遮挡先验，这正是需要借鉴 CAST 的 ObjectGen/AlignGen 思想之处。**不要部署未公开的官方 CAST 权重，不重跑 WAR-96/016。**
