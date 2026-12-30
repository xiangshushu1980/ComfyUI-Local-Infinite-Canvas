# WAR-164 · N2c-2d3 — Runtime 恢复、关闭及活动 legacy 路径退役

2026-11-28；限定 PASS。Eric / DCR kshell；隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067，累计未提交补丁。d2 final patch reverse check 与 7/7 文件 SHA/bytes 已核对。V17/43 表、Registry V2、Backend V1 不改 schema。

## 实施契约

- IntegerDirectorRuntime 单次 exclusive 操作覆盖整个 tick（包括等待期间）、显式 dispatch、reconcile、pollNative、sealUnsent。首次调度前核对所有 ready Story，后续新 Story 或重开会话亦须 reconcile；显式 reconcile 可重查已打开会话。普通 owner 读取并不隐式触发执行。启动入口 d4 应先 await reconcile，再接收请求。
- reconciliation 先由 coordinated store 同步 Backend、恢复本地 durable state，再按原 AttemptIdentity（ST/C/A/executor/requestSha）读取验证 Camera/Offline/Native/Codex sidecar。Native 自动恢复只允许读取 terminal，不访问远程；缺失/异常证据、争议或跨库 ambiguous intent 保持 unresolved，不构造假回执。已证明全局 claimed 的同一 Attempt 仅在现行 Gate/授权/暂停/依赖/冻结 manifest 仍有效时可继续；beginSend 仍作最终权威校验。无自动外部派发。Native 查询既有远程历史仅显式 operator pollNative；不 submit。真实 native 查询未在本轮发起。
- sealUnsent 需要 owner + operator，使用既有不可变专业证明，started/send/turn 存在不得退休；不以超时/文件缺失推断未发送。真实 transport 增加每 Attempt 持久 worker.lock，由 flock --no-fork 交给 worker；Runtime SIGKILL 后实际进程仍持锁，恢复拒绝与原 worker 重叠。缺少 worker.lock 的真实 recovery 拒绝，不回填伪证明。
- stop(operator) 关闭 admission，等待当前执行/恢复操作结束再释放会话及 runtime/workspace 锁；不强杀/不强行释放在途任务，close 在 busy 时拒绝。异常仍按原 durable state 恢复，不自动重发。无强制 stop 超时；若 worker 不退出则 stop 等待，故障终止仍保留未知状态，后续真实 worker 生命周期与服务信号接线在 d4/3 验证。
- 隔离树普通 Agent CLI 在任何非空 CANVAS_DIRECTOR_* 旧环境配置下拒绝启动（在 config 写入前）；server/http 不再导入旧 Director HTTP runtime，server/mcp 退役旧 businessTools 注册。旧 transport 专项 npm script 移除，历史源码/测试保留用于旧冻结树对照，不复活旧 writer。抽取 blob-store.ts（hash、内容寻址、历史 asset key 校验），整数链及复用的专业 helper 不再运行时加载旧 store/schema/resolver。最终 emitted import graph：index 21 modules / integer-runtime 45 modules，legacy writer/schema/resolver 0，非字面动态 import 0。普通 Canvas 字符串身份仍 N3 处理；新的最小整数服务入口 d4，完整 HTTP/MCP/Web N4。历史代码仍在树内，不声称物理删除或正式服务切换。

## 实验与证据

证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2d3/。三个隔离副本 runtime-copy（第一轮）、runtime-copy-final、local-recovery-copy；各自复用 c2 66 文件冻结，复制后仅重绑 fixture root、独立 backend、新 runtime.lock，保留旧证据。clone scripts 与 clone*.json 记录范围。无正式数据迁移。环境 HOME/XDG/TMP 独立，CUDA_VISIBLE_DEVICES 为空、PYTHONDONTWRITEBYTECODE=1。测试从隔离树 infinite-canvas/canvas-agent 运行。

- recovery-first.log：3/3 PASS，32.956s。复查后增加 paused/授权安全 claim preflight 和三类终态恢复补测；最终 recovery-final.log 4/4 PASS，90.320s（shell 90.72s）。
- runtime-copy-final：Native T9/A8 受控 HTTP lost ACK，worker 写 terminal 后注入本地 receipt cut；Runtime restart reconcile 同 A8 发布，transportCalls=1、POST=1、实际GPU=0，媒体 SHA 与历史原件一致；后续重复 reconcile 为空。Codex T10/A9 全局 intent/local claimed 的真实 SQLite ABORT，双权限 sealed-unsent 后 terminal/cancelled，worker=0。T11/A10 backend send 前 SQLite ABORT，global/local claimed；paused 不派发，恢复后同 A10 成功，graceful stop 拒绝新 admission、持锁至受控 callback 完成。T12/A11 实际子进程 Runtime 在 durable send/turn 后 SIGKILL；重开 running→unknown，Backend intent 未释放；同任务及另一新 Codex T13 不能发送，seal 拒绝。保留 A11 unknown 仅为隔离故障证据，不尝试清除。
- local-recovery-copy：实际离线 Compiler T9/A8（固定 A1/A3、SEG 原始来源）、受控 Codex T10/A9、ST2 CPU PAN T11/A10（97帧），分别在真实 SQLite artifact INSERT 注入 ABORT，unknown 且 0 artifact；重新开启 Runtime，校验既有结果 sidecar 后各仅发布一次，原文件 SHA 不变；再次 reconcile 无待恢复项。Codex 受控 callback 仅一次；CPU/编译 worker 未重跑以恢复。未渲染、未生成真实 H3。
- 真实 flock 子进程实验：使用无网络 stand-in executable 测 wrapper；父 Runtime 启动进程被 SIGKILL 后 worker lock 仍阻止 recover，原 worker 退出后才可进入；缺锁时 recover 拒绝。未调用真实 Hive。
- CLI 真实子进程带旧环境配置立即退出，隔离 HOME 无文件写入；最终 emitted graph AST 审计两个入口，旧 writer 0。最终 strict TS 测试文件 typecheck、npm build PASS。npm test 首轮 370 pass/1 gated skip/0 fail；最终 370 pass/2 gated skip/0 fail（372 个测试，75.435s），两个 gated 测试已另在最终专项实际运行通过，不宣称单次 372/372。最终专项与全量日志独立。
- 三副本所有 SQLite quick_check=ok、foreign_key_check 无异常；final-attempt-states.json 明确 A11 unknown/intent（两轮独立副本），非误报全 terminal。原 I4c 源码 4045/4045；前阶段稳定保护文件 610/610，原 I4c 0-byte WAL 仍 absent（此前已有，主库 SHA 不变）。新 environment 0 文件，旧 3000/17373/8190 仍监听，新 3324/17474 无监听。未启动/重启生产服务，未提交/合并/部署，真实 GPU/H3/Codex 推理均 0。

复现（路径均指冻结证据根，重新实验用新的独立副本，不直接复跑已完成 fixture）：
WAR164_RUNTIME_RECOVERY_COPY=<runtime-copy-final 新副本> WAR164_RUNTIME_LOCAL_RECOVERY_COPY=<local-recovery-copy 新副本> WAR164_COMPILER_SOURCE=/home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2c2/test-tmp/compiler-copy/ws/stories/ST1 WAR164_BLOCKING_SOURCE=/home/sean/.local/share/canvas-lab-validation/WAR-159/I4c/story WAR164_MEDIA_FIXTURE=/home/sean/.local/share/canvas-lab-validation/WAR-159/I4c/story/native-h3/4fe1e6e6-1423-4ab3-93a5-3906756423b1/output-00.mp4 npm run test:integer-runtime-recovery。clone-fixture.py、clone-final.py、clone-local.py 指向实际实验副本创建方案。

## 冻结
- N2c-2d3-source.patch SHA256 4fc3ede47522bf7eb0e7a802403adec623049dd4efc664419ed80f103602bdcb；reverse-check PASS。
- source-manifest.json（27 文件）SHA256 d79f2afb7524dfb11a2cb3ec052066b127ef0412a071efa522f13b61bf5d5401。
- recovery-evidence-manifest.json（266 文件、674548137 bytes）SHA256 511a2eaff55ac7788dd48d2770698f7575828fcd84cce35e6098dd2b094cc0b5。
- final-attempt-states.json SHA256 a4d47a75fa6b75d172b855ec2266e0fa775fc5e5fd6fddc6f1af3af809961a47。
- protection-recheck.json SHA256 5e6ccecf3bc104d851b3c0ff8799b03b442592ecd155480bb73ecd92299675da。
- import-graph-final-index.js.json SHA256 60b3c9ebc5daf85a1483044242ccc218d8abb0549769bf4d2dd9d30e565f5897；import-graph-final-director-service-integer-runtime.js.json SHA256 87c2e9f7b6f736f3a77e6d7ff4914a758651d52a42869d4075c8a0ee85520fcc。

## 下一步
N2c-2d4：隔离最小整数 Runtime 服务入口，显式初始化/重开、启动 reconcile、真实端口/健康/鉴权/信号关闭、唯一实例及旧路径拒绝；不恢复旧 string HTTP/MCP，不开启实际外部推理。随后 N2c-3 联合故障回归与冻结；完整 Take/choice/修订及新服务协议仍待后续验收，N3/N4/N5/N6 不变。真实 Hive/模型/App Server、实际 Native poll 及长期故障下 worker 生命周期未证。WAR-159 阻塞保持，生产切换留 N6。
