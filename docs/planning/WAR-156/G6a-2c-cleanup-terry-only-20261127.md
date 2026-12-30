# WAR-156 · G6a-2c 清理及 Terry 唯一实例路线修正（2026-11-27）

用户明确要求关闭并删除本轮 Eric 新建的 Hindsight 实验实例，后续只使用 Terry 已配置模型的现有实例。原 G6a-2c 报告保留为历史证据，不再作为运行入口；取消 G6a-2d 独立实例模型接入计划。Q1–Q21、WAR-160 H0–H4、冻结语料及控制面研究仍有效。

现场执行：Eric / DCR kshell。核对目标 compose SHA256 0ba6fe4660697c476fd44108ed305e37482313c8b2d04f81c44ec61a0279bafb；删除前实验 SQL banks=0、async_operations=0。只对 war156-g6-hindsight 执行 compose down --volumes。API、DB 两容器、war156-g6-hindsight_db-data、war156-g6-hindsight_lab 已删除；确认 API 镜像无其他容器引用后删除 digest cdfeb26e92ad33d54a8a7e4cfe6e67b55d619f25ea5f5bba0a3281d701a82b36。删除专用 compose.yaml、.env 和空目录 /home/sean/projects/project-docs-cli-candidates/war-156-g6-hindsight-20261126，后检目标资源均不存在。磁盘可用约88GiB。保留旧已停止的 hindsight-local-db-1、原有两卷、共享 DB 镜像 129a7f6bc03e3202643c72096d73b51a3fed47dc102bff3efafb534dda82568f（被旧容器引用），不启动或删除这些早期资产。Eric 现行 Hindsight 客户端配置 SHA256 ca3a6726233b67621be2f69023cfd4eaed18c1da05fe3c17b76086b259baed61 与此前一致；不删除 Coding Agents 插件。未改 Terry、生产 Bank、Provider、Hook、Skill、CLI、Ledger。此前研究文档及冻结问题/语料保留。

下一步：G6a-2d 改为 Eric 直连 Terry 原生 API 与专用实验 Bank 的最小验证方案；复用现有 Luna/BGE-M3/SiliconFlow，无另建服务/重新选模型。测试 Bank 仅逻辑隔离，生产资源与模型额度共享，不能称服务级隔离；主动写入限明确授权的新测试 Bank，先核对 Bank ID、路由及边界、预算，正常 Hook 不改。不在生产项目 Bank 故意注入冲突，不执行未授权推理。E2 只做可证条件的对照，无法严格控制自动记忆/后台状态则降级实用对照。待用户推进后执行，当前只完成清理与路线修正。
