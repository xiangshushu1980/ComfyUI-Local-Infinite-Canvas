# WAR-116 · P7 完整镜头视频审阅（2026-11-22）

## 真实环境与输入
- Eric Windows Blender 5.3.0；Studio11 5M Gaussian；EEVEE 16 render samples、1920×1080、24fps。
- A：P5 AutoCam Orbit +50°→+25°，独立141帧 Bake 工程。
- B：P6 Follow 约束（CHILD_OF+TRACK_TO）机位原先在 z=0.22 指向地面。保留原始失败预检，P7 重新定位为 z=1.62，重新独立 Bake 141帧；帧1/71/141的世界位置为 (4.15,-0.70,1.62)、(4.15,-0.30,1.62)、(4.15,+0.20,1.62)，三帧预检画面显示餐厅。

## 实测渲染、编码与展示
- 两个独立镜头各 141/141 帧全部成功、5.875s；1080p PNG；各自编码1080p H.264 MP4，另输出960×540低码率 Canvas版。
- B Follow Blender全141帧渲染66.457s；A Orbit实际时间按 I盘 orbit/render-receipt.json。
- 四个MP4全部 ffprobe nb_frames=141，时长5.875s；FFmpeg -xerror 全片解码零错误。原版视频大小约8.2MB和9.0MB，Canvas视频约186KB和159KB。
- Eric I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p7-full-video-20261122/orbit/ 和 follow/ 保留原始PNG、1080p MP4、Canvas MP4和render-receipt.json。
- 预检和修复工程在 I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p7-follow-video-20261122/；修复前错误样本不覆盖。
- 相关执行脚本、日志和画布发布回执存 docs/validation/WAR-116/p0-free-camera-20261122/p2-camera-motion-20261122/。

## GPU与Canvas
- Hive eligible且ComfyUI队列清空后，持有独立 gpu:0 lease 410fd2f6-615c-4e47-922b-f1ff5eaca2c9；结束后已释放并回查 leases={}、occupied=[]。
- Canvas Agent显式路由 projectId agT7vpK6byyrnTd4jI1ps / clientId 1MPawSVxMGULy4utUnwhA；视频A、B节点新增到原WAR-116画布，节点数31→32→33，保留旧节点且不触碰WAR-113。
- 视频播放地址：http://canvas.localhost/canvas/agT7vpK6byyrnTd4jI1ps

## 结论与局限
- PASS：可编辑镜头轨迹/约束→原生Bake→完整1080p EEVEE16渲染→完整MP4解码→Canvas发布。
- 重大经验：P6的约束与Bake虽然位置误差为0，实际画面却朝地面；需要视频预检和视觉质量反馈，不能仅凭参数一致性认为镜头正确。
- 未证：墙体/门框实际Mesh collider及避障算法、Blender MCP live Operator实调用、复杂人物跟拍的安全镜头、用于H3的完整视频效果与Gaussian轻微闪烁。
- 不修改WAR-119的暂停决定。后续按用户视觉反馈优先修镜头与碰撞proxy。
