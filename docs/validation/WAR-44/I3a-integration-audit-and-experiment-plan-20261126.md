# WAR-44 · I3a 接入审计与真实创作实验规划（2026-11-26）

状态：只读接入审计及规划候选已完成，待用户确认样例与实施方案；未实施 I3b、未运行模型或 GPU、未创建实施工作树、未部署/合并。本文仅规划，不构成媒体执行授权。

## 1. 审计依据与基线

Eric DCR kshell 实时 list_devices 确认 Eric Online，显式选择 Eric；读取正式安装 linear-task-collab、project-docs 和必要 operations 章节，Linear WAR-44 Todo、WAR-43 Backlog、WAR-42 Done、WAR-39 Done、WAR-36/38/151 In Progress、WAR-126 Done；WAR-44/43 近期评论查询均为空。保留 WAR-43 前置，I4 WAR-159 负责真实局部返修与最终用户验收，不重审 I0–I2。

I2 工作树 /home/sean/projects/canvas-lab-worktrees/war-42-i2-20261126，HEAD 8df3a4f3a093a6916208f0579757c69cf33eee5c，git status --short 为空。交接 docs/validation/WAR-42/I2-accepted-handoff-I3-20261126.md SHA256 bd0b95677beed8aea44f6fda04b664197a36f9621d265353c86d15089e500a38 与 Linear 一致。权威工程设计：主树 docs/planning/WAR-37/d0-r1-minimal-engineering-contract-20261125.md §2–4、§6（E1/E6）。主树 HEAD d6b6731 且有其他 tracked WIP，不改其业务源码。3000/17373/8190 的 /health HTTP 均返回 200；仅 HTTP 连通性检查，不等于隔离能力已部署或目标画布已连接。

## 2. 实际可复用与阻塞

| 模块/工作树 | 观察 | 本轮接入要求 |
| --- | --- | --- |
| I2 8df3a4f | canvas-agent/src/director-service/runtime.ts 的 T1 cpu-frame、T2 cpu-compiler 或 codex-compiler（text probe）、T3 h3-disabled；HTTP 现有 initialize/plan/start/pause/cancel-unsent/snapshot/artifact/version；Node24+、WAR-35 gate adapter、RevisionStore 及原生投影/Activity | 复用正式单写、任务/Attempt、授权、回执、失效及投影；替换真实执行适配器，增加必要受控入口，不另建协调器 |
| WAR-36 war-36-d1-sol-repair-20261124 @ 01d2fe1afc8da03b79ebc375f8ebf9e7c0e9c00b | docs/planning/WAR-36/d1-offline/adapter.py/contract.py 等离线工具；typed 四镜已验 Schema/Graph；独立签核未完成且有 P2 诊断遗漏，不是越权放行 | 复用导演 Skill、冻结 WAR-35 正式 Gate 和必要 D1 规则；只解决实际样例需要的缺口，不将 pilot-D 的批准冒充正式批准；已知错误/不支持语义如实阻塞 |
| WAR-151 war-151-i1-20261124 @ 3189ccbcb1993e29aebc317720d8e6541abf10bd | infinite-canvas/canvas-agent/scenemap/registry.py、assets/registry.json，director-camera/plan.py/execute.py/live_mcp.py；三场景查询、CPU 装配重开、历史 live 用户验收；I4 P2 修复后未取得新 live 复验/独立签核 | 复用 registry、CameraReviewPlan、CPU 工程、必要 bpy 角色代理与新关键帧适配；old-courtyard 现有固定 PAN_TILT 支持有限，不能假定能自动取两个人物机位或路径；新机位可用同一场景内有证据的 bpy 参数候选，人工审查 |
| WAR-38 war-38-empty-frame-fix-20261123 @ 0c5e3d669e83258cebdd53c7389b4eb1df94775b | tools/h3-compiler/compiler.py/bind.mjs，实际 runner h3-fast-v1 8s 192f 1024x576 109.004s 历史一次真实单镜，15 项测试记录；显式 Delta Join、视频/音频参考、跨镜 cue、AddGuide 不支持 | 采用已支持的图像 Ref2VA/inherit、两镜一个段；实际输入生成冻结及工作流校验，不伪造 inherit；若新故事确需不支持语义，停并最小整改或调整候选经用户审阅 |
| WAR-43 / I1/I2 | artifact-schema.ts 已有 task_artifacts、take_choices、current_take_choices、attempt_external_ids，revision-store.ts chooseTake/takeChoiceHistory；I2 HTTP 尚无对应 choice/review/授权业务入口，真实 H3 disabled | WAR-43 最小切片补受控媒体接收/验证/保存、技术和导演评价独立记录、单个及已有多候选展示/选择拒绝、版本与回执绑定、刷新恢复；复用唯一 store，不建第二数据库 |

建议 I3b 新隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-44-i3-20261126 以 I2 8df3a4f 为基线（尚未创建）；按明确文件清单/共同祖先差异选择性接入 WAR-151、WAR-38、WAR-36，先检查重叠的 server/http.ts、project.tsx 等，保留各原工作树。只在隔离端口/DB/资产目录/独立 Canvas 中实现。需要验证真实后台 H3 执行者身份、发送意图和授权/Hive 接入；DCR 直接手工生成不能冒充产品后台适配。读 docs/agent/canvas-agent-remote-control.md 与 hive-comfyui-dcr.md；执行前实际核对用户级 comfyui Skill、Hive readiness/lease、队列、目标工作流、模型版本。当前不获取租约、不发送 GPU 请求。

## 3. 建议样例（用户未确认）

《等一下》：日式旧庭院，女性绿开衫、男性深蓝外套，两人在石板路相对站立。男子轻声说“等一下。”女方看向男子，表情由平静变得迟疑。目标是从双人空间关系转到女性情绪反应，观众读出男人还有未说完的话。两个 Shot，8s 24fps、192 帧目标，S01 [0,96) 双人中景完整一句对白；S02 [96,192) 女性反应近景，无新对白；保持轴线、身份、位置与视线，避免跨镜动作/道具 Delta、跨镜对白。镜长是候选，实际 H3 切点不保证帧级准确；正式计划经 Director/Gate 审阅后才冻结。若动作表达要求 explicit Delta Join，禁止改名绕过。

实际资产核对：WAR-151 registry old-courtyard revision cfb0e747005bd3567b1ee02486db6680c4ec82a0b66dc8daadc317c06625ea72，snapshot SHA d9c7cf63ea15adabfd547681a981cf0add8f7c912bcbc79868eb7a1b57791b65；labels bamboo fence/door/small stone bridge/stone lantern/traditional tiled roof。两个坐标源均实际存在且 SHA 与 registry 一致：
- /mnt/i/BlenderAssets/Incoming/WAR105-s4-camera-basics-20261121/B_pull/B_pull_gaussian_camera_6s.blend — abe55d518a755a4d19a99d8dc45f3518b1cbe71b6936260b53c8a269c703dcd7
- /mnt/i/BlenderAssets/Incoming/WAR105-s4-camera-basics-20261121/C_pan/C_pan_gaussian_camera_6s.blend — 7c1774e82cb89987ea1a4f98a55d07623bd8338af6da5a7d44b8f32bcd2b5a96

WAR-105 S5 旧双人路径和相机见 docs/validation/WAR-105/s5-dual-walk-follow-20261121/README.md（实际非米制、人工近似路径、脚底/遮挡未证；本样例静态站位，不宣称通行认证）。历史 3DGS 商业授权未证，仅现有个人研究样例，不作发布许可。WAR-108 的 docs/validation/WAR-108/run_gaussian_official_six_part_20261121/execution_freeze.json 中三张旧输入图均实际重算 SHA 一致：
- /home/sean/projects/ComfyUI/input/WAR105_S6_20261121_picture1_woman_lead.png — 0db06fb77dee17283b43addd4b1a22da179560be096d1711e2970995d3ad5957
- /home/sean/projects/ComfyUI/input/WAR105_S6_20261121_picture2_man_follow.png — d9ea2cfa7691f3c0352555e5635c8963e49031271a7bfa6787a4efb0d151d6e8
- /home/sean/projects/ComfyUI/input/WAR105_S6_20261121_picture3_courtyard_cleanplate.png — 71c80efaf9737115dfea9af6572d2b1b78c0d5ac7ce717b8867ddbe6fca195c6

将上述三张图显式导入本故事服务端可读、不可变资产引用。3D 关键帧须新做，以两人同场坐标、视线、可见性及焦距/相机位证明镜头；每镜首尾或首/关键反应各一帧，共2–4张，先 CPU 工程与低模证据，不必整段渲染；若需真实 Gaussian 视口，另授权一批 GPU 静帧（最多4张），不得用旧图冒充。新关键帧作为导演审查及 H3 清单的证据依赖，不把它们自动加入 H3 参考槽或承诺像素级控制；默认仍只三张实体 Ref2VA。真实 H3 画面若不遵循空间/视线须在 QC 中如实拒绝或标风险。

## 4. 阶段与依赖（候选）

- I3b 接入最小切片：新隔离树，WAR-43 必要 Take 接口/媒体审阅/选择拒绝；现有媒体/模拟回执验收不得标成新真实 Take，编译器和 SceneMap/Blender 复用，真实任务适配及受控发送前置；原 I2 关键回归和必要负例（无 Gate/授权/资源=零发送，错误版本/迟到、重复回执、不可用媒体、选片归属和刷新）。不扩大 WAR-43 的真实返修职责到 I3。
- I3c 创作/3D：隔离故事与 Canvas 显式绑定，导入三图及 Location，Director Intent/Beat/Action/Blocking/Shot typed 候选，真实用户适用 Gate A/B 等按版本记录；两新机位/共享空间与新关键帧，导演审阅检查空间关系、轴线、遮挡、视线、叙事。按具体 Gate 所需检查顺序完成，不以审阅文字冒充用户决定。关键帧缺失停；新媒体若使用 GPU 先独立授权。
- I3d H3 冻结与生成：实际 Compiler 支持的公共包、六段正文、三图实际槽、8s/192f/1024x576、seed 候选 34001、h3-fast-v1（历史已实跑的图像 Ref2VA 固定 runner；执行时核对实际 workflow/model/LoRA/steps/参数，不先承诺可用）。一个生成段、一次新 Attempt；先冻结实际字节/请求 SHA/工作流并展示精确授权清单，明确用户批次授权后才经 Coordinator/Hive 执行。真实身份/lease/续租/终态回执；Gateway ID 与 Comfy ID 分开（直接路径无 Gateway ID 如实）；未知不补发、预算保持；成功视频进入受控不可变资产。未授权停在待生成，I3 不算通过。
- I3e 真实审片：Canvas 播放新 Take，绑定 Segment 版本、Attempt、回执、媒体 SHA；技术 QC ffprobe、音画完整、实际切点和对白归属；导演 QC 身份/视线/空间/反应/表演/可观看性，独立记录；真实用户选择或拒绝、刷新回读选择与版本；失败保留并解释，不擅自再生成。若没有有效可观看候选，I3 未通过；用户拒绝能证明功能路径但不等于创作质量通过。I4 承接真实单镜修改、候选比较与最终用户验收。

## 5. 模型与预算（提案，不是授权）

当前 ChatGPT 直接统筹，优先现有 Sol Low/Medium 真实后台单槽，导演关键语义用 Medium；脚本/编译/CPU 不调用额外 LLM；复杂实现或定向审阅才用 Eric Codex High，必要时才 Astra。候选导演模型工作量 2–4 次主要专业 turn（含审查，按实际耗时/额度记录，不是硬保证）。
GPU：不新生图、不新训练、不生成第二条比较视频；CPU Blender 工程先行，必要 GPU 静帧一批最多4张（独立授权），H3 一批最多1次提交。参考历史 WAR-38 8s 单镜固定 runner 109.004s；WAR-108 141f 三图+视频的不同工作流 295.8s，不可直接预测本轮。预算预留 H3 GPU 约10分钟和 3D 静帧约5分钟（估计非硬终止时间，超出只报告不盲杀/补发），未知保留占用至可证终态。无新增 GPU 权限，模型资源状态仅实施前实时核验。

验收 E1/E6：新场次真实导演/新3D证据/正式 Gate/真实冻结 H3 输入/当轮授权合法执行/新不可变 Take/技术与导演分层评价/实际用户决定；保存所有关键版本、SHA、参数、阶段时长、实际模型、执行回执、资源结算、负例及未证事项。I4 的单镜正式修改与真实候选比较不提前做。待用户确认样例和 I3b 开工，不创建新重复 Issue、不合并、不改生产服务。
