# WAR-96｜008 新案例 · 端到端可追溯 Canvas 试验计划（未执行）

- 2026-11-19 用户新增要求：画布上能从所有输入追到所有输出，包含中间的 Agent 修订过程，并记录每阶段真实耗时。
- Eric 项目：`/home/sean/projects/canvas-lab`，沿用现有 WAR-96 Linear 与共用画布 `BjDW-xgNb_3E5WpH1QZj3`。
- **当前属性：新对话接续计划，不是执行报告。008 尚未分配或创建节点，不能称已完成。**
- 以 `docs/agent/canvas-experiment-presentation.md` 中最新的全流程展示规范为准；此次采用一条新的独立场景，不覆盖 006/007。
- 新案例默认：**小型会议室**——中央长桌、东墙单门、四把椅子均朝向会议桌、桌上唯一红色马克杯与一支笔（验证大体块、方向、细小物件）；场景布局尺寸仍为可审阅的假设，不当成模型真值。实际输入先形成冻结 Story/Scene Proposal 与可检查的语义关系，然后生成正式输出。
  
## 画布展示的固定阶段

| 阶段 | 画布必展示（实际输入→输出） | 过程/时间要求 |
|---|---|---|
| 0. 任务与基线 | 场景简述、实体/身份、方向/相对位置、空间约束、原始 prompt、固定 seed、模型/工作流与 SHA | 冻结版本、实际开始/结束、准备时间 |
| 1. Qwen A/B | 同一文本 prompt 与同一 seed 的 A 纯文字、B 同文本 + 实际两张控制参考；**参考①主透视、参考②俯视必须可见且紧挨对应输出** | 每张真实输入、每次实际生成图片、ComfyUI prompt_id、GPU 执行与等待用时；失败或重试单独留痕 |
| 2. 结构检查与 DA3 | 对 A/B 的检查清单及差异；选定代表图的真实 depth、confidence、GLB 可视预览（包括俯视/背面不足），注明未得到的深度/尺度 | ROI、平面、重要物体与小件保留判断、处理用时；来源 SHA |
| 3. Blender 初始布局 | Scene Proposal、Agent/编译器调用摘要、首次可编辑 .blend、相机主/反/俯视；区分 DA3 可见面与脚本/Agent 补建几何 | 导入、布局、渲染、核验时长分开记录 |
| 4. Agent 调整 | 用户/Agent 发现的问题、候选修订理由、修改范围、修改前后截图/关系差异、失败版本与重试；批准/拒绝状态 | 每次独立 revision ID、开始/结束/耗时、输入版本→候选输出版本，不覆盖原始证据 |
| 5. 最终审阅 | 候选最终 .blend 与相机多视图、所有阶段 PASS/FAIL/UNKNOWN、质量与一致性总结、总用时及分阶段耗时 | 最终版本/原始证据目录/Canvas 节点 ID/实际 SHA 与人工审批状态 |

## 时间与证据契约

- **每阶段/每尝试**在 Eric 保存结构化 `stage-events.jsonl` 或等价 manifest，至少包含：`experimentNo`、`stageId`、`attemptNo`、`event`、`startedAtUtc`、`endedAtUtc`、`wallDurationMs`、`status`、`inputPathsWithSha256`、`outputPathsWithSha256`、`parentRevisionId`、`revisionId`、`toolOrModel`、`notes`。
- UTC 时间使用系统真实时间；计算耗时优先**同一进程单调时钟**，避免 Windows/WSL 时钟跳变。只以有证据的范围计算：`queueWaitMs`、`gpuInferenceMs`、`agentThinkingMs`、`toolExecutionMs`、`renderMs` 均为**可选字段**；不可得时记 `null/UNKNOWN`，不要用端到端总耗时冒充推理时长。用户停顿/审批等待应单列，不计入纯计算用时。
- 画布每阶段卡片至少显示 **开始时间、结束时间、总耗时、状态**，并显示输入、输出节点与箭头/流程方向。初始/候选/接受版本分离；必要时中间大产物仅显示可视预览和本机路径/SHA，不把所有二进制复制成文本。
- **同步发表**：阶段结束即向现有画布**追加**输入/输出、状态/时间与修订证据，不等全部生成完才一次发表。异常或失败也追加阶段记录并保留截图/日志；每次写后回读旧节点/连线不变。
- GPU 工作流仍须 Hive ComfyUI 专用 inspect→真实 lease→单次提交→history 终态→lease release。无 H3，不重启服务、不杀他人任务、不碰生产代码或原始 006/007 数据。
- 现行 Canvas Agent 仅支持 `image/text/config/video/audio`，浏览器有 Markdown 插件但 Agent 创建 `markdown:doc` **仍未端到端验证**。008 要求先检查能否用正式途径建立/维护一个含 `# 008` 编号及完整正文的**主 Markdown 节点**；若失败，立即明确报告展示阻塞，不能私改数据库或用额外标题 TXT 冒充 Markdown。不要在可见展示尚不能满足时直接消耗大量 GPU 生成。
- 实验编号由 `canvas-index/experiment-number-registry-v2.json` 分配：当前 `lastAllocated=7, nextSequence=8`，只有正式启动/注册 008 才更新。一次试验的修订/对照仍归同一 008，不重复占号。
- 评判重点：Qwen 参考图是否真的增加布局约束收益、椅子功能朝向正确、小型道具的可辨认及唯一性、DA3 大平面角度与俯视形变、Blender Agent 是否能**局部修正且不破坏其它约束**。任何无法准确量化的项目写 UNKNOWN，不把脚本预设几何当成 DA3 自动恢复。

## 新对话启动顺序

1. 依 Canvas Lab 项目规则读最新版 Eric `linear-task-collab/SKILL.md`、WAR-96 Linear 及本计划；确认 007 冻结状态、008 编号和可用 Canvas 工具/Markdown 主节点。
2. 先发布/展示 008 的说明、固定场景事实、语义关系和计划时间字段；建立原图/提示词等输入与输出并排的画布布局。
3. 冻结实际输入再进行 Qwen A/B；确认 Hive 真租约。然后按阶段展示 DA3、Blender Agent 初版和有界局部修订；每步保存 SHA/耗时且在画布回读。
4. 由用户审阅最终 Blender 场景及 Agent 修订链；将全文与 evidence 留 Eric，Linear 只更新状态、资料路径、阻塞及结论，WAR-96 未验收前不得 Done。

本计划是将用户的新工作方式落实为后续实验约束，**并非本轮已经执行 008**。
