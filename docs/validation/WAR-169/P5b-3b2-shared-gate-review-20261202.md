# WAR-169 P5b-3b2 共享门复核与安全接续（2026-12-02）

## 结论

- **隔离自动化与静态复核限定通过；真实资源共享门整体未验，不进入 P5c。** 方案 A 保持：Gateway 走既有 Hive 租约仲裁，Native H3 既有路径不改。不申请真实租约、不执行真实模型/GPU、不启动候选生产服务、不正式切换。
- 接续基线：305a633de880cb76efd3c4bf098257aad79c19ed；候选：cdf28d608b2846b71324bcd12446c55527c7137d（仅独立仓库提交）。原 P5b-3b1 权威报告 SHA256 f7dc90e9f5d2388e440e4076e356a1a2a2a8a3cce54581487e53e5b5a9f4f490。
- 独立 Eric Codex Sol Medium 只读审阅一轮完成，发现 6 类缺口；首次 stdin 等待未完成，已停止，保留日志。独立审阅基于整改前源码，整改后由主执行者及隔离自动化验证，不宣称第二次独立审阅。

## 整改

- 终态证明绑定原 instance、clientId、规范化 graph SHA 和 promptId；纯 diagnostics 查询不改变执行账本。租约在实例检查之后及发送前重验，过期拒绝。
- 未知 acquire/submit/release 提供显式严格对账；仅确证唯一所属租约、精确历史终态或已记录 release 意图与租约缺失等充分证据才释放，不重放 prompt；错误、歧义、实例变化及过期保持拒绝。
- 取消意图持久化，未知回执不自动重发；待确认的真实 scoped cancel 默认禁用。真实 /free 是异步标志而非完成凭证，默认禁用；测试 fake 可证明完成。
- standalone 明确命令行 opt-in，固定本机 Hive 后端及稳定账本路径；内核 flock 防止独立服务和对账同时运行。当前未启用。默认拒绝未经独立授权的共享服务重启、安装、目录改写和自动桥接写入；遗留隔离测试仅通过进程内显式 fixture 许可运行，不提供 HTTP/env 绕过。
- 未改变 Director 或正式 Gateway。保留原 CRLF 格式，diff whitespace 按 cr-at-eol 检查通过。

## 验收证据

- gate-r2.log：48/48 通过；包含新 9 项，严格终态匹配、诊断只读、未知 acquire/submit/DELETE、租约过期、free 串行化、固定启动配置、flock 及运维拒绝。
- 首轮扩展 39/40：H3 refresh `video-h3-ref2va must be available before refresh` 失败；同隔离环境的 305a633 基线复现完全相同断言，非本轮新增回归。旧资源目录/PE alias 待核仍未关闭。
- mapping-r1.log：12 正向用例/13 mock prompt/13 上传。五组浏览器专项 execution、free、lifecycle、ownership、special 全部 exit 0；相应 2/3/5/2/9 mock prompt。全部基于隔离 loopback fixture，生产端点不可达。取消 mock history 增补真实结构字段，原断言保留。
- journal-summary.txt：六组累计 33 份账本均 released。包括 34 个 mock prompt，不代表真实 GPU 执行。视频兼容转码在 fixture 中因 ffprobe ENOENT 跳过，不宣称真实转码已验。
- source-original-check.log 与 source-isolation-check.log：各 1655/1655 SHA 校验通过。正式 HEAD d6b6731e44b21260885160bd9e6825a7ed274143，I4e 0d05520c44bd6c2547fa4a77cf081cce8c1f2b37；三正式服务 active，PID 432/430/431 及启动时间未改变。
- 证据目录：/home/sean/projects/canvas-lab-worktrees/war-169-gateway-maintenance-20261202/evidence/P5b-3b2
- evidence.sha256：718048d198fd5113d28eba46bb3a29b9a68241b7c7227165c90f1915e0bb320d

## 后续停靠与约束

1. P5b-3b2 后续需解决真实资源共享能力验证前的剩余实质问题：进程崩溃且任务仍执行时，如何在不续造租约的前提下维持/接管原有效租约；当前对账仅终态可确证并释放，不是完整运行中接管。必须以 fake/loopback 演练后再次独立审阅。禁止用过期 TTL、队列空或 HTTP 200 替代执行终态。
2. 真实 ComfyUI scoped cancel 的原子性、graph SHA 对节点重写的契约、真实 instance/租约/端口身份需要实证。真实 scoped cancel 和 free 目前 fail-closed；不以 mock 结果签生产门。真实租约/模型/GPU 另行授权；正式切换另行授权。
3. H3 既存资源可用性异常及旧目录/PE alias、payload 许可/缺件继续核实。P5b-3 整体通过才进入 P5c；保留 I4e 和方案 A。不逐步要求用户确认，仅在授权、重要技术决策、人工验收或上下文边界停靠。
