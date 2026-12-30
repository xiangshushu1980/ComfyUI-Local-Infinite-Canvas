# WAR-105 S5｜双人沿石板路行走 + 摄影机跟拍（待人工审批）

日期：2026-11-21；工作机器 Eric。阶段状态：Blender 三档速度预览已经渲染、编码、保存/重开，并在 Canvas Lab 发布；路径、速度、尺度、构图均待用户确认；没有调用 H3。

## 输入与边界

- 原始场景：混元庭院 3DGS，1,801,850 Gaussian。当前无法证明真实米制或商业授权。
- 冻结输入：I:\BlenderAssets\Incoming\WAR105-gaussian-hybrid-yard-20261120\WAR105_S0_projection_selected_proxy.blend。原始 PLY、已完成的 S0/S2/S3/S4 场景和视频不变。
- Blender 5.3.0，原生 EEVEE，高斯背景+两个简单 PBR Mesh 人物；不存在真实骨骼动作、物理地面碰撞、GPU 推理或 H3 输出。
- 本轮是运动与镜头可视化参考，不是生成成片。

## 路径：人工选择 3DGS 可见表面的六个控制点

来自 A 机位原图 960×540 的石板路选点：P0 (580,485)、P1 (575,460)、P2 (605,446)、P3 (610,407)、P4 (613,363)、P5 (630,345)。

对应原始高斯坐标 Blender XYZ（单位 BU）：

| 点 | X | Y | Z |
| --- | ---: | ---: | ---: |
| P0 | -0.824 | 0.677 | -0.720 |
| P1 | -0.972 | 0.782 | -0.663 |
| P2 | -1.009 | 1.071 | -0.678 |
| P3 | -1.298 | 1.374 | -0.610 |
| P4 | -1.790 | 1.862 | -0.564 |
| P5 | -1.789 | 2.113 | -0.396 |

**路径长度约 1.903 BU。** 由人工选石板路的图像像素、最近的可见 Gaussian 前层中心近似反推，不是自动可导航网格或可靠地面。石板高差、脚底漂浮、植被遮挡尚未解决。示意图：S5_route_A_camera_overlay.png。项目旧尺度 0.45 BU/米仅作为未批准视觉候选，不是米制真值。

## 双人 Blocking / 镜头预演

- 先行人物：棕色低模；跟随人物：青绿色低模。
- 两人沿同一条空间折线，前后路径间距约 0.45 BU，后方人物轻微侧移 0.19 BU 以便从后方摄影机看到两人；这并不保证始终踩在石板上。
- 角色高度约 0.7785 BU（基于尚未确认的 1.73m × 0.45 BU/m），带简易摆腿/摆臂关键帧；不是专业骨骼动画或准确步态。
- 摄影机 36mm，位置由 (1.88,-1.82,1.56) 推进至 (1.43,-1.38,1.51)，Look-at 动态随两个角色中间位置移动。
- 白色天空/高斯空洞通过较低观察方向和收紧构图部分规避；没有进行生成式去噪或精确深度重建。

## 三档速度选项（尚未批准）

| 档位 | BU/秒 | 6秒移动 BU | 若以后暂按 0.45 BU/m 的条件性 m/s |
| --- | ---: | ---: | ---: |
| A 慢 | 0.16 | 0.96 | 0.356 |
| B 中 | 0.20 | 1.20 | 0.444 |
| C 快 | 0.24 | 1.44 | 0.533 |

不可把条件性 m/s 当成实测物理速度，也不能在未审批前冻结为生产 Actor Blocking。

## 实验真实输出和可复现证据

- 脚本 preview_dual_walk.py 支持 preflight（每档首中尾共 9 张 960×540）以及 previews（每档 6s 24fps 144 帧 640×360 PNG）。
- 第一版两人物从后方严重重叠，失败输出保留在 draft_v0_overlapping_people/；改为 0.45 BU 前后间距及 0.19 BU 侧向错位后重新测试。
- 修正后预检 9/9 张成功，比较图 S5_speed_preflight_contact_v1.jpg。
- 三档完整动画共 432/432 帧 Blender EEVEE PNG 渲染成功，原始证据在 I:\BlenderAssets\Incoming\WAR105-s5-walk-follow-20261121\ 下 slow/、normal/、brisk/ 子目录。
- 每档保存可编辑 Blender .blend、frames/ 共 144 张 PNG、完整 6s H.264 MP4；ffprobe 确认每档 144 帧 24fps 6.000 秒、640×360。手机/画布播放预览 S5_<speed>_canvas_6s_640x360.mp4 另存当前目录。
- 三套 Blender 工程在新的 Blender 5.3 进程中独立重开 3/3 PASS，检查各 1 个 POINTCLOUD、12 人物 Mesh、两个动画 Root 和一个动画 Camera、时间线 24fps 144f。详见 reopen_audit.json。
- 复现与量化：preflight.log、preflight_v1.log、previews_render.log、preflight_report.json、previews_report.json、postprocess.log、preview_manifest.json。
- 未启动 H3、ComfyUI 或额外模型权重，不改项目生产代码。

## Canvas Lab 发布和下一步

当前已连接的「无限画布 3」，项目 coD6mFizSohl4Bl0sx_mm，使用正式 Canvas Agent API 发布：
- 路线 P0→P5 标注图、三档速度的首中尾比较板。
- 三个可播放 6 秒视频（慢、中、快），各一张首中尾拼图。
- 标题与参数确认说明 Markdown。
- API 回读：**68→78 节点；60→69 连线**，只添加独立 S5 区，没有覆盖 S4 和此前证据。保存发布脚本 publish_canvas.py、canvas_intent.json、canvas_receipt.json。

待用户审批：路径是否合理、速度选 A/B/C、是否需要更大前后间距/人物侧偏、机位是否需要更近以及白区是否可接受。

**审阅前不提交 H3。** 审阅后才将选定 Blender 动画升级为正式参考包，并核查 H3 目前实际支持的输入形式（不能把 Blender MP4 能播放直接当成 H3 能接收视频控制）；涉及付费推理和 ComfyUI GPU 时仍按 Hive Resource 及专门授权执行。
