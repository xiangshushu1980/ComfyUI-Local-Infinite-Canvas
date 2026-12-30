# WAR-156 · G4d 独立复核（2026-11-26）

结论：**Ready（限 Eric 正式安装准备与受控 G5；安装需用户另行确认）**。P1 0、P2 0、P3 3。未发现阻断现有个人工具核心目标的缺陷。不是 G5/G6 最终验收或效率收益认证。

## 范围和方法
当前独立 ChatGPT 经 DCR Hotmail 显式选择 Eric，未调用 Codex。读取生产 linear-task-collab、project-docs、WAR-156 正文及近期评论（接口成功，无评论），G0d/G4a/G4b/G4c 及 C0–C5 各报告，候选 Skill 增量手册、安装器、launcher、pdocs.py 检查点实现，核对实际证据和隔离副本。冻结 HEAD bbf61a4412915a076a2cbd3d19a67d1bee72c9ef，git status clean、diff --check 无输出。未重复 G1–G3 全量审阅，未修改代码、生产、真实业务项目或检查点，未操作 Hindsight/Ledger。本报告是新增审阅文档；不代替主对话安装决策。

## 独立核验
- G4b：实际 release SHA256SUMS 110/110 通过，manifest SHA fb96215a7c90dec560172252fbd50f924137272d5460570f26ef0010dcb468da；pdocs.py、bin/pdocs、Skill、增量参考、parser-lock 与冻结工作树逐字节相同。生产链接仍指向 I4 22e87b149e7b9035e496f66313292dd0f12c2fdf，生产 Skill SHA ff919133f18c438ff259d1bfa59b57a207da3bed234f02e25308c6a4dcad8cdf。安装器 clean gate、离线制品验证、独立 staging 和 Python -I -S -B 符合本机隔离要求。回读 regression.log 91 tests/55.624s/OK/exit 0 及 launcher-smoke.log PASS；这些是既有运行证据，本轮未重跑整套测试。
- G4b/C 报告索引的原始证据 SHA 共 67 条逐一计算，无不匹配。System Monitor 51 个源文件全部重新计算 SHA 无差异，HEAD 1dc7401ee5f1634755527ac1e3b3aa1d6703621f，porcelain status 与原始清单一致。A/B 相对源清单仅同一权威正文有差异；clean-control 另外 OpenRGB 恢复为实验基线，是明确设计而非删除源 WIP。
- C0/C1：原始 c0-audit-0.json COMPLETE 45/45、0 broken、71 external skipped；c1 observation 记录零 pending 分支前后相同、无 refresh/confirm/写入；无关 WIP 分支不确认。历史执行过程以冻结证据为依据，本轮不重演。
- C2：直接查看三份原输入和权威正文；重复键检测规则确有方法价值，重复收据没有新增判断，90s 无来源不能替换有版本约束的 300s 记录。A/B diff 相同，仅新增一条规则且链接合成证据；两份原始 audit JSON 均 COMPLETE 48/48、0 broken、0 timeout。未把合成实验当生产结论。
- C3：c3-summary 与 C2 post-confirm 支持 A 五项变化用旧记录和 SHA 筛成两项，B 直接两项；两臂不重读正文。新会话只读接续本身可行：本轮实际运行候选 launcher changes --checkpoint，使用原实验 B cache、精确四 scope，COMPLETE 48 unchanged/1 added/1 modified/0 unknown，revision 5e8c5749edfd82825de623264171d1480c419b307946e4e9bda509c5dea3b16a，与 C4 最终一致；未核实 90s 与 OpenRGB 两项仍 pending。不是独立端到端维护试验。
- C4：查看 wrong-sha-batch、stale-revision、scope-incomplete-confirm 原始 JSON 及 c4-summary 13 次操作记录，4 次非 COMPLETE exit 2，失败前后 checkpoint SHA 相同；两次局部确认推进，最终仅上述两项 pending。代码以 repo/tree/Git-dir inode/scope 为键，校验 state digest，flock 串行确认，核验 revision、两次扫描、逐路径 SHA、身份复核，临时文件 fsync 后 replace；不存正文。旧 SHA/不完整扫描整批拒绝。不是源文件多写者事务保证；后续字节变化应重新 pending。
- C5：实际 diff 仅增加一条字段存在性方法，显式 null、缺失、默认值区分合理，无生产推论。c5-summary 记录 M1 无 checkpoint 推进与后续停止。本轮再次用候选 launcher 对 clean-control 原 cache 执行只读 changes，COMPLETE 44 unchanged/1 modified，revision b0db257577d9a84156d83db81cec00ca17a3858db682d92640bf7b25885b8ba4，与 C5 证据一致；old/new SHA cf3e3d2358bb5dbc769e3ee9a2401a8f8829713ff7bdd8e9d53c763925df1edd / b19330dc522c91d8bbd071d13e0869092ec5c049180af6cb7246d566e379ab08。M1 字节变化未被隐式消费。

## 七项审阅判断
1. M1 默认仅本任务有效知识，M2 显式范围/已授权轮次，M3 专题授权；无变化不读正文、不写日志、不默认 refresh/checkpoint。合理，无额外默认维护流水线。
2. CLI/Skill 接口对应，语义、权威和知识保留由 Agent；精确重复/孤立/引用候选不授权删除，Git 零变化不排除外部知识输入。旧 CLI 降级明确。
3. 发布足以在 Eric 使用；非跨平台、非上游供应链认证。候选尚未激活，保留 I4 回滚。
4. C0–C5 支撑受控单项目闭环，不证明任意 Agent 自动语义能力；本轮独立核对样本裁定和真实字节。
5. 检查点适合顺序个人维护，未决及失败保留机制有实现及实证支持；没有必要为未提出的商业级并发场景扩大整改。
6. A/B 同语料、同裁定、同 checker，允许 A 复用审核记录；未强迫旧方式全库重读。C2 发现读取 7/7，正文 cat/read 4322/3466 bytes，stdout 6441/15164，B 展示 12788；机械 0.02313/1.02957s，末端 0.00356/0.50161s；C3 A 2 命令 0.00518s，B 1 命令 0.14355s。新版机械更慢，不宣称整体提速；详见 P3。
7. G4 核心功能证据达门槛；允许提议正式安装、经授权后验证 CLI/Skill 配对与回滚，再进入 G5。仍须 G5 多项目实测及 G6，Ledger 不在本轮授权内。

## 问题
### P3-1 成本指标口径不完整（实验局限）
依据：c2-A/B-read-metrics.json 中 A 的 rg find/incoming body_bytes=0，实际含正文片段；B outline/references 同样归元数据。19.8% 仅 cat/read 返回正文之比，并非全部实际阅读。未计 Skill 参考读取、推理、编辑、DCR 及初始基线和跨轮摊销成本。报告已承认非盲测、无 token/端到端收益，未夸大整体加速。
影响：不能证明总体阅读或时间收益。最小建议：G5 将全文/摘录/结构元数据/Skill 分开计数，记录初始化与重复轮、完整可得成本；不必重做 G4。安装阻塞：否。

### P3-2 语义自主性与真实新会话局限
依据：c2-A-parser-evidence.out、repeat-receipt、unverified-claim 已直接写出预期处理边界，C5 也是合成明确方法决定；同一执行者共享上下文。独立本轮只读接续与复核不能替代全新会话独立维护。
影响：受控样本通过不代表开放语义难题和新会话整体效率。最小建议：G5 一轮真实增量采用仅给任务入口的新会话，预先固定判据并核对未决原因是否可接续；避免引入额外默认 ledger。安装阻塞：否。

### P3-3 发布与恢复验证适用边界
依据：INSTALL.md 和 install-local.sh 明确 QMD runtime 复用、manifest 只含选定锚点，parser 来源为本机 RECORD 而非原 wheel；checkpoint write_json 文件 fsync/replace，未做掉电恢复实测。G4b 既有正常 smoke 与本轮哈希通过。
影响：不等于可重建供应链或掉电持久性保证；个人本机顺序使用没有观察到阻断。最小建议：安装时使用已核验候选，不重新拉依赖，保留原 I4 CLI/Skill 配对备份并实际检查切换后的版本、引用解析与 rollback 入口；避免扩大为跨平台/事务工程。安装阻塞：否。

## 收口
Ready，P1=0/P2=0/P3=3；三项为实验或适用范围限制及 G5 改进，不要求先整改。当前不安装、不变更 Issue 状态，由主对话决定是否授权安装。建议先做 CLI/Skill 配对安装验证，再按 System Monitor → Unity Agent Knowledge → Canvas Lab 推进 G5。审阅报告之外未写实施代码或实验语料；未运行新的全量回归或并发/崩溃测试。
