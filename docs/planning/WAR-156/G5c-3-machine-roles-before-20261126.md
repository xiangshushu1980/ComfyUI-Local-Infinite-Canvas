# Canvas Lab 机器职责与研究证据位置（2026-11-08）

## 两台机器的定位

- **Eric：Canvas Lab 主项目机器（权威代码与实现工作树）**。本机项目目录为 `/home/sean/projects/canvas-lab`。源码、可执行配置、实现事实、代码架构及需 Git 追溯的技术决策以 Eric 的当前工作树为准；**WAR 研究任务的文本成果与实验归档另按下方 Linear 归属执行**。不要因实验在别处运行就把 Terry 误认为主项目。
- **Terry：已有 Toonflow / Codex 文本研究执行环境与历史原件存放机**。当前研究冻结目录：`/home/ubuntu/research/xia-59/toonflow-20261107/`，包含已核对原始规则、输入、输出、日志、哈希，以及 WAR-61 C/D/E 的逐轮回放证据。历史实验确实在 Terry 运行，不需要重写或伪称其位于 Eric；**其长期归档仍须依照 Linear 规则另行验证**。
- **工作流约定**：涉及 Canvas Lab 代码、Canvas Agent、Gateway、ComfyUI、部署和项目文件，先在 Eric 定位并核对；仅当任务明确采用 Terry 的隔离实验环境或其已冻结规则证据时，才在 Terry 运行。跨机器读取时显式写明机器名、绝对路径、运行模型和来源。
- **记录归属（2026-11-09 起按 `linear-task-collab` 执行）**：对 WAR 系列 AI Video Director 的 Issue，研究方案、阶段原始文本输出、分析与决策应归属对应 **Linear Document**（多个 Issue 共用才归属合适 Project/Team）；长期保真输入、日志、运行参数和证据文件进入 **Linear Resources 附件**，并验证可重新取得，需要时核对 SHA。Eric 的 `docs/`/Git 仍管理**源码、可执行配置、代码架构/实现决策与程序级版本管理文件**；Terry/Eric 本地 `txt`/`md` 和路径主要是执行、缓存、工作副本或历史原件，**仅在本地保留路径与 SHA 不等于完成长期归档**。上传受限要明确记录缺口并保留唯一原件；原有冻结证据不移动、不删除。
- **变更边界**：修改程序/Skill、部署、媒体生成仍需遵守各自议题的授权。XIA-61 当前只做 Toonflow 原始 Skill 文本观察；跨 Skill 分析完成前，不修改任何 Skill，不运行 H3/GPU 生成。
- **记忆边界**：此项目会话当前 Memory 关闭，不能从这里写入全局 ChatGPT 记忆。优先依赖此项目文档、Linear 及现有 Hindsight 的实际可用上下文；不要假定新会话会自动读到本文件，应从 `AGENTS.md` / `docs/README.md` 导航进入。

## 核实依据

2026-11-08 通过 Remote Desktop Commander 核实 Eric、Terry 均在线；Eric `/home/sean/projects/canvas-lab` 有 `.git`、`AGENTS.md`、`docs/`、`infinite-canvas/`、`comfyui-gateway/`，Terry 的研究目录保存原始 Toonflow 规则及多轮实验。核实不等于本轮已审核任何正在运行的服务。

本文件是设备职责/证据导航，不替代 `docs/runtime-boundary.md` 的部署约束。
