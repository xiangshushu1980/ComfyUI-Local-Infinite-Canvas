# WAR-116｜Blender 摄影机插件选型：Cinemachine 类镜头能力（2026-11-22）

## 2026-11-22 P1 官方免费插件真实渲染与 Canvas 发布（当前最新）

- 在独立 Studio11 5M Gaussian 场景（原 PLY/源 .blend 未修改），已由 **AutoCam Free 2.1.1** 的轨迹烘焙相机真正 EEVEE 渲染 **75° 弧线环绕**，141 帧 / 24fps / 960×540 / 5.875s；实测 Blender 渲染 **74.18 秒**，PNG 141/141 完整、MP4 完整解码 PASS。
- 用户已给予该轮 GPU 授权；通过 Hive 专用 `gpu:0` Lease 渲染，结束后释放，`occupancy` 回读空。无 H3 / ComfyUI 推理。
- Blender 片 SHA256 `76f5cadf127255a115546675726662dfcdd69bbf19fc3ec6336de414bdb05001`；所有脚本、日志、七时点对照、原始轨迹和用户评审清单归 `docs/validation/WAR-116/p0-free-camera-20261122/README.md`，大型 PNG/MP4 位于 Eric I 盘独立目录。
- **新 Canvas**：http://canvas.localhost/canvas/agT7vpK6byyrnTd4jI1ps，独立项目已发布并回读 9 节点（原旧镜头与新环绕两视频、三个关键帧、七时点对照、参数/审核说明），未改其他 Canvas 项目。
- 视觉初步抽帧显示运镜与视差明显、整体房间连续；**后半段画面受近处墙面/门框遮挡更多，可能影响构图**。3DGS 细小光斑、真实穿墙风险不能仅依靠抽帧/无 Mesh 的 PointCloud 完全证实，用户视觉审阅与 Blender MCP live 调用为剩余项。
- **选型仍维持**：AutoCam 主打曲线环绕/目标跟踪/烘焙，Add Camera Rigs 互补 Dolly/Crane，暂无采购商业插件的必要。不得将 P0/P1 CLI bpy 成功等同 Blender MCP live 联调完成。

## 2026-11-22 P0 免费插件实测（以此节为当前状态）

本轮已得到用户**安装与 CPU 测试授权**，经 DCR Hotmail 选中在线 Eric 执行：

- **安装 PASS**：官方扩展仓库安装/启用 `Add Camera Rigs 1.9.2`、`AutoCam Free 2.1.1`，Blender **5.3.0** Windows 后台真正加载二者。联网通过 CLI 临时 `--online-mode`，不永久改变用户离线偏好；安装前偏好备份位于 Eric I 盘（不入 Git）。
- **Add Camera Rigs PASS**：`bpy.ops.object.build_camera_rig(mode="DOLLY"/"CRANE")` 双双 `FINISHED`。Dolly 骨骼/镜头移动验证；Crane **正确调节 Crane_Height/Crane_Arm 骨骼局部 Y 缩放**可升降（高度1.7→3.4）/伸缩（臂距1.0→1.5）。最初尝试锁定的 `location.z` 轴无效已诊断并更正，不属插件缺陷。
- **AutoCam PASS**：`bpy.ops.autocam.camera_to_curve`、`build_camera_rig`、`bake_autocam` 三个真正 Operator 均 `FINISHED`。合成 90° 轨迹可编辑、五个采样帧 Aim 误差0°；原生烘焙与副本保存/重开可重放。
- **Bake 细节**：AutoCam 烘焙后主动把源 Rig Collection 从 View Layer 排除；初次直接访问被排除的对象得到伪零世界坐标，属于验证脚本误判；重新启用 Rig Collection 后可编辑 Rig 五点重开误差最大约 5.5e-7 场景单位，旋转与焦距误差0。关闭插件、Factory Startup 时，烘焙后的独立 Camera 仍完整工作。
- **Studio11 真实 5M Gaussian 点云副本 PASS（参数级）**：另建 75° 室内环绕，目标 `(2.60,-1.32,1.47)`、半径2.2、相机高1.55、焦距22mm、141帧24fps，源 Gaussian 5,000,000 点和原导演相机保持。AutoCam 8 个 Bezier 控制点、Bake 141 帧原生关键帧；保存重开有插件/无插件 **141/141 帧**的 world position、orientation、FOV、lens 全精度比对均为0；无插件模式 141 帧对目标注视角最大0°。原 WAR-105 文件 SHA 保持不变。
- **未证/限制**：真实 Blender MCP live bridge 与 Agent-UI 交互没有端到端调用；未使用 GPU，未输出视频/做视觉审阅，无法判定 3DGS 近景亮斑、遮挡、机位实际穿墙。点云不是物理 Collider。官方扩展 P0 通过**不代表**所有要求中的电影镜头类型或商业工具已完整验证。
- **建议**：当前以 AutoCam 2.1.1 为室内环绕/目标跟踪/路径+Bake 的 P0 首选，Add Camera Rigs 1.9.2 为 Dolly/Crane 的免费互补方案；**暂无必要采购 Camera Moves Full/Camera Toolkit**。待视觉/真实 MCP 体验发现免费方案明确不足时再进入付费验证。

**权威实测与复现依据**：`docs/validation/WAR-116/p0-free-camera-20261122/README.md`。细节、真实日志、源代码、141帧轨迹 JSON 均在此目录；两份大型 .blend 与配置备份在 Eric 的 `I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122`。Studio11 新副本 SHA256 `73f98831fd1e6ca3ed22dcbdb7e233841f149ba44b511ff5ffca4db0683a8ee2`，原源 SHA256 `dd36d4b053c2479513ac1537f8047740f5ad1ab8ac2eef74a748b250aa9a271b`。

## 首轮决策与现状（安装前快照）

- 用户希望优先**成熟插件/摄影预设**，不优先自研 Camera Rig；目标包括室内环绕、跟拍、推进、拉远、横移、摇摄、升降、Crane 和快速预演。与 Unity Cinemachine 比较的是功能与创作工作流，不是宣称 Blender 有同一组件体系。
- Eric 现场版本：Windows Blender **5.3.0**，`/mnt/c/Users/xiang/AppData/Local/Programs/Blender Foundation/Blender 5.3.0/blender-5.3.0-windows-x64/blender.exe`。初步检查个人 5.3 插件目录未发现含 Camera/Rig/Cine 名称的安装记录；这不排除系统级/更名安装。
- 首轮**仅网络官方/产品文档核查，未在 Eric 安装或兼容测试，更未采购付费插件**；兼容与易用性以下列“厂商声明”标记，不能当现场通过。
- 相机为导演工作流的独立能力，适用于各类高斯/Blender 场景及角色 Blocking，不直接改变底层 GS 数据。以镜头 **参数可复现、导出/烘焙后不依赖插件** 为必要技术约束。

## 成熟工具候选（2026-11-22 检索）

| 工具 | 页面类型/价格（页面公示） | 核心能力 | Blender 5.3 风险/定位 |
| --- | --- | --- | --- |
| [Add Camera Rigs](https://extensions.blender.org/add-ons/add-camera-rigs/) | **Blender 官方扩展网站免费**，v1.9.2 公示 2026-10-22，声称 4.2 LTS+ | Dolly、Crane、2D rig、tracking、focus；原生 Armature/Rig 实体易于 Agent 定位 | **P0 免费并排首测（同 AutoCam 2.1.1）**，需在 5.3 验证约束、Aim Lock、保存/重开及脚本调用；有用户反馈 5.2 系列存在问题，未证 5.3 |
| [AutoCam Free](https://extensions.blender.org/add-ons/autocam/) | 官方扩展免费 | 一键 camera rig、目标跟踪、camera movement、damping 等 | **P0 备选**，声称 4.2 LTS+；评估交互性与轨迹烘焙 |
| [Camera Moves](https://tanglement.ai/blender-camera-moves/) | **Lite $19 / Full $39**，10/52 镜头预设，4.2+ | Dolly/Orbit/Crane/Push/handheld/drone/zoom；持续时间/距离/角度/ease 等可调，非破坏叠层，Full 支持 Follow Path、bake、保存自定义预设 | **P1 付费镜头模板首选**；Full 比 Lite 更贴合 Agent 可重复工作流。须验证其具体 bpy/rig 接口 |
| [CineCraft](https://superhivemarket.com/products/cinecraft) | **$16.99** 商品页（结算价可变） | Orbit、Crane、Dolly Zoom、Push In、Truck；Path Walker 模拟行走；Shake、Focus Pull、Shot Manager、Batch render、Bake | **P1 专业摄影流程**；页面写“3.6–5.2 and above”，标称版本表至 5.2，**5.3 必须实测** |
| [Camera Toolkit](https://www.strayspark.studio/products/camera-toolkit) | 个人 **标价 $39.99**，2026-11-22 页面促销 $27.99；团队/大收入主体有不同许可；Blender 4.5+ | 6 类 Dolly/Crane/2D/Orbit/Follow/Two-target rig、Shake、自动多目标构图、物理镜头和焦点、相机时间线、Bake、FBX/glTF/USD/Alembic 导出至 Unity 等 | **P1 优先考虑跨 Unity / 高级 Rig**；厂商称纯 Python 全源码，适合进一步核查 Agent 可调用性，仍未做 Eric 实测 |
| [Camera Craft V2](https://superhivemarket.com/products/camera-craft/docs) | **$24** 页面公示，兼容表 4.2–5.2 | 预设 Shot Library、自动目标构图、Orbit/Loop、Handheld/Walking、可编辑 spline/烘焙 | **备选**；5.3 支持未证，面向目标物摄像可能需要场景适配 |

来源信息来自各产品页面/扩展官网；真实价格和许可证按采购时现场复核。工具“预设多少”不等于精确摄影结果与 Agent 自动化可靠性。

## 初步推荐与不能犯的工程错误

1. 免费 **Add Camera Rigs** 是最低成本首测基线；如其 Orbit/FollowPath 不直接覆盖需求，可用 Blender 原生 Follow Path + Track To 给它组合路径，这是**配置现成 Blender 能力**，不是重复开发产品。
2. 付费候选推荐同时考察 **Camera Moves Full**（更丰富可重复镜头模板、bake to keyframes）和 **Camera Toolkit**（Orbit/Follow/人机可读参数与 Unity 输出），CineCraft 作为电影场务流程备选；未获购买授权绝不购买。
3. **高斯室内场景常存在几何不完整与临近表面白斑**；镜头计划应区分“相机轨迹在数学上无碰撞”与“3DGS 视觉上无毛刺”。不能把相机的随目标转向简单等价于绕目标环绕。
4. 通过 **Blender 原生关键帧导出/烘焙** 可以防止渲染机未安装插件、系统重启、Agent 版本变化时无法重新生成。需回读重开后最终世界坐标、FOV/焦距、焦点、镜头时长与渲染帧率。
5. 仅在插件实际存在且提供可控 API 后，考虑写一个薄的 Agent Adapter；不直接做全新 Cinemachine/Camera Manager、复杂镜头调度 WebUI。

## 首轮最小兼容性测试计划（P0 CPU 子集现已执行）

- 在 **Studio 11 的独立工程副本**用同一拍摄区域做两条镜头：A 环绕餐厅中心 60–100° 的弧线（相机沿弧线移动并将 LookAt 对准餐桌），B Follow Target + Truck/Push（后续可配合移动代理）；均约 6s，可先仅计算与预览关键帧，避免一次完整 GPU 渲染。
- 评估项目：5.3 插件加载是否报错；Operator 可见/可通过 Python 调用；曲线路径、easing、目标绑定、焦距、导出/烘焙；保存重开；头尾采样方位、遮挡、墙体穿模；真实操作/预览耗时。通过后才按资源租约做真实 3DGS 渲染与 H3 Video1。
- 采购闸门：免费方案确实不能覆盖、且商业方案有可复制的价值时才建议购买；不为“更多预设数”购买。

## 2026-11-22 补充核验：官方更新与 Eric 原生接口

### Eric 现场静态核验（只读、未渲染）

- DCR Hotmail 连接的 Eric 在线（设备 ID 在会话工具结果中），经 WSL 启动 Windows Blender 5.3.0 二进制以 `-b -noaudio --python-expr` 只读检查。终端实际输出：`WAR116_BLENDER_VERSION 5.3.0`；启动正常、进程退出正常。未加载待选摄影机插件，`WAR116_LOADED_CAMERA_MODULES []`。这是本次 Blender 5.3 Python API/CLI 入口的运行核查，**不是任一摄影机插件在 5.3 上兼容通过**。
- 当前 5.3 用户扩展目录按 Camera/Rig/Cine/AutoCam 关键字查找无命中；无法据此证明所有系统目录中绝对未安装任何摄影机扩展。本轮未安装、购买、修改 Studio11 工程，也未触发 GPU/H3 推理。

### 官方产品/版本文档交叉验证

1. **AutoCam Free 2.1.1**（2026-08-04，Blender 官方扩展）。重要纠正：2026-07-30 的 **2.1.0 已正式移除 Dynamic 模式，采用原生关键帧的 Progress 路径控制，并修复旧版 Blender 5.x 动画渲染 access violation 0xc0000005**；2.1.1 保留此修复。具路径方向可视化、Re-Bake，公开版本历史列出 `autocam` bpy operator 命名空间的历史更新。先前把“动态 handler 崩溃”当作 *当前新版* 风险属于过时判断。资料：https://extensions.blender.org/add-ons/autocam/versions/ 。**5.3 Eric 实测仍待完成**。
2. **Add Camera Rigs** 公开源代码明确区分 `Root`、`Camera`、`Camera_Offset`、`Aim`、`Crane_Height` 与 `Crane_Arm` 控制点；这为 Agent 用 `bpy` 定位/控制 armature 提供了结构依据，但需安装后实际读 pose bones、operators、评估矩阵与烘焙。资料：https://github.com/waylow/add_camera_rigs 。
3. **Camera Moves Full**：官网明示 52 种模板，镜头运动采用 Child Of constraint + 隐藏 rig 的非破坏性层，Full 提供 Follow Path、保存 stack 预设、Bake to keyframes；价格官网公示 Lite $19 / Full $39。厂商支持页明示 headless 测试覆盖 4.2 LTS 与 5.2，**未声称已经在 Eric 5.3 headless 验收**。资料：https://tanglement.ai/blender-camera-moves/ 及 https://tanglement.ai/blender-camera-moves/support/ 。
4. **Camera Toolkit**：官网产品页列 6 类 rig，全部基于 Empty + Constraint，提供 Python 源码、自动构图、Bake 与 Unity 等引擎导出。官方文档实际写“tested on 4.5 LTS and 5.1”，**5.3 未实测**；文档同时写 GPL-3.0-or-later，而商店分 Personal/Professional 购买门槛。采购前核对交付版最终许可证和商业使用条件，不凭售价推定许可。资料：https://www.strayspark.studio/products/camera-toolkit 及 https://www.strayspark.studio/docs/camera-toolkit 。
5. **CineCraft**：文档列 Orbit/Crane/Dolly Zoom/Push/Truck/Path Walker；文档兼容范围标到 5.2，与“and above”的概括宣传不同，5.3 应单独核查。资料：https://superhivemarket.com/products/cinecraft/docs 。

### 更新后的 P0/P1 判断与证据边界

- **P0 免费并排验证**：`Add Camera Rigs`（经典 Dolly/Crane 控制基线）与 `AutoCam Free 2.1.1`（路径、跟踪、进度、Re-Bake 基线）。先测试 Blender 5.3 注册、operators、rig 属性、保存/重开、真实机位世界矩阵一致性和关键帧，不将网页声明当运行证据。
- **P1 两种商业路线**：`Camera Moves Full` 适合丰富的导演预设和快速组合；`Camera Toolkit` 适合结构化 Rig、目标构图、Unity 导出。当前尚未证明谁更适合 Agent；不采购之前不声称已能直接调用其 operator。
- **最小 PoC**：Studio11 *副本* 6 秒弧线环绕，另配 Push/Follow 对照，暂只读/CPU 参数采样，不渲染。独立输出逐帧 camera world matrix、camera lens/FOV、target、fcurve/constraint 信息、保存重开前后差异和 Bake 后差异。相机路径转弯不得误写为原地 Pan。3DGS 本体不能等同于碰撞 Mesh，穿墙和近景毛刺必须分开做 proxy/多时点视觉检查。
- **未证**：上述任何插件的 Blender 5.3 实际运行、Agent 经当前 Blender MCP 调用第三方 bpy operator、Studio11 复制品 A/B 路径与渲染视频、GPU 阶段的视觉质量。用户任务当前只授权选型与技术方案；插件安装/采购、GPU 渲染和生产资产更改均未执行。

## 已有资产与任务入口

- Linear [WAR-116](https://linear.app/xiangshushu/issue/WAR-116)（本任务）；关联 WAR-105、WAR-95。AI Video Director 项目。
- Eric 源研究 `docs/validation/WAR-105/studio11-strong-edit-20261122/README.md`（Studio11 X-90° 坐标、真实已渲染强运镜 A/B/C）、`docs/agent/canvas-agent-remote-control.md`（操作 Canvas 需先确认连接）。
- 本文是第一版静态选型记录，不是 Blender 安装测试报告。