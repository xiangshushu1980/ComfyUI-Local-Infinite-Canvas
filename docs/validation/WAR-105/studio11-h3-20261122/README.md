# WAR-105｜Studio 11 高质量 3DGS → Blender 运镜 → H3 Video Editing（2026-11-22）

## 当前任务与授权

用户提供 Eric `I:\Splat` （实际路径，而非消息中误写的 `I:\spat`），要求从已下载高质量 3DGS 场景中选择一个，制作 Blender 镜头视频，真实测试 MiniMax H3 可以生成什么效果，以及能否 **Video Editing** 原有视频。明确同意本轮进行真实视频实验；范围收敛为 **一个场景、一个源视频、最多两组清楚可观察的 H3 编辑**，不跑人物复杂 Blocking，不安装 GS 清理插件，不动旧混元庭院冻结数据。

## 真实候选文件及许可

| ZIP（Eric I 盘） | 解包 PLY | PLY header 高斯数 | SH | ZIP 内许可证 |
|---|---:|---:|---|---|
| `I:\Splat\Studio 11.zip` | 280,000,363 B | **5,000,000** | DC only | **CC BY 4.0**, Goce Milanoski |
| `I:\Splat\Capitoline Museum Courtyard.zip` | 1,179,605,942 B | 4,998,324 | SH 3 (45 `f_rest` floats) | CC BY 4.0, David Fletcher |
| `I:\Splat\Milano, Little Nail Shop.zip` | 1,169,418,294 B | 4,955,156 | SH 3 | **CC BY-NC 4.0**, Corridori Ruggero，**禁止商业用途** |
| `I:\Splat\Tucson Military Vehicle Museum, Arizona.zip` | 779,505,356 B | 13,919,732 | DC only | CC BY 4.0, Paolo Tosolini |

因此本轮选择 **Studio 11**：体积较轻、家具清晰、剪辑与编辑对象具体、许可明确。来源 `https://superspl.at/scene/c37cb759`，署名 **Studio 11 — Goce Milanoski (CC BY 4.0)**。ZIP 自带 `license.txt` 保留。禁止将网站预览或者本文凭空作为实际近物多机位合格证明。

解压原件保存到 `I:\BlenderAssets\Incoming\WAR105-studio11-h3-20261122\source\scene.ply` 和 `license.txt`，未修改源 PLY。原始 ZIP SHA256 `26ddacbc14d32695a9b94454bc548332b0baabe510b972501d2e4717f68e3f41`，提取 PLY SHA256 `e397927aaffa5e324d7e54f29466cc69c84518bbed2281df91e699bdbdfcc4e5`。详细 hash 在 `source/extraction_manifest.json`。

## Blender 5.3 本地实测与轴向校正

- 原生导入：`bpy.ops.wm.ply_import(import_attributes=True)`，PointCloud 5M，无 KIRI，`radiance` Attribute → Emission。Windows Blender 5.3.0，EEVEE，`Standard` 色彩变换，141帧/24fps、960×540（正式镜头）。
- 原 PLY **Y-down，世界竖直坐标范围约 -2.65..0**，必须以 Blender 物体 `rotation_x=-90°` 转成 **Z-up**，不必修改原始 Gaussian 位置和颜色数据。第一次预检误认为 Y-up、把家具显示在天花板，已改正；失败预检和日志留存 `preflight/`、`preflight2/`、`blender_preflight*.log`。这属于导入场景轴向问题，不是 Gaussian 数据本身缺陷。
- 正确 Z-up 多方向预检保存在 `preflight3/`；选择 `OPEN_135` 朝向，镜头覆盖沙发、墙饰、门洞、圆形深木色餐桌、椅子、窗帘和植物。三帧镜头预检 `shotcheck/frame_0001.png`、`frame_0071.png`、`frame_0141.png`，联系图 `shotcheck_3frames.jpg`，**三帧结构与透视保持连续、未见穿墙**。
- 动画关键帧约：frame1 camera (4.55,0.20,1.55) aim(2.85,-1.42,1.47)；frame71 (4.34,0.10,1.53) aim(2.69,-1.44,1.47)；frame141 (4.08,-0.08,1.50) aim(2.47,-1.51,1.47)，22mm；**并非经过现实米制标定**。
- 独立工程 `I:\BlenderAssets\Incoming\WAR105-studio11-h3-20261122\WAR105_Studio11_Dolly_6s.blend`；脚本 `blender_studio11.py`，所有阶段均不改旧项目的源资产。
- 全量输出预计为同目录 `frames/frame_0001.png .. frame_0141.png`，`Studio11_Blender_GS_141f_24fps.mp4`；**最终帧数、耗时、质量与文件 SHA 以真实报告验收为准，不在进行中冒充完成。**

## H3 对照方案（等待真实 History 验证）

模板复用已成功的 WAR-108 `run_V0_video_edit_dusk_20261122/workflow_execution.json`：H3 Ref2VA INT8、8-step v1.1 LoRA、seed34001、141帧、1024×576、Video 1 原本地 Blender 片，无 Picture。两组保持素材、seed、步数和参考职责不变，只改变 Prompt 目标：

- **A_dusk**：同一无人的公寓白昼 → 蓝调傍晚，室内灯变温暖，家具布局固定。验证整体视觉编辑能否明显生效。
- **B_marble_table**：严格指出右侧餐厅深棕木制餐桌 **仅台面** → 白色 Calacatta 大理石带轻灰纹理，桌腿/形状/高度/椅子/沙发/背景/相机保持不变。验证局部物体材质编辑和编辑范围漂移。
- 两组均在 Prompt 使用 `[video editing]` 与 `The target video is an edited version of <Video 1>.`；注意 Video1 的空间/运动是软条件，**不是像素锁定**，需要同时间 0.2/2.1/5.4s 及 12 帧审阅。
- 准备脚本 `prepare_h3.py`，独立一次生成脚本 `execute_h3_once.py`；各自保存 `workflow_execution.json`、`prompt.txt`、`request.json`、`/history`、原始生成/副本 SHA、Hive 实租约收放。状态以实际报告为准。

## 资源与连接边界

- Eric DCR Hotmail 链接 Online。Canvas Agent HTTP 200、hasCanvas=true、clients=1；**当前用户连接的画布 `U9Eo7EWito0VsM0xKkhBR` 是 Unity WAR-113 实验（7节点）**，不是本轮 3DGS/H3 目标。**不得误写入**。准备独立 HTML 同步对照报告；只有在确认全新/正确目标画布 projectId 后才发布 Canvas 节点。
- ComfyUI 8188 queue 0 / Hive inspect eligible 检查通过；Blender 进程已通过独立 `gpu:0` lease，绝不误把已有 ComfyUI 缓存占用当作其它任务授权。真正 H3 运行需先释放 Blender lease，每个 H3 变体独立 lease 及独立 History。
- 旧混元庭院白斑修复仍暂停，本轮不修改它，也不使用 Qwen 清洁帧或额外人物视频。

## 正式 Blender 源视频实测成功（2026-11-22 12:33 前）

- **PASS**：原生 EEVEE 正式序列 141/141 张 960×540 PNG（24fps、5.875秒），render_full_report.json 真实累计渲染 **375.57s**。首/中/末帧与 0.2–5.4s 六帧已查看，视角持续缓慢靠近餐厅、沙发与餐桌位置稳定，不是单帧镜头拼接；证据 `shotcheck_3frames.jpg` 与 `Blender_source_6frame_contact.jpg`。
- Blender 可编辑工程：`I:/BlenderAssets/Incoming/WAR105-studio11-h3-20261122/WAR105_Studio11_Dolly_6s.blend`，SHA256 `51471290476806570fd5f21ba4661dd31b1eec1e4a44129ecfc08e9454f17993`。
- 正式源片：`I:/BlenderAssets/Incoming/WAR105-studio11-h3-20261122/Studio11_Blender_GS_141f_24fps.mp4`，ffprobe **141帧、960×540、24fps、5.875000秒**，2,879,398 bytes，SHA256 `b179daea80b6a677567ba97703a3e998dba98a35493a513dd04253157db66c5d`。
- Blender 工作的 Hive lease `d7104b39-72d1-4378-bc57-3891e1f22e2d` 已通过官方 DCR helper release，`leaseAbsentAfterRelease: true`，占用快照清零。未中断其他队列或服务。
- 两份 H3 独立冻结的 Workflow/Prompt/Input SHA 已由 `prepare_h3.py` 验证并保存。实际执行顺序优先 `B_marble_table`，仅成功并释放资源后再启动 `A_dusk`。H3 是否符合目标仍待真实输出与审片，不以 POST 成功认定。


## H3 B · 指定家具局部材质编辑（已执行，PASS）

- **一次真 POST** 2026-11-22 12:33:26 +08，ComfyUI prompt `6c03c6af-ffd7-4ec0-9b6c-0dcd759f48c8`；真实 /history 状态 `success, completed=true`，Node15 SaveVideo `Studio11_B_marble_table_seed34001_00001_.mp4`，1024×576/24fps/141f/5.875s，**真实执行 283.127s**。同源视频 SHA `b179daea80b6a677567ba97703a3e998dba98a35493a513dd04253157db66c5d`，无额外图片、seed34001、8 steps；B 完整 Prompt/Workflow/Request/History/Output 均存 `B_marble_table/`。
- 原输出 `docs/validation/WAR-105/studio11-h3-20261122/B_marble_table/B_marble_table_H3.mp4`，SHA256 `886fdf1a314d1751663d171b7a444f428c30db64761fdc99b815ea0ab7e3de9e`，已核对并复制到 I 盘独立 HTML 审阅目录 `B_marble_table/B_marble_table_H3.mp4`。0.2/1.1/2.1/3.1/4.1/5.4s 真实抽帧证据 `B_marble_vs_GS_6times.jpg`。
- **观察：CLEAR_OBJECT_MATERIAL_EDIT_PASS**：六时点中右侧棕色圆角木质餐桌台面变成近白色石材/大理石外观，桌腿仍维持深棕色，椅子、沙发、墙壁、门洞和相机运动趋势大体一致。细腻灰色石纹的精确材质真实性及桌边/其他家具像素级锁定**未证**，不能把主观六帧视为全141帧零闪烁。
- **监控异常已回溯（非生成失败）**：独立 `execute_h3_once.py` 在 ComfyUI 刚完成后读取 /history 遇到一次 HTTP ReadTimeout，记录了 `error.json` 并保持实际租约。12:38 后由 ChatGPT/DCR 实际核验 `/queue` 完全空、原 prompt 的 `/history` 为 `success`、Node15 文件存在，**没有第二次 POST**，单独恢复 `history.json`、`outcome.json` 和视频。原始异常证据不覆盖。Hive lease `39ed820f-a46c-4b72-af65-c6824a5dee0f` 由官方 helper `release` 完成，leaseAbsentAfterRelease=true、occupancy={}。运行耗时来自 History 时间戳（execution_start→success），不宣称监控脚本已无异常。
- **本轮关键验证**：对于有明确可辨识目标物体的实拍风格 3DGS 房间，H3 可在基本保持原连续视频布局/镜头的情况下，完成木桌台面→白色大理石的**内容级改动**；这比既有 WAR-108 泛化“更真实” Prompt 的素材清理更可控，但软条件不等于 pixel mask，后续需要更难的局部物体/不同镜头再验证。


## H3 A · 全局蓝调傍晚编辑（已执行，PASS）

- **一次真 POST** 2026-11-22 12:39:19 +08，ComfyUI prompt `7bda6b9e-bb73-49c9-94d2-7f49063ae18d`，History `success, completed=true`，Node15 真输出 `Studio11_A_dusk_seed34001_00001_.mp4`，**141帧/24fps/1024×576/5.875秒**，独立 H3 执行耗时 **361.2s**；原输入和 B 组完全一致、无 Picture、seed34001/8steps。输出 `A_dusk/A_dusk_H3.mp4`，SHA256 `0087ec9a756899887d4159181c116fc291de8be149693860238bc8e30f466e80`。
- Hive lease `007653ca-f2a9-4723-a13c-008dcdd6874c` 已正常释放，`leaseAbsentAfterRelease=true`。请求/提交/History/租约/结果单独保存在 `A_dusk/`，无重试、无报错。
- **观察：GLOBAL_LIGHTING_EDIT_PASS**：与原 Blender 及 B 的白昼相比，0.2/1.4/2.6/3.8/5.4s 五个关键时点的公寓室内明显变暗、偏冷蓝，窗外光与窗帘蓝调变化显著，左墙壁灯仍有可辨暖光。室内门洞、沙发、墙饰、木质餐桌/椅子和相机连续推进方向大致稳定，但不能宣称物理正确的重新布光、逐帧几何/颜色精确锁定。

## 综合 QC 与交付

- **B 对象材质编辑 PASS；A 整体光色改造 PASS；两条都没有产生或修改原生 GS 3D 数据**。只修改 H3 输出视频的视觉内容。当前 **单场景、每目标一条、单 seed**，不等于成功率/跨场景泛化；两者对 3DGS 漏洞/浮点的自动修补能力在本轮未验证。
- 完整同步静态对照 `Blender_A_dusk_B_marble_5times.jpg`：5 行（0.2/1.4/2.6/3.8/5.4秒）× 3 列（Blender / H3 dusk / H3 marble），已 Agent 视觉检查。视频 `Blender_H3A_H3B_synced.mp4` 由原 141f 三者 FFmpeg 同步拼接（无声），**不是新 H3 生成**。B 自身六时点 ROI 对照 `B_marble_vs_GS_6times.jpg`。
- Eric Windows 用户审阅入口 `I:\BlenderAssets\Incoming\WAR105-studio11-h3-20261122\Studio11_H3_Review.html`，已复制两条 H3 原视频、原 Blender 视频、五时点联系图及三联同步 MP4 到该目录并验证 SHA，一页即可同步播放/暂停/拖动与查看联系图。已通过 Eric Windows `explorer.exe` 调用打开该 HTML；未验证实际浏览器窗口可见，用户可双击/使用文件路径继续查看。
- 本轮真实阶段耗时：Blender 141 帧累计 **375.57s**（不包括最初多轮预检、人工调查和脚本开发），H3 B **283.127s**、H3 A **361.2s**，H3 共约 **644.3s（10.74min）**。与官方 8-step 工作流一致，不把 HTTP 监控超时计作 GPU 额外运行。
- 实验完毕 `hive-resource occupancy --json` 返回 `leases={}` / `occupied=[]`；ComfyUI `/queue` 返回 running/pending 皆空。3 个实际视频经 FFprobe 核验，Blender 960×540、A/B H3 1024×576，全部 141帧、24fps、5.875s；全部原始 ZIP/PLY、旧混元庭院、旧 WAR-108 记录冻结保留。
- 本轮 Canvas Agent 真连接项目为 Unity/WAR-113 `U9Eo7EWito0VsM0xKkhBR`，不是正确本研究 Canvas。**没有向其写入任何实验节点或重启服务**；如用户需要新 Canvas 展示，先明确目标 Project ID/用户打开对应画布，再经正式 API 增量发布。当前本地 HTML 可直接审阅。
- 接下来若用户要继续探索“编辑”能力，建议独立对照强对象 **替换（餐桌→另一款式）** 或 **增加特定局部物件**，分别考察移动镜头下范围精度与几何一致性；不必重复已经成功的全局光色或简单台面材质编辑。

