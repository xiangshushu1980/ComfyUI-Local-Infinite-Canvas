# WAR-164 · N2c-2d1 — Integer Runtime 基础权威

2026-11-28，限定 PASS。上一阶段接续入口：[N2c-2c3 checkpoint](../../planning/WAR-164/progress-checkpoint-N2c-2c3-20261128.md)。设计依据：[N2c-1](../../planning/WAR-164/N2c-1-runtime-integration-contract-20261128.md)、[D2](../../planning/WAR-164/D2-integer-identity-contract-and-plan-20261128.md)。

## 实施与边界
Eric / DCR kshell；隔离树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067，累计未提交补丁。N2c-2c3 patch reverse-check、20/20 文件 SHA 与 bytes 通过。新正式环境仍空，3324/17474 未监听；旧3000/17373/8190监听，I4c3317/17467未监听，均未启动或停止。未访问生产 GPU、Hive、H3、Codex 推理或新真实外部执行。由 ChatGPT 直接实施。

- 新增 director-service/integer-runtime.ts 及测试，修改 integer-workspace-authority.ts、package.json。V17/43领域表、Registry V2、Backend V1 不变。
- IntegerDirectorRuntime 接受可信配置、独立 operator/owner；显式 initialize 使用已初始化独立 Backend ledger，绑定 Workspace，不在普通 reopen 时创建或修复 DB。canonical 独立 root、可信 registry namespace 与共享 Backend membership 验证；运行中检查 registry inode、backend 绑定与权限。Runtime 持 workspace shared lease 及独占 runtime.lock，拒绝第二 Runtime（即使没有任务）；按 ST 缓存唯一 ready ST/C session，未 ready、错误 C、字符串 ID、跨 Story 访问均拒绝。新 Runtime 强制 coordinated store，禁止 fallback 到无 Backend 的 evidence store。
- Workspace 初始化创建 runtime.lock；旧中间 fixture 不自动补锁/迁移，若缺锁拒绝 Runtime 启动。首次初始化中断不自动清空或重试，显式受信任处置。closeStory 释放指定 session，close 幂等释放全部会话、ledger、锁和 lease，即使 authority 已损坏仍可关闭。未开启 async worker，后续须验证在途调度关闭与恢复。
- 对外仅可信 in-process owner typed 领域读写及 CMD/process/take preparation；无 raw store/session、claim/send/receipt/dispatch 或批准 capability。无新 HTTP/MCP 路由。TaskSpec 仍为底层通用规格，d2 必须以专业 typed 操作与 executor readiness/授权接线收口。当前没有主动调度，无任何专业真实执行；原 HTTP legacy import graph 仍存在，d3 退役，不能声称全产品唯一权威已验收。单 Runtime 锁约束新 facade，底层内部测试 factory 仍可打开其他 Story，生产 import graph 与 writer 旁路在 d3 审计。
- 分包：d1 基础入口；d2 四专业 adapter/scheduler；d3 关闭/异常恢复及 legacy 退役；d4 隔离最小启动入口验收；随后 N2c-3 联合故障与冻结。正式切换仍 N6。

## 实测
Node v24.18.0；隔离树 canvas-agent，测试自建临时 workspace/backend，无新正式数据。首次 TypeScript tsc -p tsconfig.json --noEmit exit 0 (4.11s)；tsx --test src/director-service/integer-runtime.test.ts 5/5 (1.6675s)，含 ready/replay/typed scope/cap、跨 Story 错误、错误 Backend/缺库/legacy、新 Runtime 排他与恢复 fence、实际子进程 SIGKILL 后恢复同 CMD/分配高水位、替换 Registry 后拒绝。npm test 完整 368/368，69.326s，已含专项5，覆盖既有旧及整数 regression；不是上一阶段268同一集合，不重复 CPU/外部专业实验。npm run build exit 0，回归加构建总74.04s。测试由本机 shell 启动、默认 HOME，专项临时目录独立；未宣称整套应用环境隔离启动或完整 transport 验收。日志 runtime-first.log、regression.log、build.log。实际 SIGKILL 探针仅子进程无在途外部任务。

原始 I4c source 4045/4045；N0 275 路径 + c1 60 + c2 66 + c3 111，合计512 检查，511稳定文件一致；唯一差异为 N0 中 I4c/story/domain.sqlite-wal（0 bytes）现 absent；主 DB SHA 一致。原检查 protection-recheck.json 保留，protection-final.json 标明 volatile empty WAL 例外。未执行旧 DB 写入、重建或服务重启。N2c-2c3 冻结111文件亦一致。旧监听状态变化原因未追查。

## 冻结
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2d1/。
- N2c-2d1-source.patch SHA256 9311a6d1bc0fe4c87fb18947b6c5a996c03bdd6e7f77384b391ff72a47b5eb4a，reverse check PASS。
- source-manifest.json SHA256 6200fed421555596cc9ac419b41132663df68f56e8e8d42f78f390f2b57def25，4文件。
- protection-final.json SHA256 9b12a50cc99a772b9d1f35847a92dd3c468fa2867846a233a687bcdacdcbb9e4。
- 本阶段不提交、不合并、不部署；后续复用先验证累积补丁与前置证据，不能只从 HEAD 恢复。未证真实外部执行、调度、legacy 退役及 HTTP/MCP/Web 仍保留。
