# WAR-37｜第二轮专业交互参考研究：Boords × StudioBinder

2026-11-17 · Eric · v2 · 来源为官方产品文档，未登录/运行两款实际产品。专业 UI 研究，不是实施证明，也不修改 WAR-35 Schema。

## 研究目标和证据

对现有 ViMax / Toonflow 交互审计作**小范围补充**：Boords 的 Storyboard/Animatic 阅读组织与 StudioBinder 的 Shot List 专业字段。其文档足以支撑信息架构取舍，不足以证明 Canvas Lab 的正式工程能力。

| 资料（官方） | 可核功能 | 本轮判断 |
| --- | --- | --- |
| [Boords Storyboard views](https://boords.com/docs/storyboard-views) | 同一 Storyboard 有 Global/Grid/Shot list/Script/Frame editor/Review 等阅读层级 | 借鉴“总览—单格—专业详情”，不复制其编辑系统 |
| [Boords Creating storyboards](https://boords.com/docs/creating-storyboards) | frame 默认 Label、Action、Sound；可定制字段及显示 | 单卡只放 Why/Evidence/Camera/Seam，原文在详情 |
| [Boords Animatics](https://boords.com/docs/animatics) | 逐格时长、时间轴缩略图、配音/字幕与预演播放 | **后置**：目前 R2 无正式时长、素材、音轨 |
| [Boords Script→storyboard](https://boords.com/docs/script-to-storyboard) | 无图也可先生成结构分镜；脚本与画格是一时快照 | 支持“文本先行”；**但不采用其无同步快照替代版本 Plan 投影** |
| [StudioBinder Shot List customization](https://www.studiobinder.com/blog/shot-lists-complete-customization-intuitive-interface/) | Scene/Shot/Subject/Description/Camera/Size/Type/Movement/Equipment/Lens 可选列 | 保留专业术语、按需展开，不把十余列塞卡片 |
| [StudioBinder Customize columns](https://support.studiobinder.com/en/articles/10310369-how-to-customize-shot-list-columns) | 用户只展示与工作相关的 Shot 字段，Lens 可作为高级列 | 禁止无依据时填造焦距、秒数或设备 |
| [StudioBinder Edit a shot](https://support.studiobinder.com/en/articles/1455274-how-to-edit-a-shot-within-shot-list) | 单镜可打开设置进一步调整 | 借鉴局部聚焦，但其 Save 并非我们的 Gate |

## 对照 DirectorPlan、Beat、Shot、Review

| 我们的概念 | 可借鉴形式 | 最小展示契约 | 特殊限制 |
| --- | --- | --- | --- |
| Story Basis / Intent | Boords 文字/脚本关联视图 | 按需抽屉，显示已有主体/事实引用与意图 | 不建第二套实体库 |
| Beat | Boords Global / Animatic 的观看节奏 | 叙事分组、跨镜导航 | R2 未提供 typed beatRefs，**演示 Beat 不可当正式 ID** |
| Shot | StudioBinder 专业 Shot List | 横向四卡：Why、观众可见证据、摄影短语、接缝；右侧展开 | UI 摘要来自 R2 原文，绝非新 typed 字段 |
| Action / StateDelta | 常规 Shot List 很少表达共享相位 | 关系 Overlay 指向相邻 Shot，展示证明等级 | Shot02→03 目前只有试点文本，不可声称已通过媒体验证 |
| Review | 商业产品评论与状态 | 单镜待证与 Gate 条件分离 | Pilot 人工认可≠WAR-35 正式 Decision/CAS |
| Animatic / Frame | 时间轴、画格 | 仅保留未来插槽，不运行或填假图/时长 | 白模、Animatic 与媒体审阅后置 |

## 与 ViMax / Toonflow 既有审计的合并判断

既有 N1（卡片固定专业阅读层级）、N2（收合 Story Basis）、N4（Agent→Shot 定位）优先落地 v2；N3（叙事关系分离）与 N5（候选 Gate）落实已确认 D2/D3，N6 预演后置。

- ViMax 的分层 Artifact/Storyboard 与 Boords 多视图都支持一份数据、多级阅读，不提供我们的专业 Review Gate。
- Toonflow 的 nodeFocusCard 从 Agent 消息直接聚焦节点：启发 demo 的精准定位；真正 Canvas 的 fit/select API 必须由 WAR-42 实测。
- StudioBinder 可定制专业列说明镜头专业信息需要“先短后深”，不是每卡展示所有技术参数。
- Boords Animatic 可以后续验证叙事节奏，但没有画格、真实时长、音轨时不应做虚假播放器。

## 镜头知识仓库：仅研究最小概念

先以 3 个镜头知识 motif 作为**折叠解释**，不是模板插入或实体库：
1. 观众先知与再遮挡：注意视点、误当角色 POV 的风险。
2. 动作中切：必须连续同一次动作的方向/接触/速度，不重复起势。
3. 唯一道具归属：桌面→林右手→双方接触→周右手，避免复制或隐形交接。

日后知识最小单位可含名称、解决的问题、适用前提、反例和证据来源，先不定义 Schema；不建设 Shot Library UI、Camera Tree 或生产模板。

## 证据与不适用推断

官方文档证明功能说明，不证明 Canvas Lab 已运行或外部产品有 typed Plan、CAS、专业 Check；本轮没有外部工具账号级完整测试，也未复制源码。R2 是 Pilot B 人审接受、非正式 WAR-35 批准。没有图片、媒体、白模、Animatic、付费 API 调用。权威交互 IA 另见 interaction-architecture-v2.md。
