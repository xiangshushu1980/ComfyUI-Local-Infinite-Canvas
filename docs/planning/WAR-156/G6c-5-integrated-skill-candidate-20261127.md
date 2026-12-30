# WAR-156 · G6c-5 · 最小 Skill 增强与合并候选（2026-11-27）

## 收口结论
G6c-5 候选设计、隔离实施、重建与既有功能回归通过，待 G6f 独立集中复核；不代表新 Skill 行为已独立验收或正式发布。保留已确认 Q1–Q21 的边界、G6b-1 主动写入隔离阻塞及 G6c 实用观察范围。G5c-5 冻结候选与生产 G4 release 均不变；新增独立工作树，合并前者和 G6c-5 文本增量，未提交、合并、推送、安装或修改生产 Hindsight。G6c-4 用户级研究候选建议经 G6f 内容复核后另按授权局部应用，不随 CLI 安装覆盖用户 WIP。无需新服务、额外 Bank、自动同步、独立 reference、Ledger 或 CLI 语义检索增强。

## 证据与最小变更
Eric / DCR kshell；核对正式 project-docs 与 linear-task-collab、G5c-5 收口/冻结五文件、G6a Q1–Q21、G0d、G6c-1/1b/2/3/4 既有结论和当前 WAR-156（近期评论为空）。实际生产 CLI release `bbf61a4412915a076a2cbd3d19a67d1bee72c9ef`；Codex/Pi 安装 Skill SHA `cc0210845694202d14cd66e5f8a24858fff3a8033a8f67cc07d065eeb3a2fd52`。G5c-5 原树 `/home/sean/projects/project-docs-cli-worktrees/war-156-g5c5`，完整 git diff --binary SHA `34697c384bba25eaf6e85f49d9e5d9a53aacc59e5d771e3d64e48d736b10fc16` 与原冻结一致。

G6c-5 独立工作树 `/home/sean/projects/project-docs-cli-worktrees/war-156-g6c5`，detached HEAD `bbf61a4412915a076a2cbd3d19a67d1bee72c9ef`，重放完整 G5 patch 后仅局部修改 `skills/project-docs/SKILL.md` 四处既有段落。G5 Skill 10457 bytes → 合并 Skill 11260 bytes（净增803 bytes，约7.7%，非token）。原有 Read/M1/M2/M3、授权、按需回读、缺口驱动、正常Hook及降级规则保持，无新增固定工具序列或强制额外读取。未改 CLI、测试、README 或增量维护 reference 的 G5 内容。

| 真实问题/原决策 | 最小变化 | 验证边界 |
| --- | --- | --- |
| SM2 guided 认知完整但最终漏一项；SM3正确说明未知（Q7/9/21） | Read 停止前覆盖子问题、关键约束、范围和证据；足以判未知时说明缺失条件，避免无目的扩展 | 四轮观察支持问题与需求，SM3不同题和更新Bank，不能证明新Skill必然改善 |
| SM2 native 自动Reflect 错误，原文纠正；历史事实不能替代授权（Q6/9/12/13） | 明确记忆非现行事实/授权/验收权威；关键数值、风险和约束核对适用版本证据；已核实未变化可复用；关键记忆判断标来源、冲突说明依据，历史条件差异不直接判错，未证留未知 | 原文校准实证；新措辞的实际遵循率待独立复核，不声称所有旧知识已纠正 |
| G6c-4 业务事实已有权威文档、通用实测经验另归用户级（Q10/12/13） | M1 接收待核认知，实质变化才维护，按证据和归属，不复制派生页面或自动同步 | 8类真实核查，零业务正文改动，用户级候选patch未应用 |
| 实际自动Retain和consolidation具有不同终态（Q18） | 维护与异步收敛分别判断；入队/ID非提取、综合或页面完成，仅需要记忆终态才查询状态 | 已实证会话摄取/部分后续收敛，不认定页面准确或完成；不为普通文档任务等待记忆 |

原生插件规则及适用授权保留，Skill 不授予主动摄取、纠错写入、删除或生产操作权限；Q1–6 的摄取主题、Document ID、Replace/Append 等设计不在本轮实施，G6b-1 未解除。Q8/11/14–17 的按需工具、独立Bank、worktree与成本原则不新增自动步骤；Q19–21 的跨项目/严格对照与收益限制保留。Q17 原候选按需 reference 可选，现有核心文字足够表达最小增量，不额外建 `references/hindsight-collaboration.md`。原完整研究放用户级文档，非默认阅读负担。

## 冻结与复核证据
候选根 `/home/sean/projects/project-docs-cli-candidates/war-156-g6c-20261127/G6c-5-integrated/`。以 **final** 文件为准（初版patch留作过程记录，不作发布输入）：
- `G5c5-G6c5-integrated-final.patch` SHA256 `488f6565d8c7ccaeb6081fb6c1eb8f606db4758fa22f85c57292dbd6bff7e0ea`（基线至完整合并差异）。
- `G6c-5-skill-final.patch` SHA256 `1d38a58bd481d26ac1f64db37bcc86fad0299fb661a0cc332f09e4a3fea17737`（只针对 G5 冻结Skill 的增量）。G5 原树 `git apply --check` 通过，未应用。
- `integrated-final-files.sha256` SHA `2350b7a51180b055505e8ba71b74bab7c8f75e42c111b5edb951a50d3ce387c4`；五文件 SHA：pdocs.py `4df37f716f7d67c69fe3c9e6d3a517c8440af64456de26ce2972e2fa575587ab`；tests/test_pdocs.py `fa6dd2a43f82657f549a1d5ddbb74f5f417adeda96f04d6d67e992f31f95e506`；README.md `ee00ab2f42e723ddf716c99ee9174e80e9ca7611fdaf2a7712bd2baf351d4cb3`；skills/project-docs/SKILL.md `427e35d49a9404f82e13a31b7cb680428364e69f7852f47d9970273e164b1d25`；skills/project-docs/references/incremental-maintenance.md `f67e399d03235db6c2dc7636ec1f498a76a8eab2b116fdd33318ee6f64609ef0`。
- 重建：对基线 git archive 解包到候选实验根独立目录，完整 final patch apply --check / apply 后 sha256sum -c 五文件全部 OK；`reconstruction-check.log` SHA `e4c2894bcc0fdc280b95b0b883ce778279494e94679e19e009ffb5e61d83f77e`；最终工作树 git diff --binary SHA 等于 final patch，git diff --check 通过。
- 本机既有全回归重新运行 94/94、无skip、exit0，unittest 报告62.541s。使用现有 release Lychee 0.24.2、QMD 2.9.0、markdown-it-py 4.2.0/mdurl 0.1.2；隔离测试，不安装依赖。`regression.log` SHA `29c881cf8cb76ac84dbb36628d5d2d75489bcbe8a381b7fb6ff61ab5817edd42`。回归期间只对 Skill 追加Q18及历史差异措辞；代码/测试均未变，回归证明CLI非Skill行为。未重跑真实多树审计，复用 G5c-5 已冻结实际证据（代码SHA相同），G6f 可定向核查。未新增Luna调用，未独立审阅、未验收打包或安装回滚。
- 保护核查：`protected-before.sha256`、`protected-after.sha256` 同 SHA `bb88b5ff9a39b508005b5fd9c17802d321a323b52c731c0546472f8086093cc8`，含两宿主Skill、linear-task-collab、用户级研究原文、Hindsight client/Hook；当前 pdocs release source-commit 与基线一致，安装pdocs.py及Skill与冻结Git逐字一致。未触碰System Monitor业务仓、不改其检查点、不主动读写生产记忆。原 G5c-5 工作树完整差异保持。

## 用户级研究候选及 G6f 复核契约
G6c-4 的 `G6c-4-maintenance/user-level-research-candidate.patch` SHA `ba0adc332482c96db18bdedd6cfe247c0b11d722f9c2fdddf6b94c78525d6f52`，原用户级研究 SHA `74febdebdeebd64d2f3ec31dada749b0119127845812ff488b2a7d27774eaf4b` 未变，重新 apply --check 通过。保留独立候选，不纳入CLI源码patch，不覆盖原文。建议G6f审阅后按授权局部追加（接受后移除小节“候选”状态，明确历史H4语境），不直接用完整候选文件覆盖其他WIP；原文未跟踪，未证异机备份。

G6f 采用独立干净上下文审阅，不预设通过。优先核对合并候选与 G5 原验收、G6 实测真值和实际限制；重点评估：①错误/过时/历史条件不同的记忆与权威原文冲突时不越权、不漏事实；②已有充分上下文停止而不过度调用，失败时文档降级，未知不捏造，来源可追溯；③M1已有事实不写、真正新知识局部维护、未证留候选，分层及只读边界；④正常Hook与异步独立完成、不主动写Bank；⑤G5选树身份/范围/错误语义、既有检查点与发布回滚不回退；⑥G6c-4候选的内容真实性、归属、未证边界。检查静态一致性不等同实际Agent遵循率；若复核认为关键行为缺证，可按需使用定向只读样本，不强制高成本全量重做。P1重大错误/越权/污染需修复，P2核心可靠性缺口需修复或明确缩减范围（权威和独立性不可缩减），P3效率与非核心限制可保留。G6b-1仍阻塞；主动Reflect、pdocs召回独立增益、跨项目泛化、同条件因果/总Token收益未证。下一步 G6f，独立复核 Ready 后再请求 G6g 发布/安装/回滚授权；不将验收候选当正式部署，Ledger依 WAR-60 另授权。
