# WAR-116 · Blender 5.3 Cycles 32 samples GPU 性能实测（2026-11-22）

## 结果与结论

用户关心真实场景视频制作时 **每帧渲染成本**，授权与 EEVEE 并排对比 Cycles。已通过 Eric（DCR Hotmail）在独立目录真正运行 Cycles OptiX，源项目没有修改：

| 方式 | 真实配置 | 实测总时间 | 每帧 |
| --- | --- | ---: | ---: |
| EEVEE（此前全段） | 141帧，960×540，24fps，5M Gaussian | 74.18s | 0.5261s |
| Cycles 第一帧 | Frame71，RTX4090 OptiX，32 samples，降噪 | 3.423s（渲染内部） | 首帧含初始化 |
| Cycles 连续10帧 | Frame71–80，RTX4090 OptiX，32 samples，降噪 | **26.489s**（渲染内部） | **2.6489s** |

Cycles 此样本为 EEVEE 全段基线的约 **5.03倍**。若按这10帧均值粗估141帧耗时 **373.5秒≈6分14秒**，**该数字为推算，不是完整 Cycles 动画实测**。已有 EEVEE 141 帧完整实测为74.18秒。Blender 外部进程启动/WSL/DCR 往返不在上述渲染内部时间中，单帧总脚本5.627s，10帧脚本总28.329s。

**重要成本警示**：本工程实际保存的 Cycles 默认配置为 `scene.cycles.samples=4096`、`scene.cycles.device='CPU'`；仅用户 Preferences 启用 OptiX **不等于**场景就采用 OptiX。为在合理成本内比较，实验只在 Blender 内存临时设置 `CYCLES` + `GPU` + `OPTIX` + `32 samples`，未保存工程。不能将32采样的成本简单线性外推为4096采样的成本；现阶段也没有验证4096的必要。

## 环境、冻结输入与实际授权

- 源 `.blend`：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend`，SHA256 `73f98831fd1e6ca3ed22dcbdb7e233841f149ba44b511ff5ffca4db0683a8ee2`。
- 真实场景 `Studio11_Gaussian_5M`：Blender `POINTCLOUD` 5,000,000 点；当前相机 `AutoCam_Rig01_Camera_Baked`，22mm；分辨率 960×540 @100%，24 fps。
- Windows Blender 5.3.0。加载工程的原 EEVEE 设置不改；Cycles 32 samples、GPU OptiX RTX4090、denoising True、PNG/RGBA 960×540。
- 先检查 `hive-resource inspect --for comfyui --json` eligible、ComfyUI 队列空闲和 `occupancy` 空；取得 Hive GPU 专用 lease `b96b6cb8-f4c5-4531-84e3-149277b7eb7f`（owner `canvas-lab-chatgpt-dcr-WAR-116-cycles32-f71`，gpu:0，TTL 900000ms）。两项实验完成后主动 release，回读 occupancy 空，无 H3 / ComfyUI 推理。
- Blender 日志包含 `HIPEW initialization failed: Error opening HIP dynamic library`，但真实 OptiX RTX4090 设备及 Cycles GPU 模式均已确认，且渲染 SUCCESS；该 HIP 警告不应错误归因成 NVIDIA OptiX 失败。

## 输出与视觉核验

- 单帧：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/cycles32-benchmark-20261122/cycles_f0071_32s_optix.png`，输出大小680,085B，SHA256 `45d002c8797e3e056ff8b5407dd6749c6ae4a73c7ddb553a9ee173438f6ebf63`。
- 连续帧：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/cycles32-steady10-20261122/frames/cyc_0071.png` 到 `cyc_0080.png`（10/10完整，约6.7MB）。
- EEVEE/Cycles 相同Frame71 A/B：`eevee_vs_cycles_f0071.jpg`，以相同位置/分辨率确认 **Cycles 确实渲染出 Gaussian 场景**，不是黑片、空白或错相机。二者构图和主要空间一致，存在轻微光照/噪声/色彩差异；目视暂未发现足以抵消约5倍渲染成本的明显画质提升，不能据此推出所有场景 Cycles 都无优势。
- 真实脚本、原始控制台日志、json receipts 保留本目录；大型PNG在 Eric I盘。当前没有修改或覆盖 EEVEE 旧视频，也没有做任何 H3 推理。

## 阶段建议

对于当前 **5M Gaussian 静态场景 → 相机轨迹参考视频 → H3 Video1 引导**，优先使用 Blender EEVEE：约0.53s/帧实测、540p，Cycle32 已约2.65s/帧且相似视觉效果。用户如要更高分辨率（720p/1080p），应按实际目标分辨率做新的小规模测试，不将540p结果按像素数机械外推。若以后加入可受光照/反射/阴影控制的 Mesh/材质，Cycles 的质量收益可能更有价值，可按具体镜头重新评估。

本轮仅交付性能评估/证据和静态A/B，不强制切换生产引擎。Linear WAR-116 仍保持In Progress，Blender MCP live 控制等其他未证项不受此次结论替代。
