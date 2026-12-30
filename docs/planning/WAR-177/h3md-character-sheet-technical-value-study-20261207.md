# WAR-177 · H3MD Character Sheet Designer 技术价值与专业方法研究

日期：2026-12-07。状态：静态研究完成，待用户讨论；不是生成验收、采用决定、整合设计或代码实施。
范围：普通着装角色的视觉资产。依据 WAR-177 最新优先条目、WAR-170 D7；不安装、不提交生成、不改代码、不改服务、不下载图库或模型。

## 1. 证据与版本

- 上游：https://github.com/1113800942/ComfyUI-H3MD-Character-Sheet-Designer ，main commit API 返回 789472204d7511744345dc347c1ae3ded6c07a43，committer 2026-12-07T05:56:40Z，tree 55c151591da653c88fc4663590a1d1e0b56ceb73。README/示例版本 0.13。源码读取为当次 main；未来真实试验需固定 commit 和实际权重 hash。
- Eric 现行独立工作树 /home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204，HEAD 3eb108fb8b1dea36f4233cdb835551e0064b1b8d，已有并行 WAR-174 未跟踪证据/候选；不触碰。正式服务工作目录 ~/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1（systemctl show，只读）。根目录 canvas-lab 是另一旧工作树 7f949537，历史 PoseAtlas 证据及 D7 冻结文档在此；不能把根目录 HEAD 当成新版 HEAD。本报告保存根目录 docs/planning/WAR-177，和既有 D7 文档入口一致。
- Linear：https://linear.app/xiangshushu/issue/WAR-177 与 https://linear.app/xiangshushu/issue/WAR-170；历史 WAR-46/47/48/51 都 Done。
- 证据标记：F=源码/文件/历史验收记载的事实；A=作者或模型方宣称、源码注释所述试验经验；I=本研究推论或建议；U=本轮未经实测或尚未查实。F 不等于生成效果成立。本轮没有复跑历史验收；没有打开 Hive GPU 或验证在线 object_info/显存；本机文件存在不是当前 Hive 可执行证据。未做系统性社区样本调查，不能把作者截图或仓库新旧当效果评价。
- 上游关键源码（均为上述仓库 main）：csd/nodes.py L88-101、L377-489、L490-572、L574-750、L877-961；csd/prompts.py L92-192、L347-602；csd/spec.py L75-140、L218-297；csd/imaging.py L595-731、L779-842；csd/atlas.py、csd/poses.py、csd/expressions.py、csd/report.py；README.md、NOTICE.md、example_workflows/H3MD_Character_Sheet_Designer_0.13.json。并检查 PE 插件源码及 Eric 现有 PE 本地实现。参考图效果未实测；不是对每个 JS/UI 路径的全面审计。

## 2. 主要结论与价值清单

|方法|分类|潜在价值|证据/限制|
|---|---|---|---|
|先建立全身基准，再派生视图|通用专业方法|极高|F：同一基准图直接派生，非连续串联；U：身份、比例一致性|
|参考图职责分离与编号绑定|通用方法 + Qwen 适配|极高|F：角色/衣服/姿态/背景/道具等不同语义，图序必须对应；U：不同风格、复杂叠穿|
|PE 的专用知识与模型|Qwen 专用适配|极高|F：模型读图片、改写指令；U：Agent 等价性|
|人偶结构和人物外观分离|通用方法 + 模型经验|高|F：角度人偶/姿态图；U：准确角度、非站姿|
|脸发分割、单独身份参考|图像处理 + 模型经验|高|F：SegFormer + 局部身份输入；U：增益是否独立于 LoRA|
|DWPose 关键点裁剪|通用图像处理|高|F：识别后按解剖比例裁剪；U：坐卧、遮挡、风格化鲁棒性|
|固定表情基准 + LivePortrait|通用专业方法及可选独立工具|中高|F：表达变化后处理；U：侧脸/非写实/幅度|
|PoseAtlas 读取|普通工程封装|中低|F：旧 Canvas 能力范围更宽；素材仍有独立许可|
|LoRA/2、8、25 步与触发词|模型专用配置|待验证|F：固定组合与默认值；A：作者经验；U：因果贡献、适合 24GB|
|工作流/面板/报告/拼图|普通工程封装|低至中|F：单节点动态图、保存逐格产物；复现原则值得借鉴，不建议搬 UI|
|RefMod / 4K / 云端变体|下游适配或工程封装|待验证|F：条件调用；U：真实收益/Tela 兼容|

结论 I：不预设安装、整体采用或移植。最值得后续验证的是基准图派生、参考图分工、PE、姿态控制和身份参考。多视图不是三维重建，也不等于身份、衣服、背部事实已验证。

## 3. 人物基准图、多角度和专业制作方法

F：单节点 H3MDCharacterSheetDesigner 的 INPUT_TYPES 只声明 sheet_data STRING，输出 sheet IMAGE、cells IMAGE、report STRING；示例 JSON 只有一个节点、无连接。真实生成图由 nodes.py 的 GraphBuilder 在执行时展开，非一组已公开的固定手工工作流；辅助 image_* 函数不代表注册了图片端口。主干共享模型加载，分普通和 pose model；每张图经过 TextEncodeQwenImage21、EmptyLatentImage、采样、VAEDecode，并按需裁剪/放大/拼接。作者没有实现新的扩散算法。
F：基准先画全身，后续侧面、45°、背面/姿势从同一原始基准派生；Hero+4 先全身而非先半身，半身直接裁剪可保鞋子信息。普通基准 seed=spec.seed，派生 seed=spec.seed+i+1；源码说明同噪声可能导致过锐/饱和（A）。单格重画复用基准，基准重画时其派生及共用裁剪格重画，特写板共用独立基准；表情板共享基准并做表情处理。图序、请求、seed、cell、基准和报告被保存。旧版多格一次性生成模板仍在 prompts.py；现行主路径以逐格生成、程序化拼图为主，不能把历史模板误当全部现行机制。Head 2×2 的实际布局为前/45/侧/背的半身裁剪，不是旧模板的双向头部转角。
I：身份锚（脸发/身体稳定特征）与具体造型基准（服装、状态、体型、配饰）要区分。全身基准记录鞋、下装、身高比例及轮廓；中性光照、干净背景、站姿、固定镜头、明确非对称特征、全身头脚完整、比例一致是人物制作专业原则。全身→半身裁剪避免重新想象脸发/衣装，但低分辨率小脸不能凭放大变成真实细节。多角度是同一设计的表达，不需要重新决定角色，后视不可见结构只能是候选推断；不能从生成图倒推小说原文。
A：作者称保持同人、同衣、同地；代码注释称极窄画幅会拉长颈部，Turnaround 用 9:16 单格，过度保持原图比例措辞可能锁住姿势，红框辅助曾被画入成图所以关闭。不能视为定量规律。U：脸部/服装/道具非对称、背部细节、跨格比例和色彩的一致程度，需盲评。单图不应以“同 seed”替代身份约束。

## 4. Qwen Image 2.1 多图参考、姿态、服装

F：普通基准按角色、姿态、服装（整套或具体 slot）、背景、道具、其他细节组织参考。首格若以 pose 为画布，其图序可不同：姿态图作被编辑画布，人物参考仅供身份，服装图给款式/颜色/面料，背景图给场地，并指明保持构图和相机。后续派生通常基准图1 + 姿态或角度人偶图2 +（特定侧面/姿态）脸发裁图末位。同一批参考依序进入 PE 和编码器 images.image_N；输出尺寸由工作流控制而非 PE 决定。PoseAtlas 是普通参考图路径，DWPose 用于生成之后的裁剪，而不是这里的 ControlNet 生成控制。
F：角度人偶来自 Blender/MakeHuman/MPFB（NOTICE 称 CC0 基础网格）。侧面指明身体、肩、脚、头的方向，只见一眼；背面要求背向镜头、避免回头；45°专用直接提示词和 twisting_02 人偶，部分侧/姿势额外输入脸发切图。分割模型取 hair 2、face 11 类并置于白底。BFS body swap/Anime consistency 只用于 pose/side 分支；背面一般不加脸，除非姿态覆盖视图触发条件。作者模板中存在专门针对写实、衣物残留的强化措辞，本研究不把这些当通用默认。
I：用可观察的目标替代“转一点”“保持一切”：相机是水平还是俯仰、头与躯干转向是否一致、左/右以画面或人物自身为准、脚尖与视线、姿态关节关系、对称/非对称附件。仅改变目标属性，其他锁定；但不要用会与动作冲突的“保持原姿势”。服装参考宜去除无关人物/包/文字，区分整体造型和单件，明确原衣替换范围而非叠加。姿态图与人物、衣服参考的角色不可混用。Qwen 官方最多10张参考；ComfyUI 文档称编码器16个槽、官方编辑模板前10槽。实际已注册工作流上限以本地契约为准，不能把节点槽位等同经过验证的模型上限。
U：纯文本转角 vs 多角度工具 vs 人偶 vs ControlNet（现有权重文件）在同一人物上的相对效果；整套服装与部件参考冲突；遮挡与身份分割损失。

## 5. PE：不是单纯扩写提示词

权威外部资料：
- https://github.com/QwenLM/Qwen-Image-2.1/tree/main/prompt_rewrite
- https://github.com/QwenLM/Qwen-Image-2.1/blob/main/prompt_rewrite/prompts/system_prompt_edit.txt
- https://github.com/QwenLM/Qwen-Image-2.1/blob/main/README.md
- https://github.com/Comfy-Org/docs/blob/main/tutorials/image/qwen/qwen-image-2-1.mdx
- https://github.com/xiaowuapple-pixel/ComfyUI-Prompt-Enhancer/blob/main/qwen_image21_pe.py （本次查阅 L815-837、L921-1090、L1461-1825 等）
F：官方 PE-T2I 和 PE-I2I 为针对任务微调的 Qwen3.5-VL 9B 模型，不是扩散主模型内部的必须环节。I2I 同时看实际输入图片与指令；T2I 从文本规划；使用各自系统提示词，输出结构化改写结果及画幅信息，节点负责提取字符串及失败状态。官方 README 还明确通用未微调 VL 未必按同一 JSON 契约输出。
F：H3MD 硬检查 QwenImage21PromptEnhancer + QwenImage21PELoaderGGUF 节点是否存在。默认 heretic Q4_K_M T2I/I2I 与 mmproj，GPU offload=-1、16384 context、thinking=true、plan tokens=-1、生成后卸载可配置。逐格 request + 实际同序图输入，Task Auto by images、PE seed=spec.seed mod 0xFFFFFFFF、cache true、目标2.5MP/auto ratio、prompt count=1，取第一个输出字符串；固定 LoRA trigger 前置，编码器 negative_prompt 为空、resolution=1024。画布尺寸由生成图 gw/gh 决定，未消费 PE 尺寸建议。PE 所需是该插件实现约束，不是模型理论必需。45°特例、部分特写基准及已缓存重绘走直接编码；不能说所有格都走 PE。H3MD 自身重绘 key 由请求、图片标识、slot、基准 seed 等构成，并非完整图内容 hash。依赖 PE 自身缓存更严格：其 qwen_image21_pe.py L815-837 hash 任务、prompt、system、sampling 和有序图像量化字节，缓存命中跳过推理；模型名而非权重 SHA、视觉预处理等仍须核查。插件改写与重绘复用属于两层不同缓存。U：重写按钮是否一定绕过 PE 自身缓存（源码显示 Use Cache=True，可能再次命中；未跑）。
F：Eric 已装不同实现 ComfyUI-Qwen-Image-2.1-Prompt-Enhancer（commit fe166a199d3d1f2397a97bab230ae74657fc5c09），本地 nodes/prompt_rewrite_nodes.py L217-335：QwenImage21_EditPromptRewrite 以 CLIP 载入，按图槽顺序构造视觉块，clip.tokenize/generate/decode，解析 JSON，返回 positive/negative/wh_ratio/ratio_follow/thinking/parse_ok。PE 的 T2I/I2I INT8 ConvRot 权重在中心模型目录可见。此接口不同于 H3MD GGUF 节点；不可仅凭同名判断兼容。当前 native Qwen JSON 无 PE 节点。H3MD 使用 heretic 社区权重与官方微调权重并非同一二进制；效果/许可须分开。
I：PE 的专业知识可总结为明确视觉任务类型、参考图编号/角色、目标属性强度和非目标属性保持；按局部编辑 vs 新构图决定扩写程度；用图作为身份依据而非重写五官；避免从不可见区域编造确定事实；语言与图内文字语言分别控制；把人物外观、材质、镜头、布局写成可观察且模型可执行的指令。Agent 有作品知识和用户语义，可决定应当生成什么、什么要保持；PE 是特定扩散模型语言适配器，可根据实际图片做低层改写。不能凭 Agent 模型更强断言可等价替换微调模型，也不必把业务决策交给 PE。若 Agent 无法实际看图，和 I2I PE 的比较不公平。
建议后续 A=现有 PE/原版 PE（分别注明权重和接口）、B=Agent 看同图按官方知识直接给最终 prompt、C=Agent 给专业意图再 PE。固定图顺序/内容、基准、扩散模型、seed、采样、尺寸、LoRA；记录最终 prompt 和触发词、重写延时/图像时间、显存、失败/缓存、身份/姿势/服装/风格。不在本轮选择 A/B/C。若固定模板已经稳定，直接 prompt 是值得验证的第四种基线。

## 6. 依赖的用途、必要性与本地存在性

|上游配置|用途|必要性（原版当前路径 / 方法层）|
|---|---|---|
|UC BF16 2/25步、Turbo BF16 8步、Qwen3VL8B、VAE|图像生成基础|模型/编码器/VAE 必须；这几个特定 checkpoint 非通用必需|
|2-step LoRA|加速|2步档要求；8/25不需要|
|8步 Turbo Euler 固定 sigmas|采样|与 Eric edit-turbo JSON 的8个区间相同；Eric 是 INT8 ConvRot 非 BF16，不能直接等效质量|
|detailer 0.6、low-resolution slider -2|细节、质感增强|默认开启但可配置；强写实 trigger 会偏置风格，独立增益 U|
|8步 uncensored LoRA 1.0|作者的特定模型配置|不视为普通角色任务必要，不建议预设|
|BFS body swap 1.0、Anime consistency 1.0|姿态/侧面人物替换与一致性|BFS 配置缺失会停跑；Anime 缺失跳过并报告；两者真实独立贡献 U|
|SegFormer B2 clothes|分离脸发身份参考|有对应侧面/姿势且 face ref 时原版硬依赖；方法不要求特定分割器|
|DWPose DWPreprocessor|关键点裁剪|裁剪布局硬依赖；不用于此路径生成姿态控制|
|TE-Speed-VOSR2|细节 1x 或裁剪放大后 Lanczos 缩放|detail pass 可关闭/缺节点跳过，但裁剪放大分支显式调用；不可简单宣称全部可选|
|TE-Speed-SeedVR2|4K替代放大|可选；4K 复用已有结果不再生成|
|LivePortrait / YuNet|局部表情处理|表情路径可选，权重另需；未发现可靠侧脸/风格化验收|
|KJ SageAttention / ComfyUI-GGUF|性能/低显存|可选配置，不等同质量增益|
|PoseAtlas / H3 RefMod|图库扩展、特定下游导出|均非必要；RefMod 要对应节点和 H3 video VAE，Tela 是否消费 U|

F：Eric 本机中心 models/comfy 文件枚举（只读、有限深度）：qwen_image_2.1_bf16、turbo_int8_convrot、vae_bf16、qwen3vl_8b_int8_convrot、PE-T2I/I2I int8_convrot、fun_controlnet_union BF16/INT8、character-sheet-qwen-image-2.1-edit-lora-e9 已存在。最后一个是我们另有的潜在对照基线，并非 H3MD 默认 LoRA。未见 H3MD 指定 BFS/Anime/detailer/slider/heretic GGUF 同名文件，不能排除其他路径、别名或 Hive。custom_nodes 可见 PoseAtlas、Qwen PE、qwenmultiangle、QwenAnglePrompt、ComfyUI-VOSR2、ComfyUI-SeedVR2_VideoUpscaler、KJNodes；没有枚举到 H3MD 指定同名 GGUF PE、TE-Speed-VOSR2、TE-Speed-SeedVR2、controlnet_aux 目录，不能据此断言其节点缺失，尤其 TE_MAN 二进制/其他路径可能注册；未查询运行态节点，未确认 SegFormer/LivePortrait 权重完整性。无 GPU 运行。
F：上游 AGPL-3.0-or-later，NOTICE 说明模型不随包分发、LivePortrait/YuNet 相关代码 MIT、角度人偶基于 CC0 网格、PoseAtlas 素材版权归原作者；SegFormer B2 clothes NVIDIA Source Code License（源码注释称非商业许可），BFS README 标 MIT，Anime LoRA README 标 Apache-2.0，具体版本与权利须逐项核实。可学习一般方法，不能把全部代码/模型/素材许可当同一个许可；不批量下载或复制图库。

## 7. PoseAtlas 历史能力与上游对照

F：Eric ComfyUI-PoseAtlas HEAD d0457110dd11a3c7a962d1dcba7ae353ef569aa4。web/atlas/index.json 计数：pose 1439、costume 1407、portrait 1499，合计 4345 条索引（不是独立姿势数、也不是完整图片可用数）。full_sexy 80组、full_std 73组各有 front/diagonal/side，H3MD atlas.py 过滤到这两系列三角度，即当前索引 459 张姿势参考；排除 duo/upper/high/low、portrait；costume 全套索引（slot outfit），读取已有图片、不复制；pa_+文件名 stem，内存缓存 index、按路径取图。内置另一套作者生成的人偶/服装图库，pose_words/pose_sentence 给文字描述，但当前具体 graph 的派生 prompt 分支不保证每个 pose 的文字都消费，不应据目录存在断言全部使用。
历史依据：
- WAR-46 https://linear.app/xiangshushu/issue/WAR-46 ：Loader 冒烟，输出 IMAGE/MASK/STRING。
- WAR-47 https://linear.app/xiangshushu/issue/WAR-47 ：图库选择、持久化、跨镜头复用，旧文档 docs/validation/XIA-47-poseatlas-canvas.md；metadata 存 index/id/collection/label，原图上传，不以缩略图冒充。
- WAR-48 https://linear.app/xiangshushu/issue/WAR-48 ：commit fe9ec31d，docs/validation/XIA-48-poseatlas-agent.md，真实旧工具 pose_atlas_search/get/insert，三语关键词、角度与分类筛选、候选排序、同姿态其他视角、原图/深度可用性，失败不虚构，不自动插入。
- WAR-51 https://linear.app/xiangshushu/issue/WAR-51 ：commit dd6a087e，docs/validation/XIA-51-poseatlas-native-facets.md；Pose/Costume/Portrait、分类/季节/分区/发型、同姿势角度聚合、深度按需单张、历史有 API/Playwright/Loader 成功记录。另有 3af97afe 初始整合、bcfcff9d 角度聚合。
F：现行主线仍追踪 comfyui-gateway/src/pose-atlas.js/test，旧资源未消失；对 packages/plugins 做 git grep 未命中 pose_atlas_search/get/insert、PoseAtlas 或 pose-atlas-picker。现行原生入口/旧 Agent 工具没有静态发现，不能据此断言所有运行态入口均不存在。旧 Gateway 路径不等同现行原生能力，不恢复旧 Gateway。
I：H3MD 的增量不在图库检索本身，而是把姿态/服装参考准确带入多图人物生成并按格消费。历史资源和检索能力范围更广，应优先考虑方法复用，是否恢复入口留后续讨论；深度/线稿对 Qwen 是否更有用还未实证。

## 8. 现有 Qwen 与 Agent 对照

F：现行主线保留 image-qwen21-t2i/edit-turbo/angle/inpaint/outpaint JSON、registry、native local-workflows、workflow-catalog.ts。edit-turbo graph 使用 Qwen Turbo INT8、Qwen3VL8B INT8、VAE、TextEncodeQwenImage21、QwenImage21Cache、CFGGuider、RandomNoise、Euler/ManualSigmas、SamplerCustomAdvanced；angle 另有 QwenMultiangleCameraNode + QwenAnglePromptConcat；inpaint/outpaint 另有掩码和裁剪等。native workflow-catalog.ts L318 实际调用 reorderQwenEditFiles/reorderQwenEditPrompt，local-workflows.test.ts L125-126/L557 有有序图槽测试。旧本地 edit 的目标图/参考图重排规则不能直接套用 H3MD 图1约定；必须同时审计图片和文字。现行 local-workflows.ts resultFile 仍检查登记的单个输出。H3MD 多格及报告消费能力不应假定现有支持。
F：entity-skill/SKILL.md 已要求身份消歧、时序状态、关系/认知、视觉资产充分性、候选/事实分离；D7 冻结文档明确 T6 构造规格、T7 按采用/授权制作资产、T8 导演按实际需求消费，不生成全部被提及对象。现有 Agent 可获得作品知识并组织任务；未证实新实体 Agent 已具有专用视觉资产交付流程或对 PE/姿态工具的真实消费能力。研究只提供专业知识参考，不提前定义 Skill、业务 schema、API 或具体整合。
I：现有 Qwen 单图、多图、转角能力已经覆盖基础生成，真正增量是人物制作的专业意图、同一基准的派生控制、拆分身份/姿态/服装参考、失败后的局部调整与图像后处理；不是再造生图工具。应将高质量资产与正式角色身份/时点状态分别理解：作品未描述的外观是设计候选，生成失败不回滚实体事实。导演需要可用单张图及来源，而非强制整张 sheet；角色表情/造型需按场景与状态区分。此处仅为专业方法结论，不是实现契约。

## 9. 风险、限制与后续验证候选（未授权，不执行）

- 基准错误传播：所有派生依赖同一原图，错误服装/鞋/身形会被强化；基准采用前检查，未知背面不冒充已知。跨图漂移与累积误差不同。
- 姿势/角度非几何约束，写实触发词、LoRA 和分割器可能限制动漫/3D/插画风格。对称镜像会破坏非对称饰品；同时用多个参考会发生属性串扰。
- 裁剪算法 CSDCropFraming 挑关键点较多人物，肩髋差为尺度，头顶约 S-0.72D，half/bust/portrait 下界 0.63/0.45/1.35D，预留5%；缺肩髋、髋在肩上方即报错。不是精确人体测量或通用坐卧方案。特写脸/手/脚关键点缺失同样失败；放大会产生估计细节。LivePortrait 侧脸检测与表现范围未证。
- PE 推理与模型重复装卸可能主导总时延，尤其短步生成；H3MD 默认 thinking、计划不限。作者的重绘 key 不是内容级追溯；实际重写是否绕过两层缓存、模型文件变化时是否失效须验证。源码注释中的实验成功不当作基准数据。
- 新项目缺充分独立验证；LoRA/模型许可、显存峰值、长任务可靠性、缓存与生成报告完整性、H3/Tela 真实消费都未证。

后续候选优先级（待用户讨论，不是实施计划）：
V1 高：固定现有 Turbo、参考图/seed/分辨率，比较 A 一次性多格、B 独立文生/编辑、C 同全身基准派生；使用普通写实和非写实原创角色，包含非对称饰品/服装与鞋。判据脸部身份、全身比例、头/肩/脚方向、衣装颜色/款式/纹理、背面合理性、跨格一致性；计失败和局部重绘成本。
V2 高：固定 V1 基准，普通文本 vs 角度人偶 vs 当前多角度工具；姿态图和具体部位说明分别消融，增加坐姿、侧身，测相机/动作独立控制。随后 face crop 有无、BFS 有无分别对照，避免同时修改多因素。
V3 高：PE A/B/C 与固定模板基线；在模型输入完全一致、Agent 实际可见图片条件下比较 prompt 质量、生成结果、成本及重复缓存。现有 INT8 PE 优先做对照，原版 GGUF 是否安装由用户后续决定。
V4 中：骨架裁剪 vs 直接半身 vs 手工确定裁剪；先全身高分辨率，不把生成式放大当事实。表情固定基准处理 vs 重新生成，比较识别度、侧脸及表情强度。
V5 中：既有 character-sheet LoRA、默认 detailer/slider、Anime consistency 等逐项消融；先确认兼容与许可，不以作者一套默认组合为起点的唯一选项。比较2/8/25步须承认模型不同的混杂；记录模型SHA、峰值显存、PE/DiT/裁剪各阶段耗时。
V6 低/按需：对 H3/Tela 单张参考与组合板的下游表现、RefMod 可用性、素材/输出报告可消费性进行另行验证。禁止在研究阶段直接改 Canvas。

本轮交付：静态价值研究报告、Linear 更新；不宣称任何真实图像、GPU、插件/API、端到端或整合验收。用户讨论后再决定验证方向；WAR-174/170 主线不受本研究阻塞。

