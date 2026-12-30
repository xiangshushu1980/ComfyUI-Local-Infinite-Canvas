# WAR-164 · N2c-2a · 整数 Registry、统一权威与恢复基础验收
日期 2026-11-28；Eric；结论 N2c-2a scoped PASS。已实现受控新 Workspace/Story 创建与打开、原子 TAKE/Process reservation、恢复 fence；正式 Director Runtime/专业执行/跨故事共享 backend 尚未接线。用户授权本阶段实现及定向回归，明确不启用真实专业执行。

## 基线与改动
隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067。前置 N2c-1 契约 docs/planning/WAR-164/N2c-1-runtime-integration-contract-20261128.md SHA256 84882c799b70e3f0bd2704b6d125cbaa1b0ed3a2dea0f8e4245f74dec6b68f6e，28重点源文件 audit inventory 校验通过。V16 基线保留；本阶段新格式 V17（43张领域表不增表，仅 CMD/Process operation schema 变化），Workspace allocator schema1 不变，新增 registry schema1（registry_meta/story_registry 两表、4个 immutable trigger）。改动6文件：src/identity/allocator.ts、src/director-domain/integer-store.ts、integer-schema.ts、integer-execution-schema.ts、integer-execution-store.ts、package.json；新增4文件：src/identity/workspace-lock.ts、src/director-domain/registered-story-access.ts、integer-workspace-authority.ts、integer-workspace-authority.test.ts。均相对于 infinite-canvas/canvas-agent/。

## 实现契约
- 显式 fresh-only IntegerWorkspaceAuthority.initialize，要求新空目录，不隐式创建丢失权威，不接受旧 DB。Workspace .identity/sequences.sqlite 独立分配器、.identity/registry.sqlite 唯一 ST/C/CMD/规范 story root，稳定 ws-UUID namespace 仅用于未来跨外部 backend correlation（不是业务身份），不再按 MAX/ordinal 派生身份。registry_meta 与 ready identity 不可修改/删除。Story 位于 workspace/stories/STn/domain.sqlite；根路径由可信 registry 生成，不从用户输入。
- operator capability reserveStory 原子分配 ST/C/CMD，持久化 pending；completeStory 同一 CMD 重放，持久 staging DB 完整事务、fsync、rename、目录同步、FK/quick_check、空业务库校验，再写 Ready。未 Ready 不可打开；中断 stage 留在 .identity 作为非权威残余，不自动删除、不复用编号；同 CMD 继续；失败/丢响应后的未返回 allocation 可形成空洞。当前仅联合创建新 C/ST，不允许外部传 C；N3 将 Canvas 权威创建/已有新 C 的绑定流程接入（不能凭 highwater 自证授权）。
- Linux flock 通过短 subprocess 继承 descriptor 3，父进程保留 open file description；实测父进程保持锁。Workspace shared lease 覆盖全部注册 writer session 与 registry 操作；恢复 exclusive lease 要求已停这些 writer；每 story exclusive lock、provision exclusive lock（最多等待5s），不以超时偷锁、不 unlink lock，SIGKILL 释放 OS 锁。文件/目录 canonical、inode/device 检查、注册环境基础 Store/allocator 无可信 access/lease 拒绝；旧文件缺失不自动切换到 standalone。RegisteredStoryAccess 验证 Ready binding，持有 story/workspace lock，访问前后检查 registry/domain 文件是否被替换。
- RegisteredDirectorSession 内部持有最终 IntegerEvidenceStore 与私有 user/reviewer/resource capabilities；仅暴露本阶段 owner planning 创建、编辑、process 及读取；不暴露 claim、receipt、approveBatch 等专业执行入口；未配置执行 binding。直接基础类仅保留此前独立测试/后续内部适配，旧生产 import graph 尚未替换，N2c-2d 必须移除，不把 TS 内部类/本机可信代码当安全沙箱。普通 Canvas writer/allocator 的生产入口仍需 N3 纳入同一 workspace lease。
- 新 prepare-take CMD 绑定具体冻结 SEG/V 及 owning scene；原子 story transaction 插入新 TAKE、P/T、command receipt；Process FK 允许 exact start-process 或 prepare-take 操作，仍复合绑定真实 CMD。失败全部回滚，允许消耗 allocator 空号；相同 CMD/payload 返回原 TAKE/P/T，冲突 payload 拒绝。只准备任务，不继承 Workflow/B/Lease/Permit，不授予真实生成。后续 professional prepare 要接完整 Gate、verified Segment/camera evidence checks；本轮该入口不是正式 dispatch。
- 恢复：beginRecovery 获取真实 exclusive workspace lock，先采集最新 allocator 全29 kind floor、namespace、registry SHA、各 ready story DB SHA（FK/quick_check/已登记 blobs bytes+SHA），然后设置持久 recovery marker；可信 operator 必须独立保存此 proof，不能由待恢复备份倒推最新 floor。fenceRecovery 供已有独立证明的离线恢复先设 marker；finishRecovery 要求 marker、完整 trusted proof、实际 lock、准确 registry/namespace/story 文件/内容、floor 覆盖 persisted identity 与全部已知历史 allocation，allocator >= trusted floor。检查不使用 MAX 恢复，MAX 仅为 persisted identity 的最低限度拒绝校验。缺 floor、过旧备份、待创建记录、损坏 blob/数据库、错误 namespace 均不解封；恢复仅验证准确同 root checkpoint，不实施自动数据搬迁/跨路径 transfer，不检测绕开协议的同 inode 静默回滚，不能保证伪造或陈旧外部证明覆盖未知未返回 ID。pending story 先完成后才能采集 checkpoint；若已有外部 proof 执行 fence 后需还原至该 proof 的 ready 状态。未来 N2c-2b 加共享 backend ledger，N2c-3 联合验证 sidecar/未知执行及 transfer/恢复策略；当前不是完整实际业务容灾。原物理旧 V11 环境不碰。

## 实验结果
实际独立临时 Workspace/Story，独立 HOME/TMPDIR，Node 24，Linux flock，SQLite，真实 SIGKILL 子进程；受控 CPU compiler receipt 仅用于准备已存在 SEG/V，复用 I4c 历史媒体回归（无新生成）。首轮9项8 PASS，prepare-take 命令与 Process operation FK 尚仅 start-process，实际 FK 拒绝；同步扩展 operation enum 与复合 FK 写入，第二轮9/9通过（4.257s）。再补 staging precommit crash、同 CMD 多进程竞争、待创建及替换权威、可信 floor 最低校验；最终12/12（3.680s shell，3546.901094ms）。
新专项12项：
1. 新 provisioning、不可变 C/ST 绑定、canonical root、命令重放、原始 Store/allocator 绕过拒绝。
2. owner facade、同故事唯一 writer、不同故事同时打开、跨 scope 拒绝，无执行接口。
3. 旧 schema/丢失 registry 拒绝，无清理或重建。
4. pending root symlink/外部文件拒绝、保持旧 bytes。
5. 真实进程 reserve 后、staging COMMIT前、rename 后 Ready前、Ready 后四个 SIGKILL 点；同 CMD/ST/C 接续。
6. 两实际进程竞争不同 provisioning；两套唯一绑定。
7. 真实 writer 阻止 recovery，SIGKILL释放锁，marker阻断 open/allocate、缺 floor 拒绝。
8. 未用 allocation floor、旧 allocator 恢复回退拒绝、blob损坏、namespace mismatch、正确 proof 恢复且 ID 继续递增。
9. 已注册故事受控 compiler SEG/V，TAKE/P/T/receipt原子创建；无效输入回滚、重放、payload冲突、无授权继承、FK0。
10. 同 pending CMD 两真实进程并发完成返回同一个绑定。
11. pending checkpoint 拒绝；更换 DB/registry inode 后活跃旧句柄拒绝读取/写入。
12. trusted floor 低于已持久身份拒绝，marker保留。
累计新12+前198=210/210 PASS，0 fail/skip，test runtime52676.632934ms，shell52.978s；strict tsc 1.921s，Agent build4.724s；组合 exit0 64.14s。保留首轮失败日志，不将失败当成功。执行命令：node_modules/.bin/tsc --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --skipLibCheck src/director-domain/integer-workspace-authority.test.ts src/director-domain/integer-evidence-store.test.ts src/director-domain/integer-authorized-store.test.ts src/director-domain/integer-revision-store.test.ts src/director-domain/integer-execution-store.test.ts src/director-domain/integer-store.test.ts；npm run build；node_modules/.bin/tsx --test src/director-domain/integer-workspace-authority.test.ts src/director-domain/integer-evidence-store.test.ts src/director-domain/integer-authorized-store.test.ts src/director-domain/integer-revision-store.test.ts src/director-domain/integer-execution-store.test.ts src/director-domain/integer-store.test.ts src/identity/identity.test.ts src/identity/allocator.test.ts src/identity/allocator-concurrency.test.ts src/director-domain/store.test.ts src/director-domain/gate-store.test.ts src/director-domain/task-store.test.ts src/director-domain/revision-store.test.ts src/director-domain/artifact-store.test.ts src/director-domain/authorized-store.test.ts src/director-service/take-manager.test.ts src/director-service/blocking-local-contract.test.ts src/director-service/blocking-pair.test.ts。旧回归仅回归基线，非新 runtime 全量证明。

## 冻结与保护
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2a/。
- N2c-2a-source.patch SHA256 d31602b4240a7fa65f8f248edee6520aaae4c0b909d018c889550bdb6be78222，reverse check PASS；source-manifest.json 72c2d749ef65d19c803e8a5912da651d46cbde7d9ae2b25bf4149dc7212b04d2（10文件）；原6文件 before 与累计 manifest 一致。4067基线路径4061不变、6预期修改、4新增；复现 HEAD→N0→N1b→N1c→N2a→N2b-2→N2b-3a→N2b-3b→N2b-3c→N2c-2a。
- first.log f8919979d5139b7af9c5a55286662df42433284e91fee238b3ea5445fca766ad；second.log 69419a1026bd73a5d88d6d8653983feba9c0e08245632453fd80b7f6537b7e03；third.log 7cf6e6ce97387ba91d6f73a2c8b0ce28b87b95631c1aad87710ec02d04c19010；typecheck.log 32b282dfed49d02422bd6858e55c0deb96c03dd88ac78ac61facf9f1b00eec15；build.log 5b25acb1f000765c29891b4157007cd802f7a4da6faf1c452ca2d799a8a16abd；regression.log 6e64f82dbcc31347a8ded2b095365e0c73bef02a63f6ba7e6aefddc8a57a8c2c。
- 原I4c 4045/4045，保护275/275一致，protection-recheck.json SHA256 74009cd4f08ab0276570db443b38816c45d12d03cb25c7c901b24a0a6bd52cb6（不含volatile lock/shm/profile）。正式新 environment 无文件，原3000/17373/8190、3317/17467仍监听，新3324/17474未启动。未调用真实 Hive/GPU/H3/Codex/Blender；没有 Git commit/merge/deploy、异机备份。临时原 Take HTTP 回归服务不等于新 runtime 接线。

## 下一步
N2c-2b：共享 backend 持久资源台账、全局外部 identity、统一 reserve/claim/intent/settle 跨 DB 协议与故障恢复，真实双进程不同 ST/不同 Workspace 同 backend竞争、unknown/late dispute、回执冲突、全局 slot 及动态 provenance；接入现有 registry namespace/lease，受控 loopback/模拟，无真实 GPU。先审查恢复 proof 与 ledger 的联合 fence；若扩展 schema/manifest/receipt，显式 bump fresh-only。N2c-2c 专业执行器，2d Runtime 唯一接线，3 联合故障验收。当前 WAR-159 继续阻塞。
