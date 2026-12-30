# WAR-164 · P05 当前进度与接续检查点（2026-11-28）

状态：In Progress。当前停靠点 N2c-2c3 scoped PASS；下一步 N2c-2d。不是整体 Ready、未合并/部署/切换。本文为接续导航，不替代阶段权威设计与原始验证报告。

## 1. 目标及边界

P05 统一普通 Canvas 与 Director 的业务身份：Workspace 内按类型独立递增正32位整数、直接短引用、强类型及归属检查；去除 UUID/NanoID 业务身份与映射、冗余 Request ID（复用一对一 Attempt）；保留完整 SHA256、CAS、幂等、冻结数据、来源链、授权、外部原生身份以及有独立职责的运行身份。用户已确认 D1 Q1–Q17。旧实验数据不迁移、不删除、不伪造历史；从新数据重建，可复用素材并标明来源。个人本地工具原则、单协调器、现有 SQLite/IndexedDB 机制，不新增独立服务或永久兼容层。

关联：WAR-162 Done，旧短号映射方案被替代；WAR-159 I4c 用户验收 PASS，I4d 暂停，WAR-164 blocks WAR-159，待 N6 用户确认交接后解除。真实 H3 Take 已有历史数据，不重复生成。

## 2. 阶段状态与权威入口

| 阶段 | 状态 | 结果 / 入口 |
|---|---|---|
| D0–D2 | 完成 | 只读审计、17项设计确认、实施顺序与验收门；[D2](D2-integer-identity-contract-and-plan-20261128.md)、[D0](../../validation/WAR-164/D0-identity-audit-20261128.md) |
| N0 | PASS | 独立工作树与新环境、4045路径及275保护项基线；[N0](../../validation/WAR-164/N0-baseline-and-isolation-20261128.md) |
| N1a–c | PASS | [类型契约](N1a-identity-type-contract-20261128.md)、29类共享整数、SQLite分配、严格解析；实际8进程/320事务/1600 ID、故障和可信高水位；[N1c](../../validation/WAR-164/N1c-concurrency-recovery-20261128.md) |
| N2a | PASS | typed FK、Scene/Version/Shot、独立V、Plan/Gate、CAS；[N2a](../../validation/WAR-164/N2a-integer-domain-core-20261128.md) |
| N2b-1/2 | PASS | [执行契约](N2b-1-execution-identity-contract-20261128.md)、P/T/A/CMD、一对一 frozen request、receipt/intent/unknown；[N2b-2](../../validation/WAR-164/N2b-2-integer-execution-core-20261128.md) |
| N2b-3a/b/c | PASS（限定） | [修订与来源](../../validation/WAR-164/N2b-3a-integer-revision-provenance-20261128.md)、[授权](../../validation/WAR-164/N2b-3b-integer-authorization-20261128.md)、[Take与BL证据](../../validation/WAR-164/N2b-3c-integer-take-evidence-20261128.md)，受控链验证 |
| N2c-1 | 设计完成 | [Runtime接线契约](N2c-1-runtime-integration-contract-20261128.md) |
| N2c-2a | PASS | V17/43表、registry/ST/C、provision、writer、恢复门、原子TAKE/P/T/CMD；[N2c-2a](../../validation/WAR-164/N2c-2a-integer-workspace-authority-20261128.md) |
| N2c-2b | PASS（限定） | 跨故事/Workspace共享Backend、全局资源及外部身份，实际进程崩溃与竞争；[N2c-2b](../../validation/WAR-164/N2c-2b-shared-backend-coordination-20261128.md) |
| N2c-2c1 | PASS（限定） | 真实 Blender5.3 CPU 双镜、BL2、S9 lens48→44、PAN；[N2c-2c1](../../validation/WAR-164/N2c-2c1-integer-camera-cpu-20261128.md) |
| N2c-2c2 | PASS（限定） | 真实离线 compiler，SC1/V4、S5/V2/A1、S9/V5/A3、T5/A7→SEG1/V7；[N2c-2c2](../../validation/WAR-164/N2c-2c2-integer-offline-compiler-20261128.md) |
| N2c-2c3 | PASS（限定） | Native/Codex integer adapter、sidecar、受控HTTP/RPC、外部回执和可信未发送；[N2c-2c3](../../validation/WAR-164/N2c-2c3-integer-native-codex-20261128.md) |
| N2c-2d | 下一步 | 正式 Runtime 唯一权威与调度接线 |
| N2c-3 | 待做 | 联合故障回归/结构审计/冻结；完成后才收口N2 |
| N3 | 待做 | 普通 Canvas 整数ID、布局、资产、IndexedDB、多窗口、创建/复制/断线 |
| N4 | 待做 | API/MCP/UI/Agent短引用、直接查询和专业操作；默认创作上下文、按需技术信息 |
| N5 | 待做 | 重建《等一下》新数据闭环、同等场景前后对照、用户验收 |
| N6 | 待做 | 独立复核、回滚/交接、用户批准切换、解除WAR-159阻塞 |

## 3. 最新可复用证据与未证边界

- SEG1/V7 SHA 4e6f59725bf905ae7f2bdcbb4ee639427e7192aafa1d240bda1e59b571e7749a，冻结专业离线结果，8s/192帧/24fps/1024x576/audio。不得重编或生成来重复已有验收。
- Native T9/A8→TAKE1/V8：受控HTTP丢ACK后同A恢复；历史MP4 SHA 36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb，CPU技术PASS，simulated=true、selectable=false。五类loopback（含错误图、缺历史、坏上传/媒体），主成功仅1 POST。
- Codex T10/A9→SEG2/V10：受控原生RPC，完成回执和写入故障恢复，非专业文本probe，executionEnabled=false。T11/A10可信未发送取消；T12/A11故意unknown，Backend intent冻结，不可将此实验副本当作干净checkpoint；T13/A12 Native跨库切断、未发退休。B1/B2各used1/max1。实际GPU、H3、Hive、Codex推理均0。
- 268/268累计回归、专项4/4+1/1、旧native9/9、TS/build PASS；各批有重叠，不相加为唯一用例数。401/401保护文件和原I4c4045/4045一致（上一轮实测）。
- 性能：原专业证据重复读取约61–74GB，首轮未新增Attempt即中止；单次同步操作的证据字节/哈希复用及Blob发布顺序整改，保留跨操作重验、Gate及动态争议，不跨await；A8后续恢复未重发。原失败和修复日志保留。尚无同一完整路径性能对比。
- 未证：实际Hive CLI、真实Codex app-server/推理、Native实际worker recovery、统一正式Runtime、普通Canvas/HTTP/MCP/Web、真实新数据闭环及最终上下文压缩。可信未发只覆盖排他派发前边界，已dispatch且无可信终态仍Unknown；无可信独立高水位的同根整体回滚不可自动识别。D0旧HTTP snapshot16578B/UUID93次/SHA35次、MCP inspect3010B/canvas state5977B，仅字节基线，不代表token；N5实测对照。

## 4. 接续基线（2026-11-28本次只读复核）

- Eric / DCR kshell（kshell@live.cn），设备在线；每次按实时账号/设备检查，普通任务当前ChatGPT直接执行。
- 主仓库 /home/sean/projects/canvas-lab，实施隔离树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128；HEAD 1af62f7281e4db99d7d4e225de80d911a5289067。累计未提交补丁，不能只从HEAD重建；按N0至N2c-2c3顺序及各阶段冻结清单复原。
- 证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/；最新 N2c-2c3/。
  - N2c-2c3-source.patch SHA 4abb097e2dcf3df5e458f157367422c5cf36121f0289337b7265d6e55aa31a1f，reverse check PASS。
  - source-manifest.json SHA 5e553781e58f21d78027a9c2c97d4af9019541b58afdafdc6593fe20056a18a0，20/20最新变更文件现场重验一致。
  - external-evidence-manifest.json SHA d06441e56d1362d87009d3cf5dd0b446b142371736eecd1dac664e264254f1f9，111文件，195683277 bytes。
  - protection-recheck.json SHA 48ec078c47cb04ed8c0c59379389b9b22a4f84d1e650aef1a5fa916f1f367912。
  - 最新验收报告 SHA dcfbb0aaf85aea8639f3345d6275d4991491cec8cff4156f07d03b71c7748377。详细测试结果、失败日志及参数见报告，不重复正文。
- 正式新环境 /home/sean/.local/share/canvas-lab-validation/WAR-164/environment/；候选3324/17474本次未监听，旧3000/17373/8190及I4c3317/17467仍监听。未启动/重启服务；本次仅确认端口监听，不宣称新健康检查。此前新环境空，开始接线时重查。
- 原树 /home/sean/projects/canvas-lab-worktrees/war-159-i4b1b-20261127，保护原故事、R2/R3、I4c媒体、已冻结实验。原始证据不覆盖；同namespace root重绑仅为隔离实验副本，不是正式迁移/恢复方案。

## 5. N2c-2d 接续任务与停止门

先核对Linear WAR-164/WAR-159、最新版linear-task-collab/project-docs Skill；涉及服务/API前读 docs/agent/canvas-agent-remote-control.md。先读D2、N2c-1与N2c-2c3报告，按需查看前置阶段，不重复整轮已完成试验。

实施唯一整数Runtime facade及调度器：ready registry绑定ST/C、Workspace/Backend协调、Camera/Compiler/Native/Codex capability与typed专业动作、持久sidecar和恢复、关闭/异常处理；复用原纯算法/媒体/校验逻辑；切断旧活动字符串authority与legacy writer旁路，不建string↔int永久兼容层。用隔离typed harness/最小启动入口与受控协议验收；完整HTTP/MCP/Web/Agent DTO和交互留N4。不要将N2c-2d误写为生产部署。

下一步建议（尚未执行）：N2c-3联合Plan→camera→offline compile→controlled Take→review/choice→修订→恢复，验证真实进程断点、共享资源、动态争议、权限和唯一import graph，然后N3–N6。若需新分包，以当前权威契约的验收门为准。

本次仅总结、归档与更新Linear导航；未修改生产或实验源码/数据、未运行新的推理/生成/正式服务、未执行N2c-2d。正式切换与任何真实GPU/H3/Codex推理仍需遵守原授权规则。
