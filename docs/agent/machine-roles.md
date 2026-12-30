# Canvas Lab 机器职责与研究证据位置（2026-11-08）

## 两台机器的定位

- **Eric：Canvas Lab 主项目机器（权威代码与实现工作树）**。本机项目目录为 `/home/sean/projects/canvas-lab`。源码、可执行配置、实现事实、代码架构及需 Git 追溯的技术决策以 Eric 的当前工作树为准；**WAR 研究任务的文本成果与实验归档按下方现行记录归属执行**。不要因实验在别处运行就把 Terry 误认为主项目。
- **Terry：已有 Toonflow / Codex 文本研究执行环境与历史原件存放机**。当前研究冻结目录：`/home/ubuntu/research/xia-59/toonflow-20261107/`，包含已核对原始规则、输入、输出、日志、哈希，以及 WAR-61 C/D/E 的逐轮回放证据。历史实验确实在 Terry 运行，不需要重写或伪称其位于 Eric；**其长期归档仍须按现行记录归属与备份规则另行验证**。
- **工作流约定**：涉及 Canvas Lab 代码、Canvas Agent、Gateway、ComfyUI、部署和项目文件，先在 Eric 定位并核对；仅当任务明确采用 Terry 的隔离实验环境或其已冻结规则证据时，才在 Terry 运行。跨机器读取时显式写明机器名、绝对路径、运行模型和来源。
- **记录归属（2026-11-26 按现行用户级 Skill 核对）**：Eric 项目本地 Markdown/Git 是设计、研究、详细实验记录和成熟知识的权威正文；Linear Issue 管目标、状态、决定摘要及资料入口。按现行 `linear-task-collab` 与 `project-docs` 协作，任务明确实际工作树、相对路径及必要 SHA。原始证据独立保留，历史 Linear Document/Resources 与 Terry 原件按需追溯；不因入口变更删除或移动唯一证据。尚未提交或异机备份的文件不宣称已完成备份。
- **变更边界**：修改程序/Skill、部署、媒体生成仍需遵守各自议题的授权。历史 XIA-61 阶段仅做 Toonflow 原始 Skill 文本观察，当时跨 Skill 分析完成前不修改 Skill、不运行 H3/GPU 生成；现行任务边界以当前 Issue、Skill 和用户授权为准。
- **记忆边界**：以当前宿主设置与插件实际能力为准，按现行 Skill 正常利用 Hindsight 自动机制及综合观点；不可用则降级。旧会话的 Memory 设置不代表当前会话状态。重要项目知识以本地权威正文为准，不依赖自动记忆召回。

## 核实依据

2026-11-08 通过 Remote Desktop Commander 核实 Eric、Terry 均在线；Eric `/home/sean/projects/canvas-lab` 有 `.git`、`AGENTS.md`、`docs/`、`infinite-canvas/`、`comfyui-gateway/`，Terry 的研究目录保存原始 Toonflow 规则及多轮实验。核实不等于本轮已审核任何正在运行的服务。

本文件是设备职责/证据导航，不替代 `docs/runtime-boundary.md` 的部署约束。
