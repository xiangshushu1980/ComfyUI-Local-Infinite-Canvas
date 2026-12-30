# WAR-164 · N3b-3c3 WIP 接续检查（未验收）

2026-11-28。In Progress / NOT PASS。Eric DCR kshell@live.cn 已实际检查在线，设备 Eric；工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + 累计未提交补丁。上一冻结验收 N3b-3c2-integer-chat-generation-gate-20261128.md，11源文件 hash 和 reverse-check 在本阶段开始时通过。未调用真实GPU/H3/Codex，未部署或改生产画布；3000/8190/17373监听、3324/17474未监听，测试进程163497已结束。当前检查只保存WIP，不将它当验收完成证据。

## 实现（尚待验证）
Graph/IDB schema4 fresh-only，Registry5不变。DirectorTarget typed storyId/kind/id/projection（entity/scene/shot/segment/take，shot keyframe投影）；专业VW无普通N link，普通VW仍保持typed N link；primary每C/target唯一，copy独立VW且要求已有primary，hidden/edit layout不改目标或创建证据。现有Runtime增加listObjects真实domain read、trusted host核查目标归属，Store ensure_director_view/copy_director_view；已有CanvasNode与DirectorBlocks只读投影，显式读取对象版本的有界预览，实际专业媒体/完整专业动作、正式API/MCP和动态同步未接。需要核查实际修改源码（不以这里描述替代审阅），尤其所有创建、回读、恢复的scope校验、主视图并发及重复读取。旧入口保持未部署状态。

## 现场检查
Agent build、Web typecheck PASS。views-first 1/1后失败（option已attached但测试错误等待visible，40.018s）。保留原测试 views-first-test.mjs；修正等待attached。views-r2 6/7（12.522s）：新入口无旧DB、真实ST1对象范围、VW1展示E1/V1、无N分配、重复主视图幂等、VW2引用同E1均通过；第7项 real VW drag one CAS independent of primary 位置断言失败，已等待rev5后失败，不是通过；未执行之后的resize/hide/restore/domain revision/cross-story/primary race/reopen等测试。应先复现并记录实际p0/p1、元素命中、scale、overlap/z-order及哪个VW实际修改，区分实现和测试，不能直接放宽断言。失败profile、log、evidence.json保留，不复用为fresh验收。

## WIP冻结（非最终）
证据目录 ~/.local/share/canvas-lab-validation/WAR-164/N3b-3c3/。
N3b-3c3-wip.patch SHA256 fa4118ef7c6ed1c4877b002797121b6b077afa287a1e90a618021768a098483f，reverse-check PASS。
wip-source-manifest.json 13路径 SHA256 47e9e4caaeee895a0179eac85c0bf9db4b77f33f608de7fdbbe89b94d43b91a9。
views-first/evidence.json SHA256 37dbf58e46412d5044d1584826705576f36de39ddda189f00e587dc1fe31a2c9。
views-r2/evidence.json SHA256 e2afada418599ad5b00b11c28fb4dd473105fc7bcc8e2439755f2ae25ea605a8。
before/保留本阶段变更前源码。尚未执行本阶段全量回归、旧证据完整保护核查、最终证据manifest、最终报告及N3a创建点分类。不得标记PASS或进入N3c-1。

## 接续
新对话读取最新版linear-task-collab及project-docs、Canvas Agent remote-control文档，WAR-164当前状态、D2/N3a及前阶段报告、本WIP。先核对13路径和reverse-check，定位第7项拖动反例，最小修复，fresh实际DOM专项完整验收。运行已有generation/media/page/store/IDB和Agent回归、TS/build，N3a random-creation-sites.json逐项分类（仍留N4的入口显式记录，不宣称全量产品已迁移），保护原I4c/前序冻结资料。最终保存报告与完整patch/manifest、Linear回读。N3b-3c3 scoped PASS后方可进入N3c-1；仍禁止真实推理及生产变更。WAR-159阻塞保持。
