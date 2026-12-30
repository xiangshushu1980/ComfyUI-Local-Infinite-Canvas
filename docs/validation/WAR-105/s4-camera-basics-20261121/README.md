# WAR-105 · S4｜四条基础 3DGS 镜头动画

日期：2026-11-21，设备 Eric。状态：**四条均已实际渲染、MP4 转码、重新打开 Blender 工程和发布画布完成；人工镜头质量 Review 尚未完成。**

## 输入与范围

- 唯一 3DGS 输入来自 S0 已冻结原生 Blender 场景：I:\BlenderAssets\Incoming\WAR105-gaussian-hybrid-yard-20261120\WAR105_S0_projection_selected_proxy.blend，内含 1,801,850 个 Gaussian。
- 采用独立 Blender 5.3 便携版；没有修改默认 Blender MCP 5.2.3、已有 S0/S2/S3 场景或 S2 7 秒视频。
- 输入原始高斯坐标、尺度、机位均未重标定；标准人物和地面代理只隐藏于 clean plate 渲染，并未从来源文件删除。
- 本轮只有真实 Blender EEVEE 渲染，未调用 Qwen/DA3/H3/ComfyUI 推理、付费 API 或额外下载资源。
- 所有新产物都位于 I:\BlenderAssets\Incoming\WAR105-s4-camera-basics-20261121\。研究脚本、元数据、预览和发布回执位于 Eric 本 README 所在文件夹。

## 参数与动作

四条都为 **6.000 秒 / 144 帧 / 24 fps / 960×540 / 28 mm 透视镜头**，独立 Blender 工程、真实 Camera+Look-at 编辑关键帧（frame 1/72/144）、每帧 XYZ/Quaternion/Look-at JSON。单位是原场景 Blender Unit，不是已确认米制。

| Shot | 动作 | 相机 XYZ 从第1到第144帧 | Blender EEVEE 144帧耗时 |
| --- | --- | --- | ---: |
| A_push | 推 Dolly In | (2.05,-2.05,1.72) → (1.25,-1.73,1.62) | 45.978 秒 |
| B_pull | 拉 Dolly Out | A 推的完整反向路线 | 50.233 秒 |
| C_pan | 摇 Pan | 固定 (2,-2,1.65)，Look-at 横向移动 | 52.301 秒 |
| D_truck | 移 Truck | (1.78,-2.30,1.65) → (2.22,-1.70,1.65) | 54.609 秒 |

- 预检每条的首/中/尾帧：12/12 PASS，见 s4_preflight_contact.jpg、preflight_report.json。
- 完整 Blender 动画：4 × 144 = **576/576 原始 PNG 成功**，合计约 **203.687 秒**（仅 Blender 脚本墙钟，不包含设计工作）。完整日志 full_render.log、计量 full_report.json。
- ffmpeg 原始 H.264 MP4 经过 ffprobe 核验：每条 24fps、144帧、**6.000s**、960×540；压缩预览是 800×450，来源文件始终保留。编码、逐帧变化统计、哈希和 filmstrip 花费约 **53.768 秒**，见 postprocess_manifest.json 与 postprocess.log。
- Blender 单独新进程重开验收：**4/4 PASS**，每个场景仍含 1 个 POINTCLOUD / 1801850 个 Gaussian、24fps/144帧时间线、完整相机动画 Action；证据 reopen_audit.json。
- 单镜头原始视频：I盘上述目录下的 A_push/A_push_6s_original_960x540.mp4 等 4 个。各镜头 PNG 144 张位于相应 frames/ 子目录；独立可编辑场景为 A_push/A_push_gaussian_camera_6s.blend 等。
- 4 组每帧相机变换在本目录 A_push_trajectory.json 等，附完整证据哈希在 postprocess_manifest.json。
- 4 个 Canvas MP4 预览为 A_push_canvas_800x450.mp4 等；4 张首中尾对照是 A_push_filmstrip.jpg 等。预览不取代原始 960×540 视频、PNG 及 Blend 工程。

## Canvas Lab 真实展示结果

通过正式 Canvas Agent /api/tools，在已连接的「无限画布 3」项目 coD6mFizSohl4Bl0sx_mm 右侧 X≈59000 位置，添加 4 个可播放视频节点、4 张首中尾拼图、2 个 Markdown 说明节点，共新增 10 节点、9 连线。API 读回验证 **58→68 节点、51→60 连线**，没有修改旧节点。已定位视口到 S4 独立实验区，见 canvas_intent.json / canvas_receipt.json 和发布脚本 publish_canvas.py。

## 判断、局限、下阶段

- 基础验证 PASS：可用 Blender 原生 Gaussian 作为摄影机动画场景；推、拉、摇、移四种运镜都确实产生逐帧不同的图像和可编辑运动轨迹。
- 推拉适合作同轨正反对照；摇镜头无平移视差；横移用于审阅植物、桥和围墙前后景遮挡。**预检未见需要取消的镜头**，但不代表人工最终质量评审已经通过。
- 白天空、屋檐缺失/浮点仍来自高斯本身；绝对米制、真实人物碰撞/阴影、商业授权和 H3 是否遵循真实相机轨迹均未通过本次证明。
- 下一步由用户在画布上观看四条视频后决定哪些镜头风格更适合视频生成；随后再设计 H3 的帧/镜头运动参考输入与空间一致性实验。当前不启动 H3。
- 用户此前确定的尺度流程（初估、多档、人工确认）继续保留；未来可加入不同身高身材标准人、小车、小狗、动物及常见物体作为视觉参照资产库，**当前暂缓实现**。
- 所有 S4 I 盘原始文件约 998MB（包含 576 PNG、4 个约89MB Blend、视频等），不可擅自清理。原始 SHA 记录于 manifest。
