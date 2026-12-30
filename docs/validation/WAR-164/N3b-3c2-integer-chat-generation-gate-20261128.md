# WAR-164 · N3b-3c2 — 整数 CH/MSG/G 与受控生成执行门

2026-11-28；N3b-3c2 scoped PASS / N3b-3c remains In Progress。Eric DCR kshell 在线，隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + 累计未提交补丁。N3b-3c1 source 7/7 hash、reverse-check，阶段后before副本核对7/7。未部署、未修改生产画布、未调用真实GPU/H3/Codex/其他模型。

## 1. 实现与边界
- Registry schema4→5 fresh-only，新 canvas_generation_dispatch 表按 G 主键一次领取，绑定 C/CMD/namespace（registry_meta）/publicationSha/planSha/expectedRevision/epoch；SQLite FULL同步、BEGIN IMMEDIATE、唯一主键、不可删/不可重置trigger，只有 claimed→completed；完成保留resultSha，错误/失回执/重启不自动解除claim或重发。原allocator和Workspace lease/Registry权威复用，无新服务。openRegistry校验新增guards与claim provenance，旧版本拒绝。现有IDB schema3/Graph format3保持，新增chat/message及显式controlled generation plan语义校验；无mode的旧测试占位G可存但不可执行。
- CanvasGenerationHost仅显式安装mode=controlled adapter。先实际可信host读已确认graph，核对当前revision/epoch、同C的G、Registry published CMD和精确IDB receipt（重算SHA与原始G record），冻结plan（prompt、目标N、相关身份），再由operator capability原子领取。owner不能直接领取/完成。领取后再次实际读graph，变化则保留claimed不执行；无自动dispatch或retry。adapter只收到不可变计划，不读取变动后的节点内容；执行结果为受控摘要，不产出媒体。IDB与SQLite不是跨库原子事务，最后一次readback到adapter调用之间仍为已准入不可变快照语义，不宣称实时编辑与外部发送完全原子。真实provider资源/租约/外部幂等与恢复门需N4及相关专业实现；任意旧备份回滚后的防重需N3c-2证明，本轮只证明同一Registry/Profile重开。未做本新增gate的SIGKILL/断电切点、未实现未知claim解封及真实结果归档；不将claimed当作已发送或成功。禁止自动恢复执行。仅可信本机宿主及受控adapter（不是任意调用者提交proof JSON）。
- Store新增 create_chat/send_message/plan_generation，UI与Agent同action；CH title、MSG user text/typed CH和可选N引用、G controlled prompt与N；执行/status独立显式Store方法和Agent bridge，严格scope/revision/epoch。新整数页面增小型聊天与生成控制区，实际DOM操作；消息只保存，不产生assistant回复、不接真实外部会话。生成计划与执行按钮分离，查询原G状态，无随机ID/旧写路径。正式完整聊天面板、模型参数、专业Task/Attempt/真实推理、插件等未迁移；仍是隔离入口/Playwright受控host传输，不宣称N3b-3c完成或正式API/MCP接线。
- 首次脚本生成遇Python字符串转义SyntaxError，命令在写纯契约后停止；改独立authority文件重跑。首轮42/42通过但发现两个control使用相同React key=C1，修正为media:/chat: presentation key；最终增加5项检查含错误epoch、重置guard、无重复React key、旧registry版本门。保留首次源码片段及两轮实验。

## 2. 实际证据
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N3b-3c2/；先Agent npm run build，再web: WAR164_GENERATION_EVIDENCE=新不存在绝对目录 node tests/integer-canvas-generation-live.mjs。独立HOME/XDG、短TMPDIR、CUDA_VISIBLE_DEVICES空、PYTHONDONTWRITEBYTECODE=1、现有Playwright Core1.61.1/Chromium headless disable-gpu、Vite loopback动态端口、独立persistent profile、外origin阻断。adapter真实fsync追加controlled-effects.jsonl，并在写前核查实际registry claimed行及浏览器graph，不模拟真实模型调用。
- live-first 42/42 PASS 34245ms（React key警告保留）；fresh live-final 47/47 PASS36142ms，无重复key/unexpected pageerror。C1/N1/CH1/MSG1实际DOM创建，MSG1 typed CH1/N1引用，错误CH与字符串拒绝；错误CH导致reserved CMD5 gap不复用；G1 CMD6 rev5、G2 CMD7 rev6、G3 CMD8 rev7、G4 CMD9 rev8、G5 CMD10 rev10；final graph rev10/9 immutable records/1 edit，9 published CMD、1 reserved。保存G无自动effect，stale revision/epoch、错误scope、owner直接claim均拒绝，无claim。
- G1两个实际页面 UI+Agent竞争，恰好一次fsync effect，completed，repeat结果不增effect。G2执行后受控丢外部ack，claimed、恰好一次effect，repeat不重发。G3完成后受控丢browser response，completed、一次effect。G4先prepared无IDB、后真实IDB commit但未Registry确认，均拒绝，确认后领取；受控插入真实IDB edit rev9发生在claim后readback前，保留claimed、零effect，刷新新rev仍不能重领。G5 passive placeholder不可执行、无claim。关浏览器进程及Runtime、同profile/root重开精确graph，G1..4 status/dispatch重复请求均不增effect，合计3条实际受控side effects；重新显示MSG1；SQLite trigger拒绝删除claimed及重置completed。独立新workspace故意设user_version=4，拒开且bytes不变（版本门探针，不是完整旧schema迁移）。原生产/前序冻结fixture未改。
- 真实浏览器fresh回归media31/31 27461ms、page24/24 20663ms、Store32/32 13871ms、IDB41/41 13447ms；Agent npm test 377 tests/375 pass/0 fail/2 gated skip 73344.858684ms；Agent build、Web typecheck及双入口build PASS（原chunk/dynamic import warning）。旧Web Bun suite未运行（已核查无Bun）；N2专业真实gated不重跑。全6组fixture及独立版本门SQLite quick_check/FK PASS。
- 原I4c源码4045/4045，前序稳定证据2146/2146（含N3b-3c1 130）；原已知零byte WAL absent保持。生产3000/8190/17373监听、3324/17474未监听，测试Vite/Chrome已关闭，未重启生产。

## 3. 冻结
- N3b-3c2-source.patch SHA256 d6a3fbda2d53a779161fe6fe6e032f33173169518d30cf30155f70d9998aeca7，reverse-check PASS。
- source-manifest.json 11路径 SHA256 93e1b6cc3ea47410e3f916ed61cf89e83e675cbbf2fb6db653c606a5546833e9。
- evidence-manifest.json 135文件/2464157 bytes SHA256 2d941b207e019245b1f6d35e2e12ba51d186fc9a5f5c91b206926900d3667797（实际关停SQLite/IDB/Local Storage、evidence JSON、截图、fsync effect日志、第一轮源码/测试日志及回归摘要，非全Chrome缓存）。
- registry-states.json SHA256 c75fa7feca7855ab79ca17b3f4e664c892d5f9ccb2b13f3b7335a28dcb4bc01e。
- protection-recheck.json SHA256 5825c531db3321fb7ca0486957fc30f09b1e61de2973c2f7ef5dd4d2ed0150b9。
- live-final/controlled-effects.jsonl SHA256 0a183dd850d9a27b7ff1de2cbf8942a6cce55c4852cea7420441b281e47423d9；canvas.png SHA256 120582ac377ede4572f016fa6a79a64a8910448138fd111c6fbd744b89569bfc。
无commit/merge/deploy。N2c累计patch+N3b-1/2/3a/3b/3c1/3c2逐级delta；最终N3c-3累计冻结。保留claimed及version负例，不用作新验收基线。

## 4. 下一步
N3b-3c3：Director专业VW typed target与布局投影，复用现有专业视图组件、主视图幂等/副本新VW/隐藏不删业务对象、实际Story C/ST权限及scope验证；分类N3a随机身份创建点，明确现阶段可用路径与仍待N4退役的legacy入口，未支持不fallback。N3b-3收口后N3c-1复制/导入/删除/Undo/断线/延迟，N3c-2完整停写恢复（含generation claim历史防回滚），N3c-3结构回归冻结，N4正式协议及真实执行接线，N5真实新故事，N6独立复核和用户批准切换。WAR-164 In Progress，WAR-159阻塞保持。
