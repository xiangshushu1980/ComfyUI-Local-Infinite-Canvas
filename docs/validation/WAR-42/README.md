# WAR-42 · 2026-11-18 Canvas Agent ↔ Blender MCP ↔ Canvas 同线程最小联调

## 最新进展：当前 R2 四镜 Shot02/03 白模 + 4 张图片证据（技术 PASS，导演候选 FAIL）

真实 Canvas Agent 已在 Blender MCP 中依据当前四镜 SceneSpec 生成新独立白模、4 张 Workbench 静帧和 12 射线取样结果；通过原生 Canvas Agent API 新增 4 张 `NOT_ACCEPTED` image 证据卡及 1 张诊断卡。原 7 节点保留，现 12 节点、0 connections。**不等于真实导演镜头质量通过**：Shot02 首露与蓝夹遮挡均由纸叠阻挡 K 区域 8/12 样本射线，Shot03 关键构图/动作不满足目的；用户应先看 Canvas 画面，再以独立 v0.1 修道具几何和机位。

权威详情：`r2-four-shot-3d-v0/review-20261118.md`；入口 `r2-four-shot-3d-v0/README.md`；`r2-four-shot-3d-v0/scene-build-result.json` 与 `r2-four-shot-3d-v0/canvas-evidence-import.json` 为机器生成/回读证据。PNG/JPEG/.blend 均只在 Eric 本地，**不纳入 Git**。画布：`http://canvas.localhost/canvas/BjDW-xgNb_3E5WpH1QZj3`。图片节点和来源绑定经 API 验证；浏览器实际像素显示未独立截图核验，Agent API 只返回压缩内容摘要。

---

**以下为更早的默认 Blender 场景技术烟测历史记录**：当时仅证明同线程跨工具查询与写 Canvas 文本，尚未建当前四镜白模。上文为后续已完成的真实四镜建模与失败候选结果；正式 WAR-35 Review/Approval 迄今仍未实施。
机器：Eric，日常 Windows Chrome 中的 canvas.localhost。仓库项目：/home/sean/projects/canvas-lab。

## 测试输入与证据

- WAR-37 日常 Chrome 测试画布：`BjDW-xgNb_3E5WpH1QZj3`；原六节点为 Beat、Shot01–04、Story Basis，0 connections。
- 当前 R2 来源：`docs/planning/WAR-37/prototype-data.js`，文件 SHA-256 `4033672345cb0c63f92adc496d50f1d069a3f27183c7622b9c76100ba7f8498c`；源 SHA `58c5895d5d041703fca10f56ffcb96792796953803d32c66edcb7f94b7c7318f`，Pilot revision `6cbcaf51a55e4bb0a097147eb34dd3cb`。Shot02 文本 SHA-256 `547f71e9cdb20bf0671890c7f0ab4c02c4c7f288fddabf4de87631d78d0553b6`。
- 结构化结果：`20261118-agent-blender-canvas-smoke.json`，SHA-256 `cfa6341843bc687e2d9a3df13a485846905a552803e5660a5903fe0ea6336344`。保存了测试线程、原六节点 ID、来源/版本、代理执行报告、实验节点字段和明确的未证项；**不包含 Agent token**。

## 真实测试过程

1. 首次新建 Canvas Agent 线程 `01a1ed5f-85e1-74e2-9c17-e99b35c409eb`：`infinite-canvas=ready`，`blender=failed`，`cua_repl=failed`。Blender 在 30 秒超时；Agent 在该线程的只读任务中证实没有 Blender 工具可用。保留失败证据，不将其改写为成功。
2. 独立 MCP SDK 对同一个 pool_server 完成 initialize/tools/list/resources/list/templates/list/prompts/list，均快速通过；9 个工具可见。隔离 Codex app-server 使用与 Canvas Agent 一致的启动覆盖参数时，Blender 约 1 秒内 ready；`cua_repl` 独立 30 秒超时。对照表明问题不是 Blender MCP 稳定不可用；**首轮失败原因仍未知，不作已修复声明**。
3. **未改任何配置**第二次新建真实 Agent 线程 `01a1ed6f-0a0c-7953-af80-7a5e83864c5f`：Blender=ready、infinite-canvas=ready、codex_apps=ready，cua_repl=failed；整体 thread=warning。此状态下真实 Agent 调用一次 `mcp__blender__get_scene_info` 成功，独立默认 Blender 场景有 1 个网格、1 个相机、1 盏灯。
4. 同一真实 Agent 线程中的**单次下一轮**：先 `canvas_get_state` 校验严格项目 ID、6 节点、Shot02 ID/sourceSha/revision、0 连接；再调用 Blender `get_scene_info` 一次；然后经 `canvas_apply_ops` 仅新增一个普通 text 节点 `war42-blender-link-smoke-20261118`，并再次读取画布。
5. 外部 ChatGPT 通过 Agent API **独立复检**：该项目 7 个节点、0 连接，原六节点 ID 及 sourceSha/revision 全部匹配；新增节点 `studyOnly=true`、`formalApproval=false`，内容直述这只是工具链烟测，不是当前 Shot02 白模。

## 已证明、未证明

**PASS：** 同一真实 Canvas Agent 模型会话能从选定 Shot 读取 Canvas 状态、调用 Blender MCP 工具、通过 Canvas 原生 API 把结果写回**同一浏览器画布**，并在外部读回确认。真正的工具联动不再缺失。

**未证明：** 此默认 Blender 场景的 3 个对象没有来源于 R2 Shot02/03；没有建正式白模、没有真实摄影机预览帧/渲染、没有遮挡/视线/动作检查、没有对观众的可读性验证。未实现 Candidate/Review/CAS/本地文件到画布静图导入，也未批准 Plan。旧 WAR-95 八镜实验不得借同名 Shot02 绑定进新版四镜。

**稳定性风险：** 第一次新 Agent 线程 Blender 30 秒超时、第二次就绪，尚未找到根因；`cua_repl` 仍在两次线程中失败，二者需分别追踪。不增大共享 Codex 超时配置，不修改生产代码或共享 MCP 开关。不应由本次单例推断可靠性达到生产门槛。

## 下一道门槛：真正的 3D Shot 预演

现有 Canvas Shot 卡的 metadata 只有 shotId/sourceSha/pilotRevision 等绑定，`content` 为空；专业文字来自 WAR-37 的 R2 投影（非正式 WAR-35 typed Plan）。**不能把卡片标题直接当成几何 scene-spec。** 下一步应从已标注来源的 Shot02/03 原文和 Blocking 构造隔离低模 `SceneSpec`，逐项标注角色/物体位置、相机、关键动作状态和仍缺的尺寸/坐标假设；对关键假设先人工确认，再让同一 Canvas Agent 调 Blender 建模、截图和检查，在画布中出现可观看的图片证据。保持旧七节点测试画布安全，不自动更新正式 Plan 或扩权至 Shot03 编辑。
