# WAR-153 R3 最终规范修订
2026-11-25。用户确认保留 Hindsight 正常机制、充分式阅读、统一全局规则源。
- Project Docs：目标驱动充分式阅读，渐进展开，足够即停止，无固定 Token/文件数限制；保留宿主自动记忆与综合认知，主动检索按缺口，故障时降级。宿主 Hook 与 Agent 主动写入分开。
- Linear Task Collab 与项目入口同步；修订共享源 config/shared-core.md、config/codex/README.md，正式生成 Pi/Codex AGENTS。render-agents --check=0，相关 git diff --check=0；文件回读无旧资料默认 Linear 表述、无 U+FFFD。
- Project Docs 两文件已独立 scoped commit cb6cbbb（main），未推送。其余全局规则源/生成文件、Linear Skill、Canvas Lab 项目入口有既有混合修改（含旧系统迁移及讨论规则），不把其他既有改动擅自纳入本轮提交；保留 live 修改、备份及以下 SHA，待明确混合改动范围后归档。未声称所有文件已经 Git 冻结。
- 备份：/home/sean/.pi/agent/backups/war-153-final-20261125-130551；第一轮备份 war-153-20261125-105838。Hook、服务、GPU、WAR-154 工具实现未改。
- R2 Luna 规则理解通过；新发现 Reflect 超时并降级、Stop 自动 Retain，见 R2-hindsight-hook-analysis-20261125.md，取代早期报告中对宿主记忆写回的不足描述。最终规则静态校验，不声称最终版本已做新会话盲测。WAR-154 I4 负责真实工具接入及无 Hindsight 接续。
## 当前文件 SHA256
- .pi/agent/config/shared-core.md: ecaada4c8d22977cef5ddf1b33b712e616f94cbb0be392eb8fa1f1ccc4c9f47c
- .pi/agent/config/codex/README.md: 293fd4ec5561f7a2857d105247371a1bde5b535c35aa7e23fb7f1fea05a44c09
- .pi/agent/AGENTS.md: a28173b70e680ce59dfee2d90034dc9647f3501dfceca23e36169fea19c635a4
- .pi/agent/config/codex/AGENTS.md: 4b772aa1e82e0b59d4d6c45203740c3e932dbfe96f3a8a93b48c36bd773cceec
- .pi/agent/skills/project-docs/SKILL.md: 6c60391c9264ee8239159ab66ba574393d56d527fe6e2ce54784202bef269071
- .pi/agent/skills/project-docs/agents/openai.yaml: 8619a54e8c098122a7f3881394f84ca89b684366e848233a29ad18b6ec363935
- .pi/agent/skills/linear-task-collab/SKILL.md: bccb3addf92ea6fc292249d562c48cf96e7ab9f78e1544810936bcdd37f4106b
- .pi/agent/skills/linear-task-collab/references/operations.md: 4b8f8af5729439b5ff36fb9d3bef562acf8a18694a1d51d1efd3d1de7641b972
- .codex/AGENTS.md: 72b0c50a551f9449b1fd01f2e7fcffc2d4015a19ee7f92a92a42c615346249d7
- projects/canvas-lab/AGENTS.md: 8c6840c08baaa0df0748bd4a2865c68a82fed6258a8879e53389b3a93d2b6334
- projects/canvas-lab/docs/knowledge-governance.md: e70a6912ca2faf082cd81a006ef5e54e25a7afe19df6498eaee0aff012fe02a2
- projects/canvas-lab/docs/README.md: 9ca8d8225813c3001f02ba8d186699afc6969e9f841fbf992464ce1ee77f5ca5
