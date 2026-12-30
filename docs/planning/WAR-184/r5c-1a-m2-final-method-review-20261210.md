# WAR-184 · R5c-1a M2 最终方法比较 · Chat 独立审核
2026-12-10。Astra High独立主设计完成；Conditional Pass，待用户讨论及M4综合。不是冻结Baseline。
## 1 证据与执行
实查当前部署插件src/skills.json，tools.ts读取其中八份Markdown，八项内部SHA256核对均匹配；M2选SKILL/Intent/Beat/Blocking等正文及WAR-89 DirectorSKILL、Toonflow、ViMax原研究的专业方法/来源，WAR-184 FilmAgent、VideoClaw、SAGE/PROSE、Camera Artist、PACE、CineCrew相关段落与作者证据。未重新抓取外部原件或调用运行时Skill工具；实际宿主注入和生成效果未实测。完整资料包93050 bytes，选择性输入76952 bytes，保留来源和片段SHA；原始输入与正式结果在 evidence/r5c-1a-m2-final-20261210/。CLI gpt-6-astra/high/read-only/ephemeral/ignore-user-config，110s exit=0，正文7640 bytes；events仅thread/turn/agent_message/turn.completed，无工具调用。输入42077 tokens（缓存12032），输出2579，推理输出516；stderr仅交互审批警告，未出现审批事件。与M1两份分别127044/132345的usage非同输入对照，不能精确归因；隔离用户配置与限范围加载确实有效避免本轮Hindsight偏差，未改持久配置。
## 2 Astra独立选型（非Chat预选）
- 全片/场级叙述：旧Intent、TF-02/03、DS-04合并，围绕观众起始判断、期待、触发变化、未决后果；跨场承接/兑现/重释，拒绝逐场强造高潮。Camera Artist整场观念不等于实现认知策略。
- 主题/视觉命题：DS-01/02与SG-P03合并，主题以可见关系、空间距离、遮挡、环境尺度、明暗落实；比较替代方案，PACE提醒不把隐喻当字面生成物。非强制主题/命题/风格三份重复结论。
- 视点及揭示：旧Intent/DS-10/TF-02与SG-P06融合；分开人物主观感受与观众信息权限，可先反应后所见或群体/个人反应对照，但须核信息泄露。
- 表演/潜台词：旧Blocking/TF-04以可执行行动目标而非情绪标签为主，吸收FilmAgent听者反应、CineCrew动机/声音表演；同句台词可有不同动作目标、语气、呼吸、停顿；不强求全员动作，不能唯一绑定心理解释。
- 场面调度：DS-07–11、SG-P08、FilmAgent动机移动合并；利用距离、身体朝向、让路、占位、遮挡、动作间隔和不动表达关系，拒绝固定站点与移动次数。
- 节奏与风格变化：DS-06、TF-03与PROSE SG-P01/02结合，明确将建立表达基准—叙事触发—语言改变—保留对照主体直接作为Baseline候选，非原X02仅增强；平稳戏不强制转折。节奏包括说话权、反应与动作未完成，不仅切镜频率。
- 声画表达：DS-22/23与SG-P07整合，按信息、压力、空间、余韵选有来源的声源/画外空间/沉默；光色有世界逻辑及表达作用。拒绝全信息口述、固定时长与机械切镜。ViMax细化、Camera Artist邻镜推导及Murch/剪辑交M3。PACE几何、SAGE规则库工程不在此定案。
## 3 Chat独立审核
Conditional Pass：旧Director已含意图、节拍、空间及声画，不必重复建方法；新PROSE状态变化、环境关系表达、声画实例及FilmAgent/CineCrew反应和声演补足，M1四维心理与定向关系可实际消费。Astra按具体创作问题选型，不规定旧工序、Agent或知识格式。需M4核实跨M1/M2/M3信息差、事件变化、人物关系/状态、节奏的不同问题及去重：源内理解与电影主动选择不能互代；M2视觉政策与M3具体镜头实现不可重复建设。SG-P01/02来源为从PROSE专业分镜抽样归纳，不是公开SAGE规则，更不是已证明本项目成片收益；旧DS-06已允许有理由偏离，增量在可操作的基准/触发/对照，不是全新能力。Astra《空椅》例是纸面推演：翌晨可从店外看见椅子需合适空间及光线，停步不等于返岗承诺；两方案的观众归责需观看核验，演员行动目标是专业候选非唯一实现。建议固定剧情/预算对照原Director、重组Baseline、分别去掉状态变化和声音/反应细化，实际观看验证叙事理解、表演、情绪与成本；不以作者评测替代。M3务必恢复原Shot Plan、WAR-89单镜及连续性、PROSE摄影实例、ShotBench、Camera Artist、PACE、Murch六项优先序、跨场剪辑等原专业方法，仍同池比较。
## 4 状态
待用户讨论后进入M3；M4独立综合去重后才进入1b。未修改业务代码/Skill/部署，未启GPU/PI，不冻结架构。
