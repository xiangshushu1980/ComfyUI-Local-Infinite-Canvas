# R3f ShotBench 与专业镜头组合语言（第一轮静态研究候选完成）
日期 2026-12-10；待用户共同讨论与退出确认。S=原始资料/源码静查，A=作者实验，I=外部证据，P=成熟专业实践，H=人工推演/研究判断。只读 L0、最新Linear评论、L1/L3相关尾部、Director Skill入口及Shot Plan卡、R3d摄影补充相关段落；未加载全量历史报告。未启动模型/GPU/Astra/PI，未修改Skill/代码或冻结架构。

## 1 身份、声望、社区及版本
S: ShotBench arXiv:2506.21356v2 2025-06-27；NeurIPS 2025 Main Conference正式收录（https://papers.nips.cc/paper_files/paper/2025/hash/bc94f2e93a8b05573e8e787d35665ca6-Abstract-Conference.html）。Hongbo Liu/Jingwen He共同一作，Shengjie Zhao/Ziwei Liu通讯；同济、港中文、上海AI实验室、南洋理工S-Lab。Ziwei Liu NTU计算机视觉/生成学习研究者，学校列CVPR/ICCV/ECCV/NeurIPS/ICLR Area Chair及IJCV AE（https://www.ntu.edu.sg/computing/research-groups/institutes-centres/grail/our-people）；Ziqi Huang与团队有VBench等相关研究（https://ziqihuangg.github.io/）。学术声望与摄影实务资历分开：作者称专家审核、附录D使用StudioBinder等公开教学资料培训标注员；未核每名专家职业履历或独立评审一致性。GitHub 2026-12-10查询115 stars/3 forks/6 open issues，最后push 2025-09-12；main 0f337a337a8cf2743e4bf4751d849fc0e8919f44，releases空、tree无LICENSE或训练代码，README仅列训练代码待公开。HF页面快照 ShotBench 18 likes/972下载，ShotQA 15 likes/493下载，ShotVL-7B 16 likes/约2.2k下载，3B 8 likes/约6.53k；窗口未核，不等于用户数或质量。外部Camera Artist引用ShotBench标签，是实际研究采用而非独立效果复现；issue #14询问训练脚本、作者建议新版开放问答，说明有使用需求但不能证明专业质量。未找到充分独立导演/生成质量验证或社区共识。CineTechBench NeurIPS 2025 Datasets & Benchmarks Track，Xinran Wang等、BUPT相关团队，GitHub 39 stars/0 forks/0 open issues，最后push 2025-09-19；研究领域相关、作者个人职业摄影资历及外部独立复现未充分核实，不因会议或stars外推。以后所有对象均将作者研究/实务资历、同行评审、社区采纳、独立复现分别记录，缺失明确。

## 2 ShotBench/ShotQA/ShotVL
S: https://arxiv.org/html/2506.21356v2 §3–5、附录C Table8/9、附录D；https://huggingface.co/datasets/Vchitect/ShotBench 实际预览3572行，字段index,type,path,question,options,answer,category；image/YWE9AAUK.jpg景别题答案D=Medium Wide，非完整导演理由/跨镜标注。论文3049图、464视频、3572问答，200余影片；多次专家审核。Table8完整类别（英文术语转述）：
- 景别：Wide, Close Up, Extreme Wide, Medium Close Up, Medium Wide, Medium, Extreme Close Up。
- 取景：Single, Insert, 2 shot, Group shot, Establishing shot, OTS, 3 shot。
- 角度：Aerial, Overhead, Low, High, Dutch。非穷尽（平视等不在表）。
- 焦段：Long, Wide, Ultra Wide/Fisheye, Medium。画面不能唯一反推出毫米数。
- 光源：Daylight, Artificial, Mixed, Firelight, Overcast, Practical, Sunny, Moonlight, Fluorescent, HMI, Tungsten, LED；类别有重合，不当互斥真理。
- 光照：Side, Back, High contrast, Silhouette, Edge, Under, Top, Hard, Soft, Low contrast。
- 构图：Center, Balanced, Symmetrical, Right heavy, Left heavy, Short side。
- 运镜：Push in, Pull out, Boom up/down, Pan left/right, Tilt up/down, Zoom in/out, Static, Move right/left, Arc, Roll, Dolly zoom。
共67标签（7+7+5+4+12+10+6+16=67），仅Table8分类，不是所有影视语言；焦点/景深/表演、镜间关系、剪辑、声音不完整。附录D教学来源StudioBinder文章及视频，可以回查专业知识而不必训练模型。
ShotQA https://huggingface.co/datasets/Vchitect/ShotQA 约70k多选QA；论文Table9分项 9405/9597/8324/8778/6811/8298/8579/1200，运动偏少，合计60992，和约70k及SFT/GRPO口径不能无条件合并。SFT约60k、GRPO约8k，ms-swift/Qwen2.5-VL，选项正确奖励，非导演创作训练。仓 README 2025-09-12公告7B-v1.1和扩展ShotQA-v1.1开放问答；HF实际模型入口 https://huggingface.co/Vchitect/ShotVL-7B ，独立v1.1 URL打不开；具体权重revision/新增数据数量、训练复现未核。HF ShotBench标Apache2.0，论文v2 CC BY4.0；仓license=null、无LICENSE，不能把HF数据卡许可扩展至代码/所有电影素材；ShotQA/权重及CineTechBench具体许可证未完整核实，暂不复制资产或集成。
S: 固定源码 evaluation/shotvl/evaluate.py blob 1c2090ddac6e9187366d3c487932c604766123fd：读TSV、选项题、图/视频，默认12fps，视频max_pixels 360*640，可选reasoning标签，保存预测。evaluation/calculate_scores.py blob 9f38058cdf3e6244902f33a7df6f104a1accf508：规则提取选项/文本，失败用GPT-4o-2024-08-06映射，仍失败随机A/B/C/D/Z；评测不纯确定性，需要记录随机及评分版本。A: Qwen2.5-VL-7B 53.8、GPT-4o 59.3、ShotVL-3B 65.1、7B 70.1；3B构图57.4、7B45.7，运动51.7/62.9，非全部维度领先。只限2025基线，不代表2026当前模型；没有多镜头编辑、观众信息、艺术意图或生成成片质量验证。可独立复用术语、分类、公开问答设计、合法案例指针和评分思路；无已证完整独立导演Skill/知识库或创作提示词。识别摄影技法与选择技法的专业决策不同。

## 3 CineTechBench 限范围
S: https://pris-cv.github.io/CineTechBench/ https://arxiv.org/abs/2505.15145 https://proceedings.neurips.cc/paper_files/paper/2025/hash/4e17f622f4259d0d64331310d2674902-Abstract-Datasets_and_Benchmarks_Track.html https://github.com/PRIS-CV/CineTechBench https://huggingface.co/datasets/Xinran0906/CineTechBench 。七维：景别、角度、构图、运镜、光照、色彩、焦段；600余图/120视频片段；作者称15+MLLM、5+视频模型评测。区别ShotBench：生成运镜评价及色彩维度；repo README提及相机轨迹估计及eval/eval_ct.sh，项目展示多个生成模型实例；素材提供来源链接而非分发版权视频。未逐片观看、未核完整指标表、固定commit/具体许可、专业标注者履历及实际文件内容，仅限补充候选；不声称生成性能排名。适合后续验证指定运镜执行和颜色，非镜组剪辑评测。

## 4 多镜头专业语言（P实践+H迁移）
依据 MIT Film Lexicon https://shea.mit.edu/ramparts/commentaryguides/glossary/filmlexicon.htm；Grammar of the Edit 教材术语及目录 https://www.oreilly.com/library/view/grammar-of-the/9780240526003/xhtml/Glossary.xhtml ；Nashville State课程 https://human.libretexts.org/Courses/Nashville_State_Community_College/Tokyo_in_Film/04%3A_Post-Production/4.03%3A_Editing_and_Animation/4.3.04%3A_Continuity_Editing ；Walter Murch Rule of Six（UC Berkeley课程引用）https://blogs.ischool.berkeley.edu/i290-viznarr-s12/the-rule-of-six-walter-murch/ ；学院奖记录 https://awardsdatabase.oscars.org/Search/GetResults?query=%7B%22AwardCategory%22%3A%5B%2214%22%5D%2C%22Sort%22%3A%223-Award+Category-Chron%22%2C%22Search%22%3A%22Basic%22%7D ；Adobe J/L cut https://www.adobe.com/creativecloud/video/discover/j-cut-and-l-cut.html 。Murch资深获奥斯卡剪辑/声音从业者，规则情绪/故事/节奏优先于眼迹、二维关系、三维连续。MIT等教学与专业教材互证连续性惯例；Adobe为操作参考非电影美学唯一权威。只读这些公开片段/课程，不冒称完整读教材。
- 轴线：明确人物关系轴/运动轴和空间任务；同侧保持左右、视线；新轴需建立，可用可见跨轴移动、轴上中性镜头或重新建立空间。任意切反侧可能使双方同向视线或运动折返；故意迷失/冲突可破例，需说明观众应感知什么。
- 30度：同主体相似景别的相邻机位有足够变化可避免非预期跳切；也可通过足够景别/构图变化、插入、动作切改善。非机械全镜30度阈值；有意跳切用于省时、断裂、焦虑等。
- 景别：先交代空间，再依据注意/关系/揭示靠近或退出；近似画幅无新信息容易跳切；大幅远景→特写可以突显线索或制造冲击，只要方向/注意/意义清楚，不强制逐级变化。特写不是每次情绪必需。
- 屏幕运动：相邻连续动作在屏幕方向、速度、出入画位置及目标方向上匹配；转身、转场、新轴、视点转移可有意改变。世界运动方向不等于屏幕方向，不能仅根据prompt中的left/right硬判。
- 视线/正反打：看者的视线、目标位置、高低及左右关系匹配，建立关系再切单人/OTS/反应；反应镜可留在听者而非说话者，防止误把客观细节剪成角色已知（POV暗示）。故意误导必须符合信息政策。
- 动作匹配：上一镜动作相位、手/道具状态、位置、速度与下一镜开头相容；剪在运动中可弱化断点，避免重复/跳过因果；明确意图性省略与时间跳跃。
- 插入/切出：把手部/道具/线索或相关反应分配注意，也可桥接角度/压缩时间；确认插入不是提前泄露，回到主动作状态要一致。匹配剪辑可用形状、运动或声音连接不同时间地点；不把画面相似当事件连续。
- 转场/声音：硬切通常足够；叠化、淡入淡出、突然切换依据时间、语义与情绪，不套模板。J-cut下场声音先到，L-cut前场声音延续；环境声/对白声桥维持或重塑空间。需音画分别有可用素材/余量、区分画内外声源，不泄露后续信息；不假定生成器能严格实现。
- 蒙太奇/节奏：省略、并置、交叉剪辑建立意义或多线因果；镜长由观众认读时间、表演、信息变化、情绪和声音决定，不能用动作越快镜越短的硬规则。反应停顿可延长，快速切换可用于冲击。
- 运镜接缝：记录起点/终点、主体位置、尺度、速度、焦点/视线、动作相位、下一镜注意落点；选择同向匹配、运动中切、停稳再切或有意对比，不要求每镜运镜或同方向。需区分摄影机与人物运动、物理空间与画面投影。
- Murch优先序：情绪、故事、节奏、注意落点、画面平面关系、三维空间；前者有明确收益时允许牺牲后者。专业规则是目的/条件/风险/例外，不是硬性禁止。

## 5 与剧情理解、生成和现有方法（H）
四场钥匙人工示例：S1建立老林/铁盒/小明的空间关系，放入动作由中景→手/盒插入→小明看到的反应，视线与动作相位匹配，观众知道钥匙入盒。S2老林说丢了且没拿，正反打/听者反应，不插入上午十点取钥匙；保留话语不是事实。S3小红打开空盒，动作中切空盒，再反应；仅表达怀疑小明，不能剪出小明确实偷钥匙；盒状态从有到无有时间条件。S4回叙上午十点，使用同盒构图匹配剪辑并明确回叙时间，老林取走动作清晰，揭示与此前信息重解释；不补造动机。全为人工说明非实测，具体秒数/机位/外观未规定。
Agent判断：观众何时看懂、角色所知与主观、该切哪里、情绪/节奏、破例理由、备选方案。Skill提供情境-目的-拍法-接缝-风险-例外及合法案例，非固定阶段或大型库。确定性程序仅在输入可证时校验ID/顺序/时长/覆盖/已知状态、几何轴与投影（机位/人物位置/运动向量齐备）、音画时间线；未知显式待确认，不能以文字承诺作几何事实，不强制完整3D。生成前逐镜/相邻镜/整场计划审查；生成后真实素材起中尾帧/跨镜比较、实际运动、状态、注意、可读性、声音及整体观看，VLM可辅助技术识别但人/强模型判断叙事；不把分类正确或首尾帧相同当成成片合格。
现有 Director Skill .agents/skills/canvas-video-director/SKILL.md 及 docs/planning/WAR-89/director-skill-v0-candidate/stages/shot-plan.md 已有信息任务、相邻Beat/状态、轴侧、机位景别、焦点、动作起中终态、声音先后、切点/注意窗口、局部/整场复查、客观细节误成POV等；R3d补充已有Beat/Blocking/Intent等。PROSE提供真实场级专家文字示范、摄影变化与声音/反应链；Camera Artist提供前镜条件和摄影描述强化，未证明多镜关系正确。新候选是明确30度/尺度变化条件、轴重建、屏幕方向/眼迹/相位、镜间运动起止/速度、语义匹配/蒙太奇/声音桥、多尺度节奏取舍与破例。不宣称现有完整Skill确实缺失每项（未全面读取全部参考卡）或实际质量低；静态重合不等于质量。优先验证创作消费而非重构工程。
## 6 能力候选与第二轮
SB-01 目的/条件/可见效果/反例式单镜摄影词汇（Baseline优先，CA-02补充）；SB-02 邻镜空间/视线/方向/动作/景别关系与重建（Baseline优先）；SB-03 信息揭示/情绪优先的剪辑决策与故意破例（Baseline优先）；SB-04 镜内节奏与镜间声画/运动过渡（Baseline优先方法，音频工程增强）；SB-05 已知状态/顺序/时长与可证几何检查（轻量Baseline优先，精确几何后续增强）；SB-06 ShotBench/CineTechBench视觉技术/生成运镜检查（后续增强，ShotVL可选）；SB-07 专业词汇/合法示例/独立留出评测（参考）；暂不采用未经许可代码/电影资产、专门微调、机械硬阈值、固定多阶段。
第二轮用陌生30–120s剧情，同强模型/预算比较原Director Skill、直接专业基线、附加精简镜组方法；评价叙事忠实、观众信息与表演、单镜目的、镜组连续性、节奏/例外、可执行与实体参考、完成度/修订成本。比较生成前文本与生成后实际视觉分开；局部缺陷不等于整体失败，有意破例需观众效果验证。先建立可工作Baseline，不扩展大知识库。无本项目模型实测；不冻结或推进下一对象。

## 7 用户退出确认（2026-12-10）
用户确认保存并进入下一步；R3f收口，保留SB-01–07与证据缺口。后续研究须检查作者声望与专业实践能力、社区接受度及独立复现，区分证据等级。下一独立对象R3g PACE；无新增实验、Skill/代码修改或架构决定。
