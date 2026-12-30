# WAR-169 P5e-CS5a-3 · 原生宿主真实执行装配与实例回执 verifier
日期 2026-12-03；候选工作树 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202。
基线 0d5bfc1b640aa5cee2c7dae8ebae414a3729fd81；实施 20e00ec42c82966e5d0b51ee4dcfcf0722896db2。工程准备限定 PASS；未真实启动执行 owner、未取得新 CPU 回执、未获取租约或执行模型。
## 实现
- real-local-workflows.ts 复用原 Hive provider、catalog、local executor；明确 CLI --local-workflow-config 文件与 --data-dir 同工作区，固定 127.0.0.1:8188 / Hive 原配置 / 用户级原 gateway-hive-execution journal；不接受任意 endpoint/journal override/enable flag。配置只有 version/workspace/workflowDirectory/sourceDirectory/instance/receiptRunId，后者 null 为准备态。无当前有效 proof 的 CLI 在创建 workspace/持锁/启动服务前拒绝。正常无参数线上路径保持原行为；显式本地测试不复用已有 workspace 服务、不改全局 canvas-mcp.json URL。该选择为隔离试验，正式 MCP 指针切换另行确认。
- 静态指纹来自 P5b-3b4 的真实 CPU 验收8源文件 SHA；核对 listener 所属 systemd invocation 与 PID（复用 provider）、实际 cwd、CUDA_VISIBLE_DEVICES 4090 UUID、0.46.2 /system_stats。不会打印进程环境。静态检查不代表真实回执验证。实际 host verifier 还要求当前 instance 下同一 journal 的成功 released CPU-only proof（单次 PrimitiveString→SaveText，精确 token/prefix，预分配 promptId/client/nonce、request/accepted graph hash v3、live history hash、terminal status、releaseRequested 和 lease lookup 不存在），不继承旧实例或单纯 boolean。proof history 缺失/改变或源码/实例改变均拒绝新提交；恢复仍依据原 gate/journal；不额外设计容灾系统。
- catalog executionAvailable / prepare admission 检查生产 verifier，复用 gate acquire 前和 submit 前原检查；现有注入式 mock 不变。默认禁止 scoped cancel/free。真实 legacy Gateway 仍 active，PID412、cwd 正式 /home/sean/projects/canvas-lab/comfyui-gateway，HEAD d6b6731，未启用 Hive flags，源码实际 createComfyClient 没有 gate；因此 real verifier 还要求旧 systemd user unit ActiveState=inactive。不能只依赖 flock 约束未接门的旧进程；本轮仅检查、不停服务。后续执行期间需保持旧提交入口关闭（不会自动阻止人工重启旧服务），不得并发旧 Gateway/其他未协同客户端。
## 验证
- 实际 DCR kshell Eric 在线，HEAD 与报告 SHA 一致。readonly-preflight：instance http://127.0.0.1:8188|e9a68ccb2f7a4f5fbbea2c6ba7105e29|436，8源哈希/进程 cwd/4090 均通过，sameJournal=true，receiptRunId=null，admission=false，cancel=false，free=false，sameInstance=true。prepared-config.json 仅准备态，未填写任何虚假授权回执。CLI实际 dev.ts 启动命令使用准备态配置，exit1且 workspace 不存在，未启动执行服务、未获取共享生产锁或修改全局配置。
- verifier 2/2 PASS：合成回执合法结构、错误实例/ID/reconcile/缺释放/多个attempt/外来client/nonce/错误输出/错误终态/额外模型节点拒绝，重算hash也不能替代固定CPU图；配置绑定 workspace、拒绝任意 endpoint/journal/enable/无效receipt路径。合成测试不是真实证明。server+plugin 15 PASS/17 opt-in skip（10.956s），旧 Hive recovery 18/18 PASS（0.770s，含 SIGKILL/共享flock模拟恢复）；CLI bundle PASS（最后新增 legacy inactive 检查前），最终 verifier2/2 与 server tsc检查（原TS2769 models.ts:150）通过预期，无新增类型错误。git diff --check PASS。没有修改 Workbench 或插件 UI，不重跑前序浏览器专项。
- closing read-only：队列0/0、leases0、journal1历史/0 unresolved；legacyGatewayInactive=false。时间点观测，非后续资源授权。正式服务仍运行，代码仅候选提交。既有 untracked plugin node_modules 保留。
## 下一步：CS5b-0 实际 CPU 回执与隔离宿主启用（待用户授权）
允许范围：核实正式旧 Gateway 无活动任务，用户授权后临时停止该 service；不改开机自启/正式配置/画布/ComfyUI或Hive服务。重取当前 instance、8源指纹、设备、资源、队列与原 journal 状态；同一 flock 的单一 CPU smoke runner，显式仅限本次批准的固定图与实例。先使用上一轮 P5b-3b4 已验证的 source-only bootstrap verifier（不能用它启动普通生成 host；本次用户授权是单次 CPU smoke 的前提），复用原 gate/client/provider。预先产生 runId、gate uuid 固定该runId；graph恰好两节点：PrimitiveString.value='WAR-169 CS5 CPU receipt '+runId；SaveText.text=['1',0]、filename_prefix='WAR169-CS5-'+runId+'/receipt'、format='txt'。一次真实 GPU资源租约（占用gpu:0的资源协调权，不执行GPU模型）、一次CPU prompt，核对文件文本、ack/history/graph hashes/nonce/release读回、原journal released；失败保留原记录、禁止盲重试/强制释放。验证成功后才把真实 runId 与实际 instance 写入隔离配置并回读，verifyCpuReceipt 实际验证。可先用隔离 host 启动验真实 catalog/执行权，无生成；结束关闭隔离 host，只有释放和状态无疑问才恢复原 Gateway，保留原开机状态。若用户希望直接继续真实模型，另授权并保持独占，不在本轮自行扩展。若旧服务活动、其他任务、实例/指纹变化、回执不完整则停止。下一步之后才进行 Qwen/H3 一次真实代表生成、人工验收、正式切换和退役。
## 证据
目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-CS5a-3-real-host-20261203
- prepared-config.json SHA256 e0bc5706d665d307daa90373990921af56f660da00f319dce2a3e901ba4e441b
- readonly-preflight.json SHA256 f65c5a19c5c249abb0f40acf74e9ac3b921699fd073604f3994bba38aff7dd78
- verifier-tests.log SHA256 ce12180145f6eb56e1bb9d6a0d6b93cc0373bda8e7b87067aab5737eaec29836
- verifier-final.log SHA256 6cbae46dbc3fe7ed437c36978227ff98235d7d98141715ebeb75617e9e2550c4
- cli-deny.log SHA256 bd4594f1bb307e98f17ded857a095a58eeb3ef8dff67c09807b94e8ff8e87345
- server-final.log SHA256 ec3cd824b7dbcc971ac7ab82cef26a504cd12fc0057caf402b81893079b37be1
- hive-recovery.log SHA256 824c67b38039073e7b086eca6cd4bedc3526ea9a43004e9c9f2def335a4326a6
- server-tsc.log SHA256 d0e83f770006b290dc69eb3eb0a08831f0aa118d66fa16766165239293e534b1
- server-tsc-final.log SHA256 d0e83f770006b290dc69eb3eb0a08831f0aa118d66fa16766165239293e534b1
- bundle.log SHA256 5f93732d43e680447a41472ba18e253247334987ab18e58cbb5bee4d7832c6e2
- legacy-gateway-check.json SHA256 d6b3340901ff9a7631d8d14391cdbe47183da8a0b073d838535aec06c5c1ddc4
- closing-readonly.json SHA256 e3c71ce6ba7fc6eb7af341861fbbc9aad2cd85d7b80ceb67414b99bad11a077b
