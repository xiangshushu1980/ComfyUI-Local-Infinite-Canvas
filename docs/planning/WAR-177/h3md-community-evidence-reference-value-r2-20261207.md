# WAR-177 · R2 社区证据与 H3MD 技术参考价值评估

日期：2026-12-07。状态：限定静态研究完成，待用户讨论；不等同采用、整合、生成验收。范围限人物视觉参考；不安装、不占 GPU、不改产品代码、不设计整合，不阻塞 WAR-170/174。

## 1. 权威入口及证据分类
- Linear https://linear.app/xiangshushu/issue/WAR-177 最新条目 R2，优先于旧 R1–R5 实施路线。
- Eric R1: docs/planning/WAR-177/h3md-character-sheet-technical-value-study-20261207.md，实际核对 SHA256 c9313e52efce73b87518b4e392094f32e27d8f43e851ffc882e766af73e16204。R1 的源码定位、模型配置、历史 PoseAtlas 及 PE 拆解继续有效。本次 GitHub commits API 复核 main 仍为 789472204d7511744345dc347c1ae3ded6c07a43 (2026-12-07 05:56:40 UTC)，README v0.13，无需重做源码审计。
- 证据类型与强度分离：F=源码/官方文档/历史本地记录，证明机制或既有验收；D=独立用户自述或实测（不是我方复跑），D2 有样本/设置/失败，D1 单一经验或样图；A=作者/关联方示例及经验；I=研究推断；U=缺证。没有受控独立复现 H3MD 效果的 A 级实验；F 不能证明生成质量。日期为检索显示，无法读取精确原帖日期的记作 2026-10 前后（页面约2个月前）；不伪造精确时间。
- 检索覆盖 GitHub API（repo、全状态 issues、最新 commit）、公开 Reddit 原帖及评论、Civitai 列表/镜像、ComfyUI Registry、官方 Qwen/ComfyUI 文档、代表性同类项目 README。有限检索，不宣称全网穷尽。Civitai 某些直接页面无法打开，不将镜像当独立测试。未找到足够成熟且直接相关的通用 EntitySheet 证据，因此不扩大到非人物资产。

## 2. H3MD 自身证据
GitHub https://github.com/1113800942/ComfyUI-H3MD-Character-Sheet-Designer ，API https://api.github.com/repos/1113800942/ComfyUI-H3MD-Character-Sheet-Designer ：created 2026-12-05 22:27:18 UTC；6 stars、2 forks、全状态 issues 返回空，discussions 未启用。只是发布初期的传播信号。
- A：2026-12-07 发布帖 https://www.reddit.com/r/comfyui/comments/1yeih84/h3md_character_sheet_designer_one_reference_photo/ ，当次页面显示约1小时前，无可见独立使用评论。作者式介绍及教程 https://youtu.be/bG7WU4npdPI 与 https://youtu.be/lR1-FlpONFs （仅确认链接，未逐帧验看），不是用户验收。
- A：2026-12-06 Civitai v0.1.0 列表 https://civitai.com/models/3076073 ，镜像 https://civarchive.com/models/3076073?modelVersionId=3505644 ；与 GitHub 0.13 版本标识不同，不混用。资讯转载不是独立证据。
- F：README、csd/nodes.py、prompts.py、spec.py、imaging.py、atlas.py、expressions.py、report.py 与 R1：全身基准独立派生、语义图序、侧面/pose 分支脸发分割+BFS、DWPose 生成后裁剪、逐格重画、报告、LivePortrait、RefMod 导出等实现存在。动态 GraphBuilder + sheet_data STRING，示例单节点 JSON 不等同透明静态图；安装依赖及权重版本多。U：无独立同配置成功率、质量盲评、延时/VRAM、Ref2VA 真实收益。没有反馈不是没有缺陷。

## 3. 四个代表性对照（限定样本，不做重新选型）
|对象|路径与版本|相对价值|证据/限制|
|---|---|---|---|
|ukr8b3g-cmyk/Qwen-Image-2.1-Character-Sheet-Designer|v1.5.6 README，commit c91c268dd7b4f0af4542d1ed71210424a2f260da，2026-11-15；单整图或 Batch Out 各格，13种视图，部位 reference plan、Sheet Encode、Sheet Assemble，普通/Turbo 原生模板，默认无需 PE/LoRA|同模型最直接的轻量对照；图序/计划/输出透明，独立视图并不等于共同全身基准派生；缺少 H3MD 的完整姿态/骨架裁剪/表情链|F/A：作者报告 CPU 1833 Python pass、243 JS pass（1历史 fixture skip），最近无 GPU 重测；另有限4单视图 LoRA检查不证质量。28 stars/4 forks；仅1关闭 issue 请求 Manager，非质量实测。|
|ukr8b3g-cmyk/H3-Character-Sheet-Designer|v1.5.5，commit 3be40ad73b94af0ce203e5e969cd9108b473a146 2026-12-06；H3原生参考条件、确定性 prompt/layout、13视图，最多1主图+3局部图|较成熟社区可见度，作为不同底模与失败模式对照，不是 H3MD 同项目，也不是所有 H3视频转身抽帧方法|F/D1：676 stars/92 forks/10 open issues（API 当次）；#3 脸模糊、#5 超24GB且下游用法疑问、#7 变矮、#8 半身难、#9 正面评价/多图询问、#10 帽子丢失/变高、#13 请求左右不对称视角。#11 非双足限制。作者明确非精确几何/身份保证，无最终受控质量/速度基准。|
|nikhilprasanth Qwen Face + Wardrobe + Pose|Civitai 2960890，Reddit 2026-10 前后，版本 3354350 / 3365824；脸/衣装可独立生成或自备，图1人偶模板指导布局和姿态，一次组合|更低复杂度的角色/服装/人偶参考角色分离基线，支持 H3MD 专业思路而非证明逐格更优|A/D1：公开工作流入口与作者展示；评论指出手套/鞋侧面缺细节、留白浪费，作者称送 MiniMax 前会移除多余头部；独立评论报告戒指位置/数量漂移、风格影响肤色、额外属性泄漏；有旧 ComfyUI 缺节点报告。|
|BleynSpecnaz Character Design Sheet V2.0|Reddit 2026-10 前后，Qwen+专用系统提示词 PE，无专门角色 LoRA；公开 GGUF/native PE workflow 链接，V2 收敛至三视角、表情、装备特写|最直接的轻量 PE/固定 prompt 对照；不追求全布局，支持当前最小需求|A/D1：作者称效果佳，评论者报告静态 prompt 多数可用但也有风格变化，替换 PE 为已有 Qwen3VL8B 得类似结果与作者反例并存。无等条件统计。|

对照链接：
- https://github.com/ukr8b3g-cmyk/Qwen-Image-2.1-Character-Sheet-Designer ; https://github.com/ukr8b3g-cmyk/Qwen-Image-2.1-Character-Sheet-Designer/issues/1
- https://github.com/ukr8b3g-cmyk/H3-Character-Sheet-Designer ; https://github.com/ukr8b3g-cmyk/H3-Character-Sheet-Designer/issues （上述编号为可追溯链接）；https://registry.comfy.org/nodes/h3-character-sheet-designer （约5K downloads、662 stars，为不同快照，不与 API 数字混算）。
- https://www.reddit.com/r/StableDiffusion/comments/1woy07n/sharing_my_qwen_image_21_workflow_for_generating/ ; https://civitai.com/models/2960890/qwen-image-21-character-reference-sheet-generator-face-wardrobe-pose?modelVersionId=3365824
- https://www.reddit.com/r/StableDiffusion/comments/1wowztq/qwen_image_21s_editing_capabilities_are/ ; https://www.reddit.com/r/StableDiffusion/comments/1wq9jyt/character_design_sheet_v20_update_a_practical/

## 4. 底层社区证据与逐项判断
- D2: https://www.reddit.com/r/StableDiffusion/comments/1wmgbx9/can_qwen_image_21_replace_multistage_turnaround/ （2026-10前后）：44角色，Qwen BF16/3090/40步 Euler Simple CFG5，约46.7s/图、14GiB，作者报告四格布局和身份通过44个，人工退出验收因矮化/镜头距离漂移/裁腿失败，不能替代既有 H3视频转身+提取+拼图。支持结构引导及逐格的必要性研究；只测纯T2I，不能推出 H3MD 优于整图 I2I。
- D1: https://www.reddit.com/r/comfyui/comments/1wqzcfj/qwen_21_fast_consistent_character_flows/ （2026-10前后）：头部身份→全身或头部转面→全身转面/姿态，公开 workflow，使用 DWPose 图；99% 是作者主观表述，无客观指标。说明身份与造型分阶段是已有实践，H3MD 的增量是组织化且同源派生。
- F: https://github.com/QwenLM/Qwen-Image-2.1/tree/main/prompt_rewrite ; https://github.com/Comfy-Org/docs/blob/main/tutorials/image/qwen/qwen-image-2-1.mdx ; https://github.com/Comfy-Org/workflow_templates/blob/main/templates/image_qwen_image_2_1_image_edit.json 。多参考图角色和有序编号、编辑画布/供体分离是官方能力；PE-T2I/I2I 为任务微调模型，I2I 看实际图，不只是扩写；不是理论必需。H3MD 的实际 PE GGUF heretic 权重并非同一官方二进制。CFG1 下负向提示不生效，社区负向词建议不可直接照搬。
- D1: https://www.reddit.com/r/StableDiffusion/comments/1wq3lga/qwen_image_21_experimentation_results/ （2026-10前后）：用户改写 PE 系统指令以改善参考图融入新环境，8步约45秒1024x1280/RTX3060为特定配置；不证明 PE 普遍必须或不必须。Bleyn V2 评论亦支持比较静态 prompt 与模型改写。
- A/D1: https://huggingface.co/Alissonerdx/BFS-Best-Face-Swap/blob/main/docs/qwen-image-2.1-body.md ; https://www.reddit.com/r/StableDiffusion/comments/1wsvg3p/face_swap_style_transfer_in_one_pass_qwen_image/ （2026-10前后）关联作者友人的 BFS 身份迁移展示；评论者指出眼色/脸部身份漂移。BFS 在 H3MD 侧面/姿态分支的独立增量未知；Anime consistency、detailer、slider、SegFormer组合没有本轮可确认的独立消融。
- D1: https://www.reddit.com/r/comfyui/comments/1y46jcm/how_do_you_like_to_create_your_character_sheets/ （2026-11/12前后）：多参考 Qwen edit 反馈尚可，询问分板还是单板；不支持唯一输出形态。近期 https://www.reddit.com/r/StableDiffusion/comments/1yd8e5x/first_time_i_created_a_nice_character_sheet_from/ 搜索摘要称 Qwen 设定图配 H3 一致性不错，但正文未能打开，低置信不纳入决定性证据。

|技术|先进性判断|证据和边界|
|---|---|---|
|全身基准直接派生、独立逐格生成|较先进的工程实践，非新扩散算法|R1 F + D2/D1 间接支持；可降低累积误差、分配每格分辨率，但共同基准错误会传播；同模型整图编辑对比缺失|
|人物、衣装、道具图语义分工|主流先进方法|官方 F + 对照 A/D1；非对称饰品/层叠衣物/道具串扰未解决|
|人偶姿态与相机方向|有价值，尚非几何保证|对照与用户需求证据；H3MD DWPose 用于后处理裁剪，不是生成时 ControlNet；现有 angle/pose 能力需作基线|
|PE|较先进且符合模型设计，非必需|官方 F；独立反馈不一致，Agent 是否等价未知；不能把实际看图 PE 和只读文本 Agent 比较|
|BFS/Anime/detailer/slider|具体经验，不是成熟最佳组合|BFS有展示及反例；组合贡献 U，写实偏置/成本需按需确认|
|骨架裁剪、表情后处理、单格重绘|有较高工程参考价值|F；裁剪不补真实脸细节，关键点/遮挡/非写实限制，LivePortrait侧面及极端表情未知|
|RefMod、4K、全8布局|可选工具能力，不等同实际收益|F；H3/Tela ref2va 对比 U，不以功能数代替效果|

## 5. 复用本地历史，不重复探索
- WAR-46/47/48/51 Done；本次直接读 docs/validation/XIA-48-poseatlas-agent.md，旧 search/get/insert，三语敬礼侧面 index866、同组五角度、深度不可用报错、不修改画布，真实线稿插入/刷新；132/132 Agent tests，8/8 Gateway tests（历史）。R1 记录 4345 条索引，其中 H3MD 仅消费两套全身三视角合计459姿态图和服装库。不能宣称现行原生插件已接入，旧 Gateway不恢复。图库检索不是 H3MD 主要增量。
- 本次直接读 docs/validation/WAR-169/P5e-CS5b-1-real-qwen-20261203.md：512x512/8步 CFG1 真实 T2I 茶杯 14.52s（Comfy日志），闭环 PASS；不是角色一致性或真实 edit 效果证明。R1 已定位现有 t2i/edit-turbo/angle/inpaint/outpaint、PE INT8、QwenMultiangleCameraNode、有序槽测试、character-sheet-qwen-image-2.1-edit-lora-e9 权重存在；后者并非已验收效果。R1 8步 sigmas 相同而 INT8/BF16 权重不同。此轮不复跑、不把文件存在当实测。
- D7实体身份/状态/视觉设计分离，当前单图/三视图可先工作；最终导演消费按场景而非固定大板。

## 6. 综合裁定
先进性：较高（工作流工程级），不是已证最先进的算法或质量。
足够性：高（就当前普通人物视觉参考的方法覆盖而言甚至过剩），不保证复杂衣物/非写实/多人物或几何精度。
可信度：实现机制较高（R1+同 commit），底层方法中等（官方+社区样本），H3MD 整体生成质量低（发布不足两天，无独立受控验收）。不将三者混合打分。
参考价值：高，足够纳入长期重点参考项目，与轻量 Qwen Designer 和 Face+Wardrobe+Pose 互补；不是排他性技术标准，不推荐现在安装/移植或绑定全部依赖。社区材料已足以做参考价值决定，不必等待 Stars；也不必现在继续泛搜 EntitySheet。
优先吸收：全身基准派生、图序/职责、身份和姿态/服装的解耦、逐格重画、局部与独立结果的可用性及追溯。保留待证：PE 实际增益、BFS/分割/LoRA 组合、特殊角度、RefMod/4K。
仅保留三项未来验证（未授权，不执行）：(1) 现有 Qwen INT8 Turbo 同人物同参考对比最小单图/整图I2I三视图/同基准逐格，观察脸/身形/衣鞋/非对称物/裁切及下游实际 H3/Tela 短片收益；不直接用静态一致性代替下游。(2) 现有 angle/姿态图库 vs 人偶+独立身份裁图，仅在失败时单因素追加 BFS/分割，记录准确度和风格。(3) Agent看同样图片直接 prompt vs 现有PE vs Agent意图+PE（固定输入图序/模型/种子/采样，比较效果与总耗时，简单模板为基线）。复杂布局、表情/放大和更多 LoRA 暂不独立开题。
建议：R2 到此收口待讨论，实体主线继续，出现真实失败才启动针对性验证；不另建任务、不改变 WAR-177 状态、不实施整合。不新增安装、GPU运行、产品代码、服务改动。此报告未执行工作流或验证截图，未穷尽社区，模型效果证据均按来源注明。


