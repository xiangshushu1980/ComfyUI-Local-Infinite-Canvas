# Tela H3 原生推理后端可行性研究（2026-12-04）

## 结论
静态研究建议优先独立评估 Tela v0.4.1 作为 H3 可选执行后端，不替换 ComfyUI 全部能力，不阻塞 WAR-170 E1。尚未安装、编译、推理、改代码或改变服务。不要恢复旧 Gateway。真实测试和切换按 Hive 资源边界。
## 外部证据
- https://github.com/sfumato-ai/tela （2026-12-04 查看，README 显示 v0.4.1；宣传 4090 6-step 0.92MP Ref2VA 26.7s vs ComfyUI 48.3s，非 PDD8 对照）。
- https://github.com/sfumato-ai/tela/blob/main/docs/cli.md ：C++20/CUDA，预编译 sm89、driver CUDA12.8+、ffmpeg；CLI render/doctor/quantize/serve，HTTP /health、同步 /render、/free。串行常驻权重和文本前缀缓存；进度、取消、断连恢复契约需验证。源可用许可证非标准 OSI 开源许可证，个人用途允许，模型另有许可。
- MultiDiffusion 0.92MP 4090 141 帧窗口：5.9/10.1/20/60s 峰值 17425/17423/17423/17423 MiB；DiT 61.4/123.6/311.5s/未列具体秒数。pin 固定重叠历史、音频 crossfade；average 引导视频融合。非无限全局注意力；长镜头音画连续性须验证。6GB 流式数据不可等同长视频所有阶段保证。
- Ref2VA 有序参考图片/视频/音频，FL2VA 首尾帧、T2V，支持 INT8/W4A8、LoRA、自定义 knots、双时钟；视频 PDD8 专用权重与 head/sampler 兼容未证，不能以通用 LoRA 支持代替。默认 Pika 6-step 和 LightX2V 8-step 为不同配方。pi-H3 1.5 后续可选，不混入首轮性能归因。4090 不适用 Blackwell 原生 NVFP4 DiT。
## Eric 现场只读证据
DCR kshell 连接 Eric Online。WSL2 6.18.33.2，4090 24564MiB driver621.47，检查时占用约4.1GiB；RAM52GiB / 51GiB available，根文件系统139GiB available，ffmpeg ~/.local/bin，PATH 未见 nvcc/cmake，WSL nvidia-smi 在 /usr/lib/wsl/lib。模型目录 /home/sean/projects/ComfyUI/models：Ref2VA/FL2VA pruned INT8 各20970379616 bytes，Ref2VA/FL2VA PDD8 ComfyUI LoRA 各1658719592 bytes，LightX2V 8step、视频 FP16/INT8 VAE、音频 FP32 VAE 均存在。32B Qwen3VL 现有 nvfp4_awq 15687142551 bytes，未见文档要求的 32B int8_convrot，须核对格式或补齐；W4A8 11.77/11.78GB 权重未证已存在。
现行 h3-fast-v1 依据 docs/validation/WAR-169/P5e-CS5a-2-current-h3-fixed-workflow-20261203.md：Ref2VA PDD8/Sage/标准视频与音频 VAE，六段 prompt，0–4 有序图片、32对齐、96..355请求帧，固定8步24fps，实际帧数探测。NG4 真实记录 docs/validation/WAR-169/P5e-NG4-native-real-20261203.md：768x448/seed42/请求96帧/单图，实际107帧4.458s H264/AAC32kHz双声道，Comfy70.773s，task77.311s。与外部0.92MP 6-step benchmark 不可直接比较。WAR-169 最新状态旧Gateway退役，Comfy实例准入仍需现场核对。
## 建议验证
T1 固定 release/sha，独立目录预编译程序及 doctor，核实模型兼容、PDD8 LoRA key/heads、真实 sigma/双时钟/帧格、参考图编号；仅必要时下载缺件。先验证能加载，再执行；若 PDD8 不兼容，另标 Tela 原生配方，禁止冒称同配置。
T2 复用 NG4 已存同一输入与 prompt/seed/实际输出帧，对照 ComfyUI，冷/暖、DiT/编码/解码/总耗时、峰值 VRAM、RAM、音视频和参考图一致性。先单次短片，再按结果扩大；无须重生成已有可靠基线。比较 INT8 同权重和 W4A8 优化配方，分离引擎与量化/步数收益。
T3 15/20/30秒与窗口接缝测试（60秒可后置），检验嘴型、声音、角色、动作和背景连续性；核实显存峰值与 RAM、可实际播放的媒体；逐步扩大不盲重试。
T4 仅实测通过后接 Canvas native local execution：保留现有任务ID、绑定、目录参数、素材回填、Hive租约，增加 Tela adapter；首版优先单进程 CLI 便于生命周期管理，HTTP 常驻后测跨 Comfy 资源释放，不能另建调度系统/复活Gateway。原生视频节点保留 Comfy H3 与 Tela 两个明确配方，禁止隐式 fallback。验收同一任务一次提交、进度/错误、释放后无GPU残留、媒体回填；Comfy Qwen等不改。优先短视频质量不退化且端到端有可测收益（建议至少20%耗时改善，非用户冻结标准），或长视频显著更稳。

## 用户修订（2026-12-04，优先于上述 PDD8 验证要求）
PDD8 仅为方便测试，不是替换必须兼容的配方。用户确认可用 LightX2V 加速 LoRA。T1/T2 改为优先 LightX2V 8-step，核对 Ref2VA 多图和 FL2VA 首尾帧分别对应的 LoRA/采样参数，选择同权重同配方的 ComfyUI 与 Tela INT8 对照，再单列 W4A8；既有 NG4 PDD8 只作历史参考而非同配置基线。Eric 已有 Ref2VA v1.0/v1.1 和 FL2VA v1.0 8-step ComfyUI LoRA。上游 README v0.4.1 https://github.com/sfumato-ai/tela 明确列出 FL2VA INT8 + LightX2V 8-step，736x1312 首尾帧5.17s DiT49.7s，循环/单首/单尾帧3.04s DiT24.9/22.6/21.9s，不能当端到端或同配方4090 A/B 数据；Ref2VA LightX2V 兼容仍需实证。此前1.81x为其他配方，不直接套用。此次只更新研究边界，未运行模型。

## 用户冻结首轮对照范围（2026-12-04）
仅 INT8 DiT + LightX2V 8-step + ComfyUI 默认 SageAttention / Tela 对应 dense attention；不比较 W4A8、PDD、VDN、SOL、SelfLift、TRT、额外 sigma refiner、Spark sparse、TeaCache 等。旧 non-VDN 图实际路径 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202/comfyui-gateway/workflows/h3-ref2va-drama.json：Singularity Ref2VA INT8、Qwen3VL 32B INT8、FL2VA LightX2V 8-step v1.0 768p strength1、Sage patch + comfy kitchen attention + SolAttnPatch、TRTVAE、shift12/3、simple 8 steps Euler、SelfLift、TESpeed、H3SigmaRefiner extra1、native audio、VHS h265。只提取成熟配方，不原样恢复缺件旧图；ComfyOps minimax_h3_ref2va_img_api.json / minimax_h3_i2v_api.json 有标准 VAE 和基础原生图可作简化基底。旧图跨用 FL2VA LoRA 不默认视为 Ref2VA 正确配方。优先用同 FL2VA 官方 INT8 + 本地已有 v1.0 768p LoRA，按 Tela CLI 官方示例 Euler CFG1 shift6/3、8 knots 核对 ComfyUI 实际 sigma；同 TE/VAE 尽可能匹配（不能匹配则分段记录，非严格 A/B）。再以 Ref2VA 同配方多图验证实际导演用例。Tela 上游 https://github.com/sfumato-ai/tela/blob/main/docs/cli.md 明示上述 FL2VA 配方；首尾帧示例启用 Spark，故其 DiT 耗时不是本轮 dense 基线。用 --spark off、禁用额外 cache/近似，记录实际 attention/backend 与 VAE precision；长视频窗口单列，不混为 dense 同算法对照。优先5秒/10秒/20秒同尺寸同输入同 seed，同实际输出帧数；统计冷/暖 wall、DiT、编码/解码、VRAM/RAM、OOM/成功、音画检查。建议先 1024x576，720p级另测视情况。当前 Eric 未见 tela 可执行或 ~/.tela/~/projects/tela；上游文档需 Qwen3VL 32B INT8 ConvRot（现有 NVFP4 不保证可读），先做安装与模型格式前置，不得假称已实测。保留 ComfyUI、现有服务、Hive 和 Director 主线。
