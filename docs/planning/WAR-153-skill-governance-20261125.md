# WAR-153 — 知识协作规范统一
日期：2026-11-25；第一轮规范修订完成，运行接续验收待做。

## 决策
Linear 管任务与入口；项目 Markdown 管权威研究与知识；Git 管版本；原始证据独立保留；Hindsight 可选；索引可重建。Project Docs 按 Read / Maintain / Audit 触发，全面治理需明确授权。无记忆环境通过 Issue 和项目文档接续。

## 实施与证据
原文件存在既有未提交修改，采用唯一锚点局部替换、原子写入、回读。Pi/Codex 两个 Skill 符号链接均已验证。两个仓库相关路径 git diff --check 无输出。未提交混合改动。
备份：/home/sean/.pi/agent/backups/war-153-20261125-105838

| 文件（相对 /home/sean） | 修改前 SHA256 | 修改后 SHA256 |
| --- | --- | --- |
| .pi/agent/skills/linear-task-collab/SKILL.md | a7fac705aad6416aad5dc65b06186a449f60930f853cbccbaf9883048a84e12f | 62a3e21f1e541bcd9a7f8f14d2357c245e9d2fe93fd55ab505bde5f9487d6d0f |
| .pi/agent/skills/linear-task-collab/references/operations.md | b55d37aeeff23eca7ef5cc3b7eee76dabaa46bdc44360d1bbff3bcf2a6de5189 | 4b8f8af5729439b5ff36fb9d3bef562acf8a18694a1d51d1efd3d1de7641b972 |
| .pi/agent/skills/project-docs/SKILL.md | e8e393974ea3f0e11c484b3e5b64c723a0d46afd31fa402cd0cf691d53beb866 | ad29b0e8544e8879b54294eca8f3000868eecf19209b24114ff242c206fbd585 |
| .pi/agent/skills/project-docs/agents/openai.yaml | a1499d95abd8447558c535fe5554adcc3c9b988a0a39264a6283d430effe1e94 | 8619a54e8c098122a7f3881394f84ca89b684366e848233a29ad18b6ec363935 |
| projects/canvas-lab/AGENTS.md | db5818c82fc18f645b38e7da08a12fafa5243a3885c64ab2e28358dc479a6028 | 3f42a4c4463415d7d16780ea370d8bf6672dbbd3f6df840f721d2491e4cdc952 |
| projects/canvas-lab/docs/README.md | 6de66f66d7169cf867cef9f9e28c337d3ed89af6ae263d3e504caf6f9d0e54c1 | 9ca8d8225813c3001f02ba8d186699afc6969e9f841fbf992464ce1ee77f5ca5 |
| projects/canvas-lab/docs/knowledge-governance.md | 93d064b026a789b1cbc66eb1fd3305f2226e26f3a6201980a07059bb3f4dfc0f | 26309700e81087047a40530721549eea11df0878ffac980a21c44c961d452985 |

## 场景验收（规则检查，不是运行测试）
- 普通接续：Read，优先 Issue 与领域导航，必要章节按需读取。
- 产生新经验：Maintain，更新权威知识及必要入口，不复制全文至 Linear。
- 仅重复实验且无新知识：保存必要实验记录，不新建成熟知识文档。
- 全库治理：Audit，明确授权后实施，不自动删除或迁移。
- Hindsight 不可用：仍能通过本地文件、Git、Linear 工作。

## 未证与下一步
隐式调用配置已允许，但新 Codex/Pi 会话实际触发未验证；ChatGPT 项目自定义指令尚未修改，依靠显式读取最新版 linear-task-collab 后的交叉引用。待新会话实测、检查其他项目入口及按范围保存 Git 版本。WAR-152 独立选型，不在本轮修改。
