# WAR-119 P0-A｜Blender EEVEE 1080p Gaussian + 动态代理加速实测（2026-11-22）

## 1. 实测结论

**PASS：Eric RTX4090 / Blender5.3 / 5M Gaussian / 同一 AutoCam Baked Camera + 2个移动代理人物 + 1个代理道具 / 1920×1080 / 24fps / 同一连续第71–80帧。** 本轮只修改内存场景，直接在 EEVEE 单引擎渲染最终画面（不是两个渲染器独立合成）；所有40帧输出到独立证据目录。

| 方案 | 10帧Blender渲染总耗时 | 每帧 | 相比重复64样本的耗时变化 |
| --- | ---: | ---: | ---: |
| 64 Samples 首轮 | 9.477s | 0.9477s | 首轮包含可能预热成本 |
| **64 Samples 重复** | **8.845s** | **0.8845s** | 基准 |
| **32 Samples** | **6.375s** | **0.6375s** | **减少27.93%，速度1.3875×** |
| **16 Samples** | **5.106s** | **0.5106s** | **减少42.27%，速度1.7323×** |

64 samples重复渲染的 **10/10 帧 RGB 像素逐帧完全一致**，只是PNG内日期/耗时元数据可能变化，说明场景参数与画面可复现。

按本轮10帧平均值大致推算141帧参考视频：64重复约**125s（2分5秒）**，32约**90s（1分30秒）**，16约**72s（1分12秒）**。这些是本段的粗略外推，**不是完整141帧高斯+代理视频实测**。实际时间取决于整个镜头的遮挡/几何复杂度与缓存、代理动作以及文件输出。

## 2. 画质与限制

对同一帧71/75/80与64 samples做RGBA RGB指标比较：

- 32 samples：RGB平均绝对像素差约 **0.55 / 255**，99%通道绝对误差不超过**5–6级**。
- 16 samples：RGB平均绝对差约 **0.94–0.95 / 255**，99%通道误差不超过**9–10级**。
- 像素差异广泛分布在高斯背景纹理、植物边缘等，16 samples的细微颗粒与异同相对更多；3×3缩略图目视画面构图、颜色、两个代理物、前后层次没有发生明显整体丢失。**并未证明长镜头无闪烁**，因为本轮只有10个连续帧（0.375s的相机位移）。
- 画面显示青色和橙色两个代理人物、各自黄色朝向标记，以及绿色方块道具。植物高斯点可出现在代理物前面；是否准确符合真实三维遮挡，需要独立深度/前后顺序核验。本轮只是“GS+Mesh同引擎可出图”以及采样加速技术验证。
- 两个人物/道具是独立测试的简化几何与运动（人物高约1.64米），靠近镜头且遮挡部分室内结构。**没有依据导演Blocking确定角色站位与动作**，不可直接用于H3导向影片或据此判定最终美学质量。
- 16 samples初步适合快速粗预览；**32 samples是下一轮更长镜头的优先候选**，具体应检验透明度跳动、花草边缘与代理轮廓后才决定是否设为默认。64 samples仍是高保真对照。

## 3. Eric冻结输入与执行边界

- 来源 `.blend`：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend`；SHA256 `73f98831fd1e6ca3ed22dcbdb7e233841f149ba44b511ff5ffca4db0683a8ee2`，跑前/后没有修改源文件。
- 场景源自 `I:/Splat/Studio 11.zip` 的5M Gaussians（Goce Milanoski，CC BY 4.0）；未修改或裁剪源PLY。
- 运行脚本：`docs/validation/WAR-119/render_mixed_eevee_samples.py`（完整同版复制到I盘证据根目录），Blender Windows5.3.0后台 `-t 6`。
- 两个人物：A青色，在帧71→80世界坐标约 `(2.00,-1.78,0)→(2.30,-1.78,0)`；B橙色 `(2.89,-1.18,0)→(2.59,-1.18,0)`；人物躯干圆柱/头球/面向球附属Empty关键帧移动+转向，和一个绿色立方体道具 `(3.05,-1.75,.35)`。材质使用无光照依赖的Emission，排除真实PBR成本；代理几何低开销，复杂角色和反射材质另证。
- 三组样本数只修改 `scene.eevee.taa_render_samples`：64→32→16，并重复64；其它渲染参数和代理关键帧一致，EEVEE PNG RGBA8 compressed18，1920×1080，24fps，第71–80帧。
- 用户本轮明确授权实际加速方案实验；Hive `gpu:0`真实租约 `fe4a559e-ff5a-41c5-a6dd-9e44149de153`（owner `canvas-lab-chatgpt-dcr-WAR-119-EEVEE-MIXED-SAMPLES`），前置 eligible、ComfyUI队列空、显存空闲≈20.99GiB，运行完**已释放**，Hive occupancy leases=[]。无ComfyUI/H3推理、没有停止其他服务、未安装或启动Unity。

## 4. 证据及交互式审阅

- **直接在Windows打开交互式HTML**：`I:\BlenderAssets\Incoming\WAR116-camera-p0-20261122\WAR119-EEVEE-mixed-64-32-16-20261122\review.html`；可选择第71、75、80帧，把64/32/16的原始1920×1080 PNG同步并排比较。纯静态本地页面，不联网。
- 全部原始40 PNG和日志、receipt：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR119-EEVEE-mixed-64-32-16-20261122/`，按 `s64/`、`s32/`、`s16/`、`s64_repeat/` 独立存放，未覆盖此前WAR-116 1080p/540p背景基线。
- 可直接回读的小图：当前文档同目录 `P0-EEVEE-MIXED/contact_64_32_16.jpg`，以及 `s64_f0075.jpg`、`s32_f0075.jpg`、`s16_f0075.jpg` 等9个高清JPEG。
- 结构化 `receipt.json`、`summary.json`、`pixel_metrics.json`、`evidence.sha256` 与原始 `render.log` 都在 `docs/validation/WAR-119/P0-EEVEE-MIXED/`，大型原始PNG保留在I盘。

## 5. Unity 与gsplat去留判断

**本轮 Blender 一次渲染高斯 + 代理人物/道具的方案已证明存在可用加速，因而没有立即引入 Unity 的理由。** Unity Gaussian Splatting URP 的价值是另一种单引擎组合 GS+不透明Mesh/depth输出的可能性，而不是已证的更高FPS；把 Blender Agent的Camera/Blocking导入Unity有额外工程与维护成本，**尚未在Eric实测Unity GS混合渲染速度**。同理 Nerfstudio `gsplat` 不会让当前Blender EEVEE/Cycles的F12直接提速。优先继续 Blender原生方案，避免因“实时FPS”指标误切引擎。

**下一步建议**：在导演真实Proxy尺寸、站位和完整相机轨迹修正后的独立副本，使用64/32/16分别渲染至少3–6秒样本，检查视频时间连续性、花草高斯闪烁、角色穿插和H3追踪；若32画面稳定则作为预演默认候选，16作为快速预览。之后才对相同动态样本试高斯点数/LOD，并分离帧渲染、图片编码、影片压缩的成本。不要只用0.375秒断言完整H3参考视频的质量。
