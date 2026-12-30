# WAR-42｜《错过的钥匙》四镜可视化导演样例（2026-11-18）

**交付状态：一个完整的技术预演与导演阅读样例已生成并经浏览器测试；专业质量仍为研究候选，未正式通过。**

## 这轮为什么做

用户指出 ChatGPT 对导演工作流的理解进度与用户能看到、能判断的结果不同步。用户选择**优先把一个案例从叙事/Beat 到 Shot、3D Blocking、检查结果的视觉样例连贯跑完，再决定哪些阶段应在 Canvas 显示、哪些由用户与 Agent 交互**；中途可直接解决工程错误，不继续为每项能力往 Canvas 增加普通节点。此次专注当前 R2 四镜《错过的钥匙》，不重新研究三套旧 Skill，不重建 WAR-35 Schema，不运行 H3 或 ComfyUI，不盲目加节点。

## 直接打开已验收的本地审阅页面

**Eric Windows Chrome：** `http://canvas.localhost/study/war42-four-shot-r2-v02/director-review-final.html`

该页独立于正常 Canvas 编辑界面，使用相同 Eric Vite 服务，只读展示真实图片与解释，**不操作现有 Canvas 数据**。页面包括：
1. 六个由 R2 四镜叙事整理的 Beat *阅读导航*（不是正式 typed Beat）及 Shot 归属；
2. 同一 Blender 场景的四镜 **15 个关键帧**，可逐帧、自动翻页、放大；明确不是已验证镜长或成片；
3. 四镜实际对白/动作顺序、镜头任务、摄影意图与未解决问题；
4. 一张共享场景拓扑说明（文字意图示意，不是精确蓝图）；
5. Shot02 原始失败版 / v0.1 / v0.2 几何采样对比，四张实际新旧白模预览；
6. 黄色 K 定位圈：由 Blender 相机和固定/移动键模型位置投影计算，可关闭；**仅作定位辅助，不是图像识别或观众可读性通过证明**。

### 输入身份和边界

- 冻结 R2 输入：`docs/planning/WAR-37/prototype-data.js` SHA-256 `4033672345cb0c63f92adc496d50f1d069a3f27183c7622b9c76100ba7f8498c`；
- R2 sourceSha：`58c5895d5d041703fca10f56ffcb96792796953803d32c66edcb7f94b7c7318f`，pilotRevision：`6cbcaf51a55e4bb0a097147eb34dd3cb`；
- 当前工作台有用户已接受的四镜 R2 文字试点，但 `formalApproval=false`、`identityVerified=false`，不是可直接审批的 WAR-35 typed Plan；
- 既有 v0 四镜部分白模失败目录 `docs/validation/WAR-42/r2-four-shot-3d-v0/` **原样保留**；v0.1、v0.2 均是独立候选，不修改旧结果。
- 旧 WAR-95 八镜的工作不能当成当前四镜的审阅证据。新 SceneSpec 的数值位置、机位、时间状态与 B1–B6 导航标签均是**本轮试验假设**，不能伪称为来源或批准内容。

## 技术流程与真实结果

| 阶段 | 已执行 | 可确认的范围 |
|---|---|---|
| R2 文本与四句对白冻结 | 核对来源 SHA、4 个 Shot 顺序、对白/状态边界 | 字面信息及用户已接受 R2 试点，不是正式 typed Beat |
| 叙事→Shot 可视映射 | 建立 B1–B6 导航与四镜 15 个关键状态 | 便于读整场；Beat ID 是阅读标签，不作 Schema 继承 |
| 共享 3D Scene | 在 Windows Blender 5.2.3 后台从旧 v0 .blend **另存新版本**，生成 Shot01–04 四台摄影机与简化人体、同一套道具 | 统一白模和关键帧；新 v0.2 与旧 v0/v0.1 不互相覆盖 |
| 遮挡与动作时态 | v0、v0.1、v0.2 分别读取 12 条 K 区域射线与主要遮挡物，并核查两个切点的共享状态 | Shot02 在 v0.2 从 f18 0/12 遮挡变为 f35 9/12 **由蓝夹遮挡**；不是观众识别效果 |
| 四镜图片 | v0.2 场景渲染 15 张 960×540 Workbench PNG；图像与 .blend 留 Eric | Shot01–04 能按顺序看见粗略空间和关键时间状态；不证明真实表演、剪辑和自然节奏 |
| 导演审阅与可视交付 | 生成可阅读页面 + 可关闭 K 投影标注，独立 Chromium 完成 **19 项浏览器检查 PASS** | 页面已真实可用；未对 Canvas 现有 12 节点、DirectorPlan、Agent 插件做写入 |
| 正式互动闭环 | **未执行** | 用户看到完整样例之后再决定 Canvas 层级与 Review 交互；不伪装按钮已具正式 Gate |

### 关键数值冻结

- 旧 v0：Shot02 首次显露 **8/12** 条视线受纸叠阻挡；蓝夹落下后仍 **8/12** 由纸叠挡住 → FAIL。
- 第一轮 v0.1：Shot02 首次 **0/12**，蓝夹落下后 **0/12** → 原纸叠问题解决，蓝夹遮挡仍 FAIL。
- 第二轮 v0.2：Shot02 首次 **0/12**，蓝夹落下后 **9/12**，新遮挡物为 **prop:blueFolder** → **采样中的遮挡因果改善**，不自动 PASS 整个 Shot。
- 当前 Blender 代理边界：Shot02 f40→Shot03 f41 的右手世界位移 **0.01m**；Shot03 f67→Shot04 f68 的唯一钥匙根位置位移 **0m**；拾取前未复制钥匙。这仅是离散状态检查，不验证真实手部运动、交付或观众理解。
- Shot01 隐钥匙 v0.1 的纸叠遮挡采样为 **12/12**；v0.2 重新画四镜，但此项没有独立复测自动断言。

## 研究资料与文件

| 路径（相对本目录） | 作用 |
|---|---|
| `visual-run-spec.json` | R2/Beat 导航/Shot/SceneSpec 文本冻结，SHA `a8195fb72b20b6feeeafa1c7d2fded0443ae4663eb39352e0087482d5d515632` |
| `render_four_shot_storyboard.py` 与 `render-report.json` | 独立 v0.1 初次四镜渲染，负例保留 |
| `geometry-v0.2/geometry_correction.py`、`geometry-report.json` | 调整蓝夹承托区与 Shot02 机位，记录 0→9 采样 |
| `geometry-v0.2/render_full_storyboard.py`、`full-storyboard-report.json` | v0.2 共享场景四镜 15 帧、切点世界位置检查，报告 SHA `fd3b2bcaf66040bf5d9916854b7cad4d0acddaa133a909c955da6d2e41b51327` |
| `geometry-v0.2/projected-key-anchors.json` | 真实 Blender 摄影机投影生成 15 个 K 辅助标注位置，SHA `c4284077865482278b4a5df95659b69a736766366f7b58b5a05aaec20698bf30` |
| `build_director_review.py`、`build_annotated_review.py`、`finalize_director_review.py` | 从冻结 JSON 和图片生成独立 HTML 审阅体验 |
| `geometry-v0.2/director-review-final.html` | 可打开的最终阅读页，SHA `554d84237ea5eef5bbee38fdc16bfb71064d1bb884db51e8e5cc7c8af83ea425` |
| `geometry-v0.2/browser-review-smoke-final.json` | 19 项 Chromium 验证，SHA `3474f0e505871a606c22d68dec6d6a2b610534ef79d1fb1647636fa614b853a7` |
| `visual-review-findings.md` | 本轮专业判断、Remaining Risks、后续 Canvas 决策节点 |
| `geometry-v0.2/*.png`, `geometry-v0.2/*.blend` | 研究级视觉媒体：**Eric 本地保存，不进入 Git** |

实际 Windows Blender 命令是后台 `blender.exe -b <旧版 .blend> -t 2 --python <新实验脚本>`，使用 Workbench 渲染。**新 v0.1 / v0.2 是 ChatGPT 经 Eric 的直接 Blender 后台执行**，并非声称由同一次现有 Canvas Agent 模型线程实际调用 MCP；此前 WAR-42 v0 已单独证实过 Agent → Blender MCP → Canvas 的真实工具链。

## 明确不包含

当前样例**没有**完成：新一轮 Director Skill 专业模型自动生成并批准全部 Beat/Shot、WAR-35 正式 Revision/Gate、真实演员 Rig 或自然交付、连续视频、35–40 秒容量实测、H3/ComfyUI 成片或观众可读性验证，也未将这些新结果写入日常 Canvas。上述范围不能因页面能播放静帧而升级为已通过。

**当前下一步：** 用户先完整浏览四镜视觉样例，再一起决定 Beat、Blocking/3D、Shot 和 Review 分别是否应在 Canvas 展现，以及哪些决定需要用户参与。不要继续盲目添加独立图片卡，也不要将镜头建议或几何改善自动批准。
