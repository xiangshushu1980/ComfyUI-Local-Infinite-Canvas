# WAR-116 · Blender 设置调整后的 10 帧重渲染（2026-11-22 18:19）

## 结论

**PASS：10/10 帧完成渲染；与17:47原始版本的相同帧解码后逐像素完全一致。** 用户于 18:15 调整 Blender 5.3.0 用户设置。已在 Eric Hotmail DCR 连接下运行最新用户偏好与未修改的 WAR-116 .blend，采用 EEVEE 960×540、24fps、不生成第二份 141 帧视频。

画面差异结果来自对旧版和新版的 **RGBA 整图逐像素比较**，不是仅凭缩略图目视判断。所有十帧 mean_abs_rgba=0、max_abs_rgba=0、非零像素比例=0；旧/新 PNG 字节 SHA 不相同，进一步检查 PNG chunk，仅 `tEXt Date` 和 `tEXt RenderTime` 内容不同；有效像素完全一致。

## 环境与输入

- Blender 5.3.0；用户偏好 `C:\Users\xiang\AppData\Roaming\Blender Foundation\Blender\5.3\config\userpref.blend` 的 mtime：**2026-11-22 18:15:49 +08:00**。
- 实际读取偏好：`bpy.context.preferences.system.gpu_backend == 'VULKAN'`，Cycles `compute_device_type == 'OPTIX'`，NVIDIA RTX 4090 的 CUDA 和 OPTIX device 均为 enabled，CPU device disabled。
- 实际加载的源工程：`I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122\WAR116_Studio11_AutoCamOrbit75_141f.blend`（17:22的未更新版本；输入 SHA256 `73f98831fd1e6ca3ed22dcbdb7e233841f149ba44b511ff5ffca4db0683a8ee2`）。因此**未保存的 Blender GUI 场景更改，不会进入本轮后台渲染**。
- Scene engine 实际为 `BLENDER_EEVEE`，960×540、24fps，摄像机 `AutoCam_Rig01_Camera_Baked`，5M 点云保持原状；Cycles OPTIX 配置并不等同于本轮使用 Cycles 渲染。
- GPU 执行前 Hive inspect 对 ComfyUI 的共享资源判定 eligible、队列空；本任务租约 `31ec33ed-8f43-41e0-9fa1-56a24ddb588d` owner `canvas-lab-chatgpt-dcr-WAR-116-10frame`、gpu:0、TTL 600000ms，渲染完正常 release，occupancy 再次回读 **leases=0、occupied=0**。

## 具体采样与性能

10 个覆盖全过程的采样帧：

`[1, 17, 32, 48, 63, 79, 94, 110, 125, 141]`，换算时间约为 `[0.00, 0.67, 1.29, 1.96, 2.58, 3.25, 3.88, 4.54, 5.17, 5.83]s`。

每帧调用 `bpy.ops.render.render(write_still=True)`，**全部10帧成功**，Blender 内实测合计 **8.464s**（含首次场景初始化）。相比前轮 141 帧动画渲染 `bpy.ops.render.render(animation=True)` 的总耗时 74.18s，这两种调用路径不同，**不构成公平的加速比基准**。PNG 的 `RenderTime` 元数据记录旧版/新版首帧 2.45s/1.69s，后续采样单帧约 0.42–0.51s / 0.62–0.72s；不据此推断“GPU 设置提速”或“变慢”。

## 证据与可视化

- 10 个新的原始 PNG：`I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122\render-10frames-after-settings-20261122\after_*.png`。不覆盖上一轮 `render-orbit75-20261122/frames/frame_*.png`。
- 两张对比图：`contact_10_new.jpg`（新10帧）和 `contact_10_AB.jpg`（旧上/新下）；十帧全量 diff 结构化结果：`comparison_receipt.json`；原始 Blender `receipt.json`、`render.log`。
- 测试脚本：仓库 `../render_10_after_settings.py`；Canvas 发布脚本 `../publish_10frame_canvas.py`。
- **WAR-116 画布**：http://canvas.localhost/canvas/agT7vpK6byyrnTd4jI1ps 。通过 Canvas Agent 正式 `site_navigate` 确认目标独立项目后，以 `canvas_apply_ops` 添加 14 个节点：标题 1，10 张独立新帧，两组接触表，判读说明 1。9→23 节点，原 9 节点保留，`canvas_get_state` 回读通过；发布回执 `../canvas_10frame_receipt.json`。
- 小证据文件归档本目录 `render-v2-10frames/`：`receipt.json`、`comparison_receipt.json`、`contact_10_AB.jpg`、`contact_10_new.jpg`、`render.log`、SHA 文档与 Canvas receipt。原始 10 PNG 保留在 I 盘，未提交 Git。

## 未证/后续判断

可证实**本轮 userpref 有过更新，但对这套现存 EEVEE/Baked Camera 场景的渲染像素没有影响**。这并不说明用户做的所有 Blender 操作无效：如果调整的是 **Cycles GPU Device**，不预期改变 EEVEE 的像素；如果调整的是 GUI 中尚未另存的光照、材质、色彩管理、摄影机或 Render 设置，后台打开旧 .blend 也看不到这些更改。要验证后者需用户先将改过的工程**另存为副本**，再与此固定输入做控制对照。

本轮未增加 H3/ComfyUI 生成；不修改原 Studio11 素材、不覆盖任何旧图像或视频。Git 仍为共享工作树原有未提交状态。
