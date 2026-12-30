# WAR-116 · 清理内存/显存后的 Cycles 32 samples 重测（2026-11-22 19:42）

## 结论

**10/10 帧成功，Cycles 耗时基本不变。** 用户清理显存和系统内存后，Eric 重新运行上轮完全相同的 Blender 5.3 / Studio11 5M Gaussian / Cycles OptiX RTX 4090 / 32 samples / Denoise / 960×540 / 帧71–80 参数。

| 10帧连续动画 | 清理前（v3） | 清理后（v4） | 变化 |
| --- | ---: | ---: | ---: |
| 实际渲染时间（Blender bpy render animation） | 26.489s | **26.319s** | -0.170s / **-0.642%** |
| 平均每帧 | 2.6489s | **2.6319s** | -0.0170s |
| 推算141帧 | 373.5s | **371.1s≈6分11秒** | 仅推算 |
| EEVEE参考（先前完整141帧） | 0.5261s/帧 | 同一历史对照 | Cycles仍约**5.00倍** |

CPU/内存/显卡状态可能有背景负载波动；0.64% 的速度差不足以确认清理动作带来了有意义的加速。**不能把这次观测写成清理完全无用**：它只证明当前960×540、OptiX、32 samples、5M Gaussian 的十帧渲染基本没有变化。两轮分别运行，非并行硬件基准。

## 现场资源快照

- Eric 19:42:07 +08:00 初次检查：WSL Mem total 54,219MiB、free 47,308MiB，GPU NVIDIA RTX 4090 显存 used 3,216MiB / free 20,923MiB。Hive inspect eligible；ComfyUI队列 idle；租约空。
- 本次启动 Blender 渲染前独立证据 `memory_before.txt`：WSL free 47,606MiB / available 49,231MiB；`gpu_before.csv` 显存 used 3,221MiB / free **20,918MiB**，GPU utilization 15%。因此不是所有GPU计算都处于绝对零负载。
- 渲染完成退出后 `memory_after.txt`：WSL free 47,727MiB；`gpu_after.csv` 显存 used 3,027MiB / free 21,112MiB，GPU utilization 1%。
- 经 Hive 真正申请专用 `gpu:0` lease `5027ad72-a474-4119-8170-d1f29a2f2073`（owner `canvas-lab-chatgpt-dcr-WAR-116-cycles32-after-clean`），渲染完成主动 release，Hive occupancy 回读 leases=[]。未暂停、清理、重启任何其他任务进程或服务。

## 复现与原始证据

- 原输入（没有覆盖/保存）: `I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend`，SHA256 `73f98831fd1e6ca3ed22dcbdb7e233841f149ba44b511ff5ffca4db0683a8ee2`。
- 新的完整 PNG：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/cycles32-steady10-after-clean-20261122/frames/cyc_0071.png` 至 `cyc_0080.png`。新目录独立，不覆盖前轮 `cycles32-steady10-20261122` 的证据。
- 运行的 Python 脚本是原 `render_cycles32_steady10.py` 的逐字内容，仅将 `OUT` 路径替换为新目录；代码工具自动断言替换逆运算能恢复原版。参数和帧数也在 `comparison.json` 中核对相等。
- 本目录保存 `receipt.json`、`render.log`、`input.sha256`、`memory_before.txt`、`memory_after.txt`、`gpu_before.csv`、`gpu_after.csv`、`comparison.json` 和十帧 `frames.sha256`；大型 PNG 仍保存在 Eric I盘，不复制到 Git 仓库。
- Blender执行内部报告：`setupSeconds=2.196`、`renderSeconds=26.319`、`totalSeconds=28.517`；本次 DCR shell 结束耗时约32.49秒（含Windows Blender进程初始化退出及管道），不与 Blender 内部渲染时间混用。

## 当前判断

用户关心高斯场景视频成本：本次已经有 20.9GiB GPU 空闲显存，而相同Cyсles工程 540p 的速度仍约2.63s/帧，说明该轮性能主要不能归因于当前内存/显存容量不足。**优先将 EEVEE 作为当前3DGS预演与 H3 Video1 参考视频的渲染引擎**（实测0.526s/帧，约5倍快）。真正要选择1080p、增加场景实体/光照或使用高质量物理材质时，应另做匹配目标分辨率和质量的对比，不把当前540p结果直接当最终成本。

本轮不运行 H3、ComfyUI 推理，不修改 Canvas 工程，不重启服务，不购买插件；未切换WAR-35共享分支，Git未提交。