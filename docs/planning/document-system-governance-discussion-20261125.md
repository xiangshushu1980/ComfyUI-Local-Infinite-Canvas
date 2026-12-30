# Canvas Lab 文档系统现状与治理讨论底稿
日期：2026-11-25；状态：讨论候选，未批准实施。
范围：Eric 主仓库 /home/sean/projects/canvas-lab 及相关隔离工作树；Linear 的 Canvas Lab · AI Video Director、Canvas Lab Rebuild。此次只盘点，不调整代码、服务、任务状态或既有文档。

## 1. 已观察事实
- DCR Hotmail 连接 Eric 在线；读取最新版 linear-task-collab/SKILL.md 及 references/operations.md。
- 主工作树 HEAD bb5aca7，分支 war-35-schema-freeze-review-20261114；有大量既有未提交修改。git worktree list 共 13 条，含主树及一个 prunable 临时树。
- docs 磁盘占用约 930 MiB，其中 validation 905 MiB、planning 19 MiB、ops 6.2 MiB、study 368 KiB、agent 112 KiB。包含媒体、模型、日志等，不是纯文本。
- 子目录 Markdown 数：validation 463、planning 256、study 17、agent 10、ops 3、architecture 1、history 1；不含 docs 根级文件及隔离树。git ls-files docs 中 487 条 Markdown 路径；未跟踪非忽略 Markdown 199 条。两种统计口径不同，不应直接相加推断实际总数或归档率。
- Linear 项目列表实际返回 AI Video Director 49 项、Rebuild 26 项，均无下一页；未逐条核验正文入口、评论和附件。
- docs/README.md、planning/README.md、validation/README.md、architecture/README.md、agent/README.md 已回读：分类入口存在，但内容以早期 Rebuild 与 XIA 研究为主；study 无 README；近期 SceneMap、摄影机、导演工作台成果缺乏统一领域导航。
- AGENTS.md 仍含早期裁剪重建目标；knowledge-governance.md 与 AGENTS.md 保留 Hindsight 表述，需核查实际环境后修订。ARCHITECTURE.md 已注明参考 fork 历史性质。
- 近期研究成果分散：war-126-r2k2-isolated-20261124 HEAD c5cc09b（含 R2k-4a/4b、R3a/b/c8 与 WAR-151 transfer 文档）；war-151-i1-20261124 HEAD 3189ccb（含 I3 acceptance、I4 review）；war-36-d1-sol-repair-20261124 HEAD 01d2fe1（含 post-fix review）；WAR-38 compiler 7d01652 及其他修订树；WAR-35 多轮冻结树。上述 HEAD 为检查快照，不等同最终批准或合并。
- Linear WAR-126 Done；WAR-151、WAR-37、WAR-42、WAR-94、WAR-36、WAR-38 等仍 In Progress。不要用聊天中的“收口”自动替代 Linear 或实际验收事实。

## 2. 初步判断与未证项
实验和原始证据保存较丰富，按 Issue 追溯通常可行；领域导航、成熟知识提炼、跨树发现、当前有效性标识、版本归档需要加强。未跟踪文件不代表丢失，但 Git 尚无版本保障。未逐篇检查重复、冲突、断链、独有资料、忽略文件、远端备份或恢复能力；不能据此宣称完整归档或容灾。治理不应自动合并代码或清理工作树。

## 3. 候选领域划分（待讨论）
| 领域 | 内容与相关任务示例 |
| --- | --- |
| AI 视频导演 | 剧本、Beat、表演、分镜、决策与审阅；WAR-35/36/74/89 |
| 视频生成 | H3、Ref2VA、Compiler、视频编辑；WAR-38/52/108/117 |
| 三维场景与资产 | 3DGS、DA3、Qwen、CAST、场景重建；WAR-96/101/102/105 |
| 空间理解 | 语义分割、SceneMap、Collider；WAR-121/126 |
| 虚拟摄影与预演 | Blender、Blocking、构图、运镜、渲染；WAR-95/116/119/151 |
| 创作工作台 | 无限画布、专业节点、阶段呈现、交互审阅；WAR-37/42/94 |
| Agent 工程 | Skill、MCP、工具契约、多画布、协作；WAR-90/98/118 |
| 基础设施 | ComfyUI、Gateway、GPU、Hive、WSL、服务；WAR-93/99 |
跨领域共享引用，不复制权威正文。八领域不是已批准分类，可按实际职责调整。

## 4. 候选知识层级
L0 项目总纲（目标、整体架构、导航）；L1 领域总览（概念、能力地图、阅读路径）；L2 成熟知识与有效决策（规律、适用条件、局限）；L3 操作手册与实现契约（API、Skill、Schema、工作流）；L4 研究与实验（任务、候选、失败、参数、审阅）；L5 原始证据与历史（媒体、JSON、日志、SHA）。
层级是阅读和知识提炼关系，不强制映射成六层目录。当前 L4/L5 丰富，L1/L2 偏弱是抽样判断；L3 已有部分成熟规范。
候选增量结构：docs/knowledge/{director,video-generation,scene-assets,spatial-understanding,virtual-cinematography,creative-workbench,agent-engineering,infrastructure}/，每领域按需 README、knowledge、capabilities；现有权威正文可直接引用，不强制三份文件。先保留现有路径，避免断链。
状态候选：Active（采用）、Verified（验证）、Experimental（试验）、Proposed（候选）、Superseded（替代）。讨论时注意采用状态与证据等级并非同一维度，可能应拆开，而非强制互斥枚举。
Linear 管任务与决策入口；本地 Markdown 是权威详细知识；Skill 管执行；validation 管证据；Git 管版本；Canvas 管视觉创作和展示。

## 5. 新对话重点：是否需要先做治理工具
以下是待评估候选，并非用户已授权开发。优先检查现有 project-docs Skill、仓库工具、CodeGraph、rg/git 等可复用能力。先用只读脚本或现成工具验证价值，再决定是否形成 CLI/Skill。
- inventory：扫描指定仓库及允许工作树，记录路径、类型、大小、标题、Git 跟踪/修改状态、HEAD、内容哈希、Issue ID；区分忽略文件和未扫描目录，避免输出凭据。
- links：检查 Markdown 相对链接、标题锚点、跨树定位和 Linear 资料入口；区分断链、外部不可达、历史合法引用；生成报告而非自动修复。
- duplicates：精确哈希重复、近似文本/标题候选、版本差异；区分历史证据、合理共享、真实重复维护；语义冲突须人工或 Agent 评审，不自动删除。
- search/index：按领域、任务、标题、状态、工作树/commit 查询并输出最小阅读片段；优先可重建的轻量索引，不默认引入向量数据库或新服务。明确分支来源，防止把实验分支当生产事实。
- audit/maintenance：检测新增未索引文档、过期入口、缺失证据、归档缺口；输出可审阅的整改清单。必要时支持 dry-run 和明确批准的局部修改；不自动 git add 全部、移动文件、合并、删除或运行 GPU。
- 讨论工具边界：一次性盘点脚本 vs 可复用 CLI vs Skill；索引是否需要持久化、增量更新；如何适配 ChatGPT DCR 与本机 Codex；是否复用其他项目的通用文档工具，避免重复开发。
候选验收：在同一只读快照重复运行结果可解释；能发现跨树最新成果和未跟踪文档；重复候选不误判历史；报告定位到实际路径与版本；新 Agent 用少量阅读找到当前能力及证据。

## 6. 建议推进与治理边界
P0 讨论分类、层次、工具复用与最小盘点方案；确定是否有独立工具任务。
P1 完整盘点、断链/重复/版本/备份核查；建立总纲与领域入口。
P2 按优先领域提炼成熟知识、跨树成果索引，保留来源与适用范围。
P3 明确 Git 归档及大型媒体策略；仅按授权归档，不把二进制一律入 Git。
P4 更新 AGENTS.md、knowledge-governance.md、维护入口与协作规则；避免复制通用 Skill。
P5 用无历史上下文的新 Agent 测试：新高斯场景跟拍、H3 参考视频编辑、导演工作台修订等，观察正确定位、读取量、是否重复研究及能否区分当前/历史能力。
目标为个人工具：核心知识可发现、可复用、可追溯优先；不做商业级治理平台。原始证据不覆盖，未授权不改生产、不运行 GPU、不合并代码、不删除文件。治理工作开始前再查重并建立适当 Linear 任务，详细正文仍保存在 Eric。

## 7. 新对话接续
先读最新 linear-task-collab Skill、本文件和必要项目入口；以本文件为讨论底稿，不把候选建议当执行指令。先讨论目标、分类、知识粒度、前置工具及验收，确认后再进入具体治理。此次仅保存讨论资料。
