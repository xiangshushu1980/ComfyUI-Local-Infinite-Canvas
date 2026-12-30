# WAR-169 P5e-CS5a-1 · 真实实例与工作流来源核查
日期 2026-12-03；候选 cca730db64368cd1959f0977c275c696ed6567f9（未改产品源码）。限定完成：只读前置研究，不是生产启用或实际生成许可。用户指出 ComfyOps 已大量研究、Gateway 也有指定工作流，后续可能需清理配置；本轮先对照，不清理任何共享工作流/模型/实验，不改 ComfyOps 或共享 skill。
## 现场和执行所有权
- DCR kshell Eric 在线；HEAD 与 CS4c 报告 SHA 一致，仅原有 untracked plugin node_modules。
- 实际 provider.instance/eligible/queue、Hive occupancy、Gateway 任务及 journal 只读探测，HTTP 请求限制 GET/HEAD；ComfyUI 0.46.2 HEAD 10cdd12609eb17e8a90f2a2dd811b1c82f6107e7。实例 127.0.0.1:8188|e9a68ccb2f7a4f5fbbea2c6ba7105e29|436，listener 属于 comfyui.service，cwd 正确，原固定 CUDA UUID 与单 RTX4090 可见性符合。VRAM total 25756696576/free 24064688128（瞬时），queue 0/0，lease 0，provider eligible=true，Gateway 26历史任务、0活动，journal 1记录/0 unresolved（只读观察，不获取 flock）。
- 原 P5b-3b4 的真实 CPU PrimitiveString→SaveText、租约与 client/prompt/graph receipt 证据保留。8个源文件 SHA 全匹配，但上次 instance 201ba55...|3148 已失效，旧 prompt history 不在当前实例；不能沿用旧 attestation。实际 createHiveServiceProvider 默认 submissionContractFor 返回 null（正确 fail-closed），尚无生产 verifier/CLI 启用入口；本轮没有启用或伪造证明。
- 复核 Astra CS2 P0：复用 provider/gate/journal/flock；显式绑定实例+已核实源码+当前授权，先真实最小 CPU 回执重新确认，然后按单工作区同一 journal 锁交接；不要同时启用旧 Gateway 与新 host 的真实执行。新宿主只需最小配置装配，不新增服务；取消/free 继续 deny。真实操作前重新读取实例、队列、租约，不将当前 idle 当未来授权。
## 工作流来源与资源
权威路由：/home/sean/projects/comfy-ops/AGENTS.md、.pi/skills/comfyui-ops/SKILL.md、docs/34_ref2va_generation_guide.md、docs/44_comfyui_h3_upgrade_runbook.md、docs/02_models.md、docs/dev/comfyui_node_update_20260912.md；用户级 /home/sean/.pi/agent/skills/comfyui/SKILL.md、references/{api,workflows,krea2-quadview}.md；Canvas docs/workflow-integration-audit.md。ComfyOps HEAD 0249c45，已有大量独立未提交研究资料，不纳入本任务、不可清理。
- 目录只读盘点：Gateway registry 21条、顶层21 JSON；ComfyOps workflows 顶层69 JSON、ComfyUI 用户 workflows 顶层6 JSON。非递归盘点，不是全部工作流清单。共享五个 definition h3-fast-v1、h3-preview-v1、h3-slow-v1、qwen-image-v1、qwen-character-sheet-v1 的 source SHA 均匹配现有来源；检查各 API 图所用节点/列举模型均存在。SaveVideo format/codec 是 dynamic combo，初次通用枚举检查将 mp4/auto 误列，实际嵌套 key 已核实存在。检查仅所枚举模型及节点，非完整动态工作流验证。
- h3-fast-v1 的现行固定图：Ref2VA int8 ConvRot、Qwen3VL nvfp4_awq、PDD8 full schedule+Sage、标准 video/audio VAE、CreateVideo→SaveVideo #17，definition output.field=images；所有5个列举模型存在。快车道有近期真实 Director 证据：WAR-44 I3d2 2026-11-27，1024x576/192f/24fps/8s/seed34001，119.02s，H264/AAC；WAR-159 I4d-S02 2026-12-01 TAKE02，1024x576/192f/24fps/8s，真实技术和导演 PASS，原生 Story 保留。实际历史原图来自 I4d native-h3 attempt 7d13a4ed-b43f-4333-acfb-115527a0da8c，19节点、输出#17 animated+images，所需模型齐全；冻结副本只在证据目录，不改原 Story，不复制为可执行业务任务。现行共享 fast-v1 仅有序图像参考 max4，不得宣称等价旧 H3 全模式(6图/1视频/2音频)。preview-v1 PDD6 + LightVAE，历史928x544/124f单次28.168s，只供预览，无音频；slow-v1 20步历史接口未独立实跑。当前 Gateway -novdn SelfLift+SolAttn+TRT 图三个文件名缺失；这与已选 PDD/Sage 路线不同，不宜仅换 checkpoint/TE/upscaler，不下载恢复旧模型、不改其 ID。
- Gateway Qwen t2i/edit/inpaint 图节点和枚举模型齐全；outpaint LoRA 唯一匹配是 Qwen-功能2.1/Qwen21-图像扩展qwen-image-2.1-outpaint-v2.safetensors，旧值用反斜杠；可在候选配置做精确唯一规范化，不能随意模糊替换。共享 qwen-image-v1/qwen-character-sheet-v1 另有已维护定义；后续择需接入而不是一律迁移。Krea2 QuadView API 图14节点、所有5个枚举模型/LoRA存在，已在 CS4a-2 验 UI导入；ComfyOps 手册明确只适合四视图草稿，非 canonical identity，跨视角道具一致性未过。
## 取舍与后续计划（候选，非授权）
- 工作流整理应独立为后续维护专项：ComfyOps 作为模型/配方/实验权威，Canvas 只登记明确的版本化 graph/descriptor/来源 hash 与支持的角色/参数/输出；保存旧 registry ID/历史证据；分类正式、预览、实验、不可用，先不删除或批量移动。共享 skill 已有固定 runner 的 Director 路线继续保留，不让画布一般工作流接线改动其执行授权。不要为了退役 Gateway 扩大成全量 ComfyUI 工作流治理。
- CS5a-2：先在候选隔离树复用现行 h3-fast-v1 definition/graph（只接其已声明的有序图片参考和参数范围，不复刻第二 runner/扩大语义），登记新精确ID，适配 SaveVideo #17/images+animated 回执与既有原生素材交付；用实际历史回执形状/mock 单成品验证，Qwen outpaint 精确斜杠修正与实地 metadata 复核；保留旧三 H3 ID 为资源未就绪的实验候选，后续多模态/首尾帧选择合适现行工作流专项配置。不要覆盖共享 skill 或正式工作流文件。该小补丁可不使用 GPU。
- CS5a-3：候选显式宿主配置、只读实例 verifier 复用原 source check、明确 current instance attestation 流程及 fail-closed；准备 CPU-only receipt smoke。真实 CPU 提交/租约、任何模型生成、独立 Gateway 停用和正式切换均需用户明确授权。原 Gateway 目前继续运行，既有 26 历史任务和正式环境未动。
- CS5b：授权后按资源门一次真实 CPU receipt；再选 Qwen（建议一条局部编辑或文生图）、已验证 H3 fast-v1 代表图（复用历史冻结输入/真实六段 prompt，不用旧 SelfLift 图），严格单次提交、不自动重试，验证媒体、下游使用、刷新恢复、实际人工体验和原租约释放。Krea 可作为可选后续，不为证明执行路径重复昂贵生成。CS5c：再作独立 Gateway 停用和正式接入决策；检查旧节点/目录入口及线上路径。没有默认授权资源。
## 原始证据
目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-CS5a-preflight-20261203
- readiness.mjs SHA256 97b7f679cf762c19ed59c07c538f699ed81cf3f946fea0bb4ed3518ed6fe765f
- readiness.json SHA256 05a8f3a37ec0637e5b5966050239e7018afd04b5dcf8e5f925dc00ca20d8e399
- workflow-audit.py SHA256 aa74191312145a9efbf988bea2cc7db436562ab490b967c82d3ebb309209d63a
- workflow-audit.json SHA256 c1fceaf6afa97946c9d9705737b3ffb7f58eaa06c7b161963705a33124b01e0e
- workflow-audit.log SHA256 c34f001b87661f20a954fe9bdb1a9edf29d706a406baea7e4dc2aa5f98b32d5b
- object-info-selected.json SHA256 2c20753cb015339a66b342a1d04853037367f18f3bb7caa836524dd9e28e83df
- I4d-h3-graph.json SHA256 a30cd3ad90300e599aac8e4094da24804e890403077bab83dc639cb8e9a85207
