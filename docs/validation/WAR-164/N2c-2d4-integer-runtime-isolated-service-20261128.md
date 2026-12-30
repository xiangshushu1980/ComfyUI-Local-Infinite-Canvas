# WAR-164 · N2c-2d4 — 隔离整数 Runtime 最小服务启动验收

2026-11-28；限定 PASS。Eric / DCR kshell；隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067，累计未提交补丁；d3 27/27 source SHA/bytes 与 patch reverse-check 已验。V17/43、Registry V2、Backend V1 不变。

## 实施边界
新增 integer-service.ts、integer-service-cli.ts、integer-service.test.ts，修改 package.json；npm run director:integer -- init|serve /absolute/service.json（先 npm run build）。专用隔离最小入口，不替换普通 Agent CLI，不恢复 legacy transport，不接入生产系统。配置格式 integer-isolated-service/1，固定本地配置目录的 ws/backend 真实 canonical roots、受信专业 pin 配置；init 明确要求两空根，serve 不初始化；失败初始化不自动清空或迁移。独立 operator.token / owner.token，私有文件、当前用户、0600 或更严、值不同，不记录凭据。仅 loopback 127.0.0.1；先占用端口，starting 状态不接纳业务；完成 Runtime 排他打开和本地 reconcile 后才 ready。旧 CANVAS_DIRECTOR_* 非空环境配置拒绝，保护常用生产端口。
- GET /health：仅协议、ready/不可用、externalDispatch=false，不披露路径/业务 ID；检查 runtime.list 的 registry/backend 权威，不代表全体专业产物逐一实时健康。
- operator：GET /v1/stories、/v1/runtime/recovery；POST /v1/stories/reserve、/v1/stories/complete、/v1/runtime/reconcile、/v1/runtime/tick-local。owner：POST /v1/story/snapshot（仅摘要）；严格 JSON typed numeric scope/CMD，拒绝额外字段、错误角色、非整数与旧 ID。无裸 store、路径入参、外部 dispatch/poll、真实资源操作；专业历史需要配置，受控 transport 仅用于验证历史 pin，其调用硬拒绝。单次显式 CPU tick，无周期 worker。真正产品 API/transport 在 N4 实施。
- SIGTERM/SIGINT 调用 stop，停止 HTTP admission、drain 已接纳执行，再关闭会话/锁并退出。没有强制杀死在途 worker，未证明长期卡死情况下的有界停止；启动未 ready 时遭强杀仍按 d3 持久恢复，不宣称启动中的优雅关闭已验证。

## 实测与复现
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2d4/。clone-fixture.py、clone-final.py、clone-r2.py 分别复制 c2 66 文件，源哈希核对，独立 backend 和 runtime.lock、仅重绑副本路径，不迁移生产。各轮独立 HOME/XDG/TMP，CUDA_VISIBLE_DEVICES 为空，PYTHONDONTWRITEBYTECODE=1。执行 npm run test:integer-service（build + tsx），WAR164_SERVICE_COPY 指新建 c2 副本，WAR164_SERVICE_PORT=17474，WAR164_COMPILER_SOURCE=/home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2c2/test-tmp/compiler-copy/ws/stories/ST1，WAR164_BLOCKING_SOURCE=/home/sean/.local/share/canvas-lab-validation/WAR-159/I4c/story。禁止直接重跑已完成的冻结副本。
- service-first.log 2/2 PASS，3.636s（不含 build）。真实 compiled CLI 进程，空根 serve 拒绝且不写数据，init 成功/重复拒绝、旧配置/弱文件权限拒绝、双角色鉴权、ST1/C1/CMD1 pending/ready 原命令重放、ST2 pending 保持、错误 Canvas/非法整数/旧字段拒绝、旧/外部路由 404、错误角色不能 tick。占用端口拒绝，异端口同 Workspace 第二 Runtime 拒绝；实际 SIGTERM 和 SIGINT 后重开正常。Registry 暂时移走 health 503，恢复原文件后正常退出。
- 17474 实际启动专业副本：受控 Codex fixture 写终态 sidecar 后真实 SQLite INSERT ABORT，A8 unknown 且未发布；启动 reconcile 记录 A8 success，sidecar SHA 不变，重复 reconcile 无待处理。另一受控不完整 turn 保持 unknown/Backend intent；外部路由 404，local tick 不调用外部。
- 为增加服务级在途信号验收，service-final.log 首次 1 pass / 1 fail：观察进程 read-only SQLite 查询遇 SQLITE_BUSY，测试 finally 杀掉自己创建的服务子进程；失败副本 recovery-copy-final 及原日志保留，未清理其遗留事务。只读 quick_check 在其 ST1 domain.sqlite 返回 attempt to write a readonly database（需 journal recovery），未执行修复写入，不作为干净恢复基线。单独 failed-probe-evidence-manifest 80 文件含 journal。修改测试探针 busy_timeout=100 并仅重试 SQLITE_BUSY，扩大测试等待门，不改变服务业务实现。重新在独立 recovery-copy-r2 验收。
- service-r2.log 最终 2/2 PASS，17.402s（不含 build）。ST1 T9/A8 启动恢复成功；T10/A9 通过真实 HTTP tickLocal 执行 CPU PAN，观察 durable intent 后对服务 PID SIGTERM，收到 HTTP 200 completed 同 A9，服务退出0并释放锁；重开验证 97帧，无渲染。T11/A10 受控不完整 turn，重启后 unresolved、unknown、Backend intent 保留；再次 tick idle，真实外部调用0。受控 fixture callback 共2次，非推理；真实 GPU/H3/Codex 推理均0。两份成功副本所有 SQLite quick_check / foreign_key_check PASS。测试临时 token 已删除，不进入证据清单。
- strict TS 测试文件 typecheck 与 npm build PASS；全量 npm test 372 tests，370 pass、2 gated skip、0 fail，78.298s。两个 gated recovery 专项在 d3 已单独运行通过，本轮未重复；d4 HTTP 专项单独运行 2/2，不混算。
- 编译后新 CLI import graph：47 modules，旧 writer/schema/resolver 0，非字面动态 import 0。原 I4c 源码 4045/4045、稳定保护文件 876/876（含 d3 冻结266）；前阶段既有 I4c 零字节 WAL 仍 absent，主库不变。成功与失败的当前副本单独留证。结束时17474/17475/3324无监听，新正式 environment 0 文件，3000/17373/8190仍监听。未启动/重启生产服务、未合并/提交/部署。

## 冻结
- N2c-2d4-source.patch SHA256 06148aedb62454113e969c69e216d9aef37d6eeaf3e25bcb782d13fa596c017c；reverse-check PASS。
- source-manifest.json（4 文件）SHA256 812a95e81786cfc21e1031878514401378c8146bf800bc62ac1107ab3cb3d888。
- service-evidence-manifest.json（167 文件、476173043 bytes）SHA256 498953321b01727fd53bb43344ebd169b8143ce8663753bcfc9e4446245139e7。
- failed-probe-evidence-manifest.json（80 文件）SHA256 2a253fc284be44945f609b1f9dae515c2c3f539a06ba2825e50cf6a622e55fdb。
- final-attempt-states.json SHA256 27f7a88b61124a8cbbbf12551ce56a3712293d0d62ef71bb101f7139f2e43227；database-checks.json SHA256 3609a37b8fbaa8753aa44a488390387c831ac54941f221bf61262088f96b21b2。
- protection-recheck.json SHA256 94cc92e5599df3d6749eee05267cb52ca592d574d3fb01fe9411503845ddb536。
- import-graph-service.json SHA256 b390e57e40175b2c047d488ac778df757850c2b4c1a0ac28305780921397d7e6。

## 下一步
N2c-3 Director 联合故障回归与冻结；依据 N2c-1/D2，以实际 runtime 受控多 Story 完成 Plan→camera→offline compile→loopback Take→review/choice→单镜修订→恢复，补 actual SIGKILL artifact commit 前后、共享资源/动态争议/unknown 门禁及最终结构审计。复用已有冻证避免重复昂贵生成，缺失真实外部能力仍列未证；真实 GPU/H3/Codex 不在授权内。N3 普通 Canvas 整数身份、N4 产品 HTTP/MCP/Web、N5 新数据创作、N6 独立复核和切换不变。WAR-159 阻塞保持。
