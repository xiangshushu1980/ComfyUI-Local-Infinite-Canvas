# WAR-184 · 证据索引（L3）
更新 2026-12-09；索引来自既有报告和 Linear，未在整理任务中重新抓取外部来源。当前目录原有14份均为 Markdown；没有已保存的论文 PDF、源码树、实验原始输出或数据集可在本目录核实。以下外部链接不是本地归档；其他目录是否有副本未核查。报告中的源码摘录、表格数值、prompt、人工例为已保存二手研究记录，不冒充原始证据。无本项目模型或框架实测。
## R1a NKW
- 外部：论文 https://arxiv.org/abs/2606.05724 （2026-06-04）；索引正文 https://academ.us/article/2606.05724/ ；直接 PDF 未取得。固定源码 https://github.com/roytian1992/NarrativeKnowledgeWeaver/tree/f726d40b8763df2bc9a7e6d2f64c4f8492a6b2b1 （早于论文，license 未确认）。
- 本地：[原报告](r1a-nkw-research-20261209.md) 证据/源码/作者实验；[补充](r1a-nkw-first-pass-supplement-20261209.md) §0–4 论文工具/实际 I/O/阅读卡，§5 人工例，§6 下游，§7–8 局限与未决。
- 缺口：原始 PDF/固定本地源码、下游 supplementary 模块、独立复现及实际创作结果；作者 §7、Table4/12/22 等见报告。
## R1b EventSocraticKG
- 外部：AKBC 2026 DOI 10.18653/2026.akbc-1.9；https://aclanthology.org/2026.akbc-1.9.pdf。论文设计/作者实验，未发现公开实现。
- 本地：[报告](r1b-eventsocratickg-research-20261209.md) 证据/方法/钥匙人工例/实验与代价。论文页截图曾核查，未见本地截图文件。
- 缺口：公开源码、许可、独立复现、原始实验及短片创作实证。
## R1c E²RAG
- 外部：EACL 2026 https://aclanthology.org/2026.eacl-long.90.pdf ；前稿 https://arxiv.org/abs/2506.05939 ；固定 MIT 源码 https://github.com/zyzhang1130/EntityEventRAG/tree/5b6c7f6a79c07804e809f94126322fd2ca24776f ；外部故障 https://github.com/zyzhang1130/EntityEventRAG/issues/1 与修复 https://github.com/zyzhang1130/EntityEventRAG/pull/2 （5项回归由 PR 报告，非本项目测试）。
- 本地：[报告](r1c-e2rag-research-20261209.md) §1–4 存储/源码/接口，§5 作者实验（Table30 等），§6 对比，§7 人工例，§8及用户退出。
- 缺口：完整 ChronoQA 题库/作者输出/环境锁定，方向风险运行核验、独立创作质量；本地原始证据未见。
## R1d SocraticKG
- 外部：ACL Findings 2026 https://aclanthology.org/2026.findings-acl.1951.pdf ；前稿 https://arxiv.org/abs/2601.10003 ；固定 MIT 源码 https://github.com/LABA-SNU/SocraticKG/tree/e77062ce9304a899636c03a49efb5bd253d5e2e8 （公开 prompt txt）；复现询问/作者澄清 https://github.com/LABA-SNU/SocraticKG/issues/1#issuecomment-7158661990 。
- 本地：[报告](r1d-socratickg-research-20261209.md) §1–3 证据/方法/接口/prompt，§4 作者实验，§5 对比，§6 人工例，§7及用户决定。
- 缺口：评测脚本、完整预测、模型快照/供应商、运行 manifest、聚类约束，独立质量复现；未保存外部原件。
## R2a Narra
- 外部：固定 MIT 源码 https://github.com/florinutz/narra/tree/1225a962b9313f96f30f59b2849d763f71c9d068 （Cargo 0.1.0、代码/测试/CI）；未发现论文。
- 本地：[报告](r2a-narra-research-20261209.md) §1–7 数据/时序/认知/接口/静态缺陷，§8 人工例，§9及后续用户讨论。
- 缺口：固定 commit CI 成功及运行验证、原始源码本地归档、作者专业实验和独立质量复现。
## R2b EvolvTrip
- 外部：arXiv v1 https://arxiv.org/abs/2506.13641v1 ；固定仓库 https://github.com/Bernard-Yang/EvolvTrip/tree/bee5b7bd92ad3a2646bf44270b914c4543e190eb （仅 README/图，非源码）；数据线索 https://huggingface.co/datasets/yangbh217/EvolvTrip 未取得；OpenReview 正式录用未核实。
- 本地：[报告](r2b-evolvtrip-research-20261209.md) §1–3 证据/论文方法/Table A6 prompt，§4 作者实验/限制，§5 人工例，§6及用户讨论。
- 缺口：实际代码、许可、数据、运行原始输出/独立复现；心理方法可独立验证，不冒充框架运行。
## R2c Remember Me
- 外部：arXiv v1 https://arxiv.org/pdf/2612.02922 ；会议 https://computationalcreativity.net/iccc26/accepted-papers/ ；固定 MIT 源码 https://github.com/usc-caisplusplus/kg-story-persistence/tree/429250f666206cf199de1af359a330ac77a2c0c5 。
- 本地：[报告](r2c-remember-me-research-20261209.md) §1–3 证据/代码/风险，§4 作者实验，§5 人工例，§6及退出；依赖文档链接见 §3。
- 缺口：作者100故事、快照/CSV、统计脚本、环境锁定、实际依赖版本与分页风险实测、独立质量结果。
## R2d STAGE（第一轮静态研究收口）
- 论文：[v9 2026-08-04](https://arxiv.org/html/2601.08510v9)，§3–5、§7–8、A2/A6/A7、B.2–B.5、C.1–C.4，Tables 1–4/A11/A15/A16/A21/A26–27。旧仓 [zhuiwen-ai/STAGE](https://github.com/zhuiwen-ai/STAGE) 与 [HF旧格式](https://huggingface.co/datasets/anonymous-stage-dataset/STAGE) 不混用。
- 固定源码：[809ea665783879da77f4f30bf7f5be771525f514](https://github.com/roytian1992/STAGE_v0/tree/809ea665783879da77f4f30bf7f5be771525f514)；README/EVALUATION/manifest（2318 files，不含自身）；Task1 prediction/evaluation CLI、task1_metrics、Task2 direct prediction/evaluation CLI、Task3 single prediction/evaluation CLI、visibility.py、抽样中文 reference asset/QA CSV；文件和 blob 定位见报告 §4/8。
- 本地：[研究报告](r2d-stage-research-20261209.md)（含人工四场例、实验值、评测/创作迁移边界及待验证清单）；原始论文/源码/数据未本地保存。缺口：合法原剧本与 SHA 匹配、完整主表 RAG 运行链、Task I language 适配、完整角色资产/prompt/旧适配、作者原始预测及日志、独立复现、代码许可。无模型运行/实验，用户确认继续。
## R3a GraphStory（第一轮静态收口，降为交互参考）
- [arXiv:2606.16102](https://arxiv.org/abs/2606.16102)，v1 2026-06-15；[作者主页](https://ltnghia.github.io/publications/)，[DBLP](https://dblp.org/rec/journals/corr/abs-2606-16102)。[正文索引](https://www.researchgate.net/publication/407115112_GraphStory_Collaborative_Story_Writing_through_Event-Based_Narrative_Editing) §3、§4.1–4.4 图2–4、§5.1–5.4 图5–7、§6–7；论文CC BY-NC-SA 4.0。arXiv PDF/HTML访问失败，未保存/核验原件图像与精确图表值。
- [目录交叉核查](https://github.com/Picrew/awesome-llm-story-generation) 无对应源码/项目链接；作者仓库、release、commit、prompt/API、代码许可、原始日志及独立实测未找到，不声明不存在。无可固定源码。
- 本地：[研究报告](r3a-graphstory-research-20261209.md) 含四场人工例、作者实验、专业/工程边界与第二轮待验证问题；原始论文/源码未本地保存；无模型运行。
## R3b FilmAgent（第一轮已收口）
- [原论文 v1](https://arxiv.org/abs/2501.12909v1)，[正文索引](https://www.researchgate.net/publication/388317891_FilmAgent_A_Multi-Agent_Framework_for_End-to-End_Film_Automation_in_Virtual_3D_Spaces) §3–5 Table2 Fig5；arXiv HTML/PDF及镜像PDF未成功打开，原图未核。[官方项目](https://filmagent.github.io/) 有环境与视频，未逐片观看。
- [固定 2025-02-24 原版](https://github.com/HITsz-TMG/VideoClaw/tree/fbf9ec4ffb33032bc30732f437f68a669af7ae67)，tree e4fb18de69bf3f26e3349a93dc742d699e518d0b；[更名提交](https://github.com/HITsz-TMG/VideoClaw/commit/156269798491c99ea274d882ca0acda1b9d129c5)。固定路径 FilmAgent/Prompt/（director_1–9、screenwriter_1–5、actor、cinematographer、shot_review）、main.py L13–68/244–304/308–371/375–466/469–589/590–692、util.py、LLMCaller.py、Locations/{actions.txt,shots.txt,rotateandtrack.json,Office/position.json}、scripts/full/1/script.json、GenerateAudio.py。原版README外部Unity链接/Apache badge；原tree无LICENSE，不确认资产许可。
- [评审式分析](https://pith.science/paper/2501.12909) 非独立复现或已证真人评审；作者实验与本地人工示例分开。固定源码与论文原件未本地保存，无执行实测；[本地报告](r3b-filmagent-research-20261209.md) §1–7 记录源码、统计、缺口和 FA-01–06。
## R3c VideoClaw（第一轮静态研究候选完成，待共同讨论）
- [固定源码16c1ce0](https://github.com/HITsz-TMG/VideoClaw/tree/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3)，README、LICENSE MIT、video-claw/SKILL.md、references/workflow目录；backend/core/agents/{script_agent,storyboard_agent,character_agent,reference_agent,video_agent,doctor_agent,editor_agent}.py；backend/prompts/{script,storyboard,character,reference,video,setting,doctor}/；core/orchestrator.py、api/routers/workflow.py、docs/session_format.md。固定路径/行号见L2；仅新版。
- 作者案例见固定README；未逐片播放。[用户口型/配音询问#32](https://github.com/HITsz-TMG/VideoClaw/issues/32)、[#31](https://github.com/HITsz-TMG/VideoClaw/issues/31)、[#24](https://github.com/HITsz-TMG/VideoClaw/issues/24)、历史[#21](https://github.com/HITsz-TMG/VideoClaw/issues/21)；[外部项目分析](https://hysenlabs.com/projects/hitsz-tmg-videoclaw)。[LIT](https://arxiv.org/abs/2610.41865) [HTML索引Table16](https://thelatestinai.com/papers/2610.41865)；[VAHBench](https://arxiv.org/abs/2611.20535) [成绩索引](https://www.benchmarkalmanac.com/benchmarks/vahbench/)，未核全原件/协议，不与旧FilmAgent混用。
- 本地：[研究报告](r3c-videoclaw-research-20261209.md) §1–10，含四场H例、VC-01–07、源码缺陷/限制。原始源码、论文、视频未本地保存；未找到新版独立原论文；tag未核、缺作者完整质量/成本/修改日志、逐片视审及本项目实测；不冻结、不自动推进。
## R3d SAGE / PROSE（第一轮静态研究及摄影补充收口）
- [arXiv v1](https://arxiv.org/abs/2608.17468)、[HTML原文](https://arxiv.org/html/2608.17468v1)，§3–5、Appendix A–D、Tables1–4/Figs1–9（正文及图注，未核原图内全部规则）。作者实验非独立复现。
- [固定PROSE 0b33135d4731876c2619b898ac51557bb2f69225](https://github.com/creDreams/PROSE/tree/0b33135d4731876c2619b898ac51557bb2f69225)，README、LICENSE CC BY4.0、完整tree清单、Beyond EP001剧本/分镜和My Cure EP001分镜样例，固定blob见L2 §3。releases空、tags接口失败；完整SAGE实现/知识包/提示词、日志、训练成本、独立验证未取得。
- 本地：[报告](r3d-sage-prose-research-20261210.md) §1–5，含SG-01–06和人工四场例。原始论文/数据未本地复制；无执行实验；不得将数据许可证外推至未发布代码。
- [专业摄影补充报告](r3d-prose-cinematography-supplement-20261210.md)：固定PROSE 0b33135，Beyond EP001/010、His Toyboy EP001（仅非露骨段落）、My Cure EP001/018，五对文件blob及镜号/CSV记录号见§2；现有Director Skill实查 `.agents/skills/canvas-video-director/SKILL.md`、WAR-89四阶段卡；不复制原始材料，无全量统计/独立运行。SG-P01–09为人工归纳，不是SAGE原始规则。下一对象初筛 [Camera Artist](https://arxiv.org/abs/2604.09195)，非完整研究。
## R3e Camera Artist（第一轮静态研究及讨论收口）
- [arXiv v1](https://arxiv.org/abs/2604.09195)，[HTML §II–III、附录 A–B、Tables I–III、图注](https://arxiv.org/html/2604.09195v1)，[实验室出版列表](https://cuc-mipg.github.io/publications/)（ICME 2026，Code无链接）；PDF打不开，Fig10/11图内完整提示词未核；[代码索引无仓](https://papers.app.nz/view/paper?id=1380121)。未取得实现、权重、580对训练数据、额外8例原始数据、独立实测；论文非代码许可。
- 上游 [ShotBench仓](https://github.com/Vchitect/ShotBench)、[项目](https://vchitect.github.io/ShotBench-project/)、[论文v1](https://arxiv.org/html/2506.21356v1)、[NeurIPS摘要](https://papers.nips.cc/paper_files/paper/2025/hash/bc94f2e93a8b05573e8e787d35665ca6-Abstract-Conference.html)、[HF数据卡](https://huggingface.co/datasets/Vchitect/ShotBench/blob/main/README.md)；HF标Apache-2.0，电影素材版权另核；版本统计差异，仓commit/原始数据未固定或下载。
- [本地报告](r3e-camera-artist-research-20261210.md) §1–6，CA-01–06、四场H例及证据局限。原始外部文件未本地复制，无运行实验；不将上游标签当导演规则或CLI公开训练集。
## R3f ShotBench 与专业镜头组合语言（第一轮静态研究及讨论收口）
- [论文v2 §3–5、附录C/D](https://arxiv.org/html/2506.21356v2)、[NeurIPS主会](https://papers.nips.cc/paper_files/paper/2025/hash/bc94f2e93a8b05573e8e787d35665ca6-Abstract-Conference.html)、[固定仓0f337a3](https://github.com/Vchitect/ShotBench/tree/0f337a337a8cf2743e4bf4751d849fc0e8919f44)、evaluation/shotvl/evaluate.py blob 1c2090ddac6e9187366d3c487932c604766123fd、evaluation/calculate_scores.py blob 9f38058cdf3e6244902f33a7df6f104a1accf508；[HF实数据预览](https://huggingface.co/datasets/Vchitect/ShotBench)、[ShotQA](https://huggingface.co/datasets/Vchitect/ShotQA)、[ShotVL](https://huggingface.co/Vchitect/ShotVL-7B)；v1.1具体revision未核，训练代码/仓许可证缺，HF许可不覆盖电影原版权。
- [CineTechBench项目](https://pris-cv.github.io/CineTechBench/)、[NeurIPS DB](https://proceedings.neurips.cc/paper_files/paper/2025/hash/4e17f622f4259d0d64331310d2674902-Abstract-Datasets_and_Benchmarks_Track.html)、[仓](https://github.com/PRIS-CV/CineTechBench)；限范围，未核完整实验表/固定版本/许可。
- [MIT电影术语](https://shea.mit.edu/ramparts/commentaryguides/glossary/filmlexicon.htm)、[Grammar of the Edit](https://www.oreilly.com/library/view/grammar-of-the/9780240526003/xhtml/Glossary.xhtml)、[Murch Rule of Six课程引用](https://blogs.ischool.berkeley.edu/i290-viznarr-s12/the-rule-of-six-walter-murch/)、[Adobe J/L](https://www.adobe.com/creativecloud/video/discover/j-cut-and-l-cut.html)；作者声望/社区快照与来源见报告§1/4。未完整读教材或复制影片，未找到独立专业创作复现。
- [本地报告](r3f-shotbench-shot-combination-research-20261210.md) §1–6；现有Skill入口及WAR-89 shot-plan卡静查，四场H例，SB-01–07。原始外部资料未本地复制；无实验。
## R3g PACE（第一轮静态研究及讨论收口）
- [arXiv](https://arxiv.org/abs/2609.19853)、[v2修订说明索引](https://arcxiv.org/abs/2609.19853)、[v1正文抽取 §7.6/Table4](https://paperz.dev/papers/5d202048-74d4-4dbf-a7cc-e9c74fedb8b3)、[Pith v1机器评议](https://pith.science/paper/2609.19853)；直接abs/html/pdf无法打开，无v2完整正文/PDF截图；不可将机器评议当独立人评。
- [固定源码](https://github.com/StudioPiLabs/pace-core/tree/0f8f76fa60239b1ccfd3dc49bed48fa8dff3706b)、[v0.15.1](https://github.com/StudioPiLabs/pace-core/releases/tag/v0.15.1)、[依赖skills固定tree](https://github.com/StudioPiLabs/pace-scene-skills/tree/c754243278cfc7594b9182c3b38224ba560a6d51)；固定文件blob及静态范围见[L2报告](r3g-pace-research-20261210.md)§6，MIT core；外部依赖许可、作者履历、正式评审、社区采用/独立实测未核实。未复制外部原件，无运行。
## R3h CineCrew（第一轮静态研究及讨论收口）
- [arXiv](https://arxiv.org/abs/2609.07720)、[v1正文](https://arxiv.org/html/2609.07720v1)、[PDF](https://arxiv.org/pdf/2609.07720)截图11/12/14页、[ECCV Springer](https://link.springer.com/book/10.1007/978-3-032-37023-5)、[项目演示](https://jiabenchen.github.io/cinecrew/)；[固定源码](https://github.com/Ironieser/CineCrew/tree/3eac773704088f65ae2e24054c48fccbd4172f2d)，Apache2.0、选定文件blob与核查范围见L2 §6。
- [Continuo](https://arxiv.org/abs/2611.37030)、[VOL-Agent v2](https://arxiv.org/html/2611.23950v2)为外部对照线索/部分协议，不等于完整复现；作者资历及缺口、实验反例、四场H及CC-01–06见[本地报告](r3h-cinecrew-research-20261210.md)。未本地复制原件、未运行代码/模型，未逐片播放或全面核验外部实验。
## R4 最小知识工程（静态候选完成）
- 本地：[R4报告](r4-minimal-knowledge-engineering-20261210.md) §1–8，开发树 0ce98ac 的 packages/ai-director/src/director-domain/{knowledge-documents,store,professional-identities,script-object-revisions,script-knowledge,script-query,revision-store,script-review,business-query,business-recovery-cli}.ts；正式 service 路径 unified-90ae2b8-war174-i7r1（仅只读查询）。WAR-174 开发树 docs/planning/WAR-174/r4-d-architecture-review-discussion-20261208.md、i9-r3c-real-run-failure-checkpoint-20261208.md；未重新执行。Linear R3h退出 d430527b-1d82-4c5a-ad38-81971e1afbf2。
- [LightRAG论文](https://aclanthology.org/2025.findings-emnlp.568/)、[release](https://github.com/HKUDS/LightRAG/releases) v1.5.9rc1/3ebcec5，前v1.5.8；[编程指南](https://github.com/HKUDS/LightRAG/blob/main/docs/ProgramingWithCore.md)、[base.py](https://github.com/HKUDS/LightRAG/blob/main/lightrag/base.py)、[LICENSE](https://github.com/HKUDS/LightRAG/blob/main/LICENSE)、[issue2488](https://github.com/HKUDS/LightRAG/issues/2488)、[issue1413](https://github.com/HKUDS/LightRAG/issues/1413)；main文档非tag完整静查。
- [Graphiti repo](https://github.com/getzep/graphiti)、[MCP latest](https://github.com/getzep/graphiti/releases/tag/mcp-v1.1.5)、[edges.py](https://github.com/getzep/graphiti/blob/main/graphiti_core/edges.py)、[Zep论文](https://arxiv.org/abs/2501.13956)；core最新版本未确认，Apache2.0，作者实验非独立。
- [LangExtract repo](https://github.com/google/langextract)、[v1.7.2 releases](https://github.com/google/langextract/releases)、[resolver.py](https://github.com/google/langextract/blob/main/langextract/resolver.py)、[extraction.py](https://github.com/google/langextract/blob/main/langextract/extraction.py)；Apache2.0；[GraphRAG repo](https://github.com/microsoft/graphrag)、[v3.3.0](https://github.com/microsoft/graphrag/releases/tag/v3.3.0)、[论文](https://arxiv.org/abs/2404.16130)，MIT。未固定完整tag。
- [Continuo](https://arxiv.org/abs/2611.37030v1)、[摘要镜像](https://zga-arxiv.unionpdf.com/abs/2611.37030)，HTML不可达；[VOL-Agent v2](https://arxiv.org/html/2611.23950v2) §3/4 tables2/3、[论文仓链接](https://github.com/um-lab/vol-agent)本次不可访问；两者代码许可/独立复现/专业实践资历未核实。未本地复制原件，不把摘要当源码，不引入框架，无模型/GPU实验。能力/对照与限制见L2。
## 共同依据与后续实验
四场钥匙原文：L0 与历史 research-plan §4；所有已有分析示例为人工推演，不作盲测答案。用户决定与退出：Linear WAR-184 原描述与评论（保留不改），以及各报告末尾、two-pass、综合讨论、历史 capability-map 快照。证据等级及待验证问题见 L1。
后续每个专题按 ID/日期记录相关研究报告章节、来源版本/链接/本地路径、输入/提示词/实际模型或代码版本/预算/评价、原始可见输出/指标/失败/局限、作者实验与独立或本项目结果区分。缺失标待取得；原始文件仅在实际保存后标路径及校验值，禁止仅用摘要替代；若未采纳保存理由。第二轮启动前确认每个对象的证据和待验证清单可回查。

## R5a 综合归类（2026-12-10）
- [L2综合报告](r5a-capability-synthesis-20261210.md) §1–6：依据本索引16组专项与R4条目，按需回查EvolvTrip/VideoClaw/PROSE/CineCrew/R4；§4记录现有Skill静查路径与范围。能力归并、覆盖、优先级为H，不新增作者或独立实验证据；无T。实际有效Skill、实体视觉专项与成片质量未验证；R5b定向补查既有资料，不扩大第一轮研究对象。

- R5a补充核验：同名报告现行32组口径及并发检查点见§7。开发树0ce98ac与服务目录90ae2b8十份专业文件SHA256相同，详§2；WAR-177范围稿限范围读取，历史H3提示词未核当前生效，未验收实际运行注入。旧24组统计仅保留历史。

## R5b-A1 独立审核
- [A1报告](r5b-a1-narrative-review-20261210.md)；[固定输入](evidence/r5b-a1-astra-narrative-20261210/input.md)、[Astra正式输出](evidence/r5b-a1-astra-narrative-20261210/review.md)、同目录events.jsonl/stderr.log/编码失败记录。只读GPT-6 Astra High，exit=0，48.60s，未联网或新增实验。输入不含Director全文，学术/社区取既有记录。上一总审部分结论见evidence/r5a-astra-20261210/partial-findings.md，不是正式审核。

## R5b-A2 独立审核
- [A2报告](r5b-a2-directing-review-20261210.md)；[固定输入](evidence/r5b-a2-astra-directing-20261210/input.md)、[正式Astra输出](evidence/r5b-a2-astra-directing-20261210/review.md)、同目录events.jsonl/stderr.log。只读GPT-6 Astra High，exit=0，69.99s；输入实际Director入口/四卡/Review、R3 L1/L2摘录及PROSE专业方法，未包含全部K索引/Resume，未重新联网或创作实测。

## R5b-A3 独立审核
- [A3报告](r5b-a3-assets-engineering-review-20261210.md)；[固定输入](evidence/r5b-a3-astra-assets-20261210/input.md)、[正式Astra输出](evidence/r5b-a3-astra-assets-20261210/review.md)、同目录events.jsonl/stderr.log。只读GPT-6 Astra High，exit=0，55.04s；Entity原文/Director Shot Plan/R4及相关L1、WAR-177/178/171记录摘录；未联网/运行验证。

## R5b-B 综合筛选
- [综合筛选报告](r5b-b-capability-selection-20261210.md)；依据R5a 32项矩阵、[A1](r5b-a1-narrative-review-20261210.md)、[A2](r5b-a2-directing-review-20261210.md)、[A3](r5b-a3-assets-engineering-review-20261210.md)及最新Linear。Chat综合，无新增Astra/联网/运行/生成证据；能力候选非验收/选型冻结，原项目证据索引保留。

## R5c-1a Astra独立主设计
- [设计输入](evidence/r5c-1a-astra-design-20261210/input.md)、[原始设计](evidence/r5c-1a-astra-design-20261210/design.md)、[事件](evidence/r5c-1a-astra-design-20261210/events.jsonl)、[退出记录](evidence/r5c-1a-astra-design-20261210/run-status.txt)、[Chat审核](r5c-1a-astra-professional-design-review-20261210.md)。74s exit=0，未联网、未运行创作或修改Skill；为候选设计证据非T质量实测。首轮超时证据仍保留evidence/r5c-1-astra-design-20261210/。

## R5c-1a补充 Astra方法组合
- [输入](evidence/r5c-1a-methods-astra-20261210/input.md)、[原始设计](evidence/r5c-1a-methods-astra-20261210/design.md)、[事件](evidence/r5c-1a-methods-astra-20261210/events.jsonl)、[退出记录](evidence/r5c-1a-methods-astra-20261210/run-status.txt)、[审核](r5c-1a-professional-method-combination-review-20261210.md)。71s exit=0；原始资料为既有研究及Skill快照，未重新联网或实测。

## R5c-1a M1 最终方法独立选型
- [Chat审核](r5c-1a-m1-final-method-review-20261210.md)；[M1a原设计](evidence/r5c-1a-m1-final-20261210/m1a-design.md)、[M1b原设计](evidence/r5c-1a-m1-final-20261210/m1b-design.md)、[来源清单](evidence/r5c-1a-m1-final-20261210/sources.tsv)；同目录含固定输入、brief、events、stderr及run-status。实际部署文件静查、既有研究报告摘录，非创作实测。运行Hindsight空查询及CLI上下文开销见审核。

## R5c-1a M2 最终专业方法独立选型
- [Chat审核](r5c-1a-m2-final-method-review-20261210.md)；[Astra原设计](evidence/r5c-1a-m2-final-20261210/design.md)、[固定输入](evidence/r5c-1a-m2-final-20261210/selected-input.md)、[来源清单](evidence/r5c-1a-m2-final-20261210/sources.tsv)、[输入片段SHA](evidence/r5c-1a-m2-final-20261210/selected-sections.tsv)，同目录含完整候选包、brief、运行日志。部署内嵌Skill静查和已存原研究，未验证宿主实际注入或媒体效果。

## R5c-1a M3 最终专业方法独立选型
- [Chat审核](r5c-1a-m3-final-method-review-20261210.md)；[Astra原设计](evidence/r5c-1a-m3-final-20261210/design.md)、[固定输入](evidence/r5c-1a-m3-final-20261210/input.md)、[来源清单](evidence/r5c-1a-m3-final-20261210/sources.tsv)；同目录含brief、运行日志。部署Shot Plan静查及旧研究来源回查，未重新核验外部原件或媒体效果。

## R5c-1a M4 综合裁决
- [Chat审核](r5c-1a-m4-final-method-review-20261210.md)，[Astra原设计](evidence/r5c-1a-m4-final-20261210/design.md)，[Chat比较矩阵](evidence/r5c-1a-m4-final-20261210/comparison-matrix.md)，[固定输入](evidence/r5c-1a-m4-final-20261210/input.md)，[来源SHA](evidence/r5c-1a-m4-final-20261210/sources.tsv)，[1b交接](r5c-1b-handoff-20261210.md)；同目录运行日志。前期原文研究可追溯但未重新检索，无成片实测。

## R5c-1b Chat知识消费比较
- [讨论稿](r5c-1b-knowledge-consumption-discussion-20261210.md)；来源为M4原设计/审核/交接（SHA与Linear一致）、最终选型委托和R4既有静态研究。钥匙例及A/B/C均人工推演/待验证，非Astra独立裁决，无媒体实测或新外部证据。

## R5c-1b Astra最终知识消费独立设计
- [Chat审核](r5c-1b-final-knowledge-consumption-review-20261210.md)、[原设计](evidence/r5c-1b-final-20261210/design.md)、[固定输入](evidence/r5c-1b-final-20261210/input.md)、[来源SHA](evidence/r5c-1b-final-20261210/sources.tsv)，同目录events.jsonl、stderr.log、run-status.txt；一次Astra High 86s exit=0，无工具调用，非成片或A/B实测。

## R5c-2a Astra实体视觉专业设计
- [Chat审核](r5c-2a-visual-design-review-20261210.md)、[原设计](evidence/r5c-2a-visual-design-20261210/design.md)、[固定输入](evidence/r5c-2a-visual-design-20261210/input.md)、[来源SHA](evidence/r5c-2a-visual-design-20261210/sources.tsv)，同目录日志。一次Astra High 92s exit=0，无工具调用。复用WAR-177冻结方案及WAR-178单样本实测；本轮无媒体实测或独立美术理论完整核实。

## R5c-2b Astra导演镜头与视频生成
- [Chat审核](r5c-2b-shot-generation-review-20261210.md)、[原设计](evidence/r5c-2b-shot-generation-20261210/design.md)、[固定输入](evidence/r5c-2b-shot-generation-20261210/input.md)、[来源SHA](evidence/r5c-2b-shot-generation-20261210/sources.tsv)，同目录日志。一次Astra High 107s exit=0，无工具调用；历史WAR-171非当前后端验收，无媒体实测；示例原文遗漏修正见审核。

## R5c-2c Astra剪辑、声音与成片
- [Chat审核](r5c-2c-edit-sound-review-20261210.md)、[原设计](evidence/r5c-2c-edit-sound-20261210/design.md)、[固定输入](evidence/r5c-2c-edit-sound-20261210/input.md)、[来源SHA](evidence/r5c-2c-edit-sound-20261210/sources.tsv)，同目录日志。一次Astra High 76s exit=0，无工具调用；WAR-170/171及SeedAudio历史证据非当前真实同步/成片验收，无本轮试听/生成。

## R5c-2d 工程核查启动（2026-12-10）
- [核查计划](r5c-2d-engineering-audit-plan-20261210.md)，[E1 委托](evidence/r5c-2d-engineering-20261210/e1-worker-brief.md)，[五份审核来源SHA](evidence/r5c-2d-engineering-20261210/sources.sha256)。E1原始运行日志同目录；启动非完成，当前无核查结论、媒体生成或专业质量证据。
- E1完成：[Chat审核与部署纠偏](r5c-2d-e1-context-audit-review-20261210.md)，[原始Worker输出（错误目标，Reject）](evidence/r5c-2d-engineering-20261210/e1-worker-output.md)。运行日志及退出记录同目录；当前服务/源码定点证据见审核，无新turn或专业质量实测。
- E2：[数据与资产核查](r5c-2d-e2-data-assets-review-20261210.md)，发布/开发定点比对、只读SQLite聚合与资产元数据记录；没有新媒体生成/替换/质量实测。
- E3：[生成与媒体感知核查](r5c-2d-e3-generation-perception-review-20261210.md)，发布源码/开发定点对照，WAR-171 E4d与WAR-170 ElevenLabs历史证据；当前工作流状态请求未成功，未做新模型/媒体实测。
- E4：[剪辑与成片核查](r5c-2d-e4-edit-composition-review-20261210.md)，当前发布/开发定点比对、FFmpeg能力查询、4个真实媒体只读元数据。未生成或合成。
- E5：[旧工程复杂性与复用边界](r5c-2d-e5-complexity-review-20261210.md)，定点源码、部署、5库聚合；用户允许旧专业体系完全重新设计，非删除授权。
- E6：[Chat审核](r5c-2d-e6-architecture-review-20261210.md)、[Astra原设计](evidence/r5c-2d-e6-architecture-20261210/design.md)、[固定输入](evidence/r5c-2d-e6-architecture-20261210/input.md)、[来源SHA](evidence/r5c-2d-e6-architecture-20261210/sources.tsv)、[事件日志](evidence/r5c-2d-e6-architecture-20261210/events.jsonl)；独立候选设计，150s exit=0，无工具调用；无新增工程或媒体实测，待用户讨论。

## R5c-2d E7 补充设计（2026-12-10）
- [E7用户决定](r5c-2d-e7-user-decisions-20261210.md)；[E7a-1工具初筛与公开链接](r5c-2d-e7a-editing-tool-screen-20261210.md)。公开README/官方API/CLI文档及页面统计，不是固定源码全审、独立实证或本机运行。

- [E7a范围收缩与快速候选](r5c-2d-e7a-scope-reduction-20261210.md)：公开项目页/README，未实测；原深核计划取消为默认。

- [第一期/第二期边界及最新执行计划](r5c-2d-baseline-phase-boundary-20261210.md)：用户确认的范围修订，非工程实测；E7a收口，E7b下一步。

- [E7b Chat专业职能候选](r5c-2d-e7b-professional-roles-20261210.md)；[委托](evidence/r5c-2d-e7b-roles-20261210/brief.md)、[固定输入](evidence/r5c-2d-e7b-roles-20261210/input.md)、[原始事件](evidence/r5c-2d-e7b-roles-20261210/events.jsonl)。Astra限额失败，无正式设计；Chat纸面候选，无实测，待独审。

- [E7b综合职能独立用户决定](r5c-2d-e7b-independent-synthesis-decision-20261210.md)：方案B选定组织方向，Chat澄清独立性层次；未实测或Astra复核。

## R5c-2d E7c-1 专业方法与 Skill 组织（2026-12-10）
- 本地：[Chat候选设计](r5c-2d-e7c-1-professional-skills-design-20261210.md) SHA256 4bd99bc6bda7c9db980f2d759c8af824383ee9faaaea7e3a1c574e9b9124d906；§2七组映射、§3四职能、§4 Skill组织、§5覆盖、§6验证、§9来源SHA。
- 依据：M4、E7b及用户决定、两期边界、2a/b/c审核；未直接重核旧Skill源码或新增外部研究。纸面设计，未运行/生成，E8独审待完成；E7c-2待用户确认。

## R5c-2d E7c-1a AI美术能力缺口核查
- [报告](r5c-2d-e7c-1a-ai-art-gap-review-20261210.md) SHA256 a5ee040370a40757f2fabbc0223a3a2dfe679dd02e325c8496abcfdfe2fd5efa；§2现有运行与历史资料差异、§3四项专业实践外部链接、§4修订能力、§6对照、§7历史文件SHA。E7c-1报告追加用户修订链接，原SHA仅对应修订前版本；新SHA 7c9604b5a3c0f544bea71061ee9e3c11f1f8adb215eb7a73104e6c3cbe008941。无媒体实测，待E8独审。

## R5c-2d E7c-2 作品知识与成果消费
- [报告](r5c-2d-e7c-2-knowledge-consumption-design-20261210.md) SHA256 dc124d37819ee43e07efa171e4f67a042fd62246bea0aa02a3f35d921da223ff；§3 A+/B、§4持久化、§5消费、§6修订恢复、§8验证、§9 E8交接、§10来源SHA。E7c-1追加收口后SHA 4c22c0fd8ca28d2982beba5085ffc45a8022bef0419d52ecd6503ad50946ec9f。纸面设计，未运行，E8待独审。

## R5c-2d E8 Astra 独立综合设计（2026-12-10）
- [Chat审核](r5c-2d-e8-astra-synthesis-review-20261210.md) SHA256 9767216f11a82041dffa734d2bab540ce4d4dfc1c2927f29f569ca29c4c8bed7；[Astra原设计](evidence/r5c-2d-e8-astra-synthesis-20261210/design.md) SHA256 0e5c894a62b748af18cd2a8af6b5bf4e8a9425db73842a688d6108d2d72d62cd；[固定输入](evidence/r5c-2d-e8-astra-synthesis-20261210/input.md)、[来源SHA](evidence/r5c-2d-e8-astra-synthesis-20261210/sources.tsv)、[原始事件](evidence/r5c-2d-e8-astra-synthesis-20261210/events.jsonl)、[预先审核判据](evidence/r5c-2d-e8-astra-synthesis-20261210/chat-audit-rubric.md)、[模型请求](evidence/r5c-2d-e8-astra-synthesis-20261210/model-request.txt)、[运行状态](evidence/r5c-2d-e8-astra-synthesis-20261210/run-status.txt)。一次187s exit=0，无工具调用；独立设计Conditional Pass，候选待用户讨论，非运行/媒体实测、非冻结。

## R5c-3 综合验证路线候选（2026-12-10）
- [路线](r5c-3-validation-plan-20261210.md) SHA256 fa6c2af2fe7fec0f52cf6312a94cedfccc821ece41bfe5a63d49cb3b8aec5708；E8用户确认收口，V0–V4验证任务、五类独立对照及真实成片验收、证据与限制。Chat纸面方案自检，未实际验证、未调用Astra、未实施。

## R5c-3 原型先行路线修订（2026-12-10）
- [用户决定与新路线](r5c-3-prototype-first-revision-20261210.md) SHA256 38fefa00e95f1a132ba4f1c3ef695b08d6faa063b107e62ea8f8303be768a85e；P1–P5替代旧验证任务顺序，旧计划保留，取消专用工程前置与Original必做对照；下一P1a。计划修订，非实测。

## R5c-3 P1a Skill建设准备（2026-12-10）
- [覆盖索引](r5c-3-p1a-method-coverage-20261210.md) SHA256 10f0988c507c80d98561072dc4050841c958d4398d66f4b8a7959fbb0a43d515；[组织及P1b计划](r5c-3-p1a-skill-build-plan-20261210.md) SHA256 60b07e6c6e60701536c202ad07af752538bf582760d027529a7cb411fd6cca0b。实际正文来源见覆盖索引；标准PI/Codex帮助静态核查，未运行模型或生成，不修改生产Skill。P1b真实加载和专业样本待验。

## R5c-3 P1b-1 共享基础与剧情Skill（2026-12-10）
- [实际建设及审核](r5c-3-p1b-1-narrative-skill-review-20261210.md) SHA256 4437063d1fe46b198b0102beb90e501782753bb3dd2d5df7232fd57e47dcf8bc；原型证据 /home/sean/projects/war184-prototype/evidence/p1b1/，两轮日志、原文、预先判据、Skill SHA、原始输出，真实显式读取及同UUID续接通过，专业缺陷待修，未证原生注入或跨职能隔离。

## R5c-3 P1b-2 美术与实体Skill（2026-12-10）
- [建设及审核](r5c-3-p1b-2-art-entity-skill-review-20261210.md) SHA256 ccd974fea0b9731a96a04be8edb5d2da6b889ec4c291cd9f95846176127c7961；原型 evidence/p1b2/ 内含真实原文/判据/Skill SHA/Luna原始结果/Astra固定输入与独审/Chat修订；Astra原评审SHA db8f12192cccee93c199c870a6e64e1f311feb808032abb65738a0e17c53ee76，修订样本SHA 4016ba9ba3dc7ade572906413d25ad7cda1bbd4177bd476857bb65f8965ec5c8。文本Conditional Pass，未生成、未重测修订。

## R5c-3 P1b-3 导演视听（执行中）
- [执行检查点](r5c-3-p1b-3-directing-progress-20261210.md)；原型 evidence/p1b3/ 保存实际Astra日志、测试题与事前判据、SHA；设计及测试退出状态待核实。

## R5c-3 P1b-3 导演视听（建设及文本审核）
- [阶段报告](r5c-3-p1b-3-directing-skill-review-20261210.md)；原型 evidence/p1b3/ 保存Astra设计及原始执行、Luna独立原稿/读取轨迹、事前判据与SHA；Chat独立审核Conditional Pass。未证原生发现/隔离恢复及真实媒体。

## P1b-3 Luna High 复测与收口
- [对照报告](r5c-3-p1b-3-luna-high-comparison-20261210.md)；原始证据原型evidence/p1b3/high/。

## P1b-4 综合创作（测试执行中）
- [建设检查点](r5c-3-p1b-4-creative-synthesis-progress-20261210.md)；原型evidence/p1b4/、works/p1b4-test/；正文SHA、原始题及事前判据保留，测试未验收。

## P1b-4 综合创作（建设及文本审核）
- [阶段报告](r5c-3-p1b-4-creative-synthesis-review-20261210.md)；真实Luna High原稿、实际读取轨迹及事前判据原型evidence/p1b4，人工专业候选，不是三个Agent实测。

## P1b-5 综合审核（执行中）
- [执行检查点](r5c-3-p1b-5-integrated-review-progress-20261210.md)；原型evidence/p1b5固定输入及源清单、原生发现/恢复测试记录，结果待核。

## P1b-5 Astra独审、运行证明及修订
- [审核与修订检查点](r5c-3-p1b-5-independent-review-and-revision-20261210.md)；原型evidence/p1b5/astra-review.md、native/injection-proof.txt、revision/前后SHA及retests/。独审Conditional Pass、原生导演加载实证，三项复测未验收。

## P1b-5 最终验收与Baseline V1冻结 / P2a准备
- [最终验收](r5c-3-p1b-5-final-acceptance-baseline-v1-20261210.md)，原型evidence/p1b5/retests/三项结果、targeted-loading/首次stdin阻塞及targeted-loading-retry/真实正文读取证据。只读原型baselines/V1/含27专业文件及167份payload原始证据/输入/作品SHA；归档及校验侧车 baselines/WAR-184-Baseline-V1.tar.gz(.sha256)。P1文本Conditional Pass，非真实成片通过。
- [P2a创作准备](r5c-3-p2a-first-film-preparation-20261210.md)；候选未采用，等待用户决定。WAR-185单独实验，未启动媒体。

## P2a 首片素材选定
- 用户委托Chat选题；原型 works/p2-first-film/ 保存《最后一班灯》source.md、brief.md、current.md、SOURCE-SHA256SUMS.txt。素材及目标SHA已核，未运行专业Agent、未生成媒体。下一P2b。

## P2b-1 首片正式剧情理解启动
- [执行记录](r5c-3-p2b-1-narrative-progress-20261210.md)；原型evidence/p2b1-first-film/，固定输入与实际运行日志，待验收。

## P2b-1剧情审核 / P2b-2启动
- [审核及执行记录](r5c-3-p2b-1-review-p2b-2-progress-20261210.md)；原型evidence/p2b1-first-film/原稿、审核与旧current；作品narrative-v1.md原样发布；evidence/p2b2-first-film/美术运行证据，尚未验收。

## P2b-2美术审核 / P2b-3导演启动
- [审核及执行记录](r5c-3-p2b-2-review-p2b-3-progress-20261211.md)；原型evidence/p2b2-first-film/原稿、审核与旧current；作品art-entity-v1.md原样发布；evidence/p2b3-first-film/导演运行证据，尚未验收。

## P2b-3导演审核 / P2b-4综合启动
- [审核及执行记录](r5c-3-p2b-3-review-p2b-4-progress-20261211.md)；原型evidence/p2b3-first-film/原稿、审核与旧current；作品directing-v1.md原样发布；evidence/p2b4-first-film/综合运行证据，尚未验收。

## P2b-4综合审核 / P2b-5局部修订
- [审核及执行记录](r5c-3-p2b-4-review-p2b-5-progress-20261211.md)；原型evidence/p2b4-first-film/原稿、审核与旧current；作品creative-synthesis-v1.md原样发布及creative-plan-v1.md主候选；evidence/p2b5-art-revision/新会话修订证据，尚未验收。

## P2b-5a美术修订审核 / P2b-5b导演最终细化
- [审核及执行记录](r5c-3-p2b-5a-review-p2b-5b-progress-20261211.md)；原型evidence/p2b5-art-revision/原稿、审核、旧current；作品art-entity-v2-local.md原样发布；evidence/p2b5-directing-revision/运行证据，结果待审。

## P2b-5c文本收口 / P2c媒体准备
- [最终审核](r5c-3-p2b-5c-final-text-acceptance-20261211.md)；原型evidence/p2b5-directing-revision/原稿、审核、旧current；作品directing-v2-local.md原样发布及production-preparation-v1.md冲突更正/媒体准备。未生成媒体。

## P2c-1实体与Qwen参考制作启动
- [执行记录](r5c-3-p2c-1-qwen-reference-launch-20261211.md)；原型evidence/p2c1-reference-design/、作品reference-plan-v1.md、evidence/p2c1-qwen-batch01/请求及实际运行证据；候选待视觉审核。

## P2c-1第一轮参考图审核
- [审核记录](r5c-3-p2c-1-qwen-reference-review-20261211.md)；原型evidence/p2c1-qwen-batch01、batch02；作品reference-review-v1.md及references/candidate-manifest-v1.json、审核Canvas ZIP。

## P2c-1用户确认 / P2c-2导演参考消费
- [执行记录](r5c-3-p2c-2-director-reference-consumption-20261211.md)；作品references/approved-reference-manifest-v1.json；原型evidence/p2c2-director-reference-consumption/含实际图像附件启动及运行证据，结果待审。

## P2c-2 导演恢复重试
- [恢复记录](r5c-3-p2c-2-director-retry-20261211.md)；原型evidence/p2c2-director-reference-consumption/原失败证据及evidence/p2c2-director-reference-retry/实际新会话，固定输入校验通过，结果待审。

## P2c-2实图消费收口 / P2c-3 H3试制
- [执行及审核记录](r5c-3-p2c-2-review-p2c-3-h3-pilot-20261211.md)；原型evidence/p2c2-director-reference-retry/、evidence/p2c2-qwen-angle01/、evidence/p2c3-h3-C-pilot/。

## P2c-3提示词审核 / P2c-4首次真实视频
- [执行及审核记录](r5c-3-p2c-3-review-p2c-4-C-pilot-launch-20261211.md)；原型evidence/p2c3-h3-C-pilot/、evidence/p2c4-tela-C-pilot01/。

## P2c-4 C首段审核与二次试制
- [执行及审核记录](r5c-3-p2c-4-C-pilot01-review-pilot02-20261211.md)；原型evidence/p2c4-tela-C-pilot01/含视频、抽帧、ASR及审核；evidence/p2c4-tela-C-pilot02/含局部修订与执行记录。

## C-pilot02实际审核
- [审核记录](r5c-3-p2c-4-C-pilot02-review-20261211.md)；原型evidence/p2c4-tela-C-pilot02/含原视频、14点抽帧、ASR和Chat审核。

## P2c-4 D1提示词启动
- [执行记录](r5c-3-p2c-4-D1-prompt-launch-20261211.md)；原型evidence/p2c4-D1-prompt/含C02真实尾帧、任务及固定输入/运行证据。

## P2c-4 D1提示词审核
- [审核记录](r5c-3-p2c-4-D1-prompt-review-20261211.md)；原型evidence/p2c4-D1-prompt/原稿、审核、修订稿及空间约束卡。

## D1实际生成
- [执行记录](r5c-3-p2c-4-D1-tela-launch-20261211.md)；首次暂停evidence/p2c4-tela-D1-pilot01/，实际提交evidence/p2c4-tela-D1-pilot01-retry/。

## D1实际媒体审核
- [审核记录](r5c-3-p2c-4-D1-media-review-20261211.md)；原型evidence/p2c4-tela-D1-pilot01-retry/视频、抽帧、ASR及审核。

## E结尾提示词启动
- [执行记录](r5c-3-p2c-4-E-prompt-launch-20261211.md)；原型evidence/p2c4-E-prompt/含D1真实末帧、任务、固定输入和运行证据。

## E提示词审核及实际生成
- [执行记录](r5c-3-p2c-4-E-tela-launch-20261211.md)；原型evidence/p2c4-E-prompt/含审核，evidence/p2c4-tela-E-pilot01/实际提交。

## E实际审核 / A1提示词启动
- [执行及审核记录](r5c-3-p2c-4-E-review-A1-prompt-launch-20261211.md)；原型evidence/p2c4-tela-E-pilot01/含视频、29时间点抽帧、ASR及审核，evidence/p2c4-A1-prompt/含任务及运行记录。

## A1提示词审核与实际生成
- [执行记录](r5c-3-p2c-4-A1-tela-launch-20261211.md)；原型evidence/p2c4-A1-prompt/及evidence/p2c4-tela-A1-pilot01/。

## A1实际审核 / A2提示词启动
- [执行及审核记录](r5c-3-p2c-4-A1-review-A2-prompt-launch-20261211.md)；原型evidence/p2c4-tela-A1-pilot01/含视频、抽帧、ASR、审核及实际末帧，evidence/p2c4-A2-prompt/含任务及运行记录。

## A2提示词审核与实际生成
- [执行记录](r5c-3-p2c-4-A2-tela-launch-20261211.md)；原型evidence/p2c4-A2-prompt/及evidence/p2c4-tela-A2-pilot01/。

## A2实际媒体审核
- [审核记录](r5c-3-p2c-4-A2-media-review-20261211.md)；原型evidence/p2c4-tela-A2-pilot01/含视频、21点抽帧、真实尾帧及ASR、Chat审核。

## B最后段提示词启动及剪辑前讨论门槛
- [执行记录](r5c-3-p2c-4-B-prompt-launch-20261211.md)；原型evidence/p2c4-B-prompt/含两段实际参考帧、任务、固定输入与运行记录。

## B提示词审核与实际生成
- [执行记录](r5c-3-p2c-4-B-tela-launch-20261211.md)；原型evidence/p2c4-B-prompt/及evidence/p2c4-tela-B-pilot01/。

## B实际审核 / 剪辑前讨论门槛
- [审核与讨论门槛](r5c-3-p2c-4-B-review-pre-edit-gate-20261211.md)；原型evidence/p2c4-tela-B-pilot01/含媒体、抽帧、ASR、审核；works/p2-first-film/production-media-inventory-v1.json全部素材复核清单。

## P3a VSE最小工具验收
- [验收记录](r5c-3-p3a-vse-minimal-acceptance-20261211.md)；原型evidence/p3a-vse-smoke/含两原生工程、实际导出、脚本、日志、QC及SHA。

## P3b 第一版基础粗剪启动
- [执行记录](r5c-3-p3b-first-rough-cut-launch-20261211.md)；原型evidence/p3b-first-rough-cut/含真实素材接触表、任务、输入SHA和运行日志。

## P3b 第一版粗剪实际执行
- [验收记录](r5c-3-p3b-first-rough-cut-acceptance-20261211.md)；原型evidence/p3b-first-rough-cut/含原始方案、.blend/MP4、技术QC、输出SHA和审核。

## P3c 用户补充审核原则
- [六项补充审核原则](r5c-3-p3c-review-principles-20261211.md)，P3c 独立审核权威输入。

## Baseline 创作实践讨论（后续整体复盘输入）
- [用户与 Chat 阶段性讨论](r5c-baseline-creative-practice-discussion-20261211.md)；包含实际案例索引、判断与待验证问题。P3c 独立审核不预读案例；作品收口后整体复盘必读。非验收证据或 V2 冻结设计。

## R6a-1 Baseline V1 全流程复盘（2026-12-11）
- [第一轮复盘及M01–M17证据地图](r6a-1-baseline-v1-process-retrospective-20261211.md)：按各项列出原型E/W及规划P证据路径，既有审核记录非本轮连续媒体复核；后续按ID选择性回查。

## R6a-2 D1（2026-12-12）
- [研究与来源SHA](r6a-2-d1-collaboration-tool-review-20261212.md)：选定历史审核、修订意图、WAR-185六份报告定位；未新增媒体证据。

## R6a-2 D2c V1 正式理解品库（2026-12-13）
- 正式样本目录：/home/sean/projects/war189-shooting-study/d2c-understood-library-v1-20261213/；库入口 README.md，验收汇总 LIBRARY-V1-ACCEPTANCE-REPORT.md。
- F01/F03/F08/F09/F13/F18/F20/F15/F17/F23/F25/F27共12部；Astra Medium审校、实际加载冻结V1 Narrative正文理解、另轮独审及必要的一轮定向修订后，Chat最终验收12/12。46次调用全部技术有效；5部修订后复核通过。九部双路批次墙钟1502.117s、最大并行2、无技术中断。
- 每部 samples/Fxx/accepted-v1/ 为下游正式输入；原稿、审校、原始理解、独审、修订、复核、运行日志与SHA均保留。34项初始清单及46次调用输入/输出/知识版本核验通过。
- 限制：只证明理解品库验收完成；不证明导演表达、提示词、H3生成或真实媒体验收。未启动导演对照、提示词、GPU，不修改V1/生产。8部留出仍为方向，3历史基线不变。

