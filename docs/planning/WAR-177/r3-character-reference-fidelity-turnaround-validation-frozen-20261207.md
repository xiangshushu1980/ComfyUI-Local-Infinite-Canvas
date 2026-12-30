# WAR-177 · R3 人物参考资产保真与一致性三视图最小验证方案（冻结）
日期 2026-12-07；状态：用户 Q1–Q4 全 C 已确认，验证方案正式冻结；尚未授权执行 GPU 测试。R3a 与 R3b 独立判定，不扩大至表情、动作、复杂 EntitySheet、跨实体尺度、视频整合。不安装、不运行 GPU、不修改代码/服务、不恢复旧 Gateway。
## 1. 基线与证据
- Linear WAR-177（R2 最新描述，旧路线由本轮范围替代）https://linear.app/xiangshushu/issue/WAR-177 。根目录 /home/sean/projects/canvas-lab HEAD 7f949537，存在大量并行修改/未跟踪文件，不触碰。独立工作树 /home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204 HEAD 11826fa（核查时）。不将旧工作树视为现行部署。
- 三份权威文档（同目录）：character-turnaround-v1-scope-20261207.md SHA256 df5833ffb98aa9d37d971462e64d91d92eabc85bafe1748ab56eee80546dd821；h3md-character-sheet-technical-value-study-20261207.md SHA256 c9313e52efce73b87518b4e392094f32e27d8f43e851ffc882e766af73e16204；h3md-community-evidence-reference-value-r2-20261207.md SHA256 ddd4e30f8832db695ae096849eaf1a3af432b4b6981eb97a36bbf52c52fbd682。H3MD 复用 R1/R2 固定源码审计 789472204d7511744345dc347c1ae3ded6c07a43；不重新搜索社区。以下历史 QC 是当时记录而非本轮重新目视评分。
- 现行源码：comfyui-gateway/workflows/image-qwen21-edit-turbo.json 使用 Turbo INT8、TextEncodeQwenImage21、CFG1、8步固定 sigmas；packages/server/src/models/workflow-catalog.ts L84、L318：edit source 1 + reference 0–3（共4），inpaint source+mask；qwen-edit.js 将原第一张目标移到末尾并重写中文编号。不可照搬 H3MD 图1基准约定，必须保存逻辑和实际图序、最终 prompt。五类资产并非五张图都能进入原生接口：使用已确认人物/发型锚、组合或分次，不静默舍弃图。若直接 Comfy API 多槽待验证，不能算现行产品能力。
- angle JSON 节点20 QwenMultiangleCameraNode→21 QwenAnglePromptConcat→5 编码；旧节点源码 nodes.py 返回 prompt/camera_info（L187），不是 ControlNet。现行 native workflow-catalog 仅 t2i/edit/inpaint/outpaint 分支；angle JSON 存在不代表当前原生 UI/Agent入口已注册。inpaint JSON 1/2 LoadImage、4 InpaintCropImproved、6 SetLatentNoiseMask、7 编码裁剪图、15 Stitch；不接独立供体图，不能称参考图约束的 Inpaint 已实现。要按已有入口先多图局部意图编辑，再用 mask 修复可修复缺陷；若需要供体+mask，作为独立工作流候选，首轮不改代码。记录 mask/羽化边界并核验非目标区。
- 历史原生 T2I 证据 docs/validation/WAR-169/P5e-CS5b-1-real-qwen-20261203.md：512×512 8步 CFG1 14.52s，素材闭环限定 PASS，不证 edit 质量。PoseAtlas docs/validation/XIA-48-poseatlas-agent.md：index866 侧面检索、同组五角度、深度缺失明确报错、132/132 Agent 和8/8 Gateway（历史）；新版入口待证。DWPose 在 H3MD 是生成后裁剪，不是生成时 ControlNet；PoseAtlas 图作为普通参考/结构输入是两个不同机制。
## 2. 历史实测（复用而非重跑）
以下相对路径以 /home/sean/projects/comfy-ops/experiments/ 为根。已直接读取 QC/报告，未在本轮逐张复评。
|证据|历史结论|R3决策|
|---|---|---|
|qwen_image_2_1_multiref_20261001/QC.md|25步CFG1，最多四图：身份+衬衫+剑+盾可分开；剑装饰非逐处一致，每项单seed|保留现行Turbo对照，不重复基础多图能力探索|
|qwen_image_2_1_shared_costume_weapon_20261002/QC.md|两人同图，独立衣装4/4匹配；武器设计大体转移、重复柄/鞘；进一步正向描述不带武器图2/2计数通过，但有图仅1/2且细节漂移|计数与具体设计保真分别判断，不能因文字可减少重复而去掉指定武器真值|
|krea2_shared_costume_weapon_20261002/QC.md|衣装0/4匹配、四图0/2构图成功|Krea2历史负对照，不重跑|
|qwen_image_2_1_staged_character_reference_20261002/QC.md|四张独立资产→3全身候选→6张整板，服装身份大体稳定，肩甲遗漏、武器佩戴漂移；13次234.32秒合计，1536×1024|基准采用门槛与道具专门修复，不能将分阶段本身当成功|
|qwen_fourview_staged_consistency_20261022/REPORT.md|Turbo INT8 8步，主图1024×1536、整板2048×1024，植物学家腰侧物/音乐家背吉他在两例目视通过；自动基准未停审|保留旧整板方案为对照，新增共同基准逐格派生与明确采用门槛|
|qwen_character_threeview_workflow_20261023/16_view_count_consistency/VISUAL_QC.md|2角色×3种子×3版式=18次完成，3视图未见共享正侧退化；背部信息有增益；额外脸栏使身体窄|不重复2/3/4格版式扫描；只做三视图|
|qwen_fun_control_bf16_side_view_20261024/QC.md|BF16+Fun Union BF16三次768×1024、25步CFG1；结构灰模同时进编码会复制灰模，移出后外观迁移成功；+8度脚部更接近目标但武器和小物仍漂移；66.3/32.6/33.7秒；21.6GB为瞬时非峰值|结构图仅接控制，外观图仅编码；历史仅1角色1seed，Turbo兼容未知，BF16做单独方法级对照|
|h3_reference_pipeline/t47_1_reference_batch_v1/SINGLE_OBJECT_HD_WORKFLOW_DECISION_20260926.md|Character A银精灵弓手：768×448、192帧、8秒、20步、seed4701201；正侧背回正结构/服装大体可用但细节软；先独立F0/W0，转身原帧保留、直接超分优先，必要低denoise二采|作为重型备用；固定已采用W0，抽侧/背帧，原帧与高清候选分开评分，不做视频消费试验|
|qwen_character_threeview_workflow_20261023/12_h3_reference_smoke/run-log.md|整板输入产生四格视频，单正面裁图限定通过|交付独立图片；本轮不做Ref2VA复测|
补充：ComfyUI/output/qwen21_character_sheet_{sword,potion}_3view_20261022_00001_.png 的 PNG metadata 证实 1344×768/LoRA 整板；旧 Canvas commit aaccfaf7 的 image-krea2-four-view.json 与 mock binding test 是工具实现证据，不是生成质量验收。旧 entity-canvas-studio/templates/qwen/fourview-reference.v1.json 标记 reference_only_not_active_workflow；历史模板不等同当前可执行入口。
## 3. 样本与真值
S1 普通：复用 20261001 多参考人物/牛仔衬衫/剑原始文件与 manifest；附一个明确左侧饰物和发型参考（优先已有素材，若缺只在批准试验后由用户提供/确认，不在本轮生成）。衣领、口袋、车线、发型轮廓、剑护手/剑尖/材质、持握手和比例预先列锚点。
S2 压力：复用 20261002 staged 的脸、海军蓝制服、银肩/前臂甲、带鞘武器；或 20261023 沙漠守卫已有正背资产作为结构对照。指定不对称装备、腰饰数目及一件手持或收纳武器的长宽比；同一测试固定持有方式，不在比较时切换。若历史图没有明确背面，标未知，用户确认候选后锁定再评分。S3 非写实角色（可复用历史银精灵弓手或红法师，先确认素材实际风格）仅当 S1/S2 通过后追加一对 matched seeds 检查风格泛化。S1/S2 每个固定两个种子，建议 423201/423202；先 S1 第一seed探索，然后同配方扩至4个case。输入文件实际路径与内容hash、参考角色/左右/数量/相对尺度/可见性表在GPU前固定，样本身份和资产不因路线更换。不从图片推断绝对身高。参考照片不够时不能宣称精确还原背面。
## 4. 最小矩阵
R3a 参考→正面全身基准（身份/发型、衣服、饰物、道具）：
A1 原生 Qwen Turbo 多图一次组合（<=4实际槽，超出先将人物/发型作为已确认锚；若必须合并参考，合并后的同一张供体供所有方法使用并记录）。角色化编号+具体正向约束，拒绝默认LoRA。A2 同模型同源图、先衣装/发型后装备/饰物；每步保存并检查已锁定属性。A3 仅A1/A2失败的目标区域：供体多图局部指令编辑与现有 source+mask Inpaint（后者仅修补可由文本/局部图确定的缺陷）按需要选择；保留前后图，核对非目标区域。若需供体+mask而接口不支持，记阻塞，暂不改产品。A1/A2 每case 1/2个生成（如槽数迫使第三步，单独记录）；S1/S2×2种子=12张基础图，A3每case最多2次补救。历史失败不能拿任意较好样本替代；若2条都无法获得合格基准，停止R3b的该case并记录。
R3b 固定同一份经人工确认基准（独立视图共用，不从侧面推背面；旧整板的正面也与原基准对照）：
B0 现有/历史 Qwen 整板三视图（等条件重跑仅为当前 matched 基准；历史18次不复跑），2048×1024示例，每栏宽度不足时与同等像素预算的逐格结果分开报告；不重复脸栏或LoRA扫描。
B1 Qwen普通编辑，原基准→侧、原基准→背各自生成；正面直接复用，不二次生成。每格建议768×1152或1024×1536固定一档，侧背默认派生seed=base+1/+2，跨方法保持各视图对应 seed。三图独立存储，程序拼板不重绘。初轮不附全部资产，若道具保真失败，再单因素加入对应原始供体。比较B0/B1的每视图像素密度和总耗时，说明不是同等算力实验。
B2 只对B1角度/体型失败的case进行对照：B2a 现有angle词串（若原生入口未登记，复用已存图或同等文本，不改产品）；B2b H3MD方法：同一基准+中性角度人偶/姿态参考（已有PoseAtlas或Blender参考，不批量下载）。二者不能混为同一条件；相同seed、尺寸、底模、视角目标；严格指定角色自身左/右。人偶作为普通参考可能串入外观，记录。
B3 若B2仍结构失败，复用历史 Fun Control workflow；控制图仅入ModelPatchLoader/QwenImageDiffsynthControlnet，基准仅入文本图像编码。先静态核对INT8兼容性及现有节点/许可，若不满足用历史BF16配方（25步CFG1 strength1.0），与不带control的同BF16 matched对照，不声称Turbo直接单因素。先一失败case的侧面，成功再背面/第二seed。无需为每个角色创建3D网格；优先已有适用的姿态/深度/几何参考，若没有准确结构输入记阻塞，不扩大3D重建。
B4 H3 Turnaround 重型备用：仅图像路线无法解决关键视角或武器位置、或用户要一组代表性重型对照时，固定同一合格W0，复用历史H3转身prompt/工作流，抽取侧背最合适原帧；如需高清先直接超分，低denoise二采另记保真损失；不整合视频、不做动作设计、不用视频下游表现作R3验收。保留原帧、抽帧时间/角度、高清候选及耗时，不能因姿势时序连续便推断几何正确。
最小执行量：A1+A2 约12张（4case×3），B0+B1 约12张（4合格基准×3），合计约24次扩散生成，不含A3/B2/B3/B4；第一轮仅S1 seed1的A1/A2→合格基准→B0/B1约6次。每个后续条件由明确失败触发，不做全因子网格。若历史样本满足完全相同的基准/模型/参数及可追溯输出，直接复用并减去重复调用。PE只在图序/意图未被遵循时同图对比现有INT8 PE vs Agent实际看图给最终prompt（固定模板基线）；不默认安装H3MD GGUF/BFS/分割/LoRA。若身份失败可先加脸发裁图单因素，背面不强塞脸；不先引入一堆LoRA。
## 5. 验收及运行记录
每case逐项列可见锚，0=不符/缺失，1=可辨但明显变化，2=符合参考，NA=确实遮挡/未知。硬门槛：已指定人物身份、发型和体型、衣装关键剪裁/层数/标志、武器部件/轮廓/数目/左右/相对尺度、饰物位置/数目、正确正侧背角、全身无遮挡裁切。任一关键锚0/1即该case失败，不取平均掩盖。细节自然褶皱与透视不算设计变化；不可见用NA，不算通过，未知背面先作为设计候选。跨图两两核对且回溯原始资产；基准不合格不能用一致三图掩盖。视图统一中性站姿/水平相机、近似正交外观、同头脚高度与比例、明确左右；允许取景对齐裁剪但不能变形缩放；手持物不遮挡主要衣装。目标为可用于制作的视觉参考，而非像素级或商品级复刻。
同时记录可核验的像素比例（正侧背同构图下头脚高度、武器/身体尺度；透视/遮挡单独标注），不设未经校准的固定百分比阈值。Agent辅助逐锚点人工复核，用户有最终采用权；4case小样本，报告首轮通过数/修复后通过数/关键失败类别、生成次数与总耗时（含PE/修复/抽帧），不宣称可靠率。保存实际提交图/节点版本/模型LoRA hash/种子/分辨率/采样/提示词及图序、输入和输出hash、mask、原图与失败图、显存峰值若可采样、receipts和QC。达到同样硬门槛时优先总成本低、人工干预少且单图易局部修复的方法；R3a失败先停在资产保真，不启动重型转身。
## 6. 用户决策与冻结执行约束（2026-12-07）
用户原话：“WAR-177 R3 决策：Q1=C；Q2=C；Q3=C；Q4=C。请吸收决定，冻结验证方案，暂不执行GPU测试。”
- Q1=C：两阶段独立硬门槛；只有 R3a 参考资产保真通过才允许进入 R3b；不能以跨视图一致性掩盖基准缺陷。
- Q2=C：普通与复杂两类人物，复用历史参考资产；先单例单种子探索，再扩展至两类各两个匹配种子。初次 R3a A1/A2 约3次基础生成；通过且获准进入 R3b 后 B0/B1 约3次，合计约6次；完整四case约24次，不含条件性修复/控制/重型对照。未通过的case停止，不强行扩展。
- Q3=C：图片优先，复用现有 Qwen 多图/分阶段编辑、Inpaint、角度控制与 PoseAtlas，吸收 H3MD 共同基准独立派生思路；仅按明确失败触发 PE、角度人偶、Fun Control、身份裁图等。当前不安装完整 H3MD，不预设 LoRA 组合。
- Q4=C：历史 H3 Turnaround 作为重型备用，必要时一例代表性对照；非默认流程，不做下游视频整合。
冻结本文第1–5节的研究证据、验证矩阵、执行顺序、质量门槛、停止规则和预算原则。样本实际文件及哈希、最终 seed/尺寸档、当前节点/权重兼容、已知背面与未知候选须在获准执行后按本方案预检锁定；这不是已完成的生成验收，也不是冻结新的业务代码或架构。
本次仅冻结文档及同步 Linear。当前未授权安装、GPU/租约/生成调用、代码修改、部署、Git 提交。下一检查点为 R3a（只在用户明确授权后执行），R3b 按基准通过与后续授权进入。暂不扩展表情、动作、复杂 EntitySheet、跨实体尺度或视频整合；不阻塞 WAR-170/174。
候选原文保留：r3-character-reference-fidelity-turnaround-validation-candidate-20261207.md，SHA256 9645bc14d6237d8d0eefa565ad75b828952fa0a490e8a13eacc3f72fe1352ddb。本文件优先于候选状态与旧实施路线。
