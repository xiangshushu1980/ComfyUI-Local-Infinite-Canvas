## 结论：CONDITIONAL PASS

选型总体受证据支持，分层也不过度：P0 用现成工具做定位、来源映射和原文回读；P1 的 QMD/Lychee 有明确用途但不阻塞首版；P2 语义检索只保留为可选补充。没有发现错误的工具版本或模型来源契约。**实施前建议先修正一处数据契约歧义，并收紧 P0 验收范围。**

### 真正需要先处理

- **源 ID 的稳定性定义自相矛盾。**R3 将来源定义为仓库、worktree 路径和相对路径组成的实体，却又要求“源 ID 稳定且含作用域/快照代次”。若代次变化就进入 ID，ID 会随刷新变化，无法稳定引用；若不变化，“含代次”又不成立。见 [R3 第 19 行](/tmp/war152-r3-review-ejFMzB/R3-tool-selection-and-implementation-plan-20261125.md:19)。建议将“来源 ID”定义为稳定的位置标识，把“快照/构建代次”单独作为版本字段；内容 SHA 继续标识内容。
- **P0 验收混入了尚未定范围的 ignored 文件处理。**R3 要求验证 ignored 文件，而 R1a/R2a 只对 ignored 内容做元数据盘点，R3 的契约也规定默认不索引其正文。[R1a](/tmp/war152-r3-review-ejFMzB/R1a-lightweight-tools-20261125.md) [R2a](/tmp/war152-r3-review-ejFMzB/R2a-worktree-provenance-20261125.md) [R3 第 19、22 行](/tmp/war152-r3-review-ejFMzB/R3-tool-selection-and-implementation-plan-20261125.md:22)。建议把 P0 验收写成“发现并报告 ignored 元数据、默认不读正文”；只有明确配置纳入范围时才测正文索引。
- **并发刷新是合理的 P0 要求，但目前只有设计，没有实验证据。**R3 已正确把双 Agent 刷新隔离列入验收。[R3 第 19、22 行](/tmp/war152-r3-review-ejFMzB/R3-tool-selection-and-implementation-plan-20261125.md:22)。因此不能把 R2a 生命周期测试当成这项已通过；实施验收需实际覆盖同代读取、失败保留旧代和来源不误删。

### 证据支持与边界

P0 有跨 worktree 的实际盘点和临时仓库生命周期测试：R2a 扫描 5183 个 Markdown 实例、去重为 698 个内容，验证了多来源、同路径多版本歧义及增删改后映射行为。这足以支持“薄层 + Python 标准库”的方向，但不证明并发、生产刷新或全库增量性能。[R2a](/tmp/war152-r3-review-ejFMzB/R2a-worktree-provenance-20261125.md)

QMD 适合列为 P1：R1b 对 698 份去重内容测得关键词查询 7/7 命中，但完整自然语言查询 0/4；R2c 的 Agent 检索也未显示端到端提速。R3 将其定位为可选排名层，符合实验结论。[R1b](/tmp/war152-r3-review-ejFMzB/R1b-qmd-lexical-20261125.md) [R2c](/tmp/war152-r3-review-ejFMzB/R2c-independent-agent-retrieval-20261125.md)

P2 有小样本召回收益，但不足以成为首版依赖：R2b 在 49 份语料、11 题上，融合 Top5 为 11/11；R2c 仅三题，融合组完整正确 3/3，却花时更长且返回更多内容。保留按需语义补充、默认关闭是合适的。[R2b](/tmp/war152-r3-review-ejFMzB/R2b-cpu-semantic-retrieval-20261125.md) [R2c](/tmp/war152-r3-review-ejFMzB/R2c-independent-agent-retrieval-20261125.md)

版本和来源相互吻合：R1a/R1b 的 mdq 0.10.0、Lychee 0.24.2、QMD 2.9.0 与 R3 选型一致；R2b 写明模型 revision、文件 SHA 和 CPU 执行方式，R3 指向该证据，没有声称已部署或验证全库语义。[R0](/tmp/war152-r3-review-ejFMzB/R0-open-source-screening-20261125.md) [R2b](/tmp/war152-r3-review-ejFMzB/R2b-cpu-semantic-retrieval-20261125.md)

### 非阻塞建议

- 将 `pdocs locate/read/search` 的必要输入与输出契约视作首版最小接口；`audit`、Lychee、语义、QMD 可延后。R3 已写明 P1 不阻塞 P0，可在实施任务中明确首版边界。[R3 第 10–17、23–27 行](/tmp/war152-r3-review-ejFMzB/R3-tool-selection-and-implementation-plan-20261125.md:10)
- R3 的 500ms 查询、10s 扫描和 Top5 阈值是拟议目标，不是已证明保证；保留其目标性质，并以固定语料和明确 scope 验收。
- P0 的精确读取不依赖 mdq 行号作为证据：R3 已要求回读真实来源并校验 SHA，QMD 近似行号也已注明，契约方向正确。[R1b](/tmp/war152-r3-review-ejFMzB/R1b-qmd-lexical-20261125.md) [R3 第 13–15 行](/tmp/war152-r3-review-ejFMzB/R3-tool-selection-and-implementation-plan-20261125.md:13)

以上两项最小修订完成后，可进入 P0 实施；P1/P2 按各自验收结果决定是否接入。