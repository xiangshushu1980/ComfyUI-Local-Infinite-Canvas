# WAR-164 · N2c-2c3 — Native H3 / Codex 整数执行身份与恢复

日期：2026-11-28。结论：限定范围 PASS。正式 Runtime 接线、生产真实外部执行及联合回归不在本轮验收范围。

## 基线、范围与隔离
- Eric；worktree /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128；基础 HEAD 1af62f7281e4db99d7d4e225de80d911a5289067。当前为累计未提交补丁。
- N2c-2c2 源补丁 reverse-check、6 文件及66证据文件核验通过。复用 SC1/V4、S5/V2/A1、S9/V5/A3、T5/A7、SEG1/V7。SEG1/V7 SHA 4e6f59725bf905ae7f2bdcbb4ee639427e7192aafa1d240bda1e59b571e7749a；192 frames、24fps、1024x576、8s、audio=true、seed34001。冻结 Gate/manifest/graph 不改写。原编译证据目录仅只读，显式 handoffRoot；实验副本四个 DB root metadata 独立重绑并恢复保护触发器，不是生产恢复或迁移方式。相同 namespace 不进入共享生产 Backend。
- 全部 Native 外部请求为 ephemeral localhost HTTP controlled Loopback；Codex 用现有客户端严格 RPC 逻辑与受控响应、无 app-server 子进程；历史视频作为已存在字节，不生成 H3。不调用真实 GPU、Hive、H3 或 Codex 推理。未启动或替换任何正式服务。

## 实现
- IntegerExternalStore 继承 IntegerCompilerStore，受信任 adapter readiness 门控。ST/T/A 与 backend namespace 构造 correlation；opaque Comfy prompt ID、Codex thread/turn 维持原生。Native 独立 batch/lease/permit，exact SEG1/V7、当前 SC/V、前置 compiler A7/T5、结果 SHA、冻结 graph 与参数校验；禁止普通回执绕过专业 adapter。
- integer_native_h3.py 复用 native_h3.py upload、queue、history、collect；新 numeric context reader、clientId/uploadToken。real 路径固定 runner、worker/helper SHA、Hive CLI、owner、资源及 transport；controlled 模式必须模拟配置和注入 transport。真实 worker 未启动。worker SHA dbc1317ffed042acdcc757ce8d5c8f7ea2f2b4d2b79e19a049e441c20c10d33f；legacy f094017949769036bd0d489f77fa89cad6c02a800ce4209d62ebfb00ffe08e06。
- Native immutable sidecar context/dispatch/send/history/terminal，持久 fsync，按 exact client+graph+prompt id 复核终态，实际媒体 metadata/SHA；丢 ACK 只查不重发，upload 字节错误不提交，非唯一历史/错误图/坏媒体不发布。Native prompt ID 当前在验证终态后绑定 ledger；运行中已知 prompt 保留 worker sidecar，资源仍冻结；尚未单独验证 Node 真实 recover worker 调用。
- Codex context/send/turn/result exact identity、frozen inputs、prompt SHA；原生严格 RPC onTurn，只有对应 RPC ACK 才绑定 turn，早到/过期通知不独立绑定。文本 probe 明确 professional=false、executionEnabled=false、controlled=true，不能作为正式生成 manifest。回执恢复不重新发起 turn。
- 跨库 intent：context 先持久化，global/local fence 后以互斥 started marker 开始 dispatch；可信 prelaunch unsent seal 仅在确切 context、global intent、local claimed/intent/unknown、没有任何 external identity/receipt/dispute、且没有 started/send/turn/result/terminal 等条件下，由 user+resource 双权威提交。sealed-unsent 与 started 互斥，证据 SHA 写入 Backend verified-unsent-retirement event；随后本地取消、释放资源阻塞，不退还不释放 permit 的预算。不是仅凭缺文件推断；已开始 dispatch 即使 POST 未确认亦保守冻结，尚不提供通用 post-dispatch 未发送证明。
- 新增同步操作内 evidence read scope：>=1MiB 文件、总上限512MiB，canonical path/O_NOFOLLOW、dev/ino/mode/nlink/size/mtimeNs/ctimeNs 检查，读取前后/复用/结束重核；真实字节哈希，单操作内复用，禁止跨 await 或事务缓存；不缓存 Gate、争议、适用性。可信内部只读 snapshot，不宣称防任意特权写入或整体回滚。Blob 发布先清理 stage hardlink 再校验正式 blob，fsync directory；保留 ENOENT 语义。
- 新增 10 文件、修改10文件；V17 schema 不变。package scripts test:integer-external / test:integer-native-fence。

## 实际执行证据
- 第一轮专业证据反复读取约61–74GB，4m06 左右在新 Attempt/worker 前主动停止；保留 external-copy-slow-aborted、external-first.log、slow-baseline-stop.json。优化后约35s 到达真实 loopback；首轮恢复因新缓存观测 stage hardlink unlink 元数据变化而拒绝发布，A8 留 unknown。修复发布顺序后以同一 A8 sidecar 恢复，不重新提交。首次优化旧回归有1项 ENOENT 语义失败，修复后完整回归通过。分阶段验收，不冒称一次无故障运行。
- T9/A8/B1，controlled lease：A8 HTTP loopback 端口45236，lost ACK 测试1 POST、3 upload、1 heartbeat；精确历史恢复。四个独立反例：无历史1 POST无终态；foreign graph 1 POST无终态；bad upload 0 POST；bad media 1 POST无终态。全部为受控服务。实际历史媒体源 WAR-159/I4c/story/native-h3/4fe1e6e6-1423-4ab3-93a5-3906756423b1/output-00.mp4；1454132 bytes，SHA 36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb。切断本地回执、恢复同一 A8、duplicate 幂等，terminal pid tamper 拒绝后恢复原 bytes。TAKE1/V8，simulated=true、applicable=true、selectable=false；CMD22 technical review 真实 ffprobe/ffmpeg PASS，H264/AAC、1024x576、24fps、192frames、8s，无 issues。B1 max1 used1。未导演评价/选择。
- T10/A9，受控 Codex RPC loopback-thread:loopback-turn-1；早到完成通知在匹配 ACK 后处理，stale ignored；实际 SQLite artifact INSERT ABORT 后重开恢复同一 result，duplicate 幂等，SEG2/V10 文本 probe SHA e72a77fe6d1387895a9e6ed39f1990c0d63de5978264ab004a8acee5107f89fc。V9 rollback 空洞不复用。T11/A10 prelaunch seal cancelled；T12/A11 丢 RPC ACK，unknown、Backend intent、无 external ID/成果、拒绝 seal、禁止 retry。共2个受控 turn/start，实际 Codex inference 0。A11 故意未结算，仅隔离实验，不具备可清理 checkpoint 的条件。
- 独立实际跨库切断：war164-external-fence-4RsFPM，A1，SQLite ABORT 后本地 claimed / Backend intent；双权威 seal，workerCalls=0。request SHA 3684adba0de7ee796462deb35fc0fb20da4d89478efded3c55cca4c91727f441；proof SHA b083dd878e6a6a488ae3ccad5339123071363ebfac37a71305bdd05cae7ab902。
- Native T13/A12/B2 同样实际跨库 intent cut，cancelled / Backend terminal，workerCalls=0，budget max1 used1，不复用 lease。request SHA abad8351fb28dd6d0007a7978a6fb3ac55184ca75904b51cdc09a08ba80455ef；proof SHA 287860de7b18a80c9a8d0c3666ce5937c18dde57bbdf8d1b8d45b114b0d81239。Backend event seq38 持久回读；A10 event seq30。
- 四个实验 SQLite DB quick_check=ok、foreign_key_check=[]；Backend A8/A9 terminal success、A10/A12 terminal cancelled、A11 intent；两 grant 均 simulated。两 external IDs 分别 simulated comfyPromptId 与 local codexThreadTurn。原 A7 result SHA 保持不变。
- final strict tsc PASS，Agent build PASS，累计回归268/268（70.520s test、70.630s shell）；external-resume 4/4（22.116s test、22.333s shell）；native-fence 1/1（35.509s test、35.734s shell）；旧 native 9/9（5.115s）。两批专项与回归有重叠，不累计成虚假唯一测试数。

## 冻结及保护
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2c3/
- N2c-2c3-source.patch SHA 4abb097e2dcf3df5e458f157367422c5cf36121f0289337b7265d6e55aa31a1f；reverse-check PASS。
- source-manifest.json SHA 5e553781e58f21d78027a9c2c97d4af9019541b58afdafdc6593fe20056a18a0；4083基线中4073不变，10修改、10新增。原I4c 4045/4045，保护275+60+66=401/401一致；protection-recheck.json SHA 48ec078c47cb04ed8c0c59379389b9b22a4f84d1e650aef1a5fa916f1f367912。
- external-evidence-manifest.json 111文件195683277 bytes，SHA d06441e56d1362d87009d3cf5dd0b446b142371736eecd1dac664e264254f1f9；覆盖 final external-copy、war164-external-fence-4RsFPM，排除易变 lock/wal/shm/journal；早期中止/故障日志与副本保留。
- regression-fixed.log cf335e9839dddda46f94b8dfb27d94cf58a5b1844e9d4974ba98e908e20d07fd
- typecheck-fixed.log e20fdfeb53a5a67f592194bc30ac35615bf1ca5d4a6a18adcaa851193b4c65e0
- build-fixed.log f445f18c84b0ebf8c07da5ff9bd6e59c00024651c69196fcd3d5dc390788b4e4
- external-resume.log 92f122051f7f1125deaa5dcea0b54ec784520b6fbf6c0482a3616d8d298d95ab
- native-fence.log 170ace6fd18fbdcd3e7ae88120b530ee6b1d9868adc8e25468ebf106b5b8001d
- legacy-native.log 111089a7ed24cfc9ac65fe03ac6c3526f63ae73c7f6a47298fd074efb3bfb807
- clone-final.json、external-first.log、external-final.log、slow-baseline-stop.json 保留完整历史。服务监听3000/17373/8190/3317/17467 保持，3324/17474 未启动。

## 下一步 N2c-2d
正式 Runtime 唯一整数权威接线：registry/story/canvas、统一 backend、camera/compiler/native/Codex capability/真实 sidecar 与恢复入口，消除 active legacy string identity 路径。受控测试继续，禁止未经单独授权的真实 GPU/H3/Codex 推理；真实 Hive CLI/实际 app-server 及实际 worker recovery 尚未验收。N2c-3 联合回归和恢复审计，之后 N3/N4/N5/N6；WAR-159 保持阻塞。不部署、不合并、不宣布 WAR-164 整体完成。
