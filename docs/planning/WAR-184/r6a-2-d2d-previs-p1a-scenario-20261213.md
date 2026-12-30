# WAR-189 Previs · P1a · Scenario 与既有工具差异研究
2026-12-13；P1a 静态研究完成，运行验证待 P4。主线独立。
用户决定：当前对话（用户指定 Sol M）直接驱动基础建立；后续 Astra M 探索上限，本地 Qwen4/Strata 足额尝试，不预先限制能力与预算为简单任务。当前不启动其他模型或 GPU。Chat 当前无法直接读取精确 token/实际路由，后续可计量模型独立记录，不将用户指定挡位冒充 API telemetry。

## Scenario 源码核查
公共 main（未锁 commit，实施前固定 SHA）；根 LICENSE MIT，保留版权和许可。
- https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-previs-storyboard/scripts/bx_previs.py (1419 lines)；同目录 SKILL.md。
- setup_scene 格式、Workbench/object color、Standard、AUDIO_SYNC、默认 frame_start=1；prop 底中心原点、按真实尺寸；mannequin 根在脚，local -Y 朝前，胸/头/双臂4控制，腿为固定分段，不能替代完整65骨动作。
- shot_list 默认每10帧静态 blocking 且要求 beat 不漏/不重/顺序；覆盖镜头连续时继承前段结束。对于已审核拍摄本必须保留原始时长、允许合理重复/非线性呈现，不导入其创作规则当通用硬门槛。
- build_shots 调 place_camera，以主体采样、景别/焦距/高度/方位/明确 loc/aim 放置机位并绑定 marker；按全局名称复用 object/collection/scene，隔离文件+唯一命名必要。自动取景有价值，主体依赖 proxy root/height/eye_height，适配 Quaternius 需验证，不能假设即插即用。
- animatic: 静帧、live scene strip、cover soft-split，连续覆盖镜头前段 edit 长度必须等于 block；retime_cut 检查相邻同源同偏移 strip，仅改 handle、marker及 table，不改动作。清空目标场景全部 strips/animation_data，且校验发生在清空之后；不用于共享文件。
- https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-expert/scripts/bx_review.py playblast：Workbench MPEG4/H264，恢复部分 render 设置，未恢复原 file_format/ffmpeg 配置；需独立副本。联系表 numpy + bpy；无云端调用要求的上述本地工具代码路径。
- bx_anim.py 存在（2200行），未充分核验动作库绑定与 NLA 接口。四个测试文件由作者 docstring 引用，直接页面及 raw 访问失败；不得宣称独立复测。Skill 5.2.1 作者测试；本机 5.3.0 待验证。Workbench 仍可能占用 GPU，不能无授权渲染。
- LICENSE https://github.com/scenario-labs/skills/blob/main/LICENSE；总览 https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/README.md。

## Eric 本轮静态增量
- /home/sean/.codex/config.toml 经 Python3 TOML解析确认 blender enabled=true、command=/usr/bin/python3；非 live 连通性证明。3d AGENTS 必须通过连接 MCP，禁止直接后台 exe 替代。
- .agents/skills/blender-animatic-build/scripts/animatic_compile.py 的 compile_animatic(manifest,scene,replace_existing=False) 先 _validate，再只清理 compile_id 所属 strips/curves，失败尝试还原 owned snapshots。支持 source_scene/camera/source_frames inclusive、帧率检查、相邻 Cross；不修改动作、不保存文件、不提供变速。保留现有编译器为候选基线。
- blender-camera-prompting 已定义 dolly/zoom/pan/truck/tilt/pedestal 差别和 camera_cut_qc；复杂 arc/track 由已有插件/进一步验证补足。blender-animation-qc run_qc 逐帧骨骼与地面代理诊断，不修动作；可复用。
- 本轮使用 Python3 只读 GLB JSON chunk（无 bpy/无渲染），确认 UAL1/2 Standard 各43条 animation、skin joints 65；两个 TPose，84条非TPose 动作记录（未确认动作语义/实际合成）。源目录 .production-runs/character-animation-pilot-20261018/additional-downloads/quaternius/。
UAL1 明确名称：Walk_Loop、Walk_Formal_Loop、Idle_Loop、Idle_Talking_Loop、Sitting_Enter、Sitting_Exit、Sitting_Idle_Loop、Sitting_Talking_Loop、Interact、PickUp_Table、Push_Loop、Fixing_Kneeling、Crouch_Idle_Loop。
UAL2 明确名称：Idle_FoldArms_Loop、Idle_TalkingPhone_Loop、Yes、Walk_Carry_Loop、Consume、Chest_Open、LayToIdle、Idle_No_Loop、Idle_Lantern_Loop。
缺口：转头/视线、特定手物接触、两人交接、坐姿与家具适配、动作间过渡及根位移匹配仍未证；不能仅凭名字当作可用表演。

## 历史初步组合（下述跨引擎顺序与默认真实动作方向已被现行用户决定替代）
保留本地 animatic 与 QC；Scenario 仅增量候选：prop、自动机位、floor_plan/contact_sheet、soft cut 方法。现有统一 rig + UAL 做真实动作为主，Scenario mannequin 仅粗站位或无可用动作时对照。按已审核拍摄本执行，不自动创作。避免全量加载 15 个 Skill 或长代码，每步只加载所需工具接口；可用既有代码，不先造复杂 schema。
候选验收用独立 12秒、两人桌椅门、走/坐/起身/转头、连续动作跨三镜、一个局部运镜和一次切点修改，不用 B00；明确接触等困难点，记录首次与增量时间、tool calls、可获取 token、保存重开/画面忠实度。仅建议，P3 用户确认后 P4 执行。
后续 P1b 重点 Cutscene Agent/Provider 的资产检索、动作/相机模板 API 与时序，判断有无成熟高层动作编排可借鉴；再看 Ailin/SPArk/Unity。未安装、未运行 Blender 或其他模型、未改业务/Skill。

## 现行用户决定与研究方向（2026-12-13）
用户明确仅研究 Blender，停止 Unreal/Unity 扩展；旧跨引擎候选与 P1b 顺序已被替代，仅作历史证据。当前对话 Sol M 建基础、后续 Astra M 探索上限及本地 Qwen4 足额尝试保持不变。用户提出代理人物/动作精细化是否反而干扰审阅：若目标是机位与节奏，表演细节由 H3 生成补全。研究应以此为重点，不把精细角色和动画当默认需求。
Chat 建议（待共同确认）：最低足够表达精度；默认中性、可辨身份和朝向的简化代理，表现空间位置、身体朝向、动作起止、关键姿态、运动方向、视线和镜头时间；仅当特定镜头依赖动作可读性时用已有 rig/action 增强，不默认拟真表情、精细接触、复杂 retarget、逐骨骼表演。导演本已指定且影响镜头/节奏的细节不能交给 H3 任意改写；白模未呈现的内容注明未模拟，不当导演缺陷，也不能据白模证明 H3 会准确实现。若需要审阅微表情/细微停顿/接触等，另做真实 H3 核验或按需局部动作验证。
P1b 改为 Blender 专题：优先 Scenario 简化代理与现有 native camera marker/AutoCam/Animatic 的最短执行路径、官方 Blender MCP 与现有池、SPArk/Ailin 仅 Blender 相关能力；动作库按需消费，不优先做复杂人物编排。P3 候选实验改为同一独立短段落同机位/时长/剪辑，粗代理和低模动作两级比较发现的问题、误判/脑补空间、首次/迭代耗时与可获得 token；不要求两级都实际实施，待用户选型确认。B00 不提前使用，安装/GPU/正式代码/高成本模型授权不变。
