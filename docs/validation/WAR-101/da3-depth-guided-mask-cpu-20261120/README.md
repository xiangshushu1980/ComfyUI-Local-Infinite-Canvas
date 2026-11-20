# WAR-101｜第五轮：DA3 3D 连续性引导实例分割的 CPU 反证（2026-11-20）

状态：**DEPTH_GATED_CANDIDATE_ONLY / FULL_INSTANCE_MASK_FAIL / NO_POSE**。

独立研究 WAR-101，只读取 WAR-96 012 冻结原图、DA3 GLB，第三轮手工椅子可见核心及第四轮 GrabCut mask；输出全部在本目录。不调用 ComfyUI、GPU、云端服务、不做新 DA3 推理、不修改 WAR-96/016 或生产代码，不安装新依赖。

## 研究目标

检验仅凭已有 DA3 GLB 的**可见相邻点 3D 连续性**，配合已知椅子核心（人工多边形）和 GrabCut 前景候选，是否能排除第四轮 GrabCut 对桌下阴影/空隙的明显污染，恢复椅子完整实例 mask。

## 输入与参数

- 原图：`docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png` SHA-256 `88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28`，1024×576。
- DA3 GLB：同目录 `da3_run_01/surface.glb` SHA-256 `950970dc5e27f797bc253af55aff35be4140602fb1751a2e6eb98831eed280b0`。
- 第三轮六个人工前左椅核心多边形：`../da3-chair-mask-pose-cpu-20261120/run.py`。
- 第四轮 GrabCut 像素候选：`../da3-grabcut-mask-cpu-20261120/grabcut-visible-mask.png`，**该 mask 已知含桌下空隙误选，不当真值**。
- 可见 GLB 顶点用 UV 投影到 512×288 网格，缺失位置不填；从人工核心多源 BFS 沿 8 邻域扩展，要求 GrabCut 候选、有效深度、距核心不超过限定网格距离，且邻居 DA3 三维欧氏距离不超过门限（对角允许约 1.42 倍），无新推理。
- 三个 **人为选择、未经真值交叉验证** 的门限组合：
  - strict：3D 邻接阈值 0.009 DA3 相对单位，核心距离最多 8 网格；
  - balanced：0.015 / 12；
  - loose：0.025 / 18。
- 环境：Eric 已安装 OpenCV 5.0.0、NumPy、Pillow，CPU 1 线程；执行：`/home/sean/.venvs/qwen3-omni-vllm030/bin/python run.py`。

## 实际结果

| 阈值 | 可见 GLB 网格点数 | 核心外新增点 | 座面法线与地面法线绝对点积 | 座面局部水平带占比 |
| --- | ---: | ---: | ---: | ---: |
| strict | 6,601 | 3,237 | 0.76946 | 26.05% |
| balanced | 7,525 | 4,161 | 0.76946 | 26.05% |
| loose | 8,401 | 5,037 | 0.76946 | 26.05% |

单次脚本 CPU 耗时约 **0.80 秒**，不包含标注、脚本编写和人工审阅；数值为同一个 DA3 可见点云内部，非真实米制与独立照片精度。

视觉观察 `balanced-depth-continuity-overlay.png`：绿色的扩展区域**明显比 GrabCut 的大块全前景更少**，但仍进入桌下空间和木件附近的假目标；真正完整的椅子轮廓与遮挡处仍未准确分离。仅凭数量减少不能宣布分割更准。

三组阈值座面法线与地面、局部高度带完全没有区分能力，表示新门限在现有候选/几何上**没有修复座面几何瓶颈**。不继续做完整椅子姿态优化，也没有尝试偷补隐藏面/第四椅。

## 保留证据

- `run.py`：全部参数、来源、迭代门限，输出写入禁止覆盖。
- `result.json`：真实三个阈值的统计和限制。
- `strict-depth-continuity-overlay.png`、`balanced-depth-continuity-overlay.png`、`loose-depth-continuity-overlay.png`：同一源图叠图（黄色为手工核心，绿色为 3D 约束扩展）。
- `manifest.json`：证据文件 SHA-256 与大小。

## 判断与 CAST 的真实差异

**已经验证的本地收益**：DA3 提供可见深度/局部线段、地面方向及基于点云邻接的污染裁剪线索。

**没有解决**：完整椅子实例 mask、桌椅同材质遮挡/孔洞/阴影的语义归属、隐藏座面/腿的几何形态、由独立源图相机配准到 Blender 房间及原 Agent A/B。

**需要借鉴 CAST 的地方**：先可靠分离对象，再借助对象完整形态先验估计姿态，联合原机位图像与接触/遮挡约束。CAST 的官方 ObjectGen / AlignGen 并未运行，本实验没有声称 CAST 画面矫正成功。不要用局部 RMSE 改善替代原视角真实对象吻合。

## 下一步

Eric 常见缓存位置未发现已就绪的 SAM / GroundingDINO / YOLO 分割权重；可用现有 OpenCV/SciPy，但这不是语义分割模型。后续优先核实可信的 CPU 可行语义实例分割工具与权重授权，再进行隔离测试。不重跑本次阈值搜索。

本轮叠图已添加到独立 Canvas 项目 `coD6mFizSohl4Bl0sx_mm`；单一权威研究正文仍保存在 Eric Markdown。
