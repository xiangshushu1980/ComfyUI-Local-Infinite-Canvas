# WAR-116 · EEVEE 1080p 与 540p 同条件性能对照（2026-11-22）

## 实测结果

用户说“再来一遍 EEVEE”，按上一轮推荐的 **1080p、连续10帧性能验证**执行，并追加同机位同帧区间的540p公平对照。工作机器 Eric，Windows Blender 5.3.0 / RTX4090 / 5M Studio11 Gaussian / AutoCam Baked Camera。

| 指标 | 540p 复测 | 1080p 复测 |
| --- | ---: | ---: |
| 分辨率 | 960×540 | 1920×1080 |
| 相同连续帧 | 71–80 | 71–80 |
| EEVEE 10帧 Blender 内实际耗时 | **6.114秒** | **9.795秒** |
| 每帧平均 | **0.6114秒** | **0.9795秒** |
| 基于本次10帧均值推算141帧 | 86.21秒（1分26秒） | **138.11秒（2分18秒）** |
| 相对成本 | 1.000× | **1.602×** |

结论：**1080p 是540p的4倍像素数，但当前场景的真实 EEVEE 运镜渲染时间仅增加约60.2%**。如果只看旧版540p完整141帧平均0.5261秒与1080p本轮0.9795秒，约1.86倍；但这跨了帧区间和渲染批次，不如本轮一一匹配的1.602倍严格。**所有141帧1080p耗时都是推算，不可称完整视频实测**。

按24fps计算，生成1秒视频约需14.67秒540p或23.51秒1080p的渲染计算时间（按这十帧均值外推），不含MP4编码与更复杂场景变化。10帧本身只涵盖0.375秒（相邻帧71–80），不是均匀全景取样。

## 条件与控制变量

- 工程输入：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend`，SHA256 `73f98831fd1e6ca3ed22dcbdb7e233841f149ba44b511ff5ffca4db0683a8ee2`，未覆盖。
- 相机：`AutoCam_Rig01_Camera_Baked`，原本141帧/24fps，5M PointCloud。只在运行时修改场景帧区间为71–80、分辨率及PNG输出，不保存.blend。
- 渲染：Blender 5.3.0 `BLENDER_EEVEE`、PNG RGBA 8-bit、压缩18、film transparent false、Blender后台参数 `-t 6`；两轮 **实际Python脚本相同，仅输出目录和resolution不同**。结果文件中两份完整脚本与日志可审计。
- GPU：前置 Hive inspect 显示eligible、ComfyUI idle且GPU occupancy空；本轮专用 `gpu:0` lease `3a7541a9-7aca-4698-9991-0a01e876a89d` 已按授权获取和释放，释放后occupancy回读空。开跑前RTX4090空闲显存约20,901MiB，系统free约48,839MiB。没有使用H3/ComfyUI推理。
- 1080p Blender内部计时 `renderSeconds=9.795`、`totalSeconds=9.797`；540p内部计时 `renderSeconds=6.114`、`totalSeconds=6.116`。不包含Windows Blender进程完整启动和DCR工具调用开销。

## 真实画面与局限

对照图 `compare_540_vs_1080_f0075.jpg`：上方为 **540p 使用Lanczos放大到1080p**，下方为 **原生1080p**。原生1080p细节边界更清晰，但受5M 3DGS源质量限制，高分辨率**不会修复**现有几何裂缝、近景模糊和Gaussian瑕疵；是否值得最终输出1080p需结合H3参考视频使用场景判断。

**独立输出不覆盖旧结果**：1080p PNG全部在Eric `I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/eevee1080p-steady10-20261122/frames/`，540p公平对照在 `.../eevee540p-steady10-comparable-20261122/frames/`。本目录仅保留较小证据：`eevee1080p_receipt.json`、`eevee540p_matched_receipt.json`、各自原始 `render.log`、`comparison.json`、`*_frames.sha256`、运行脚本及样帧对照JPEG。所有10/10实际PNG都已核对帧号71–80。

## 决策

针对当前“真实Gaussian室内→Blender摄影机轨迹→H3 Video1控制参考”流程，**1080p EEVEE是可接受的成本选项**：相对540p公平对照增加约60%成本而画素数×4。是否默认改成1080p取决于下游H3使用的参考清晰度收益和完整场景视觉验收；**暂不修改默认生产分辨率、也不运行141帧1080p全片**。Blender MCP live operator验证另行跟进。

Git当前共享工作树存在其他任务未提交内容，本轮只更新Markdown与Linear索引，不切分支、不做混杂提交。