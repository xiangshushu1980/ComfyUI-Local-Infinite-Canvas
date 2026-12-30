# WAR-184 · E7c-1a AI 美术专业能力缺口核查与用户修订
2026-12-10；用户确认缩小专项范围。作为 E7c-1 补充，不冻结、不实施、不重开广泛专业研究。

## 1 用户决定及工作假设
用户指出传统美术技师负责生产美术制品，而当前H3/生图模型已内化大量造型、材质、构图等实现能力；需判断剧情理解与导演拍摄方法是否足以形成美术控制提示。Chat建议以视觉叙事、艺术方向、色彩叙事、模型引导的缺口核查代替传统美术体系研究，用户同意。保留四独立职能，区别专业创作判断与技术执行；模型具备美术先验是合理工作假设，不代表其能可靠实现任意设计、保持身份/风格或独立评价自己。第一期真实生成与人审仍必需。

## 2 实际已有资料与运行差距
从systemd WorkingDirectory核现运行发布 unified-90ae2b8-war174-i7r1；plugins/canvas-lab-director/skills 仅 script/entity/director。Entity SKILL.md 实际为身份消歧、状态、关系、认知与资产一致性，非原创视觉设计。Director src/skills.json 含八项（SKILL、knowledge-index、resume-context、review-method、beat、blocking、intent、shot-plan）；当前主文及stage有观看任务、表达政策、摄影空间/注意/声画，但未见完整独立美术/色彩体系。加载器直接读取Director SKILL.md主文，不能将历史资料自动视为现时注入。历史上游资料在 /home/sean/projects/canvas-lab/docs/validation/XIA-33-actual-skill-comparison/director-skill-upstream/，非当前运行源码。
|已有历史文件|可复用专业内容|处理|
|---|---|---|
|references/lighting-and-color.md|光源/明暗/色温、色彩系统、随情感变化的color script、连续性、可观察提示|共享视觉知识，导演侧光照实施；去除固定规则与未经验证模型断言|
|references/genre-playbooks.md；director_styles/ 20份风格资料|风格组合、类型视觉策略、色彩/摄影/表演/声音互作|可选案例与灵感，不固定类型模板、镜长配额或导演模仿|
|assets/director-book-template.md|视觉主张、色彩脚本、主辅色、时代/材质/道具锚点|抽取少量有理由的视觉基准，不采用整模板/固定数量|
|references/continuity-bible.md|角色衣装/地点/道具身份、色彩连续、状态|复用判断原则，不恢复旧schema和所有ID要求|
|references/prompt-lexicon.md|材质/光照/纹理词汇、具体可见描述|工具提示参考，后端适配另验|
现有 M4 1–3 组剧情/人物/主题视角、3–6组表达/摄影/声画、PROSE基准—触发—变化—对照及2a实体原创/参考设计提供充足起点。缺口集中于将语义理解转为具体可见的造型/环境选择，以及模型提出候选后的专业评价/采用，而非缺少绘画技法。未逐份完整复审20个风格文件或进行新模型测试。

## 3 小范围专业实践证据（2026-12-10读取网页）
- Walt Disney Animation, Visual Development: https://www.disneyanimation.com/process/visual-development/ 。工作室官方介绍与作品样例：用剧本和导演愿景引导角色、世界的视觉探索；色彩、设计、构图和单个关键时刻均服务主题。官方职业实践描述，非AI实测。
- Production Designers Collective, How do you define production design for animation?: https://www.productiondesignerscollective.org/how-do-you-define-production-design-for-animation/ 。Pixar production designer从人物出发塑造可信世界，利用视觉主题和变化表达潜台词与历史；色彩脚本是全片情绪和基调的地图，而不是剧情逐格插图；可有意识省略非关键视觉细节。实务经验，非可保证效果的公式。
- The Science Behind Pixar, Story and Art: https://sciencebehindpixar.org/pipeline/story-and-art 。概念设计及Finding Nemo、The Incredibles真实color script样例，支持色彩/光线方案作为创作沟通手段。
- American Film Institute, How to Break Into Production Design at AFI (2026-04-20): https://www.afi.com/news/how-to-break-into-production-design-at-afi/ 。视觉设计以故事、人物、情绪、意义为目标，涉及世界、材质、色彩，需与导演摄影协作。专业教育机构说明，非方法比较实验。
四者支持轻量视觉发展/艺术方向/情绪视觉地图；不导入传统部门组织、制作工序、建模绘画技术，不扩展专项。没有独立LLM/H3美术效果证据，不能预断专门Skill有增益。

## 4 修订E7c-1建议：轻量 Art Direction + Entity/Reference
保持独立美术与实体职能（不是让导演兼任），复用共有剧情/视觉语言，以四项工作能力为核心：
1. 剧情→可见设计：角色生活史/选择/处境/关系、场景功能及文化时代、道具叙事作用；从轮廓、材质、磨损、尺度、色彩、空间及细节密度寻找可见线索。保留未知，原创D与原文F区分；可提出新视觉隐喻，不强塞象征或刻板心理色彩。
2. 艺术方向与色彩关系：少量表达主张、整体媒介/风格、主辅色及明暗/质感关系、关键反差和随叙事变化；可用关键时刻图或文本色彩脚本（简单作品不强制）。美术决定世界物体/外观；导演决定镜头实际光色、构图和观看体验；综合者选择作品级表达方向/冲突取舍。共用方法不复制知识，不规定一颜色对应一情绪。
3. 控制与放权：明确剧情/用户/身份/状态/可拍硬约束、有艺术理由的偏好、开放创作区。模型负责具体造型/细节及候选视觉实现，Agent提出设计问题、适当探索/选择/局部修订；只在关键元素、模型误解或漂移有证据时提高提示精度/补参考。不以长提示词或固定美术模板为专业性。关键参考与采用版仍明确，不能假定模型自动保持跨次一致。
4. 候选评价与可用参考：区分漂亮、故事表达、人物可辨识、角色间关系、功能/空间、用户参考保真、实际媒体一致及可拍性；有真实图片感知才由Agent评价相应内容，否则人审。单图优先，按镜头缺口补状态/视角/布局，保留声音身份边界。参考图与镜头首帧不混同。
建议将1–2主要作为轻量美术专业入口的共享/独立应用，3–4与2a实体/参考设计及模型工具手册配合；不预定文件数、不要另建复杂美术方法树或艺术评分框架。角色职责、专业知识、具体作品与模型提示仍分离。艺术方向未确定可先让模型提供候选，采用后保留关键不变量；不要求正式色彩脚本或完整美术设定集。实际工具提示词根据模型真实能力验证。

## 5 对照示例（纸面非实测）
情境：曾富有如今落魄却保有尊严的老人（假设输入）。剧情/导演可直接要求外观体现落差而非直说贫穷；轻量美术方法进一步问哪些生活线索与人物行动相符、哪些颜色/形状应与环境形成可读关系、哪些细节在镜头能读到、什么可以交给模型。可选D：剪裁尚佳但袖口磨损的旧衣，维护整洁但陈旧的房间；允许模型探索具体服装和室内细节；不强行指定每处颜色纹理，不把贫穷刻板化。若后续镜头仅见手，可将磨损线索换为袖口或关键物件；若模型生成华丽新衣破坏目标，则局部明确磨损程度和参考。以上未生成，无媒体E。

## 6 验证与边界
先对照A现有剧情/导演专业方法+模型自由设计与B同输入、同LLM/生成模型/参考/预算+轻量美术方法；保持其他条件和评价尺度不变，采用陌生短剧情、实际生成候选与必要片段，人工观看；区分艺术适切/原创性、叙事可读、身份参考保真、跨镜一致、实际可拍、尝试次数和修订成本。不要混同知识A+/B或历史职能A/B，建议称 Art-0/Art-1；无需先启动完整对照，纳入R5c-3可选局部实验。若Art-0已足够则减少专门方法，若发现具体缺口才补专业研究。四独立职能的用户决定不变。Chat纸面核查收口候选，E8 Astra独审及真实验证待办，E7c-2仍待确认。不调用Astra/PI/Strata/GPU，不改业务、现有Skill或部署。
## 7 本地历史参考SHA256
lighting-and-color.md fb34edea030bbb29b047ff7e489968dded8978f1a3acb768ede230a1c106792b
genre-playbooks.md 5713431b20dcd6c4804d086385106ecce9ef483210287dfdceacc351077d33e1
director-book-template.md d6f0901207a822220fe87a7ca2feeea0ddeaf142a168a03704456e69b0ad68b0
continuity-bible.md 92aad85488aee0fcad6d432ce29f66286d66245bb2a17499a325afb356c74826
prompt-lexicon.md 8e2172f9255dbc9ce51b7f54af9cb570283808a6ad4aa34fcf439c56c513138f
