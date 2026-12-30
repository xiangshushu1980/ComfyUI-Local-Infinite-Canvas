# Blender 5.3 原生 3D Gaussian Splat：Eric 最小验证（2026-11-20）

状态：**基础导入、EEVEE 混合渲染与 .blend 保存重开均 PASS**；不等于 Mesh 转换、对象实例编辑、真实尺度或 Game-ready。执行者：ChatGPT 通过 DCR 操作 Eric；未更改现有 Blender MCP 池。

## 目的与边界

检查 Blender 5.3 是否可在**不使用第三方 KIRI 3DGS Render 插件**的情况下，直接读取已经由其他系统生成的 3D Gaussian Splats、与普通 Mesh 放在同一场景并渲染；保留可复现文件供以后结合 Canvas Lab 研究。

- 本轮输入是**真的 3DGS 场景 PLY**（庭院多视图扫描结果），**不是** WAR-101 里的 DA3 相对深度/点云 PLY。导入成功不能推论 DA3 输出直接变成 3DGS。
- 对 WAR-101 的“独立、封闭、可编辑物体 Mesh/单图忠实度”没有新增成功结论；WAR-101 当前收窄任务不变。
- 不替换现用 Blender 5.2.3、Blender MCP 池或 KIRI 插件；不改生产代码、服务、GPU 全局设置。

## 环境和输入

- 设备 Eric（Windows+WSL），Windows 官方便携版 Blender **5.3.0**，构建日期 2026-11-10。
- 5.3 存放：`C:\Users\xiang\AppData\Local\Programs\Blender Foundation\Blender 5.3.0\blender-5.3.0-windows-x64\`（独立安装，不覆盖旧版）。
- 官方 zip：`https://download.blender.org/release/Blender5.3/blender-5.3.0-windows-x64.zip`，大小 425299259 字节，下载 SHA-256 `3ac567a63d59d9934f7b9213bfb27ba05760e1fb366f8f55c381573ec3eabfa8`。
- 输入：`C:\Users\xiang\Pictures\360\scene.ply`，97 MB（约），**1,801,850** splats，包含 XYZ、`f_dc_0..2`、`opacity`、`scale_0..2`、`rot_0..3`，不含 SH 高阶 `f_rest_*`。源 SHA-256 `58a7d31de8557dbea2c38f43da9a14ce4359425712bc0c815b1c048d3a86ee58`。
- 历史 KIRI 路线与相机参数见独立项目资料：`/home/sean/projects/3d/docs/gaussian-point-cloud-import.md`（旧版插件 4.1.5）；当前 MCP 实例池基线见该项目 `docs/blender-mcp-pool.md`（5.2.3 LTS）。

## 复现与原始证据

同目录脚本（由 Windows Blender 5.3 `--background --factory-startup` 运行）：

- `test_native.py`：调用原生 `bpy.ops.wm.ply_import`，审计数据类型/点数/属性，给点云附加 `radiance → Emission` 材质，增加一个普通红色 Mesh 方块，并进行 640×360 EEVEE 出图和 .blend 保存。
- `test_native_camera.py`：读取前一步保存的 .blend，用既有 KIRI 庭院实验的真实机位，做两个 960×540 EEVEE 渲染并保存新 .blend。
- `run.log`、`result.json`、`camera_run.log`、`camera_results.json`：运行日志、实际测量及异常信息。
- `native_eevee.png`：自动包围盒机位，仅用于证明 3DGS+Mesh 同画面；该机位导致大面积天空、非代表性构图。
- `yard_cam_original.png`：相机 (2,-2,1.65)，目标 (-3,1.5,0)，28mm，可清楚辨认庭院竹篱、石桥、植被。
- `yard_cam_side.png`：相机 (2.5,-2.8,1.8)，目标 (-3,1.5,0)，26mm，另一视角。
- 可供 Windows Blender 5.3 打开的最终场景：`I:\BlenderAssets\Incoming\blender53-native-gaussian-20261120\native_gaussian_yard_camera.blend`，约 89MB。SHA-256：`ec48aca8acd7b77395d155b4a4d2f79da93630d3e50c4869567dfc7234f83bc9`。
- 同文件夹还保留第一轮 `native_gaussian_yard.blend` 与它的 `.blend1` 历史备份。这些是本轮新建产物，不影响旧工程。
- 原机位图 SHA-256：`9930e1c2dc139bc4bdd7b6a498e4ba89cebe93638c4fe5e23188d31b81dd4a3c`；侧机位图：`dbb52fc73da164a90a18c24a08987f366f24dd00e77fe9f8cde71dd66bc877c4`。

## 结果

| 验收项 | 结果 | 证据/说明 |
| --- | --- | --- |
| 不启用 KIRI 原生导入 | PASS | `bpy.ops.wm.ply_import`；使用 `--factory-startup`，启用扩展列表不含 KIRI |
| 导入对象类型 | PASS | 一个 `POINTCLOUD`，1,801,850 points；没有被误当作 Mesh |
| 3DGS 属性保留 | PASS | `position`、`radiance:base`（FLOAT4，内含透明度）、`scale`、`rotation` |
| 基础导入用时 | PASS | 冷启动进程中的导入调用约 0.305s；后两次约 0.182s、0.159s。仅计导入 API，不含程序启动 |
| 原生 EEVEE 与 Mesh 同场景 | PASS | 640×360 自动机位画面中，高斯场景与红色方块共同呈现；渲染 ~1.254s（该次热缓存）；第一次约 6.684s |
| 场景实景可用视角 | PASS | 960×540：原相机约 1.074s，侧相机约 0.457s，画面可辨 |
| 保存与重开 | PASS | 第二脚本从第一脚本保存的 .blend 载入并成功渲染 |
| Geometry Nodes 编辑、SPZ 输入 | 本轮未测试 | 官方声明支持，但未在本次机器上核验 |
| Cycles、遮挡/真实光照与 KIRI 等效 | 本轮未测试 | 不推断渲染质量或速度优劣 |
| 自动分割/生成完整 Mesh/碰撞体 | 未解决 | 原生点云不等于对象级闭合 Mesh |

## 结论与后续建议

1. **实际能替代的 KIRI 子工作流**：原生 PLY 识别、可视化、高斯场景导入、普通 EEVEE 与 Blender Mesh 同图渲染。此次不需要原 KIRI 的代理建立和自定义 Advanced Render。
2. **不能据此替代的能力**：KIRI 的特殊编辑/裁剪/深度通道与自定义合成、对象级 Mesh 构造、遮挡精度、Scene Graph、Game-ready；这些需要单独验证。
3. **对 Canvas Lab 的直接价值**：当上游已经输出真 3DGS 时，可把它作为 Blender 里的现实空间参照，Agent 在同一场景中放置可编辑白模与摄影机。但目前 DA3 可见表面 Mesh 与 3DGS 是不同输入，不要将其混为一谈。
4. **兼容性风险**：官方仍称初期支持；sRGB/线性颜色空间会在低透明度、高辐亮度区域导致不准确；画面与老 KIRI 是否完全一致尚未控制变量比较。
5. 当前测试到此收口；若以后采纳为 Canvas 工作流，再另测点云裁剪、物体/角色遮挡、前后景配准、几何节点编辑、投影真值与坐标缩放。**不升级默认 Blender MCP 5.2.3**，避免影响现有研究流程。

官方参考：
- https://www.blender.org/download/releases/5-3/
- https://developer.blender.org/docs/release_notes/5.3/rendering/
- https://code.blender.org/2026/10/splatting-the-gaussians-into-blender/

## Canvas Lab 画布发布（2026-11-20，当天后续）

应用户要求，已在**当前连接**的 Canvas Lab 研究画布「无限画布 3」`coD6mFizSohl4Bl0sx_mm` 上，通过正式 Canvas Agent `/api/tools` 发布 2 张庭院原生渲染预览、1 个标题 Markdown、1 个实验 Markdown。画布新增 4 节点、3 连线；发布前 **42 节点 / 38 连线**，发布后回读 **46 节点 / 41 连线**。新的 Blender 5.3 内容作为独立 WAR-104 对照区，没有接入 WAR-101 的证据链，也没有改变 WAR-101 工作节点。

- 机位 A：`war104-20261120-blender53-gs-yard-original`，原 PNG `yard_cam_original.png`；预览是 960×540、JPEG quality 93，保留原图 SHA-256。
- 机位 B：`war104-20261120-blender53-gs-yard-side`，原 PNG `yard_cam_side.png`；同上。
- 标题 `war104-20261120-blender53-gs-header`；测试说明 `war104-20261120-blender53-gs-summary`。
- 展示位置：画布右侧（X≈41200–44000），视口设为 `x=-20550, y=190, k=0.5`，已选中机位 A 图片节点。
- 保留发布操作与读回证据：`publish_canvas.py`、`canvas-intent.json`、`canvas-receipt.json`；输出显示 `published_and_read_back`。
- 画布预览为有损 JPEG，**唯一原始渲染证据仍是此目录下的两张 PNG 和对应 Blender .blend**；不使用画布预览替换原始文件。
