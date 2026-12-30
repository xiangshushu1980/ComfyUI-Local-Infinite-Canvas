# WAR-170 E1c-1 · 作品知识目录与 Markdown 文档接口
2026-12-05，冻结依据 e1c-knowledge-work-tools-frozen-20261205.md §6。开发主线 war-159-i4e-v1-20261204，基线 463b93e，提交 a1c71326a367d52080b6948cc8939875115a22fb。
## 实施
复用 DomainStore / ProjectBlobStore。V13 增量新增 knowledge_documents / knowledge_document_versions / knowledge_document_commands 三表，存稳定 ID（MD-<key>@<ordinal>）、主责、标题、父版、SHA、来源引用/UTF-16 锚、working/candidate；Markdown 正文仅存 blob。既有 S/N 专表及 receipt 不迁移。目录不带正文；精确 read 分派到 S/N/Markdown reader，N 显示 candidate/disputed/superseded 状态且未批准。文档写入按受信 actor/owner 校验、项目绑定、命令幂等、父版 CAS 与来源 SHA/锚校验。当前 owner HTTP adapter 沿用既有 localPersonal 语义（本地 origin/绑定，无额外凭据）；专业 Agent 实际授予本轮写权、role/run 绑定及 Coordinator 提交属于 E1c-2，尚未接线，不能据此称 Agent 已可写。恢复清单/只读版本门同步 V13。
接口 /director/operator/knowledge/catalog、knowledge/read、knowledge/document/save；未绑定/不可用结果对专业工具的区分待 E1c-2。暂不提供 W/D 的结构化交付（E2）。
## 证据
临时 V12 fixture 通过原 receipt 生成 S@1/N@1/N@2，再恢复 V12 schema，迁移 V13；S/N 内容、原候选 blob 字节、attempt 与 receipt SHA、目录、只读重开均一致。独立 Markdown fixture 通过多版、重放/异载荷冲突、角色/跨项目、错误 SHA 和非 ASCII UTF-16 锚点。原事务回滚测试保留。Director 全量回归 121/121 PASS（34.138s）；HTTP 定向 2/2（1.989s），领域专项 7/7（1.703s）、runtime 专项 2/2（1.137s），后两项为回归子集；scoped tsc 无输出。所有日志、commit 与 SHA 在 evidence/e1c-1-20261205/。
未读取或迁移真实作品数据库、未改实际画布、未部署/重启服务、未调用真实专业模型/GPU。实际 S@1/N@1/N@2 在后续开发安装前后按只读核对。E1c-1 自动化限定 PASS，非 E1c 总体验收；下一步 E1c-2 按冻结契约实现工具提交链、真实回执、角色手册、交互受控修订，mock 验收；后续 E1c-3、E1c-4。无新数据服务/HS/Gateway。
