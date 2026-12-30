# WAR-116 · P8 Agent→AutoCam Dolly → Blender 视口预演（2026-11-22）

## 执行结果
- 工作机器 Eric；Windows Blender 5.3.0；AutoCam Free 2.1.1；Studio11 Gaussian 5M 原始 WAR-105 场景只读，独立保存。
- 通过 Python 生成水平推进摄影机源轨迹（frame1 (4.82,0.10,1.55)，frame141 (4.26,-0.30,1.55)），目标点 (2.60,-1.32,1.47)，焦距22mm。轨迹直接通过 AutoCam `camera_to_curve` → `build_camera_rig` → `bake_autocam` 生成可编辑 Bézier 曲线、Rig 相机与独立原生 Bake 相机。
- 实际 141帧/24fps，约5.875秒，首尾水平位移约 0.688m，源 Rig 与 Baked 5个采样位置误差0。**未调用GPU，没有逐帧或视频渲染**。
- 独立可播放工程：`I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122\p8-dolly-viewport-20261122\WAR116_P8_Studio11_AutoCamDolly_ViewPlayable_141f.blend`。
- 真实 GUI 已通过 Windows Start-Process 打开该工程，窗口 PID 25804 标题回读匹配；保留用户原 P5 GUI PID 3864。
- 已在 .blend 保存 3D Viewport Camera View、时间轴 frame1–141，重启 Blender **--factory-startup** 读取 Baked Camera，对冻结的141帧相机位置JSON逐帧比对0偏差，`p8_verify.json` PASS。**禁用插件后 Live Rig 位置计算可能失效**，因此播放用 Baked、编辑用启用插件的 Rig。外部 GUI 播放的帧率未能证实；Windows 前台当前可能被 Unity 占据，远程 SetForegroundWindow 返回False。
- 用户操作：切换到窗口 `WAR116_P8_Studio11_AutoCamDolly_ViewPlayable_141f`，鼠标移入3D Viewport，必要时按 Numpad 0 进入 Camera View，Space 开始/停止播放。若视口无法正确显示高斯可检查 Viewport Shading，性能不等于 EEVEE最终渲染；此工程目前无需渲染。
- 实际执行脚本：`make_p8.py`、`build_p8_dolly.py`、`open_p8_gui.py`、`verify_p8.py`，日志 `build_p8.log`。生成的是可编辑镜头样本，**尚非对自然语言任意意图的泛化 Skill**。
- 后续正式 GPU 视频渲染遵循用户固定要求：MP4文件名与Canvas标题都加入该次**实际 renderSeconds**（如 `render64.5s`），FFmpeg编码时间另记；无渲染的 P8 不应伪造渲染时间。
- 下一阶段用有语义锚点的真实场景验证厨房→门洞→客厅，Agent 将导演意图映射为 AutoCam 曲线、Aim、焦距、时长和可选安全代理；需 live Blender MCP Operator 验证，不能把后台 bpy 脚本的成功等同于 MCP live 调用。

## 2026-11-22 · P8 自验补充：技术合格≠运镜足够明显
- 用户现场观看 Blender 的 `AutoCam_Rig01_Camera_Baked` 反馈：镜头只移动了一点。
- 已检查冻结的141帧轨迹，首尾位移/累计路径均0.6882m，时长5.8333s，平均速度0.118m/s、最高0.1769m/s。焦距22mm（水平FOV78.58°），对目标距离2.6365→1.9500m（靠近目标26.04%）。
- 增加可重用且**不渲染**的轨迹QA脚本 `camera_motion_qa.py`，输出 `p8_motion_qa.json`。技术上的“有移动/路径连贯/无大跳帧”通过；为“明显水平推进”设计的**暂行**指标（目标距离变化≥35%、平均速度≥0.2m/s）未达到。**这些阈值是实验启发式，不代表客观镜头美学标准**。
- 核心缺口：该脚本仅几何和速度QA，无法凭轨迹数值证明人眼看到的视差、墙体遮挡、构图美观。完整验收需要 Camera View 的开头/中间/结尾的图像差异与用户主观评价。未经验证不得声称视觉效果通过。
- 下一候选应在**独立P9工程**调整位移/时长/视角，先预览而不是渲染；不覆盖用户当前打开且有未保存变更(*)的P8窗口。
