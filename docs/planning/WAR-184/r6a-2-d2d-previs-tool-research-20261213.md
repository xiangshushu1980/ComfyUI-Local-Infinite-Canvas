# WAR-189 / WAR-184 · D2d 白模预演技术预研（2026-12-13）
## 用户决定与边界
主线继续 Astra Medium + 现有 Skill 的文字拍摄本创作、审阅和迭代；文字审阅结束后用户与 Chat 共同开展 Blender 驱动白模核验。提前调查 Agent 场景、动作、相机和运镜现成工具/Skill/方案，比较 Unreal / Unity。目标为低成本忠实复现已定拍摄本而非另创精美动画。当前只做预研；不运行模型、Blender、GPU，不安装插件，不修改生产 Skill/系统。不将白模变成强制生产阶段。
## Eric 历史证据（本轮只读核对）
- docs/planning/WAR-95/blender-agent-blocking-v0-proposal.md：既有 Windows Blender、隔离 MCP pool、代理人物、资产库、bpy/后台执行、受控局部改动与复核设计。独立项目 /home/sean/projects/3d。WSL 本轮 command -v blender 无输出；Windows Blender 当前运行版本与 pool 状态未复验。
- docs/validation/WAR-96/README.md：014 餐厅白模已有构建与局部移动证据；015 38 个网格、代理路径 75 姿态、相机路径 68 姿态、5 个机位 raycast，Workbench 两张图；阳性碰撞对照通过。历史 MCP 初始化/清理异常保留。非 B00 场景，不可当作 B00 事实。
- docs/study/blender-camera-plugin-selection-20261122.md：历史 Blender 5.3.0 安装/实测 Add Camera Rigs 1.9.2、AutoCam Free 2.1.1；相机烘焙重开验证，141 帧高斯 EEVEE 渲染 74.18s（不是白模成本基线）。live MCP 第三方运镜端到端未证。
- WAR-186/r2h-handoff-20261212.md：固定光心 ERP、2K 透视参考、相机平移与高斯不属其当前研究范围；ERP 不等于空间几何。白模默认无需全景、DA3 或高斯，只有特定审核问题需要外观/空间参考时才按需使用。避免重复历史场景一致性研究。
## 外部候选（2026-12-13 网页初筛，未安装、未跑）
P0：现有 bpy + 独立工作副本 + Workbench/低分辨率 playblast；复用现有 pool、布局及相机工具。
P1：Scenario Blender previs/storyboard Skill（镜头、相机标记、VSE、预览程序）https://agskills.dev/scenario-labs/skills/scenario-blender-previs-storyboard ; https://agskills.dev/scenario-labs/skills/scenario-blender-previs-storyboard?file=scripts%2Fbx_previs.py ; https://agskills.dev/scenario-labs/skills/scenario-blender-expert?file=scripts%2Fbx_review.py 。部分页面只能取得搜索摘要，尚需源代码、许可与调用验证。重点复用脚本而非整套 Skill 全量加载。
P1：Blender 官方实验 MCP https://projects.blender.org/lab/blender_mcp/src/branch/main/readme_tools.rst?display=rendered （Python、截图等），与现有 pool 比较；不是必须替换。Blender 原生 storyboard https://docs.blender.org/manual/en/dev/video_editing/storyboarding/index.html （开发版文档，当前安装支持待验）；SPArk Sequencer https://extensions.blender.org/add-ons/spa-sequencer/ （多镜管理）。
P1：https://github.com/liutongxian/ailin-director-previs （公开摘要：Three.js/Blender 白模预演，源码页面本轮未成功打开）；https://github.com/mangerik/Blocking-Room （Web 3D blocking/镜头/时间线）；https://github.com/renezander030/blender-cli （headless CLI，仍需 agent 写 bpy，不直接降低语义实现成本）；https://github.com/EL4CTEO/blender-skills （通用专业 Skill/工具）。
P2：Unreal https://github.com/KuaishouGameMind/cutscene_agent + CutsceneProvider：UE 5.6、角色/动作资产检索、相机模板、Sequencer、截图、Skill。与白模目标高度相关，优先读工具/资产方法，暂不安装 UE。Unity https://unity.com/blog/unity-ai-mcp-how-to-get-started ; https://unity-mcp.dev/zh-hans/docs/wiki/unity/extensions （Cinemachine/Timeline 等），实时预演有潜力但额外工程成本待测。
评测参考 https://github.com/vibeprevisbench/vibeprevisbench ; https://blenderworld.github.io/ ; https://refresh.dev/blog/blenderbench 。已有更早 GPT-6 Astra 的能力证据，不等同 6.3 Medium 或本项目成本/效果，VibePrevisBench 源页面本轮未打开。
## 建议执行与验收
- 白模执行 Agent 不承担重新导演创作；只把已审阅拍摄本还原为可编辑场景/相机/关键帧及视频。文本未确定的尺寸、动作时点明确标为执行假设；不能静默优化原本。
- 先复用代理家具、可坐/起身/走动/转头/手部动作的人体资产和运镜工具；初期普通灰模/两色演员，少量道具，按表达所需精度建立。尽量用预设、参数、已有脚本；任意 bpy 为补充。场景一次搭建、镜头反复增量修改。避免将完整 bpy API/schema/场景网格塞进上下文。
- B00 文字冻结后共同核验，先关键镜头静帧/接触表，必要时完整低分辨率动态白模（保持真实剪辑时长，低 fps 不等于改节奏）。输出 .blend、相机/时间线、预览、假设和差异。动作代理无法表达的表演、光影、声音仍由真实视频验证。
- 小规模执行成本对照仅在获准后进行：同一冻结段落，先既有工具/模板；必要时比较原生自由 bpy。记录建场、动作、相机、渲染、修改各自耗时，输入/输出/缓存 Token、模型实际版本、人工轮次、预览分辨率/fps、真实资源使用、忠实度、独有发现及误判。建议目标（未冻结）：场景一次搭建后单镜修改分钟级或更低；不预设实际成本。低成本执行模型可单独比较，不改变 Astra Medium 导演主线。
- 不先建新引擎、通用资产系统、复杂契约或集成 Canvas；只有 Blender 现有路径在人物动作/交互效率上出现实测瓶颈时才考虑 UE/Unity 实测。研究分支不阻塞主线。
## 状态
本轮 Eric 在线，DCR Gmail 连接；已有工作树存在其他未提交改动，仅新增本报告，不覆盖原证据，不提交混合变更。未启动 D2d 导演实验或白模实验；主线下一执行检查点仍为 D2d-1。

