# WAR-164 · N1c 整数分配器并发、故障恢复及门禁验收
日期：2026-11-28。结论：N1c PASS（可信离线恢复入口与独立 allocator fixture 范围），N1 收口；业务接线待 N2/N3。授权范围：真实多进程、故障注入、恢复门禁、必要最小整改；不接线现有业务 Schema。依据 [N1a](../../planning/WAR-164/N1a-identity-type-contract-20261128.md)、[N1b](N1b-integer-identity-allocator-20261128.md)。

## 基线与最小整改
Eric DCR kshell；实施树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067；N0 full-baseline.patch SHA256 8b94d9b749290a7778ccada969600663209c12044c275241d5199a4559c9e1a4，N1b patch SHA256 0a2345caee15b2c685310c3986e09bcd37a50ed302126f16c17834a1efb34ded。执行前 N1b 8 文件 SHA 核验、reverse check 通过。
实际仅两文件修改（一项实现、一项测试脚本配置）、一文件新增：
- infinite-canvas/canvas-agent/src/identity/allocator.ts：新增 beginAllocatorRecovery(root)，在可信 canonical Workspace root 写入独立于 .identity DB 的 .identity-recovery-required 文件（独占创建 0600，文件+目录 fsync）。正常 constructor 与已有 allocator 在操作前、写事务内、commit 前检查 marker；观察到 fence 的旧 handle 永久拒绝，必须关闭后重新打开。
- WorkspaceIdAllocator.finishRecovery(root,trustedFloor)：仅显式 offline recovery；要求已存在合法 marker，使用模块内部私有 symbol 进入检查模式（检查 handle 不允许 allocation，不暴露给 caller）。验证 allocator authority root/schema/registry、SQLite quick_check、完整 29 kind 高水位不低于独立可信 floor，检查 marker/allocator 文件身份，关闭检查 handle 后才删除 marker 并 fsync 目录。缺失/不完整 floor、旧 DB、损坏、缺失 authority 均保留阻断；不自动修复或重建计数器。
- 新增 src/identity/allocator-concurrency.test.ts；package.json npm test 追加该文件。保持 N1b 29 kind、MAX_BATCH=1024、busy_timeout=5000ms、SQLite synchronous=FULL/DELETE journal。不引入服务、依赖、永久 ID 映射或逐 ID 账本。

## 真实实验与回归
Node v24.18.0、SQLite 3.53.1、TS 5.9.3；独立 N1c/test-home、test-tmp；每个 case 建立临时 workspace，不使用正式新 environment 或任何旧故事。通过 node:child_process.spawn 启动实际独立 Node+tsx 子进程，等待 ready barrier 后放行；故障注入仅在子进程 monkey-patch DatabaseSync.prototype.exec 的 COMMIT 边界，父进程实际 SIGKILL，真实 SQLite 回滚/重启。故事恢复使用专门 fixture SQLite（非真实 Director schema）；不代表业务恢复已接线。
| 实验 | 首轮 | 最终回归 |
|---|---|---|
| 8 进程 ×40 混合事务；每次 shot3/node2 | 320 commit，960 S+640 N，0重复/缺失，2.313s | 同样 1600 ID 全部唯一连续，1.799s（含验证/额外分配检查） |
| 争锁后提前释放 | 736ms 后得到 S1 | 835ms 后得到 S1 |
| 争锁超 5s | 5011ms database is locked | 5013ms；高水位仍0，新重试 S1 |
| SIGKILL 实际 COMMIT 前 | shot/node 未提交回滚 | 两类高水位0，各自下一 ID=1，quick_check ok |
| SIGKILL 实际 COMMIT 后、返回前 | committed IDs 永久消耗 | S1..3/N1..2 未返回但不复用；下次 S4/N3，quick_check ok |
| 独立 Story 旧备份恢复 | 通过 | 业务对象从2回到1，分配器仍2，下一 S3 |
| 同根旧 allocator 文件回放 | 通过 | 最新 S2 floor 对旧 S1 拒绝；marker 保留；恢复合法最新文件后 S3 |
| authority 丢失/整个 root 数据丢失、无有效 floor | 通过 | 保持 marker，正常 open/初始化均拒绝 |
| 已打开 handle 遇 fence | 通过 | 观察到 marker 后即使恢复成功旧 handle 仍拒绝，重新打开才可分配 |
| 未 begin 不允许 finish、重复 begin/错误 floor | 通过 | 拒绝并保持 fence |
| 新独立进程验证失败后阻断 | 未测 | 真正新 Node 进程不能 open；修复后新进程分配 S3 |
| 恢复期间损坏 SQLite | 未测 | finish 拒绝、marker 保留；合法 authority 后 S2 |
首轮 10/10（shell 10.517s）；扩充进程级门禁、损坏测试及争锁 ready barrier，最终 12 专项+17 基础=29/29 PASS，测试 runtime 9775.280073ms，shell 10.263s。TS --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --skipLibCheck 三个 identity 测试文件 PASS 1.088s；npm run build PASS 3.826s；组合 exit0 / 15.28s。未运行完整既有 Director/Web业务回归（未接线），未跑 Docker/完整 Web build（N1c 没有 Web 变更）。不是性能上限、断电硬件耐久性或生产级灾备证明。

## 恢复操作契约及不可证边界（N2/N3 必须继承）
1. 正常重启只打开已知未被回放的当前 allocator；禁止把 Workspace allocator 纳入随 Story/浏览器数据回退的备份恢复动作。计划恢复必须先停止所有 workspace 写者和旧 handle（包括多窗口提交），再 beginAllocatorRecovery；marker 在 root 下独立于 .identity，不得随 DB/故事备份覆盖/删除。若全 root 丢失，旧身份空间禁止继续，恢复流程应先 fence，只有独立可信、覆盖全部已提交/未返回分配的 floor 和合法 authority 才可解除；无证据就新建隔离身份空间，不假装复原旧空间。
2. 可信 floor 必须来自恢复前可证的当前 authority 或独立记录，不能从正在回放的旧 DB、存活业务对象最大值或客户端任意声明生成。当前 finishRecovery 验证完整数值及比较，不鉴别 floor 来源的真实性；不设自动外部 witness 也不新增冗余高水位日志。静默替换已关闭 DB 为同路径旧备份且完全绕过恢复入口，程序无法仅凭该文件推断历史，明确不在保证范围；若恢复入口被绕过不宣称 PASS。全 root 被误回滚也可能丢失 marker；可信操作流程是必要前提。
3. 这是 offline 恢复门，不是多进程在线切换协议。正常 allocation 有 SQLite 事务和 marker 多次检查；不以这些检查替代停止写者的流程，不声称可在线替换文件。已观察 marker 的 handle 会永久 fence；未观察的 handle 必须由离线停止/重启流程淘汰。恢复入口/权限/可信 floor 来源和实际 StoryRegistry、Web 存储恢复流程仍要在 N2/N3 接线并测试；无 floor 不允许自动 reseed；客户端业务创建需要一次性使用/归属验证（N1b 已明确）。
4. 对真实业务恢复，程序必须明确可信 floor 的获取与保留位置并将 begin→实际恢复→finish 作为唯一受控路径，任何异常保持 fence；当前模块已提供入口但未调用生产服务。N2/N3 若发现无法保证上述操作边界，停下来定向整改，不降低 CAS/授权/幂等。

## 冻结、保护与证据
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N1c/：
- N1c-source.patch SHA256 d69b62c8b1ca01f97dc80b58fb5a8ce01aa2f134233ea68d81748b2a37c5a3e5；相对 N1b 增量，不是 HEAD patch；reverse check PASS。
- source-manifest.json SHA256 6008d77a4ba1a03a994c1f515b5a5730556ef6fc900452d6dba48377485eb8dd，3 文件；before/ 保留改前 allocator.ts/package.json。N0+N1b 覆盖 4050 路径中 4048 一致，仅两处预期修改+一新文件。
- concurrency-first.log SHA 0a66ebc71f88c10586cd8859fb620dfb6e0a965210e66b5f89326a9a7ba126b6；identity-regression.log f2b1f3f723f9234b3ef4731b26474215d1b93ac3639a56579cdaedea6613f300；typecheck.log b0cd0f4d9d3271f6d5983eb68f8bfe5132ea933705bf086c3b4db463676f84d7；agent-build.log f66070ae579705008c0e89943a597f12482e687b0603bbc90dcffa5f993c342e。
- 原 I4c 源码 4045/4045 与 N0 完全一致；重核 N0 六处故事/媒体保护清单 275/275，0 差异，protection-recheck.json SHA 4de47a8d54e98cfbe5af1dcc4203dd63699a5174e455f67c8e3250de02531dc9（不包含活跃 browser profile/volatile shm/lock）。正式新 environment 仍空；生产 3000/17373/8190、旧 I4c 3317/17467 仍监听；新 3324/17474 未启动。无旧数据写入、GPU/H3/Codex、Git commit/merge/deploy；无异机备份。
复现冻结：在另一隔离树 HEAD → N0/full-baseline.patch → N1b/N1b-source.patch → N1c/N1c-source.patch 依序 apply --check/apply。测试命令见上，必须用隔离 HOME/TMPDIR；不启动正式服务。

## 结论和下一步
N1a/N1b/N1c 已完成，N1 在基础设施边界 Ready。下一步 N2a Director schema 与对象/版本/Plan/Shot 归属契约：先列出 37 表实际多态 FK、版本 parent、项目/Canvas 绑定及 Python RC4/冻结语义，按 (story,kind,id) 与 V 独立主键落新 schema；不直接文本替换 TEXT→INTEGER，验证类型碰撞、旧 schema 明确拒绝、Plan SC/V 复用和稳定 Shot。若执行器或 Gate 一对一假设有反例，单独定向处理。保留 D2 各门禁和 WAR-159 阻塞，暂不自动 H3 或正式切换。
