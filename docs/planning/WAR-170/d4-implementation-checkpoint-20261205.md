# WAR-170 · D4 实施检查点（I1–I3 已提交，I4 自动化/构建通过）
项目日期 2026-12-05。D4 正式冻结文档及 Q1–Q6 全 C 不变。本检查点不是最终验收或部署记录。

## 源码
Eric /home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204，分支 war-159-i4e-v1-20261204，检查点 60399d4。冻结 HEAD 965f458；保留并行 WAR-171 8c6ede1、3c637e7。仅明确列出 D4 文件暂存并提交，检查点 tracked clean。未另建框架。
- I1 5649f4f：清理整体批准显示及模型/Skill 主会话授权语义，保留兼容 approved:false。
- I2 6b7ad75：复用知识文档，V16 增量持久化独立 WK/CP、来源对象/关系、派生、精确版本、主/Side Talk 共享、Markdown/R4 投影、NPC 短号、版本冲突和幂等。
- I3 60399d4：V17 增量 creative_decisions（CD 短号），主会话 candidate_apply，用户原话授权与精确候选校验；无变化决定不增加 N，变化随 Coordinator 原子提交；工作整体软回收/恢复、历史采用标记不继承或撤销，候选采用入口生成精确版本主会话草稿；沿用 Side Talk 转交机制。授权判定首版保守：明确采用/授权的肯定句，含歧义或否定条件时要求澄清；自然语言业务语义仍需真实模型体验验证。现有专业修订受结构化校验，但不能用程序完全证明模型对创作意图的语义判断。创建候选需记录 target 关系，应用校验当前 N 和目标、候选 SHA 及主会话。

## 已实际验证（受控，非真实模型）
- I1 23/23；I2 领域 126/126、HTTP 2/2；I3 领域 126/126、HTTP 2/2；宿主/投影 12/12（含本地模拟 Responses API，实际 ToolLoop/HTTP/Coordinator/SQLite）；Workbench 233/233；两个插件 typecheck/build、CLI build PASS。CLI chunk size 警告不阻塞构建。
- 投影关系、版本、移动位置保留、幂等、删除视图重建；主/Side Talk 共享保存、断开画布仍可保存；偏好拒绝，明确采用无 N 改动/有 N 改动两条链路，重复决定幂等、候选细化版本不继承标记、回收恢复不撤销决定；S@1 及历史 N 的 fixture 断言。
- I1 原旧分组断言已按 R1 现行布局修订；I2 HTTP fixture 初始运行 cwd 错误后重跑通过；I3 旧工具集合断言补新增决定读取工具后重跑通过。
- 证据目录 evidence/d4-implementation-20261205/，最终日志 i1-tests-final.log、i2-domain.log、i2-typecheck.log、i3-domain.log、i3-host-final.log、i4-workbench.log、i4-build.log；检查点 SHA/status/log 见 checkpoint-*.txt。

## 未完成的验收门与下一步
D4 §6 T1–T8 真实《最后一封信》订阅模型及浏览器验收尚未执行，不得把模拟模型 fixture 当作真实 Luna/Terra，不能宣称 D4 全部完成。本次未正式复制插件、未重启正式服务、未迁移正式作品数据库、未写正式 S@1 或业务版本、未调用 GPU、未提前实施实体/导演。正式 canvas.localhost 现行服务 active，并非确认已部署 D4。禁止将测试性创作决定伪装为用户作品创作决定；使用同一故事原文的受控验收作品/分支，或明确隔离测试数据，避免污染既有作品。
从 I4 接续：核对最新 HEAD 与 WAR-171 部署窗口，复用现有浏览器测试及原生服务，逐项覆盖 T1–T8（特别真实模型意图分类/主动性、方案组合/派生、显式采用、错误修正、并行、断线、回收恢复）；修正问题再部署，记录真实调用/浏览器证据。部署成功后提供实际操作入口并停靠用户体验。不要重复 D4 设计或重做已通过测试。正式测试与实际用户决定分离。
