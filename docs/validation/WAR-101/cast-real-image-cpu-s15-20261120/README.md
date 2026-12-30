# WAR-101 · S15｜CAST 思路落到冻结 Qwen 餐厅参考图（CPU，2026-11-20）

工作机器 **Eric**，Issue **WAR-101**，S15 **已完成隔离技术验证，实际 3D 保真和完整场景仍 UNKNOWN**。

> 这是沿用现有 S7/S9 证据的 **形态候选 + 单对象姿态匹配** 的本地自研 CPU 方法，**不是官方 CAST ObjectGen / AlignGen**。S15 第一项修复 S14 CPU Z-buffer 评测误差；第二项复用真实的 **Qwen 生成餐厅参考图（非真实拍摄照片）**，对前左一把椅子的完整 Mesh 候选进行独立 Blender CPU 验证。本轮没有重跑 DA3/YOLO、没有 GPU/付费云调用、没有修改生产代码/运行服务、没有改动 S6–S14 原始冻结证据或 WAR-96/WAR-102。

## 输入与权威冻结证据

- Qwen 参考图：`docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png`，**1024×576**，SHA256 `88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28`。
- S7 YOLO11m 冻结实例分割：`docs/validation/WAR-101/da3-yolo-modelscope-segmentation-20261120/yolo11m-seg/`。高置信候选 **3 chair + 1 dining table**，本次仅选 `chair_01.png`（前左椅，confidence **0.9583**，Mask **47,228 px**，与 S7 table mask 仅交叠 **7 px**），Mask SHA256 `b6d55da44687c5b554e2258156f8c30f8b4445f33ebe50472c96c84b8ffcdb0c`。**没有第四把确证椅子，仍保持未知。**
- S9 相机与空间输入：`docs/validation/WAR-101/da3-chair-yolo-spatial-pose-20261120/result.json`，复用原地面法线/基、DA3 **自估计**相机 `fx=718.2027,fy=719.2975,cx=512.5010,cy=288.5017`（像素），绝非独立摄影机标定；S9 A 椅子原始姿态 `x=-0.17366, y=0.54655, yaw=-45.90°, scale=0.44649`（全是 DA3 **相对空间**，不是真实米）。
- S14 形状输入：**冻结** `docs/validation/WAR-101/cast-blender-cpu-camera-pose-s14-20261120/mesh_{slats,panel,low}.json`，分别为实 Blender Mesh 的 12/8/8 个子部件及完整三角拓扑；S9 手工的原 12 部件白模是**第四个对照形态**。为了和 S9 现有近似尺寸合理比较，明确将 S14 模型按 `(.53/.86, -.52/.73, 1.045/1.425)` 的各轴因子归一化，再用其统一 `scale`/yaw/ground-frame x,y 变换。形态与隐藏面仍然**都是人工或既有模型假设**，非单图恢复的真值。
- 程序：`zbuffer_cpu_s15.py` 用普通 numpy/Pillow 数学深度缓存；`fit_qwen_s15.py`、`audit_native_s15.py`、`audit_blender_render_s15.py` 使用 **Eric 既有** ComfyUI Python venv 内的 scipy/cv2/numpy/Pillow **CPU 工具包**，**不加载任何网络权重或运行 ComfyUI 服务任务**；`build_blender_fit_s15.py`、`reopen_s15.py` 使用 Blender 5.2.3 LTS **Cycles CPU**。明确以 `CUDA_VISIBLE_DEVICES=-1 HIP_VISIBLE_DEVICES=-1` 约束新启动进程。

## S15a｜用精确遮挡深度缓存复验 S14 Blender 已知 3D GT

使用新 Blender 5.2.3 后台 CPU **只读打开** S14 冻结的 `.blend`，单独导出**桌子三部件真实三角形**（`table_occluder_mesh.json`，96 顶点/180 三角）。独立 numpy CPU rasterizer 对每个椅子/桌子三角形进行透视正确的 `1/Z` 插值，保留最近层，和 S14 的 Cycles CPU 原始参考图 RGB 颜色 Mask 对比，统一 320×240。它**不是图像模型、不是生成 3D**。

| 已知 Blender 真值样本 | S14 无精确 Z-buffer IoU | S15 Z-buffer IoU |
| --- | ---: | ---: |
| slats 主机位，桌子遮挡 | 0.9070 | **0.9573** |
| slats 主机位，无遮挡 | 0.9136 | **0.9589** |
| slats 独立侧机位 | 0.8625 | **0.9220** |
| slats yaw=-35° | 0.8781 | **0.9668** |
| panel 真形状 | 0.9501 | **0.9716** |

五项均 **超过 0.90**，所以 S14 侧机位与另一个 yaw 的额外误差很大一部分确实是评测器错误遮挡模型导致，不能以旧的 0.8625/0.8781 当作真实 Mesh 失真。CPU Z-buffer 脚本内部运行约 **0.25s/五样本**；栅格仍有边界抗锯齿与颜色阈值误差。**指标测的是已知形状的真实 Blender 2D 投影一致性，不是照片单图重建正确率。**

## S15b｜冻结餐厅参考图，前左椅 4 种完整 Mesh / 位姿候选

- 比较**唯一同一张 Qwen 图、相同 S9 DA3 自估计 K/ground basis、相同椅子 YOLO Mask/桌面 Mask、相同优化边界与预算**，四组可替换形态：`S9_original_proxy`（已有 12 部件白模）、`slats`（12）、`panel`（8）、`low`（8）。
- 优化器在 **256×144** 对 Mask IoU 做固定 seed=101 的差分进化（maxiter=42，popsize=6）和 Powell 局部修正；同一初始 S9 A pose 也加入候选，四组分别单独拟合 x/y/yaw/scale，**固定同一个 K，不让每个对象私自学习不同相机**。本轮共同约 **4,403 次**目标计算，脚本内部约 **2.67s**；不是全场景端到端耗时。
- 优化低分辨率 Mask IoU：S9 原白模 **0.8358**，slats **0.8777**，panel **0.8477**，low **0.8394**。
- 原分辨率 **1024×576** 的 CPU 形状投影再算（不重拟合 pose）：S9 **0.8296**，slats **0.8672**，panel **0.8448**，low **0.8281**。小图优化和原图验证的分数不同，严禁把 0.8777 当原图原生 Blender IoU。
- 相机焦距 ±10% 且固定 slats 最优位姿时，IoU 变为 **0.6423 / 0.8777 / 0.6695**（fx scale 0.9/1.0/1.1）。只是**对于 DA3 当前假设 K 的相对灵敏度**，不表示已独立校准真实 Qwen 图的 FOV。

### S15c｜真正 Blender 1024×576 Cycles CPU 图与 YOLO Mask

单独建立并保存 `S15_4_candidate_poses_editable.blend`，每套候选一组 Collection + PoseRoot（可交互移动、旋转、缩放），分别有真实 Blender Mesh 部件，**不是只存图片或预测点云**。默认仅竖条背椅子的 12 Mesh 可见，其他三组隐藏；一个原机位相机 `CAM_DA3_estimated_source`，另外有侧视生成图供隐藏面审阅。Qwen 原图已 pack 进 Blender 工程，方便相机背景参考。一个候选的多组复制**不代表原参考图中有四把椅子**，此工程只含目标前左椅，其他两把未在 S15 重建。

初版 Camera `world_to_camera_view` 校验因 Blender depsgraph 尚未更新，相机矩阵缓存未同步，产生异常数千 px 误差；已保留 `pilot_stale_camera_projection/` 的原错误回执，显式 `view_layer.update()` 后复核同一 3 个锚点投影误差 **约 0.27–0.69 px**，偏差主要来自没有将 DA3 的 0.5 px 非中央主点精确换算为 Blender shift，以及轻微像素纵横比设定差异。**不宣称真实相机 FOV 正确**。

真正 Blender **Cycles CPU RGBA 透明渲染**在同一原始分辨率，以 Alpha > 127 截取对象轮廓，与冻结 S7 YOLO Mask（排除同一桌子 Mask）比对：

| 单对象 Mesh 候选 | Blender 原图 IoU | 说明 |
| --- | ---: | --- |
| S9 原规则白模 | **0.8308** | 同期重建/同渲染器基线，不能直接混用旧 S9 不同分辨率 0.8352 |
| slats 完整竖条背椅子 | **0.8650** | 同一条件下的最高分，比 S9 **+0.0342 IoU** |
| panel 完整板椅背 | 0.8434 | 与原图边界拟合较差，尤其遮挡未知面 |
| low 低椅背 | 0.8245 | 低背候选在该对象上的 2D 分数更差 |

**这仅证实：在这一个 Qwen/YOLO 样本上，备选形态允许 Blender 完整对象更贴近模型分割轮廓。** 完整 Mesh 形态先验是人造的，**未证明真实隐藏面、物体深度、物体朝向、绝对尺寸或真实相机 K**。YOLO Mask 既是优化目标又是验证标签，**不是独立人工 Ground Truth**，不提供泛化证明、也不能当做 CAST ObjectGen/AlignGen 效果。

第二个独立 Blender 5.2.3 后台进程对工程 **REOPEN_PASS**：12/12/8/8 独立部件，其他组全隐藏，Cycles/CPU，1024×576，已 pack Qwen 参考图；初始保存 cam fx≈718.20269px，对应 DA3 输入 K **仅为内部一致的相机近似**。

## S15 失败、约束与画布发布

- **Z-buffer 限制**：S15a 已知 3D 桌子三角面才可计算正确近远关系；Qwen 原图中桌椅只有 2D 语义 Mask，前左椅与 YOLO table mask 的交集只有 7 px，**无法由该交集推断真实的前后穿插、遮挡层次和被遮挡椅腿**。S15b 仍用遮挡区排除规则 + 候选部件凸包，S15c 用 Blender 实际三角网格渲染。
- **相机限制**：S9 的 DA3 K 是其内在自估计，不是用户原画幅的真实摄像机标定；源图是 Qwen 生成的单张画面而非多视摄影。不同尺度、根位置和 FOV 仍可能互补。测得 IoU **不等于** 3D GT。
- **生成式补全**：没有运行 CAST 的神经 ObjectGen/AlignGen，也未从图像生成出新完整椅子；只是选中了已存在的椅子 Mesh 形态和位姿。
- **画布状态**：一度检查 Canvas Agent `hasCanvas=true, clients=2`、活动 projectId **`coD6mFizSohl4Bl0sx_mm`**，按项目 ID 检查后尝试用**正式 Agent API** 追加 S15 两个 Markdown 和三张审阅图；Agent 因 **保存冲突（客户端 version 268 / 数据库最新 270）** 返回 HTTP 500，**这次写入未保存**。随后 API 回读：仍是 **52 节点/46 连线、零个 S15 ID**；未重试/强制刷新/绕开版本保护，不影响既有任务或其他 Agent。发布前意图与失败日志保留为 `canvas-intent.json`、`publish.log`。`publish_canvas_s15.py` 为之后在正确活动画布、版本对齐后可使用的 add-only 脚本，**目前没有发布成功回执**。
- 无 GPU、云、训练新模型或生产修改；Windows Blender 5.2.3 每组渲染在新后台 CPU 进程，原输入图/Mask/GLB/前几轮 .blend 都只读。单脚本时间：S15a Z-buffer 0.25s，S15b 2.67s，S15 Blender 渲染/保存 2.36s；**非整体人工/跨工具耗时**。

## 证据与复现入口

- `zbuffer_cpu_s15.py`：透视正确 1/Z 深度测试 + 不同机位/遮挡 5 个 GT 对照；`zbuffer_result.json`、5 张 `zbuf_*.png`、`review_zbuffer_blender_five_cases.png`。
- `export_table_s15.py`：读取 S14 冻结 .blend、导出完整桌面/桌腿三角 Mesh `table_occluder_mesh.json`；**不写回 S14**。
- `fit_qwen_s15.py`：读取冻结 Qwen/YOLO/DA3 K 和 S14 形状，输出 `real_image_fit_result.json`、优化图、时耗和参数。
- `audit_native_s15.py`：原分辨率复算，输出 `native_resolution_audit.json`/源图叠图。
- `build_blender_fit_s15.py` + `audit_blender_render_s15.py` + `reopen_s15.py`：四候选真实 Blender Mesh、原图/侧视渲染、原分辨率 IoU、二次 Blender 重开。工程 `S15_4_candidate_poses_editable.blend`，图片 `blender_source_*.png`、`blender_side_slats.png`、`review_real_qwen_blender_candidates.png`、`review_real_source_target_mesh_side.png`，明细 `blender_fit_manifest.json`、`blender_render_comparison.json`、`reopen_result.json`。
- `pilot_stale_camera_projection/`、`publish.log`、`canvas-intent.json` 保留关键失败。输出版本 SHA256 清单 `sha256.json` 冻结后另行核验。
- S14 项目目录和全部旧证据**没有改动**。本轮独立 Git 冻结见任务资料入口；不声称已推送/备份到异机。

## 阶段判断与 S16 推荐

**阶段判定**：`S15_ZBUFFER_GT_PASS / S15_REAL_QWEN_SAME_IMAGE_MASK_FIT_GAIN / S15_BLENDER_EDITABLE_REOPEN_PASS / INDEPENDENT_REAL_3D_GT_UNKNOWN / CAMERA_PHOTOGRAPHIC_GT_UNKNOWN / CANVAS_WRITE_CONFLICT_ABORTED`。

1. 下一阶段首先解决**浏览器多客户端版本冲突**或等待正确、最新版本的 Canvas Agent 连接后再按 add-only 发布图像；遵守 WAR-98 版本保护而非绕过。
2. 在同一图上继续检验另外两把高置信度椅子与桌子，**先检查各物体的实例遮挡、对象根的空间关系和相机 K 的全局共享假设**，可采用既有 S7 Mask/DA3 点、完整椅子形状库候选、Blender CPU 叠图；所有尺寸/背面为假设，保持可编辑版本。不要自动生成参考图中不可证实的第四椅。
3. 当有足够不同形状、不同角度样本且同图投影改善稳定后，才评估真实形态先验库/许可资产，以及后置 P3 support/contact/SDF。单图在缺少真实视角时不可声称 Game-ready 或准确重建。
4. WAR-101 整体继续 **In Progress**，S15 作为隔离 CPU 技术验证阶段收口；不因这一把椅子的分数达到 0.865 就关闭任务。
