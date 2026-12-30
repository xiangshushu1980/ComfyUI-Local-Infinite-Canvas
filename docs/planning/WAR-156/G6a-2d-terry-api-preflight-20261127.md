# WAR-156 · G6a-2d Terry 原生接口与实验 Bank 预检（2026-11-27）

## 路线与授权
用户确认仅使用 Terry 已配置好的 Hindsight；Eric 仅 Agent/文档/控制端。G6a-2c-cleanup-terry-only-20261127.md 是当前路线依据（SHA256 3aebd1708560f211054f227e0e458b753f3afb7cb02760872b59cd9c109092b5）。Q1–Q21 与既有冻结资料保留。本轮进入 G6a-2d 仅做只读预检、实验首样本及请求契约确认；未创建 Bank、未 Retain/Recall/Reflect、未调用模型或改变任何生产配置，不部署新服务。

## 实测
Eric 通过原有 ~/.hindsight/coding-agent.json 直连现有 endpoint；client SHA256 ca3a6726233b67621be2f69023cfd4eaed18c1da05fe3c17b76086b259baed61 不变。2026-11-27 00:07 +08:00：health HTTP 200 healthy；openapi 1.1.0 SHA256 035e4d4908012d2c1ce9d77c8ab3d3b4c22a99be61dede4a3b8b4e40b9a4595f，与此前一致。
GET /v1/default/banks 20/20，limit100/offset0；逐 Bank stats 20/20 成功。四候选 war-156-g6-e1-sm-20261126、war-156-g6-e2-sm-20261126、war-156-g6-e2-cl-20261126、war-156-g6-e2-un-20261126 均 GET stats 404，尚未创建。名称在实际创建前再检查，不复用旧实验 Bank。
全库 stats 汇总 pending_operations=3（仅 Canvas Lab），pending_consolidation=1（既有 hindsight-codex-smoke-20261121-chatgpt-direct），failed_operations=307（4 Bank 历史状态，不是当前执行失败数量）。Canvas Lab 的 3 条 pending leaf 都是 refresh_mental_model，retry_count=0、next_retry_at=2026-11-28 08:07:13/14 UTC（+08:00 16:07:13/14），不是当前可领取任务。System Monitor pending=0/consolidation=0/failed=0。不能保证全局无在途调用、后续无新工作或模型额度充足。原有队列/重试/页面均不干预。生产两项目配置均 concise、enable_observations=true、enable_auto_consolidation=true、store_document_text=true、retain_chunk_size=3000、recall_max_tokens=2048；已知 retain_strategies 等字段存在，不把两 Bank 的实际 Mission 当成相同，试验 Bank 生效配置须读回。/metrics 可用 LLM calls、input/output/thoughts/cached tokens、operation counters；全局共享计数不能精确归因到试验，优先操作 ID/独立响应及有条件增量。
服务级隔离不再追求；专用 Bank 为逻辑隔离，不能保证访问权限、资源或额度隔离。仅控制器直连明确 Bank API，不新增服务/代理或修改 Hook。实际测试 Agent 的联网工具边界和严格 E2 对照未验，之后无法控制则降级，不阻塞 E1 受控单文档生命周期实验。

## G6b 首轮最小实验
固定目标 Bank war-156-g6-e1-sm-20261126；首轮仅此一 Bank，其他三个 E2 Bank 留待实际需要。输入来自 /home/sean/projects/project-docs-cli-candidates/war-156-g6a-20261126/corpus/{before,after}/system-monitor-shushu/docs/knowledge/hindsight/provider-evaluation.md。实际读取并复核 manifest：before 2909 bytes SHA256 cf3e3d2358bb5dbc769e3ee9a2401a8f8829713ff7bdd8e9d53c763925df1edd；after 3558 bytes SHA256 cdf2d3c26f327dfffade490c84ae40f33d44864ae0f22d8e8fcdac48a433d20f；均匹配。文档候选 ID pdocs:docs/knowledge/hindsight/provider-evaluation.md，仅该样本使用。
API live schema：PUT /v1/default/banks/{bank_id} CreateBankRequest（retain_extraction_mode/mission/retain_mission/observations_mission/enable_observations 等）；POST /memories RetainRequest.items/async/operation_id；MemoryItem content/document_id/metadata（string map）/tags/strategy/update_mode（replace/append）。operation_id 是客户端 UUID，异步同 ID 重提交返回原 operation，不产生新工作，不同操作冲突 409；同步忽略。Replace 默认删旧数据重新处理，不能假设派生知识立即收敛。GET /operations 支持 status/type/limit/offset/exclude_parents；GET /operations/{operation_id}、/documents/{document_id} 可核查提交结果。
授权后：1) 重新检查 endpoint/health/队列及精确目标 ID 404；仅对明确 allowlist 中的 E1 Bank PUT 创建，读回配置/空状态；按真实文档策略复用必要生产策略参数而非复制数据库或原有记忆。2) 首次 before 异步 Retain，显式 document_id、operation_id（按 Bank+doc+version+操作类型生成稳定 UUID）、metadata source_path/source_sha/version，tag scope；同 ID replace。核对 operation 状态、正文 SHA、事实来源，必要 Recall/Reflect/Pages，不能把 ACK 当完成。3) 重复相同 SHA 正常跳过；原生同 ID 重放测试仅在已有请求成功/明确可安全重放时进行。4) after Replace 及历史证据、派生收敛按前设计分阶段验证，不一次性大批量提交。
预算建议维持原有 Terry 模型（Luna/BGE-M3/SiliconFlow）和配置，不重新选型；先只启动一次首次 Retain，完成检查再决定下一批，不自动重试或切换 Provider，后续两次主动 Retain、4 Recall、2 Reflect 是原候选上限而非后台模型硬额度；遇队列/额度异常停止新请求。实际 Bank 创建和推理需按用户明确授权；不得写生产项目 Bank。固定 E2 状态、严格因果对照等仍待验证，G6b 不等待额外基础设施建设。

## 结论
G6a-2d 只读预检 PASS，具备进入 G6b 最小实验的接口与样本条件（不代表已经通过生命周期实验）。下一步 G6b-1：用户授权在 Terry 创建唯一 E1 专用测试 Bank 并首次摄取冻结 before，按上述范围执行。现有服务及所有生产 Bank 未变更，无新模型调用。本报告保存于原 WAR-156 任务目录，未 Git 提交或异机备份。
