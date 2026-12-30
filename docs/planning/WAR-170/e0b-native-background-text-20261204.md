# WAR-170 E0b · 真实模型与最小后台文本接线（2026-12-04）
状态：E0b 的真实模型与有限 Director 后台文本验证 PASS；E0 总体仍未通过，下一步 E0c 专业角色/Coordinator 适配和最小可见产品接线。本报告接续 e0b-development-entry-recovery-20261204.md，原报告/原始证据不覆盖。

## 1. 实施
用户已完成正常 ChatGPT 登录并授权继续 E0b。Eric / kshell@live.cn，主线 war-159-i4e-v1-20261204，从 ab86b26 至 5d40c4f39dd7db28f7387b96512dd4752c0361a0，8 文件，269 insertions/5 deletions，工作树干净。没有新 worktree、数据库、Agent 进程或 GPU。先前 401 变 400；源码核对现有桥 validateRawRequest 不接受 max_output_tokens，而原生 SIWC CallScript 未传此项；仅修正 probe，未改认证、桥或 CallScript。第二次真实 Luna 请求成功，实际读取 SKILL.md SHA256 2eefb078fa6d12b15f9283032b8009869f362ce0ff1948793949e1cc6f771977；assistant/tool/assistant，stop，1254 input +83 output=1337 tokens，6024ms，cache read=0。

新增 server/src/models/director-text.ts：有限 Director 文本适配，原生 ai@7.0.155、@ai-sdk/openai@4.0.104，复用 findChannelGroup 和已保存 SIWC 渠道、Responses 参数（medium），不复制订阅认证或凭据；用现有插件 skills.json 的真实 SKILL.md 作为明确传入的唯一只读工具。依赖从既有 lock 解析：第一次 pnpm add --offline 因缺离线 meta 未成功；将已锁定版本加入 server importer 后 pnpm install --offline --frozen-lockfile --filter @infinite-canvas/server --ignore-scripts 通过。未联网取新依赖。
- startLocalServer 可选 directorTextSkill（未配置不开放新入口）；HTTP 复用 /api/models 同源约束，POST /api/models/director-text 返回 202，GET /api/models/director-text/:projectId/:threadId 读状态。
- 两个有限运行槽，独立 AbortController，脱离 requestSignal；projectId/role director/model/group/Skill SHA 绑定，threadId/runId 与 expectedRunId 冲突校验，同 runId 同 fingerprint 返回既有状态，重复或不兼容拒绝。现有 privateConfig 每个线程一个运行状态记录；完成后通过现有 writeChat CAS 保存原生 ArchiveThread 及实际 messages/contextMessages、items、用量。父会话已完整保存上下文可 fork、记录 forkRevision，拒绝缺失/不完整 tool pairs 与媒体；默认无业务写入。服务关闭等真实中断记 interrupted，重启不自动重放；未声称崩溃无损续跑。
- 既有开发 host.mts 加载主线插件 Skill snapshot 并传入可选配置；核实 3000 clients=0、旧 Director tasks=0/attempts=0 后仅正常重启 canvas-lab-web.service，旧 lock 正常释放，现有 SIWC 保持运行。3000 /health 正常，原 workspace 保持，原生画布 7 节点可见。不启独立 Gateway 或旧 Agent，不动自启或正式版本。

## 2. 真实浏览器/后台证据
使用既有普通测试画布 c6hGX_2qeNf2YRsKGjoPG（非《最后一封信》）。Playwright 真实 canvas.localhost 页面同源 fetch 提交，不是普通聊天 UI 控件。首次 202/running 后关闭整个浏览器 context，后端状态仍 running、health clients=0，之后实际 Luna 完成并持久化 native archive：user/assistant/tool/assistant，Skill 工具一次。再重开画布，主会话继续与 Side Talk 同时返回 202/running，真实两个运行时间区间重叠，另一个同主线程请求被 THREAD_BUSY 拒绝；关闭 context 后立即 health clients=1（连接回收有延迟，未证此时为零），两任务正常完成，后续 health clients=0。重开真实画布读取原生归档，断言两个历史具有原始前缀、互不含另一分支 prompt。非重放/非重新提交。
|任务|thread/run|耗时|input/output/total tokens|工具|
|---|---|---:|---|---|
|初始化|f54d99b0-abb6-40d2-a0e7-0cb1702cc4b1 / 1878e647-c495-42a8-906b-dbb81274cd7a|5334ms|1336/114/1450|Skill x1|
|主继续|f54d99b0-abb6-40d2-a0e7-0cb1702cc4b1 / a8deca29-092c-47dd-8115-85db9fa14ccf|2160ms|1331/37/1368|继承|
|Side Talk|fd5b0e6b-b582-43fe-9915-1b619a5af2bb / a3ce1a80-2417-4040-87ee-76c6dc1e9634|2930ms|1325/50/1375|继承|
forkRevision 707ba43ae6c5189b1f9695df2155193ce428d56b5bd3442a134c538609f1ce6e；main/side startedAt 1796385557174/1796385557195；finishedAt 1796385559334/1796385560125。三个 cacheReadTokens=0；不宣称缓存优化。真实成功共四次（SDK probe + 三次 server），5530 tokens。没有 Terra 重复测量。
证据目录 docs/validation/WAR-170-E0b-20261204-yrDzCK/：
- luna-after-login.log 400 原始；luna-after-login-r2.log SHA 4c9295542c8275108a26b76bafed69e7853b7b3cbce1ddadad2fbfca50fffc66。
- director-text-live.cjs、director-text-live.log SHA 1b4975df215f01366119ea9d91b5db044cc8b030e29f3d5a17a3a23ce73ff232；脚本记录 exit=0，DCR 外层 read_process_output 另显示 exit code 1，与脚本报告不一致；以实际终态、归档断言和生成结果 JSON 交叉验证。director-text-live-result.json SHA 956ff5722af148c7993384527e95a1d4b065a4852d5ad3286de58a30b0a8d65e。
- director-text-test.log 2/2 PASS，完整/残缺/孤立/错 ID 工具对、媒体拒绝，临时 fixture 核对中断恢复不重试、错项目/不兼容/重复冲突/无完整 fork；server-regression-r2.log 22 PASS 19 SKIP 0 FAIL，14644.78ms。新增 adapter/test/route 严格类型检查 PASS；含 http/index 的扩大检查在未改动 models.ts:153 的 HeadersInit 报错（保留原日志，未断言全工程类型通过）。CLI 使用同 esbuild entry/external 的内存构建 PASS 1759309 bytes；未重建整个前端或覆盖当前 dist。之前 E0a Web 23 个类型错误、Director 112/112、Workbench 224/224 等仍按原报告。

## 3. 未证边界与下一步
E0b 限定 PASS，真实后台技术路径成立。仅 Director 单个 Skill 只读工具，尚未与原生正常聊天提交/UI 生命周期、所有画布 SDK 工具、剧本/实体角色、知识交付、任务/版本/写入绑定及 Coordinator 实际 executor 接线；没有完成整个 E0/A06/A10。只持久化完整 turn，不是逐 step checkpoint，分叉用最后完整已保存的 turn；没有运行时流式状态 UI、暂停/继续产品机制、服务崩溃在途恢复或业务执行。旧 SC-RIVER Resume 无 contextReader 的缺口仍在，不伪造《最后一封信》知识。普通聊天与服务端托管线程的单写边界须明确（当前 CAS 防止同时覆盖，但原 UI 可对已保存线程再次发送；未建立产品单入口），后续最小接线需维护角色/版本/任务及真实工具权限。当前文本适配不等同新通用 Agent 框架，未启新的 Codex 或 Astra 审阅（限只读且无认证重写）。
E0c：读取本报告及冻结 P5 §3–5，沿主线把实际 DirectorTextRuns 提炼为现有 Director runtime/Coordinator 可调用的有限专业文本执行端口，明确托管 thread 原生聊天入口/归档单写、角色 Skill/工具配置的同一来源、项目与任务绑定；只接最小可复用的业务读/写适配及安全点。避免扩展独立框架或复制 UI，必要时以现有 native plugin SDK 与现有 domain/task 层为主。定向补测 coordinator 真实调用及角色配置，重大架构/权限缺口才 Astra 审阅。E0 技术门收口后立即 E1 真正剧本分析和可视化；E1 不等待 NPC/全部交互完成。无 GPU，不重建环境。当前 E1–E4 未开始。
