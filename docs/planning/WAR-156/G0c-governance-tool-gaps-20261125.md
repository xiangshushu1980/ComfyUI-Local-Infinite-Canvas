# WAR-156 · G0c 工具缺口与维护成本实证（2026-11-25）

状态：G0c 调查及隔离验证完成；建议进入 G0d 确认最小开发范围与验收。以下是候选能力和取舍，不代表已授权实施或最终接口。
依据：[G0a 治理模型](G0a-governance-model-20261125.md)、[G0b 实证](G0b-system-monitor-governance-20261125.md)（SHA-256 分别 13cb5d3ebae9acda8286c8d8496a8b08ef9f048f2d52e171064691d3a2028e7d、70210020748773197237dd2bc5c0f7e575432560499cda7f58767740af7d4270）。Eric DCR Hotmail；ChatGPT 直接执行，未改治理样本、生产服务、CLI、Skill、Ledger，未提交项目。测试缓存及合成 Git 仓均在 /tmp。

## 1. 已有能力与纠偏

实际核对已安装发布 22e87b149e7b9035e496f66313292dd0f12c2fdf 的 README、CLI help 及执行结果。注意工具主仓 HEAD 898a1aa 不是发布基线；后续以已验收 I4 版本为基础而非旧 master 盲目开发。
- Git：HEAD、worktree、tracked/untracked、提交历史、diff/rename 候选。
- pdocs 已有 refresh（Git 范围、内容 SHA、source ID、变化计数、完整/失败代次）、locate（指定 tree/SHA 消歧）、read --section（ATX 标题和围栏识别、重复标题 AMBIGUOUS）、read --lines、exact/regex search（rg）、可选 QMD lexical、audit --links（Lychee 离线链接及锚点）。
- 纠正 G0b 中“章节定位手工处理”的笼统表述：按已知标题定位和读原文已有能力；缺的是文档完整标题树、章节级差异/重复候选和重组完整性报告。不能重复开发。
- refresh 是扫描与检索快照的更新，不是治理验收；已存在变化计数但无面向 Agent 的治理清单/维护确认语义。不把内部 JSON 结构当稳定公共 API。
- 默认 docs scope，特殊项目可显式多个 scope；不引入语义目录强约束。rg/QMD/Lychee 已有能力不重做，不添加语义数据库或常驻服务。

## 2. 实际仓库基线与风险

System Monitor 单 worktree、HEAD 1dc7401、git status 默认 8 条（6 modified，2 个新目录）；Unity Agent Knowledge 单 worktree、HEAD 0ed0698、4 条；Canvas Lab HEAD d6b6731、349 条默认 status 记录、13 个注册 worktree（含 1 个 prunable），不代表所有 worktree 都属于当前任务。工具仓有 4 个注册 worktree。仅只读查看拓扑，不读取或操作其他任务 WIP。计数是 Git status 默认记录而非文档数。

Git diff HEAD 能列 tracked 变化，Git status 能发现 untracked 路径；对同一未提交文件连续修改，status 不表达上一轮维护后发生的新变化；普通 refresh 可能消费检索快照变化；当前 HEAD 也不能证明其内容已治理。多 worktree 同路径不一定同知识版本，应按选定范围、tree、路径、SHA 区分，未明确相关的实验分支不自动合并为当前知识；缺失/不可读/范围变化不当作删除。

## 3. 可重复实测

System Monitor 实际 45 份 Markdown，四个 scope docs、knowledge、reports、research/jev；独立缓存 /tmp/war156-g0c-pdocs-5n1wih8t，禁用 QMD。

| 动作 | 单次墙钟（Eric subprocess） | stdout bytes | 结果 |
|---|---:|---:|---|
| 冷 refresh | 128 ms | 801 | 45 added，COMPLETE |
| 无增量再次 refresh | 120 ms | 800 | 0 added/removed/updated，仍生成新代次 |
| read --section 现行 Hindsight 配置 | 77 ms | 3075 | FOUND，行80–94，1509字符 |
| audit --links（limit 1） | 166 ms | 1395 | COMPLETE，45/45，0断链 |

上述是单次本机 subprocess 观测，包含进程启动，不包含 DCR 网络、Agent 思考、人工审核、LLM token 或完整治理耗时；不能当生产 SLA 或平均值。方法文档验收原则 section 为行5–13、731字符。相比原全文22298字符，已知当前配置的直接阅读只需1509字符；不把字符数换算为 token 或实际召回正确率。

合成 Git 仓 /tmp/war156-g0c-fixture-jdn3c02t/repo（与生产仓隔离，2份基线 tracked Markdown）：
1. baseline refresh added2；修改 a.md 并新增 u.md，Git status 为 M/??，diff HEAD 只列 a.md。
2. 模拟普通检索 refresh：added1/updated1；随后治理 refresh 变化计数全0，Git 仍为 M/??。说明缓存代次不能表示维护确认。
3. 再改未跟踪 u.md 内容，Git status/diff 与上次相同；refresh updated1。
4. 未暂存重命名 b.md→renamed.md，Git status 为 D/??，refresh removed1/added1；只能作为 rename 候选，不能认定语义等价。
5. 删除未跟踪 u.md，refresh removed1；该删除不在 diff HEAD 中。
所有六次 refresh COMPLETE，75–84ms；实验只验证可观测变化与基线冲突，不是新治理功能验收。真实项目重复 refresh 只证明索引无变化，不证明 Agent 维护流程的无操作幂等；该项留 G4。原治理样本及用户 WIP SHA 重核一致，git diff --check PASS。

## 4. 维护基线：Git 优先 + 必要时轻量辅助检查点

候选方案：若治理输入有明确已验收 commit 且后续仅维护 Git tracked committed 变化，可用 Git 作为历史与比较基准；不额外建状态。实际项目存在未提交和 untracked，单独 HEAD 或 dirty 标记不足；也不能要求为维护自动提交用户 WIP。
建议复用 pdocs 扫描/源 SHA，在 G1 设计独立于检索 refresh 的最小维护检查点：按项目、明确 scope、工作树身份记录已检查的路径/内容哈希及可用 Git 基线；只在治理验证成功后显式推进已处理范围，普通 refresh、失败或只读调查不推进。未覆盖部分保留待处理，范围变化显式报告；首次无基线应标注，不自动宣称所有知识已复核。
它只是可丢弃、可重建的工作检查点，不保存知识正文、结论、关系、历史版本或语义 ID；不在项目中新建 Ledger，不增加数据库、自动后台任务或默认全仓 hook。若只保存哈希，未提交旧内容丢失后只能判定已变化，不能虚构精确旧文 diff；需要时从已知 Git 对象或明确保留证据恢复，缺失标明。是否采用现有快照隔离还是最小独立清单，G0d 确认接口，G1 验证后选择。

## 5. 候选工具职责（不承诺全部开发）

| 优先级 | 候选能力 | 最小输出与限制 |
|---|---|---|
| P1 | 变化清单（changes） | 明确基线/范围/tree；added/modified/deleted/rename candidate/unknown 与 SHA、来源；区分已提交、WIP；仅客观证据，不能推断知识有效性 |
| P1 | 标题树及章节差异（outline / changes） | 标题路径、行区间、内容指纹；复用 read recognizer，重复标题消歧，已知版本时差异；章节拆分前后可验证完整区段 SHA；不强制稳定 ID |
| P1 | 引用/反向引用（references） | 本地 Markdown 真实链接、锚点、来源行及候选文本引用；区分精确解析与 rg 候选；外部 Issue 由 Agent 查询，不建知识图谱 |
| P2 | 重复与结构候选（audit） | 复用文件 SHA；章节精确重复、标题结构、导航缺口、孤立候选；按需轻量近似候选，避免泛化为知识重复或自动清理 |
| P2 | 项目 scope 配置 | 先复用显式 scope；仅在多项目实际反复传参造成负担后加轻量配置，排除 vendor/数据/凭据，不维护知识语义 |
| 暂不开发 | 专用 history、智能治理引擎、语义图谱、自动修复 | Git history、现有 search、Agent/Hindsight 已能协作；若真实验收证明高频缺口再研究 |

Agent 负责判定可复用价值、时效、真实矛盾、当前权威、是否保留独有证据、语义重复、目录和章节组织及具体编辑。Skill 规定触发、按需回读、证据保存、授权边界、更新及验收；CLI 只报告客观候选。Linear 仍是任务状态和来源入口，不负责知识正文。Hindsight 正常自动机制和 Reflection 保留，不强制主动每轮召回或写入，不修改 hook。

## 6. 成本和验收设计输入

M1 任务日常：针对本任务形成的证据与涉及主题，发现变化→按需读→语义判定→局部维护→diff/链接/证据核对；无有效变化不创建正文、不改导航。
M2 例行增量：从明确基线发现本次新增/变更，跳过未变内容，只扩展直接影响及知识缺口；不默认全量阅读/重检历史。M3 专题深度治理另行授权。
记录实际耗时（分机械扫描、Agent 分析、写入、验收）、DCR/CLI 调用数、输出字节、原文阅读字符/可得 token、发现/处理/未决数量、证据完整性与无意义 diff。不能取得 token 就明确缺失，不按字符估造。对相同变更集比较现有工具人工组合与候选 CLI；再对相同维护后基线执行无变化轮和少量增量轮，保护 WIP 与独有证据；不强设通用速度阈值，先取得小样本基准。G5 再验证三项目连续多轮，G6 才受控比较召回与 Hindsight 协同。
G0d 需确定 G1–G6 最小范围、测试样例、验收门槛和先后依赖。G0c 未做完整无增量 Agent 流程、多 worktree 内容级对照、实际 token/A-B 召回、独立 Astra/Sol 审阅；不把建议当通过结果。保留旧 Ledger，待新体系成熟并验证历史证据后再授权清理。
