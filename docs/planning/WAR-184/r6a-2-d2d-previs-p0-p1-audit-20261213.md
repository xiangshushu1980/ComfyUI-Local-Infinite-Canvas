# WAR-189 Previs · P0 复用审计 / P1 首轮源码筛查
日期：2026-12-13；状态：P0 静态审计完成（运行状态待验证），P1a 初查，非选型冻结。
关联 WAR-184；主线 D2d-1 保持独立。B00 文字验收后才共同核验；无安装、GPU、Blender 调用、高成本模型或生产代码修改授权。

## P0 现有能力及证据
Eric 实际仓库 HEAD canvas-lab 7f949537，3d 38716c4，均有其他未提交改动。读取 AGENTS、project-docs、linear-task-collab 及操作参考。3d AGENTS 要求所有 Blender 操作经连接 MCP，不能以后台 exe 绕过；Canvas Lab 历史后台路线不能直接迁移至该项目，待后续明确执行范围。本轮只读。
- Windows 5.3.0 安装文件存在；AutoCam 2.1.1 与 Add Camera Rigs 1.9.2 用户扩展 manifest 存在。当前启用/运行未验。历史 WAR-116 真实 operator、141 帧 bake、重开无插件参数一致；74.18s 为 Gaussian EEVEE GPU 141 帧，非白模速度。历史 Add Camera Rigs Dolly/Crane，AutoCam 路径/跟踪/烘焙。
- 3d/scripts/blender-mcp/{pool_server.py,lazy_server.py,instance_bootstrap.py} 存在；pool 现源码指向 5.3.0，默认端口 9879–9899。WSL ss 未见相应监听，不能推断 Windows pool 停止；本轮不启动或调用。旧 WAR-95 Codex enabled=false 为历史状态；本轮配置查询因 python 命令不存在未完成。
- I:/BlenderAssets/Library 可访问，Models 下有 14 个目录（含 armchair/tea_table、crate、railing 等），不代表全套通用家具。3d/.production-runs/shared-reuse/assets 两个家具目录。静态布局 production/layout.py compile_layout、scene.py validate；已有 blender-scene-layout Skill，关系→候选变换、几何校验，不是通用物理求解，复杂 identity/profile gate 不默认用于灰盒。
- 3d/.production-runs/character-animation-pilot-20261018/additional-downloads/quaternius 中 Universal Base Characters、UAL1/UAL2 Standard 解包目录及 ZIP 仍在。历史 docs/plans/character-animation-mcp-20261018/README.md：两套各43 actions 含 T-pose；65骨同构、层级一致，需 Action Slot；普通/RM root motion 区别已测。Ellie 38 pose 仅适用其 rig。旧 23骨 BlueSoldier 不可直接混用新65骨。CMU→Quaternius Rig Bridge 历史可执行但脚底滑移、约24.8mm 穿地等未达 shot-ready，不优先采用。具体坐姿、起身、手物交互动作覆盖尚未枚举。
- 3d/.agents/skills/blender-animatic-build/scripts/animatic_compile.py，blender-animatic-qc/scripts/{animatic_qc.py,shot_package_preflight.py,render_sequence_audit.py}，blender-camera-framing-qc/scripts/{camera_framing_qc.py,camera_motion_summary.py,asset_screen_footprint.py}，blender-animation-qc/scripts/animation_qc.py 存在。重点复用。
- 3d/.production-runs/character-shot-builder-e2e-20261025/README.md：真实 MCP 隔离导入旧23骨走路；源0帧映射 timeline 1 黑首帧，改0→0 后成功；50mm 裁切，26mm 全31帧通过给定画幅阈值；脚步点速度有记录但无地面不能判断接触；640x360/24fps/31帧 MP4。
- 3d/.production-runs/character-multishot-e2e-20261025/README.md：同一源场景/action 0–15帧 wide 26mm、16–30帧 profile；编译 [0,16)、[16,31)，无漏帧重叠；两镜画幅16/16、15/15通过；四个直接源帧与VSE映射像素一致；1.2917s 640x360 24fps 实际视频；临时场景清理、未保存派生blend。不是完整短片，也无实际耗时/token。
- WAR-96 015 38网格、75人形/68相机离散路径姿态、5机位raycast、阳性碰撞对照；仅椭球代理，非连续时间/Rig动作。无需重复高斯/ERP/DA3/场景重建。WAR-184 P3a 已有5.3原生VSE两版导出重开记录。
必读来源（canvas-lab）：docs/planning/WAR-184/r6a-2-d2d-previs-tool-research-20261213.md SHA 6bc9fa17d826b44c608d5bea2aaeb57702c09621b17f0fb22c1076809f56658a；docs/planning/WAR-95/blender-agent-blocking-v0-proposal.md；docs/validation/WAR-96/README.md；docs/study/blender-camera-plugin-selection-20261122.md。当前已读取目标章节及历史摘要，部分首次工具输出截断；未逐项重验媒体或全源代码。

## P1 首轮外部证据（2026-12-13）
1. Scenario: https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-previs-storyboard/scripts/bx_previs.py 与 https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-previs-storyboard/SKILL.md 。已打开源码可见 setup_scene/mannequin/shot_list/key_block/make_stepped/build_shots/contact_sheet/animatic/retime_cut 示例及部分函数实现。代理为分段几何、根和头胸臂控件（非完整动作库）；镜头输入支持 lens、height、azimuth、aim、loc、dur、live/cover；animatic 区分静帧条与动态 scene strip，后者可连续动作并移切点；清空目标编辑场景条带，须用独立副本；依赖 bx_review；作者称 5.2.1 测试，5.3、MCP、许可和实测成本待查。优先研究程序复用，不能直接加载其重新导演的流程或默认10帧 blocking 代替真实时长。
2. Blender 官方 MCP https://projects.blender.org/lab/blender_mcp ：搜索索引见可执行 Python、场景检查、截图、模块工具发现；具体工具页面访问失败。当前 pool 已有核心能力，官方版仅作替代比较，不先换桥。
3. SPArk https://github.com/NickTiny/SPArk-sequencer-addon ，https://extensions.blender.org/add-ons/spa-sequencer/ ：VSE shot 管理、场景/镜头管理及同步；源仓库定位，扩展详细页访问失败，operator/兼容性待查；本地已有编译器，作为交互增量候选。
4. Ailin https://github.com/liutongxian/ailin-director-previs ：公开仓库 Apache-2.0，已见 previs-ir、mcp、scripts、src 目录及 README；外部 Agent 导演包 .ailin.json/.ailinpack，可 Three.js 或 Blender 导出预演；作者报告测试包含云端 mock，不能视为全链路验收。优先查 IR 到渲染映射、动作及增量；不安装未签名 exe、不替换 Canvas。
5. VibePrevisBench https://github.com/vibeprevisbench/vibeprevisbench 与 https://vibeprevisbench.github.io/ ：2026-11-11 代码数据发布，242任务(94文本)，规则场景核验+视觉核验，sandbox交付 solution.py 可重放；CPU 每并发8核16GB，作者旧 GPT-6 Astra max overall77.7，script scene85.6；GPT-6.1 Sol max 76.1/84.4，非当前6.3或Medium，亦非真实价格证据。借鉴逐项空间/动作/相机/可见性和 replay，不跑全量，不把 benchmark 作为工具链。
6. UE https://github.com/KuaishouGameMind/cutscene_agent/blob/main/skills/cutscene-gen/SKILL.md 与 https://github.com/KuaishouGameMind/CutsceneProvider ：已读 Skill，get_sequence_content、query_assets/get_query_instruction、get_available_animations/get_available_camera_templates、add_character/add_camera/set_active_camera；逐次 mutation 回读。Level Sequence 为状态权威，资产检索+动作/运镜高层接口值得借鉴；UE5.6/VS C++/插件及 demo 资产前置，实际成本未证。
7. Unity https://unity.com/blog/unity-ai-mcp-how-to-get-started 与 https://github.com/IvanMurzak/Unity-MCP/blob/main/extensions/Timeline/README.md ：官方通用 MCP 与第三方扩展须区分；后者 1.0.0 使用 RQL query/mutate，Timeline AddTrack/AddClip、时间、binding 可参数化，MIT；Cinemachine 扩展 https://github.com/IvanMurzak/Unity-MCP 需后续核实。旧 tool 名不应当作当前调用。未检查 Eric Unity/UE 现有安装，未测试录制。
8. 新候选 https://github.com/mudden2380078550-creator/ai-dp-blender-previs/blob/main/SKILL.md ，检索摘要与本任务接近，待源码/许可/测试核查；不能当成熟产品。

## P2/P3 研究假设（非定案）
基线：已有统一代理人物+动作库、简单空间与道具、已有相机插件/原生相机、Animatic编译/QC，经现有MCP调用；Scenario 高层 helpers 作为优先增量对比。预演以冻结导演本为输入，执行歧义显式记录，不能自动改艺术意图；一次建场多次镜头迭代。先低分辨率关键帧/联系表，再真实时长动态视频。对白可用临时节奏音轨，微表情/手接触等无法还原要声明。保持 .blend、预览、逐镜映射、假设、差异。
成本实测分别记首次建场、动作绑定、相机、预览渲染、单镜局部修订、人工/模型轮次、实际 input/cached/output token、工具调用、模型耗时、失败返工和场景未改证明。现阶段无可比较实际 token/耗时数据，不给虚构预算。评估导演设计与执行忠实度分离。
下一步 P1a 深入 Scenario 源码和测试/许可证/动作工具及本地 animatic/compiler 接口，随后 P1b UE 资产检索和动作模板，P1c Ailin/SPArk/Unity、P1d 评测方法及最小候选组合；P1可按发现调整。P3 用户确认后，P4 单独简单场景，不使用 B00、不调用高成本模型或GPU直到授权。

