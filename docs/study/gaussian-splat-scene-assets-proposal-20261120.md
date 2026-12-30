# Canvas Lab｜现成 3DGS 场景素材拍摄路线 · 候选方案（2026-11-20）

状态：**用户已批准研究路线，WAR-105 S0 庭院最小拍摄实验已完成，后续 Collision Mesh 与其他样本尚未执行**。本文原为候选方案；研究进展以文末新增更新及具体实验 README 为准。研发主机 Eric。所涉 Linear 任务：WAR-104 已完成基础原生 3DGS 验证；WAR-96 Qwen→Agent Scene Layout 仍独立进行；WAR-100 HY-World 桌面研究已完成。

## 背景与假说

用户在审阅 Blender 5.3 原生高斯渲染的庭院画面后指出：Qwen → Agent 白模重建仍在早期，而现成、可下载的 3DGS 场景可能大量存在；因此应将**可复用现成高斯场景**纳入 Canvas Lab 视频场景方案。此次庭院源文件据用户说明来自**混元官方提供的下载样例**，本地源已冻结 SHA-256；**源素材下载 URL、对应模型版本与可重分发/商业授权尚未独立核验**，不能仅凭出处推定获生产商业授权。

技术假说：与其每次都由 Qwen 生图、DA3 估计深度、Agent 在 Blender 重建所有物体，不如先搜索并选用适合剧情的 3DGS 场景作为**视觉环境**，在 Blender 5.3 中自主选择机位、用简单代理几何建立角色与可交互道具的必要支撑关系，输出真实构图参考给 H3/Director 流程。由此最先获得视觉质量/准备时间收益；不宣称自动得到 Game-ready 场景。

## 路线职责边界（并行而非互斥）

1. **现成 GS 素材路线（本候选）**：目标是低成本使用已存在的视觉空间。优先真实空间扫描与已生成的高斯世界，支持机位选择、简单环境裁剪、动态角色及可移动道具的前景代理处理；首先服务影片场景/背景。
2. **Qwen→DA3→Agent Blender（WAR-96）**：目标是通过指定参考图恢复所需空间布局与独立可编辑对象；用于剧情空间强约束、没有可用成品场景、特殊镜头和游戏需求。仍在验证重建忠实度；不因 GS 画面漂亮而终止或替换该路线。
3. **生成自己的 3DGS（HY-World 等，WAR-100）**：是上游**场景生产方式**，与“现成素材是否可用于拍摄”分层。下载/在线导出后的 3DGS 仍经过同一导入、机位、混合渲染评估。当前不重新投入本地多 GPU 推理。

## 场景三层表达（候选结构）

- **V：Visual Environment（视觉层）**：GS/PLY/SPZ，负责背景、静态环境纹理与可巡游机位；记录单位、坐标轴、推荐/禁用机位、缺失天空、飘点与裁剪区域。
- **G：Geometry Proxy（轻几何层）**：少量可编辑 Mesh：地面、墙面、门洞、桌面、桥面、台阶、角色落脚区、前景遮挡面和镜头限制；服务角色位置、路径、镜头/遮挡验证及投影。先人工/Agent/规则构造，不要求 1:1 自动还原整场景。
- **A：Actors & Action Props（主体/动作层）**：人物、可移动道具、导演 Blocking 与镜头；保持独立 Mesh/骨骼/动画。需要可互动的物体必须在这一层有实体，不能把高斯点默认视为有碰撞体。

### 关键可用性限制

- 原生 3DGS 渲染不自动拥有独立语义对象、完整表面、可靠尺度、碰撞、正确场景光照与动态物体控制。
- GS + Mesh 同图 **已通过最小测试**；但角色前后景真实 Z 遮挡、接触阴影、人物照明/景深、遮挡边缘在实拍工作流中**尚未验证**。要单独做正反遮挡、地面接触与穿透检查。
- 高质量 GS 仅在原始扫描覆盖或生成模型推断合理的相机体积中成立。新镜头可出现空洞/浮点/反射错误；要测试不同机位、俯仰、前进移动，而不是只选最佳单帧。
- 视频 H3 接收 GS 渲染作为场景参考的可行性为候选，尚未验证 H3 是否遵守指定投影/多镜头连续性。不要将成功渲染 Blender 图与成功输出 H3 影片混为一谈。
- 已有场景的许可必须单份核对：下载许可、演示/商用、署名、人物/品牌、衍生权、再分发，与生成模型的许可可能不同。

## 现成资源候选（以官方页面为证据，先只读筛选）

| 来源 | 可用素材/价值 | 授权或范围检查 |
| --- | --- | --- |
| 腾讯 HY-World 官方及用户已有样本 | 已有庭院 PLY 通过 Blender 5.3 原生实测；可做基准 | 该样本确切资源页与授权尚未核对；仅作为内部研究 |
| Polycam Explore | 真实空间扫描/高斯素材目录、可下载的社区模型 | 官方说明可保存内容适用 CC BY 4.0，使用时留存作者和来源；逐件核对能否下载及属性 |
| SuperSplat Collection + Editor | 社区 splat 与独立编辑器；可删除浮点、裁剪、对齐、制作镜头动画 | 每个下载样本核对来源、真实许可；编辑器 MIT 许可不等于所编辑素材可商用 |
| Smithsonian 3DGS | 有 CC0 高斯资产，可做许可清晰的技术回归测试 | 多为展示/对象，不代表有大量可拍摄完整建筑空间 |
| SceneSplat-7K | 7,916 个室内 3DGS 的规模级研究集合 | 官方数据卡明确**非商业学术/研究**，需同意子数据集授权；不作为可直接商用场景库 |
| Scenario 3D Collection (Hunyuan) | 393 样例，其中 31 套 HY-World 2.0 3DGS PLY/SPZ | 需授权访问；各模型专用 license，且标注不可用于 AI 训练、地域限制；不直接推广到生产 |

核对链接：
- Blender native GS: https://code.blender.org/2026/10/splatting-the-gaussians-into-blender/
- Polycam 权益：https://learn.poly.cam/hc/en-us/articles/27646853145748-Usage-Rights-and-Ownership
- SuperSplat 编辑器：https://developer.playcanvas.com/user-manual/supersplat/editor/
- Smithsonian 3DGS：https://3d.si.edu/gaussian-splatting
- SceneSplat-7K：https://huggingface.co/datasets/GaussianWorld/scene_splat_7k
- Hunyuan 示例集合：https://huggingface.co/datasets/scenario-labs/3d-collection-hunyuan

## 推荐最小实验（先试拍，不做大架构）

阶段 0（无新下载/无推理）：**复用庭院**，原本两张可用机位之外再测第三个侧后或推进机位，记录可用角度/坏区、顶点数与帧耗时；设置简单地面、石桥/台阶代理和一个标准高度的人形/立方体；验证角色前、后、跨深度移动，测试遮挡、接触关系，保存两组 A/B 原图。准备**静态高斯 + 代理 Mesh + 主体 Mesh** 的独立 .blend，绝不修改旧 KIRI 与原始输入。
阶段 1（公开资产筛选）：人工挑选 **2 套**不同主题、具体可下载且逐件许可明确的场景（例如一室内、一街景），总共 3 场景；不为了数量批量下载。优先一个可信 CC BY/CC0、一个带真实多视角覆盖的资源。每个场景记录文件 SHA、出处、许可快照、点数/文件大小、场景空洞与可用摄影机范围。
阶段 2（视频可用性）：对 3 个场景尝试各 2–3 个镜头、单个人形/道具代理，检查前后景 occlusion、视觉接触、导演构图、保存重开、图片质量/预计操作时间和内存/显存。把输入、修改、失败、渲染和耗时统一发布到独立 Canvas 实验区。**H3 5–8s 真实视频只在明确授权 GPU/付费推理后单独验证**。
阶段 3（如果前面可用）：形成最小 Scene Asset 清单/manifest（ID、来源、license、格式、blob SHA、坐标/尺度、coverage、代理 Mesh 路径、推荐相机、禁区、性能基线），才考虑接入 Canvas Lab 资产选择/Director Plan；暂不修改生产 Schema 或代码。

### 判定口径（候选）

- **视觉**：至少一室内、一室外样本能在 ≥2 个不重合、导演可用的相机位保持基本空间一致，且没有会破坏镜头的明显未修复空洞。
- **互动**：对一项简单人物路径/接触和一项前后景遮挡场景给出实际渲染证据；不以红色方块的同图出现代替遮挡验收。
- **效率**：分别测查找/授权、导入、机位选择、Proxy、渲染、审阅耗时，并与 WAR-96 现有样例的准备时间作**同任务范围**对照。
- **许可**：每个样本都具备具体来源和授权，不把社区可见/免费/可下载当作可商用。
- **不通过条件**：大量镜头不可用、Proxy 几何工作量逼近重建、动态遮挡无法稳定合成、许可无法确认、资源过大导致现有机器性能不可接受。

## 已实测资产与下一步

- **WAR-104 原生 GS 验证完成**：Eric `docs/validation/blender53-gaussian-native-20261120/README.md`，原始 PLY 1,801,850 splats、点云原生导入/保存重开 + EEVEE 渲染通过。用户已在「无限画布 3」看到两张庭院机位。
- 用户已明确批准推进研究；保持 WAR-96 的 016、WAR-100 结论及现用 Blender MCP 实例池互不影响。

## 2026-11-20 执行更新（WAR-105 S0）

- **已运行**：独立 Blender 5.3（不动默认 MCP 5.2.3）在现成 180 万 splat 庭院中放入 6 Mesh 人形 + 1 粗地面代理；A/B/C 三机位、人物近中远、GS/纯人物对照共 12 帧，另对两个石板路候选落脚点各做 A/B/C 机位共 6 帧；有真实 Blender PNG、时间日志、参数、.blend、 SHA；重新打开 .blend 验收通过。
- **观察**：GS 对人物有前后遮挡，最初站立位置不可靠；用图片石板路像素反查 splat 位置后外观改善。仍无真实单位、Ground Truth 地面 Mesh、角色接触/碰撞或连续镜头。C 近景机位裁切不佳；不能表述为可拍摄成片验证完成。
- **权威证据**：Eric `docs/validation/WAR-105/s0-gaussian-hybrid-yard-20261120/README.md`；两张联系图和所有 960×540 PNG，原始数据未更改；正式 Canvas Agent API 发布成功，画布 `coD6mFizSohl4Bl0sx_mm` 从 46/41 更新为 52 节点/46 连线，已保存 `canvas-receipt.json`。
- **公开素材候选已核对资源页，尚未下载和实测**：
  - 室内：[Table Tennis Room](https://superspl.at/scene/0d9e613b)，ethan3111，14.26 MB、约 1.2M splats、页面标注 Download CC BY 4.0；适合无遮挡地面/运动 Blockings 简单对照。
  - 隧道街景：[Leake Street Graffiti Tunnel](https://superspl.at/scene/de67a02f)，artfletch，55.64 MB、约 4M splats、Download CC BY 4.0；作者主动提示浮点噪声，留言提到尺度不正确，因此适合验证清理和尺度配准。
  - 两样本允许下载与 CC BY 4.0 标记是**页面观察**；落地前要保存原作者与授权快照、署名、二次利用范围与实际可导出的原始 GS 文件。不要把网页预览等于已拿到 PLY。
- **新发现的先验技术路径**：PlayCanvas [`splat-transform --collision-mesh`](https://developer.playcanvas.com/user-manual/splat-transform/collision/) 支持真实 GS → sparse voxel + `.collision.glb`，室外使用 `--voxel-floor-fill`，但其文档明确提示**GPU-only voxel/collision features**；当前尚未生成 mesh。下一步先检查实际 Eric 4090 GPU 设备/ Hive Resource 规则与资源窗口并单独取得推理计算授权，或研究 CPU 替代；**不因文档存在而默认执行 GPU 工序**。
