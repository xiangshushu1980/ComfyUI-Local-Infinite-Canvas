# WAR-116 · 导演意图驱动的通用 Blender 摄影机工作流（讨论版，2026-11-22）

## 本轮决策
- 用户偏好后续渲染视频文件名与 Canvas 视频节点标题**显式记录实际渲染耗时**；记录秒数来自 Blender render receipt（不包括/另列 FFmpeg 编码耗时），示例 WAR116_P8_Orbit_1080p24_EEVEE16_render66.5s.mp4。实际耗时不能预估后写入。
- 优先在 Blender 3D Viewport Camera View 直接播放动画（非最终帧渲染），用 Space 开停、时间轴拖动和镜头关键帧调整。先确认交互质量和实时FPS；无需为每次调整都导出 MP4。
- 用户想要的是跨场景通用能力：自然语言导演意图→语义场景锚点→镜头模板/路径→交互预览→可编辑Rig→Bake→必要时正式渲染。
- Studio11 仅为验证场景，不按单个房间手写固定摄影机技能。真实遮挡/安全路径需要在不同场景中读取几何/代理碰撞信息，而不是记住该房间的坐标。

## 最小可复用机制（先验证，不新建大系统）
1. Scene anchors：为厨房入口、客厅中心、门洞中心、地面及主体建立可命名的 Empty 或从现有代理 Mesh/布局推断锚点。缺失时 Agent 可提出放置2–3个控制点，或由用户在 Blender 快速拖拽。
2. Shot intent：运动术语 (Orbit, Dolly, Truck, Pan/Tilt, Crane, Follow, Walkthrough)，起止实体、主体、速度/时长、视线高度、焦距和安全约束。描述“从厨房到客厅水平视角推进”→ Walkthrough/DollyPath，start=kitchen, end=living_room, portal=doorway, height≈1.6m, level horizon, target=sofa/living room, duration=用户指定或候选6s。
3. Template：优先 AutoCam Curve/Rig/Aim、Add Camera Rigs；必要时 Blender 原生 Camera Follow Path/Track To/Child Of。不重写新的Cinema Rig。模板与场景具体点坐标解耦。
4. Local feasibility：检查 camera path 是否穿越门洞、与墙面或家具 proxy 相交、镜头到障碍物最小距离、主体是否超出画面、画面遮挡比例和镜头速度/加速度。无结构Mesh时仅称“粗安全代理/视觉QA”，不能声明3DGS真实Collider。
5. Iteration：先低成本 viewport 回放，不合适时用户可在Blender移动控制点/目标或给Agent新指令如“镜头再低20cm”“门框不要占画面超过20%”；只改局部Rig，保留原Bake及历史实验。
6. Export：冻结相机轨迹与源工程SHA，Bake为Blender原生关键帧；如需H3视频，EEVEE 16 Render Samples、1920×1080、24fps。每次真实渲染回执记录总耗时、每帧均值，MP4命名/画布标题带renderXX.Xs；编码耗时另记。

## 社区与官方来源（并非已部署新插件）
- Blender 5.3 官方 Camera View/Timeline 和 playback sync 说明：https://docs.blender.org/manual/en/5.3/animation/animation_editors.html
- Blender官方 Add Camera Rigs： https://extensions.blender.org/add-ons/add-camera-rigs/
- 官方 AutoCam Free：https://extensions.blender.org/add-ons/autocam/
- Camera Moves 52 presets：https://tanglement.ai/blender-camera-moves/
- Camera Toolkit Orbit/Follow/Two Target：https://www.strayspark.studio/products/camera-toolkit
- Blender Agent自然语言bpy实践：https://projects.blender.org/Rich-Siomporas/blender-agent
- 需要明确：这些插件/示例尚未证明自动理解任意厨房客厅布局或自动生成无碰撞专业镜头。

## Eric 实际 GUI 试验
- 2026-11-22 22:49 Eric在线；通过 Windows PowerShell Start-Process 实际启动 Blender 5.3 GUI，PID3864窗口标题确认已加载 I:\\BlenderAssets\\Incoming\\WAR116-camera-p0-20261122\\p5-safe-orbit25-20261122\\WAR116_P5_Studio11_AutoCamSafeOrbit25_141f.blend（只读打开、不覆写）。
- 另一个本轮误启动的 Unsaved Blender GUI 已停止，未修改原文件。向GUI发送 Camera View / playback 快捷键时用户桌面仍显示Unity最前，无法确认快捷键在 Blender 生效，实时播放FPS **未验证**。
- 用户可在 Blender 窗口将鼠标移入3D Viewport，NumPad0切 Camera View，再按Space播放，按Space停止；切换Material Preview或Rendered根据高斯是否可见选择，统计实际FPS。不能把之前离线EEVEE每帧成本当实时FPS。

## 下一步推荐最小样本
- 用用户给出的“厨房→客厅水平推进”作为意图模板验收案例；先要求场景里存在 kitchen_start、doorway_center、livingroom_end/sofa_focus 锚点，或让用户手动在Blender拖动3个Empty；Agent创建一条可编辑Bezier路径与Aim，再直接从GUI播放。优先形成最小可重复的 Agent 输入/输出契约，不在当前纯对话里凭空做假场景。
- 检查 live Blender MCP Operator与当前GUI工程绑定后再宣称一键控制成功；当前仅有脚本bpy CLI验证与GUI打开事实。

## 2026-11-23 · 明确修正 P9 验收契约：A 房间到 B 房间

用户强调镜头移动不是固定0.7m的Dolly参数测试。先定义 A房间明确起点、B房间终点、连接门洞与阻挡物，再由摄像机插件生成可编辑动画。P8移动0.688m的相机动画不能替代跨房间穿越。

推荐将能力分为两个职责：
1. 场景导航：从可验证场景Mesh/代理物获取房间与通道拓扑，起点/终点/门洞中心、安全通行宽度、墙和家具的包围盒；对高斯5M点云不能直接假设拥有可靠Mesh碰撞体，必要时先人工给出低模proxy或布置几个Empty。
2. 镜头动画：Agent根据导航点生成有clearance的折线路径，再平滑为贝塞尔曲线；交给AutoCam Camera-to-Curve/Build Rig/Bake或原生Follow Path/Track To。Add Camera Rigs主要是Rig控制，不代替自动路由。AutoCam有手动flythrough/WASD录制作为快速路径草图输入可借鉴。

最小验收测试不再是任意位置之间移动0.7m，而是**起点明确位于A、终点明确位于B、连续经过正确门洞、不穿墙、不贴家具、主体构图合格**。必须先确认目标场景真有A/B两个房间、门洞和可用障碍物代理；没有就报告阻塞，不能造一个虚假的跨房间验证。每个任务输出三个可见控制点（start/portal/end）、可编辑曲线与Baked Camera供 Blender视口直接播放，暂不渲染。

参考官方 https://extensions.blender.org/add-ons/autocam/ 与 https://extensions.blender.org/add-ons/add-camera-rigs/ 。AutoCam负责动画/路径而非碰撞式导航；普通 Blender 5.3 并不默认提供自动求解相机穿越多室内通道的功能。 
