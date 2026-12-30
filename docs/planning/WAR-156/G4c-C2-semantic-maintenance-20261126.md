# WAR-156 · G4c C2 有效知识增量与语义去重

状态：本机受控 C2 通过，待 C3 重复执行、C4 失败恢复、C5 独立知识输入；不是完整 G4 Ready。冻结 CLI/Skill bbf61a4412915a076a2cbd3d19a67d1bee72c9ef，C0 实验基线 a09429bf77dc3accae6ad6045273cf7f0f9df496。ChatGPT 直接执行，无 Astra、无生产操作。

## 输入与裁定

C2 开始前冻结 c2-preregister.json，A-manual/B-pdocs 同一初始字节，注入三个相同的合成 Markdown 输入；Python 合成 JSON 重复键真值复现通过（包括嵌套对象），不是 Hindsight 实际生产观察。当前 ChatGPT 实际查看旧工具与新 CLI 返回的三个输入、权威知识、入链/章节后，明确裁定：
- 有据新增：只在 provider-evaluation.md 的验收原则原位新增一条 JSON 重复键检查规则，保留原始响应不可得时未验证、合成证据链接和非实际 Provider 缺陷边界。
- 语义重复：保留独立重复收据原样，不再次更新权威知识。
- 无证冲突：90s 未证说法不能替换旧版本有条件 300s 记录，原样 pending。
- 无关 OpenRGB WIP 不读正文、不改、不确认；INDEX 及历史证据无实质影响，原样。
A/B 实际完成同一行局部修改，最终权威文件 SHA 一致；三个输入 SHA 及其他 50 个原复制文件 SHA 保持；两个 HEAD 仍为实验基线，无提交。A 旧方式用 Git/rg/cat 和旧 I4 离线 audit；B 使用 changes --checkpoint、SHA 约束 read、outline、references、同 checker audit；B 最终重新查询 SHA/revision、显式接受三个文件并读回只剩两个 pending。A Git 状态仍列五个变化，另在实验验收证据记录三项已审核、两项 pending，不向项目创建 Ledger。
两臂 audit 均 COMPLETE 48/48、0 broken、0 timeout、71 外链跳过；逐项内部 finding 集为空，符合 C0 的零基线。真实 System Monitor 51 个源文件 SHA、HEAD、WIP 状态再验不变。

## 成本对照

| 指标 | A | B |
|---|---:|---:|
| 发现/读取命令 | 7 | 7 |
| 定向正文返回 bytes | 4322 | 3466 |
| 发现/读取工具原始 stdout bytes | 6441 | 15164 |
| 发现/读取进程 wall time | 0.02313s | 1.02957s |
| 离线 audit 分页次数 | 5 | 5 |
| audit wall time | 0.85799s | 0.86742s |
| 末端状态/确认命令 | 1 | 3 |
| 末端 wall time | 0.00356s | 0.50161s |

正文读取减少 19.8%，但含结构化证据的输出更大，机械成本高于短小项目的旧工具组合。B 实际展示 12788 bytes（正文+元数据）；A 6441 bytes。A/B 均为同一 ChatGPT 顺序执行、共享上下文，非盲测或独立模型试验；输入与真值为预注册合成样本，不外推任意语义判断成功率。计时为各 subprocess wall time，不含 DCR/对话、推理、编辑、实验 SHA 验证；未获取实际模型 token，不能宣称整体 token/时间节省。验收脚本的全量 hash 读取不是 Agent 正文读取。价值假设是后续重复维护可避免已确认的变化，C3 实证验证；暂不优化输出或新增 CLI。

## 后续

C3 在当前 A/B 保留全部原文及 pending；同一维护请求无新输入，核对 B revision、已确认项不重现、未决两项不被消费、无正文编辑或刷新；A Git 状态仍五项，允许利用已有验收记录避免重复判断，但该记录不属于原有持久维护机制。区分同对话已有上下文与未来新会话的成本，不能将 A 强制全量重读当作公平对照。另使用 C0 clean-control 核验真正零 pending。C4/C5 按原计划，独立复核留 G4d。

## 证据
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-preregister.json SHA256 977f66deb1d8fccf28cee3a74c6dc7c63d76a6da85295fea67de31980b04fa3e
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-A-read-metrics.json SHA256 961445c8d93774cfaee4b6fab35005ed1c25298b00dc9b49a16f65910d943fd5
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-B-read-metrics.json SHA256 f3d82304baba16a3f6cb502413af216777845a4bddda6fa9ef92c205bb514f96
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-A-manual-edit.diff SHA256 7a29ce5766b8db8edbbe808236b67a0a9ba0027af94681d2ba5b7fbd443e91b3
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-B-pdocs-edit.diff SHA256 7a29ce5766b8db8edbbe808236b67a0a9ba0027af94681d2ba5b7fbd443e91b3
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-A-review.json SHA256 55e09404d194772cf670de8affa5077b0227240bf1fb1852e9c2f727468505af
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-B-pre-confirm.json SHA256 e8e948c058518272e8c84ff86b96346a6d7364b56b02284c5325e4c15b18b54c
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-B-confirm.json SHA256 7183d1b785e8d553e7a3673c2fe46bcc0bfb7ed5a9f9f83bdeca4e056a521abb
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-B-post-confirm.json SHA256 bb122572e1daca2be8bb8d75e164e213b5dfe461a61e65e36c951b2cc62caed8
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-summary.json SHA256 db332b3d104f98ff671d49692e913ed9a095dd423ce6cf00d1a6105b6b7e0d6b
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-A-manual-audit-metrics.json SHA256 5fe0c83865e94ccddafd35647060686a3d521c784a21e76d10193997fdc162d1
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c2-B-pdocs-audit-metrics.json SHA256 a869e50c0be7836c799964bd86887ec5aec1619c2ac9350d007d9223bbbe2305
