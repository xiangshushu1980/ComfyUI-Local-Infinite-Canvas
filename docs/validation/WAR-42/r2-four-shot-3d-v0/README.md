# WAR-42 · 当前 R2 四镜 Shot02/03 · 3D SceneSpec / 白模预演 v0

**最新状态：真实 Canvas Agent → Blender MCP → 新白模与四张静帧 → Canvas 原生图片证据节点均已实际执行；导演效果第一版 NOT ACCEPTED。** 使用的源为 WAR-90/WAR-37 R2 **四镜**试点，非 WAR-95 八镜正式继承；无正式 WAR-35 Approval。第一版质量审阅权威正文：`review-20261118.md`。Canvas 现有 12 节点、0 connections；图片浏览器像素显示仍待用户在日常 Chrome 核实。

## 不变量与依据

- 权威输入：`docs/planning/WAR-37/prototype-data.js`，文件 SHA-256 `4033672345cb0c63f92adc496d50f1d069a3f27183c7622b9c76100ba7f8498c`。
- Pilot sourceSha `58c5895d5d041703fca10f56ffcb96792796953803d32c66edcb7f94b7c7318f`；revisionId `6cbcaf51a55e4bb0a097147eb34dd3cb`。
- Shot02 textSha `547f71e9cdb20bf0671890c7f0ab4c02c4c7f288fddabf4de87631d78d0553b6`；Shot03 textSha `306a151a3dfc07e6cbfccd99acd998bcebe654e463a10fae48a479e9253b3163`。
- `derive_scene_spec.py` 校验上述冻结值、四镜 ID、每条约束的原文锚点；生成 `scene-spec.json`（SHA-256 `c0aed2f645a6817074099f13cedcead9a56391ede93824d8f4b9c63c69395ca4`）。
- **10 条源约束**：唯一 K 不动、首次显露、夹/文件承托、再遮挡、林躯干隔周眼线、周未知钥匙、Shot02→03 右手轻理同运动阶段、问句真实打断、Shot03 左手揭夹、同侧双人镜。
- **4 项尚待人工接受的假设**：①从 WAR-95/WAR-72 *旧八镜* 借用坐标起点（非证据继承）；②人物手臂与道具抽象几何；③当前四镜的新镜头位置/焦段；④1–67 帧的代理时态（不是来源真实镜长或 35–40 秒精确时序）。全部 `status=unapproved`。

## Blender 实验脚本与已验证输出

- 脚本 `build_scene_via_blender.py`，SHA-256 `18915f2f065dbaa7cc827e38555b88a460748efda726178df15901d7be845e95`；Python 语法检查 PASS，**已通过真实 Canvas Agent 调用 Blender MCP 执行完成**。
- 通过 Canvas Agent 已 ready 的 Blender MCP 单次执行该脚本。会在 Agent 专用 lease Blender 内新建唯一场景 `WAR42_R2_Shot02_03_Provisional`，不调用 factory reset、不删除既有数据；限定技术代理/Workbench 静帧，不跑 H3/ComfyUI/Cycles 生成。
- **实际生成并独立校验文件存在、PNG 800×450 尺寸及 SHA**：`war42-r2-shot02-03-provisional.blend`、`shot02-key-visible.png`、`shot02-blue-folder-covers.png`、`shot03-entry-continuous.png`、`shot03-folder-lift-reveals.png`、`scene-build-result.json`。包含 47 个代理物体；.blend 尚未在另一 Blender 进程重开。所有图片与 .blend 只保留 Eric 本地，**不纳入 Git**；SHA 详见 `review-20261118.md`。
- 脚本检查 K 区域 12 条样本射线的遮挡物和图中投影宽度（**并非观众辨认概率**）。失败必须原样记录并停止，不在同一产物路径覆写或自修复。
- **第一版专业检查 NOT ACCEPTED**：Shot02 首露/蓝夹再次遮挡时均为 8/12 射线受阻（主要挡物纸叠）；Shot03 在 41/61 帧均为 6/12，仍主要挡物纸叠。Shot02 人物遮挤关键桌面、Shot03 关键动作/钥匙很小。未通过影院/用户观众阅读、真实遮挡/表演/接触与跨切运动连续性验证，具体见 `review-20261118.md`。

## Canvas 与下一道门槛

- 连接的真实测试画布：`BjDW-xgNb_3E5WpH1QZj3`，原六个 R2 只读专业节点 + 一张旧 WAR-42 默认场景烟测卡 + **4 张失败候选图片证据 + 1 张审阅结论卡**，现共 **12 节点、0 条生成连接**。
- 白模建场回合未修改画布节点；之后通过真实 Canvas Agent 原生 `canvas_apply_ops` **仅新增** 4 张 image studyOnly 图片节点及一张诊断 text 卡。`verify_published_canvas.py` 已回读核验全部 ID、版本/来源、12 节点、0 connections；因 Agent API 压缩图片 `content`（`compactCanvasState`），**尚未从 UI 截图独立核验浏览器像素显示**。原始图片文件只存 Eric，画布使用小体积 JPEG data URI，而非本地路径假链接。
- 已回写 image 节点全部 `studyOnly=true`、`formalApproval=false`、`candidateVerdict=NOT_ACCEPTED`，绑定当前 Shot02/03 的 sourceSha/pilotRevision。保存只读核验报告 `canvas-evidence-import.json`，SHA-256 `38cb8570f9d70151c9367f761c5a44986a3e6e775d9284a2fc5a220f37191e4e`。图片不可视为正式导演通过、媒体验证或带审批的 Plan。
- 切点约束需重审：Shot02→03 右手“轻理”连续运动、周接近时态、K 始终原地与夹/文件承托；低模截图或离散射线无法替代连续动画、表演及观众阅读测试。

### 当前下一步

用户已通过 Remote Desktop Commander 的 Review 控件批准并执行原始 Agent 建模请求；安全审核不再是阻塞。第一版已形成**负例证据**，下一步建议让用户在日常 Chrome 确认四张图实际可见，并优先修正纸叠/蓝夹与 K 的三状态几何，再讨论 Shot02/03 摄影机变化；不自动修改正式 Plan、生产代码或原始 Skill。
