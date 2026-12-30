# R3a · WAR-154 已完成任务正文治理离线实验收口（2026-11-26）

按 R2a/R2b 已确认规则，ChatGPT 直接执行。Eric Hotmail 在线。范围：WAR-154 单任务离线治理，不修改 Linear 正文、状态、关系、Comment 或正式 Skill；未调用 Codex/GPU。

## 输入与证据
- 原生 fetch 完整返回快照：linear-body-governance-R3a-WAR-154-before-20261126.json，SHA256 7b1cf247073db65d340aedf6237b3a0945182f4b73d1bb9e39648439b39a62f2。现场读取 JSON description 20862 UTF-16 单元，Done。
- 恢复后 get_issue 读取的必要关系、状态和更新时间另存 linear-body-governance-R3a-WAR-154-metadata-20261126.json，SHA256 8439b7931c27aaab26a4817290f2df1add71a73dd238c4f3d8a6cf4f61e565ca；relatedTo WAR-152/153/156，blocks/blockedBy 空，updatedAt 2026-11-26T04:35:19.295Z。
- 主树 docs/validation/WAR-154-i1-20261125-EBllqD/ 下最终收口、I1收口、治理优先决定均完整回读，SHA分别 b223ec40964debfa38add092d047c7afe2d33c7315b4a3f391261621abd2850a、0baecadd39e89901addebe8deee168450848ff5bff1c22f4a0d30712a9a33ca7、3114801c615811addea49e494132325adf868b3e776b0ba6e8763af414285b21。WAR-152 R3 原契约按相关行核查 source_id/SHA/generation、ignored、并发和只读范围。I2最终复核/I4最终复核文件现场存在；未逐条重跑历史测试。readlink 核验 pdocs 活动发布仍22e87b149e7b9035e496f66313292dd0f12c2fdf。

## 候选及核验
linear-body-governance-R3a-WAR-154-candidate-20261126.md，SHA256 dddaf2840a9cce4f3bfd760df44b549ccdba2ffa846e419479d76bde36f68aae；完整回读，1643 UTF-16 单元，减少19219（92.12%）。
- 当前性：Done、I1/I2/I4 PASS、I3延期、正式发布和转 WAR-156，与现场证据一致。
- 完整性：补回原初稿未明确的来源身份/内容SHA/索引代次分离、同名多版本、未跟踪/ignored范围、Git ERROR可能exit0与正常树回退INCOMPLETE；保留治理优先、QMD可选不优化、只读边界、授权、未证、正式版本及验收证据范围。
- 一致性：历史实施指令不进入现行候选；不误将历史 In Progress、禁止安装和待复核作为现状。
- 可追溯：当前直接入口为最终收口、治理决定、I1收口、原R3契约、工具路径及原快照；详细历史由现存报告和完整快照承担。原始快照和元数据均已回读核验，未覆盖旧证据。未对所有历史原始日志逐项交叉验证，不声称异机备份。
- 接续性：同一执行者检查候选足以判断任务完成、有效技术约束、限制、后续归属及资料入口；非独立盲测，未测实际模型token或接续耗时。离线候选语义自检通过，实际Linear治理未实施。

## Linear 接口恢复实证（不调查 Comment）
工具清单恢复 snake_case，包括 get_issue/save_issue/list_comments/save_comment/delete_comment；get_issue 实际读取成功。save_issue.patch 同值替换测试返回业务校验“Patch failed, nothing was saved. Operation 1 (replace): old_string and new_string are identical”；回读正文、状态、updatedAt 均未改变。证明写入路由可达业务校验，不证明成功写入；未提交非空变更。Comment仅枚举定义，未调用。现行Skill接口名与恢复后schema吻合，R2b B1仅需保留能力适配和失败边界，不必因旧PascalCase故障重写接口说明。

## 结论与下一步
R3a 离线候选及同执行者语义核验完成（限定通过）。待实际写入授权及成功验收；未改已Done任务或任何关系。建议 R3b 对 WAR-156 执行中任务做真实最新状态核对及离线候选，随后按用户确认进行实际 Linear 精简试点与 R4 最小 Skill 修订。报告和实验文件未提交Git；无全库治理、Comment调查或生产配置修改。
