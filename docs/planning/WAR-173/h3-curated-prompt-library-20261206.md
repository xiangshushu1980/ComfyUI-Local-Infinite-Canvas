# WAR-173 · H3 精选提示词库 R1（2026-12-06）

## 目标与边界
人工学习与直接填入当前纯图片 Ref2VA 视频节点；少量精选、真实来源，不自动生成模板、不接入 Agent 检索或 PE，不运行 GPU。

## 入选与来源

### 《等一下》· 双人对白与反应镜头
- 来源：WAR-44 · 用户实际选片；ComfyUI H3；1024×576；192 帧/24fps；seed 34001。
- 学习：通过独立主体定义、对话轴线、S1 说话者标签和明确切点组织双镜叙事。
- 限定评价：用户已观看并选用。实际第二镜男方仍在左前景、犹豫偏弱、对白晚于计划；并非严格导演执行满分。
- 原始提示词 SHA256：56a7ea2c82cbc9ef54e45c9b118a2dce5405451cd0e0a3f0a4ccc30e452ef025
- 视频：/h3-examples/wait.mp4 SHA256 36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb
- 图 1：女方外观；/h3-examples/wait-ref-1.png SHA256 0db06fb77dee17283b43addd4b1a22da179560be096d1711e2970995d3ad5957
- 图 2：男方外观；/h3-examples/wait-ref-2.png SHA256 d9ea2cfa7691f3c0352555e5635c8963e49031271a7bfa6787a4efb0d151d6e8
- 图 3：庭院环境；/h3-examples/wait-ref-3.png SHA256 71c80efaf9737115dfea9af6572d2b1b78c0d5ac7ce717b8867ddbe6fca195c6

### 单人持杖 · 连续动作与身份稳定
- 来源：WAR-171 · T9d 连续性实验；Tela H3 · 3 窗口；1344×736；345 帧/24fps；seed 31021。
- 学习：固定主体数量、道具、全身构图和动作幅度，减少长视频人物消失或重复；dynv2 为原实验使用词，不是通用必需词。
- 限定评价：29 张抽帧观察均为单人单杖，侧步较小；未完整人工审片及听审，不能保证瞬时异常或音频接缝。
- 原始提示词 SHA256：cb97d479c2c22a85941511132af04c4a009811e80bcdb0ef18a7a49195c7380e
- 视频：/h3-examples/staff.mp4 SHA256 100b5f7d7bc778d143dc3fbd049f9cc8e51fd86ba08323d214fd49d7a6394488
- 图 1：人物与手持长杖；/h3-examples/staff-ref-1.png SHA256 34b46a4c60330e1a34edcaed84042503530dd272dc1f2b40a97d961cf2e9e6f9

## 原始证据位置
- WAR-44：`/home/sean/.local/share/canvas-lab-validation/WAR-44/I3cb-wait/story/native-h3/4fe1e6e6-1423-4ab3-93a5-3906756423b1/send.json` graph 9 prompt；同目录 output-00.mp4；参考图由 context.json 内 segment.workflowPlan.files.request.json 的 references 指向并校验原 SHA。用户选片证据：war-44-i3-20261126 工作树 docs/validation/WAR-44/I3e-owner-selection-closure-20261127.md。
- WAR-171：`/home/sean/projects/tela-lab/WAR-171/v0.4.4/evidence/T9d-1mp-3windows-continuity-20261205/` 中 int8-1mp-345f-3windows-request.json、continuity-prompt.txt、int8-1mp-345f-3windows.mp4；参考图按请求路径取原件。报告：docs/study/tela-h3-t9d-1mp-3windows-continuity-20261205.md。

## 外部学习资料
- https://github.com/MiniMax-AI/MiniMax-H3 官方 reproducible cases、H3-Context-IR 及指南。混合视频/音频 Ref2VA、文生视频、首尾帧不作为纯图片 Ref2VA 直接选词。
- https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/references/ref-en.txt
- https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/references/base-en.txt
- https://github.com/nikhilash6/awesome-minimax-h3 社区候选索引，仅在确有完整公开原词、参考素材、视频且质量经审核时收录；未整库导入。

## 代码、部署及验收
- 开发树 `/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204`，基线 f3ea890。沿用 CanvasPromptLibrary 按钮，按 descriptor.promptFormat 区分 H3 与图片库；完整原文与评价在 packages/workbench/src/services/api/h3-prompt-examples.ts；新增 h3-prompt-library-dialog.tsx。仅填入 composerContent，不自动连接图片、改参数或执行生成。
- 本地媒体位于 packages/workbench/public/h3-examples/，不纳入 Git；按上述源路径和 SHA 恢复。生产静态路径 apps/cli/dist/ui/h3-examples/。
- 单元测试 h3-prompt-examples.test.ts 1/1 PASS；Vite build 13.41s PASS（既有大 chunk 警告）；只增量更新静态 assets 和 index，不重启服务，HTTP health 正常，视频及样图 HTTP SHA 对照通过。
- 浏览器证据 evidence/browser-smoke.json：使用已有 WAR171-TELA-ACCEPTANCE 的只读测试页面，阻断 API 持久化修改，成功打开 H3 库、读《等一下》视频元数据并将原提示词填入编辑框，pageErrors=[]。初次代理/合成项目未成功，第二次因测试环境存储提示遮挡失败，关闭提示后通过限定 UI 验收；未证明持久化刷新、第二案例实际视频播放及双后端完整交互。
- 用户最终观看与筛选仍待完成；此两例是有证据的学习样本，不宣称为画质或严格导演执行标杆。

## 下步
先人工体验界面、判断案例质量。继续定向筛选官方及公开社区纯图参考案例，仅收录确有原始提示词与成片的优秀样本。


## R2 · 用户纠偏：外部精选、原生提示词库

用户明确：本地 Agent 生成示例不是外部经过社区论证或官方背书的材料，不应作为精选来源；使用与原生图片提示词相同的浏览、来源管理、分类搜索、点击填入方式。R1 自建对话框与两条本地案例已被 R2 替代，原实验与历史 Git 证据保留。

- 来源：[MiniMax 官方生态索引](https://github.com/MiniMax-AI/awesome-minimax-h3-integration) 收录的 [SkyNotSilent/awesome-MiniMax-H3-cases](https://github.com/SkyNotSilent/awesome-MiniMax-H3-cases)，实际读取其 data/cases.json；官方示例 3 条，作者公开原词且上游编辑精选 12 条。社区精选不等于 MiniMax 对每条背书，未做本地独立复现或逐条画质审核。
- 2026-12-06 快照：源总数 3145，筛选 15 条，源 JSON SHA256 1988ca26ce11e8f28d860950a8655b160e92fdf1aafb7e018ca3f00c17b6a87f。不整库导入、不反推、不生成替代提示词；通过原生 source/cache/scheduler 获取外部数据，精选数量随上游变化。
- 新增内置来源 MiniMax H3 · 官方与社区精选；沿用提示词中心、侧栏、设置、原生节点选择器；H3 选择器显示该来源，图片选择器不混入。卡片显示原始模式、成片与来源链接，原生详情支持视频。点击直接填入原词，不自动 PE、改写、提交生成或修改工作流。
- 当前 15 条没有已证实能原样通过本地纯图 Ref2VA 六段式与输入契约的范例，界面提示需自行调整；不能称为本地一键生成模板。
- 开发基线 4179264（保留 WAR-172），提交 5884fb2；定向测试 1/1 PASS，Vite 12.56s PASS，静态前端增量部署，health 正常，无服务重启、无 GPU。浏览器测试隔离持久化写入，真实读取外部精选列表，15 个成片链接，旧本地案例未出现，点击官方舰桥案例后原始提示词进入编辑框，无 pageerror。证据 evidence/r2-browser-smoke.json、evidence/r2-native-picker-smoke.cjs；首次截图失败后重试通过交互，未逐条播放视频、未验证全部模式适用性及刷新持久化。

本次精选 ID：
- official-t2va-starship · 舰桥上的跃迁余震 · https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/scripts/readme/reproducible-768p-t2va-request.sh
- official-fl2va-ramen · 拉面与家庭晚餐 · https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/scripts/readme/reproducible-768p-fl2va-request.sh
- official-ref2va-lamb · 粉色西装与黑色羔羊 · https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/scripts/readme/reproducible-768p-ref2va-request.sh
- x-2087117707816714552 · 1947 小镇的复古战地纪实 · https://x.com/RuzainaMeer/status/2087117707816714552
- x-2086412223061135392 · 风中角色的电影式登场 · https://x.com/aimikoda/status/2086412223061135392
- x-2086122377633575169 · Kaze 球员属性界面启动 · https://x.com/aimikoda/status/2086122377633575169
- x-2084600512180113820 · 人工智能无法替代你 · https://x.com/TechieBySA/status/2084600512180113820
- x-2084227244533411987 · 把教育愿景变成学习奇观 · https://x.com/umesh_ai/status/2084227244533411987
- x-2094490203335352524 · 油彩长成爱丁堡城市 · https://x.com/aimikoda/status/2094490203335352524
- x-2095141166962311555 · 从骨架到成品的角色手办制作 · https://x.com/aimikoda/status/2095141166962311555
- x-2096554023809695817 · 玻璃爆裂并重组成 SHATTER · https://x.com/CharaspowerAI/status/2096554023809695817
- x-2094985989404205107 · 漫画人物走出书页，却遇见另一个自己 · https://x.com/ai_lifehack55/status/2094985989404205107
- x-2095357375549182080 · 真人与二维小精灵同框互动 · https://x.com/ImaStudio_ai/status/2095357375549182080
- x-2095096624192352458 · REVEAL：黑橙杂志风动态时装片 · https://x.com/ImaStudio_ai/status/2095096624192352458
- x-2094305294117429711 · 黄绿撞色的动漫角色登场短片 · https://x.com/Just_sharon7/status/2094305294117429711


## R3 · Ref2VA 优先与引用检查

用户反馈原库 Ref2VA 仅两条，要求增加适合主工作流的案例、提示词填入后检查引用与实际素材对应。

- 既有外部快照有 112 条 Ref2VA 作者/官方原词，绝大多数缺乏独立验证或精选依据。仅增收 x-endfolding-rainy-bar-comparison（作者 FoldingEnd A.I.，https://x.com/EndFolding79421/status/2086584639091536239），聚合来源明确记录 ComfyUI H3 与 Seedance 对照，两个原始图片引用为 Chris 与 location；标注公开模型对照而非官方认证，未独立审片。3 条 Ref2VA 优先，共 16 条；H3 缓存签名升级，保留图片来源缓存。未自行生成或改写案例。
- CanvasH3ReferenceCheck 复用 buildNodeGenerationContext 的实际 image 输入次序；对 standard Picture、编号 image 别名和命名 @[] 作启发式解析，展示原文定义/上下文、实际素材名及可用缩略图、缺失/多余/跳号/超限、明确不支持的音视频引用、现有连接入口；主编辑和放大编辑均有检查。明确不支持引用进入人工节点预检，保留已有六段式校验。未修改服务端契约，无自动连线、改写或图片视觉语义分析；内容核对由用户完成。命名引用只提示，不能推定编号，任意自然语言隐式引用未覆盖。
- 基线 5884fb2，提交 a43d483。引用/来源定向测试 4/4 PASS，Vite 12.92s PASS；静态部署，health 正常，不重启或推理。
- 浏览器隔离写入：真实获取 16 条成片链接并点击对照案例，Tela 1/9 实际输入，Picture 1 为 Chris character reference、已连接参考角色.png；Picture 2 为 location、缺图；云端别名提示与连接按钮存在，pageErrors=[]。证据 evidence/r3-browser-smoke.json、evidence/r3-reference-picker-smoke.cjs。未实际点击连接按钮或提交生成、未验证 ComfyUI 独立入口与持久化、未独立验证图片内容。

## R4–R6 · 多模态参考与输入提示收口（2026-12-06）

- R4：人工画布已读《最后一封信》两张参考图片，均有本地素材，连接顺序为人物、场景；未独立视觉核验。移除六段模板按钮，简化接入提示。
- R5（8e0b2e6）：ComfyUI 固定 H3 原生图加入独立视频/音频 loader，24fps/H3 视频格式、独立类型编号、真实 CPU MP4/WAV fixture 解析及素材冻结。视频仅画面，独立音频另接，不自动抽取视频音轨。视频 2–15s、音频暂限 15s。正式目录曾验收 4图/3视频/3音频；真实 GPU 混合生成未证。
- R6（499688b，基线 667230d）：用户确认输入参数清晰简化、只提示、取消不必要限制。共享 h3PromptIssue 只拦截空提示词、标准引用明确越界；六段式和非标准引用由 h3PromptFormatIssue 提示；未声明全部素材不阻止请求。原词不改写，不保证别名被模型正确识别。ComfyUI 固定图图片上限恢复原生9，视频3、音频3，均可选；修订版本标识 multimodal-v2-advisory。保留真实类型、数量、素材、参数校验与 Hive 边界；输入面板只显示类型/用途/数量/逐条接入状态及必要提示，删除面板内额外连接/切换按钮，复用顶部原生参考素材连接和模型选择。保持视频画面、独立音频策略，未实现视频配对音轨自动映射。
- R6 实测：server 4 PASS、1 条需特定 fixture 的 HTTP 测试 SKIP；workbench 9 PASS（包括当前并行 Tela 请求测试）；修订旧浏览器 fixture，不宣称浏览器已验收。实际共享工作树 Vite build 12.85s PASS，既有大 chunk 警告。构建包含并行未提交 Tela/ElevenLabs 修改，仅作为整合预检查，不发布。Git 按 hunk 精确暂存，R6 单独提交，未混入并行修改。正式配置指向主线 comfyui-gateway/workflows，需统一重启以加载新 schema；当前服务正常，不在并行修改未收口时部署或重启。未执行 GPU，未推送。
- 下步：等待并行代码正式收口后统一构建部署，复查目录 9/3/3、自然语言/非标准原词可提交、显式越界拒绝及浏览器交互。已连接不代表视觉语义正确。
