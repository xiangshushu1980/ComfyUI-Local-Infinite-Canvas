# WAR-164 · N2b-3c 整数 Take 与专业证据验收
日期 2026-11-28；Eric；结论 N2b-3c scoped PASS。整数领域 Take 评价/选择、BL 注册/证据读取及修订闭环通过受控测试；不代表真实 Blender/H3 native adapter 或正式 runtime 已接线。用户授权复用已有媒体，不生成新 H3。

## 实际实现与基线
隔离树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067；N0+N1b+N1c+N2a+N2b-2+N2b-3a+N2b-3b。前置 N2b-3b-source.patch SHA256 59ed3b6f641a7d296a75bdbc7293194bccd75d0b6eee199c42662a30363964f9，reverse check 与9文件 manifest 核验通过。
新 schema V16 fresh-only，V15 39表+4表=43：take_assessments、take_choices、current_take_choices、blocking_bundles。修改 integer-schema.ts、integer-authorized-store.ts、integer-revision-store.ts、take-manager.ts、canvas-agent/package.json 五文件；新增 integer-evidence-schema.ts、integer-evidence-store.ts、integer-evidence-store.test.ts、take-media.ts 四文件。原 Take 媒体 CPU 校验抽取为共享 take-media helper，旧入口保持兼容，新入口不依赖旧 UUID Store。新 IntegerEvidenceStore 继承 IntegerAuthorizedStore，共用同一故事数据库、Blob Store、Workspace allocator。暂未替换 runtime。

## 契约与边界
- Take 以实际 TAKE/V/A、唯一冻结 Segment/V、媒体 SHA 与 scope 确认，绑定 frozen input 或依赖实际 result bytes/digest。技术评价由 FFprobe/FFmpeg CPU 完整解码与冻结 expectedMedia 检查得出；无效/不符规范媒体不得正式选择。技术和导演两种不可变 assessment 各自使用统一 CMD，绑定媒体 SHA；导演评价须 reviewer capability、可播放技术证据及具体 notes。技术检查不代表导演审片，也不证明新视频生成。
- 正式选择由 user capability、统一 CMD、预期选择 CMD CAS、SEG/V、TAKE/V、A、媒体 SHA、当前来源有效性、当前 Gate 与双评价共同约束。重复 CMD 同 payload 幂等；替代候选的拒绝不清除当前选择；历史选择与动态 applicability 分离。模拟 Take 默认禁止选择，fixture subclass 仅测试启用。真实选择还要求 real permit、ComfyPromptId 与 expectedMedia；真实 native history/media 校验仍由 N2c 接线。
- 场次无关修改可保留 Segment/Take 及其媒体；旧选择在新 Gate 通过前暂时无效。相关 Shot 修改产生新 T、TAKE，重新编译获得新 V；只继承原明确 workflow，不继承旧 B/Lease/Permit，重新审批新 batch/lease 后才能获得新 A。旧选择、视频、回执保留历史；迟到来源争议使已选成果失效但不删除可播放历史媒体。未证明任意旧输入能自动重绑，沿用 N2b-3a 的保守 dependency provenance。
- BL 使用 allocator 直接整数，不再 MAX ordinal/别名映射；blocking-bundle/2 manifest 绑定 SC/V、scope、sceneRevision、planSha、固定语义成员与实际 Shot ID preview（如 BL1/S3/preview），成员内容以 SHA/bytes 存入 Blob Store；注册需要 resource capability、accepted shot-evidence A、精确冻结 request/intent/Plan/Shot projection 和 bundle SHA，读取重验所有成员、绑定及 reopen receipt。相同 bundle replay 原 BL，不分配新 ID；不接受任意路径。新模式明确 fixture/verified；fixture 注册/读取仅测试 subclass，正式 verified 模式须 trusted blocking verifier 验证来源与真实 worker 证据，不能从 receipt flag 自证。未执行 Blender，未迁移旧 bundle 为新真实产物；N2c 将旧实际 SceneMap/worker/source/reopen/local-lens/pair 约束接入新整数契约，并验证真实 sidecar。此阶段受控 BL 证据测试并非真实 Blender 验收。
- 直接 evidence refs：A/request、A/receipt、A/artifact，B/manifest，TAKE/media、TAKE/review[/technical|director]，BL/manifest、BL/blend、BL/receipt、BL/reopen、BL/实际 S/preview 等固定成员；返回 SHA/bytes/historical，Take/BL 标识模拟/真实回执或 fixture/verified。取证不产生授权、无用户路径、无长 ID 解析层。缺失/损坏 bytes 拒绝读取并使选择失效，历史元数据仍可观察。Native A/history 等 sidecar 路径需 N2c 真实 adapter 接线，当前不伪造。
- 本轮工程细化：V16 fresh-only；BL bundle v2 用 content-addressed 成员与可信 verifier hook；复用旧媒体检查 helper；模拟选择及 BL fixture 仅测试 subclass。未请求生产 GPU/Blender 权限。

## 实际测试
隔离 HOME/TMPDIR，每用例独立 workspace/story。复用 WAR-159/I4c/story/native-h3/4fe1e6e6-1423-4ab3-93a5-3906756423b1/output-00.mp4，1,454,132 bytes，SHA256 36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb；ffprobe H.264 1024x576 24fps 192帧、AAC 251音频帧；真实 CPU decode PASS，8秒。测试 director verdict 是受控决策，不冒充用户视觉审阅，不改变原选择记录。
首轮8/8（34.475s shell）；补强冻结 Segment hash/bytes、缺失媒体的元数据观察、证据模式与大小边界，并增加选片后来源争议反例。最终新9/9；前阶段181+旧 Take HTTP/media3+旧 Blocking local/pair5，共198/198，0 fail/skip，test runtime50007.295576ms，shell50.139s；tsc strict noEmit1.830s；Agent build4.169s；组合 exit0 56.18s。旧 HTTP 测试仅隔离临时服务，不是新整数 HTTP 接线。
新专项九项：
1. 实际历史 MP4 解码、不可变双评价、正常模式禁止模拟选择；
2. 损坏媒体/尺寸 mismatch 拒绝选择；
3. 选择 CAS、拒绝替代不影响当前选择、replay/reopen；
4. 无关 Gate 编辑保留媒体、新双 Gate 后恢复选择；
5. 整数 Segment→Take→相关修订→新 T/TAKE/V/A/B→重新选择完整链，无旧预算/租约继承；
6. 直接引用、跨 scope、非 canonical/path traversal、损坏 bytes 阻断；
7. BL allocator/冻结 Plan/Shot/A/成员完整性/replay/reopen，fixture 拒绝进入正式模式；
8. verified BL 模式无可信 verifier 必拒；
9. 选择后来源争议使选择失效，历史可播放 bytes 与历史决定保留。
命令：node_modules/.bin/tsc --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --skipLibCheck src/director-domain/integer-evidence-store.test.ts src/director-domain/integer-authorized-store.test.ts src/director-domain/integer-revision-store.test.ts src/director-domain/integer-execution-store.test.ts src/director-domain/integer-store.test.ts；npm run build；node_modules/.bin/tsx --test src/director-domain/integer-evidence-store.test.ts src/director-domain/integer-authorized-store.test.ts src/director-domain/integer-revision-store.test.ts src/director-domain/integer-execution-store.test.ts src/director-domain/integer-store.test.ts src/identity/identity.test.ts src/identity/allocator.test.ts src/identity/allocator-concurrency.test.ts src/director-domain/store.test.ts src/director-domain/gate-store.test.ts src/director-domain/task-store.test.ts src/director-domain/revision-store.test.ts src/director-domain/artifact-store.test.ts src/director-domain/authorized-store.test.ts src/director-service/take-manager.test.ts src/director-service/blocking-local-contract.test.ts src/director-service/blocking-pair.test.ts。WAR164_MEDIA_FIXTURE 指向上述 I4c 只读媒体。旧回归非新整数全量等价证明。

## 冻结、保护和后续
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2b-3c/。
- N2b-3c-source.patch SHA256 13d083969d4f0b916a07f91acee8766faa049a7dc0fe247c5d3023a85f6ec26f；reverse check PASS。source-manifest.json 63c2cb00514859114a207746f85432bb84d4e5cbdc49656775f5048368231f94（9文件）；before 原5文件，与累计 manifest 一致。4063基线路径4058不变、5预期修改、4新增。复现 HEAD→N0→N1b→N1c→N2a→N2b-2→N2b-3a→N2b-3b→N2b-3c。
- first.log a5d32c0f1e675684b8ae63dcc420690e3ee9bcaaeb93a4cb2a0aa5b2887406f4；typecheck-first.log 817c22654916ba59227383d8ac308b98ece3224671718fe8b4bb61acc4a48e68；regression.log 46cd8029579a10949219c82930d56646515f60601c23c11818c00774cfb734e6；typecheck.log 9a900e3592ace697b889db73a053225ef0ed703729f6cf7e5e45a7f6244a8ae7；build.log ea245db8735369dd88fab146d7b0045977b5709c03fa0ce48d5897247cef325f。
- 原 I4c 4045/4045、N0 受保护275/275一致，protection-recheck.json 74009cd4f08ab0276570db443b38816c45d12d03cb25c7c901b24a0a6bd52cb6；原媒体 SHA 独立再核相同。保护清单不含 volatile lock/shm/browser profile。新 environment 仍空；原3000/17373/8190、3317/17467监听，新3324/17474未启动。无真实 Hive/GPU/H3/Codex/Blender，无 Git commit/merge/deploy、无异机备份。

下一步 N2c：建议先做 N2c-1 实际运行链清单与接线契约，将 V16 最终领域 store 接入可信 registry/authority/fence/路径/adapter，查明各旧 ID/path/hardcoded Shot/legacy evidence bypass 与跨 story 共享资源 slot、旧 worker/sidecar 需要改动；按实际复杂度拆 N2c-2 接线与 N2c-3 故障/恢复/联合回归。重点保留专业 camera/Blocking/local lens/pair/实际 H3 offline compiler/native receipt 的原验证语义、固定依赖/动态 provenance、资源租约/真实 unknown 恢复、同一外部资源跨 story 互斥、去除 base/legacy bypass；以受控真实进程及历史媒体证据验收，不自动生成新 H3。后续 N3/N4/N5/N6 未开始；不解除 WAR-159 阻塞。
