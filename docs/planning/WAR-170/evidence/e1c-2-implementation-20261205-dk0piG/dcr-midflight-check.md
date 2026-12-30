# DCR 独立中途核查（非最终验收）
2026-12-05 01:48 +08:00；Luna 仍持有开发工作树，本次只读源码并运行临时 fixture 测试，不并发编辑。
dcr-runtime-check.log：两项 runtime fixture 失败，script receipt mismatch。
源码定位：persistScriptCandidateInTransaction 的 SELECT a.id,a.result_sha,a.state,... 尚未选择 a.request_sha，但下方新增 receipt.requestSha!==attempt.request_sha / delivery.requestSha!==attempt.request_sha 检查。需在最终代码复核时确认 SELECT 补齐并重跑；现象不是历史数据兼容问题。此为中途快照，可能由正在运行的编码任务自行修复，不代表最终结论。
用户已放宽历史实验数据要求，见 ../../e1c-execution-priority-20261205.md；不为旧数据再增加工程成本。
