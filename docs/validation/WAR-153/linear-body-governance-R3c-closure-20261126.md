# R3c · 真实 Linear 正文治理验收（2026-11-26）

结论：限定 PASS。用户授权 R3c 后，按 R3a/R3b 离线候选实际更新 WAR-154、WAR-156，使用恢复后的原生 get_issue/save_issue.patch，未改状态、标题、任务关系、父任务、Comment、正式 Skill 或生产配置；无 Codex/GPU。两份原始快照仍在既有目录，不覆盖原证据。

## 实际操作与结果
- WAR-154：写前 get_issue 的完整 description、updatedAt、状态、关系和 parentId 与 R3a 快照/metadata 完全一致（20862 UTF-16 单元，Done）。使用原完整正文为唯一 replace anchor、候选为新正文；成功写入，首次回读2798单元，发现裸路径内 WAR 编号被自动转为 issue 标签，路径验收不通过。首次结果保留 linear-body-governance-R3c-WAR-154-after-20261126.json。重新读取并核对未漂移后，用行内代码保护9个路径/文件名，第二次原位替换成功。最终回读2092单元（减少89.97%），Done、标题、三条关系、父任务均不变，9个路径保持字面完整；语义归一对比一致。最终提交与回读及验证字段：linear-body-governance-R3c-WAR-154-final-20261126.json，updatedAt 2026-11-26T11:22:21.162Z。
- WAR-156：写前复核G4c收口SHA不变、G4d报告仍空及退出1、冻结HEAD bbf61a4412915a076a2cbd3d19a67d1bee72c9ef且工作树clean、生产pdocs仍22e87b1；最新Linear完整正文、更新时间、状态、六条关系及父任务与R3b快照一致。保护15个路径/文件名（项目根重复出现也保护），以原完整正文为唯一replace anchor，成功写入并回读3054单元（减少82.58%），In Progress、标题、六条关系及父任务不变，所有路径完整，语义归一一致。当前明确G4c本机通过、G4d因usage limit中断未获独立Ready，不恢复旧G4c计划或激活生产。最终证据 linear-body-governance-R3c-WAR-156-final-20261126.json，updatedAt 2026-11-26T11:22:48.188Z。
- 实际API正文合计38390→5146 UTF-16单元，减少86.60%；区别于R3a/b离线候选38390→4370（88.62%）。API展开Issue链接标签及Markdown格式规范化使实际回读稍长。未测模型token、独立接续成本或并行竞争。
- 归一对比仅还原已知issue标签为label、转义波浪号、列表符号、空行；另逐项核对代码路径原样存在。不是字节相等。使用完整旧正文作为唯一patch锚点保护已观测基线，不声称CAS/事务级并发保障。R3c未实施新阶段的M1局部进度更新，仅证明真实正文写入及整体治理。

## R4 经验反馈与边界
1. R2b B1 保留现行真实 get_issue/save_issue.patch 优先；不必为临时PascalCase故障扩展接口；能力按schema，基线漂移重读不覆盖。
2. 资料入口中的文件名/路径使用Markdown行内代码保护；回读检查自动Issue链接化及列表/空行规范化，必要时语义对比并单独核查路径。不要把正常格式差异当内容丢失，也不要容忍路径损坏。
3. 现有快照和回读JSON为证据，R4正式修订需检查基线SHA，保持Comment与其他规则不变。Comment接口本轮未测试；未逐项验证全部历史原始记录或独立盲测，未提交Git/未证异机备份。
4. DCR在WAR-156最终证据保存后提示本月用量97%；R4优先最少调用，不因配额擅自切换连接或将简单工作转交Codex。两任务正文已实际更新，R4待执行。
