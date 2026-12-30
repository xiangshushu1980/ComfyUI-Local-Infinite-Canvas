# WAR-169 P5e-CS5a-2 · 现行 H3 PDD8 工作流与 Qwen 路径修正
日期 2026-12-03；候选工作树 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202。
基线 cca730db64368cd1959f0977c275c696ed6567f9；实施 0d5bfc1b640aa5cee2c7dae8ebae414a3729fd81。限定 PASS，现行工作流接线及只读资源核查；非真实推理/生产启用。
## 实现及取舍
- 复制共享 skill assets/workflows/h3-fast-v1.json 与 h3-fast-v1.api.json 原字节到候选 comfyui-gateway/workflows/fixed/，原 definition SHA256 9751e1e0c23797b263fad2a403788ef1ea334b8ce593093c515b5c7882f182fb；API图 SHA256 62af878fde9e4e3637ddd7f9b788c00bbbfb9f765cf45ff1e027adbf92288108，与 ComfyOps 来源相符。新目录独立 ID h3-fast-v1，不修改旧三个 -novdn 工作流；不调用第二 runner，不改共享 skill 或 ComfyOps。fixed-workflow.ts 读取已知 v1 定义、来源 hash、结构/绑定校验，按 definition 建立参数和角色、冻结 revision；以同源 native task 执行。图损坏 fail-closed，目前会阻断目录读取，非逐条隔离修复。
- 保留实际 PDD8/Sage/标准视频与音频 VAE、CreateVideo→SaveVideo 结构。默认 1024x576、请求帧121，范围96..355、宽256..1344/高256..768且32对齐；seed 限JS安全整数。使用请求帧数而非旧SelfLift时长换算，不把请求帧数宣称为实际帧数。图像参考0..4，保持有序 ref_N；六段标题及 Picture N 引用校验与原共享 runner 一致（不是语义质量审查）。不接受旧多模态/首尾帧语义，未引入其他工作流或任意外部图加载；后续治理需显式更新快照，避免自动覆盖已验证版本。
- SaveVideo #17/ images（animated + metadata）按真实 I4d history 形状，kind 仍 video；走既有执行回执校验、素材分离、CPU browserVideo 检查，已兼容 H264/AAC 保持原字节；旧 VHS/gifs 交付不改。Qwen outpaint 只将 mandatory LoRA 文件名反斜杠改为现场唯一匹配的正斜杠，原模型未替换。
## 验收证据
- 实际 Eric DCR 在线、CS5a-1 报告和候选基线匹配。实际当前 /object_info 一次 GET，4种 Qwen 目录 ready、h3-fast-v1 ready、旧三个 -novdn missing（CLIP、UNET、upscaler），包括 PDD 文件精确检查；未调用模型。ready仅元数据核查，不是模型运行保证。
- fixed HTTP/plan 2/2 PASS（3.152s）：同参数 1024x576/192f/seed42，两张不同合成PNG，PDD nfe=8、音频绑定、reference order。拒绝六段式缺失、Picture2缺失、尺寸/帧数/seed/未知steps越界、PDD资源缺失、模板字节变化；错误提示词HTTP不接纳、0上传/0提交；原生 SaveVideo 模拟回执带 animated/images/id/metadata，真实 CPU 合成H264/AAC文件22190 bytes原样交付，1 prompt/1 mock acquire/1 release/1 download/2 uploads；宿主重开相同素材key，未重新提交。
- 原共享 Python workflow.py 的 load_definition/normalize/graph 仅离线执行，与 native bindFixedWorkflow 对同请求/文件名/输出prefix进行深度相等比较，18节点 EXACT_GRAPH_PARITY_PASS；两个图独立保存，不执行共享runner的实际资源路径。
- Chromium 2/2 PASS（12.852s）：H3 fast 4.650s、Qwen outpaint 7.914s。复用 CS4b隔离官方UI/现有插件，H3两图有序选择、完整提示词、尺寸及请求帧数、模拟提交，实际2秒64x64 H264/AAC合成视频播放/插入/刷新恢复；Qwen扩图参数、错误比例拒绝、输出回填。每项仅1次mock submit/acquire/release/download。真实生成规格/质量未验证。
- 默认服务端及插件管理13 PASS/17 opt-in skip（10.906s），本轮独立opt-in H3 HTTP、H3和Qwen浏览器均PASS；CLI bundle PASS；server tsc 原TS2769（models.ts:150）无新增；git diff --check PASS。无 UI/plugin源码改动，未重跑所有前阶段浏览器专项。已提交隔离树；正式环境未动，仅既有 untracked plugin node_modules。没有真实GPU/租约/实际ComfyUI prompt或服务切换。
## 下一步
CS5a-3：准备显式原生宿主装配及实例级 verifier（复用 CS5a-1 / P5b-3b4 的源码/进程核查，精确当前 invocation，默认 deny，不从旧实例继承许可），同一 journal/flock 的单执行所有权，隔离 mock/只读检查；在真实 CPU receipt smoke 之前停靠请求明确资源授权。后续真实 Qwen/H3 生成/人工体验及 Gateway 退役分别授权，不清理共享工作流。工作流治理与旧多模态/首尾帧新配方可后续独立维护。
## 证据
目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-CS5a-2-fixed-workflow-20261203
- server-tsc.log SHA256 d0e83f770006b290dc69eb3eb0a08831f0aa118d66fa16766165239293e534b1
- fixed-http-r1.log SHA256 560d90ae2bf8a55ec6e9891b87c851871a3354f1255452cfb7ad20d62114426b
- browser-r1.log SHA256 352d1724024371510b8a0b83fe33a13a422461926077fd4ca6ef0b75582318ac
- server-final.log SHA256 fa6fc3e6e66de6a312020cce6ffd614b6a66b3ba560dbf6781008fcc102a4b4c
- live-catalog.json SHA256 2151edea5ee8858b3957b42b47de9273ae52bcaeed3e14fbb7ed17c61bd5a4f4
- parity-request.json SHA256 eba9e82e770776bc8d41f8e485cd2e4334702b4674cca01048098de6454af95f
- parity-shared-graph.json SHA256 bbbacca31b7d49f2f8e60ec97dd819f76a8643b09a1ab39b4df085a2aa0caa68
- parity-native-graph.json SHA256 bed986c339fcdbf73ac184d6de185c8d641a294a54dd0f6bc8498958bf3cdafb
- parity.log SHA256 9573c759936e9a919e04918f62af54472f32e91ea3d13d9e1dc68f0b7e8fa620
- bundle.log SHA256 5f93732d43e680447a41472ba18e253247334987ab18e58cbb5bee4d7832c6e2
- browser-H3-fast-result.png SHA256 bd8d3eed6c4afdc5d8a9bd99277b9234b4bf1005bb93e9d3b25e6fa23e2bb68d
- browser-Qwen-outpaint-result.png SHA256 ac43146e3ee80ca56ee67ea1af8e0988692e92f020b9cf8f66eed033a44bdbe1
- delivery-ref2va.mp4 SHA256 8d04e62094f60a192ca84a1237ab1f2b182c24ebce853657be6aefe1c683ecb6
