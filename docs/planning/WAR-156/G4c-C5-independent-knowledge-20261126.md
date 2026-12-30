# WAR-156 · G4c C5 独立知识输入

C5 PASS。G4b 冻结候选 bbf61a4412915a076a2cbd3d19a67d1bee72c9ef；C0 实验提交 a09429bf77dc3accae6ad6045273cf7f0f9df496。仅隔离 clean-control 副本。ChatGPT 直接实施，Astra 0 次。

预注册前独立验收确认 Git 零变化、51 个文件与实验提交 SHA 一致、C3 零 pending 检查点 revision 未变。合成独立方法决定：区分原始字段缺失、显式 null、解析后补默认值；仅按测试契约判断缺失错误，不以 schema 允许替代事实验证。实际复现 Python JSON 缺失与 null 的 get 结果相同而成员存在性不同。非真实用户生产配置决定或 Provider 实测。
M1 实际定向 read 一次（SHA 约束，1:12；前置核验也显示过目标 1:16 摘录，故不声称仅一次正文上下文读取），按语义裁定在 provider-evaluation.md 原位增加一条方法说明。仅一份文件一行新增、无新文件、无新链接、历史/导航不变，所有其余 SHA、Git index/HEAD、cache/checkpoint 不变。M1 不调用 changes、refresh、confirm。由于未修改链接，不重复全库 Lychee。
第二轮 M1 无独立新输入，直接裁定停止；0 CLI、0 正文读取、0 写入。独立验收程序前后比较 SHA，不计作 Agent 正文阅读。另以只读 changes --checkpoint 模拟后来明确请求的 M2，返回 COMPLETE、44 unchanged/1 modified、原 revision 不变、目标 old/new SHA 匹配；未消费变化。此查询是验收而非 M1 默认操作。A/B 内容、真实源仓 51 个原文件 SHA/HEAD/状态均不变。
非盲测，合成输入由当前执行者设计及判断；不外推任意新知识自动维护准确率。没有修改运行时代码或重跑完整回归；生产不激活。

## 证据
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c5-preregister.json SHA256 bd1a231321aa80907e26a7fc5c35420a5b1c08e734aa3ad68f0c2ad8b95275b4
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c5-target-read.json SHA256 4840f1d273e87dca0f84e344e738eb23b8132177d46d98beec3cf2d2d11dcffd
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c5-read-metrics.json SHA256 cc5f16946a99ea973cb452581f927fcdab15c9330dd5b6a7dd76441ee3db3cc3
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c5-local-edit.diff SHA256 6c07d4ac026e85e3c0dc33ffe1b6ac55b3f25837afb6c353e27d0aedcf05f646
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c5-later-m2-verification.json SHA256 965f5cb4a561b42aa87938952d767e4f4fa1707b2056b0d149a8924135e09437
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c5-summary.json SHA256 ff7e112461f551427dd40ac4ebf8d723f1646c41897304b834cd434969df4071
