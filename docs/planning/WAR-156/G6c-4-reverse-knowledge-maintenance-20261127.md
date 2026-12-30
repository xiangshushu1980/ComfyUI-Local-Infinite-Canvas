# WAR-156 · G6c-4 · 反向知识沉淀与最小文档维护候选

## 结论与执行边界
用户授权G6c-4。采用现行Project Docs M1的局部核对、实质变化判断与候选维护；以四轮真实协同轨迹为输入，不批量同步Hindsight页面、不主动写生产Bank、不改正式Skill/CLI/Hook/配置。System Monitor的领域知识已覆盖本轮查询发现，判定无需维护该项目正文。真正新增是用户级Agent基础设施的运行证据；仅生成已有权威研究文档的增量候选补丁，未应用、提交或推送，供G6c-5/集中复核决策。G6c-4候选分析与补丁检查通过（限定），未宣称正式发布、全量反向同步或新知识由Hindsight独立发现。

## 证据与维护基线
Eric/DCR kshell；System Monitor HEAD `1dc7401ee5f1634755527ac1e3b3aa1d6703621f`，保留原8行Git状态（含未提交/未跟踪知识）；前置Terry目标Bank 306 nodes、37 docs、102 observations、903 completed、0 pending/processing/consolidation，SM3后自然收敛，last_consolidated_at 2026-11-26T16:58:05.308150Z。此为状态核对，不是本轮主动摄取。读取现行Project Docs Skill的M1、知识组织、日常维护及pdocs接口；System Monitor INDEX、provider-evaluation、分析知识规则、Terry–Eric运维、WAR-155报告的关键行段与用户级H0–H4研究。复用G6c-1/1b/2/3原始证据与冻结评分，不新增Luna会话、生成式Reflect或查询记忆正文，不重做已完成任务。pdocs实际执行按路径+真实tree+SHA的3次locate、2次read（不refresh、不搜索全库、不修改缓存覆盖范围），所有JSON status=FOUND，DIRECT，无generation绑定：

| 原文 | 来源状态 | 真实SHA256 | 核查 |
| --- | --- | --- | --- |
| reports/2026/11/20261125-war-155-hindsight-queue.md | tracked_modified | `0af0072d46703fb1844f3c01b28569954538785d75b0c381cef7450743a5c6c1` | locate/read L15–21；另回用G6c-3原文L53–74 |
| docs/knowledge/hindsight/provider-evaluation.md | untracked | `cdf2d3c26f327dfffade490c84ae40f33d44864ae0f22d8e8fcdac48a433d20f` | locate/read L7–14 |
| knowledge/terry-eric-egress.md | tracked_modified | `bb9bbf467f16d984fe893c6f329354f4ad55b4842f29172f4ecd2c2ff4277eb0` | locate、现行运维入口和L158历史报告引用 |

本次按真实WIP内容、SHA而非HEAD推断正式状态；pdocs找到源且读取成功，不代表该源已Git提交或独立验收。此为真实文档治理中的定位/读验收，并非pdocs召回增益或端到端性能实验。

## 反向知识去重与归属判断
| 候选认知 | 原权威或原始证据 | 处置与理由 |
| --- | --- | --- |
| 132 Pending、69候选、60父记录与3延期 | WAR-155 L15–21 | 已有项目历史事实。SM2的纠正是从原文恢复事实，非新领域知识；不改、不复制。 |
| 区分候选/领取/完成/模型调用，吞吐同条件对照 | provider-evaluation L11–14，WAR-155 L49、63 | 已有可复用项目方法；不改、不复制。 |
| 倍率未知；维持2共享槽/LLM并发1；峰值2.75GiB、延期不靠加槽 | WAR-155 L63、71–74，运维入口L84、158 | 已有历史判断，不升级为当前配置或操作授权；不改运维说明。 |
| 自动Reflect有相关资料仍可能综合错误；原文核验可校准 | H4 L124–126已有原则；SM2-native实际注入和最终答复 | 原原则不重复，新增真实运行证据及反例；归用户级机制研究。 |
| 正常自动Retain使纠正后知识进入后续会话 | SM2-native/SM2-guided注入的会话ID、operation终态，SM3引用多次会话 | 新实证，更新H4对更新传播的未验证边界；不能推断旧错误全面清除、Page准确率或同步。 |
| 自动注入正确仍可能最终答复遗漏；完整性检查后SM3全项命中 | SM2-guided冻结2/3，SM3 3/3 | 新可复用风险观察；提示改善因果未证，归用户级机制研究。 |
| 自动注入42–48s/一次超时；显式工具输出减少而累计input近似不变 | G6c-3四轮实测 | 有限定条件的历史运行经验；归研究证据，不作为全局固定SLA或节省率。 |
| 强制更多Reflect/全量同步/调整Hook或pdocs默认调用可优化 | 四轮未提供独立收益证据 | 未证假设，不作为正式知识或安装要求，不做操作。 |

归属：业务原文仍System Monitor；Agent机制跨项目经验归`/home/sean/.pi/agent/docs/infra/hindsight-coding-agents-research.md`；WAR-156本地实验报告为过程与证据入口；Linear只维护目标、状态、边界和入口。现有M1已具备去重、归属、冲突、证据和零变化不写入能力，不另建Ledger/知识库/同步协议，不修改System Monitor导航。H4历史收口段保留原貌，候选增补标明G6日期，不将后见结论改写为H4当时已证。

## 可审查最小维护候选
候选根 `/home/sean/projects/project-docs-cli-candidates/war-156-g6c-20261127/G6c-4-maintenance/`。
- `user-level-research-candidate.patch` SHA `ba0adc332482c96db18bdedd6cfe247c0b11d722f9c2fdddf6b94c78525d6f52`；追加一个带适用条件的G6小节：纠错传播、回答完整性、真实成本与限制、M1反向维护，引用G6c-3报告而不复制业务事实。
- `hindsight-coding-agents-research.candidate.md` SHA `e34b00c30afc0525c5a791ccc8daeb6a70e53b6c44dbbde6241fb71aaed0ff6d`；原始用户级研究SHA `74febdebdeebd64d2f3ec31dada749b0119127845812ff488b2a7d27774eaf4b`。原文当前untracked，不能宣称Git提交或正式发布；`git apply --check`真实通过，只检查可应用性，不等于内容独立复核或已应用。
- `20261125-war-155-hindsight-queue-locate.json` SHA `372e38479edece2137f829c6c14e56bec3fe7c6c37815697b87cd12c10e49fd7`；`provider-evaluation-locate.json` `ef59a9c9e2888fe7c3cd40d2c476924a95321e24f94e72d79a63616cff57ea25`；`terry-eric-egress-locate.json` `ecb6dc3ae5b4c5cc7a6dc2cf778ecf50a57f0d5c670d445924a9fc11cd2397a1`。
- `provider-read.json` `c497de73b46f41ea21e15463eb068718279896994f7041354a1eda05e66cb362`；`queue-read.json` `b77e217a32a923b3e9194d9e209fe068ffc6decd3568462822aba26460fe7441`。
53 System Monitor Markdown SHA、8 Git状态行、用户级研究及4个正式Skill/Hook/client SHA前后相同。无主动Bank写入、生产操作、正式文档覆盖、发布。原始研究候选完整副本只在实验根；日后接受后应局部应用并重新核对来源，不能以候选覆盖并行WIP。

## G6c-5 入口
从现有Skill已包含的记忆/认知缺口/M1原则出发，避免把四轮提示重复叠加。重点讨论最小增量：一是高影响事实核查及冲突/记忆来源标注，二是充分即停止前保证问题约束与证据完整，三是反向维护候选与实质变化判断复用M1；不强制工具序列、自动回写、额外Bank或默认全库扫描。决定是否接受用户级研究候选，按授权进入后续G6集中独立复核及正式安装流程。未证主动Reflect、独立pdocs召回、跨项目泛化或因果成本收益继续显式保留；G6b-1独立阻塞不变。
