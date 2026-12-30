# WAR-116 · P2/P3 Orbit 路径与注视点独立对照（2026-11-22）

## 环境及不可变输入
- Eric Blender 5.3.0；AutoCam Free 2.1.1，Studio11 5,000,000 Gaussian 点；原始 WAR-105 场景只读。
- 基线 75°: `/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend`，SHA256 `73f98831fd1e6ca3ed22dcbdb7e233841f149ba44b511ff5ffca4db0683a8ee2`（与先前冻结值一致）。
- 原 WAR-116 Canvas: http://canvas.localhost/canvas/agT7vpK6byyrnTd4jI1ps；截至本轮 API 回读 23 节点，**没有连接中的客户端**。当前 Agent 唯一连接为 WAR-113 / U9Eo7EWito0VsM0xKkhBR；为防误写本轮不发布。原画布未修改。

## 视觉诊断
- 从已有 75° 七时点实际对照图审阅：第94帧起白色近景墙显著侵入，118/141帧门洞后退到画面右侧、餐厅主体不再占主导。3DGS PointCloud 无 Mesh collider，因此无法宣称真实墙碰撞已通过。
- 冻结完整相机轨迹量化：frame1 +50.00°，24 +44.59°，48 +30.23°，71 +12.51°，94 −5.36°，118 −19.59°，141 −25.00°；水平视场 78.58°，焦距22mm、半径约2.2、高度1.55。
- P2：保持原目标 (2.60,-1.32,1.47)、焦距/半径，高度不变，弧线修改为 **+50°→+5°（45°）**，141帧/24fps；AutoCam Camera to Curve→Build Rig→Bake 全部实测成功，关键帧位置与 Rig 的5点采样差0，写独立新 .blend，未覆盖75°工程。
- P2视觉结论：frame94/118/141仍有大面积白墙；仅缩短终点不能解决构图。
- P3：在 P2 上让 Aim 在帧1与71保持原目标，到帧141平滑移动到原目标 + (0,+0.65,0)；AutoCam Bake 成功，新工程独立；P3 画面里餐厅构图稍微偏移，但白墙仍占大面积，近景植物更易遮挡。**P2/P3 均不建议直接交付 H3 正式参考**。

## 实际执行与渲染证据
- P2 Blend: `/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/WAR116_P2_Studio11_AutoCamOrbit45_141f.blend`，SHA256 `6d6c42086234958ae3b77f501d5fce06886735766d575cd2b932eb9a5e0a595f`。
- P3 Blend: `/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p3-orbit45-shift-aim-20261122/WAR116_P3_Studio11_AutoCamOrbit45_ShiftAim_141f.blend`，SHA256 `fac52121d91edc310db576ba29af2fcde3b446aa96c6b00392062848f28cb476`。
- 两轮均已实际调用 Windows Blender 5.3.0；EEVEE `scene.eevee.taa_render_samples=16`，1920×1080、24fps、PNG RGBA；时点1/24/48/71/94/118/141，共7/7帧成功；P2 GPU 渲染 **5.574s**，P3 **5.502s**（不含 Blender启动时间）。
- P2日志 `build_orbit45.log` / `render_orbit45.log`，P3 `build_orbit45_shift_aim.log` / `render_orbit45_shift_aim.log`，所有执行脚本在本目录；结构化渲染回执存对应 I: 子目录。
- P2静帧及缩略墙检 `/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/review-7frames-contact.jpg`。
- P2/P3对照（后段帧71/94/118/141）：`/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p3-orbit45-shift-aim-20261122/p2-p3-comparison.jpg`。
- Hive 租约 P2 `5a5cf0dc-8f55-4ac1-b55c-118c9abb665c`、P3 `27058b81-451f-45ea-9e27-f85eb8e2506b`；两轮均在真实 GPU 租约下渲染，完成后释放；最终 occupancy `leases={} / occupied=[]`。未运行 ComfyUI/H3 推理。

## 决策与未证
1. **镜头问题是几何遮挡、机位轨迹及 Aim 共同导致，不能指望更高 samples 修好**。先对场景门洞/墙面建立简单 proxy 或人工安全通道，再做路径优化。
2. Orbit下一候选：限定机位角区间（例如在+20°前结束或提前变换镜头）、并检查门框的屏幕占比，保持完整室内空间；不把单一中心目标当作全部镜头共用。
3. 下阶段做 Dolly、Truck、Pan/Tilt、Crane、Follow 的 Agent 可控/编辑/烘焙测试。已知 AutoCam 和 Add Camera Rigs 基础 Operator 通过，但 live Blender MCP 的真实调用仍**未证**。
4. Canvas 发布阻塞是当前 **Agent连接客户端绑定WAR-113而非WAR-116**，不是服务离线。严禁误写 WAR-113；先由客户端打开 WAR-116 项目并回读确认，再向原画布增量发布。
5. P2/P3 只有七个实际渲染静帧，不是完整视频；闪烁/全片连贯性仍未验证。本轮没有启动新的全片渲染。

## P4 · 专业运镜 CPU 机制套件（Blender 5.3 实测）

- 在 P2 的 Studio11 5M Gaussian 独立工程副本中，使用 Add Camera Rigs 真正创建 **DOLLY** 与 **CRANE**，以及 Blender 原生关键帧 Camera 实现 **Truck、Pull、Pan/Tilt、Follow**。原已验证 AutoCam Orbit；总计覆盖六种不同运动机制与一条 Orbit。
- Add Camera Rigs DOLLY：Rig 根平移，首尾相机位置变化 **0.700** 场景单位；CRANE：正确的 `Crane_Height.scale.y` 与 `Crane_Arm.scale.y`，首尾变化 **0.743** 单位且高度由1.70→2.38。
- 原生 Camera：Truck 横移 **0.700**；Pull 后退 **0.700**；Pan/Tilt **世界坐标位移0**、只改变朝向；Follow 依据目标 Empty 动画，摄像机同步轨迹位移 **0.800** 单位。
- 以上六种全部实际生成并存入 **独立** `/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p4-movement-suite-20261122/WAR116_P4_Studio11_CameraMovementSuite_141f.blend`，SHA256 `10f0aa2b55471fdb2941b38fc4b448178ee24f97c84f2b3a9146a77fbb70f0f4`。对应 `build_motion_suite.py`、`build_motion_suite.log` 与 `suite-report.json`；原 WAR105/116 源工程未修改。
- 再用 Blender 5.3 **--factory-startup 无插件重新打开** P4 .blend，六个相机对象/141帧时间轴和首尾世界坐标均按预期存在，`reopen_motion_suite.py` / `reopen_motion_suite.log`、`reopen-factory.json`，结果 **PASS**。
- 范围限制：P4 为机位 API、关键帧、Rig 保存/重开机制验证，**未**对六种运镜逐个渲染、做遮挡碰撞或现场 Blender MCP Operator 联调。原生 Follow 目前通过脚本为镜头和 Empty 分别写原生关键帧，**不是**可自动实时追踪任意未来目标路径的约束，后续需增补原生 constraint/track bake 测试。

## P5 · 限制室内环绕到安全构图角区间（实测）

- 基线P2 45° (+50→+5)后段有大面积白墙；本轮P5 AutoCam改为25°(+50→+25)，同一Studio11 5M Gaussian目标、半径2.2、高度1.55、22mm焦距，141帧/24fps，实际AutoCam Curve/Rig/Bake成功。
- 真实静帧渲染：EEVEE Render Samples=16、1920×1080，1/24/48/71/94/118/141，7/7 PASS，Blender渲染5.552秒。视觉七时点审阅：原来P2/P3后段白墙吞没餐桌现象明显改善，餐桌与门洞构图相对稳定；**代价是镜头运动幅度仅25°，较克制**。近景仍有花草遮挡，不能据七帧证明完整视频无伪影或几何碰撞安全。
- 独立工程 `/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p5-safe-orbit25-20261122/WAR116_P5_Studio11_AutoCamSafeOrbit25_141f.blend`，SHA256 `350f50c5e921523265c443d69d3185d042e7a724ddf7644ba7c4023b38bc340c`；原始7帧、接触图 `/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p5-safe-orbit25-20261122/p5-7frames-contact.jpg`。脚本 `build_safe_orbit25.py`、`render_safe_orbit25_7frames.py`，两次Blender原始日志，Hive本任务真实gpu:0租约 `2aa500e8-e7fc-47d3-afd4-8198a3ce3406` 已释放且最终 occupancy 空。此为**构图安全候选，不是物理collider验证**。
- 已通过项目+客户端显式路由发布 WAR-116 画布两个稳定ID节点；回读23→28（P2/3/4）→30（P5），详见 `canvas_p234_publish_receipt.json` 与 `canvas_p5_publish_receipt.json`。

## P6 · 真正的原生约束 Follow → Bake（无GPU）

- 在P4独立Studio11工程副本内，创建可动画目标 Empty，再用 Blender 原生 **CHILD_OF + TRACK_TO** 相机约束实现实时跟拍与目标朝向；逐帧采样并复制为独立烘焙相机原生141帧位置/四元数关键帧。
- 实测源Rig vs Bake 最大位置误差 **0.0**；另启动 Blender 5.3 `--factory-startup` 并核实 AutoCam/Add Camera Rigs 均未载入，重开后 **141/141** 帧两相机世界位置误差 **0.0**，可编辑Rig/目标和可无插件消费的Baked Camera同工程共存。
- 独立工程 `/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p6-follow-constraint-20261122/WAR116_P6_Studio11_FollowConstraint_Baked_141f.blend`，SHA256 `a1a090ccacfd5656e34c6bcce903a84a5b3d80041579a53f58010de0c6ecd350`；证据 `build_follow_constraint.py`、`verify_follow_constraint.py`及原始日志、`follow-report.json`、`factory-reopen-report.json`。该项CPU机制测试，没有GPU渲染、没有逐帧构图QA、没有Blender MCP live调用。
- P6 已发布WAR-116原画布，项目+客户端显式路由回读 **31节点**，详见 `canvas_p6_publish_receipt.json`。
- **现存缺口**：3DGS缺少真实墙体/门框Mesh collider；P5 仅从七张图定性构图安全；MCP配置的Blender server状态ready，只代表可用/已握手，不等于 live Operator 在此项目中调用通过。进一步应验证实际Agent→MCP→Blender 调用、建立可计算的门框proxy屏幕占比和几何clearance，然后做P5与其他运动组合的连贯镜头。
