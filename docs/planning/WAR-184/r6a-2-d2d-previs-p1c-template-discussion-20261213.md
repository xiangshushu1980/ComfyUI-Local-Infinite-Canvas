# WAR-189 · Previs P1c 补充讨论：导演手法库与执行预设分层
2026-12-13；用户提出拉片、固定手法收集及 C++ 3D Styles。此为研究与讨论建议，未冻结导演主线方法或改变其任务，不导入资产、不运行 Blender。
## 外部证据
- https://github.com/petergpt/cpp-3d-styles ：README 630个6秒样例、15部长片，视频/recipe/C++/Skill；MIT覆盖原创影片、代码、配方、音轨，排除Apple等第三方素材。主要样例偏视觉风格/动画技法，不直接等价导演叙事模板。
- https://github.com/petergpt/cpp-3d-styles/blob/main/films/twelve-steps-from-the-sea/README.md ：20镜、2946帧24fps，单镜preview/still、camera/action/sound source与制作笔记对应；适合借鉴证据到手法的映射、单镜复审；全片依赖Apple Silicon Metal，Linux仅部分镜头可渲染。不迁移C++执行系统。
- https://www.microsoft.com/en-us/research/publication/the-virtual-cinematographer-a-paradigm-for-automatic-real-time-camera-control-and-directing/ ：1996将film idiom（镜头选择与切换时机）和camera module（几何实现）拆分，支持本研究分层思路；不沿用其自动改变演员位置的执行策略。
- https://data.mendeley.com/datasets/th46h4vdwd/1 CineScale 景别标注数据；https://www.nature.com/articles/s41598-023-43281-w FullShots/MovieShots2 论文，后者提供镜头属性和时间；适合自动拉片结构辅助，不能单凭标签推断情绪/叙事动机或认定可下载再分发原影片。后续需要具体片库授权与实际视频核验。
## 建议边界（待用户决定）
导演知识库：通用拍摄能力 + 可检索的叙事手法/片段案例（情境、目的、观众信息状态、表演节点、镜头组合、切点、适用/反例、来源、可变项）；导演在制作拍摄本时按情境选择或不用、迁移而非照抄；明确引用、改编和理由，避免固定秒数及无条件套模板。保留镜头组与表演节奏的整体关系，不只单镜标签。
Blender 执行库：单镜/动作原语（dolly/rail/marker/pose/path 等），必要的参数化组装仅落实已审核拍摄本，缺失参数记为执行假设；不自动选叙事手法/新增镜头/改表演/节奏。白模发现问题回传导演再修订，隔离导演创作失败与执行失败。
候选实验：少量案例卡（3–5）先验证泛化，现行Skill对照有/无检索，固定模型/剧本/预算，至少留出陌生剧情；观察主动选取与不套模板的能力、表达质量、错误套用、Token和过程，必要时同一白模执行器/真实H3复审。现阶段不建设大规模库，不改变WAR-189 D2d主线既有12剧本/基线。不将建议视作批准。
P1d 原计划继续，若用户选择建立导演手法研究支线，挂WAR-189导演主线作为独立候选研究而非Previs实施。

