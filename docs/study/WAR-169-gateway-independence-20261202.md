# WAR-169 · 阶段 2：Gateway 独立化研究

日期：2026-12-02。状态：静态研究完成，方案待阶段 4 用户确认。未改应用源码、依赖、运行配置、服务或 GPU 状态。

## 1. 来源与比较基线

- Eric 根工作树：/home/sean/projects/canvas-lab，HEAD d6b6731e44b21260885160bd9e6825a7ed274143；Gateway tracked 内容相对 HEAD 无差异，另有未跟踪的 Qwen Image 2.1 Prompt Enhancer 节点目录，保留不动。
- 第三方原始 v0.24.3：5e57b8d6b3981eef177272ef5e82e01a1f83c921；是本地 HEAD 的祖先。第三方后续最后常规版本 v0.25.3：205b37a888662946d65a8cba96109116714e7625；停更标记提交 cd784cec6628f4fe9caa49ff6bb960570bc099f1。
- 原始公开 Infinite Canvas：basketikun/infinite-canvas，v0.20.0 标签 3a6b64b602ad062b29fac66902ed18a7ef5fd9dc；v1.0.0 main a848b4694c81409992bff6950a188a8c97ec6e1b。
- 在 /tmp/war169-source-compare/compare.git 获取两公开仓库历史，merge-base 无共同祖先；各有 453、214 个可达提交。不能把第三方视作可直接合并的上游分支。v0.20.0 单独浅克隆成功；与当前内嵌目录按文件内容比较（排除 .git/node_modules/dist）：219 相同，103 同名不同内容，184 仅原始上游，71 仅当前目录。仅为源码分化指标，不等同于全部功能差异。
- 本地 Gateway 从 5e57b8d 到 HEAD，在 src/test/workflows/prompts/resources/index.json 范围共 24 文件，+873/-663；第三方后续 v0.25.3 同范围中的 src/test/workflows 共 104 文件，+19865/-2722。src 单独 37 文件 +8251/-771；test 14 文件 +1174/-71；workflows 53 文件 +10440/-1880。此后续版本包含大量新创作业务，不能整包采用。

## 2. 当前有效模块和依赖

当前 Gateway 39 个 tracked src 文件、51 个 tracked test 文件、22 个 tracked workflows 文件；package.json 直接 npm 依赖 express、multer。运行依赖还包括 Node 内置 API、ComfyUI HTTP/WebSocket、文件系统、FFmpeg/FFprobe、tar、部分 WSL/Windows 目录选择辅助。工作流和模型依赖由 registry、资源声明及实际 ComfyUI 节点决定；不能仅凭 npm 依赖判断独立性。

核心候选（保持原有契约，阶段 4 决定文件级边界）：
- comfy-client.js：submit/history/view/upload、queue/object_info、GET 重试、cancel/free；preview-hub.js/step-plan.js：进度与预览。
- registry.js、bindings.js、free-workflows.js、ui-workflow.js、workflow-availability.js、workflow-visibility.js：工作流注册、参数绑定、UI/API 转换、导入、可用性与展示。
- runner.js、tasks.js、uploads.js、sessions.js、util.js：执行、任务、媒体与请求生命周期。
- model-loaders.js、model-paths.js、model-match.js、base-models.js、main-models.js、model-events.js、lora-chain.js、setup.js、resources.js、directories.js：模型/节点能力及路径检查、资源索引与安装。保留当前必要功能；区分只读检查与有副作用的安装/卸载。大规模资源管理重构不属于本专项。
- comfy-bridge.js 及 comfyui-bridge/open-workflow.js：打开自由工作流的桥接，保留现有使用价值，核实新宿主适配。
- server.js/config.js：HTTP 与配置，需将旧产品更新、启动器、创作特定路由和通用执行契约分开，而非整体照搬。

HTTP 兼容面：/health、/v1/models、/v1/images/generations、/v1/images/edits、/v1/videos、任务状态/content/cancel、/api/workflows 及 schema、/api/free-workflows、/api/progress、/api/previews、/files、资源/模型/系统能力；保留现有调用链或明确替代契约。前端现有 services/api/{image,video,audio,free-workflow,resources,gateway-status,update,skin-unlocks}.ts、local-gateway-sync、use-plugin-host、resource-center/onboarding/system-status 等均有耦合，不能只复制服务端。阶段 3 继续审计具体业务调用与正式运行目录。

## 3. 本地有效增量

- 9c55477：Hive0 管理 ComfyUI 服务；826867e：Canvas Lab 统一重启入口；4f292c1：可信 Canvas origin 与 self-restart 的 202 acknowledgement；58e0497：WSL 显存状态采集。属于现有运行适配，保留。
- 本地删除 assistant.js 与对应测试：保留已取消修复助手路线的决定，不从第三方复活。
- setup.js：WSL 文件选择和 wslpath；resources.js：tar 解压及资源可用性修正；tasks.js：浏览器兼容视频转码 FFmpeg/FFprobe。后者注意不得把转码预览替代 Director 原始媒体证据。
- H3 LoRA、Qwen PE 与资源声明、PoseAtlas 是已存在的本地功能候选，保留研究成果与必要依赖；不视为新第三方创作插件的引入。阶段 3 识别当前有效调用与边界，阶段 4 决定保留在 Gateway 或上层适配层。
- 第三方后续 src 新增 audio-engine/audio-local、lyrics-optimizer、scene3d、swap-chain、viggle-long、variant-fallback、各模型 tier/mode/accel 等模块。新增创作功能不采用；通用修复如有实际需要，须独立识别最小差异、来源和测试，不整包迁移。

## 4. 自主维护必须切断的耦合

config.js 默认存在第三方 ModelScope/GitHub update manifest、resources index URL；update.js 可操作 appRoot 的 Git、VERSION、补丁及恢复，涉及整个应用而非仅 Gateway。资源索引默认优先本地，但 forceRemote 或本地不可用时会取远端，并可缓存。当前 canvas-lab-gateway.service ActiveState=active、WorkingDirectory=/home/sean/projects/canvas-lab/comfyui-gateway；systemd Environment 字段可见 COMFYUI_DIR、COMFY_PYTHON、CORS_ORIGINS、HOST、PATH、PORT 键，未显示更新/资源索引覆盖键（不据此断言不存在其他配置源）。

建议退出第三方整仓更新器、第三方更新清单及远端资源索引的隐式覆盖；保留本地自主声明、明确来源与许可的资源下载地址。历史第三方更新功能不能因新维护基线而意外执行。Windows Launcher 不再作为正式运行依赖；当前 WSL/systemd 及 Hive 服务控制保留。运行 data/ 当前不被 Git 跟踪，用户数据和模型实际文件不作为代码迁移；独立测试必须用隔离 data、端口和 mock。

## 5. Hive 资源边界（关键）

现有 Gateway config.hive0ServiceUrl 与 server.js /api/system/restart-comfy、/api/system/restart-canvas-lab 实际接的是 Hive0 服务控制，不等于 Hive Resource 的任务租约。静态搜索 Gateway src 未发现完整 lease acquire/heartbeat/release 或可信租约验证。实际 GPU 提交至少有 runner.js、prompt-optimizer.js 三处、video-interpolation.js，经 comfy-client.submit；另有 tasks.cancel、server.free-memory、runner OOM 自动 freeMemory 后重试、prompt-optimizer 空闲卸载。仅在 runner 外层加租约不足以覆盖所有路径。client 对 POST 不自动网络重试是有效保护，但 runner 在 OOM 后自动释放模型并再次尝试，不等同于 Director 单次授权或未知提交回查；取消也要验证任务归属和终态。

权威规则仍是 docs/agent/hive-comfyui-dcr.md 和 Hive 自身资源仲裁；GPU 服务生命周期与 GPU 执行授权分离。阶段 4 应决定在共享执行边界验证真实 Hive lease，覆盖所有提交、取消、缓存释放、续租和终态；不复制 Hive 仲裁，不伪造会话身份，不默认放宽重试，不在无法确认终态时释放租约。不增加独立资源管理器。优先复用已有 native adapter 的可靠契约。

WAR-159 I4e 工作树中的 infinite-canvas/canvas-agent/src/director-service/native-h3.ts 已包含可信 Hive CLI 校验和 worker/receipt 边界；对应 director-contract/native_h3.py。历史 WAR-44 I3b-3b 报告（docs/validation/WAR-44/I3b3b-native-hive-h3-adapter-20261126.md）记录冻结 manifest、单次 POST、真实 lease 验证、heartbeat、未知状态回查、回执。它不是现有 Gateway runner 的等价实现。保留已验证 Director 原生路径；不强制把 H3 改经 Gateway，不以通用 Gateway task 替代 Director Attempt/Take。未来公共执行层是否复用，由阶段 4 判断。

## 6. 建议的逻辑边界与未证范围

同一 Git 主分支下独立 Gateway 模块，拥有通用 ComfyUI bridge、registry、bindings、任务与媒体；Canvas/AI Director 通过明确契约使用，Director 自身掌握创作计划、批准、候选和版本。Hive 负责资源仲裁，ComfyUI 负责推理。此为研究候选，不是批准的最终调用拓扑。先保持已有可靠路径，再逐项适配新的上游宿主。

本轮只有静态文件/历史/服务元数据研究：没有运行 Gateway 测试、mock、真实 GPU、申请租约、资源安装或服务重启；未证明新上游的 HTTP/插件适配已可工作；未完整验证整个历史工作树及所有运行配置；第三方新产品私有源码不可见。阶段 3 完整内部审计后，阶段 4 冻结具体基线、保留范围、迁移顺序、接口回归和冲突策略。未经用户批准不合并代码。
