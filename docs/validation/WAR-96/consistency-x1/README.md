# WAR-96｜方案 X｜单图→一致性参考体→Blender 布局（X1 首轮）

**执行日期**：2026-11-18 晚至 11-19 凌晨（Eric / UTC+8）。**状态：Partially executed；静态参考体 + 任意机位深度可用，真实 DA3 深度及 Blender MCP 集成未通过。** 本报告只描述可复现的真实证据，不把 Python 生成的盒子冒充模型自动重建。

## 1. 任务与权威输入

- 用户选择方案 X：单张视觉场景图→粗 3D 一致性参考→Blender Agent 依据参考自行摆放核心环境物体。**粗模型用于相对大小/位置/一致性**，不是待投产的完整 Blender 资产。
- 参考图：`../image-guided-a1/execution_01/output-00.png`，SHA-256 `ee02e80157f45940b6825a2c1ce89b3a13981095bc13ac9a47cf943e888846ca`；Qwen Image 2.1，1024×576、seed 96111802。
- 原始盲视觉描述：`../image-guided-a1/vision-only-observations.json`，SHA-256 `ad2a11835d42f7b3231e8032485e87a56ef7c14c637b6507e1ed0de22d1810eb`。7 种物体、8 条候选空间关系；门与长桌看起来位于相同后墙，钥匙 K 不可辨认。
- 本次空间假设与手工 ROI：`consistency-scaffold-proposal.json`，SHA-256 `8f65e4fcd2ae0be90deec61e4dbc32ab047b19bfd37e9ab15cf1c6228751c6ac`。人工标注近似像素 bbox，使用常识尺度推测房间 5×4×2.8m、桌约 2.1m、门约 0.9×2.05m。**图片不能支持精确米制或世界罗盘方向**。

## 2. 可复用 DA3 能力发现与执行阻塞

Eric 已有 `/home/sean/projects/models/comfy/geometry_estimation/depth_anything_3_base.safetensors`（约 517 MB）、ComfyUI 的 `LoadDA3Model`、`DA3Inference`、`DA3Render`、`DA3GeometryToMesh`、`SaveGLB` 节点，以及 3D 项目的 `depth-guided-scene-layout` Skill。该 Skill 的历史证据已经明确 DA3 GLB 可以作为带有源图 UV 对应的**可见表面参考**；不是未见面的可靠三维真值，单图不构成多视角校准。

准备了防重复单次提交脚本 `scripts/run_da3_once.py`，既有模型默认 fp16、mono、504px、stride=2、阈值 0.04/0.1，设计输出深度、置信图和带纹理 2.5D GLB。调用 Eric Codex 使用真实 host ID 做资源预检：Hive 租约 0、ComfyUI 队列 0，但 ComfyUI 的 GPU 空闲显存只有约 **7.9 GiB**，低于本轮保守 **15 GB** 门槛，后台有持续未知占用。**在 acquire 前停止，没有调用 /prompt，没有 run1/DA3 输出，不应声称“DA3 已运行”。** 没有杀掉、释放或重启其他程序。

## 3. C1 结构化图片假设→粗 3D 参考体（CPU 完成）

为不因 GPU 门限停止全部工作，独立用 `scripts/offline_proxy_depth.py` 生成两组 **OBJ + 结构化 JSON**，房屋内的椅子/柜子/搁板/桌子/纸/蓝夹均来自**图片可见物**，但具体体块尺寸和世界位置由 Agent 根据像素关系与常见尺度推测，而不是 DA3、VLM 自动 3D 坐标或三角网格测量。

| 版本 | 用户可审阅的语义 | 核心事实 |
|---|---|---|
| `run2_cpu_image_r2/`（仅图像推测） | 桌、椅、柜、搁板、纸、蓝夹；门与桌在同一后墙 | **忠实保留错误**，不凭剧本捏造图中可见 K |
| `run3_cpu_fused_r2/`（剧本纠偏） | 复用图中家具与尺度构思，结合冻结剧本移动门到东墙，桌靠北墙；补唯一 K | **来源明确：东西方向/钥匙来自剧本，不来自图片** |

每版提供 `reference.obj`、`reference.mtl`、`reference-layout.json`、四机位（正、反、俯、侧）的 `*-rgb.png`、`*-depth.png`、`*-depth16.png` 和 `contact-sheet.png`。**全部来自一份相同几何**，由 CPU NumPy 射线与盒体求交，以固定 0–12 的**假设场景单位**输出归一化射线距离；近白、远黑。反打隐藏后墙以展示内部物体，属于诊断剖切，不是完整遮挡的物理反打；16bit depth 同样不是从 Qwen 原图直接获得的 metric depth。

- 图片观察版接触表 SHA-256：`2b3719a66ef97cd0a7e65ea9e69886679248fb9e3cdf3c5452c41d9c73f5a3e1`
- 剧本纠偏版接触表 SHA-256：`d99665bc1c74e0dfbac73270361ff6d2a337f2c01f1f7746de0f093c01838c86`
- 剧本纠偏版 OBJ SHA-256：`949a3d5304b7abc54f92937f3d68c095610e131ea3a2d64bc64afdcf4a845b36`
- R1 原初俯视机位存在旋转不符问题，保留 `run2_cpu_image`/`run3_cpu_fused` 失败对照；R2 修正为直顶视使图上北/东与融合版世界轴一致。不得以 R1 替代 R2。

这里证明的仅是：**一个已构造好的粗几何参考体可以输出一致的任意机位深度，并被 OBJ 格式导入 Blender**（导入能力来自格式支持，并非本轮导入成功的实测）。没有证明从单张真实图片能准确自动还原此模型。用户真正关心的核心测量/摆位精度仍为未证。

## 4. Blender MCP 复现状态

已编写只在 Eric 3D Blender pool 的隔离实例内执行的 `scripts/build_proxy_via_mcp.py`，目标是 2 套可编辑 `.blend`，Cycles CPU 的 RGB/Z、多角度报告和重新加载。但 Blender 5.2 的 compositor API 与旧代码不兼容：第一次已进入建模与正视 RGB，`scene.node_tree` 不存在；修复为 `compositing_node_group` 后第二次遇到旧 `CompositorNodeMapRange` 不存在；再修成 `ShaderNodeMapRange` 后池的 MCP 初始化连续超时。

**没有形成可验收的 Blender .blend 或 Blender 原生 Z 通道输出。** 失败尝试与断开时 PowerShell cleanup SIGTERM 见 `proxy-mcp*.log`；失败草稿 `run2_proxy/scene.blend`、`run2_proxy_r2/scene.blend`/部分 RGB 如存在也不得用于验收。未修改 Blender/Canvas 生产代码，未触碰用户前台 Blender/Scene。不能以 CPU NumPy 结果代替 Blender MCP 集成验收。

## 5. Canvas 显示与后续

已使用现有 Canvas Agent API 的 `canvas_apply_ops`，在之前 WAR-37/42/96 共用画布 `BjDW-xgNb_3E5WpH1QZj3` 新增 **4 图片 + 1 文字节点**（26→31），原 26 节点的 ID、位置、内容及原连接均保留；每个节点显式标记 `PROXY_ONLY_NOT_DA3_NOT_BLENDER`。审阅区域位于此前 A1 右侧。发布证据 `canvas-publication-x1.json` SHA-256 `8b190b32a892ef57293b165b5ea9625541d1a4c0472d954c6632003eecf3b266`。图片 JPEG 预览嵌入画布，Eric 本机源 PNG/OBJ 不变，未在浏览器独立重读完整像素。

**下次真正决定方案 X 准确度的门控**：

1. 在 GPU 显存有余量且 Hive 租约允许时执行 `run_da3_once.py` 一次，实际观察 `depth.png`、`confidence.png`、`surface.glb`，核对表面歪曲、地面拟合与门/桌/椅位置 ROI；不可凭低质量 GLB 补足隐藏墙面。
2. 恢复并核对 Blender MCP 新 compositor API，正式导入 **DA3 GLB 作为不可编辑/参考图层**（仅辅助）与 **OBJ/结构化体块作为可操作对象**。从同场景导出正反/俯视与 Blender 原生深度/物体 ID，量化图像前景物体比例与像素几何的偏差。
3. 再与原 WAR-96 B0/B1 的纯文本结果比较，不仅比较“看起来更好”，还要比较相对距离、家具比例、关键道具身份、纠偏量和人工审阅成本；仅在胜出后提炼为正式 Skill。

**状态：X1 只完成 CPU 体块候选与显示；DA3/Blender 核心链尚未完成，不应将 WAR-96 标为 Done。** 媒体/OBJ/Blender 草稿在本机证据目录，现阶段不推 Git 二进制或修改生产项目。
