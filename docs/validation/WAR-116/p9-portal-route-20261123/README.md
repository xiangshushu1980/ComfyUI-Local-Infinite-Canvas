# WAR-116 · P9：双房间门洞路径→AutoCam动画（2026-11-23）

## 目标和条件
- 用户要求从A房间到B房间先确认起点/终点、门洞/障碍物，再生成镜头。此次不渲染，不调用Hive/GPU。
- 查实Studio11源 .blend 仅两个对象：Studio11_DirectorCamera + Studio11_Gaussian_5M（POINTCLOUD，5,000,000 points）。无可直接用于避障的房间Mesh、门洞、墙体碰撞体。只读调查原始证据：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p9-scene-inspection-20261123.json`。
- 因实际Studio11语义/碰撞缺失，本轮P9先在**独立合成双房间验证场景**中证明通用插件动画链路和通道检查。此场景并非Studio11空间重建，不能据此声称Studio11真实路径已规划。

## 真实试验
- Blender5.3 创建A室与B室地面、墙体Mesh，中央门洞宽1.8米；锚点 NAV_START_A=(-3,-0.8,1.6)、NAV_PORTAL_DoorCenter=(0,0,1.6)、NAV_END_B=(3,0.8,1.6)，NAV_AIM_B=(4.25,0,1.6)。
- 原生相机关键帧→ AutoCam Free的Camera to Curve→Build Camera Rig→Bake，场景帧1–145/24fps，6.04秒。生成可编辑 P9_EDITABLE_PORTAL_ROUTE 曲线、AutoCam Rig及 P9_BAKED_CAMERA。非渲染实际操作。
- 以半径0.25米的简化球形相机clearance和世界坐标轴对齐墙体盒代理，按每帧位姿检查墙体，**145帧0次碰撞**；跨越门洞时取5个x≈0的采样点，均满足门洞宽度减去clearance；插件Rig在Bake操作前采样对比Baked相机最大位置误差0。
- 保存 `I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p9-portal-route-20261123/WAR116_P9_PortalRoute_AtoB_AutoCam_145f.blend`，详细结构化回执同文件夹 `p9-report.json`，脚本 `build_p9_demo.py`、日志 `build-p9.log`。
- Eric Windows Blender 5.3 GUI通过实际Start-Process打开P9（PID10448），窗口标题回读确认。P8原窗口保留，未覆盖未保存修改。
- 用户直接在P9 Blender GUI的Camera View按Space播放，或拖时间轴；无GPU渲染。本轮未人工实测GUI FPS、视觉构图质量或空间语义自动识别。

## 核查边界/下步
- 检查算法目前只是对**明确的三个锚点**进行AutoCam插值+离散帧AABB通行判定。它是跨房间最小示范，尚非任意复杂迷宫自动路径搜索、避障优化或不规则墙体碰撞。曲线从已知路径生成，不能视作自动发现门洞。
- 下一步应在真实语义Mesh场景或Studio11经过确认的低模代理里研究门洞/墙体自动提取、路径搜索和更稳健的相机视锥避障；再根据Blender GUI视觉反馈完善导演构图，之后才会推广为可复用Skill。
- 工具层保持：场景导航/碰撞输入负责路由，AutoCam负责路径→Rig→Bake，不另造基础相机插件。WAR-119暂停。
