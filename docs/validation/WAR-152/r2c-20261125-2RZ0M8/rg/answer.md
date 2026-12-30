1. **旧页面可能显示旧快照，但旧写入不会覆盖新版本。** 保存时对整个项目集合做 `storageRevision` 比较并在同一事务中写入；版本冲突则拒绝提交、不合并，页面报错，Agent 返回工具错误。未保存的内存改动没有跨刷新冲突草稿，需先人工处理，不能直接刷新。机制明确不包含实时多窗口同步、自动合并、协作锁或多人协作。  
依据：`docs/validation/WAR-98/stage-b-minimal-revision-guard-20261120.md`，第7、19–24、30–32行，来源 ID **50**。

2. **建议结束扩大样本，进入产品化整合决策。** 承接任务是把场景注册、冻结版本与查询、计划和执行回执接成统一入口，并在真实画布走通导演意图至预览闭环。已有证据包括三场景研究、27次真实双 Web 验收、5次独立 MCP 收据、9项 planner 测试，以及镜头视频与画布包回核；这些证据已冻结，但不等于完整地图或生产验收。仍未认证的能力包括真实 Canvas Agent 场景绑定、通用实时执行器、任意场景完整地图、完整碰撞/绕行及自动拓扑等。  
依据：`docs/validation/WAR-126/R3c8-research-closure-and-integration-handoff-20261124.md`，第10–16、26–33行，来源 ID **30**。

3. **存在同路径不同版本。** `docs/knowledge-governance.md` 的来源 ID **6** 第三行规定按需使用 `project-docs` 及 `linear-task-collab`，并提及 DCR 显式读取 Skill；ID **27** 第三行则只规定按需使用 `project-docs`，未提 `linear-task-collab` 或 DCR。来源记录显示 ID 6 来自 `war-35-schema-freeze-review-20261114` 分支且已修改；ID 27 来自多个工作树分支。仅凭文件名无法认定哪条是现行规则。