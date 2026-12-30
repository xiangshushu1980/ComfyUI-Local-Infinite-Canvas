# WAR-121 · R2：Studio11 自动桌子分割 / 几何门洞提取（2026-11-23）

## 摘要 / 当前验收

**CPU 真实执行：** 已由现成 YOLO11m-seg（COCO）对 Studio11 7 帧图像自动输出 table 实例掩膜；通过原 Gaussian 500k PLY + 正确摄影机参数投影恢复桌面三维代理；在无 R1 门洞坐标参与的检测过程内，仅以自动桌子中心约束邻近墙面搜索，进一步由原始 3DGS 空间点密度找到矩形开口。实际 Windows Blender 5.3 创建独立命名对象和 4 个 PASSIVE Collider，保存、**重新打开并断言通过**。

**不得过度宣称：** (1) SAM3 本轮未调用；不存在已经通过的自动 open-vocabulary "door" 语义分类。门洞目前是 **几何空缺候选**，是由用户指定样本和几何规则赋予的类别。(2) 这是 YOLO 图像掩膜→近似桌面与点云空洞→Box Collider，不等于桌腿或整面墙精确 Game-ready Mesh。(3) 射线几何 QA 成功不等于真实人物可安全穿越；尚未做胶囊体、地面和完整墙面检查。

## 环境、不可变输入

- 工作机器 Eric，Windows Blender 5.3.0；ComfyUI 0.46.2 正常运行。仅使用其已有 Python venv 与本地权重，**没有对 ComfyUI 提交工作流，没有 GPU 占用/租约、付费调用或新推理权重下载**，没有改生产文件。
- YOLO 模型：/home/sean/projects/models/comfy/ultralytics/segm/yolo11m-seg.pt；ultralytics 8.4.120；脚本明确指定 CUDA_VISIBLE_DEVICES 为空与 device=cpu。
- 输入图像：WAR-116 P2 既有 EEVEE 16 samples 7 帧（1,24,48,71,94,118,141），缩到 960×540，用同一已冻结的 P2 141 帧摄影机数据。原始 500k Gaussian PLY 不改，沿用 WAR-116 P10 数据。
- R1 对照工程保持未修改：I:/BlenderAssets/Incoming/WAR121-first-round-20261123/WAR121_R1_Studio11_AB_SurfaceAndSemanticColliders.blend，SHA256 2076ffb2fa67437bb97b202811732e2d527bbe550115623dbc72ad0d537043f8。
- SAM3 状态：ComfyUI 自带 SAM3_Detect、SAM3_VideoTrack 节点及 ComfyUI-RMBG SAM3 源代码，但在核实的 ComfyUI 模型目录未发现匹配的 SAM3 模型权重。官方 SAM3 权重有访问条件；不假定源码/节点就代表已可运行。官方：https://github.com/facebookresearch/sam3；ComfyUI 原生节点：https://github.com/Comfy-Org/ComfyUI/blob/master/comfy_extras/nodes_sam3.py。

## R2-A 自动桌子掩膜（真实模型推理）

- 7/7 帧在 conf>=0.10 找到最高置信 dining table 实例；每帧最高置信度：1=0.77743，24=0.77341，48=0.73694，71=0.81563，94=0.83545，118=0.17672，141=0.62685。注意置信度 0.25 时仅 **6/7**；118 帧因遮挡明显减弱。
- 运行时间（脚本自己计时）：模型加载与 7 帧检测 **4.632s**；帧 1 首次推理 2.140s，其余约 0.32–0.36s。即 CPU 可重复的小样本实验，而非 GPU。
- 3 帧与 R1 人工桌面多边形对照，自动 **整张桌子**掩膜对**仅桌面** ROI 的 IoU 分别 **0.4805、0.4910、0.4657**，人工桌面区域覆盖率 0.6344/0.6961/0.6912，不能当作同一语义粒度下的模型优劣评价。由于 YOLO 覆盖桌腿，须筛选三维高度+多视图共识。
- 通过 P2 摄影机回投和 500k Gaussian 的高度峰，估算桌面 z=0.825m。前 5 帧模型掩膜在该高度平面的投影一致性（至少 4/5）、保留最大连通区域后，得桌面中心 **(1.123944,−1.574955,0.825)m**，估计大小 **1.5800×0.9113m**，PCA yaw **−4.231°**。
- 与 R1 **人工辅助**桌面盒中心差 **0.07868m**；长边比 R1 小 **0.335m**，短边大 0.0273m，yaw 差约 **9.37°**。由于遮挡/掩膜缺失，尺寸差异尚不能判定哪一方更接近真实桌面。相对 R1 纯 Mesh 面片 PCA −26.95°，本轮自动语义结果更接近照片主轴，但无独立朝向真值。
- 模型掩膜/拟合投影图像：I:/BlenderAssets/Incoming/WAR121-second-round-20261123/r2_auto_table_mask_0071.jpg 与 r2_auto_table_fit_0071.jpg；全部 7 帧同命名。原始 mask/置信度存于 yolo_cpu_detection.json，空间数据存于 r2_auto_segmentation_3d.json。

## R2-B 高斯点云密度自动提取门洞（不使用 R1 门洞标注做检测）

- 仅从本轮自动桌面中心（x≈1.124,y≈−1.575）定义相邻墙搜索范围：x=桌子 x+[0.8,2.3]m、y=桌子 y+[−1.5,2.15]m、z∈[1.5,2.55]m。统计 Gaussian 在 X 轴的墙面密度峰，自动选择 **x=2.59894m**；**未输入第一轮手工门洞角点**。
- 在该平面附近，比较每个 Y 条带的墙体低高度 z∈[0.18,2.02] 与上高度 z∈[2.25,2.65] 的单位高度点密度。低/高密度比 < 0.25 的最长连续带作为“开口候选”：**y∈[−1.72496,−0.27496]m，宽 1.450m**。由带内高处 Gaussian z 分布的 1.5 百分位，估算开口顶 **z=2.14941m**。
- 测试三种沿 x 的取样半厚 0.09/0.13/0.18m，均得到 y 开口宽 1.45m、顶部 2.149–2.150m；结果对这三个选项局部稳定。并非任意视角、任意场景均稳定。
- **后验独立参考 QA**：R1 人工多视角重建门洞在 R2 使用 RANSAC 剔除右上角帧 1 异常点后，宽 1.4909m、墙 x≈2.619m、顶高 2.1435m。几何提取与该人工参考差：宽 **−0.0409m**，墙 x **−0.0201m**，顶高 **+0.0059m**。这是交叉对比差异，**不是独立真值下的准确度证明**。R1 右上角帧1异常残差约 33.8px（对四帧精修解），四帧内误差≤1.37px。
- 读取 I 盘 r2_geometry_opening.json 的完整参数和三组厚度实验，以及 r2_wall_splat_occupancy.png 的原始平面密度热图。图中的黑色矩形几何空缺与宽门洞一致，但仍可能受 3DGS 缺点/遮挡影响；并非物理通行证明。
- **语义边界**：本步骤是由用户给定目标“宽门洞”和近桌墙面约束的 geometry-driven open passage candidate；并没有开放词汇模型将洞口识别为“doorway”。

## Blender R2 最终工程 / Collider 验收

最终工程（原 5M Gaussian 保留）：

I:/BlenderAssets/Incoming/WAR121-second-round-20261123/WAR121_R2_Studio11_AutoTable_AutoGeometryPassage.blend

SHA256 **d5d88cc47be601071da274e4e3b022293e4f0299496ca56c060f2e9c0dfefa7d**；137,266,728 bytes。Windows Blender 5.3 **真实重开 PASS**，5M Gaussian 原始数据、R2 review camera（WAR116 P2 f71）、R2 自动桌子 Empty、自动几何开口 Empty 均在。

独立活动碰撞体共 **4 个**：桌面 Top Box（基于自动 table mask）、AutoPassage 左右 Box 门柱与上横梁。原 R1 A/B 的 7 个、R2 中间手工修正版门洞的 3 个仍在同一派生工程，但 rigid_body.enabled=False 并默认隐藏，以保留完整可对比历史而不参与 R2 当前碰撞。原冻结 R1 和中间版的文件本身不改。

在保存前进行 5 条独立射线几何 QA：门洞中心 1.15m 高不碰撞；左、右门柱及横梁分别命中其 Collider；桌面垂直射线命中桌面 Collider。**5/5 射线条件通过、不是角色路径或实景穿墙验收**。R2 自动几何门柱厚 0.15m、立柱宽 0.12m、地面 z=0m 属规则代理假设，而非来源 3DGS 的物理检测。

输出目录完整：I:/BlenderAssets/Incoming/WAR121-second-round-20261123/。中间试验文件 WAR121_R2_Studio11_AutoTable_CorrectedManualDoor.blend（SHA256 e5d86409cb2e58c6621c7cbe7cd78af6bafe94d3dfe348c47f94facd75344b43）保留，记录 R1 手工点位 RANSAC 修正对照。最终报告 r2_autogeometry_blender_receipt.json，运行日志在本仓库本目录 r2-*.log，相关源码在同目录 r2_*.py。证据不覆盖。

## 下一轮的重点与尚未通过

1. **人物与镜头实际导航 QA**：在纯自动的四个 Collider 之外，使用地面和墙的空间语义代理补齐真实可用障碍，再跑人物胶囊扫掠（半径如 0.25–0.3m）和摄像机路径。尤其核查原 P10 粗 Mesh 在门洞位置误挡射线的情况；不能仅对“新门洞 Colliders”做通路判断。
2. **更准确的物体轮廓**：自动桌面长边与人工对照差约 33.5cm；优先把面片与自动像素分割配对裁边，恢复桌腿的几何和支持关系，而非每次手工添加 Collider。
3. **是否升级 SAM3**：只有需要真正自然语言 door/room 语义、复杂多物实例时，先确认授权、权重许可、存储及 GPU Hive Resource 租约；目前 YOLO + 点云密度对这两个样本可形成有效轻量原型，不需要马上下载/推理 3.1。
4. 留待不同场景泛化验证：本次检测范围来自桌子邻近墙面的规则，不能说明对任意场景、任意旋转墙方向有效。未做真实物理 NavMesh、图像尺度真值、Unity 导入、全 5M 重建和 GPU 计算。

**任务状态：R2 样本实验已完成；WAR-121 整体继续 In Progress，P3 导航验收尚未通过。**
