# WAR-170 E1c-2 · ChatGPT 直接执行接续
2026-12-05 用户质疑为何启动 Eric Agent 编码，明确偏好 ChatGPT 直接执行，Luna 能力一般。恢复默认模式 A：ChatGPT → DCR → Eric；不再将常规 E1c 编码交给 Luna。复杂独立审核按需单独决定，不重复审核冻结方案。
原 Luna 任务 01:37:22–01:52:20 +08:00，用户反馈后对准确 PID 516545（父 PID 516534，cwd 为目标工作树）发 SIGINT，已确认两进程退出，EXIT=1（主动中断，不代表成功）。未影响其他进程。原始未提交 diff 保存在 evidence/e1c-2-implementation-20261205-dk0piG/luna-interrupted.patch，SHA256 eb85576ce9d83943161b7a4df98458782fad165e5d465df0f77abb86a61c4dc6；现有改动保留。
ChatGPT 已直接修复 store.ts persistScriptCandidateInTransaction 缺 a.request_sha 查询字段问题。重新运行临时 fixture 两项：WAR170 E1 controlled Script Process、E1c migration，2/2 PASS（1.063s）。证据 chat-runtime-fix.log。尚未通过完整 E1c-2：原生 ToolLoop、自然语言、专业提交及确定性回执、交互修订、完整回归待逐项复核。无部署、真实模型、GPU、真实作品修改。基线 HEAD a1c71326a367d52080b6948cc8939875115a22fb，当前工作树有未提交 E1c-2 修改。

## 接续结果
E1c-2/3 限定自动化通过，已部署 E1c-4 验收版，代码 4319e0a。详情见 e1c-2-3-checkpoint-20261205.md；E2 未启动。
