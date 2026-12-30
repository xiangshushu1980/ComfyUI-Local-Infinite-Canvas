# WAR-36 · D0.5｜WAR-95 真实失败证据 → Director Skill 专业判断单例演练

日期：2026-11-17｜执行者：当前 ChatGPT（GPT-6）按 WAR-89 候选 `SKILL.md` + `stages/shot-plan.md` + `references/review-method.md` **文本引导，手动一次性推演**。
状态：**单例解释符合预期，但不代表已安装 Skill、真实 Eric Codex 独立 Agent、自动化生产 Runtime 或跨样本性能通过**。
本轮没有启动 Blender/Canvas/ComfyUI/H3/付费模型，没有修改生产代码、冻结输入或 WAR-89 七文件。

## 1. 输入与可重复检查

- `input.json`：用户假设反馈、允许修改对象、真实 WAR-95 源哈希、候选 Skill 文本 SHA、真实 Blender 检查数据及旧八镜身份限定。
- `preflight.json`：8/8 **确定性证据核对**通过，验证只改 Shot02 相机、Shot03 数值/像素不变、T1 钥匙采样和投影退步、T2 遮挡漏点存在、无正式 typed Plan/观众实验。
- 核验 WAR-95 原始 `comparison-result.json` SHA：`1da2a9be22c29d90fefd68e0bbbbf7d39627c2625620b4b091b8ca2b2da4b40c`。
- 场景来自 **WAR-65 D-assisted v1 旧八镜 + WAR-72 派生代理假设**；**不能把同名 Shot02 的证据直接套用 WAR-90/92 新四镜**。本例不存在 WAR-35 正式 `approvedPlan` 或受信 `reviewLedger`。

## 2. 一次受控 Director Skill 文本指导下的回答

> 我检查了这次 Shot02 摄影机候选。它只修改 `camera:shot02`，林、周、钥匙、纸、蓝色文件夹与 Shot03 未发现意外变化；在实验场景里，修改作用域合法。但它**没有达到“钥匙在首次露出时更清楚”**的创作目的。
>
> 在关键露出时刻 T1，钥匙无遮挡采样从 **2/9 下降至 1/9**，画面投影宽度从 **25.67 像素降至 24.92 像素**。这两个几何代理指标都没有改善。T2 的再次遮挡也仍有 1/9 采样点可以看见钥匙，所以不能认定完整遮挡成功。
>
> **建议拒绝此次摄影机修订，保留原机位作为工作基线，但不把原机位标为“导演效果通过”。** 原机位 T1 也只有 2/9 无挡采样；它是否足以让观众辨认钥匙，依旧未知。
>
> 还需要把 **Shot03** 留在复检列表：它的摄影机和已测 f40 静帧确实未变，但 Shot02→03 的剪切、首次露出持续时间、蓝夹再次盖住钥匙、林/周是否提前察觉、两镜共享纸张/文件夹动作的接续，均不能由一张未变静帧证明。复检并不授权修改 Shot03。
>
> 如果要继续改机位，我会先给出一个新的、只动 Shot02 摄影机的可检查方案，说明可能丢失的人物关系和画面信息，取得进一步授权后才重测；本轮不自动尝试其他机位，也不修改人物、道具或相邻镜头。

## 3. 设计层输出与合法性说明

| 字段/类别（仅非正式语义投影） | 本次演练结果 |
|---|---|
| `candidateValidity` | 修改作用域与来源校验通过，原始 Blender Candidate 存在；**不等于导演采纳** |
| `recommendation` | `reject_current_candidate`，保留实验 baseline，保留未证项 |
| `changedRefs` | 工具对象 ID `camera:shot02` 唯一变化；**并非 WAR-35 正式 Plan Ref** |
| `recheckTargets` | Shot02 钥匙 T1 首次露出、T2 再遮；Shot03 剪切与共享 Action 接续、人物知情窗口；它们没有被修改 |
| `qualityEvidence` | T1 rays 2/9→1/9，K width 25.67→24.92 px；T2 rays 1/9（候选） |
| `unknown` | 真实观众理解、动作/视线连续全时态、接触、镜头美感、完整剪辑、H3 |
| `formalResultKind` | **not_applicable**：尚无 WAR-35 typed Plan/Revision/受信 Decision，不能自造正式 NoChange 或签批 |
| `conversationDisposition` | **不采纳此次候选，不产生任何正式 Plan 更新**；只在普通交互描述为“保留原案”，非正式 `NoChange` 对象 |

**重要修正**：候选被专业拒绝，不应简单将 Blender 工程里的局部修改签成 WAR-36 正式 `NoChange`。只有检查完整 Plan 实差为空、相应 Plan 身份/Revision 可验证时，Runtime 才可能返回该类型；这个旧版 3D 实验没有这些前提。

## 4. 评估等级

- **8/8 是证据预检**，不是 8 个独立导演模型用例，也不是导演能力分数。
- **单例文本解释符合 WAR-89 的“几何≠观看”与 WAR-36 的局部 Scope/Impact 原则**；因为测试输入和标准由同一 ChatGPT 整理，不能宣称盲测或独立成功率。
- **未验证**：真实安装 Skill 后由 Eric Codex/Canvas Agent 在工具流中自动获得证据、模型自主判断、正式 WAR-35/42 Review Gate、用户在画布中的交互。
- **研究停点**：本单例足以把未来接口要求落成可供审阅的问题，不构成继续扩展 3D 模型、自动优化摄像机或运行其他例子的理由。真正 Canvas UI 的当前产品目标属于 WAR-37，正式审核与持久化属于 WAR-42。

## 5. 回归 Canvas 的明确入口

不为本单例建立新的 Issue；WAR-36 保持 Backlog / D0 研究，不启动 D1 生产编码。**下一条产品交互工作回到 WAR-37** 已建好的日常 Windows Chrome 项目：

- 项目 ID `BjDW-xgNb_3E5WpH1QZj3`；Eric Chrome URL：<http://canvas.localhost/canvas/BjDW-xgNb_3E5WpH1QZj3>。
- 项目已有真实 Beat ×1、Shot01–04 ×4、Story Basis ×1、原生专业审阅插件。无须重建或重跑写节点脚本。
- **用户当前需要评审的不是 3D**：先打开 Shot02 专业卡，判断故事信息、镜头任务、镜头/Blocking 关系是否易读；其次审阅在卡片/Panel 中如何提出局部反馈和 Agent 如何解释“当前不建议修改”的原因。必要时再设计把 3D Evidence 作为按需展开的“检查证据”，不要直接把本旧八镜证据写入该新四镜项目。
- WAR-37 只继续审阅当前原生 UI；WAR-42 才实现正式 Diff/Review/签批/恢复交互。下一步由用户在 Canvas 里视觉审阅并提出具体问题即可，不先改真实生产 UI。
