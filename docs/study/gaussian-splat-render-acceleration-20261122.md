# 3D Gaussian Splatting 专用快速渲染研究｜Blender 镜头复用与视频导出（2026-11-22）

> Linear任务：[WAR-119](https://linear.app/xiangshushu/issue/WAR-119)；关联WAR-116、WAR-105。
> **最新结论（§10，实际H3参考视频目标）**：必须把 **Gaussian背景 + 动态彩色代理Mesh + 道具 + 烘焙摄影机** 在一个场景中输出最终视频。优先测 Blender原生EEVEE 64/32/16采样和GS/LOD；若仍慢，再对照Unity6 URP + GaussianSplatRenderer的一次统一渲染。gsplat/HiGS/SplatTransform纯GS渲染器不再作为当前主线首选，除非能解决代理混合/深度。本文研究未运行GPU或部署插件，所有加速倍率待测。


> 研究阶段：文献/官方文档 + Eric 只读资产/相机接口核查 **完成**；尚未安装 SplatTransform / SuperSplat，也没有运行新的 GPU 渲染、压缩、裁剪、服务器或新 Canvas 操作。对应现有 WAR-116 摄影机测试的性能延伸；单独研究对象是 **3DGS 渲染后端**，不是重新设计摄影机 Rig。

## 1. 目标、验收和问题边界

Canvas Lab 目标：继续在 Blender 5.3 用 AutoCam/Add Camera Rigs 设计、烘焙电影镜头，但加速 5M Gaussian 场景（Studio11）→ 稳定 24fps 视频帧→H3 Video1 输入的生产链。评估专用 Splat 渲染器能否比 Blender EEVEE 明显更快、更贴近原始 Splat 画面，同时避免复制重写 Blender 相机和自研 GPU 光栅器。

分离三项指标：**总端到端耗时**（输入解码/加载+坐标轨迹+渲染+无损帧保存+视频编码）、**steady-state 每帧**（10帧71–80中含首次/不含首次分别看）、**视觉与几何一致性**（图像构图、大小、FOV、位置、明暗、闪烁和近景高斯瑕疵）。外部渲染器实时 FPS 不等于最终文件导出 FPS。

## 2. Eric 现场事实——现有高斯文件简单，适合快速 PoC

- 系统：Eric Windows Blender **5.3.0**；GPU **RTX4090 24GiB**；Web 画布三项基础服务与 GPU 推理授权仍按 Hive 独立管理；本轮未检查/申请 GPU 租约（纯研究）。
- 原始可复用资产：**`I:/Splat/Studio 11.zip`**，280,000,893 bytes；ZIP 原样包含 `scene.ply`（280,000,363 bytes）与 `license.txt`；作者 Goce Milanoski，来源 https://superspl.at/scene/c37cb759 ，**CC BY 4.0，署名必须保留**。
- 原 PLY header 本轮只读确认：`binary_little_endian`、**5,000,000 vertices**；属性只含 XYZ、quaternion rot_0..3、scale_0..2、opacity、`f_dc_0..2`，**无 `f_rest` / 高阶 SH**。5M×14 float≈280MB 与源大小一致。因此优先直接输入原始 PLY，不必为完整 SH 编解码或神经网络运行付费。
- Blender 现用副本（原 SHA 不变）：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend`；SHA256 `73f98831fd1e6ca3ed22dcbdb7e233841f149ba44b511ff5ffca4db0683a8ee2`。原生 `POINTCLOUD` / type `GAUSSIAN_SPLAT` / **5M points**；属性 `position/radiance:base/scale/rotation`；**没有 Geometry Nodes 修改器**，材料为 `Gaussian_Radiance_Emission`（Emission + Attribute），没有自定义加速器。
- 相机 `AutoCam_Rig01_Camera_Baked`，镜头原始 141帧/24fps，22mm，渲染测过960×540及1920×1080；`scene.eevee.taa_render_samples=64`，无 Compositor 节点；Blender V5.3用户偏好 Vulkan，Cycles默认4096 samples+CPU（但实测Cycles32+GPU来自局部覆盖）。
- 原源 `Studio11_Gaussian_5M` 对象具有 **X=-90°** 旋转，物体矩阵 `[[1,0,0],[0,0,1],[0,-1,0]]`（近似）；原始 PLY 坐标与 Blender 世界坐标不能直接互用。
- Eric 已有 Node **v24.18.0**、npm **11.16.0**，满足官方 SplatTransform Node22+ 要求；`splat-transform` 命令及 PlayCanvas相关npm全局包**尚未安装**，Python本机基础环境也未安装 `gsplat/torch`；不能写成已实际运行。

## 3. 可信的既有性能基线

| 真实 Eric 场景 | 像素/设置 | 已测范围 | Blender渲染内部总耗时 | 平均帧 |
| --- | --- | --- | ---: | ---: |
| EEVEE 全动画 | 960×540 | 141帧 | 74.18s | 0.5261s |
| EEVEE 同条件短连续 | 960×540 | 71–80 共10帧 | 6.114s | 0.6114s |
| **EEVEE 同条件短连续** | **1920×1080** | **71–80 共10帧** | **9.795s** | **0.9795s** |
| Cycles OptiX，32samples+Denoise | 960×540 | 71–80 共10帧 | 26.319s（清内存后） | 2.6319s |

上述是各轮真实日志数据，**只有同条件 EEVEE 540p/1080p 的71–80帧适合作为严格分辨率 A/B**；全动画加上初始化、写PNG等成本不可直接与交互式 viewer 的 GPU draw time 对比。以1080p为当前目标，固定 **0.9795s/frame** 为先验基线，但未来应在相同10帧同步复测，排除运行背景负载/缓存变化。

## 4. 官方/源码研究——为什么有加速空间

### A. Blender 5.3 原生 EEVEE 路线（改动最小，优先低风险）

- Blender 5.3 首次原生集成3DGS/PLY/PointCloud/Workbench/EEVEE/Cycles。Blender 开发者公开指出 EEVEE 仍有不必要的 **遮挡后 Splat overdraw**，GPU culling未来仍待优化；不会因为RTX4090显存从占用3GB减到1GB就自然提速。官方：https://code.blender.org/2026/10/splatting-the-gaussians-into-blender/ 、https://developer.blender.org/docs/release_notes/5.3/rendering/
- Eric本场景 `taa_render_samples=64`，EEVEE 使用采样抗锯齿/dithered透明度，降低样本数可能减少渲染时间，**但会增加噪声/透明闪烁风险**。可优先对**临时副本**只改64→32→16采样，比较完整运动小段质量和耗时；不凭猜测给倍数。官方：https://docs.blender.org/manual/ja/5.3/render/eevee/render_settings/sampling.html
- 利用 Blender Geometry Nodes `Delete Geometry`/简化可降低 5M 点，当前资产没有Modifier。若 5M→2.5M→1M，只能作为**输出代理/LOD副本**；细枝、门框和近景桌椅可能丢细节，压缩/删除不等于修补 Gaussian 本身。Blender 5.3 属性操作需保留 rotation/scale/radiance，不能普通Mesh简化或直接 Apply Transform 破坏Splat属性。
- 另测 PNG（RGBA 8-bit压缩）/WebP/MP4编码的CPU与磁盘成本，并分开记录 GPU render/CPU encoder/总耗时；`scene.eevee.taa_render_samples` 降低和减少点数是否收益要通过AB验证。
- Blender官方还声明导入自 sRGB 训练场景与 EEVEE/Cycles 线性空间混合可能存在低不透明度/高radiance颜色偏差；换引擎不必然像素一致，可能在视觉上更贴近原始SuperSplat：https://www.blender.org/download/releases/5-3/

### B. 现成 Splat 专用 GPU 路线：**PlayCanvas SplatTransform CLI（优先首测）**

- 现成**MIT开源**、Node22+ CLI，支持原生 `scene.ply`、`--camera-track` JSON逐帧摄影机、`--frames`局部范围、`--resolution 1920x1080`、WebGPU（Vulkan 或 Windows D3D12）→ **无损 WebP 序列**，无需从屏幕录制或重写Rasterizer。
- 官方明确 camera-track JSON 格式 `{ "frameRate":24, "frames":[{"position":[x,y,z],"target":[x,y,z],"up":[x,y,z],"fov":...}] }`，实际目标是 **vertical FoV degrees**；支持透明背景及无默认运动模糊，画面可交FFmpeg生成MP4。原始API文档：https://developer.playcanvas.com/user-manual/splat-transform/image-rendering/ 、https://developer.playcanvas.com/user-manual/splat-transform/cli-reference/
- GPU image rendering 需要WebGPU、可以用 `--list-gpus` 明确4090与 `--gpu-backend vulkan`（官方提到Windows D3D12有潜在Dawn bug），不可直接假设WSL可发现GPU；P0只在安装后正式验证。
- 可选 `--decimate` / `--decimate-adaptive`、`--stats`（含 fillRatio/overdraw）做预处理；可转SOG、建立多级LOD。官方：https://developer.playcanvas.com/user-manual/splat-transform/ 。**注意官方 decimate 建议输出PLY，次轮再转SOG；先保留5M原质量基线。**
- 与原生Blender分离的约束：SplatTransform仅渲染Gaussian；非Splat角色/道具/灯光、相机遮挡与接触、Blender compositor/物理反射不会自动进入同一画面。近期纯场景→H3参考视频适合；复杂人和道具需要后续分层/深度代理或回退Blender完整渲染。

### C. SuperSplat Editor / Viewer / PlayCanvas WebGPU（易用备选，未来Canvas预览）

- PlayCanvas Engine WebGPU compute对不可见splats做 culling、对剩余点 GPU投影与radix sort，再交fragment渲染；具有流式SOG与动态LOD预算。官方对其他场景的WebGPU帧率结果很高，但与我们的RTX4090、5M室内、WebP无损导出、Blender画质**不是同条件**，不能把演示FPS当Eric的实测产能。
- **SuperSplat Editor** 官方当前支持本机、离线渲染 **24fps / 1920×1080 / MP4/H.264** 及Timeline摄影机动画（还有1440p/4K/8K等），可作为不写脚本时的人工可视化参考；未来与 Canvas Agent 接入时优先WebGPU viewer而非Blender背景界面渲染。官方：https://developer.playcanvas.com/user-manual/supersplat/editor/rendering/
- Viewer提供 `captureFrame` 和播放Seek接口，适合Canvas实时预览，但浏览器实际编码性能/时间步一致性仍需另证。PlayCanvas官网：https://github.com/playcanvas/supersplat-viewer 、https://developer.playcanvas.com/user-manual/supersplat/viewer/
- SOG Streamed LOD 与动态 splatBudget（默认1M）提升帧率可能牺牲细节与产生LOD跳变/视频闪烁；**离线镜头基线先锁全量5M**，然后再研究可复现固定/适应性细节层级。PlayCanvas性能建议：https://developer.playcanvas.com/user-manual/gaussian-splatting/building/performance/
- 参考外部WebGPU基准的几十到数百FPS只可证明**可能性**，不可给Eric承诺“100倍”，尤其必须计入启动/读原始280MB/帧复制/编码和相机精确匹配。

### D. gsplat CUDA/PyTorch 后端（更强可编程性，当前非首选）

- https://docs.gsplat.studio/main/ ：CUDA 3DGS rasterizer，支持 batch camera/depth/RGB，灵活但需安装torch、gsplat/编译兼容与内存管理；与目前Eric Node24+无Python AI渲染依赖相比成本更大。保留为CLI无法满足复杂离线合成/深度图输出时的P2。

## 5. 最大的实际接口风险：AutoCam/Blender世界坐标与镜头的精确映射

**Eric只读真实对象**：`Studio11_Gaussian_5M.matrix_world` 约等于 X轴-90°变换，位置=(0,0,0)，缩放1。不要只复制Blender的 `camera.matrix_world.translation` 作为原生PLY相机位置：

1. 每个帧 `Pw` 是Blender相机世界位置，先 `Pc=M_splat^{-1} @ Pw` 转到原始PLY空间。
2. `forward_world = R_camera@(0,0,-1)`，`up_world=R_camera@(0,1,0)`。把这两个**方向向量**通过 `M_splat^{-1}` 的3×3旋转（不含平移）转入PLY空间，并归一化；`target=Pc+forward_original*1` 即可编码视向（如焦点固定，则可用真正LookAt，但须确保与烘焙相机精确一致）。
3. **Vertical FOV陷阱（已现场查实）**：镜头22mm，`camera.data.angle_x=78.5788°`、`camera.data.angle_y=57.2209°`，但 **`camera.data.view_frame(scene=scene)` 实际16:9视锥垂直FOV为 49.42635°**（水平78.5788°）。Blender `sensor_fit='AUTO'` 的 `angle_y` 属性不是当前图像的有效垂直FOV。直接传57.22°到 SplatTransform 会造成明显“画面变小”误差。正确公式来自view_frame的局部角点：`2*atan(max(abs(y/z)))`，建议每帧/每镜以此作为最终定值，使用完整有效投影内参而不是猜。
4. 源轨迹已存在于Eric `docs/validation/WAR-116/p0-free-camera-20261122/studio11_orbit75_141f_camera.json`；包含141帧完整世界坐标、四元数和焦距/FOV_X。可用一次只读Blender后台计算导出正确外部 `camera-track.json`，不修改原文件。检查单帧71先对齐，再做帧71–80。
5. **帧索引对齐**：Blender帧号1..141，SplatTransform自定义track的数组和输出帧索引按0..140计数；相同物理机位的 Blender **71–80** 对应外部track的 **70–79**，不可off-by-one。
6. 像素验收必须固定1920×1080与540p、FOV、same scene position、原始PLY、目标、画面方向；颜色容许因alpha blend/sRGB与线性空间差异，**不能把逐像素完全一致作为硬门槛**，但要排除镜头偏移/几何失真/丢家具/明显新增白斑或闪烁。
7. 重要限制：PlayCanvas纯GS背景与Blender Mesh/角色的深度互遮挡尚无完整协议；只有在加入3D角色时才研究depth pass/proxy遮挡与分层合成。当前PoC必须先做纯高斯背景，不为后续全自动影视系统过早开发复杂融合。

## 6. 下一轮最小实验设计（尚未授权部署/生成）

P0-A **低风险Blender内优化**（与专用渲染并行比较即可）：在完全独立只读原场景副本运行相同场景相同连续71–80帧，EEVEE 1080p `taa_render_samples 64→32→16`（绝不修改/保存原.blend），对渲染总耗时、首帧时间、连续闪烁/颗粒和3DGS细枝丢失做A/B。可以进一步评估RGB/PNG压缩或无损视频编码，将GPU时间和输出文件保存时间分离。

P0-B **SplatTransform CLI 专用渲染**（最高优先）：
- 检查 Node24 与Win/WebGPU Vulkan设备可用，必要时只在独立实验目录安装MIT开源工具，保留包版本、SHA，按Hive申请GPU租约。先完成一个读取原始PLY/5M/SH0的`--info/--stats`，不复制改写源数据。
- 根据Blender已烘焙141帧相机生成外部PLY坐标系的`camera-track.json`、vertical fov49.42635°、24fps；先渲染原帧71与Blender原始1080p第71帧对照，再渲染**严格相同帧71–80**（10帧）。
- 冻结输入源PLY SHA、完整相机轨迹SHA、WebGPU后端/4090、输出分辨率、WebP lossless参数、启用点数、相机画面与初次加载/每帧渲染/编码分别耗时。对比Blender 1080p EEVEE 9.795s/10帧（0.9795s/frame），用实际端到端和steady-state的每帧速度报告提速倍数，**不预估具体数字**。
- 验收：姿态/FOV/画面方向对齐；10个frame内容完整且不是黑片；不明显增添高斯白斑、缺物、严重透明度错误；连续帧无不可接受的跳变与闪烁；纯场景下一批帧生成目标若能超过**3×端到端吞吐**且质量可接受，则值得考虑主线换后端。3×是业务评估门槛，非已证提速事实。若仅GPU FPS快而文件输出慢，应分别优化WebP压缩 effort、离线视频编码。
- 完成原样5M后，才试 `--decimate` 2.5M或1M、adaptive/LOD 的性能质量曲线；每组独立输出，不改源PLY。
P1 后续：对叠加人物/镜头遮挡进行 Blender合成与3DGS外部背景混合的成本评估，并基于实际结果决定是否只采用“背景快速Splat + 前景Blender”的双轨流水线，是否向Canvas UI集成 WebGPU 实时 viewer。

## 7. 当前技术判断与停止条件

**推荐**：短期保留Blender5.3/AutoCam摄影机与EEVEE作为稳定兜底；**第一优先研究/试验SplatTransform原生GPU CLI**，其次尝试当前EEVEE样本数降低；不自己实现新的GPU renderer，不为纯GS场景引入PyTorch复杂依赖。先看是否明显加速，再判断是否加到Canvas Agent以及混合场景。

任何新的插件npm安装、GPU执行、原始PLY简化、修改生产.blend或发布新Canvas，不从“先研究”推定授权；实际操作前遵守用户指定的范围/Hive资源规则。**本轮没有做这些事**。Eric共享仓库当前位于 `war-35-schema-freeze-review-20261114` 且有别的任务未提交改动；本研究Markdown写后须回读校验，不擅自更换分支/混入Git提交。

## 8. 主要官方与现场依据

- Blender开发者： https://code.blender.org/2026/10/splatting-the-gaussians-into-blender/
- Blender 5.3原生Splat与色彩/已知限制：https://developer.blender.org/docs/release_notes/5.3/rendering/
- Blender 5.3 TAA Sampling：https://docs.blender.org/manual/ja/5.3/render/eevee/render_settings/sampling.html
- PlayCanvas SplatTransform CLI相机轨迹/离线WebGPU：https://developer.playcanvas.com/user-manual/splat-transform/image-rendering/ 与 https://developer.playcanvas.com/user-manual/splat-transform/cli-reference/
- PlayCanvas工具、简化/统计：https://developer.playcanvas.com/user-manual/splat-transform/
- PlayCanvas WebGPU与LOD：https://blog.playcanvas.com/new-in-supersplat-webgpu-and-streaming-bring-huge-performance-wins/ 与 https://developer.playcanvas.com/user-manual/gaussian-splatting/building/performance/
- PlayCanvas SuperSplat本地视频：https://developer.playcanvas.com/user-manual/supersplat/editor/rendering/
- gsplat CUDA：https://docs.gsplat.studio/main/
- Eric权威实测原始证据：https://linear.app/xiangshushu/issue/WAR-116 、`docs/validation/WAR-116/p0-free-camera-20261122/render-v5-eevee1080p/README.md`、`render-v4-cycles32-after-memory-clean/README.md`，Studio11 ZIP的 `license.txt` 与 `scene.ply` PLY header、Blender 5.3只读PointCloud和camera API现场回读。


## 9. 2026-11-22 补充研究：Nerfstudio gsplat / CUDA / HiGS（WAR-119）

### 9.1 必须区分 Blender 的“gsplats”与 Nerfstudio `gsplat`

- **Blender 5.3 gsplats** 是原生的几何数据/渲染功能：EEVEE 采用 Blender 自己的基于GPU的随机透明度绘制路线，Cycles 采用自己的高斯射线求交与路径追踪实现。Blender 5.3能显示/渲染 Splat，不意味着它用 Nerfstudio `gsplat` 作为内核。Cycles 能让高斯资产参与其他Mesh的光照、间接光、反射等，但高斯场景源本身的颜色通常已经“烘焙”了照明，色彩和伪影可能不同。
- **Nerfstudio `gsplat`**：独立的 **Apache-2.0** 开源 CUDA/PyTorch 高斯光栅化库，核心调用 `gsplat.rasterization(...)`，接收 means/quats/scales/opacities/colors/viewmats/Ks，GPU输出RGB、Alpha、深度等张量。**不是 Blender EEVEE/Cycles 的开关、补丁或自动加速插件**；用它渲染的做法是“Blender继续生成/烘焙摄影机，独立CUDA后端出图，必要时再分层合成”。Blender的官方集成不等于这个nerfstudio库。
- **SplatForge** 是一个已存在的 Blender Splat插件（基于GLSL/OpenGL/Vulkan）；其文档称可和EEVEE/Cycles搭配，但**F12原生Blender渲染管线不直接调用SplatForge的光栅器**，而是先输出Blender渲染的色彩/Z Pass，再用插件独立渲染Splat并合成。这不是 Nerfstudio `gsplat`，亦非原生Cycles/EEVEE的性能加速器。其在 Blender 5.3 的兼容性、可否优于现有内置原生GS、Agent自动化便利性均未实测，不优先购买/安装。

官方依据：
- Blender开发者：https://code.blender.org/2026/10/splatting-the-gaussians-into-blender/
- Blender EEVEE splat实现PR：https://projects.blender.org/blender/blender/pulls/163367
- Blender Cycles splat实现PR：https://projects.blender.org/blender/blender/pulls/163103
- gsplat源码与许可：https://github.com/nerfstudio-project/gsplat
- gsplat API：https://docs.gsplat.studio/main/apis/rasterization.html
- SplatForge限制：https://github.com/metropolik/splat_forge_doc

### 9.2 重点新发现：gsplat HiGS推理专用分支

- 截至2026-11的 gsplat main 官方README，已包含实验性的 **HiGS（Hierarchically Tiled Gaussian Splatting）** inference-only 路径，位于 `gsplat.experimental`；使用 `GaussianInferenceScene`（QSO场景压缩/半精度packing）与 `GaussianInferenceRenderer` / `render_scene` 等进行预训练模型的GPU低延迟推理。**不提供训练梯度，不能当训练加速评价**，也不可宣称直接给Blender提速。
- NVIDIA 2026 HiGS论文在自己的不同场景与 GPU 上报告：相对普通 gsplat 1080p **约3.58倍**、4K **约4.42倍**（前向GPU渲染），相对更快的其他光栅器约1.8–2.2倍，论文还展示5M–75M高斯场景扩展性。重要：其公开演示使用 **NVIDIA RTX PRO 6000 Blackwell**；这些**不是Eric RTX4090、真实Studio11、视频文件输出/端到端性能**，不应把倍率直接乘到上次Blender0.98秒/帧上。FPS论文可能只报告GPU核心render，不含PLY读取、camera轨迹解码、CPU/GPU回传、WebP/PNG保存/MP4编码。
- gsplat官方提供可运行的 **HiGS vs标准gsplat基准**：`examples/benchmarks/gaussian_render_inference_scene/gaussian_render_inference_scene_bench.py`，支持 `--ply-path` 读取训练完成的真实Gaussian PLY、`--width 1920 --height 1080`、`--reference-tile-size 16`对比、`--save-image`输出画面；基准利用 **CUDA Events** 统计GPU核心延迟并可计算PSNR/LPIPS。默认是围绕测试相机转圈，**不是现成的Blender摄影机轨迹导出工具**；与AutoCam对齐还需极薄的Camera轨迹适配。
- 实用顺序：**gsplat标准CUDA作为基线 + HiGS inference-only作为有潜力的快速方案**，比较相同5M源PLY、相同机位的每帧实测；保留SplatTransform WebGPU为较易部署的独立CLI候选。不以论文数据断言gsplat一定比SplatTransform/PlayCanvas快。

官方依据：
- https://github.com/nerfstudio-project/gsplat#inference-rendering
- https://github.com/nerfstudio-project/gsplat/blob/main/examples/benchmarks/gaussian_render_inference_scene/README.md
- https://research.nvidia.com/labs/sil/projects/higs/

### 9.3 Eric 环境适配与安装风险（本轮仅只读，未安装）

- 2026-11-22 Eric 当前 `/home/sean/projects/ComfyUI/venv/bin/python` 是 **Python 3.13.13**；importlib.metadata报告 **torch 2.13.0**、torchvision 0.28.0、triton 3.7.1、numpy 2.4.6；**gsplat、ninja均未安装**。WSL `nvcc` 命令及 `/usr/local,/opt` 浅目录扫描均未发现 CUDA 编译器。
- 官方 gsplat：先需PyTorch，pip一般在首次执行CUDA JIT，源码安装需要编译CUDA extension，也有**指定torch/CUDA/Python组合**的预编译wheel。RTX4090是CUDA compute **sm_89**；需核实某一具体gsplat commit/release的HiGS `BUILD_EXPERIMENTAL` 设置、PyTorch2.13/Python3.13/CUDA版本与预编译wheel可用性。不允许“已经有torch”就推断可以直接 `pip install gsplat`后正常执行HiGS。
- **不得为本任务修改ComfyUI venv、PyTorch、CUDA Toolkit或ComfyUI共享服务**；以后如获用户许可安装，优先独立WAR119虚拟环境、锁定gsplat revision/torch/CUDA对应版本和依赖SHA，按Hive取得GPU租约。先做只读验证/必要包下载，不调用昂贵生成或训练。

### 9.4 电影镜头可重复对齐关键接口

- 同样使用 Studio11 原始 `scene.ply`：N=5M，仅 `f_dc_0..2`，无高阶SH。PLy中 `scale_i` 为对数尺度需要 `exp`、`opacity` 为logit需要 `sigmoid`，`rot_0..3` 为**wxyz**四元数；颜色在SH0表示下需要按照SH0常数还原颜色（并检验与官方 `load_ply_to_splats` 导入一致），不能把PLY字段当最终RGB/Alpha直接使用。优先复用gsplat官方已有PLY loader，不自写第二套格式。
- `gsplat.rasterization` 需要 **world-to-camera viewmats** 和像素尺度的 **3×3 camera intrinsic Ks**，不是直接接收Blender的相机 `matrix_world`。原PLY空间与Blender世界仍有源Splat对象X=-90°。Blender相机局部朝前为-Z，gsplat/3DGS视觉的像素相机通常使用Z朝前、Y向下约定；必须显式转换坐标基并用单帧图像识别轴颠倒/错位。
- 更可靠的相机校正：Blender `camera.data.view_frame(scene=scene)` 真正垂直FOV约 **49.42635°**（22mm、1080p16:9），有效 `fx≈fy≈1173.33` pixel for 1920×1080，主点 `cx=960,cy=540`（以视锥、Blender实际camera shift/pixel aspect为准，**数值仅该场景默认传感器和无Shift假设下可用**）。先以同一真实Frame71对照构图、比例、方向、裁剪，再对齐Frames71–80的时间/帧号。
- 对5M高斯先以全量、`radius_clip=0`、不改变alpha或颜色做**保真基线**；若为速度启用radius_clip、半精度/HiGS packing、point pruning或alpha近似，必须分别提供画质与帧间稳定性证据。gsplat还支持 `render_mode='RGB+ED'` 等深度输出，未来可用于Blender角色遮挡合成，但原 Gaussian 的期望深度不是精确Mesh遮挡表面。

### 9.5 建议更新的实验优先级（等待授权，不执行GPU）

| 顺序 | 候选 | 作用 | 当前证据边界 |
| --- | --- | --- | --- |
| 0 | 已通过的Blender EEVEE 1080p | 当前可用生产兜底 | 10帧71–80，**9.795秒**实测 |
| 1 | **gsplat标准CUDA** | 获取本机专用CUDA baseline、正确PLY格式/FOV | Eric未安装gsplat，未知性能 |
| 2 | **gsplat.experimental HiGS** | 正面验证推理专用快速核心 | upstream已提供PLY benchmark，兼容/性能未知 |
| 3 | **SplatTransform WebGPU CLI** | 现成离线渲染导出、无PyTorch依赖的跨平台备选 | Node24已具备，CLI未安装/WebGPU未测试 |
| 4 | EEVEE采样64→32→16 | 低成本引擎内优化，不涉及新GPU渲染后端 | 尚未实际对比 |

- 第一轮实际GPU验收以官方 `--ply-path`+一帧输出、标准vsHiGS核心CUDA events和PSNR作为smoke test。第二轮以**完全相同Blender AutoCam Frame71–80、1920×1080**输出10帧图像，分别记录`load/pack`、GPU render、GPU→CPU readback、PNG/MP4、wall-clock的总时间，与9.795s EEVEE基线比较。不采用upstream参考FPS承诺产品性能。
- 对用户关心的**是否能“给Cycles和EEVEE加速”**给定明确结论：**不能作为现成插件直接替换两个内核**；若坚持从Blender F12完成，可研究Blender RenderEngine独立插件（额外开发）或者外部背景render+深度合成，但先确认速度/画质/通用性值得，以免投入复杂工程。
- 用户本轮仅要求研究，故没有执行安装、GPU租约、测试渲染、资产修改；官方research和Eric只读事实记录于本节，待许可后才开展PoC。


## 10. 2026-11-22 20:xx · 目标纠偏：H3参考视频必须“GS背景+动态代理Mesh”同画面一次输出

用户明确补充：Canvas Lab 的目标不是只渲染一个纯高斯背景，而是 **3DGS环境、着色代理人物/道具、Blender Agent制作的Blocking动作和摄影机轨迹** 同步生成 H3 Video1 参考。不能因为独立`gsplat`/SplatTransform只负责Splat渲染快，就忽略代理物的位置、旋转、接触、遮挡和时间线；**手工做两段视频再合成不是默认产品方案**。该决策优先于本文较早章节的“gsplat/HiGS独立渲染作为最高优先级”。

### 当前基线关键纠正

- Eric只读重开 `WAR116_Studio11_AutoCamOrbit75_141f.blend`：场景对象类型 `POINTCLOUD=1, CAMERA=4, CURVE=1, MESH=3, EMPTY=1`；唯一处于可渲染状态的MESH名字为 `AutoCam_Rig01_Aim`（90顶点，辅助摄影机瞄准对象），**没有实际动态代理人物、道具和Blocking运动体**。因此以前 **EEVEE 1080p连续10帧9.795秒、0.9795秒/帧只是Gaussian+镜头的背景基线**，不能声称测过混合代理视频成本。
- 该源场景 `scene.eevee.taa_render_samples=64`，3DGS emission材质、无修改器和后期合成节点，500万Gaussians；Blender5.3官方说明原生GS采用随机透明度/抗锯齿取样，受过绘/采样影响，减少Render Samples可能提速，也可能导致proxy边缘/透明高斯闪烁。**64→32→16只是假设，未渲染验证收益与视频画质**。
- 1080p 141帧成本按既有10帧均值 **约138.1秒（2分18秒）**；该时间仍是近6秒视频的**背景-only推算**，不是代理完整成片实测，也不是实时30fps。

### 方案 A：原生 Blender EEVEE「一个场景 / 一个 F12 视频」（推荐第一优先）

保留已验证的 AutoCam、Blender MCP / bpy Agent、同一渲染器的GS和Mesh几何遮挡；构造小型独立副本：Studio11原5M环境 + 两个不同颜色简模人物（包含朝向标记） + 一个桌/道具，原生`frame_set`/关键帧让两人移动和转向，Camera取原已烘焙轨迹，24fps、1920x1080，按实际 H3参考预演要求不追求PBR、阴影反射或电影级纹理。

逐个受控变量：
1. 原样 **GS+2代理+1道具**，Render Samples=64（质量/速度主基线），相同frame 71–80 10帧。
2. 保留场景和代理动作不变，只将Render Samples **64→32→16**，逐帧保存原始RGBA；对比10帧时间、代理轮廓可见性/颜色、GS噪声、透明闪烁和门框/人物的空间遮挡。
3. 再用独立GS副本尝试 **camera/shot-aware 5M→2.5M或1M 的点集/LOD**，严禁直接毁损原`scene.ply`，必须同时审阅远景家具、近处门框和快速移动时的空洞/跳变；点数减少未必一定减少每帧时间，因为3DGS瓶颈可能为重叠像素`overdraw`和抗锯齿采样。原GS属性位置、scale/rotation/radiance/opacity必须保持对应。
4. 分离`bpy.ops.render.render(animation=True)`真实耗时与RGB帧编码/FFmpeg时间；`PNG`和`WebP`压缩量/质量必须等价比较。原地修改`.blend`或更改默认配置不在研究阶段执行。

Blender官方：https://code.blender.org/2026/10/splatting-the-gaussians-into-blender/；Blender5.3 Release：https://www.blender.org/download/releases/5-3/；EEVEE Sampling：https://docs.blender.org/manual/id/5.3/render/eevee/render_settings/sampling.html 。

### 方案 B：单引擎统一渲染 GS+Mesh（潜在高收益，后续独立PoC）

**不等于先渲染两条视频、再用FFmpeg合成。** 直接把原始PLY Gaussian、从Blender导出的彩色代理Mesh/动画和烘焙相机轨迹一并导入支持两种几何的**实时3D引擎**，由该引擎的渲染管线把两者写入**同一camera最终RGB帧**。内部GPU管线可有depth/composite passes，但无逐帧手工外部合成流程。

- **优先选 Unity 6 URP + `aras-p/UnityGaussianSplatting`**：开源工程官方 `docs/render-pipeline-integration.md`指出URP需添加`GaussianSplatURPFeature`（Unity6+）、DX12/Vulkan；Renderer在不透明对象后/透明物前绘制Gaussians且读取Z-buffer，**不透明普通CG对象可遮挡Gaussians**；已知半透明代理、MSAA、真实高斯光照/阴影支持受限。参考：https://github.com/aras-p/UnityGaussianSplatting/blob/main/docs/render-pipeline-integration.md 。Unity Recorder支持固定帧率视频和图序输出，不要求屏幕实时FPS等于最终24fps：https://docs.unity.cn/Packages/com.unity.recorder%404.0/manual/RecorderWindowRecordingProperties.html 。需补审Blender→Unity 的Splat X=-90°坐标变换、Camera FOV49.42635°、动画轴/尺度、颜色、时间步，角色的实体遮挡/穿墙及每帧全画面一致性。**尚未在Eric安装Unity的该插件或验证可用性与性能**，不能给提速倍数。
- **PlayCanvas Engine + GSplat + regular Mesh entities** 也能在同一引擎渲染，但官方特别注明GSplatComponent不向深度缓冲写入，需谨慎验证代理前后层叠和深度效果；即使引擎可以一次输出最终图像，也不是“单pass无成本”，需要考虑透明度排序和CPU-GPU copy。官方：https://developer.playcanvas.com/user-manual/gaussian-splatting/rendering-architecture/renderers/ ；性能文档：https://developer.playcanvas.com/user-manual/gaussian-splatting/building/performance/ 。
- **gsplat/HiGS**：仍只是Gaussian CUDA renderer，若要混合代理，需要再有Mesh光栅、深度/Alpha测试/组合逻辑，或另写Blender RenderEngine桥接。这正是用户不愿引入的额外复杂度，**从本轮混合场景主线的优先级下调为专业背景后端备选**。除非统一引擎方案确有瓶颈或想同时输出深度图，否则不优先开发。

### 决策与验收门槛

当前最短路径是 **A：在Blender原生单镜头+GS+动态代理中测64/32/16和LOD**。若已经能在1080p 24fps产生稳定且H3认可的约6s参考视频，渲染仅需分钟级，可先优化导演/动作准确性，不为了理论实时FPS迁移整套创作系统。

如实测 A 的混合视频速度/效果不满足创作迭代，才进行 **B：Unity6 URP 单相机联合渲染** PoC。B的验收不是Unity Editor实时高FPS，而是 Blender同一10帧71–80的总wall-clock、代理世界位置与朝向一致、人物前后遮挡和穿墙表现、完整画面输出、稳定24fps PNG/MP4；目标为**明显优于Blender端到端**且能维护Agent工作流，避免跨引擎转换成本超过节省时间。

本轮只读核对 Blender场景对象/真实64 samples 与官方集成文档，**没有安装、运行新的GPU实验、生成视频、改生产Blender工程或在Unity部署插件**。无需新Issue；WAR-119的目标从纯高斯视频加速扩展至最终所需的GS+动态代理统一渲染，关联WAR-116保留摄影机选型职责。


## 11. 2026-11-22 20:26 P0-A 完成｜EEVEE统一渲染 GS + 彩色动态代理，加速64/32/16 samples

已从“先研究”进入用户明确新授权的实际加速实验，**不引入Unity，不拆两条视频合成，不修改源PLY或生产.blend**。真实 Blender5.3 RTX4090 / 5M Gaussian / 1080p/24fps 统一场景创建2个活动彩色代理人物+面向标记、1绿色道具，复用 AutoCam烘焙相机；同一帧71–80、10帧/组、EEVEE Render Samples 64→32→16→64重复。

| 设置 | 10帧总耗时 | 平均每帧 | 对重复64基准变化 |
| --- | ---: | ---: | ---: |
| 64首轮 | 9.477s | 0.9477s | 含首次潜在预热 |
| 64重复 | **8.845s** | **0.8845s** | 基准 |
| 32 | **6.375s** | **0.6375s** | **-27.93%耗时；1.387×速度** |
| 16 | **5.106s** | **0.5106s** | **-42.27%耗时；1.732×速度** |

重复64的10/10帧解码RGB像素完全一致。32对64在帧71/75/80的RGB平均绝对像素差约0.55/255，16对64约0.94–0.95/255，16在Gaussian细粒度纹理存在更多差异，静态三时点目视未发生整场错位或代理物丢失。是否有过度闪烁、遮挡顺序不正确、H3是否受负面影响**仍未证**；这次仅10帧/0.375s，不是完整影片。代理人物靠近相机，有实际前景遮挡，其动作位置仅用于性能验证，没有导演Blocking验收。

详尽且可复核的证据（真实日志、脚本、GPU lease、SHA、PNG小样与图像差异、review.html）见 **`docs/validation/WAR-119/P0-EEVEE-MIXED/README.md`**。40张原始1080p PNG与本地交互页面：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR119-EEVEE-mixed-64-32-16-20261122/`。GPU Hive租约已释放、occupancy为空，没有启动Unity或安装外部渲染器。

**更新决策**：Blender原生 GS+动态代理一次输出已能借Render Samples明显降低制作成本，当前 **32 samples是更长镜头的优先候选**，16 samples适合高速度预演但应验证噪声和时间稳定性，64保留为质量基线。此时没有必要凭理论高FPS转向Unity或 gsplat；后续若真实复杂角色/前景Mesh + 高斯遮挡的全程效果欠佳，再独立试Unity URP混合渲染。现有纯背景1080p0.9795s/帧与此次混合场景有缓存/场景不同，不能据耗时表面下降宣称“加入代理更快”。

## 12. 2026-11-22 20:46 · 用户选定16 samples并返回WAR-116，性能研究阶段暂停

用户确定 **Blender EEVEE 16 Render Samples** 为后续 Studio11 镜头与Blocking预演的渲染工作参数，并建议返回独立的 WAR-116 摄影机任务继续。16的依据为同条件1080p混合场景10帧5.106秒，而64样本重复10帧8.845秒，速度提升约1.73倍；此选择并不代表连续完整视频画质已正式验收，后续仍须关注Gaussian纹理噪声、透明度闪烁和人物前后遮挡，必要时保留32/64 samples复核。

**WAR-119目前无需继续验证Unity/gsplat/HiGS/SplatTransform、LOD或追加GPU实验。** 仅当WAR-116镜头演练中出现真实性能/质量瓶颈后再回来研究。所有历史原始记录、PNG、实验日志保持；源PLY和.blend不变。接续入口：docs/validation/WAR-116/p0-free-camera-20261122/README.md 的2026-11-22 20:46镜头参数决定。
