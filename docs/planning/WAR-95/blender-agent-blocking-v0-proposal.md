# WAR-95｜Blender MCP × Agent 3D Blocking v0：能力清单与最小设计（阶段 A）

日期：2026-11-17｜设备：Eric（WSL2 + Windows Blender）｜状态：**设计草案，待用户审阅；未启动 Blender/MCP 实验**。
Linear：https://linear.app/xiangshushu/issue/WAR-95
项目：`/home/sean/projects/canvas-lab`

## 0. 决策摘要

**推荐：保留 Blender 为唯一 v0 场景状态源；复用现有 Blender bpy 脚本、现有 Blender MCP 连接与 Eric 独立 3D 工程资源。**
Director Skill 仍作导演判断；3D 只负责可视化、可计算空间证据；Canvas/DirectorPlan 正式审批由现有体系承担。
对 Agent 暴露少量**受限、可重放的场景命令**。交互优先现有 MCP 的 `execute_blender_code` 调用 bpy；大批量确定性计算、低成本 CPU 渲染与重新打开验收可以调用同一命令执行器的独立 Blender 后台 Python 模式。MCP 是通信适配层，不必承担全部 3D 判断和渲染。
阶段 B 在用户确认后另行启动：**Agent 读结构化 Blocking/冻结派生事实→从空白场景构建独立场景（允许 append 代理模板，不允许仅打开现成 WAR-72 场景充当建场）→配置 Shot02/03→复检→只修改 Shot02 摄影机→前后对照→保存重开**。本轮仅形成方案，不执行。

## 1. 能力现状与证据等级

分类：**S=本轮静态核对到代码/文件/配置**；**H=历史报告已有实际成功证据（并非本轮实测）**；**U=本轮仍未验证**。

| 能力 | 当前判断 | 可复用入口 / 边界 |
|---|---|---|
| Windows Blender | S + H | Windows 安装文件存在：`/mnt/c/Users/xiang/AppData/Local/Programs/Blender Foundation/Blender 5.2.3/blender-5.2.3-windows-x64/blender.exe`；WAR-72 round5 执行/重新打开日志确认为 **5.2.3 LTS**。WSL 中无 `blender` 命令、Python 无独立 `bpy` 包；实际 bpy 在 Windows Blender 进程中运行 |
| MCP 实例池 | S + H | `/home/sean/projects/3d/scripts/blender-mcp/{pool_server.py,lazy_server.py,instance_bootstrap.py}`；历史 2026-10-23 基线 `mcp-for-blender 2.2.3`、protocol 14，池 9877–9899，首次实际工具调用懒启动**独立 Windows Blender GUI**，不干扰 9876 前台实例；本轮未启动/复验 |
| Codex Blender MCP | S | `/home/sean/.codex/config.toml` 已配置 `pool_server.py`，但 `enabled=false`，关键工具配置为需要批准；**本轮未更改开关** |
| Pi Agent Blender MCP | S | `/home/sean/.pi/agent/config/mcp/mcp.json` 有 `blender` 条目（同池服务）；配置存在≠本轮连接或工具通过 |
| Canvas Agent Blender MCP | H | `docs/agent/canvas-agent-remote-control-20261112.md` 记录当时 `blender` 未启用；Canvas Agent 正式读写画布已历史验证，**尚未证明其调用 Blender**。本轮不启动 Canvas Agent |
| 直接 bpy 操作 | H | WAR-72/91/92 真实运行过创建基础几何/相机、关键帧、双眼射线、投影画幅、BVH 接触检查、Cycles CPU 静帧、`.blend` 保存/重开；并非完整 Agent 工作流 |
| MCP 工具面 | S + H | 已有 `get_scene_info`、`execute_blender_code`、`look`、`get_addon_status`、`search_assets`；旧文档说明 `look` 的 Windows/WSL 截图路径 bug 已由 `lazy_server.py` 补丁处理并历史复验。**MCP 传输与 Agent 端到端当前未再测** |
| 动画和角色姿势 | H/局部 U | WAR-72/92 代理关键帧；3D 工程已有 Ellie Pose Asset、Quaternius 同构 65 骨角色 + UAL1/UAL2 动作的历史 MCP 实测。自动从任意剧本文字映射到通用 Rig、逼真接触/步态与跨 Rig retarget 仍 U |
| 场景保存/恢复 | H；Agent 命令层 U | WAR-72、WAR-91/92 的可编辑 `.blend` 与 reopen 日志已存在；**稳定 ID、受限局部修改后无副作用重开**尚未作为 v0 流程验证 |
| 资产库 | S + H/当前 U | 独立 3D 工程 `production.library`、`production.scene` 有项目资产归档、语义需求、场景规格和 hash/review 机制。2026-10-23 文档称 I 盘精选库已注册为 Asset Browser `I-BlenderAssets`；**本轮未证实挂载/最新内容** |

重要：本轮只读枚举了 MCP 的程序和配置；没有调用任何实际 Blender MCP 工具，也没有开启新的 Blender 进程。已有“可执行”只指历史/实现能力，不可当作新方案已经通过完整自动导演验收。

## 2. 现有资产与程序：优先复用

### Canvas Lab 原有验证资产（全只读）

- `docs/validation/WAR-72/war72-blender-round3.py`：低模人物的头、躯干、手、眼睛标记，桌/墙/门、钥匙/文件/蓝夹、相机、关键帧、路径射线、静帧与保存。
- `docs/validation/WAR-72/round4/physical-recheck-b.py`、`candidate-b/WAR72_physical_B.blend`：人体手部代理、碰撞/BVH、周双眼与路径，仍保留右前臂穿桌反例。
- `docs/validation/WAR-72/round5/shot02-coverage.py`、`evidence/WAR72_shot02_coverage.blend`：40mm/85mm 机位及关键道具投影大小、像素框、遮挡、多个相机/静帧；最适合复用 Shot02/03 镜头对照逻辑。
- `docs/validation/WAR-91/v1/WAR91_derived_cameras.blend` 与 `docs/validation/WAR-92/v1…v4/derived-blocking-scene.blend`、脚本/JSON：属于**新版四镜派生**证据，不能与 WAR-72 的旧 Shot02/03 偷换；建议在 v0 输入选择时显式写 `source_case` 和源 SHA。

本轮在 Canvas Lab 仓库（排除构建和依赖目录）发现 **10 个 .blend / 3D 格式文件，均是上述验证产物**。未看到单独成熟的通用角色/家具资产库。不要因此重新搭建从零资产系统。

### 既有独立 3D 工程（Eric）

- `/home/sean/projects/3d/scripts/blender-mcp/`：既有 Windows Blender MCP 池、隔离/回收；**复用、不复制/修改池**。
- `/home/sean/projects/3d/production.scene` 与 `production.library`（见 `docs/asset-library-workflow.md`）：静态资产准备、布局规格、相机姿势、场景版本、CPU 静帧、审阅与 SHA；仅静态场景/摄影机保证，不等同复杂人物动画引擎。
- `/home/sean/projects/3d/.production-runs/shared-reuse/assets`：已发现 `ph-chinese_armchair-r001`、`ph-chinese_tea_table-r001`。它们并非 D 案件必须资产，不为“有模型”而强行导入。
- `/home/sean/projects/3d/.production-runs/character-animation-pilot-20261018/`：历史已测 Ellie、Quaternius Base Character（65 骨）与 UAL1/2 同 Rig 动画；参考 `docs/plans/character-animation-mcp-20261018/README.md`、`source-record.json`。Ellie 1867 骨、旧角色 23 骨和 Quaternius 65 骨不同构；不能混用 Action/Pose。素材许可按原来源记录核实，不能以免费一概推定可转售或再分发。
- `/mnt/i/BlenderAssets`：旧手册描述精选库、原始来源、许可和版本控制；**当前是否可访问、是否有适用人体/桌椅模型待阶段 B 只读检查**。缺失时使用确定性代理，不从网络自行下载。

## 3. v0 场景精度规则：由检查问题选择，而非统一高模

全场米制，x 正东、y 正北、z 正上；原始剧本仅冻结相对空间，派生世界尺寸需标记“测试假设”并保存。v0 的精度层不表示艺术精细度，也不保证真实人体力学。

| 对象 | v0 默认 | 仅当验证任务要求时提升 |
|---|---|---|
| 房间、北墙、东门 | L0：立方体/开口边界与尺寸，保留门洞和通行碰撞 | 当镜头视线/穿行依赖门框时 L1 补门厚、真实开合 |
| 长桌、椅、静态家具 | L1：尺寸、台面高度、支撑、碰撞包围体准确 | 需要手臂接触/拍特写时细化桌缘及支撑面 |
| 林、周 | L1：可操控独立头/胸/骨盆/肩/上下臂/手与**左右双眼点**，关节长度显式；使用历史代理，不能用一个圆柱证明自然人体遮挡 | 多步行/可信人体姿势才启用同 Rig 的 Quaternius L2；骨架姿态及足底接触仍须检验 |
| 钥匙、纸、蓝夹 | L1：真实任务轮廓、尺寸/厚度/覆盖表面、高度和接触；钥匙位置 K 不得悄然漂移 | 只有画幅/特写/接触不充分时增强可见几何；不追求纹理 |
| 背景细节 | L0：不影响几何时可省略，贴标识颜色即可 | 只有构图识别受影响才补充 |
| Shot 摄影机 | 参数准确：世界矩阵、镜头焦段/传感器、目标或旋转、分辨率/比例、帧时态和近远裁剪 | 同时输出视锥、像素投影、被挡样本；“镜头看得见”≠“观众能认出” |

**建议 v0 固定一套可重放的代理基础件，不建海量资产库**。首次以 WAR-72/92 工作副本得到已有模型；后续“从零”自动搭建的可行性可由同一小规模几何工厂创建相同类别物体，不要求全套通用模型导入。Agent 无权绕过用户意图自行替换更精细资产。

## 4. Agent→3D 最小命令层与安全边界

采用 **Agent 决策 + 小型受控命令层 + Blender bpy**；不让 Agent 每次随意生成一整段无边界 Python 改写场景。v0 允许 Python 作为命令实现，但参数/目标/结果结构化。

建议仅六类命令（仅方案，阶段 A 不实现）：

1. `scene.inspect_or_build(spec, source_hashes)`：校验基础输入、单位、sceneId、对象稳定 ID；加载只读基础工程的副本或按参数化原语建立新场景；给每对象设置 `clab_id`、`role`，场景与 Beat/Shot 绑定写侧车 JSON。
2. `camera.upsert(shotId, cameraId, transform, lens, sensor, frameRange)`：只改指定相机；在 Blender 相机视图呈现取景边界，并用助手对象/数值报告显示视锥；原有演员/道具坐标不变。
3. `scene.check(scope, frames)`：关键 K 坐标、周双眼到 K 射线（含路径抽样）、摄影机射线、投影画幅/可见比例、明显碰撞/手可达、轴线与相邻镜状态；每项保存可计算值、方法、输入版本、假设和 U/FAIL/PASS 分类。
4. `preview.render(shotId, frames, config)`：固定 960×540、CPU、少采样，同参数输出 before/after 和实际镜头画幅；禁止以截图代替几何证据。
5. `candidate.apply_patch(baseRevision, allowedIds, operations)`：白名单对象、字段及期望基线指纹；创建独立候选副本并执行机位局部移动，拒绝非目标变化；回读前后全体对象/关键帧的规范化状态，输出 `changedIds` 与 `affectedShotIds`，失败不覆盖已保存基线。
6. `snapshot.save_and_reopen(candidateId)`：候选 `.blend`、映射 JSON、配置/命令、数值 QC、预览、SHA；重新打开后比较 ID、相机和关键对象状态。恢复的是 Blender 候选，不是 DirectorPlan 的正式 Review/Approval。

最低侧车结构（**仅 v0 工具层草案，不修改 WAR-35 Schema**）：`sceneId, sourceCase, sourceSha, baseRevision, candidateId, objects{clabId,blenderObjectName,role}, cameras{shotId,cameraId}, timeMap{beatId,shotId,frames}, allowedIds, commands, diff, checks, evidencePaths, unknowns`。

**优先验证命令级幂等**：同一个 `commandId` 和同一 `baseRevision` 不重复产生几何对象；不同源指纹/过期修订拒绝；超出白名单拒绝。默认不删除原始对象、不写入冻结源，不持久化外部目录的凭据。首轮不搭服务、不加数据库、不设新的数据契约。

## 5. 局部修订的具体交互（Shot02 摄影机）

输入例：「把 Shot02 摄影机向左移一点，让钥匙更清楚；林、周、桌面道具不动」。

1. Agent 解析为 `target=Shot02.camera`、`locked=[Lin,Zhou,table,key,papers,folder,Shot03 camera]`；解释 trade-off：可能放大 K，但周/林离框、可见性、180°轴线或 Shot03 接缝可能改变。
2. **先提议参数化候选**（“左”以当前相机局部水平轴定义；需要明确相机坐标系并在证据中保存实际位移米数），不直接将模糊词转化为不可追溯编辑。
3. 在独立候选仅平移 Shot02 相机，不改焦段/人物/道具。生成同一时态前后静帧、摄影机视锥/位姿差异、K 投影包围框/未挡比例、头手是否入画与 Shot03 相邻状态核对。
4. 硬性断言：锁定对象世界矩阵/关键帧签名一致；Shot03 相机不变；场景来源/坐标基准相同。若渲染器需要暂改活动相机/帧，保存前恢复这些临时上下文状态。
5. 输出 `changedIds=[Shot02.camera]`，`affectedShotIds=[Shot02,Shot03?]`（Shot03 仅当确有接缝影响时标注“需复核”，不等于修改它）；展示改进与损失，不把投影变大当作“观众已识别”的证明。
6. 用户可继续讨论或丢弃候选；保存候选只表示**3D 状态已持久化**，不触发 DirectorPlan 正式接受。

## 6. 有限运行验证（阶段 B 方案，等待批准）

**输入与隔离**：读取 WAR-72 派生空间和 Shot02/03，明确其不同于 WAR-90/91/92 新版四镜；使用源文件的只读副本和 SHA。候选目录建议 `docs/validation/WAR-95/` 研究脚本/数值报告，二进制 `.blend`/PNG 留本地忽略目录，Git 仅存可追溯文本/manifest。不得改 WAR-72/91/92 目录任何字节。

| 步骤 | 最小验收 | 失败/未知也可报告 |
|---|---|---|
| A. Agent 从 Blocking 建场 | Agent 将已知 Blocking 映射为规格，从空白场景自动创建两演员、桌/门/K/纸/蓝夹与稳定 ID；可复用已有代理几何模板，但**仅重新打开 WAR-72 成品文件不算通过** | 纯文本缺尺寸时标记假设，不声称导演输入自带精确坐标 |
| B. 建 Shot02/03 摄影机 | 两机位世界矩阵、焦段与 framing 参数可回读，视锥/静帧能对应 shotId | 镜头未保全人物或 K 过小仍保留 FAIL |
| C. 几何/视觉 QC | 至少 T0/T1/T2；双眼视线和 K/画幅，明显接触/穿模，数值、静帧和未证三类分离 | WAR-72 已知手臂穿桌、观众识别 U 不要求“修绿” |
| D. 单镜候选修订 | Agent 提出有参位移及预期影响，仅 Shot02 摄影机允许变化；实际回读 diff、前后帧；目标外未变化 | 被拒绝也是有效结果，需说明原因 |
| E. 保存/恢复/防护 | 保存独立工程 + source/hash + command record；重新打开同 ID/对象状态；输入冲突/非法目标修改能明确拒绝 | 恢复失败保留文件和故障日志，不算完成闭环 |

**验收不是“画面更好看”**：客观合格为能够定位、构建、检测、白名单单点修改、保留非目标状态、恢复候选与输出证据；叙事成功/观众识别/正式 Plan Approval 均 U，不因工具合格自动宣称通过。

## 7. 最少适配工作 / 推荐实施优先次序

- **必需（少量独立实验代码）**：一份小型输入/对象 ID sidecar；一份 bpy 命令分发/验证器；只读导入 WAR-72/92 几何代理的适配；标准化前后对象/相机状态快照与 SHA；自动保存/重开脚本和简要 diff/QC JSON。
- **直接复用**：MCP Pool/Windows 安装、Blender Python API、WAR-72/91/92 现有脚本几何算法、`production.scene` 的场景规格/证据结构思想和可用方法；不先改已有 3D 工程源码。
- **可选后置**：Quaternius 65 骨与动作库、通用 rig/IK/retarget、逐帧动作审查、完整资产库、Canvas 节点深链/预览、Web3D 实时窗、GPU 渲染、视频生成/引导。
- **工具路径建议**：A）优先使用已存在、历史验过的 MCP + `execute_blender_code`，在独立 Blender 会话内通过受控命令执行 bpy；B）若 MCP 懒启动/截屏/会话状态使复现难，**相同 bpy 执行器**改用 Windows Blender `--background --python` 独立 CPU 运行。两个路径共用命令 spec 与输出，不产生第二套场景数据源。当前 Codex/Canvas Agent 的 blender MCP 均不应在阶段 A 强行启用；阶段 B 需要显式授权并验证接入路径。
- **研究闭环范围**：Blender 原生 UI 人工查看可在阶段 B 作为辅助；Canvas 只预留 `sceneId/shotId/candidateId/evidencePaths`，不在此 Issue 开发画布。

## 8. 需要用户确认的三项决定

**D1 · 人体代理**：推荐 v0 使用 WAR-72/92 已知可调整代理 + 双眼/手部关键点；当这一代理无法回答导演问题时再引入 Quaternius 同构 65 骨 Rig。

**D2 · 执行通道**：推荐 MCP 是交互入口，bpy 是唯一 3D 修改引擎，CPU 后台脚本是可靠的批处理/重开验证通道；不要求“所有事情均经 MCP”。

**D3 · 验收和交互**：推荐仅限《错过的钥匙》一个 Shot02 机位改动，保留 Shot03 邻镜检查和所有对象锁定；用户通过本对话先看 preflight/差异报告，再用 Blender 静帧或真实 Blender 画面评审，Canvas 原生集成后置。

**2026-11-17 用户已批准 D1–D3：**D1 WAR-72/92 可调代理优先，D2 MCP 交互 + bpy 后台 CPU 批处理，D3 Shot02 单镜局部修订 + Shot03 邻镜检查。阶段 B 已获限定授权（仅独立场景、有限验证；不改变正式 MCP 配置、生产代码、冻结实验或 Canvas）。阶段 A 的历史结论保留，阶段 B 的实际证据见 `docs/validation/WAR-95/README.md`，待验事实不得预写为已通过。

## 9. 依据与可追溯入口

1. `docs/validation/WAR-72/README.md`、`round3/report.md`、`round4/REPORT.md`、`round5/REPORT.md`、各脚本/证据（冻结，仅只读）。WAR-72 收口 Git：`aa3572c7830318ef38b937237031d1f9b5cd28cd`。
2. WAR-91、WAR-92 的最新 Linear 正文及 `docs/validation/WAR-91/`、`WAR-92/` 派生场景与脚本（冻结，不覆盖）。
3. `docs/agent/canvas-agent-remote-control-20261112.md`；`docs/study/web3d-blocking-workbench-survey-20261117.md`（当前选型明确以 Blender 优先，Web3D 备选）。
4. 独立 3D 仓库：`/home/sean/projects/3d/docs/blender-mcp-pool.md`、`asset-library-workflow.md`、`plans/character-animation-mcp-20261018/README.md`。
5. Blender 5.2 官方 Python API：`https://docs.blender.org/api/5.2/bpy.types.Scene.html`（ray_cast/frame_set）、`https://docs.blender.org/api/5.2/bpy_extras.object_utils.html`（world_to_camera_view）、`https://docs.blender.org/api/5.2/bpy.ops.wm.html`（save_as_mainfile）。
