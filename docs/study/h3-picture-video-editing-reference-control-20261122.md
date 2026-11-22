# WAR-117｜H3 Picture + Video 编辑参考控制（2026-11-22）

## 背景与当前实验结论

- 与 WAR-108 / WAR-105 区分：Studio11 当前 A 侘寂、B 咖啡吧台、C 赛博世界改造全部由 **Video 1 + Prompt**、未加入 Picture、相同 seed34001 / 8steps / 141f /24fps，且一轮分别完成视觉大幅重构。已有工作流与 History/源 SHA/审片在 `docs/validation/WAR-105/studio11-strong-edit-20261122/README.md`。
- 历史高斯庭院白斑场景在笼统“改善/更真实/去瑕疵”提示词下容易保留瑕疵；“明确替换对象/区域/世界观”语义更强，可作为**尚未严格单变量验证的因果假说**，不能将两套不同场景的不同提示词直接归因为“替换”二字。
- 用户希望验证额外 Picture 是否让整体视觉设计更具体，或使目标物（如咖啡机/咖啡吧台）更符合参考，而不是再次证明纯 Prompt 能大改风格。

## 历史疑问：Picture 的职责（后文已有官方与本机静态核验）

1. H3 Ref2VA 的图片可能被设计成 **实体参考 / 身份绑定**，并非任意全景 style transfer 图；原先实验中用 Picture 实体参考、视频做空间镜头参考有特定语法。**后文官方核验已确认图片可作为场景/风格 Subject 的来源**；具体风格引导效果及镜头一致性仍待真实实验，不能宣称 Picture 绝对有效。
2. 下一步先研究官方文档、示例和社区实验的 Picture+Video 共同使用方式，明确参考图片的声明形式、索引 token、绑定对象、参数限制、冲突优先级与官方明确/社区传言的层级。
3. 参考图片与原视频视角、场景内容不一致时，模型既可能仅抽取目标样式，也可能自由重构原有场景；这正是需要分离为 **风格型参考** 与 **物体型参考** 两组的原因。

## 最小对照设计（尚未运行）

| 试验 | 已有可复用基线（**不再重跑**） | 新试验唯一计划变量 | 主要验收 |
| --- | --- | --- | --- |
| A 风格 | Studio11 **A_wabisabi** 仅 Video1 + Prompt，已有 H3 成片/History | 加 **一张** 来源合法的侘寂室内视觉图；如工作流需要在 Prompt 中声明 Picture 角色，这个改动需明确记录，不假称严格单变量 | 风格图中的木色、空间气质、灯具/织物细节是否更贴近；布局/镜头是否更漂移 |
| B 物件 | Studio11 **B_coffee_bar** 仅 Video1 + Prompt，已有 H3 成片/History | 加 **一张** 外观与布局清晰的专业咖啡吧台/设备目标图；明确只变右侧餐厅，不改左侧 | 吧台功能体系是否仍形成、参考设备/造型相似度、替换边界、桌椅是否残留 |

- 输入视频使用 **同一源** `I:/BlenderAssets/Incoming/WAR105-studio11-strong-edit-20261122/Studio11_StrongTruckDolly_141f_24fps.mp4`（SHA256 `b440f6d74a4c19251bb2c24fa09feb7af89037bff44a15a26ee05599d081e6f2`）；每组同对应基线 seed、采样、Video1、帧数，优先直接复用冻参，不引入不同镜头、不同模型或人像参考。
- **实验前静态检查**：官方 Picture token 的作用是否真对全局风格图有效；当前 ComfyUI 节点是否能可靠接收；两张图的来源/许可、确切文件路径/尺寸/SHA；冻结 Prompt diff + Workflow diff。若图像只能绑定实体，应先评估 B 物件图路径，不强制为 A 支付无意义 GPU。
- **经当轮另行 GPU 授权才生成**：每组最多一次新增 H3 任务，使用 Hive 真实资源规则与 ComfyUI History，不重复抽卡，不修改 WAR-105 冻结文件。新结果直接发到经项目 ID/连接复核的 Canvas，**不另做 HTML**。
- **审片与归因**：0.2/1.4/2.6/3.8/5.4s 与两条旧基线对应对比，评价参考相似度、目标对象范围、镜头运动、门窗/家具变化和时序；记录执行时长、输出/输入 SHA、来源、模型/工作流版本、已证与未证。单次成功不是成功率测量。

## 与 Blender 镜头插件任务的关系

- [WAR-117](https://linear.app/xiangshushu/issue/WAR-117) 属 H3 Picture/Video 职责；[WAR-116](https://linear.app/xiangshushu/issue/WAR-116) 属 Blender 摄影机插件/轨迹设计。**两个任务独立，不要求 WAR-116 完成才能验证图片增强**。
- WAR-108 为先前 H3 参考视频失控/瑕疵修复研究入口；旧庭院 PLY 修复继续暂停，不能据此启动旧场景昂贵生成。
- 当前仅研究设计和任务拆分；没有新增 Picture、安装、购买、GPU、Workflow 改动或新 Canvas 操作。

## 2026-11-22｜官方机制与 Eric 现有工作流静态核验（只读研究）

### 1. MiniMax 官方确认：风格/场景引用属于 Subject，而非只能当角色 identity

- 官方完整参考规范明确：`<Subject N>` 可以表示人物、物体、环境、道具、**style**、动作；`<Picture N>` 是源图片标识，只有当图片单独作为首/末帧、关键帧、构图锚点等才在 `subject_definitions` 中另起独立 `<Picture N>` 行。
- 若图片仅定义一种**场景风格或指定物体外观**，应该在对应 `<Subject N>` 定义中写 `from <Picture 1>`；不得把参考图片宣称为视频第1帧。官方允许任务组合 `[video editing + reference generation]`，并未承诺该组合必然稳定实现像素/几何/物体精度。
- `<Video 1>` 可以表达源视频编辑、摄影机与整段时序；Video 与 Picture 分别编号。原有画面结构保留程度由具体描述表达，`fully_preserved` 等不是硬约束开关。
- 官方 H3-Base-Ref2VA 限额：最多9图、3视频（单条2–15秒，合计不超过15秒）、3音频；混合总数最多12个。此为**输入规格支持**而非效果保证。
- 官方引用：
  - https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_ref_en.md （§2.1–2.3、§3、§4）
  - https://github.com/MiniMax-AI/MiniMax-H3 （Model Variants and Input Specifications）
  - https://github.com/Comfy-Org/docs/blob/main/tutorials/video/minimax/minimax-h3-native.mdx （R2V Prompting tips：style 与 subject 可被 reference）

### 2. Eric 本机工作流已满足 Picture 物理接线前提（未实际运行新增图）

- 检查的是 Eric 的 `/home/sean/projects/ComfyUI/comfy_extras/nodes_minimax_h3.py` 中 `MiniMaxH3ReferenceToVideo`，以及 WAR-105 冻结 `A_wabisabi/workflow_execution.json`：其 node `5` 已接 `clip`、视频 VAE（node 3）、音频 VAE（node 4），源片在 `ref_videos.ref_video_0`（node 20）。
- 本机该节点可动态接受 `ref_images.ref_image_0`（对应 Prompt 的 `<Picture 1>`），图片先送 Qwen3-VL 视觉表示，在有 VAE 时也生成 H3 参考潜变量；现有 `vae` 接线满足后一条件。不需要换成 FL2VA，也不需要使用 Add Guide。
- 图像默认 `ref_image_size=match`（按目标帧像素面积等比例缩小、不会放大），还有 `max` 2048px 短边模式，可能明显更慢。**第一轮冻结 match，不同时更改分辨率、seed、采样、LoRA、长度或输入视频。**
- 本机代码中 Video 给 Qwen 语义编码的抽帧约2fps；VAE 仍编码保留的视频帧序列。图片加进来可能改变参考的注意力分配或空间关系，不能把“Video路径仍存在”误认为运动一定被严格锁定。
- 本地既有 A/B 基线：同源 Video1 SHA256 `b440f6d74a4c19251bb2c24fa09feb7af89037bff44a15a26ee05599d081e6f2`，141帧24fps，seed34001，8steps，1024×576，`ref_image_size=match`，零参考图；其真实历史与完整 Prompt 仍保留于 `docs/validation/WAR-105/studio11-strong-edit-20261122/{A_wabisabi,B_coffee_bar}/`。
- ComfyUI 官方节点参考文档：https://github.com/Comfy-Org/docs/blob/main/built-in-nodes/MiniMaxH3ReferenceToVideo.mdx 。该文档标明为 AI-generated，故**本机实际源码和冻结 workflow**优先于文档示例中的编号表述。

### 3. A/B 候选图片来源（只确认公开页面及许可，尚未下载/选定/冻结）

- **A 侘寂/天然材质候选：**Kam Idris，`A room with a table, chairs, shelves and a potted plant`，https://unsplash.com/photos/a-room-with-a-table-chairs-shelves-and-a-potted-plant--2yf0F1cXYA ；页面标记为免费 Unsplash License。优点是木质、天然光与侘寂质感；不足是局部室内构图而非全屋一致的多角度风格图。
- **B 咖啡吧台候选：**Caroline Badran，`Coffee shop counter with menu and espresso machine`，https://unsplash.com/photos/coffee-shop-counter-with-menu-and-espresso-machine-EIjG0XSRPHg ；页面标记免费 Unsplash License。优点是具有吧台、菜单与设备组合；是否具备清晰机器造型需人工看高清源图后决定。
- Unsplash 一般许可：https://unsplash.com/license 。下载前仍需检查各图片是免费版而非 Unsplash+、人物/商标/品牌额外权利，以及图中器具的可读性。不把网络缩略图或不明来源 AI 生成图当作已授权正式输入。
- 两张图片均为**候选**，未创建本地输入文件、尚无媒体 SHA 与图像尺寸；不可称为实验前置条件已全部通过。

### 4. 最小 Prompt 角色绑定（设计稿，尚未取代冻结版本）

- A：保留原 `<Subject 1>`（视频源室内）和 `<Video 1>` 的定义；新增 `<Subject 2>` 为 `<Picture 1>` 中的侘寂视觉语言（材料、色彩、细节、家具风格），明确**不以图片构图、房间大小或摄影机作为新镜头参考**；在 summary 中标明 `[video editing + reference generation]`，在 retention_analysis 中为 Subject 2 写 `attribute_transfer` 或 `weak_reference`（按实际意图），在 detailed_description 中指明应用区域。
- B：新增 `<Subject 2>` 为 `<Picture 1>` 的咖啡吧台与意式设备组合；明确取其物件类别、造型与功能布局**替换右侧原有餐桌椅**，不克隆图片背景、不改左侧客厅；按视频动态透视锚定原餐厅区域。
- 两组原 Prompt 不包含图片，所以新增**一张输入图 + 必要的引用声明**属于一个“有图且已正确声明”的实验包，**不是严格单变量**。图片效果与文字新增所造成的效应不可完全分离；如需严格归因，未来另做“同新 Prompt 无图”的附加控制，但 WAR-117 首轮不自动增加额外 GPU 样本。
- 每组限一条新增 H3；先把入选图片原始文件/许可页面/作者/尺寸/SHA、Prompt diff、Workflow diff 和 ComfyUI node5 连接关系冻结，确认 Hive 租约与用户当轮 GPU 授权后执行。直接发布正确 Canvas，不制作 HTML、不复跑旧 baseline。
- 审片维度除原订五时间点外增加：参考图中的**指定视觉特征实际出现了哪些**、有无图片带来的原场景视角泄漏、左右编辑区域越界、画面末段目标物回弹/形态跳变、推拉侧移的视差是否连续。

### 5. 静态研究阶段结论（历史记录，已由下一节实验更新）

当时已确认官方支持图片用于场景风格/物件引用、Eric 节点具备混合输入的物理路径，尚未完成正式 H3/GPU 验证。**该阶段的“没有 GPU 授权、尚未生成”状态已由用户后续的继续指示和以下真实实验记录取代。**

## 2026-11-22｜Studio11 Picture+Video 两条增量 H3 真实对照已完成

- **权威完整实验正文和冻结证据**：`docs/validation/WAR-117/README.md`。两张正式图片、原件/裁图/许可/SHA、完整 Prompt、Workflow、diff、ComfyUI History、Hive 租约与 outputs、五时点 4 栏审片均位于 `docs/validation/WAR-117/`。旧 WAR-105 A/B 基线未重跑、未覆盖；本轮只增加一张 Picture 与必要的 Subject 绑定。原 Prompt 的 summary `[video editing]` **未改成**先前设计阶段建议的复合 tag（降低混杂变量）。
- **A Picture 风格组**：同 Studio11 5.875 秒原生 Video1、seed34001/8step/141f、图像 “Kam Idris 浅木 Japandi 室内”；ComfyUI History success，291.4 秒，结果 SHA `52ba6b75e6f036a0404047359f77cd8f6d89e1a3c1066ad4b9edabe6eb6fb500`。与旧深色木屋相比，整体更偏浅木/白墙/亚麻，朝参考图转移，五时点亮度平均 +16.01/255；保留了镜头横移推进趋势和主要分区，但没有克隆原参考图构图，也未证逐帧几何锁定。
- **B Picture 设备组**：同 Video1 和模型参数，图像 “Caroline Badran 橙墙咖啡机/磨豆机照片的设备区域裁图”；History success，245.8 秒，输出 SHA `dd088d87be579c7c08fef883dc4842dcae8240ba0ba1e25793daa9c10a372031`。设备复杂度和黑金属元素有所增加，但原图片的橙色墙面/菜单板也泄漏进右侧吧台，**当前 Subject/Prompt 不能硬性限制图像只影响目标物件**。左侧原客厅/门洞与横移推进大体保留。两条 Hive 租约均已释放，无重试，ComfyUI 队列 0。
- **结论**：Picture 有视觉引导增益，但全局材质/色彩比严格局部物件替换更可靠；“物件写真包含背景”会污染局部输出，是有实际证据的下一步单变量研究入口。图片加入同时新增少量 Prompt 绑定文字，不能做严格图像独立因果归因。单 seed 单次实验不能外推成功率。
- **仍待收口**：Canvas Agent 当前目标客户端不是 Studio11，而是正在使用的 Unity 项目 `U9Eo7EWito0VsM0xKkhBR`，所以实验输出**已保存但尚未发布至 Studio11 画布**； `docs/validation/WAR-117/publish_canvas.py` 严格校验 Studio11 projectId `rfhwTAgLAH4xwzA71ryEU`，待该项目浏览器客户端实际连入后发布并回读。任务保持 In Progress，未因生成成功而标记 Done。
- **建议后续最小消融**：B 的**同一物件照片**先去背景/做主体抠图后，以保持其它参数及 Prompt 不变的方式替换 Picture，验证橙墙/菜单视觉是否消失；如仍不行，再讨论区域遮罩/更强空间控制。此轮不自动增加 GPU。

## 2026-11-22｜WAR-117 B2：RMBG 物件隔离单变量对照的最新结果

- **已完成**：原 Studio11 WAR-105 画布在 18:14:28 +08 已由 Canvas Agent 正式增量发布 WAR-117 A/B 9 个节点（旧9→18，新旧内容保留）。B2 真视频仍未发布，因为 18:25 +08 目标 Agent 已切回 Unity 51 节点；禁止误写他项目。
- 基于首轮 B 的“设备照片附带橙墙/菜单造成背景渗入”现象，将同一源照片由 Eric 已有 ComfyUI-RMBG 插件（RMBG-2.0）一次抠出咖啡机和磨豆机，橙墙/顶部长菜单移除，前景保留；RGBA 在输入 H3 前合成 RGB(244,243,239) 中性背景。未经授权**没有安装新模型**，实际读取本地现成权重。源图、mask、前景、最终参考及 SHA 全存在 `docs/validation/WAR-117/B_clean_object/`。
- 与前轮 `B_picture_equipment` 相比，H3 **Prompt 字节完全一样**（SHA `867e39f38801a53f906d35310918bc666d04ad4430abc633eef48006eaa1effb`），Video1、seed34001、8steps、模型/LoRA、尺寸/帧数全部相同。工作流只换第21节点图片文件名和第15节点输出前缀。消融更接近严格的“图片像素”单变量。
- RMBG 推理一次 ~46.6s；H3 推理一次 **294.1s**，History success/completed，输出 `B_clean_object_H3.mp4`（SHA `5c544e5f318a5bf6deaca62e950377bbb4bf86eed72fd28b7855409b85e9dc8f`）。两份 Hive lease 均释放、最终 ComfyUI queue 空，无重复抽样。
- 五时点（0.2/1.4/2.6/3.8/5.4s）六栏真视频抽帧：橙棕后墙**显著减轻/恢复中性浅色**，吧台咖啡机、磨豆机及高脚椅仍保留、镜头横移推进的大趋势保持。量化辅助固定上右咖啡区域暖橙色像素占比从 48.07% 降到 21.74%，**相对下降 54.77%**；这不是墙面精确分割，只是受家具和设备干扰的颜色代理。菜单板依然存在，且 Prompt 明确要求 menu board，因此其出现不应全归为照片泄漏。
- **结论/产品启发**：Picture 可以有效定向物件视觉，但整图背景会泄漏；指定物件宜先做目标主体抠图/中性背景，保持 Video1 提供空间摄影参考。清洁图只改进视觉作用范围，不代表严谨产品外形/逐帧构图控制。下一阶段若需精确物件边界，研究遮罩或分区域合成，不再简单追加整图或靠负面词硬限制。
- 权威实证：`docs/validation/WAR-117/README.md`、`B_clean_object/history.json`、`outcome.json`、`B_clean_qc_6cols_5times.jpg`、`orange_proxy_5times.json`。后续只需连回目标 Studio11 项目，用 `publish_clean_canvas.py` 增量发布 B2 的输入/对照/视频、回读验收。原 Canvas 已发布的 A/B 保留。

## 2026-11-22 20:19｜WAR-117 阶段收口与未来接续

- 正式 Studio11 画布 `rfhwTAgLAH4xwzA71ryEU` 已补发最后 B2 的6节点并回读 `PASS_READBACK`；画布合计24节点；前两轮 A/B 和旧 WAR-105 全部保留，发布回执 `docs/validation/WAR-117/B_clean_object/canvas_receipt.json`。
- 用户决定**本轮 Ref 视频实验暂止**。WAR-117 已完成官方机制研究、A风格和B设备增量视频、B2去背景消融、真实ComfyUI/Hive证据、五时点检查、数据冻结与Canvas发布，当前范围可以完成收口。
- 后续有明确需求再回来研究其他视频参考方式、风格变化或复杂编辑；届时以本轮Prompt/工作流和SHA为已有基线新定义目标/变量/成本，而不是自动延续GPU生成。关键限制仍是：图片对视觉属性有用，但非硬遮罩，且模型可能把图中背景带入输出；抠除背景显著缓解本样本橙色泄漏，但不保证精确替换物件或严格锁定运镜。
