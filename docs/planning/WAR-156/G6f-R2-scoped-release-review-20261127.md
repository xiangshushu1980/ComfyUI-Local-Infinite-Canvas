# WAR-156 · G6f-R2 定向复核与限定发布决定建议（2026-11-27）

## 结论
G5-only 候选 Ready（限定发布范围 P1=0、P2=0；G6f 的4项P3限制保留）。完整G6 R1候选仍 Not ready；P2-2未修复，不把撤出未验收能力写成通过。P2-1文本修订通过，但该修订随G6候选一并保留，不混入本轮G5-only发布。依据 G0d §8、G6a Q21 与 G6f 的可缩减非核心未证增强边界，G1–G5核心及G6实际协同观察、限制记录可独立收口；建议用户批准仅G5c-5发布，G6行为增强暂不安装。当前 ChatGPT 同一对话直接进行证据重核，并复用 G6f 独立于原实施的审核，不冒充新盲审或独立第二Agent。未新增模型调用、生产操作、正式安装、Git提交/推送、Ledger清理。

## 复核输入与实证
Eric/DCR kshell；Linear WAR-156 当前正文、近期评论（空）、G6f/R1/G5c-5报告、G0d §8、G4e安装回滚报告、实际安装器。G6f/R1/G5报告SHA分别09bdba821c82255cf35f0b6bcbbcc43547f82248c3b2da44c26ab2445bd17d01、35b7b81cfe0786a9c7a5af64441e80f5c3ca4bf6821256791032306b9fcb94f3、cb36684c7b02bfbf939bbf4040546c3a159316a1ec3606dbb1aa48b5ae19dd20，均与既有冻结记录匹配。R1整合patch/Skill增量/五文件清单/prompt/events SHA均与R1报告一致，sha256sum -c五文件及六份保护文件全部OK。R1 prompt确实包含完整修订Skill和SM2-guided固定注入，未出现gold.json路径；复核完整events仅四事件（thread.started/turn.started/agent_message/turn.completed），无工具调用。未重新查询生产Bank，不证明服务全局静止。

P2-1：R1事实、风险、验收核对版本证据；授权核对当前有效用户决定/任务边界，历史记录、技术能力、记忆与候选不得自行授权，缺授权停止。静态修订符合整改要求，未单独动态测试授权反例。G5-only原Skill未新增该段规则，保留G4已验收现行授权约束，不声称发布了P2-1增强。

P2-2：对冻结gold重新复判，69=60+8+1命中；60父记录与3延期未完整交代；共享槽0及图维护不直接调用LLM命中，但缺串行键，第三项部分命中不得计整分。严格1/3、来源1/1，调用exit0非行为验收通过。固定重放且显式载入Skill，不是宿主实际自动激活、实时召回或严格因果测试；不证明Skill导致退化，不重跑模型。R1失败证据保留。

## 可发布范围与独立重建
唯一发布输入：`docs/planning/WAR-156/G5c-5-candidate-20261126.patch` SHA256 `34697c384bba25eaf6e85f49d9e5d9a53aacc59e5d771e3d64e48d736b10fc16`；原隔离工作树 `/home/sean/projects/project-docs-cli-worktrees/war-156-g5c5`，HEAD `bbf61a4412915a076a2cbd3d19a67d1bee72c9ef`，实际git diff --binary同SHA，diff --check通过。临时独立git archive解包+git apply --check/apply五份文件与候选逐字一致，临时目录正常清理。五文件SHA：README.md ee00ab2f42e723ddf716c99ee9174e80e9ca7611fdaf2a7712bd2baf351d4cb3；pdocs.py 4df37f716f7d67c69fe3c9e6d3a517c8440af64456de26ce2972e2fa575587ab；tests/test_pdocs.py fa6dd2a43f82657f549a1d5ddbb74f5f417adeda96f04d6d67e992f31f95e506；skills/project-docs/SKILL.md 26d80a4cd53a09d1e7ac9c13501732079393a4b9f51ca08b5940ac82fef38e3e；skills/project-docs/references/incremental-maintenance.md f67e399d03235db6c2dc7636ec1f498a76a8eab2b116fdd33318ee6f64609ef0。与R1四份非Skill文件逐字一致；G5 Skill相对G4仅增加 audit --links --tree TREE 示例，未纳入G6四处增强或R1授权措辞。README/维护reference为相应审计说明。冻结94/94回归日志SHA 83fb2d39ca2ce8f415b6f5430b03ef5e416cece6f85945fd9adf3976fc10a5f4；复用G6f同代码独立定向3/3，不重新跑全量。冻结真实审计JSON SHA 09cd0cdefa03cc885ec66191ba30590cbaf65cd86b1f20b8fc525567e6fb94bb，实际13页生产/候选default逐项相等，checkpoint before/after相等，109/24/169及INCOMPLETE未被掩盖；主树10/0/COMPLETE，WAR-158树8/2/COMPLETE。未重扫实时业务树。G5核心独立验收可成立，不依赖G6新增规则。

## G6g 发布前置及验收计划（需用户另行授权）
现场现行入口指向bbf61a4 release，既有SHA256SUMS核对通过。Codex Skill目录实为指向Pi Skill目录的symlink，两者SKILL/reference/agents SHA均与G4e相符，发布应保留其关系并回读两宿主。实际 install-local.sh 明确拒绝 dirty worktree，按Git commit命名release且从该commit archive打包Skill/dependencies；G5c-5仍是未提交diff，不能直接安装，也不能冒用bbf61a4标识或覆盖原release。G6g须明确授权隔离树内精确五文件提交及安装，不合并/推送；先核对base/patch、冻结提交后重核五文件SHA和干净状态；沿用既有已验证本地依赖/正式安装器在独立release root staging，不下载或重新构建依赖，记录新commit/manifest。运行既有94项回归及实际launcher必要smoke，针对--tree正确树/错误树/缺scope/默认兼容；只有staging验收通过才执行配对切换，保留G4 CLI release和完整Skill备份，保留Codex指向Pi symlink；实际 G4→新→G4→新回滚/再激活及双方版本/manifest、核心命令只读回读验收。保持原有数据和检查点，不触碰生产Hindsight、Ledger、业务仓、主分支。若任一步失败不宣布安装完成；回退G4并核验。不是跨进程原子事务，旧会话可能缓存Skill。用户级研究候选独立保存，未经授权不应用；WAR-156仍In Progress，待G6g结果和用户最终收口。G6b-1、因果效率/主动Reflect与pdocs独立收益、跨项目泛化、祖先symlink正规化、研究WIP与备份等既有限制保持；G6新规则仍未发布，后续需要时另立明确范围，非Ledger删除授权。
