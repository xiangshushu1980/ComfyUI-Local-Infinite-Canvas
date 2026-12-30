# AI Video Director · Roadmap v2 重构前快照（2026-11-14）

此文件仅为 Linear Milestone/Issue 元数据重构前快照；不代表研究正文或执行授权。

## Milestones

### M0 · 导演方法研究与 Beat/H3 基线

- ID: `14da9041-e118-4788-870c-44587c564d6e`
- 进度（平台值）: 71.88%
- 原始描述:

以 [XIA-33](https://linear.app/xiangshushu/issue/XIA-33/h3-直出多镜头导演-skillpromptreference-与-add-guide-复用研究)/34/55/56/57/59 研究单场景 Beat-first 与 H3 原生能力。[XIA-55](https://linear.app/xiangshushu/issue/XIA-55/h3-ref2va-基线官方-skill-自主表达-1-3-beat5-8-秒) 狐狸基线、[XIA-56](https://linear.app/xiangshushu/issue/XIA-56/h3-官方-skill双人对话-beat-粒度与关注点是否自主诱发多镜头8-step-v11) 双人对话纯 Beat 基线，与 [XIA-59](https://linear.app/xiangshushu/issue/XIA-59/验证原生-llm-toonflow-directorskill-vimaxbeatshot-planh3-分层对照) 原生 LLM / Toonflow / DirectorSKILL / ViMax Shot Plan 对照严格隔离。源码分析([XIA-57](https://linear.app/xiangshushu/issue/XIA-57/研究toonflow-directorskill-vimax-导演决策规则源码对照))不等于质量实测；P0 静态 Shot Plan → P1 官方 Prompt → 用户批准后的 P2 H3。验收：冻结输入/版本/原始输出、失败案例、决策建议，不预设镜头数量、Skill 优胜或自研必要性。

### M1 · Beat-first 导演规划与 Shot 数据契约

- ID: `7560879e-eb55-4770-a433-f76a6046ea61`
- 进度（平台值）: 12.5%
- 原始描述:

单场景故事+既有素材→Beat/Director Intent/Action 状态→Shot Plan。Beat 是默认叙事输入，不等于镜头；关注点、因果、起终状态与 Blocking 显式表达，镜头数量/切点可自主决定。先评审 [XIA-52](https://linear.app/xiangshushu/issue/XIA-52/h3-直出多镜头控制契约scene-action-shot-guide-dialogue) 的 Scene/Action/Shot/Join 与 [XIA-35](https://linear.app/xiangshushu/issue/XIA-35/设计轻量-sequenceshotbeat-数据契约) 轻量 Schema，避免重复 Canvas 状态存储；[XIA-36](https://linear.app/xiangshushu/issue/XIA-36/实现-shot-planner-skill用户意图可编辑时间线) 等 [XIA-59](https://linear.app/xiangshushu/issue/XIA-59/验证原生-llm-toonflow-directorskill-vimaxbeatshot-planh3-分层对照) 实证后按 reuse-first 选原生 LLM、已有 Skill、薄适配或必要自研。验收：JSON Schema/样例、约束回放、可编辑 Shot Plan、反例，不预先实现复杂导演 Skill。

### M2 · H3 Prompt 编译与生成策略验证

- ID: `3ff65ab4-70b7-4c78-91ce-0bae40d82d1a`
- 进度（平台值）: 31.25%
- 原始描述:

[XIA-38](https://linear.app/xiangshushu/issue/XIA-38/实现-h3-prompt-compiler-设计与模式契约) 以官方兼容 H3 Prompt Skill 和既有优化器为主，落实 Shot/Beat/Action 状态、参考图与 Dialogue 的可追踪映射；[XIA-39](https://linear.app/xiangshushu/issue/XIA-39/实验-a单次-h3-多镜头生成与切点准确性) 单次多镜头及 [XIA-40](https://linear.app/xiangshushu/issue/XIA-40/实验-b分段-h3-生成裁剪与组合) 分段裁剪作为不同策略比较，[XIA-41](https://linear.app/xiangshushu/issue/XIA-41/形成-agent-生成策略选择规则单次多镜头-vs-分段) 基于真实 QC/成本选择策略。完成独立于 Canvas 的单场景端到端验收：Beat→Shot Plan→Prompt→H3→人工审片/失败定位，需在 Canvas 集成前通过。8 秒四镜头为测试基准而非镜头数硬要求；GPU/工作流变动需批准。

### M3 · Canvas Agent 导演闭环与多 Take 返修

- ID: `5455a3b2-f80b-435a-b1f1-b4695f74768d`
- 进度（平台值）: 0%
- 原始描述:

仅将 M0-M2 已验证的单场景 Beat-first、Shot Plan、官方 H3 编译与连续性/QC 接入 Canvas Agent。通过 [XIA-37](https://linear.app/xiangshushu/issue/XIA-37/设计导演参数面板与画布节点映射契约)/42/43/44 实现可编辑 Shot Timeline、Director Panel、多 Take、审核和局部返修；保留人工覆盖与版本记录，不重复 Canvas graph/asset/job 存储。以已有角色场景素材和单场景事件输入，验收生成、审片、修改、再次执行的可追溯闭环；禁止未经用户批准直接实施 Canvas 变更。

### M1.5 · 单次 H3 多镜头连续性

- ID: `4d78572f-827b-445a-8eb4-ef7ddf4bed8b`
- 进度（平台值）: 41.67%
- 原始描述:

以 [XIA-52](https://linear.app/xiangshushu/issue/XIA-52/h3-直出多镜头控制契约scene-action-shot-guide-dialogue)/53/54 验证同一条 H3 视频内部的 Scene/Action/Shot/Join、状态交接、动作一次完成、角色道具/轴线/视线和对白音画连续性。优先纯 Prompt 与参考图对照；Add Guide 仅在单独验证后作为实验变量。狐狸一次跳跃和双人 A→B→A 为诊断场景。严禁将分段视频 continuation/latent seam 误作本里程碑；机器检查与人工审片分离。验收：可核实的视频、至少五类失败/修复、结构检查及人工 QC。

## Issues（当时所属阶段和状态）

- WAR-32 · Done · M0 · 导演方法研究与 Beat/H3 基线 · 审计现有 Canvas Agent / ComfyUI H3 接口与可复用能力
- WAR-34 · Done · M0 · 导演方法研究与 Beat/H3 基线 · 定义8秒四镜头视频基准和测量口径
- WAR-42 · Backlog · M3 · Canvas Agent 导演闭环与多 Take 返修 · 将 Shot Timeline 和 Director Panel 接入现有无限画布
- WAR-43 · Backlog · M3 · Canvas Agent 导演闭环与多 Take 返修 · 实现 Take Manager：候选视频、审核与局部返修
- WAR-39 · Done · M2 · H3 Prompt 编译与生成策略验证 · 实验 A：单次 H3 多镜头生成与切点准确性
- WAR-41 · Backlog · M2 · H3 Prompt 编译与生成策略验证 · 形成 Agent 生成策略选择规则（单次多镜头 vs 分段）
- WAR-44 · Backlog · M3 · Canvas Agent 导演闭环与多 Take 返修 · 端到端验收：现有素材→8秒多镜头视频→局部修改
- WAR-67 · Done · 未分配 · 迁移｜WAR-61 Toonflow Linear 历史文档与证据至 Eric（Codex）
- WAR-66 · Done · 未分配 · 研究｜ViMax 镜头拆解与 Camera Tree 机制（缩减范围）
- WAR-73 · Done · 未分配 · 研究｜Toonflow 导演意图单点修改 → Storyboard 局部响应（最小交互验证）
- WAR-61 · Done · M0 · 导演方法研究与 Beat/H3 基线 · 研究｜Toonflow 多剧本 Script → Director Plan → Storyboard（只读观察）
- WAR-38 · Backlog · M2 · H3 Prompt 编译与生成策略验证 · 实现 H3 Prompt Compiler 设计与模式契约
- WAR-65 · Done · 未分配 · 研究｜DirectorSKILL 多剧本 Beat → Blocking → Shot Plan（只读观察）
- WAR-37 · Backlog · M3 · Canvas Agent 导演闭环与多 Take 返修 · 设计导演参数面板与画布节点映射契约
- WAR-52 · Done · M1.5 · 单次 H3 多镜头连续性 · H3 直出多镜头控制契约：Scene / Action / Shot / Guide / Dialogue
- WAR-54 · Backlog · M1.5 · 单次 H3 多镜头连续性 · H3 直出多镜头 QC：对话与动作连续性及最小返修
- WAR-35 · In Progress · M1 · Beat-first 导演规划与 Shot 数据契约 · 设计轻量 Sequence/Shot/Beat 数据契约
- WAR-59 · Done · M0 · 导演方法研究与 Beat/H3 基线 · 研究总览｜AI Director Skill 历史实验与子任务导航（保留 P0–P2）
- WAR-36 · Backlog · M1 · Beat-first 导演规划与 Shot 数据契约 · 选型并按证据实现 Shot Planner：Beat-first → 可编辑 Shot Plan
- WAR-57 · Done · M0 · 导演方法研究与 Beat/H3 基线 · 研究｜Toonflow × DirectorSKILL × ViMax 导演决策规则源码对照
- WAR-74 · Done · 未分配 · 设计｜Canvas Lab 自研 Director Skill v0：最小决策链与交互闭环
- WAR-56 · In Progress · M0 · 导演方法研究与 Beat/H3 基线 · H3 官方 Skill：双人对话 Beat 粒度与关注点是否自主诱发多镜头（8-step v1.1）
- WAR-55 · In Progress · M0 · 导演方法研究与 Beat/H3 基线 · H3 Ref2VA 基线：官方 Skill 自主表达 1–3 Beat（5–8 秒）
- WAR-53 · In Progress · M1.5 · 单次 H3 多镜头连续性 · H3 直出多镜头实测：纯提示词 / 参考图 / 中间 Add Guide
- WAR-33 · In Progress · M0 · 导演方法研究与 Beat/H3 基线 · H3 直出多镜头：导演 Skill、Prompt、Reference 与 Add Guide 复用研究
- WAR-40 · In Progress · M2 · H3 Prompt 编译与生成策略验证 · 实验 B：分段 H3 生成、裁剪与组合
