# WAR-101｜S6 DA3 原位可见 Mesh → Blender 手工区域拆分与简化（2026-11-20）

状态：**NATIVE_VISIBLE_SURFACE_EDIT_PASS / MANUAL_REGION_ONLY / FULL_OBJECT_INSTANCE_NOT_PROVEN**。

机器：Eric；已有独立 Canvas Lab 画布：`http://canvas.localhost/canvas/coD6mFizSohl4Bl0sx_mm`；第六阶段已发布，正式 API 回读 **15 节点 / 11 连线**。

## 范围

本轮直接复用 WAR-96 012 现有 `surface.glb`，不新跑 DA3，不安装/运行分割权重、不执行 CAST、云端/GPU 生成，不修改 WAR-96/016、原项目画布或 Canvas Lab 生产代码。

这里的「分割」严格指：**沿冻结 Qwen 图上已有人手标注的局部多边形，将 DA3 原始三角形按 UV 三角面中心分类并变为 Blender 中彼此独立 Mesh**。不是 SAM/CAST 自动实例分割；未证明把椅子/桌子完整拆出来。

## 冻结输入、坐标与相机契约

- `docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png`，1024×576，SHA-256 `88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28`。
- 同目录 `da3_run_01/surface.glb`，SHA-256 `950970dc5e27f797bc253af55aff35be4140602fb1751a2e6eb98831eed280b0`，132,307 顶点 / 257,148 三角面；含 POSITION / TEXCOORD_0 / indices；无独立物体标签。
- 固定轴基变换 `Blender(X,Y,Z)=(DA3.x,-DA3.z,DA3.y)`，符合 Blender Z-up。所有表面共用同一个确定性轴转换，**没有为单独对象增加位移、旋转、尺度或姿态拟合**。完整未分割源表面独立存入只读对照集合 `00_FROZEN_DA3_ORIGINAL_DO_NOT_EDIT`，默认隐藏。
- 相机 `CAM_DA3_GLTF_APPROX` 使用从 **同一份** DA3 GLB 的 UV/XYZ 回归所得近似相机（fx≈718.203、fy≈719.298、cx≈512.501、cy≈288.502）。Blender 相机矩阵刷新后，采样内部投影平均 / 最大误差 **0.2185 / 0.4392 px**。只证明同源相机/GLB 自洽，不证明 Qwen 原画的真实几何、米制、外部摄影机标定、分件精度。

## 实测分组与简化

| 手工划分 | 来源三角面数 | 简化后 | 降面比例 | 可编辑性 |
| --- | ---: | ---: | ---: | --- |
| near：前左椅六处可见候选区域 | 5,827 | 1,456 | 75.01% | 独立 Mesh，通过 |
| far：左后椅三个上半部候选区域 | 2,425 | 605 | 75.05% | 独立 Mesh，通过 |
| floor：地面人工种子 | 9,243 | 未简化 | — | 独立可见面（非整个地板） |
| other：其余全部表面 | 239,653 | 未简化 | — | 保留背景/残余可见面 |

- `Decimate(COLLAPSE, ratio=0.25)` 仅作用在 near/far 的**副本网格数据**，保留 exact 原版对象、完整 DA3 原版；不是恢复椅子内侧、不可见面、背面或生成功能。
- near：原网格 3,454 顶点 / 5,827 面，简化后 1,188 顶点 / 1,456 面。2000+ 采样面心到简化表面的最近点偏差：平均 `0.0000959`、最大 `0.0006245` DA3 相对单位。
- far：原网格 1,448 顶点 / 2,425 面，简化后 485 顶点 / 605 面；平均 `0.0001727`、最大 `0.0014219` DA3 相对单位。仅是表面近似误差，不是原图语义 IoU/形态完整度的证据。
- 同 Transform 核验通过。重新用独立 Blender 5.2.3 进程打开 `DA3_visible_mesh_manual_parts_simplified_v2.blend`，检查原 132,307/257,148、near/far 的原/简化网格、相机、SHA：**REOPEN_PASS**。
- 隔离编辑复核：另存 **测试副本** `isolation_move_test_only.blend`，仅将简化 near 对象沿 Blender X 平移 0.10 相对单位，其余 **6 个 Mesh 的变换和原始源几何保持不变**；再重新打开此副本仍保持：**ISOLATION_MOVE_REOPEN_PASS**。可编辑性是真实执行验证，不是仅凭文件格式推断。
- 第一版 Blender 检查曾因为新建相机未更新 depsgraph 而误报 14k px 投影误差；保留 `run_blender.py/result.json/blender-log.txt/DA3_visible_mesh_manual_parts_simplified.blend` 失败证据；第二版 `run_blender_v2.py/result-v2.json/blender-log-v2.txt` 加入 `bpy.context.view_layer.update()` 后重算并验证，未覆盖第一次历史输出。

## 图片与画布

- `proof-over-source.png`：CPU 在冻结 Qwen 原图按 DA3 原始 UV 标示 near/far/floor **候选可见片段**，不表示语义 GT。
- `proof-oblique-3d.png`：CPU 从同一 GLB 计算斜向可见顶点示意图，**不是 Blender 渲染截图**；仅帮助观察同一空间的局部曲面和高度。
- 第六阶段向**原独立画布**追加两张图与一份 Markdown，不覆盖先前 12 节点；`canvas-publish-intent.json`、`canvas-publish-receipt.json` 是正式 API 写入/回读证据。画布展示副本不取代本文件/冻结数据。

## 输入和产物索引

- 执行：`run_blender.py`（v1 失败检查）→ `run_blender_v2.py` → `reopen_audit.py` → `test_isolation.py`；`make_cpu_previews.py` → `publish_canvas.py`。
- 主工程：`DA3_visible_mesh_manual_parts_simplified_v2.blend`，SHA-256 `91e1b8f773523b6187f8f1ee99e1d684dd559963f726f1e5236d005643bbd1b1`（约 13 MiB）。
- 独立移动测试工程：`isolation_move_test_only.blend`，SHA-256 `99046b5050b3d5ec5e0ad169b2603887099a64b0248e2110b2b11694c1feadbc`。
- JSON 结果：`result-v2.json`、`reopen-audit.json`、`isolation-result.json`；`manifest.json` 记录全部输入和证据 SHA。
- Blender 核心实验脚本自身墙钟 **4.709s**（不含 Blender 启动、人工分析、绘图、发布）；CPU 预览脚本约 13s 终端运行时间；不可把单脚本 4.7s 当全部制作时间。
- 原始画布和其他 WAR 任务/服务未重启、未覆盖。

## 本轮判断和后续

**已证明的直通路径**：无需 Agent 重新猜测 DA3 已观察到的几何点的相对位置，直接在 Blender 转换统一坐标、按可见面选择、生成独立可编辑 Mesh、简化、单对象局部修改且可重开。

**仍然不能作为 Game-ready 场景**：目前 only-visible curved surface 缺遮挡背面/三维实体厚度；人工 mask 是局部贴图片段，不是椅子独立完整轮廓；剩余 other 非清晰语义对象；没有 PBR/拓扑/碰撞修复/隐面补全；没有与 014 Agent 房间米制/相机配准；原图真实完整桌椅、遮挡、接触、角度尚未严格量化。

下一步先判断哪些可见物体可以凭可靠语义 mask 分拆成**完整、可编辑、原位的局部表面**，再决定是否需要形态补全或 Agent 简模。当前**不用继续重复 DA3 推理，也不必因为点云已有就引入 CAST 的全部复杂流程**；只有分件/遮挡确证不满足任务目标时才按证据选择分割模型、对象形态先验或新的配准路线。
