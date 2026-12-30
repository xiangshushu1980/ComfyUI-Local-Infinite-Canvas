# WAR-101｜S14：Blender 真实 Mesh / 已知相机 GT 的 CAST 思想最小 CPU 验证

日期：**2026-11-20**　工作机器：**Eric**　Issue：**WAR-101**　阶段：**S14 完成；图像忠实度/三维几何实测有限，真实参考图未验**。

> **边界**：这个实验不是 CAST 论文 ObjectGen/AlignGen，也不包含 MoGe、DA3、YOLO、ComfyUI、H3、云端或新 GPU 推理。使用 **Blender 5.2.3 Cycles CPU** 生成独立 3D 真值图，随后用 **numpy + Pillow** 对 Blender 实际三角 Mesh 的顶点/三角面做独立 CPU 透视投影、掩码 IoU 和位姿搜索。无生产代码/服务配置修改。没有将 S6–S13 的冻结文件当作新实验输入，也没有改变 WAR-96/102。

## 1. 想回答的四个问题

1. **P0 相机契约是否正确？** Blender 相机矩阵、像素内参、图像坐标是否能与独立数学投影精确互认，而非 DA3 内部自洽？
2. **错误 FOV 能否被物体位姿补偿？** 在 Blender **已知 3D GT** 上同时报告图像 Mask IoU 与 x/y/yaw/scale 对真值误差。
3. **P2 多形状候选有无增益？** 同起点、同搜索预算比较错误固定 Mesh、已知正确 Mesh oracle、多候选形状切换+再对齐。
4. **是否跨样本成立？** 用遮挡/无遮挡、不同摄像机视角 holdout、另一真物体形状（panel）和另一 yaw（−35°）检查；重点记录失败而非只展示最好例子。

## 2. 独立 Blender 场景与可复现条件

- Blender：**5.2.3 LTS**；后台 `--background --factory-startup -t 2`，`scene.render.engine='CYCLES'`，`scene.cycles.device='CPU'`，固定 **2 CPU 线程**、8 samples、无去噪。命令额外设置 `CUDA_VISIBLE_DEVICES=-1 HIP_VISIBLE_DEVICES=-1`。Windows 安装的 Blender 从 Eric WSL 使用 `wslpath -w` 转换路径；**没有启用或租用 RTX 4090**。
- 真实三角网格（不是 2D 盒子直接画图）：三套有座面、四条柱状腿、背立柱、bevel/圆柱细节的候选。**slats：12 个子 Mesh / 664 三角面**；**panel：8 子 Mesh / 448 三角面**；**low：8 子 Mesh / 448 三角面**。物体通过独立的 Empty Root 存储位置/yaw/统一尺度，场景有真实桌子 Mesh/地面支持面。三种候选**不是三把椅子**，是同一物件的三个可能完整几何。
- 原画面 640×480，针孔相机水平 FOV **58°**，已知 `K_px=[[fx,0,320],[0,fx,240],[0,0,1]]`，`fx=320/tan(29°)`（数值在 `blender_manifest.json`）；世界约定 Blender **X 右、Y 深、Z 上**，camera `-Z` 朝前，image v 向下。投影用 Blender `camera.matrix_world` 逆矩阵求相机坐标，再用 K 投影。CPU 搜索的 320×240 Mask 按二值颜色 mask BOX 降采样，`fx` 同比例缩放；不偷偷重新拟合相机。
- slats GT：root `x=-0.32, y=0.32, z=0, yaw=25°, scale=1`（Blender 合成单位）。图像以椅子**红色 emission**、遮挡桌子**蓝色 emission**、背景近白色编码，用颜色阈值提取可见 Mask；这只是可靠像素分割真值，不声称自然照片的自动实例分割。
- 渲染参考图共 **5 张**：slats GT + 桌遮挡、slats GT 无桌、slats GT 斜视相机（供 holdout）、slats yaw=−35° + 桌、panel GT + 桌。参考图必须来自 **Blender Cycles CPU**；优化器没有重新生成它们。
- 数据结构：`mesh_{slats,panel,low}.json` 保存 Blender 评估后（含 bevel Modifier）的 canonical-space 顶点、三角面及部件数量；`blender_manifest.json` 保存五组 GT 的根位姿、实际每张相机 world matrix、相机内参、条件和渲染时长；`S14_camera_mesh_gt.blend` 可继续编辑。

## 3. P0 相机与 Mesh 独立校验

**独立数值投影**：用 `world_to_camera_view` 与投影公式在固定的 4 个世界锚点核对，最大偏差 **1.30×10⁻⁵ px**（数值浮点精度内）。无需从原图再“猜” FOV，能明确固定与记录其来源。

Blender Cycles 颜色 Mask 与独立 CPU 三角片投影（固定同一真 Mesh/真 pose/同一个 K）比对：

| 来源 | 可见轮廓 IoU | 结论 |
| --- | ---: | --- |
| 原相机 + 桌遮挡 | **0.9070** | **通过预设 ≥0.90 的原机位检验门槛** |
| 原相机 + 无遮挡 | **0.9136** | **通过** |
| 侧面独立视角（同真 Mesh/真 pose） | **0.8625** | 仅供 holdout，不达到 0.90：独立像素栅格化和固定桌面遮挡 Mask 存在偏差 |
| yaw=−35°（同真 Mesh/真 pose） | **0.8781** | 仅供另一真姿态对照，独立栅格近似的误差影响更明显 |
| panel 真实形状（同真 Mesh/真 pose） | **0.9501** | 通过 |

**为何没有全部 1.0？** 输入是真正的 Blender 三角 Mesh 与 Cycles 抗锯齿图；评测端使用 Pillow 三角形并集绘图、固定桌蓝色 Mask 相减，**不是和 Blender 完全相同的三角形逐像素深度测试/多重采样渲染器**。该落差属于评测近似误差，不能把 0.90 视为模型“真实重建精度 90%”。对 side/yaw 变体未通过 0.90 的检查必须留在证据中。

### 固定真值 Mesh / pose、仅修改 FOV（原相机带遮挡）

| 投影 FOV | 可见 Mask IoU |
| ---: | ---: |
| 46° | 0.3117 |
| 52° | 0.4441 |
| **58°（真 K）** | **0.9070** |
| 64° | 0.4838 |
| 70° | 0.3410 |

**观察 O**：在几何/位姿冻结时，FOV 错误使匹配迅速下降，与 S13 合成程序趋势一致。这次源参考图来自 Blender 独立渲染，并且投影契约通过数值核验。

## 4. FOV 与姿态的代偿：2D 分数不能解释成 3D 精度

放开 x/y/yaw/scale，保持每个候选 FOV 固定，CPU 三角面轮廓 IoU 坐标下降优化（**通用、与 GT 无关的 3×3 y/yaw 多起点**，每个方案同预算）：

| 固定 FOV | 最佳优化后 IoU | 相对 GT 深度 y 误差 | 相对 GT 尺度误差 |
| ---: | ---: | ---: | ---: |
| **46° 错 K** | **0.910** | **0.42** | **0.170** |
| 58° 真 K | 0.815 | 0.04 | 0.0125 |
| 70° 错 K | 0.884 | **0.40** | **0.1625** |

错误的 46° FOV **在这次有限搜索中竟能取得高于真 K 局部优化的 2D IoU**，但 3D y/scale 明显错。真 K 情况下 2D search 仅 0.815（小于真 GT 投影 0.907）意味着当前简单优化器存在局部极值与预算限制，不能说“错 FOV 比真 FOV 好”。也不能将任一错误 K 下的高分解释为相机/几何恢复成功。

这是强烈的**工程设计约束**：K 要显式记录来源并被校验，不能以每件物体自由平移/缩放来掩盖未知 K；源图 IoU 只能作为多个观测之一。

## 5. P2 候选形状替换：同起点公平比较

先在带桌的 slats GT 参考图上优化错误 `panel`，冻结其最后 pose 作为四路线共同初始值，保持固定真 K、相同四层坐标下降步长/优化预算：

| 方案 | 可见 Mask IoU | 解释 |
| --- | ---: | --- |
| 固定错误 panel，继续只调姿态 | **0.7409** | 不改变被错误先验确定的实体形态 |
| 固定 low 形状 | 0.7142 | 另一错误形态 |
| 已知真 slats Mesh，仅调姿态（oracle） | **0.9176** | 真实形态上限对照，不能当重建模型已自动知道真形状 |
| 面板/低背/竖条候选中选分更高者再优化姿态 | **0.9176** | 自动选择 slats，之后迭代停止 |

相对错误 panel 提高 **+0.1767 IoU**；**同分于正确 Mesh oracle**，不能宣称循环有超越正确几何先验的独立优势。真形状候选已经在备选集合中；若真实图中缺乏准确的形状候选，此实验无法凭空补出缺失背面。

**侧视保留检验（与拟合阶段完全不同的 Blender 相机）**：真 Mesh/真 pose 基线约 **0.8625**；继续错误 panel 的候选 **0.6640**；正确 slats oracle 与自动更替均约 **0.8129**。说明源机位选择合适的 Mesh 对侧视结构有益，但这不是高保真多机位重建的通过证明：独立侧视真值自身与近似投影只匹配 0.8625。

## 6. 不同姿态与不同真形状的附加 GT

| 新 Blender 参考图 | 真实形状 / yaw | 真 Mesh 独立投影 IoU | 多起点搜索的最优形状及 IoU |
| --- | --- | ---: | --- |
| 另一姿态 + 桌遮挡 | slats / **−35°** | 0.8781 | **slats / 0.8922**（panel 0.750、low 0.715） |
| 改成另一真实椅背 | panel / **25°** | 0.9501 | **panel / 0.9416**（slats 0.755、low 0.739） |

因此候选选择并非只在 slats + 25° 的初始参考图成立；**不过这两组仍是同一程序创建的相近结构**，远远不能当跨类别自然图像的模型效果。另一姿态的 GT 重投影未过 0.90，属于评测局限，须跟踪而非掩盖。

## 7. 完整 Blender 重开与成本

- **REOPEN_PASS**：在第二个独立 Blender 5.2.3 后台 CPU 进程重新打开 `S14_camera_mesh_gt.blend`，验证 3 组 Empty root，子 Mesh 分别 12/8/8，默认**只有 slats 的 12 个子 Mesh 可见**，相机 `Camera_K_gt`、FOV=58.000002°、640×480、Cycles/CPU 和 root pose 均保留。
- Blender 生成五张真实 GT 图 / Mesh JSON / .blend 的**脚本内**耗时约 **2.00 秒**；CPU 评测与 3×3 多起点搜索约 **12.29 秒、7,543 次 IoU 目标计算**。均为这次小尺寸合成场景的脚本计时，不包含上下文准备、文档、交互、排查及整体生产推理时间，不外推到 4090 或 CAST。
- 初版 **已冻结失败**：只设 Empty root `hide_render` 未确保子 Mesh 不渲染，错误 panel 在 slats GT 上反而超过正确形状，评测真模型 IoU 约 0.812＜0.90；保存 `pilot_visibility_fail/` 后，给**每个子 Mesh**显式 `hide_render` 重跑并通过。另保留 `pilot_cam_distance_6p5/`（初始椅子画面尺寸过小）及 `pilot_optimizer_3yaw/`（只试三个 yaw 初值的局部解，结果较差），不混作最终 GT 结果。
- 资源：Blender 5.2.3 CPU 无新模型，无训练权重。保留 `blender-run.log`、`reopen.log`、`evaluate.log` 与关键 JSON/PNG/SHA；所有输入只生成在 S14 专用目录。

## 8. 可审阅产物

- **可编辑场景**：`S14_camera_mesh_gt.blend`。
- **五张 Blender CPU 原始渲染**：`ref_occluded_blender_cycles_cpu.png`、`ref_clear_blender_cycles_cpu.png`、`ref_side_blender_cycles_cpu.png`、`ref_negative_yaw_blender_cycles_cpu.png`、`ref_panel_gt_blender_cycles_cpu.png`。
- **审阅拼版**：`05_blender_reference_gallery.png`（5 张独立 Blender 图）、`06_fov_frozen_pose.png`、`07_shape_candidates.png`、`08_fair_shape_fit.png`、`09_heldout_side.png`、`10_two_more_gt_cases.png`。图色：**绿色**=两轮廓重合、**红色**=真实漏检、**蓝色**=拟合多出来。
- **可复现脚本**：`build_blender_s14.py`（原生 Mesh、Cycles CPU、五图、JSON/.blend）、`evaluate_s14.py`（独立相机投影/CPU 多起点拟合/多条件结果）、`reopen_s14.py`（第二进程校验）、`create_review_sheets.py`（拼图）；**所有脚本仅用于研究验证目录**。
- **真值和结果**：`blender_manifest.json`（五视图 K/相机矩阵和 GT）、`mesh_*.json`（原生 Mesh 坐标/三角面）、`result.json`（完整指标/误差/局限）、`reopen-audit.json`、`sha256.json`（最终证据文件 SHA）。
- 可选画布发布：上轮 S13 因无连接未写入；**本轮探查 Canvas Agent /health 返回 `hasCanvas=false, clients=0`，没有连接的目标画布，故也没有执行 S14 画布写入**。不能将本地 PNG 声称已在网页画布展示；不为了发图擅自重启服务或连接错误项目。

## 9. 结论 / 下一阶段 Gate

- **P0 Blender GT K 契约 PASS**：主相机对齐约 1.3e-5 px，原机位两种遮挡下 Mesh 参考图重投影 IoU 均 ≥0.90；**侧视和第二朝向的简单栅格化未通过 0.90**，表明下一阶段需改用一致的深度缓冲/遮挡建模，或进一步控制评估误差。
- **P2 多完整 Mesh 候选可选、可配准、可 Blender 编辑 PASS（合成场景）**；姿态/形状交替 **并未证明高于已知正确形状的 oracle**；寻找/补全真实照片中缺失的物件形态仍未解决。
- **K/pose/scale 欠约束得到独立 Blender 合成 GT 复核**。错误 K 可以和位姿互相代偿，甚至得到更高的单机位 IoU，但伴随 3D GT 错误；不能依赖单视角轮廓得分“恢复米制”。
- **现实图像重建 / CAST 官方可部署能力仍 UNKNOWN**。后续 **S15 推荐**先改进 CPU z-buffer 与相机/对象证据契约，再复用 WAR-101 S7 已冻结真实餐厅图+YOLO/DA3 的输入，**只测原图可见投影/独立对象编辑，不以没有真值的尺度/yaw 宣称准确**；形态补全可考虑已安装且许可明确的资产库，仍不能宣称 ObjectGen 神经补全。P3/SDF 后置。
- **状态**：S14 阶段收口并允许审阅；WAR-101 整体继续 In Progress。未触发 GPU、付费或云端模型、未改生产代码、未中断已有服务/任务。

**Git 字节级证据说明**：本 S14 目录单独配置 `.gitattributes`，对 `*.json` 与 `*.log` 设置 `-text`，以保留 Blender Windows 侧原始 CRLF 字节及失败试验日志；不改变项目其他目录的 Git 设置。最终 `sha256.json` 按工作机器原始字节生成，应与 Git 分支中冻结的对应文件一致。
