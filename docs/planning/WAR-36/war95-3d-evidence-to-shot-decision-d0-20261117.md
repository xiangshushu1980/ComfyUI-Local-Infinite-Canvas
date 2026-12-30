# WAR-36 · D0.4 候选｜3D 证据如何进入 Shot Planner 的导演修订判断

日期：2026-11-17｜阶段：**只读证据映射和接口设计，不实施生产 D1**。
责任 Issue：https://linear.app/xiangshushu/issue/WAR-36
来源：`WAR-95`（旧 WAR-65 D-assisted v1 八镜 + WAR-72 派生 3D 测试假设），**不是 WAR-90/92 新四镜，也不是 WAR-35 的正式 typed DirectorPlan**。
依据：`docs/validation/WAR-95/run1/comparison-result.json` SHA-256 `1da2a9be22c29d90fefd68e0bbbbf7d39627c2625620b4b091b8ca2b2da4b40c`、`WAR-95/README.md`、本 Issue 既有 `shot-planner-adr-and-revision-contract-v0.md` §8–9。
定位：**把专业意图 + 3D 可计算事实转成“提案是否值得保留、应复查什么、哪些仍未知”**，不是再研发一次白膜，也不是让每个 Shot 自动调用 Blender。

## 1. 结论：将「能执行」与「值得采用」做两个不同判断

WAR-95 真实出现：MCP 摄影机局部修订执行成功，`changedIds=['camera:shot02']`，Shot03 未变且 f40 静帧像素相同；但 Shot02 钥匙无遮挡采样 `2/9→1/9`，投影宽 `25.67→24.92px`；并且“重新遮住”T2 仍有可见采样 `1/9`。镜头提案应被专业拒绝，**不是**因为 MCP 或 ScopeGuard 报错。

三条独立裁判：

| 层 | 谁判断 | 本例 |
|---|---|---|
| **来源/修改合法性** | Runtime：base/source SHA、target、requestedScope、actualChangedPaths、授权 | PASS：确实只改了 Shot02 camera |
| **几何/视听证据** | Blender Check：同一 scene、时态、相机、样本方法、数值、变化、不确定性 | 明确的定量劣化；Shot03 局部稳定 |
| **导演效果及采纳** | Director Skill：观众应先识 K、人物仍未知、重复遮蔽、镜头关系与行动连贯性；用户为正式采纳权威 | 推荐**不采纳此次摄影机候选**，保留原案；继续承认 baseline 的可读性未证 |

**不能由 Blender Check 独自确认**镜头的专业美感、观众已理解剧情、表演自然、运动路径全时态无缺陷。

## 2. 最小证据包（WAR-36 工具层非权威投影，不添加 WAR-35 Schema 字段）

进入 Planner 的必须是带引用、可追溯状态的“证据摘要”，而不是完整 `.blend`、大段日志或未经核实的模型文字。

- **identity**：`sourceCase/sourceSha, sceneSpecSha, sourcePlanRef?, baseRevision?, shotId, cameraId, candidateId, frame/timeRef`。没有正式 PlanRef 必须明确 `experimentalOnly=true`，禁止绑定正式 typed Decision。
- **provenance**：`producer=Blender 5.2.3, method=world_to_camera_view + mesh.ray_cast + exact scene hashes, sampleCount=9, imageSize=960x540, qualityTier=geometry_only`。
- **observations**：结构化 `changedObjectIds`、每次检查的 `before/after/delta`、SampleRay 遮挡、K 投影框、场内人脸/手、邻镜对照、`frameCoverage`。
- **limits**：`unknowns`（人类识别、连续路径、接触力学、H3）、`methodAssumptions`、`staleIf`（摄影机/人物/道具/时态/来源发生变化）。旧八镜证据不能装入新版四镜 Shot02。
- **artifactRef**：报告本地相对路径、报告 SHA 与帧静图路径；不向 Agent 上下文注入 45 个对象全帧矩阵，完整版仅审计侧存档。
- 术语：`geometry_observed`、`visual_readability_unknown`、`stale`、`not_checked` **是概念性的显示/判断层级，不宣称已存在于 WAR-35 正式枚举**。

## 3. 时序：什么时候调用 Blender，什么时候只用已有证据

先由 Director Skill 读 Shot 的**观众信息目标与审阅问题**，只在需要检验摄影机/遮挡/空间/动作时请 3D：

```text
用户：Shot02 让钥匙更清楚，但不要改人和物件
  ↓
专业意图：观众在 T1 有机会辨认 K；林/周此时未发现；
          T2 蓝夹重新遮蔽；Shot03 信息关系与动作接续
  ↓
Context Builder: baseVersion + authorizedScope + Shot02/03 的必要事实
  ↓
Planner 提出**一个隔离摄影机候选**（预先说明预计改进/代价/未知）
  ↓
Runtime ScopeGuard: 确保只修改获授权的相机（不把邻镜 recheck 当编辑权限）
  ↓
按需调用 3D Check: 标明源、帧、镜、方法的 before/after
  ↓
Diff/Impact: 唯一真实 changedRef + 邻镜/共同 Action/知情窗口 recheckTargets
  ↓
专业判断: 若观众信息关键代理指标变差 → 建议拒绝此候选
  ↓
Canvas：视觉前后 / 必要数值 / 失败原因 / 未知 / 保留原案入口
  ↓
真实审批由既有 WAR-35/42 受信机制处理；研究型 Blender 快照不是批准
```

当检查只是文本事实/对话/意图/镜头节奏，不依赖实际几何，**不调用 Blender**；已有同版本、同依赖、同方法合格证据可复用，前提是受信 Store 判定仍适用，不能由模型看似“差不多”自行继承。

## 4. 四种 Planner 返回语义如何承接 3D

继续使用 WAR-36 已设计的四种结果 **Candidate / NoChange / NeedsUpstreamChange / Blocked**；不要增加第五种 `QualityReject` 以绕过 WAR-35。

| 情况 | 工程结果与专业建议（必须分开） |
|---|---|
| 只改 Shot02 camera，检查发现 K 更难辨 | 结构化候选编辑本身**scope 合法**；但专业建议 `reject_this_candidate`，本轮**不提交任何正式变更**。若回复用户继续维持旧 Plan，最终交互可以是 `NoChange` + 被拒的实验候选引用，**不是**向 Plan 注册正式 NoChange Decision。|
| 只改 Shot02，T1 K 可见性改善，但遮住 K 的 T2 失败 | 保留为隔离候选、风险仍未消失；需要目标/底线判据及用户审核，不自动接受。不能把“局部改善”当成全流程 PASS。 |
| 模型想通过把周改为提前看到钥匙达到可见性目标 | 触及知情/Story Basis/Blocking，按既有 WAR-36 语义 `NeedsUpstreamChange`；不得偷改人物知情事实。 |
| 模型实际改了 Shot03，或源 SHA / 版本对不上 | `Blocked`/隔离证据，仅返回可修复原因；不得把失败证据迁移到新 scene。 |
| 既有 Shot02 已达到有证据的检查目标 | 可以建议 `NoChange`，但观众实际理解仍是 `unknown`；不造新 revision。 |
| 只有 3D 遮挡正例、没有人类观看测试 | 可作为几何检查结果，**不能**标记媒体或观众可读 Check PASS；对创意采纳给出保守解释。 |

特别区分：三维试验产生的 `camera:shot02` 是 **Blender 对象 ID**，并非 WAR-35 的正式 Shot Ref。D1 实现前必须有可验证的一一映射（Plan Shot、scene/camera、revision、source fingerprint），绝不凭同名 Shot02 自动绑定。

## 5. 最小专业规则（建议按需在 WAR-89 Shot Plan 阶段触发）

**K3 / K4 类触发**：当 Shot 有“首次揭示 / 再次遮挡 / 某人物未知而观众先知”等观众信息窗口，摄影机方案需分别问：（a）画内几何可见？（b）目标辨认空间是否足够？（c）人物目光/遮挡是否匹配已批准知情状态？（d）切给邻镜前信息是否稳定？（e）证据是否只覆盖代理/少量时态？

专业解释禁止三种偷换：
1. 只看 Ray 可见就宣称观众认得 K（人类理解未证）。
2. 只看 stable-id Diff 后邻镜不变就宣称剪切流畅（邻镜内容未变≠导演连续性已通过）。
3. 以某次视觉目标未改善就强制把授权 scope 从 Shot02 扩到人物/道具/Shot03（需要用户扩权或上游变更）。

默认只在**高风险镜头/存在几何争议/用户要求视觉验收**时拉取 3D；不能对所有 Beat/Shot 加强制 3D 阶段。这保留 v0 的快速文本导演工作流。

## 6. 最小 D0 验收与未来 D1 门槛

此次 D0 只用 WAR-95 原始 JSON 对照事实作**离线规则/接口推演**，不重新跑 Blender、不生成新镜头、不调用模型、不修改 WAR-89 七文件。建议未来 D1 最少覆盖下列反例：

- 检查真实来源/版本一致性，旧八镜 vs 新四镜不许混用；
- 合法机位修订 + 关键指标下降，应阻止“质量通过”标注；
- 仅邻镜 `recheckTargets`，绝不扩写 `changedPaths`；本例 Shot03 未变/像素相同仍不意味叙事通畅；
- 质量改善但留 T2 遮挡漏点，显示 partial/unknown 而非绿灯；
- 模型试图变更林/周知情、道具位置、Shot03、sourceRevision，分别给上游/越权解释；
- 代理采样没有观众可读性证据，应原样保持 `unknown`；
- Check 使用方法/来源/时态变化，旧证据 stale；
- 证据不足时可返回 NoChange/请求用户复核，不能默认为成功。

**阻塞与决策停点：** WAR-35 v0.1.0 契约设计已冻结，但 WAR-33 适用复用许可 + WAR-36 D1 明确代码/测试/回滚授权仍缺；WAR-37/42 的真实 Canvas 审阅与存储也并未实现本 3D Evidence Bridge。**推荐下一步先用本提案做用户概念审阅；接受后，再挑一个“可复现的失败镜头”的工具证据读入→导演回应（先不改镜头）离线回归**。这比继续移动相机更能暴露判断错误。

本报告为独立研究正文，不更改 `shot-planner-adr-and-revision-contract-v0.md` §8–9，不冻结 API，亦不改变本 Issue 的 Backlog/D0 状态。
