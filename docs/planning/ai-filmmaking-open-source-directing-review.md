# AI 电影开源方案与导演规划调研

更新：2026-11-06。阶段性记录，不代表选型定论。

## 研究目标
研究完整 AI 影视制作开源项目，再提取与 Canvas Lab 的 Beat → Shot Plan → H3 Prompt 相关的能力。避免仅挑选独立导演 Skill；也不依据 GitHub Stars 判断质量。

## 当前共识
- Beat 表达导演意图、动作和人物关系变化；Shot Plan 表达镜头方案。Beat 不应机械地映射成固定镜头数。
- Agent 默认自主生成轻量、可检查的 Shot Plan；人工仅在必要时干预。
- 官方 H3 Skill 接收镜头规划并编写 H3 专用 Prompt。可以在同一 Agent 中完成，不必另建复杂架构。
- 先比较静态 Prompt，再决定是否消耗 GPU。继续使用既有 H3 8-step v1.1 LoRA 基线；不引入 Add Guide。
- 分清 Beat 理解、Shot 规划、Prompt 表达与 H3 视频执行四类失败。

## 对比候选
| 项目 | GitHub | 关注点 | 尚需核实 |
|---|---|---|---|
| DirectorSKILL | https://github.com/wuwangzhang1216/DirectorSKILL | Beat Sheet、Blocking、Shot Plan、Continuity Bible | 具体镜头决策规则及效果 |
| ViMax | https://github.com/HKUDS/ViMax | Script2Video、StoryboardArtist、Shot Decomposition、Camera Tree | 镜头数、机位、切换决策的实际 Prompt 与代码 |
| Toonflow | https://github.com/HBAI-Ltd/Toonflow-app | 导演规划、分镜表、题材和风格 Skill、视频 Prompt 分层 | 原始导演规则、镜头数是否基于戏剧需要 |
| MovieAgent | https://github.com/showlab/MovieAgent | 场景、镜头、角色互动分层规划 | 论文与可运行实现对应程度 |

## 本轮观察及限制
DirectorSKILL 的主要价值是可解释的导演中间产物：Beat 描述状态改变；Blocking 描述人物位置、行动、视线、道具关系；Shot Plan 选择镜头；Continuity Bible 管理跨镜头状态。尚不能证明其导演能力最强。

ViMax 公开了从 Script2Video 到分镜、镜头详细描述及 Camera Tree 的工作流；可能适合借鉴镜头描述分离及视角连续性管理。尚未完整审计 StoryboardArtist 的原始镜头选择规则，也没有本机 A/B 证据证明其效果。

Toonflow 将导演规划、分镜表和视频 Prompt 组织为不同环节，并有题材与风格 Skill 的模块化思路。原始 Prompt 尚未完成审计，不能断言其镜头设计优于其他项目。“默认每个片段四镜头”曾来自另一 Toonflow 仓库资料，不应直接归属 HBAI 版本，也不应错误归属 ViMax。

MovieAgent 更偏分层研究框架。其场景与摄影规划思路值得参考，但尚未验证仓库可执行实现与论文方法是否完全一致、能否直接移植。

讨论中提及的 Star 数量是历史快照或近似值，不在本文件中作为实时数据或性能指标。

## 对 Canvas 的可能借鉴
1. Beat → Agent 自主 Shot Plan → 官方 H3 Skill → H3 的职责分离。
2. 在复杂多人、道具交接、并行动作中做轻量 Blocking 和起止状态检查；不强制所有用户填写专业表格。
3. 镜头计划可检查、可局部修改；默认仍是自动导演。
4. 可借鉴 ViMax 的 Camera Tree、Toonflow 的导演知识模块化，但暂不整套接入。
5. 同题对比纯 Beat 与显式 Shot Plan；锁定剧情、Reference、台词、时长、LoRA 和其他变量。

## XIA-57 源码审计收口（2026-11-06）
**任务状态：Done（研究完成，不代表实验验证完成）。** 完整原始源码证据和 blob SHA 以 [Linear XIA-57](https://linear.app/xiangshushu/issue/XIA-57) 中的三轮核查记录为准；本文件只作索引与决策摘要，避免重复维护长篇源文。

| 候选 | 已核查的核心实现 | 可带走的机制 | 证据边界 |
|---|---|---|---|
| [Toonflow](https://github.com/HBAI-Ltd/Toonflow-app) | `shotCraft.md`、`storyboardTable.md`、`directorPlan.md` | 依照观众新增信息与重要动作节点切镜；相邻镜检查人物、道具、视线、动作进度 | 这是 Skill 规范，尚未证明优于原生 LLM |
| [DirectorSKILL](https://github.com/wuwangzhang1216/DirectorSKILL) | `SKILL.md`、Beat Sheet、Blocking、Shot Plan、Continuity Bible | Beat 是状态/压力变化，不等于 Shot；先 Blocking 后选镜；静态不变量与逐镜动态状态账本分离 | “一 Beat 默认一镜头”与时长/身份词数等仅为启发式，不能机械套用 H3 |
| [ViMax](https://github.com/HKUDS/ViMax) | `storyboard_artist.py`、`camera_image_generator.py`、`script2video_pipeline.py` | LLM 自主选镜、首帧/运动/末帧拆解、Camera Tree 在关键帧生成阶段实际复用父机位图像 | Camera Tree 并非人物持物/动作状态账本，也不等于 H3 单次多镜直出 |

**现阶段的三项可验证候选**：镜头是否提供新增叙事信息；人物 Blocking 和 Beat 入/出状态；跨镜动作、持物手和空间连续性轻量检查。此为源码研究推断，不是成片效果已证实。MovieAgent 仅作为已有背景资料，未纳入 XIA-57 三项目审计结项。

## 任务分工与交接（2026-11-06）
- [XIA-57](https://linear.app/xiangshushu/issue/XIA-57)：**Done**，三项目源码、Skill 和关键帧调用链研究的原始证据主入口。
- [XIA-59](https://linear.app/xiangshushu/issue/XIA-59)：**Backlog**，唯一后续验证入口；复用真实上游规则/Prompt，先用原生 LLM + 三项目在相同 Beat 下比较 Shot Plan，再统一 H3 官方 Skill 编译 Prompt。少量 H3 视频须在审阅静态差异后另行确认。必须区分 Shot Plan、Prompt 编译、模型执行三个层面的失败。
- [XIA-58](https://linear.app/xiangshushu/issue/XIA-58)：早期测试草案，与 XIA-59 重叠，已标记为其重复任务；仅留历史记录，不单独执行。
- [XIA-56](https://linear.app/xiangshushu/issue/XIA-56)：纯 Beat + 官方 H3 Skill 原有基线，**不引入**三项目导演规则、不加入 Add Guide，继续独立进行。
- [XIA-36](https://linear.app/xiangshushu/issue/XIA-36)：Shot Planner Skill 实现仍待验证结论，不提前开发。

**尚未开展** XIA-59 的四路对照、H3 Prompt 对照或 GPU 视频测试；研究结束不等于这些测试已有结果。当前无需新增第三份研究总文档，按本索引找到 XIA-57 详细证据与 XIA-59 后续实验即可。

## 新 Agent 阅读入口
先读本文件的任务分工；需要方法与代码证据时看 XIA-57；准备对照实验时看 XIA-59；重跑纯 Beat 基线时读 `docs/planning/beat-first-directing-research.md` 与 XIA-56。
