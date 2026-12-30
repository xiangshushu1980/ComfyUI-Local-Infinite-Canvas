# 验证与操作

> 这是分类导航，不是文档副本。原文档保留在 `docs/`，避免旧链接与 Agent 引用失效。

- [validation-matrix.md](../validation-matrix.md) — 功能验证状态和证据层级
- [wsl-validation-protocol.md](../wsl-validation-protocol.md) — WSL 检查命令、风险与验收
- [existing-changes.md](../existing-changes.md) — 既存变更边界

读取建议：先打开目标文档，不必一次性加载本类全部文件。历史审查中的提交、环境和测试结论只对其记录的快照有效。

- [XIA-34 四镜头视频评测基准](XIA-34-four-shot-benchmark.md) — 固定输入、目标切点、结果口径与模板

- [XIA-39 单次 H3 四镜头真实生成](XIA-39-first-live-generation.md) — Gateway→ComfyUI 视频产物、抽帧核查及切点误差

- [XIA-40 分段实验首次调度记录](XIA-40-segmented-first-attempt.md) — 四段请求、Gateway watch 热重启导致取消、恢复条件

- [XIA-56 双人对话 Beat/镜头实测](XIA-56-dialogue-beat/README.md) — 8-step v1.1 的四组原始 Prompt/MP4/QC；[Beat-first 经验与交接](../planning/beat-first-directing-research.md)。

- [WAR-164 D0 身份审计基线](WAR-164/D0-identity-audit-20261128.md) — I4c 源码、真实 HTTP/MCP 与 SQLite 只读统计；D2 归档，供 N5 对照。
- [WAR-164 N0 基线冻结与隔离准备](WAR-164/N0-baseline-and-isolation-20261128.md) — 独立工作树、完整补丁、保护清单及环境；服务未启动。
- [WAR-164 N1b 公共身份与整数分配器](WAR-164/N1b-integer-identity-allocator-20261128.md) — 基础实现、17/17 单测及构建，N1c 并发/恢复门待验。
- [WAR-164 N1c 并发及恢复门禁](WAR-164/N1c-concurrency-recovery-20261128.md) — 真实多进程/中断，29/29 回归，离线恢复契约。
- [WAR-164 N2a 整数 Director 核心](WAR-164/N2a-integer-domain-core-20261128.md) — 14表新核心、60/60、实际 Gate，执行接线待 N2b。
- [WAR-164 N2b-2 整数执行底座](WAR-164/N2b-2-integer-execution-core-20261128.md) — CMD/P/T/A、FrozenRequest v2、真实并发/故障、93/93；专业能力待 N2b-3。
- [WAR-164 N2b-3a 整数动态修订与产物来源](WAR-164/N2b-3a-integer-revision-provenance-20261128.md) — typed revision/artifact/candidate、动态来源及152/152；专业授权待 N2b-3b。
- [WAR-164 N2b-3b 整数执行授权](WAR-164/N2b-3b-integer-authorization-20261128.md) — Workflow/Gate/B/Lease/A permit、预算与回执，181/181，实际 GPU 未调用。
- [WAR-164 N2b-3c 整数 Take 与证据](WAR-164/N2b-3c-integer-take-evidence-20261128.md) — 双评价、选片 CAS、BL、修订闭环，198/198；复用历史媒体，未执行 H3。
- [WAR-164 N2c-2a 整数 Workspace 权威](WAR-164/N2c-2a-integer-workspace-authority-20261128.md) — Registry、provisioning、恢复门禁、原子 TAKE/Process，210/210。
- [WAR-164 N2c-2b 共享 Backend 协调](WAR-164/N2c-2b-shared-backend-coordination-20261128.md) — 跨 Story/Workspace 资源、外部身份、跨库故障与恢复，223/223。
- [WAR-164 N2c-2c1 整数 Camera CPU](WAR-164/N2c-2c1-integer-camera-cpu-20261128.md) — S5/S9、原子BL、实际Local Lens与PAN、资源门禁，223/223前置回归及真实CPU分批验证。
- [WAR-164 N2c-2c2 整数离线编译](WAR-164/N2c-2c2-integer-offline-compiler-20261128.md) — 实际 S5/S9 A1/A3、Gate、SEG1/V7、原子恢复，223/223+实际专项1/1，无 H3。

- [WAR-164 N2c-2c3 · Native H3 / Codex 整数执行与恢复](WAR-164/N2c-2c3-integer-native-codex-20261128.md) — 限定 PASS，受控协议与真实跨库故障证据，268/268 回归。
- [WAR-164 P05 本地短 ID 与 Agent 上下文最小接入](WAR-164/P05-local-short-ref-implementation-20261130.md) — IndexedDB N/L 事务编号、Agent 默认短引用、248/248 回归、真实 MCP 与 Agent @ picker 验收；P05 已接入 I4d 工作树，正式服务部署未执行。
