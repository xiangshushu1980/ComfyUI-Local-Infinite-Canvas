# WAR-116 · Blender 5.3 摄影机插件 P0 免费方案实测（2026-11-22）

## 验收结论

**P0 / 无 GPU 的 Blender 原生/脚本控制：PASS**。Eric（DCR Hotmail）Windows Blender 5.3.0 真实安装并启用官方扩展 **Add Camera Rigs 1.9.2**、**AutoCam Free 2.1.1**。均由 `bpy.ops` 创建实际摄影机 Rig；AutoCam 已在真实 Studio 11 5M Gaussian 点云副本生成 75°、141 帧/24fps 的环绕，插件内置 Bake 生成独立相机，保存重开后逐帧参数可复现。

**P0 原阶段待办（以下为历史快照）**：当时尚未渲染视频、未做 3DGS 视觉审阅、Blender MCP live 未联调。**P1 更新**：已按新一轮授权完成 EEVEE 141/141 帧渲染、视频编码、新画布发布；视觉瑕疵和真实碰撞仍待审阅，live MCP 仍未联调。详见本文后面的「P1 Studio11 75° 原生渲染与新画布视觉审阅」。未调用 ComfyUI 或 H3。

## 环境与安装

- Eric 设备在线（Hotmail 账号连接）；Windows Blender 5.3.0（2026-11-10 构建）。原 Studio 11 文件作为只读源，从未覆写。
- 官方仓库 URL：`https://extensions.blender.org/api/v1/extensions/`，联网可达 HTTP 200。使用临时 `--online-mode`，**未更改永久在线访问偏好**。
- 实际命令：`blender --online-mode --command extension install add_camera_rigs,autocam -e`。安装日志 `install.log`，随后 `blender --command extension list` 均显示 `[installed]`，`bpy.context.preferences.addons` 内两者均已启用。
- 本地安装 manifest：`add_camera_rigs_manifest.toml`（v1.9.2）、`autocam_manifest.toml`（v2.1.1）。
- 用户原始 `userpref.blend` 在安装前备份在 **`I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122\userpref-before-install.blend`**；SHA256 `9971441ea232fd910fe37a09867ef8ad1dff5f363d1c7ee4429487395df84633`。个人配置二进制**不纳入 Git**。

## 可重放的 API 证据

### Add Camera Rigs

- `bpy.ops.object.build_camera_rig(mode="DOLLY")` → `FINISHED`，完整骨骼：Root、Aim、MCH-Aim_widget、Camera、Camera_Offset。动画中前后位移 3.891 场景单位（5 采样帧），摄像机焦距可通过 `pose.bones["Camera"]["lens"]` 驱动。
- `bpy.ops.object.build_camera_rig(mode="CRANE")` → `FINISHED`，额外骨骼 Crane_Height、Crane_Arm。
- **正确 Crane 控制**：`pose.bones["Crane_Height"].scale.y` 控制升降，`pose.bones["Crane_Arm"].scale.y` 控制伸缩。独立背景测试 Height 1→2，Arm 1→1.5，摄像机世界高度 **1.7→3.4**，臂距 **1.0→1.5**，均在 5.3 实际求值。
- 第一版合成测试曾错误修改锁定的 Crane_Height.location.z（导致只看到相机 Y 变化），**不是插件升降缺陷**，正确轴已重新测试；原始日志保留。

### AutoCam Free 2.1.1

- 新建相机及动画后 `bpy.ops.autocam.camera_to_curve(..., spline_type="BEZIER")` → `FINISHED`；`bpy.ops.autocam.build_camera_rig()` → `FINISHED`，自动构建 Curve、Dolly、Gimbal、Aim、FocusPoint、Camera。
- 给 Aim 目标设置固定空间坐标，合成 90° 环绕测试五帧最大跟踪角误差 **0°**。内置 `bpy.ops.autocam.bake_autocam()` → `FINISHED`，生成原生 Action/关键帧、无 Follow Path/Copy Transforms 外部运动约束的独立相机，五帧位置差 **0**。
- 插件的 Bake **会主动排除源 Rig Collection 的 View Layer**，重新开启相应 Layer 后才能检查/继续编辑原 Rig。初次重开检查直接采样被排除对象导致无效的世界矩阵并误报漂移；经排除原因确认、更新回归脚本后全部通过。保留误判日志和诊断证据，不将其写成插件 Bug。
- 合成项目：`I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122\WAR116_P0_FreeCameraRigs_Orbit90_6s.blend`，SHA256 `ba5528774781a5c6b2776e06b8fcceb73ea6861a52a3e14d5a8aef205e18634f`。合成阶段 Blender 执行耗时约 **0.21 s**，不含进程启动、DCR 往返或人工分析。
- 保存/重开后，重新启用源 Rig Collection，AutoCam、Add Camera Rigs Dolly/Crane 位置误差均小于 `0.000001` 场景单位，旋转误差 0°；factory-startup（无两插件）时烘焙相机依然 PASS。证据 `p0_reopen_enabled_reincluded.json`、`p0_reopen_factory.json`。

## Studio 11 5M Gaussian 实景副本

- 原源文件：`I:\BlenderAssets\Incoming\WAR105-studio11-strong-edit-20261122\WAR105_Studio11_StrongTruckDolly_6s.blend`，SHA256 **`dd36d4b053c2479513ac1537f8047740f5ad1ab8ac2eef74a748b250aa9a271b`**，与 WAR-105 冻结记录一致；原相机 `Studio11_DirectorCamera` 保留。
- 检查源文件确为单个 `POINTCLOUD`、**5,000,000** 点，场景长度 141 帧、24fps，原相机焦距 22 mm。添加独立新相机，不覆盖原源文件。
- 目标点 `(2.60, -1.32, 1.47)`，半径 **2.20 场景单位**，高度 1.55，弧线从 **+50°→−25°**（总 **75.00000347°**）；焦距 22 mm，141 帧（约 5.875 s 视频长度）。AutoCam 路径 **8 个 Bezier 控制点**，五帧抽查视线指向目标；在无插件模式下额外逐帧验证 **141/141 最大注视角误差 0°**。
- AutoCam 自带 Bake 后 141 帧原生关键帧；五采样帧与源 Rig 位置误差 0。对保存工程，在插件启用及 `--factory-startup` 无插件模式下分别 **141/141 帧逐帧检查 PASS**，最大位置误差 0、旋转误差 0°、焦距和 FOV 误差均 0（同系统、同 Blender 5.3.0，以 JSON 全精度浮点比较）。
- 完整逐帧相机参数：`studio11_orbit75_141f_camera.json`，SHA256 `1a3dc5931a848cc8a22541479f6f141119ce2449032083a06930f41ddbb5c00a`；便于后续 Agent 复用，包含帧号、时间、世界坐标、四元数、焦距/FOV。
- 新独立工程：`I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122\WAR116_Studio11_AutoCamOrbit75_141f.blend`，约 131 MB，SHA256 **`73f98831fd1e6ca3ed22dcbdb7e233841f149ba44b511ff5ffca4db0683a8ee2`**。生成阶段 Blender 实际耗时约 **1.88 s**，不含 WSL/DCR 工具调用与后续审阅。
- 重要风险：3DGS `POINTCLOUD` 非 Mesh collider。数学轨迹与目标朝向通过不代表 **相机与墙体/物件无碰撞**，更不保证高斯点光斑、近景漏面、视角外不可见部分正常。**此处为 P0 静态阶段边界：P1 已取得单独 GPU 授权并完成渲染；真实穿墙和细小伪影仍未证明无缺陷。**

## 结果文件与复现

本目录保存测试代码、真实 CLI 日志、原始 JSON、manifest、SHA；大型 .blend 和 Blender 偏好备份放在 Eric I 盘。

| 文件 | 作用 |
| --- | --- |
| `install.log` | 两个官方插件安装回执 |
| `p0_probe.py`、`p0_report.json` | 合成 Dolly/Crane + 90° AutoCam 环绕及 Bake |
| `p0_reopen.py`、`p0_inspect.py`、`p0_reopen_reinclude.py` | 重开误判的原始记录、原因和更正回归 |
| `p0_reopen_enabled_reincluded.json`、`p0_reopen_factory.json` | 有插件与无插件模式持久化实测 |
| `studio11_p0.py`、`studio11_p0_report.json` | Studio11 5M Gaussian 副本 + 75° 环绕 |
| `studio11_reopen.py`、`studio11_reopen_enabled.json`、`studio11_reopen_factory.json` | 141 帧原生相机重开逐帧比对 |
| `studio11_orbit75_141f_camera.json` | 全帧轨迹数据；留作 Agent/H3 后续参考 |
| `backup.sha256`、`*_manifest.toml` | 安装前偏好备份索引与扩展版本冻结 |

## 现阶段选型建议

**AutoCam Free 2.1.1：P0 室内环绕/目标跟踪与可编辑路径的优先工具。** 路径/注视点/速度/烘焙均以 Blender 原生对象与 Operator 暴露，Agent 可通过 Python 重放；烘焙后自动隐藏原 Rig，继续编辑前需切换视图层。

**Add Camera Rigs 1.9.2：Dolly/Crane/升降/基础骨骼镜头的互补免费工具。** 不要为已经具备的能力再自行开发 Rig；可利用 Blender 的 Follow Path 和原生 Constraint 做组合。

当前**无需采购商业摄影机插件**。未来只有在 UI 实操或复杂连续镜头确实证明免费方案不足时，再比较 Camera Moves Full 与 Camera Toolkit。当前 Blender MCP 实时连接/GUI Agent 交互尚未独立联调，现阶段的已证能力是从 Eric 外部脚本经 Blender Python API 真正调用插件 Operator，并保存可复现工程。

**P0 阶段建议的下一步（P1 已实现渲染+Canvas发布）**：新画布已完成 WAR-105 与 WAR-116 双视频 A/B，用户可直接审阅后半程构图/高斯伪影。Blender MCP live operator 端到端调用仍待后续独立验证。

## Git 与协作状态

本轮只写入 WAR-116 的研究/证据路径；Eric 当前工作仓库分支为 `war-35-schema-freeze-review-20261114`，存在其他任务的大量未提交改动。**未切换分支、未创建 Git 提交，也未将用户偏好备份放入 Git**；后续在独立 WAR-116 分支/合适的协作窗口按路径精确纳入版本管理。当前以 Eric Markdown 与日志、冻结 SHA 为事实，Linear 为状态入口，不宣称已完成 Git 远端备份。

## 2026-11-22 · P1 Studio11 75° 原生渲染与新画布视觉审阅

### 授权、资源与不可变输入

用户在对话中明确授权 **Blender GPU 渲染，并把结果发布到新的 Canvas 画布**。在 Eric（DCR Hotmail）检查 `canvas-lab-web/agent/gateway` 三服务 HTTP 200、Hive Resource `inspect --for comfyui --json` 为 eligible、ComfyUI 队列空闲，随后取得 Blender 本轮专用 `gpu:0` 租约 `1e448662-d21c-4b18-b728-243164324d47`（owner: `canvas-lab-chatgpt-dcr-WAR-116-render`，TTL 900000ms）。本轮没有调用 ComfyUI 推理。渲染完成后释放租约，`hive-resource occupancy --json` 回读 **leases 0 / occupied 0**，未影响其他任务租约。

输入仍为 `I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend`，本轮冻结 SHA256 `73f98831fd1e6ca3ed22dcbdb7e233841f149ba44b511ff5ffca4db0683a8ee2`。运行的是**已经 Bake 的原生 Camera**，没有编辑/覆盖 WAR-105 原工程，没有调用 H3。

### 渲染与编码实际结果

| 检查项 | 实际结果 | 判断 |
| --- | --- | --- |
| Blender/渲染器 | Windows Blender 5.3.0 / EEVEE | PASS |
| Camera | `AutoCam_Rig01_Camera_Baked` | PASS |
| 帧率/时长 | 141 帧 / 24 fps / 5.875s | PASS |
| 像素 | 960 × 540，PNG/RGBA 原始序列 | PASS |
| 渲染耗时 | **74.18 秒**，Blender 141/141 帧成功，退出码0 | PASS |
| 完整性 | PNG 编号 0001–0141 连续；MP4 经 FFmpeg 全片解码无错误 | PASS |
| 输出视频 | `WAR116_Studio11_AutoCamOrbit75_141f_24fps.mp4`，约1.7 MB | PASS |
| 正式视频 SHA256 | `76f5cadf127255a115546675726662dfcdd69bbf19fc3ec6336de414bdb05001` | PASS |
| Canvas 小文件 | `canvas_WAR116_Orbit75.mp4`，约375 KB；SHA `0ef531a5879319c9c3bf8d4517d25a78b3f2defda84381792bdd0d32f9ca24f8` | PASS |
| CUDA/Hive | 专用 GPU 租约已正常释放；无 GPU 其他提交 | PASS |

媒体输出：Eric `I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/render-orbit75-20261122/`，包含所有原始 PNG、MP4、`qc/` 七个时点比较和 `render_receipt.json`。研究仓库原始证据镜像入口：本目录 `render-v1/`；`render_orbit75.py` 为原生 Blender 脚本，`ffprobe.json`、`render_success.log`、`render_receipt.json`、`evidence.sha256` 为回放证明。

**保留失败证据**：第一次从 WSL 调 Windows Blender 时，输入 .blend 未用 `wslpath -w` 转换，Blender 在*读取文件之前*退出，无任何帧输出。原始错误日志为 `render-v1/initial_path_error.log`；修正路径且确认原始帧不存在后才实际开始一次完整渲染，不属于生成第二个视频。成功日志为 `render-v1/render_success.log`。

### 视觉验收清单（七时点静帧）

实际由 WAR-105 原镜头与新 WAR-116 环绕镜头在帧 **1/24/48/71/94/118/141** 拼成 `render-v1/contact_7times.jpg`（上行源推拉侧移，下行新环绕）。首/中/尾帧另外冻结为 `key_0001.jpg`、`key_0071.jpg`、`key_0141.jpg`。

- **PASS｜镜头运动类型**：新镜头有明显横向环绕与透视视差，并非仅在原地 Pan/Tilt；原镜头为侧移+前推，二者在接近的房间景别下可比较。
- **PASS｜结构可见连续性（抽帧层）**：七个时点均呈现 Studio11 客厅/餐厅相连空间，未看到整幅画面变黑、整屏断裂或明显跳至错误场景；仍须以视频实际观感确认连续运动。
- **WARN｜后半程构图**：帧94–141 近处墙/门框在画面中占比增加，餐厅主体偏向远处/边缘，可能不符合导演希望的“环绕室内”的开放感；可尝试调整半径、目标点或终点角度。
- **UNVERIFIED｜3DGS 近景白斑/局部高斯伪影**：七时点抽帧不能证明整段逐帧无细小毛刺、透视裂缝或漂浮叶片；需观看视频尤其 2.9s–5.8s。
- **UNVERIFIED｜真实碰撞/穿墙**：场景是 5M Gaussian POINTCLOUD，没有等价 Mesh Collider；“抽帧没有看到明显整屏穿墙”不等于几何碰撞检查通过。后续可单独构造 proxy/collision 范围；当前未改变原资产。

### Canvas 新画布发布

按照正式 Canvas Agent HTTP `/api/tools`，先读回唯一当前连接：原浏览器绑定的是 **WAR-113** 项目 `U9Eo7EWito0VsM0xKkhBR`（39节点）。用户明确要求新画布，通过正式 `site_navigate('/canvas?mode=new')` 创建 **独立**项目：

**http://canvas.localhost/canvas/agT7vpK6byyrnTd4jI1ps**

项目ID `agT7vpK6byyrnTd4jI1ps`，库内自动命名“无限画布 7”（当前 Canvas Agent 不提供 rename-project 工具），顶部标题节点为 **WAR-116 | Studio11 AutoCam 75° 室内环绕渲染**。

通过 `publish_orbit_canvas.py` 一次批量新增 9 个稳定ID节点：标题/参数/验收说明等 **3个 text**；原 WAR-105 对照片 + 新 WAR-116 片 **2个 video**；新镜头三关键帧 + 七时点对照 **4个 image**。所有视频/图片为合法数据 URL，首尾读取 `canvas_get_state` 验证 projectId/clientId 不偏离目标，9/9 节点均存在。后续复核 `canvas_verify.json`，当前项目仍为9节点，六个媒体均有 dataURL；`canvas_list_projects` 回读原 WAR-113 项目仍为 **39节点**，未触碰旧画布。Canvas receipt：`canvas_bootstrap.json`、`canvas_publish_receipt.json`、`canvas_verify.json`。

### 阶段结论与剩余边界

本轮 **Blender 5.3 + AutoCam 2.1.1 → 真实 5M Gaussian 场景 → 75° 轨迹 Bake → EEVEE 视频 → Canvas 发布** 的 P1 主链已通过。仍需用户观看实际视频审阅构图和近景高斯瑕疵；独立的 Blender MCP live operator 调用尚未联调。这些未完成项与免费插件的操作能力应分开判断。现阶段无需额外购买商业摄影机插件。

Git：沿用当前 WAR-35 已有工作树，不切换分支、不混入其他任务变更、不宣称已提交/远端备份。原始大型视频/PNG 保留 I 盘，研究证据只复制小文件到仓库。


## 2026-11-22 18:19 · Blender 用户设置更新后的10帧复测

用户在 Eric Blender 5.3.0 Preferences 上作出更改（`userpref.blend` 的 mtime 为18:15:49）；按新一轮授权对 **同一未修改 Studio11 AutoCam 75° .blend** 进行10帧间隔采样重渲。选择帧 `1,17,32,48,63,79,94,110,125,141`，EEVEE 960×540，**10/10帧PASS，Blender实际耗时8.464秒**，Hive专用gpu:0租约已释放。

**关键对照**：10帧与上轮相同帧解码后**逐个RGBA像素完全一致**（各帧像素差异绝对均值/最大值为0）；PNG SHA不同仅因文件内 `tEXt Date`、`tEXt RenderTime` 元信息不同。当前 Blender Graphics Backend=VULKAN、Cycles Compute Device=OPTIX/RTX4090，但该测试场景是 EEVEE。原 .blend 保存时间仍为17:22，GUI未保存的场景属性变化不会被后台读取；新设置没有改变本次画面。

Canvas 原WAR116独立项目现 **23节点**（新增10独立帧、2对照拼图、2文案节点，9个旧节点保留）：http://canvas.localhost/canvas/agT7vpK6byyrnTd4jI1ps 。详见 `render-v2-10frames/README.md` 与原始像素比对证据；旧轮全部证据仍保留。Git当前共享分支仍未提交。


## 2026-11-22 · Cycles OptiX 540p 真实性能评估

用户要求评估每帧渲染成本。本轮Eric Blender5.3对同一5M Gaussian Studio11场景（960×540/24fps，AutoCam烘焙相机）实际运行 Cycles OptiX RTX4090 32 samples + denoising：第71帧单帧渲染3.423秒；帧71–80连续10帧26.489秒，**平均2.6489秒/帧**；上一轮EEVEE完整141帧74.18秒，平均0.5261秒/帧，Cycles约5.03倍。Cycles 141帧预测约373.5秒/6分14秒，尚非完整实测。两个引擎均成功渲染Gaussian场景，静态A/B肉眼质量收益不明显。原文件Cycles默认4096samples+CPU，测试在内存中临时切为32samples+GPU，无原工程修改。专用Hive GPU租约已释放。全部证据含PNG、原始日志、JSON和A/B参阅 `render-v3-cycles32/README.md`；大型原图存Eric I盘。对本阶段H3参考视频建议优先EEVEE。


## 2026-11-22 · Cycles 清理显存/内存后公平重测（v4）

用户清理显存/内存后，在 Eric 同一 5M Gaussian Studio11 场景、Blender 5.3 Cycles RTX4090 OptiX 32 samples、960×540、帧71–80连续10帧复测。清理后运行前GPU空闲显存约**20,918MiB**、WSL内存free约**47,606MiB**；Hive eligible 且无其他租约/ComfyUI工作流。相同参数和完全相同测试脚本（仅新输出路径）下，**旧26.489秒 vs 新26.319秒，总改善0.170秒/0.642%**，单帧平均2.6489→2.6319秒。差异很小，不足以证明清理导致明显加速；目前540p Cycles仍比EEVEE约5倍慢。完整日志、资源快照和十帧输出索引见 `render-v4-cycles32-after-memory-clean/README.md`。Hive本轮租约已释放，未修改原场景，Git未提交。


## 2026-11-22 · EEVEE 1080p 同条件连续10帧验证（v5）

用户要求进一步测试 EEVEE，按前轮建议在 Eric 对同一个 Studio11 5M Gaussian、AutoCam Bake 相机执行 **1920×1080 / EEVEE / 24fps / 连续帧71–80**：10/10帧通过，Blender render 动画用时 **9.795秒 / 平均0.9795秒每帧**。同轮额外对同工程完全匹配的帧71–80执行 **960×540**：10/10帧6.114秒/平均0.6114秒每帧。分辨率从540p→1080p像素×4，渲染成本×1.602（增加60.2%）。按此十帧均值推算1080p 141帧约 **138.11秒（2分18秒）**，不是完整141帧实测。两组脚本相同，除resolution与输出目录；原工程未更改。成功用 Hive GPU独立租约后已释放。真实截图对比和全部原始日志、SHA、测试源码、结构化数据保存在 `render-v5-eevee1080p/README.md`，完整PNG位于Eric I盘。**当前1080p EEVEE具备可接受的制作成本，但不应假设更高分辨率能修复Gaussian近景瑕疵**；是否用于H3参考输入待另行确认。

## 2026-11-22 20:46 · 镜头测试接续决策：使用 EEVEE 16 Render Samples

用户明确决定返回 WAR-116 Blender 摄影机测试，后续渲染使用 **EEVEE Render Samples=16**，延续 Studio11 500万 Gaussian + Blender原生代理物 + AutoCam烘焙镜头、**1920×1080/24fps** 基础配置；镜头研究方向重新优先于渲染器选型，不引入Unity或gsplat。

**这是新一轮镜头研究的工作参数选择，不是全部正式H3参考视频画质已批准。** WAR-119 的混合场景短样本实测：64 samples重复 8.845s/10帧；32 samples 6.375s/10帧；16 samples **5.106s/10帧（0.5106s每帧，比64基准省42.27%时间）**。16 samples比32/64有更多高斯细纹理差异，0.375秒短样本尚不能证明长片没有闪烁；关键镜头必要时保留32/64对照。证据：docs/validation/WAR-119/P0-EEVEE-MIXED/README.md。

**新对话续接 WAR-116 而不是新建任务。** 摄影机工作前提已完成：AutoCam Free 2.1.1、Add Camera Rigs 1.9.2的真实 operators；Studio11 75°室内环绕共141帧/24fps且已Bake、视频+静帧已发布Canvas：http://canvas.localhost/canvas/agT7vpK6byyrnTd4jI1ps 。接下来先审阅既有相机运动，再针对后半段墙体遮挡、画面构图、镜头穿墙风险以及 Push/Pull、Truck、Pan/Tilt、Pedestal、Crane、Follow 与室内Orbit镜头技巧设计下一轮计划；继续以现成插件、可编辑/可烘焙/可复现镜头轨迹优先。Blender MCP live operator验证仍未完成。

原工程 I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend 的 SHA256 = 73f98831fd1e6ca3ed22dcbdb7e233841f149ba44b511ff5ffca4db0683a8ee2。新对话在Eric重读最新Skill/Linear及本文件，并确认Canvas项目和连接客户端后才写入画布；GPU和正式渲染需按Hive检查并取得租约。**本条为接续参数与工作方向同步，本轮未重新渲染、未修改源.blend或Canvas。**

## 2026-11-22 21:03 · P2/P3 45° Orbit 与动态 Aim 真实对照

在冻结75°镜头七时点图中确认 frame94–141 近景墙大量遮挡，随后Eric Blender5.3+AutoCam2.1.1真实创建/烘焙 P2：45°(+50→+5)、P3：相同轨迹但后段 Aim.y +0.65，各自独立 .blend，14张1080p/24fps/EEVEE16样本关键帧共2轮实渲。P2 7帧约5.57秒、P3 7帧约5.50秒；Hive两次专用租约均释放，源75°Blend SHA保持不变。视觉结果：P2缩短弧线仍残留大片墙；P3平移Aim不能消除遮挡，且前景植物侵入；两者均不作为正式最佳镜头。当前Canvas Agent连接WAR-113而非WAR-116，未向错误画布写入。详细证据与脚本：`p2-camera-motion-20261122/README.md`。后续：建立墙体proxy/安全机位、再推进Dolly/Truck/Pan-Tilt/Crane/Follow和live MCP。

## 2026-11-22 · P4 六种运镜机制新增验证

继P2/P3 Orbit构图对照后，Eric Blender5.3在Studio11独立副本真实建立 DOLLY、CRANE (Add Camera Rigs Operator) 及 Truck、Pull、Pan/Tilt、Follow（原生 Camera 关键帧）六种样本；六种机位参数实际改变/旋转符合预期，并通过 --factory-startup 无插件保存重开回归。未做六种的逐帧画面、几何碰撞或 Blender MCP live 联调。证据：`p2-camera-motion-20261122/README.md` 的 P4 节。

## 2026-11-22 21:11 · P5安全角度Orbit与P6约束Follow

P5：真实AutoCam 25°(+50→+25)独立Bake，7帧1920×1080/EEVEE16渲染5.552s，原来白墙大面积遮挡明显减轻，但运镜幅度下降；只是视觉安全候选，没有Mesh碰撞验收。P6：Blender原生 CHILD_OF+TRACK_TO 对动画Empty实时跟拍，烘焙141帧独立Camera；无摄影机外部插件启动重开，141/141帧源Rig与烘焙Camera位置误差0。旧源工程未覆盖，Hive已释放。全部发布WAR-116原Canvas，目前31节点，旧节点保留；细节见 `p2-camera-motion-20261122/README.md`。仍待 live Blender MCP 操作链和碰撞proxy、完整视频画质验证。

## 2026-11-22 · P7 视频优先：Orbit + Follow 完整视频

用户明确要求后续主要直接展示视频。Eric 在独立原生镜头工程上完成P7：A=Studio11 25° AutoCam Orbit，B=修正低机位问题后的原生约束 Follow，各141帧、1920×1080、24fps、EEVEE16；四个MP4（各1080p和Canvas轻量版）均ffprobe141帧、全片解码无错。最初Follow预检拍到地面，保留错误原始证据并修正z=1.62后重Bake、重渲。Hive任务专用GPU租约已释放。WAR-116原Canvas通过显式客户端路由发表两段视频，节点数31→33，原节点保留；完整证据见 `docs/validation/WAR-116/p0-free-camera-20261122/p7-video-review-20261122.md`。尚未实测Mesh避障与Blender MCP live Operator。
