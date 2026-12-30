# WAR-170 E0c 专业角色与 Coordinator 最小接线检查点
2026-12-04，状态：代码检查点，E0c 部分通过，E0 总体未验收，E1 未开始。

## 基线与实现
- Eric，开发树 /home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204。
- 基线 5d40c4f39dd7db28f7387b96512dd4752c0361a0；本次提交 63b740d2b41289288c6b84573caadcdcf4f6b187，13 文件，工作树干净。
- P1–P5 冻结、E0b 真实后台报告与 E0c 角色配置仍有效；本报告是实施检查点，不替代冻结契约。
- 新增 Script / Entity SKILL.md（按 P1/P2 专业方法，未注入样例答案），Director Skill 保持原样。复用原生 ToolLoopAgent、渠道、2 独立槽、归档、角色/Skill SHA/任务绑定、分叉隔离、旧 Director 调用兼容。普通聊天源代码限制托管线程，服务端归档单写不信任客户端自报 clientId。
- 现有 DirectorRuntime/TaskStore 新增 native-professional-text executor 和最小 owner start/read 路由，固定 project/canvas/role 主线程、Task/Attempt/run、请求 SHA、目标 Plan 版本、模型与候选回执；只读 Skill 工具，回执不批准、不发布。主线程可承担新任务；分叉仍约束原任务。失败按原有未知状态处理，不盲目重发。
- E0 probe 使用既有 scene/Plan 作为目标版本锚；输入列表尚为空，不表示实际消费 Plan 或作品资料。尚无专业知识域写入、跨域读取/请求交付、过期候选当前适用性完整复核、Director 引用 Skill 文件加载、逐 step checkpoint 和角色 NPC 入口。前端源代码已改，未重新构建或验证 UI。
- 原有 native/host.mts 配置加载三 Skill，native/director.mts 注入 native executor；确认原服务无活跃任务且无画布客户端后仅重启 canvas-lab-web.service 一次，3000 health OK。最后单写修订在重启之后，运行进程未证实加载最终提交；下一轮先核对。无新增部署、环境、GPU、正式发布。

## 实际证据
原始目录 docs/validation/WAR-170-E0c-20261204-vs7DvU/。
- role-test.log：首轮 2 PASS / 1 FAIL（拒绝已发生，断言错误消息不匹配）；role-test-r2.log：3/3 PASS；role-test-r3.log：服务端专用写入口修订后 3/3 PASS，565.9ms，包含冒用 clientId 拒绝。
- runtime-test.log：既有 runtime/operator 9/9 PASS，约 12.36s。
- coordinator-controlled.log：新增实际 Coordinator/TaskStore 三角色 fixture executor 测试 1/1 PASS，765.2ms；3 个角色、3 个不同线程 ID、3 次绑定任务回执，发布数未变化。不是 LLM 真实调用，也未验证 HTTP native adapter 端到端。
- 真实 Coordinator 远程验证脚本被工具拒绝执行；回读证据目录确认没有生成脚本或真实执行结果。未产生本轮真实模型消耗、任务回执、画布截图。不是模型服务故障，也不代表 Eric 离线。
- 未发起 Astra：尚未发现需重新设计框架的证据，优先补真实验收。未完成完整类型检查/最终 CLI 或 Web 构建、原生三角色真实 Skill 调用、真实任务与归档绑定、最终服务版本回读。

## 继续入口
在 63b740d 上检查最终服务、按现有正式入口执行三角色真实最小任务并核对 Skill/Task/Attempt/run/归档和版本；不得以 fixture 替代真实验收。继续补 P5/E0 所需工具、版本/任务和画布入口，达到 E0 通过后立即进行 E1《最后一封信》真实剧本分析及可见画布。没有 GPU，不另建框架或环境。保持 WAR-170 In Progress。

## Skill 与日志 SHA256
429bc9f2833cf107578704c8e8cc93103a036a04df42bd805dc22479a5155ec5  plugins/canvas-lab-director/skills/script-skill/SKILL.md
5b6f3b43d05d6ad77de46b64cc2ec4775c1d823f5695b767b8719a6579d2a1c8  plugins/canvas-lab-director/skills/entity-skill/SKILL.md
71ab5584f5813dc1e0d99f3adef822343724654b10f102404aab093392747430  docs/validation/WAR-170-E0c-20261204-vs7DvU/coordinator-controlled.log
4de195b59ccfe0093660a64a48f9b857e12adbd3a751831dcade3f6385243c8d  docs/validation/WAR-170-E0c-20261204-vs7DvU/role-test-r2.log
5ee1c03daaa39d65fa969cb7bc07f421c528e92fc7ad5ab87382e2ee593f5d0a  docs/validation/WAR-170-E0c-20261204-vs7DvU/role-test-r3.log
2c206c1dc65e3694ed74b08c38a07dea620ee2e2d3a0dc3668444b2876cc94f7  docs/validation/WAR-170-E0c-20261204-vs7DvU/role-test.log
ce7a13b547cfc1f84f66408d14ece1e98ffba28d9d75d9e03483772f53efbd96  docs/validation/WAR-170-E0c-20261204-vs7DvU/runtime-test.log
