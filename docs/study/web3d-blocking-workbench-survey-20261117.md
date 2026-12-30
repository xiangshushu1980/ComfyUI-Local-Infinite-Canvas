# Canvas Lab｜Web 3D Blocking 工作台开源项目调研（阶段一）
日期：2026-11-17｜设备：Eric｜性质：代码只读分析 + 公开文档核对，**未运行 Demo、未集成、未改生产代码或 Schema**。

## 1. 问题与判断
目标：Story Basis → Director Intent → Beat → Blocking → Shot Plan 中，为 Agent 与人类提供共用的 3D Blocking/预演界面；复用 WAR-37 已实测的 Canvas 原生 Beat/Shot/Story Basis 节点和 Canvas Agent 选镜，不重新建立剧本/审阅/资产主系统。WAR-72 的 Blender 低模实验不重做。

**阶段一结论**：存在足以进入体验验证的成熟候选，但未发现已经证实可「零开发直接接进 Canvas Lab」的工具。以导演完整工作流而言 CozyClay 领先；以轻量结构化 Agent 命令而言 Kunpeng Director 最贴近；以现有浏览器/宿主嵌入而言 StoryAI Director Desk 最直接。Topview 可作偏 Agent 的 Apache-2.0 替代；Ekza 是专业 IK/动画补强，非多镜导演台。

等级：**C=阅读了源代码实际实现**，**D=公开文档声称而未执行验证**，**U=当前无法证实**；本轮没有浏览器实际操作验收或跨系统集成验收。文件数与测试数只说明代码体量，**不是通过率**。

## 2. 候选详细对照

| 候选 | 站位/道具 | 姿势/IK | 摄影机/多镜 | 时间轴/动画 | Agent/保存 | 技术、协议与主要缺口 |
| --- | --- | --- | --- | --- | --- | --- |
| CozyClay | C：角色、场景、道具、镜头 | C/D：姿势、动作编译；IK 需运行测 | C：机位、轨迹、切换、预览 | C：运动规格、镜头编辑与导出 | C：MCP、live editor 与无编辑器操作；本地工程 | JS/React/Three，AGPL-3.0+；大型独立应用；改造/网络使用许可证需审慎评估 |
| Kunpeng Director | C：稳定 ID 人物、灰盒道具 | C：关节参数及动作模板；非成熟通用 Rig DCC | C：Shot/机位关键帧、FOV、目标与运镜 | C：24fps 帧、Shot/Actor 轨道 | C：15 个 MCP 工具、文件工程、HTTP、锁与历史 | React/Three/TS，MIT；5 次公开提交、研究级小体量；GLB/GLTF 任意模型支持未证；HTTP CORS 固定开发 Origin |
| StoryAI 3D Director Desk | C：角色、几何体、场景、相机 | C：预设姿态与骨骼应用；无完整 IK 时间轴证据 | C：导演/机位视角、镜头捕捉 | U：完整跨镜动作时间轴未见 | C：Zustand 场景及 postMessage 宿主桥 | React/R3F/Vite，MIT；宿主桥实际仅会话、全景图、图片等，**非通用 Agent Scene CRUD**；仅 3 次公开提交；第三方 mannequin 模型另查许可证 |
| Topview 3D Builder | C：节点原语、人物/道具、导入 | C：Pose 资产与动画片段；交互 IK 未证 | C：多 Camera、Scene 与视角校验 | C：clips/frames、渲染器 | C：Python CLI、操作批次、CAS、保存、evaluate/inspect | Python/Node/Next，Apache-2.0；CLI/独立 Studio 倾向，非直接 React 组件；内置素材版权另核 |
| Ekza Studio | C：多模型场景 | C：专业 FK、手脚 IK、Dope Sheet、Graph Editor | C：单/分割 Shot 机位视口；非多镜 Shot Planner | C：动画曲线、clip、关键帧 | C：MCP、浏览器工程、IndexedDB、GLB/VRM 导出 | React/R3F/TS，MIT；专业角色 DCC 的集成成本高；镜头序列需另做 |
| Blocking Room | C：人物、房间/门、桌椅道具 | C：方向、位置与程序化行走；无精细 IK | C：每 Shot 一个场景相机，明确 **0/1 active camera**；多 Shot 可切 | C：位置/转向轨，镜头时长与导出 | C：IndexedDB v3、迁移、事务历史；无独立 Agent API 证据 | JS/Three/Vite，MIT；印尼语 UI；需改编程命令入口与人物姿态 |
| Poseify | C：多角色、道具、导入 OBJ/GLB | C：FK/IK、预置动作及 mocap scrub | C：参考视角与预设摄像机；跨镜管理未证 | C：素材 clip 播放而非成熟多轨关键帧 | C：浏览器状态/导出；无 MCP 证据 | Vue/Three/TS，MIT **仅代码**；FBX 素材排除在 MIT 外，下载素材版权需核 |
| Wonder Unit Storyboarder / Shot Generator | D：3D 布景、人物 | D：模型姿势 | D：机位与分镜 | D：板序时间线，非 Web 动作编辑器 | U：缺现成通用 Agent API；Electron | 成熟桌面工具，Web 嵌入移植难；代码、资源/EULA 分别核权 |
| Three.js Editor / Triplex | C：基础场景/React 组件 | U：专业 Blocking IK 未内置 | 部分相机编辑 | 需定制导演级时间轴 | 需自建契约及 Agent 命令 | 不是完整导演台，不作为前三甲 |

代码与演示入口：
- CozyClay https://github.com/HaD0Yun/CozyClay ; https://cozyclay.org/ ; MCP 详见仓库 `mcp/README.md`
- Kunpeng https://github.com/pengfeiqiao/kunpeng-director ; `packages/core`, `packages/mcp-server/src/tools.ts`, `http.ts`
- StoryAI https://github.com/jiguang132/storyai-3d-director-desk ; `src/editor/io/hostBridge.ts`
- Topview https://github.com/topviewai/topview-3d-builder ; `docs/topview-3d-cli.md`
- Ekza https://github.com/ekza-space/ekza-studio ; https://studio.ekza.io/
- Blocking Room https://github.com/mangerik/Blocking-Room ; `src/repository.js`, `src/shots.js`
- Poseify https://github.com/iamtyroon/poseify ; `ATTRIBUTION.md`
- Storyboarder https://github.com/wonderunit/storyboarder
- OpenShotDesigner https://github.com/koosoli/OpenShotDesigner ; https://koosoli.github.io/OpenShotDesigner/ （导演地面图/shot list 参考，但并非精细骨骼动画台）
- Triplex https://github.com/pmndrs/triplex （VSCode 面向 R3F 开发者的可视化工作区，不是 runtime 影视工作台）
- awplanet https://github.com/awplanets/awplanet （React/Three/Electron，但是 PolyForm Noncommercial，非 OSI 开源，商业使用需授权）

## 3. 源码只读证据（2026-11-17，非执行验收）
隔离工作目录：`/tmp/canvas-lab-web3d-review-20261117/`；没有在 Canvas Lab 仓库安装依赖或启动服务。仅源码快照，原仓库可能继续变化。

| 仓库 | 本次 HEAD | 最新快照提交日 | 静态代码线索 |
| --- | --- | --- | --- |
| CozyClay | `30e6a517d2916ba0cefa5082281bcd16e62b4865` | 2026-11-15 | `mcp/server.mjs`、`mcp/LIVE-PROTOCOL.md`、`src/domains/shots.js`、`test/` 中大量 QA；package v3.2.2，Node >=22.19；MCP 文档列 27 工具，live/无编辑器分模式 |
| Kunpeng | `1c629c943f533271ba64a9c13437b23ab65ce6c9` | 2026-07-15 | `tools.ts` 显式 Zod 命令，`project.ts` version 1, FPS24, shots/elements，`http.ts` 有 /api/project 与 /api/command；HTTP 头固定 `Access-Control-Allow-Origin: http://127.0.0.1:5173`，为 canvas.localhost 接入必须处理 origin/代理 |
| StoryAI | `8c8bd361790be4d37158a7430365e65546e358fe` | 2026-07-06 | `hostBridge.ts` 带 origin 检查，发送抓图、宿主 session/全景交互；`getHostOrigin()=window.location.origin`，跨 Origin iframe 需明确设计；还不是完整 Agent Scene 修改协议 |
| Topview | `631c08c8fd352b4ff83df33aa9a74a4563f4674b` | 2026-10-17 | `agent/topview_3d_cli/` 有 node batch、evaluate、inspect 和测试，`editor/` 含 Studio；可做批量结构化写入 |
| Ekza | `b7e3e92f25d2656caace50c0869aeef0d562dbf3` | 2026-10-26 | `packages/mcp-server`、`packages/rig`、`packages/curve-editor`、`packages/doc`；多模块和大量测试文件；公开文档细分 Built 与 Planned |
| Blocking Room | `d2b07e6da51bf8d233eff40c10736421f20a9684` | 2026-10-28 | `src/repository.js` IndexedDB、`src/shots.js` Shot 模型、16 个测试文件；README 主动承认仅 Chrome 实测和未完成真实导演试点 |
| Poseify | `adb648cce7e241d13e005fd95d5773876115768b` | 2026-10-02 | `src/posing`, `src/rig`, `src/anim` 与测试；第三方 FBX 未纳入 MIT 授权 |

**证据含义**：确认相关实现文件/协议/模型可定位，不等于全部功能运行通过、UI 经人工审美、性能稳定或可集成。公开 star、commit 数不是产品质量直接证据；Kunpeng 研究级代码较小，CozyClay / Ekza 功能覆盖虽广，仍须按所需范围验证。

## 4. WAR-37 / DirectorPlan 集成最小边界
WAR-37 已在用户日常 Chrome `canvas.localhost` 内通过正式 Agent 创建 Beat×1、Shot×4、Story Basis×1 六原生节点；Agent 定位 Shot02 已验证。现阶段不是正式 typed Candidate/Gate，不应误用模拟审阅。

最小方案：
1. Canvas 原生节点仅承载 **3D Blocking 工作台入口、绑定状态与预览缩略图**，不复制 DirectorPlan 或内部生成图。
2. 3D 场景应有自身 `sceneId / revision / serialized document`；映射 `actorId↔story entity`、`cameraId↔shotId`、`timeRange↔Beat/Shot`。不强行写回 WAR-35 Schema。
3. Agent 对工作台执行读状态、作用域内命令、验证与截图；每次修改记录 base revision / 源指纹、changed paths 与受影响 Shot 范围；工作台自身的 Undo 或 Lock **不能代替** DirectorPlan 的正式 Candidate/Diff/审批。
4. 跨 Origin iframe 有 postMessage Origin 校验、CSP、CORS、鉴权与资源代理问题；优先验证 **独立页/独立窗口 + Canvas 节点深链/预览**，再讨论 iframe 或原生组件嵌入。
5. Shot 层只是导演预演视图；已有 CanvasConnection 专供 Canvas 原生生成关系，不要把 Shot/Action/Blocking 派生关系写入它。
6. 关键 QC 为 actor/prop 位置、连续动作相位、视线、构图、实体遮挡与镜头切换；其结果应带验证等级，而不是仅靠画面看上去正确。

## 5. Web / Blender / 混合对比（未决）
| 路线 | 现成功能 | 轻交互体验 | Agent 自动化 | 几何/骨骼/高级动画 | 最主要代价 |
| --- | --- | --- | --- | --- | --- |
| Web 3D 独立导演台 | CozyClay / Kunpeng 已有场景/镜头/Agent 工作流 | 高 | 取决于对外状态 API | 范围较浅或偏具体模型 | 工程数据映射、产品许可、插件嵌入与维护 |
| Blender + 脚本/API/MCP | DCC 与精确建模/视线/遮挡/动画成熟 | 经 Canvas 操作需桥接 UI | 可脚本化，可 headless | 最强 | 实时浏览器交互与 Blender 状态同步 |
| Web + Blender 混合 | 预演编辑 + 专项验证可覆盖 | 高，但切换成本存在 | 必须管理双数据面 | 强 | **双状态源/导入导出/同步冲突**，并不自动是最优 |

对基本的两人一场景、数个 Shot、站位、道具、摄影机、时间线，Web 不必依赖 Blender。高精度遮挡、双眼视线、复杂 Rig/约束/物理与高质量预演，Blender 仍是可靠 fallback；是否为第一阶段必须需以实际例子验收，而非预设。

## 6. 进入实验前建议的前三甲
1. **CozyClay（完整度基线）**：验证现成 Agent + 可视化同工程，是否足以承担高质量 Blocking；主要风险 AGPL/巨大 UI/二次开发。
2. **Kunpeng Director（数据映射基线）**：验证导入 Scene、稳定 ID、单 Shot 改动、锁/历史、Agent 复检，优先对照 DirectorPlan；主要风险小型/较新代码、无充分 GLB/IK 和真实用户成熟度。
3. **StoryAI 3D Director Desk（轻量嵌入基线）**：验证作为 Canvas 嵌入入口改造量；现有 bridge 不等于通用场景控制；缺动态动作。
Topview 作为 **Agent 导向、Apache-2.0 备选**；若前三者许可、API、现场体验有重大阻塞，可替换 StoryAI。Ekza 为骨骼补强对照而非同类前三。

最小验证计划（**仅提议，未执行**）：
- 一致用例：双人、北墙桌、东墙门、钥匙/文件夹、三机位、3 Shot、8~12s；不重做 WAR-72 全实验。
- 对每个候选在独立端口/文件夹运行 Demo，不连接正式 Canvas、不启动 H3/GPU 生成；记录启动/浏览器 UI 截图/功能实测。
- 演示用户手摆位置、人物朝向/手部姿势、镜头取景及切换、Shot 间时间轴；保存并重新打开后应可恢复。
- 演示 Agent 读真实 Scene ID → **仅改 Shot02 机位或 actor 位置** → 在原生 UI 可见 → 检查 Shot01/03 与人工锁是否保持 → 重载恢复；导出 JSON 或有证据的接口调用。
- 专项检验静帧是否真能回答“钥匙被文件夹遮挡、主角是否可见、相邻镜空间逻辑”；判定“画面可观察”与“程序验证”不同。
- 记录源码 Commit、运行命令、浏览器版本、测试结果、截图、许可证核对，不在未证实前称为正式兼容。

## 7. 五个结论（供审阅）
1. **已有项目大致满足需求？** 存在：CozyClay / Kunpeng 在代码与功能表面覆盖多数核心环节；没有完成实机体验与 Canvas 兼容证明。
2. **最接近直接使用？** 完整独立工具 CozyClay；Agent 数据改写 Kunpeng；最轻嵌入 StoryAI，三者不是同一个最优。
3. **集成需开发？** 宿主通信/鉴权、scene-shot ID 映射、存储恢复、项目版本差异、节点 UI/截图、验证层级与与审批隔离。
4. **哪些仍依赖 Blender？** 精确复杂骨骼、几何遮挡、双眼视线和较高保真动画/复杂约束的**可信兜底**；不是每个基本 Block 都必须使用。
5. **值得自研 Web 3D 工作台？** 现阶段不值得从零造全套；先做候选单独体验 + 复用优先的最小接口适配测试，再决定是否局部补功能。最终选型未冻结。

## 8. 本轮实际操作与边界
- 已读取 Eric 最新 linear-task-collab SKILL 与其操作说明，核对 WAR-37 最新资料入口与用户日常 Chrome 环境。
- 全部外部仓库仅存 `/tmp/canvas-lab-web3d-review-20261117/`，非生产树；仅 git 浅克隆及源代码读取。
- 未启动任何候选、未运行它们的自动测试、未生成媒体；未改 DirectorPlan Schema、Canvas Lab 核心源码、Canvas 节点或浏览器。
- 本调研文档为**阶段一研究草案**，待用户审阅后再决定下一轮验证对象、实验 Issue 和是否接入 Canvas Lab。
