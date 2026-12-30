# WAR-164 · N2b-3a 整数动态修订与产物来源验收
日期：2026-11-28，Eric。结论：N2b-3a PASS（新整数领域、受控本地产物 fixture 范围）；专业执行授权、真实 adapter 和整体 runtime 未接线。依据 D2、N1a、N2b-1、N2b-2。用户授权动态修订/任务失效/阻塞、Artifact/Version、Plan Candidate provenance 与定向回归，不调用真实执行器。

## 基线及实际改动
实施树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067；N0+N1b+N1c+N2a+N2b-2，前置 N2b-2 patch SHA256 be4736a1af496c25881e35238e7d94ecb97032ba3320ec3b4aaa2ebd04f6b28b，reverse check、6文件manifest验证通过。实际读取旧 revision-store.ts/task-store.ts、runtime.ts retainedInput 和 revision-store/artifact-store 测试；产物旧实现位于 revision-store.ts，非独立 artifact-store.ts（初次尝试读取后者不存在，已纠正）。
本阶段修改 integer-schema.ts、integer-store.ts、integer-execution-store.ts、canvas-agent/package.json，新增 integer-revision-schema.ts、integer-revision-store.ts、integer-revision-store.test.ts；均在新隔离树，未修改旧执行路径。V14 fresh-only（application_id 0x434c4432），原24表 +10 revision/provenance 表=34。前阶段 V13 fixture 不迁移。新表 revision_edits、task_revisions、revision_task_scope、revision_task_blockers、revision_blockers、output_invalidations、candidate_versions、task_artifacts、candidate_accept_reservations、plan_candidate_acceptances。CMD/T/A/V typed FK，immutable history；新增数据库 trigger 约束 artifact owner/result SHA/初始 applicability、candidate slot 与接受对象/版本/字节归属、revision choice 单向提交。没有新增业务 UUID、Artifact ID 或 Revision Edit ID。
IntegerRevisionStore 继承 IntegerExecutionStore/IntegerDirectorStore，仍是同一 story DB/allocator/Blob Store；base protected commitWith、receiptApplicable、acceptArtifact、afterTaskCreated 等为最小事务扩展点。正式 edit 通过 revise/commit，revision choice 也走独立预留 CMD+统一 receipt；原 CMD 的 edit+publication+projection+revision 一事务，失败整体 rollback（allocator 空号与 orphan blob 可接受）。同命令重放不产生新任务或版本；候选接受必须走显式入口。N2c 必须将 base 类仅保留为内部层（或合并），禁止外部直接实例化 base 来绕过 revision/authorization；本轮未开放任何 HTTP/MCP/真实 runtime，旧路径留作冻结基线而非兼容双系统。

## 行为契约及设计细化
- 修订按 typed object key（kind:id）及确切 Plan/Shot projection 变化，实际 inputs/deps/artifact producer 传递闭包；coverageSha 改变/unknown dependency、删除/缺失版本、fixed producer 变更、专业 camera/compiler 重建条件不足、candidate 重算均标 dependency_unknown，不猜测、不自动重绑。已明确 exact scope 才分配新 T、继承原 P/角色/参数、重建当前版本输入、重写可证依赖；Take 的新对象分配逻辑已写入但尚未用真实或模拟 GPU Take 链验收，留 N2b-3b/c。未继承任何 GPU 批次/lease，workflow grant 尚待 N2b-3b。
- scoped stable blocker 持久化 predecessor/竞争者（包括已 terminal 的同 CAS 父版本竞争写者，以及其他仍未解决的同输出任务），继承前轮 tracked blockers，并沿受影响依赖传播。pending/hold/cancel/queue/auto 作用于独立任务 scope；动态查 claimed/intent/running/unknown/disputed，不用缓存初次 blocker；旧 terminal 后可推进，迟到 dispute 重新阻断，已完成替代成果动态失效；claimed 可证未发退休，已发只请求 cancel/等待回执。不修改 immutable first receipt 及初始 applicable；superseded 是任务状态/lineage，观察时重新计算有效性，旧迟到成功只保存历史。
- Artifact 以 A 为唯一键，kind 与 target kind 分离，版本成果使用 allocator V，typed owner 与 exact SHA；segment 验证原 manifest/1 格式且同 scene shot scope，shot-evidence 不改 Shot，plan-candidate 不改 Scene，Take scope 检查实际 parent segment/version。receipt+artifact+publication CAS+output consumer invalidation 同 SQLite 事务。新输出导致其他旧 producer/直接旧版本 consumer 及传递影响失效，不无证自动重算；只依赖尚未发布 winner 的后继仍可正常消费。当前 receipt 只在 test-only FixtureStore override 的本地 compiler/director/frame role 白名单允许专业产物；真实 IntegerRevisionStore 延续 deny，artifact simulated=1。真实角色/工作流/授权、Take 媒体证据、Gate permit、segment H3 编译产物验证待 N2b-3b/c/N2c。不要把 fixture 的 camera bytes 称作真实 Blender evidence。
- candidate_versions 在可信创建 T 时预留独立 V，写入 FrozenRequest v2；不成为正式 version 或 current；候选 bytes 经实际原 WAR-35 Python gate_adapter plan/projections 验证 SC/V/S 和 shot owner。用户 reserveCandidateAcceptance 将同一 V/A 与 CMD/edit reservation 绑定，不再另配 V；acceptCandidate 精确 bytes/hash、current parent CAS、初始/动态 applicability 与历史 provenance、semantic change 验证后才正式发布，原 A+V+CMD acceptance 同事务持久化，非审批继承。无语义变化拒绝且不消费 receipt；失败候选保留证据，重放原正式结果。
- 历史 versionReason/historical 与当前 inputReason/provenance 分离：immutable source version、requestSha、actual result bytes、冻结输入 SHA、typed dependency A/V 与实际 origin 查证；scene 的 accepted candidate；shot 以 publications.seq 找实际引入它的 Plan，不跟随最新 Plan；segment/take 必须有实际初始适用 artifact；历史循环、缺失或争议拒绝。CAS-only Segment/Take parent 保留 bytes/sha 检查，不当作内容依赖；显式旧输入必须递归验证（原 R3 B2）。当前 provenance 还检查任务替代/阻塞、latest A、current inputs/parent/own output、传递来源与依赖；不覆盖初始 applicable。
- retained input 保留原 I4 的窄证明：完成的 exact 本地 camera shot-evidence、无依赖、两输入原 Plan+原 Shot、同 scene、target Shot V 不变、真实历史来源无争议、新 Plan 来源有效，原/新完整 package 除 revisionId 及非目标 shot 内容外一致（shot 数量仍2、顺序/身份/共享字段/source 不变）；intent.shotId 使用 canonical S 而非 S01/S02 常量。原冻结 Plan 不重写；running/未知/shared 或 target 变化仍失效。未扩张到任意 camera scope，未调用真实 worker，正式 sidecar/evidence 校验待 N2c。
- 冻结 dependency 增补可选 typed {object,versionId}（存在正式产物时），candidateVersion 可选；manifestSha/requestSha 均 exact JSON，仍无 Request UUID；后续授权 manifest 扩展需保持同一 builder。当前跨 story slot/external namespace、real permit settlement、disputed unknown 人工恢复、budget/lease 与 late released dispute 属 N2b-3b/N2c，不宣称已解决。

## 实际测试与结果
隔离 N2b-3a/test-home、test-tmp，每 case 新 workspace/story/allocator。首轮12/12 PASS，shell11.558s；之后加 SQL owner/choice trigger 与4个反例，并修正测试静态 DTO 字段类型推断（首次 tsc 测试文件有4个字段类型错误，已修复，不隐瞒）。最终专项16/16，shell11.851s/runtime11729.535386ms；TypeScript strict noEmit PASS1.487s；Agent npm run build PASS4.074s；专项+构建组合17.45s。完整定向回归152/152（新16 + N2b-2 17 + N2a 11 + N1 29 + 原 store/gate/task36 + 原 revision15/artifact28），0 fail/skip，shell32.722s，runtime32600.828553ms，exit0。原历史回归是基线测试，不等于全部新整数对应负例已移植。
| 新专项 | 结果 |
|---|---|
| 两个 Segment 竞争 writer CAS、迟到 success 历史、重开 | PASS |
| 局部修订/传递替换/独立分支/连续 hold | PASS |
| queue 等待/终端解除/晚到 dispute 重开 | PASS |
| pending→cancel CMD replay 与冲突 | PASS |
| unknown dependency/coverage 变化不猜测 | PASS |
| Candidate bytes 校验/预留 V/显式 CAS/replay | PASS |
| Candidate introducing Plan → changed Shot/unchanged Shot/restart | PASS |
| stale candidate/wrong V 拒绝 | PASS |
| completed camera 原 immutable Plan 保留、目标改动失效 | PASS（受控 bytes、真实 Plan 校验，不是 Blender 推理） |
| 真实 SQLite trigger 故障，artifact publish/revision rollback | PASS |
| CAS-only parent 不继承旧来源争议 | PASS |
| 正式 Store 拒绝专业/GPU | PASS |
| fixed completed A/SHA 不自动重绑 | PASS |
| 显式旧输入在 own output replacement 后传播 dispute | PASS |
| 替代成果完成后旧 terminal competitor dispute 仍阻断 | PASS |
| Candidate no-op 不发布、不写 command receipt | PASS |
命令：canvas-agent/node_modules/.bin/tsc --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --skipLibCheck src/director-domain/integer-revision-store.test.ts；npm run build；node_modules/.bin/tsx --test src/director-domain/integer-revision-store.test.ts src/director-domain/integer-execution-store.test.ts src/director-domain/integer-store.test.ts src/identity/identity.test.ts src/identity/allocator.test.ts src/identity/allocator-concurrency.test.ts src/director-domain/store.test.ts src/director-domain/gate-store.test.ts src/director-domain/task-store.test.ts src/director-domain/revision-store.test.ts src/director-domain/artifact-store.test.ts。N2b-2 真实多进程 claim/send、publication CAS/COMMIT kill 与 N1 8进程 320事务1600ID均重新通过；新 artifact competition 测试为同进程不同 executor 的已发送竞争，尚未做新 artifact 独立进程 SIGKILL，N2c 联合门。未运行真实 GPU、H3、Codex、Blender，未启动新服务。

## 冻结及保护
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2b-3a/：
- N2b-3a-source.patch SHA256 dd0b8a9db25b7f19a4599526a8484e0346340907ef5ee4de1111cba70ec44927，reverse check PASS；source-manifest.json 0b1ef6df30b2b5936f037b901e9bc6f13b1dcba58bfc041ca98408b038a4c765（7文件），before/ 为前4文件，与N2b-2累计清单一致。4057基线路径4053不变，4预期修改、3新增。复现 HEAD→N0→N1b→N1c→N2a→N2b-2→N2b-3a，依序 apply --check/apply。
- first.log ed6bccc94d1972f42f204c7fd06511aace642a045ffab0adc6bf7f75d521c13d；targeted.log bcb5d31e0708a0f0caeda8a527bcbb29346f10794b2346e1dc84790091410170；regression.log 5204e77e0852ffb93d6b84cf2bd0831244db06d01b936fcb942b270e0fdb0f0b；typecheck.log 3312a8a2572b0eddee5b7815157f6f79aedb48617a90c2f1ef27a7754b31f99b；build.log 116901dd41f0f96801572083d8ae00a757c20dc70de6d8285fa6240225efeb82。
- 原 I4c 4045/4045 路径一致；N0 保护275/275一致，protection-recheck.json 74009cd4f08ab0276570db443b38816c45d12d03cb25c7c901b24a0a6bd52cb6（不含 browser profile/volatile lock/shm）。正式新 environment 仍空，原3000/17373/8190、3317/17467监听，3324/17474未启动。无 Git commit/merge/deploy、异机备份。
## 下一步
N2b-3b：基于同一 revision store 实现 workflow grants、manifest/approval B、真实/模拟 lease、A permit、role/Gate/real receipt/settlement；修订继承仅明确 workflow scope，不继承 batch/lease；动态来源争议、gate-only 变化使未发 claim 可证退休，真实已发/unknown 不释放；完整 budget/retry/late released dispute、跨 scene Gate 负例。扩展 manifest 同一 builder，professional artifact simulated 标志由实际 permit 决定；N2b-3c 完成 Take/Blocking/media 证据，N2c 完成 namespace/registry/真实 adapter、去掉 base/legacy bypass 与新 artifact 并发/恢复联合验收。无真实 GPU 授权，不自动生成。V14 fresh-only、task-level candidate V、不可变初始 applicability 与动态观测、scope choice CMD、fixture 授权为本轮工程细化；未完成的边界必须在后续验证，不宣称整个 Director Ready。
