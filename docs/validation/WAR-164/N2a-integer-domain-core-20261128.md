# WAR-164 · N2a 整数 Director 核心 Schema 与领域存储
日期：2026-11-28；Eric；结论：N2a 核心实现 PASS，尚非完整 Director runtime 切换。依据 D2、N1a 与 N1c 已冻结契约；用户授权重构多态对象、Version、Plan/Shot、新 Schema，保持归属、CAS、Gate。

## 基线及审计
实施树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128；HEAD 1af62f7281e4db99d7d4e225de80d911a5289067；依次 N0 full-baseline.patch SHA256 8b94d9b749290a7778ccada969600663209c12044c275241d5199a4559c9e1a4、N1b-source.patch 0a2345caee15b2c685310c3986e09bcd37a50ed302126f16c17834a1efb34ded、N1c-source.patch d69b62c8b1ca01f97dc80b58fb5a8ce01aa2f134233ea68d81748b2a37c5a3e5。N1c reverse check 通过。实际只读 frozen WAR-159/I4b1b-gate/story/domain.sqlite，immutable=1，schema V11；37 表、64 FK 约束，完整 DDL/FK 和处置清单保存在 N2a/legacy-schema-inventory.json。
- N2a 替换核心 10 表：projects, blobs, objects, versions, publications, submissions, plan_revisions, plan_reviews, plan_decisions, shot_projections。新增 edit_reservations, decision_reservations, risks, risk_versions 四表，合计14表；均围绕同一整数身份，预留不是第二主键。
- business_ids 在新 schema 不存在；revision_projects 的旧迁移标志由 N2b/N2c 确认是否移除。其余25张旧表为执行、修订、授权、产物、Take、证据（逐表见 inventory），N2b/N2c 接线。此处不是已经完成37表重构。
- 真实 WAR-35 adapter 原始 fixture cross-shot-once.example.v0.1.0.json：SC1 同时作为 planId/sceneId、V1 revision、S1/S2 shot。实际 plan SHA 9a79310aa2b8359c06a9018f8e5786c65ce5560c09969bb95f01e066e23fe1b7；两 shot canonical 2409/2494 字符（探针 Python len）；真实 review/decision/evaluate 均通过，intentA=true,shotB=true,wholePlan=true。直接 python import rfc8785 不可用，但实际 frozen gate_adapter.py 自带固定依赖路径，真实调用成功；未安装或改变依赖。

## 实际实现
新增 infinite-canvas/canvas-agent/src/director-domain/integer-schema.ts、integer-store.ts、integer-store.test.ts；package.json test 追加单测。新整数核心是后续整体替换的中间阶段，不是兼容/映射层；现有 DomainStore/TaskStore/RevisionStore/runtime 未切换，不修改旧源/数据，不启动服务。
- 新 schema application_id 0x434c4432，user_version=12，STRICT。显式 create 只接受新空故事目录；constructor 先 readOnly 检查格式，拒绝 V11 等，不隐式迁移；数据库绑定 canonical workspace/story root。每故事 DB 单一 projects row；StoryId 与 CanvasId 可同数。N2c 负责全 Workspace registry、Canvas ID 一次性绑定、真实恢复/迁移 authority；当前 create 是 trusted provisioning，高水位检查不能代替全局唯一 Canvas 注册。
- objects PK(story_id,kind,id)，固定 parent_kind 约束：entity/scene 无父；shot/segment→scene；take→segment。跨类型 current_version FK、版本 owner/parent FK；versions.id 独立 V，局部 ordinal 与 publication seq 独立。业务对象不可重新绑定/删除，版本及发布记录不可改删。实际 ID 由 N1 allocator 分配，不由 caller 选数字。createObject 需 user capability。
- reserveEdit 在同一 allocator 批次分配 CMD/V，写入与 story/kind/object/expectedParent 绑定的不可变预留；只有 entity/scene 的可信适配器允许正式写；shot 是 Plan 投影。commit 用已预留 CMD 精确重放：同内容返回原结果、冲突内容拒绝、CAS 检查 stale；内容相同不新增版本，预留 V 留空。完整 SHA 内容寻址沿用原 ProjectBlobStore；它的 import 来自旧 store 模块但没有实例化旧 DomainStore；N2c 可抽离共享 blob 实现。版本/投影/发布/command receipt 在同一业务事务内提交；allocator 独立提交允许空号，orphan blob 非正式版本。
- Plan identity = SC，revision = V；在服务边界强制 canonical SC/V/S 引用（非补零、非 UUID、无映射）。现有冻结 WAR-35 Python gate_adapter.py、RC4 文件、JCS/hash 规则原样复用；JSON 原 contractVersion 保留，严格整数身份 profile 由新核心/DB schema 12 区分，未来 N4 外部 API 的数字/短引用形状仍待接线。不改写历史 fixture。Plan 的 shot 先由可信用户路径 createObject 分配到对应 scene，随后在 canonical Plan 用 S 引用；拒绝任意/重复/跨场次 S。预留 V 在 commit 前用于冻结内容；语义等价忽略 revisionId，保留原 V。变更投影通过真实 Python closure，内容不变保留原 shot V，重排更新 position/coverageSha；移除/未解析 shot 的 current_version=null，历史保留。未新增平行 Plan 对象/shot hash ID。
- Gate 继续原独立 reviewer/user capability、真实 validator、review cumulative/immutable history、decided scope 禁止补填、版本绑定的 decision、风险预留与 exact RK/RV 关联、当前 Plan bytes/target SHA 检查。DEC 分配后绑定 scene/version；review history 和冲突/拒绝不能由 caller seals 替换；硬冲突即便条件批准也阻塞，换版不继承批准。reserveRisk 可保留同 scene RK 并分配 RV；跨版本自动 carry-forward 本来不在现 entry 支持，未新增。Gate 现在仅 creative gate：未实现 Task/Attempt provenance 与 revision invalidation，不能用于真实调度或声称执行已授权。
- 每次新领域事务检查 allocator recovery fence，避免已预留 CMD 绕过恢复阻断；已观察 marker 的旧 handle 永久拒绝，离线恢复后必须重开。完整真实 story registry/浏览器恢复和可信 floor 接线仍待 N2c/N3，N1c 静默回滚边界不变。

## 验收与结果
Node v24.18.0、SQLite 3.53.1、TS 5.9.3；隔离 N2a/test-home、test-tmp，每 case 新 fixture workspace/story，真实 Python 冻结适配器。首轮8/8（12.813s shell）；补充恢复阻断、投影损坏回滚、缺项/冲突 Gate，最终新核心11/11，N1 identity29/29，原 store7/7、gate13/13，总60/60。组合 exit0 runtime22.36s，测试16.934s shell；独立测试类型检查1.362s、Agent build3.998s 均通过。
| 新核心验收 | 结果 |
|---|---|
| Story/Canvas 同号，5类对象同号，跨类型、父级、story/canvas 归属拒绝 | PASS |
| 两预留竞争 CAS、幂等重放、冲突 payload、相同内容、历史可读 | PASS（单进程竞争，旧 store 的真实双进程回归另通过；新 core 多进程 CAS 尚待） |
| 旧 V11 fixture 只读拒绝且文件字节不变、复制 DB 到错误 root 拒绝 | PASS |
| SC/V 真实绑定；稳定 S、局部版本更新、重排 coverage 变化、移除历史 | PASS |
| 伪造 S/V、跨 scene、重复 shot、嵌入审批、重复 JSON 键拒绝 | PASS |
| 独立审批权限、真实双 Gate、版本隔离、重开及决策重放 | PASS |
| exact RK/RV reservation、条件审批、硬冲突拒绝 | PASS |
| SQL FK/quick_check、cross-kind current V、cross-scene shot、不可变历史反例 | PASS |
| 恢复 fence 阻断预留 CMD，解除后旧 handle 仍拒绝、重开成功 | PASS |
| 损坏已有 shot blob 时新 Plan publication/当前指针回滚，修复后重试 | PASS |
| 缺失检查不能事后补填、冲突拒绝、validator outage fail closed | PASS |
命令：canvas-agent/node_modules/.bin/tsc --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --skipLibCheck src/director-domain/integer-store.test.ts；npm run build；node_modules/.bin/tsx --test src/director-domain/integer-store.test.ts src/identity/identity.test.ts src/identity/allocator.test.ts src/identity/allocator-concurrency.test.ts src/director-domain/store.test.ts src/director-domain/gate-store.test.ts。未运行真实 H3/Blender/Codex、完整旧执行/修订回归、正式 Web/MCP 集成。未证：新 core 并发 publication/crash、实际执行 provenance、任务动态阻塞、跨故事 allocator/registry creation authority 及恢复、真实新环境。N2b/N2c 应延续这些验收门，不能以11/11代替整个 Director ready。

## 冻结与保护
证据 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2a/：
- N2a-source.patch（相对 N1c）SHA256 bbc607f0d8a45d49ee602bde1f9b193830bd41fc205b17b868dd62924e5b7aa5；reverse check PASS；source-manifest.json 4317d820dc08bcde262cb60379348c4f249ccf0d973352e7a265804e0b45509e。N1 4051路径除 package.json 一致，新3文件。冻结复现顺序 HEAD→N0→N1b→N1c→N2a。
- legacy-schema-inventory.json d260683e17f69dcb418f033ea31f5de89a00afc5d9a43a44a02dc60432fe1239；core-first.log 26ce85bc852637729c71e06d7f438c367b344cef62d2c8515d87f157ff8bbeaf；core-regression.log 7829afa848721ab43ca426fe5389f77518051b93405932d653518c0aceaf47d4；typecheck.log 92eaccf4757803500450617466b89c197fe6e058cc4e20c2bef98cd1a37c68fd；agent-build.log c629ac239d3b8746d05959c9b747e7b96f55770d6c3d4eec0a34e2a887988906。
- 原 I4c 源码4045/4045一致，N0受保护275/275一致，protection-recheck.json 807040c4a6feea5373ce794452a9ee226dbab28f3828f158d8e6126e9adac62d；不包含活跃浏览器 profile/volatile lock/shm。正式 WAR-164/environment 仍为空，原3000/17373/8190、3317/17467监听，新端口未启动。无 Git commit/merge/deploy 或异机备份。

## 下一步
N2a 在核心独立验收边界 PASS，整体 N2 未收口。建议 N2b-1 先完成执行身份契约和逐表 typed FK 设计（process/task/attempt/command、task inputs/deps、artifact/version owner、revision edit/blocker、authorization/batch/lease/permit、take/evidence），检查真实 executor 的 Attempt/request 一对一和 external receipt/recovery，避免盲目合并 Request；随后 N2b-2 实现执行底座，N2b-3 修订失效/授权/证据/Take 及定向回归，N2c 完成 registry/路径/恢复与整体新 runtime 接线、真实独立实例验证。阶段拆分为本轮建议，未扩大授权。保留原运行路径仅作冻结基线，最终整体切换必须移除旧业务身份及映射，禁止永久双系统。