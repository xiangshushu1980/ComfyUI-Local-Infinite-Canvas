# WAR-187 · L1 问题地图
2026-12-12，M1 只读审核候选；证据编号见 [L3](m1-evidence-20261212.md)，分期见 [L2](maintenance-plan.md)。

优先级：P0=可能数据破坏/错误发布，先解决或建立可证边界；P1=现实故障或高价值正确性；P2=待验证风险/便捷性；P3=低收益维护。成本为相对估计 S=局部，M=多模块/验证，L=跨系统，非工期承诺。

| ID | 分类 / 优先级 | 实际证据、影响 | 成本 / 后续 | 验收标准 |
|---|---|---|---|---|
| V01 | 确认缺口 P0 | E01/E02：运行目录 90ae2b8 名称但含后续 Tela；31 项选定文本与开发 HEAD 不同/缺失，WAR-174 真实复验未过。无单一可直接部署的 HEAD；误发布风险。 | M；M2 前置、M6 | 明确基线和选定变更，文件/构建产物/依赖锁/启动入口可追溯，差异白名单，回滚候选；禁止默认全量追 HEAD。 |
| V02 | 历史遗留/风险 P1 | E01/E08：旧仓库 7f949537 仍是研究文档根，24 tracked 差异及未跟踪证据；开发树另有 112 未跟踪；SIWC 直接工作于开发树、Web 工作于 release。WAR-169 P6 尚未结束。 | M；M4/M6 | 明确代码/文档/部署三路径与服务归属；只读列出保留/候选，后续与 WAR-169 协调，不清理历史或混合提交。 |
| C01 | 确认缺陷 P1 | E03：真实无限画布1 删除失败；project-actions.ts 17–20 → 普通 deleteProjectThreads → fs-storage.ts 273–276 拒绝管理记录。5/5 专业管理 API 成功后删除项目。影响所有含 managed chat 的画布。 | M；M2 | 普通/专业/混合画布都经同一用户入口；受管会话经现有 manage API，普通会话按原路径，全部必要回执成功才 tombstone；保留任务保护及预期文档 CAS。 |
| C02 | 确认缺陷 P1 | E03：底层 STORAGE_INVALID / 409 语义没有映射到项目删除 UI，hook 75 固定“尚未删除完成，请重试”。 | S；M2/M3 | 活跃、交付未提交、会话/文档冲突、存储错误分别显示可操作原因；复用既有专业错误映射；不泄露原始内部堆栈。 |
| C03 | 潜在风险 P0 | E03/E04：普通线程删除 Promise.allSettled，部分成功后才发现 managed 拒绝；项目 CAS 在清理后执行。不是已证明生产数据损坏。 | M；M2 | 混合会话、批量删除、活动/未交付、并发变更、故障中断及重复提交受控测试；尽可能先验证全目标，无静默部分删除，明确重试和冲突结果。 |
| C04 | 确认缺陷 P1 | E05：WAR-186 V3 zip CRC 正常但原生仅 V4；准备文档明确误称 V3 现行格式。生成方手工写 archive，Agent 与协议脱节。 | M；M2/M4 | 复用 encodeWorkArchive/decodeWorkArchive 提供同源 CLI 生成/检查；原生诊断 V3 不兼容，22 节点、18 图片媒体逐 SHA 验证；实际浏览器导入 v4 成功。旧 V3 转换仅按实际需要，不自动猜。 |
| C05 | 潜在风险 P0 | E04：copy/export collectCanvases 只收 document/preferences/chats/files；prepare 改 projectId/threadId/资源 key；installArchive 未写 director privateConfig/Coordinator 知识；managedRole/关联语义可能不完整。专业快照是否可继续工作未实测。 | M（快照）/L（完整迁移）；M2 决策 | 普通复制/导出/导入完整；专业快照明确保留和排除内容，不生成伪可用 Agent 或写回原项目；若确需完整克隆另议知识/运行ID重映射，不默认为 M2。 |
| C06 | 潜在风险 P2 | E04：installArchive 顺序写 assets→chats→project；多作品 publish 逐项并报告已保存数，重导入会产生副本。提交后接收失败是否误报保存数量、孤立资源/中断恢复待证。 | M；M2 | 单/多项目、缺资源、截断、重复导入、故障注入；保持项目可读和准确回执；仅修可复现问题，不扩张事务系统。 |
| C07 | 待验证 P2 | E03/E04：原生 create/rename 需 hydrated 并 flush；普通复制/删除已有实现。未做 M1 写入型验收。 | S；M2 | 新建/重命名/复制/删除/刷新/跨窗口/资源引用固定 fixture 前后核对，失败不冒称保存。 |
| A01 | 既有保护/风险 P1 | E06：manageInternal 既有 THREAD_BUSY、DELIVERY_PENDING、STALE_OR_INCOMPATIBLE_THREAD、CHAT_CHANGED，任务会话不可直接管理，replace 保留归档；不能绕过。 | M；M3 | 主/Side/Node Talk/归档、运行停止、旧 runId、交付确认、任务会话、登录恢复、重连/宿主中断受控验证；保留原有状态和回执。 |
| A02 | 已有实现待回归 P2 | E06：director-loop-lock.ts 现用 flock 永久 inode，不靠删除 stale 文件；本轮未发现重启失败；本轮不重启。 | S；M3/M6 | 复用既有锁测试及隔离临时目录模拟重启/并发/异常退出；不删除锁 inode、不重做锁。 |
| A03 | 待核风险 P2 | E06/E07：订阅恢复、可停止/交付状态既有；运行观测 9 live canvas、2 tombstone，13 agent rows（10 completed、3 idle），未见 running，不代表其他本机 Agent 无任务。 | S/M；M3 | 验证当前状态、真实错误/401 映射、历史恢复提示、任务不重复提交；只修实证。 |
| T01 | 确认工具缺口 P1 | E05/E07：CLI serve/mcp/plugin，原生 canvas 工具已有 node/ops/media，不含统一 archive 生成检查子命令；WAR-186 实际手写协议。 | S/M；M4（可提前 M2） | 一处共享 schema + encode/decode，CLI help/Skill 与工具真实一致；CLI 离线生成和验包，明确目标项目、写入意图与错误，不启动服务或模型。 |
| T02 | 确认文档风险 P1 | E07/E08：远程操作指南开头新版优先，但历史三服务步骤仍与当前 target 冲突；旧仓库文档和新版 CLI/MCP 不同。 | S；M4 | 当前操作只有一个明确入口；历史规范醒目标为历史/移至历史章节；实际 CLI/MCP 只读能力、projectId 路由、端口、目录和 V4 指南核对。 |
| H01 | 历史遗留，不处理删除 P1 | E07/E08：旧 Gateway 服务已退出，六个现行 server 模块仍直接导入 runtime，工作流测试亦引用。 | S 调研；M4 | 禁用旧服务保持；逐项判断 HTTP 服务、兼容插件、runtime/registry/Hive、工作流资产，不能按目录名整体删除。 |
| U01 | 用户已要求轻量优化 P2 | E03/E06：同一实体内可从现有专业 agent 列表/关系判断，不需要给会话再加标记。 | S/M；M5 | 列表仅小标签/颜色，普通/专业使用同一入口；不引入 Space/新类型/新会话属性；浅深主题与刷新一致。 |
| U02 | 可选 P3 | E08：WAR-169 旧 UI 细节、Qwen Edit scalar/ratio 等历史候选；没有本轮最新复现。 | 按实际复现；M5 | 仅处理实际当前缺陷，避免把历史规划当当前 bug。 |
| N01 | 无需处理 | WAR-184 独立原型/创作专业复盘、WAR-186 360 专项、WAR-174 语义契约、WAR-179 模型路由、GPU 配置和全量商业级架构。 | 不纳入 | 保留任务边界及原证据；必要共享问题仅引用归属任务，不重复建设。 |

M1 不证明所有功能通过；以上风险项与验收计划是候选而非已确认故障。没有运行构建、测试套件、写入型浏览器验收或模型推理。
