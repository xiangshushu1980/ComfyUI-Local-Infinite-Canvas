# WAR-164 · N2b-3b 整数执行授权、资源和预算验收
日期 2026-11-28；Eric；结论 N2b-3b PASS（独立新整数授权底座、受控模拟及 real-mode verifier fixture）。不代表已接真实 Hive/ComfyUI/native adapter 或正式 runtime。用户授权 Workflow/Gate/Batch/Lease/Permit/预算及回执授权重构和定向回归，明确不调用真实 GPU。

## 基线和实际改动
隔离树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067；N0+N1b+N1c+N2a+N2b-2+N2b-3a，前置 N2b-3a patch SHA dd0b8a9db25b7f19a4599526a8484e0346340907ef5ee4de1111cba70ec44927，reverse check、manifest7文件通过。实读原 authorized-store.ts、task-decisions.ts、integer execution/revision/core schemas/store 和原授权测试。未改旧执行路径。
新 schema V15 fresh-only（application_id 0x434c4432），V14 34表 +5表=39：workflow_grants、generation_batches、batch_manifests、resource_grants、attempt_permits。实际修改 integer-schema.ts、integer-store.ts、integer-execution-schema.ts、integer-execution-store.ts、integer-revision-store.ts、canvas-agent/package.json 六文件，新增 integer-authorization-schema.ts、integer-authorized-store.ts、integer-authorized-store.test.ts 三文件。仍共享同一个故事数据库、Workspace allocator/Blob Store。无独立 Permit ID、无 UUID 映射；B、CMD 为 allocator 整数，Lease 是外部 opaque identity。

## 实现契约
- Workflow 用户明确审批 task scope、process digest、trusted role/executor/policy/target/result kind。统一 CMD 预留与 receipt；重放同 CMD 同 payload 返回原结果，跨操作/故事/任务/冲突拒绝。processDigest 取已冻结 start-process command digest；workflow grant 不可改删；修订只复制旧 task 的明确 workflow scope，不复制批次、lease、permit。新 schema 无 managed legacy 旁路语义；N2c 仍须把旧/基础类收束为内部，不可从 API 直接实例化或绕过最终授权 store。
- Gate 绑定正确 target 所属 scene/current Plan V，实际冻结 WAR-35 Python 双 Gate 验证及历史 Candidate/Shot provenance；gate-only 也冻结 exact gateVersion。将原 gate evaluator 拆为事务内 helper，避免 SQLite nested transaction。当前角色/资源允许列表来自 trusted config，不从 caller task 字段自动赋权。local 专业 task 不受 GPU batch/lease 约束，但需 explicit workflow。manifest v2 增 gateVersion、executionMode；requestSha 含 A，batch manifestSha 不含 A。预览不授予任何权限。
- B 用户批准绑定完整确切 UTF8 manifest JSON/hash、actor、maxAttempts、retryAllowed、releaseNotAccepted、mode；唯一 story/task/manifest，重复 CMD 幂等，新 CMD 对同 manifest 不叠加。已实际发送的任务不能通过新 manifest 变相追加预算；真实模式每 T 一个 B、一次 nonretryable attempt、不可 release；模拟模式可明确许可 retry/release，未发且 Gate 变化的同 T 可按新 manifest 重新审批。上述防叠加和 fresh-only 是本轮保守工程细化，非扩张真实生成授权。
- Lease 原始外部字符串、owner/resource/expiry/manifest 精确绑定，真实与模拟 mode 互斥；真实只接受 trusted verifier 验证，发送前再次验证，合法同租约续期只允许 expiry 单调变化，身份不变。新 lease 必须有当前匹配 batch/Gate/workflow。每 lease 只允许一个 A permit（唯一约束），过期的 unknown 仍占用资源，不能因超时重新发；同 story 跨 executor 资源互斥。跨 story/Workspace shared backend slot 及 namespace 仍留 N2c。
- Claim 同一事务写 A frozen request + permit，FK 验证 A/T/B/Lease/manifest，mode 一致，预算根据未释放或 disputed 的 permit 实时计数。beginSend 重验完整 facts、scope/Gate/manifest/permit/budget/live lease/slot；最多一次 intent。recover 不重发，已发转 unknown，Gate 换版或来源失效且可证未发时退休；未发 lease 过期暂保留以便合法续期。统一 cancelClaim/settleAttempt hook 接入用户取消、修订、产物替换、恢复及发送前退休；仅 proved unsent 或确证 notAccepted 且批次 release policy 允许时释放，SQL guard 拒绝 active/未授权 release。
- retry 只接受 latest exact notAccepted、原模拟 batch 授权 retry、当前输入/Gate/manifest/预算、无争议；下一 A 需新 lease；未知状态不重试。已 release A 出现迟到矛盾回执仍计入 budget，动态阻断后继与已完成成果（包括实际消耗来源）。双 user/resource capability 可对已有 immutable terminal receipt 的准确 SHA 进行有限人工确认，追加 reconciliation note、引用单调 resolution_note，原 receipt 不改；external identity mismatch/collision 保持冻结，不接受普通确认。回执重放保留历史冲突记录。
- generic simulated GPU receipt/reconcile 只允许模拟配置+frozen simulated permit；real receipt 独立 trusted native entry，要求原 real permit/manifest、exact ComfyPromptId、仅 success/failed，不接受 gateway/其他 ID 或 generic receipt；不要求终端时 lease 仍有效，因为计算可能已结束。real adapter 的实际 backend history/graph/media verification 尚未接线，fixture real verifier 仅测试入口契约，不能作为真实 H3 或 GPU 验收。回执适用性重新检查 Gate/workflow/role/permit/预算、冻结请求、动态输入及 CAS，不以新 Gate 代替旧冻结版本。真实来源/媒体判定 N2b-3c/N2c。
- artifactSimulated 从 GPU permit mode 取得；local 产物不是 GPU simulation，fixture bytes 仍不能宣称真实专业推理。Gate 变化后旧成功历史可读但不能直接用于当前选择；Take assessment/selection 的当前 Gate 与证据校验留 N2b-3c。

## 定向回归
隔离 N2b-3b/test-home/test-tmp，新 fixture story/workspace/allocator，实际 Python Gate。首轮13/13（41.786s shell）。首次测试文件 tsc 有 simulated DTO 字段错误，已显式类型化；首次累计181项180通过、1失败（新增双进程探针生成 JS 换行转义错误，子进程未执行竞争，非业务通过）。修正测试 worker 为 String.fromCharCode(10)，独立双进程1/1（3.513s），完整重跑 181/181、0 fail/skip、shell48.761s、test runtime48644.428412ms，最终 tsc strict noEmit1.527s、Agent build4.086s、包含单独探针与编译组合实际57.93s exit0。原失败日志保留。
新专项15项：
1. Workflow exact role/scope/digest/command、Gate、batch replay、manifest 和 permit 完整链；
2. 跨 scene Gate/未配置 role 拒绝；
3. Gate-only current dual Gate + frozen V；
4. Lease 过期/合法续期、unknown 占用、重开、终端记录；
5. notAccepted release、新 lease retry、迟到冲突预算回计、双权威确认、再次冲突使已完成 Take 不适用；
6. no retry/release、batch stacking 拒绝、未发 cancel 预算按策略；
7. Gate-only 未发旧 permit 退休、新审批不当作 retry；
8. 来源争议未发退休及允许 release；
9. 已发来源失效 unknown 不释放、迟到结果仅历史；
10. 修订继承明确 workflow，未继承 batch/lease（本用例为局部 compiler T，完整新整数 GPU revision chain 的新 Take 及选择后续补证）；
11. disabled/mode mix 拒绝；
12. real-mode verifier fixture：单次不可重试、lease 重验、禁止普通回执、过期后 native terminal、opaque prompt 绑定；
13. external identity dispute 禁止有限确认、SQL 拒绝 active permit release；
14. 已发旧 Gate 即使新 Gate 已审批也不能发布旧 Take；
15. 两个真实 OS 进程、不同 executor、同一 story 模拟 gpu:0 竞争，恰一个 permit、总预算使用1，FK0。
累计：新15 + 原授权14 + 前阶段152 =181。前阶段真实多进程 claim/send、CAS/COMMIT kill、allocator 8进程1600ID、原 revision/artifact 均重跑通过。原旧测试不是新整数全量等价证明。
命令：node_modules/.bin/tsc --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --skipLibCheck src/director-domain/integer-authorized-store.test.ts src/director-domain/integer-revision-store.test.ts src/director-domain/integer-execution-store.test.ts src/director-domain/integer-store.test.ts；npm run build；node_modules/.bin/tsx --test src/director-domain/integer-authorized-store.test.ts src/director-domain/integer-revision-store.test.ts src/director-domain/integer-execution-store.test.ts src/director-domain/integer-store.test.ts src/identity/identity.test.ts src/identity/allocator.test.ts src/identity/allocator-concurrency.test.ts src/director-domain/store.test.ts src/director-domain/gate-store.test.ts src/director-domain/task-store.test.ts src/director-domain/revision-store.test.ts src/director-domain/artifact-store.test.ts src/director-domain/authorized-store.test.ts。
无实际 Hive 请求/Lease、真实 GPU/H3/Codex/Blender，无新服务启动。

## 冻结与保护
证据 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2b-3b/。
- N2b-3b-source.patch SHA256 59ed3b6f641a7d296a75bdbc7293194bccd75d0b6eee199c42662a30363964f9；reverse check PASS，source-manifest.json af5bd53626abe7a68842259adc4ab362dcf8be635410478b86c58698e256c595（9文件），before 原6文件与累计 manifest 一致。4060基线路径4054不变、6预期修改、3新增；复现 HEAD→N0→N1b→N1c→N2a→N2b-2→N2b-3a→N2b-3b。
- first-typecheck.log 3a263cfc3d2e4305953b74009536c90e3fb69a7869e93eab3d775dac9da7d719；first.log 8fef81c4f665614155cfec657f647de4e1847aaa2833c21696ae400f962020b0；regression.log e4c23eb623596caf48debd36f1fae8a7e2a3010431f0069a2c691fdb26d283b8；concurrency-recheck.log f03297e178c4c3c94f86a33bcfe7459db1c990a9257ff46a377874ff2339a46d；最终 regression-r2.log 17cab316187f1bba246ea94bd06adf4b375402d4d37842acfdf12ee27a99b517；final-typecheck-r2.log 61baadaea1481def944171e315b49609102e5925d230350ee599a951f8350eff；build-r2.log 17fff365fe74a3673bc5d5e81f68502575557339ea3d292e603322e3c2ec22dd。
- 原 I4c 4045/4045、N0受保护275/275一致，protection-recheck.json 74009cd4f08ab0276570db443b38816c45d12d03cb25c7c901b24a0a6bd52cb6（不含 volatile lock/shm、browser profile）。正式新 environment 仍空；原3000/17373/8190、3317/17467监听，新3324/17474未启动。无 Git commit/merge/deploy、异机备份。

## 下一步
N2b-3c：整数 Take assessment/technical media evidence、用户选择 CMD 与当前 SEG/V/TAKE/V/A 绑定、BL blocking bundle/证据引用与重放、完整新整数 Segment→Take→revision 新 Take/不继承 budget→选择/动态失效及跨 scope 负例，复用真实已有媒体或受控 fixture，不生成新 H3；区分真实媒体技术评价与受控 real-mode receipt。N2c 完成实际 adapter/worker/sidecar, resource namespace/跨 story slot/registry/恢复、去除 base/legacy bypass、新 artifact 独立进程故障、整个 runtime 真实集成。当前工程限制包括真实 adapter 的验证调用契约、只证同 story GPU slot、真实模式不可追加同 T 批次、有限双权威确认未用 CMD（证据 note 序列及 immutable receipt SHA 约束；该 operator 路径在 N2c 映射时须明确 authority）。未测试真实 GPU 或真实媒体生成，无新增真实授权。N2b-3b scoped PASS，不等于整个 Director ready。
