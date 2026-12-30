# WAR-105 / S0｜现成 3DGS 庭院场景 + 人物 Mesh 初步拍摄测试

日期：2026-11-20；工作机器 Eric。**S0 最小验证已完成、S1/Splat Collision 未执行。**

## 输入及执行边界

- 复用 WAR-104 实际验证的混元庭院样本 3DGS：原始 `C:\Users\xiang\Pictures\360\scene.ply`，1,801,850 splats，SHA-256 `58a7d31de8557dbea2c38f43da9a14ce4359425712bc0c815b1c048d3a86ee58`；官方资源的确切下载页/商业授权仍 **UNKNOWN**。
- Blender 5.3.0 Windows 独立便携版，旧版本默认 5.2.3 MCP 与 KIRI 未变；从 WAR-104 的 `I:\BlenderAssets\Incoming\blender53-native-gaussian-20261120\native_gaussian_yard_camera.blend` 读取并创建新工程。
- 不运行 Qwen / DA3 / H3 / ComfyUI 推理，不购买、批量下载新素材，不改生产代码。
- 此轮不是 Blender 角色动画，也不是高斯生成场景，而是*现成 GS + 人工简化人物 Mesh + 粗代理几何* 的共存、遮挡和机位可用性实验。

## 可复现脚本与输出

- `build_render.py`：原生读取旧 .blend，移除旧调试红方块；保留高斯 POINTCLOUD，添加 RGB 强对比的简化人形（6 个独立 Mesh：头、躯干、两腿、两臂；约 1.73 源坐标单位的身体高度）和**推定**地面平板 `PROXY_ESTIMATED_WALKWAY`（诊断用，正式画面默认隐藏）；生成 A 原机位 GS-only、人物近/中/远的 GS+actor 与 actor-only 对照，以及 B 原侧机位、C 前移新机位和地面代理 Debug；保存 `WAR105_S0_GS_actor_proxy.blend`。
- `refine_foot.py`：针对初版悬空/踩花丛问题，使用相机内参把现有 PLY 高斯中心投影回 Blender A 机位的石板路画面，以约 (550,475) 与 (625,495) 像素附近的前层点云估计落脚三维位置 `(-1.03,0.65,-0.71)` 和 `(-0.54,0.80,-0.68)`；A/B/C 三机位各重渲两组人物，另存最终 `WAR105_S0_projection_selected_proxy.blend`。
- `results.json`、`refine_results.json`、`blender_run.log`、`refine_blender.log` 记录各帧、参数、时间和异常。
- `contact_A_B_C.jpg`：初次近/中/远试放与跨机位图；`contact_foot_refinement.jpg`：两种落脚候选 × A/B/C 镜头对照。对应的**原始 960×540 PNG** 每帧同目录保存，联系图仅便于审阅，不替代原始证据。
- 最终工程 `I:\BlenderAssets\Incoming\WAR105-gaussian-hybrid-yard-20261120\WAR105_S0_projection_selected_proxy.blend`，SHA-256 `c3a7f69a0953cc17d34dbfe945070a26730a598ee9f125aac74be1c34ab43480`；**独立新 Blender 5.3 进程成功读取**：1 个 POINTCLOUD（1801850 points）+ 7 个 Mesh（人物 6、代理地面 1）；原 WAR-104 工程保持未改动。
- 联系图 SHA-256：初版 `e7e2ac58cf6a76fc8b9d4db08730f181a75f928e54f556f21d7560725421841d`，调整版 `5ed32e3a12590ba4b765ef3a3f5ea0237822bdd6a7aadca49e7f804bcd995e0d`。

## 已观察到的结果（分清“观察 / 推断”）

| 问题 | 结果 | 证据与局限 |
| --- | --- | --- |
| GS + 人物 Mesh 原生混合渲染 | **PASS** | EEVEE 3 个机位图真实输出，高斯场景没有转普通 Mesh |
| 高斯在深度上遮挡人物 | **初步 PASS** | A 机位初始人物近/中/远，在 GS-only 基线像素与 actor-only 确定轮廓区域交叉比较，变化像素占人物纯色轮廓约 **99.9% / 90.2% / 69.9%**；是可见变化近似率，不是 3D 真值可见面积；见 `visibility_approx.json` |
| 自动空间站位 / 落脚 | **初版 FAIL → 视觉有所改善但物理 UNKNOWN** | 初次人物远端有明显漂浮与穿植被的风险；改用相机投影选择石板路高斯点后，A/B 机位的落脚像素明显改善；高斯中心并非重建的地面碰撞网格，也未人工标定真实米制 |
| 第三个移动机位 | **渲染 PASS，镜头构图警告** | C 机位 (0.6,-1.2,1.55) 看向 (-2.7,1.45,0)，人物过大、靠近裁切、原高斯存在欠覆盖的上方背景；还没有测镜头移动帧序列 |
| 保存重开 | **PASS** | 最终 .blend 另一 Blender 5.3 进程读取并核验数据 1 POINTCLOUD + 7 MESH |
| 角色与地面碰撞 / 真实接触阴影 / 动画 | **UNKNOWN** | 当前低模代理无物理碰撞核验，场景烘焙光照不随 Blender 角色变化；静态帧不代表可生成 H3 影片 |
| Game-ready / 独立环境 Mesh | **NO CLAIM** | 未生成准确几何或碰撞体；当前只证明最简视觉可用性 |

### 机位

- A：位置 (2,-2,1.65)，目标 (-3,1.5,0)，28mm。
- B：位置 (2.5,-2.8,1.8)，目标 (-3,1.5,0)，26mm。
- C：位置 (0.6,-1.2,1.55)，目标 (-2.7,1.45,0)，27mm。
- 单位沿用源 3DGS 空间；**未校准米制**，以“1.73 单位≈一个角色高度”只是测试比例假设。

### 资源与耗时

- 第一个 Blender 5.3 进程总约 **10.8 秒**（12 帧 + 数据保存）；第二个约 **6.75 秒**（6 帧 + .blend 保存），均为命令侧进程时间，非完整人机操作/美术调整耗时。
- 18 次实际帧渲染调用累计 **11.75 秒**（第一批约 7.53 秒 + 第二批约 4.22 秒），不同阶段含首次 Vulkan 初始化、热缓存/不同高斯可见内容，不是 GPU 绝对性能基准。
- 阶段准备、读资料、审阅、脚本设计与发布另有开销，未独立可靠计时，**不虚构全流程耗时**。
- 当前没有额外大型权重或 ComfyUI/H3 推理开销。

## 额外技术机会（先研究再上机）

PlayCanvas 官方 **splat-transform** 提供 `--collision-mesh`：从现有高斯样本体素化、填补外壳后生成 `*.collision.glb`，可解决“一点点手工拟地面”的主要工作量（候选，尚未在 Eric 上运行）。有室内 `--voxel-external-fill` 与室外 `--voxel-floor-fill` 参数；需要对树木、低矮石桥、花丛、浮点和地面分离准确度做控制实验，不能直接认为自动生成网格就准确、可走路或 Game-ready。

- https://developer.playcanvas.com/user-manual/splat-transform/collision/
- https://github.com/playcanvas/blog/blob/main/blog/2026-04-22-turning-a-gaussian-splat-into-a-videogame.md

## 下一步 / 验收边界

1. **优先**：研究并最小验证 splat-transform 对庭院生成的碰撞 Mesh（CPU、保存新输出，避免损伤原 PLY），评估落脚、桥、花丛、树枝和背景浮点错误；若 CLI/算法成本或风险高，保留当前代理做对照。
2. 再从**可下载且具体授权确认**的场景素材中筛选一室内、一室外；逐样本留存作者、许可和哈希，暂不批量抓取。
3. 后续 3 场景镜头与角色连续路径评估；H3/付费推理需单独授权，不能将 S0 单帧 PASS 写成导演成片通过。
4. 新阶段若要制作独立 Canvas 展示，应**使用正确当前连接画布**，以 WAR-105 独立块发布原始成功与失败对照，不覆盖历史 WAR-104 证据。

## Canvas 实际发布与第二阶段筛选（2026-11-20）

- 正式 Canvas API 回读：原画布 46 节点/41 连线 → **52 节点/46 连线**，新增 2 个 Markdown 和 4 张实测图（原位 baseline、初次失败对照、投影落脚校正对照、A 机位校正单图）；新区域独立标记 WAR-105/S0。已定焦视口 `x=-22500,y=20,k=0.5`。
- 发布与重读证据：`publish_canvas.py`、`canvas-intent.json`、`canvas-receipt.json`。Canvas JPG 预览是压缩副本，源 PNG/Blender SHA 以本地文件为准。
- 素材初筛：下载候选 Room = https://superspl.at/scene/0d9e613b（页面 CC BY 4.0，14.26 MB / 1.2M）；Street = https://superspl.at/scene/de67a02f（页面 CC BY 4.0，55.64 MB / 4M，作者告知浮点及尺度缺口）。**均未下载**；作者、许可、资源页已确认，具体导出格式/实际几何品质未确认。
- **重要边界修正**：官方 splat-transform 文档将 voxel/collision 称为 GPU-only 特性，需要核查 GPU 使用与 Hive 资源授权；**没有**启动 GPU collision 转换。不要将其写成已经在 Eric CPU 生成。
