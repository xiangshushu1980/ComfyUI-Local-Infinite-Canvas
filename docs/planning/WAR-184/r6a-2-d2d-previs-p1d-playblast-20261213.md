# WAR-189 Previs · P1d · 动态预览、剪辑与增量修改
2026-12-13；P1d 静态与既有证据复核完成；本轮只读源码、历史文件及 ffmpeg CPU 解码，不启动 Blender、不安装、不占 GPU、不改业务。继承 Blender only、最低必要表现精度、最高拍摄意图忠实度；Sol M 当前 Chat 驱动，后续 Astra M/Qwen4 足额对照。B00 未解锁。另读同目录 r6a-2-d2d-previs-p1c-template-discussion-20261213.md：导演手法库与 Blender 执行原语独立，不把叙事模板自动套用到已审核拍摄本。

## 预览及观察接口
- Blender 5.3 手册 https://docs.blender.org/manual/en/5.3/animation/animation_editors.html ：实时视口不足目标 fps 时，播放会慢或掉帧，取决于 sync。实时编辑方便，但不能只凭它证明准确节奏；录制时必须检验实际时长。优先 Solid camera view，音频若为拍摄本必要节奏参照则保留，未建音频标明。历史 WAR-116 P8 可打开可播放 .blend，真实 GUI FPS 未验证。
- Eric 3d/scripts/blender-mcp/lazy_server.py 已修 Windows/WSL 截图交接，安装 upstream 2.2.3 server.py 实查 look(mode="frames",frames=[...],view="camera",shading="solid",max_size=768)；支持 2–12 自动采样、指定帧、camera/angles/viewport/image；默认 shading=rendered 会触发真实渲染，不可盲调。返回一张图而非视频；异常可能回退普通 viewport，必须查返回说明，不能当指定帧证据。源码宣称恢复设置，live 未复验；solid 也可能占图形资源。优先复用，不额外建设截图工具。
- Scenario https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-expert/scripts/bx_review.py playblast(out_path,scene=None,res_pct=50,color_type="MATERIAL") ：Workbench+Standard+H264/MPEG4，按当前场景帧范围渲染，不要求逐镜单独合成。设置恢复仅 engine/filepath/res_pct/media_type/color_type/view_transform，未完整恢复 file_format/ffmpeg，独立副本或包装恢复；不保证返回路径就是实际文件路径，不保证时长或 codec，需探测实际输出；Workbench 不等于 CPU-only。
- Scenario bx_previs.py contact_sheet：每镜首帧及 live 末帧；可增中段/动作关键点/切换两侧，采样不足不能声称看过完整运动。animatic 的 still push 是图像缩放非3D推进，不用于替代拍摄本真实 dolly。live/cover 能保留连续动作并软切。retime_cut 仅相邻同源同偏移 scene strip，更新 handles 与可选 marker/table，不移动动作 key；全量 animatic 会清目标全部 strips/animation_data，非默认。5.x workspace sequencer_scene/use_scene_time_sync/use_pin_scene 候选仅按需启用。

## 编辑路径（候选，P3 冻结）
- 单空间、连续时序、硬切：一个 source scene + 多 Camera + timeline marker；所有演员道具共用时间轴，修改切点仅移动 marker；camera_cut_qc 逐帧核对。若相机在延长区间无对应动作/正确构图，需补审该区间，不自动平移演员。
- 跨场、非线性/重复、独立源入出点、叠化：独立 editorial scene + 现有 compile_animatic（不直接使用 Scenario 的清空式编译）。官方 Blender 5.3 Scene Strip https://docs.blender.org/manual/en/5.3/video_editing/edit/montage/strips/scene.html 支持 camera override、同源场景复用，不要求每个 shot 拷贝整场；不能引用自身。现有 builder 要求同 FPS、一对一 source 映射；复杂变速非其契约。按需 VSE，不另建 NLE。
- 单镜改相机/位置/姿态：先局部 viewport 或关键帧检查。默认短段整段 Workbench playblast 最简单；若实测完整输出成为瓶颈，再在冻结帧率/编码/范围的前提下输出受影响区间、保留其他片段并重合成。镜头共享人物/道具、光照、切点、转场或相机时必须扩大失效范围；不承诺缓存架构/逐镜重渲更快。输出顺序、时长、音频以及未修改镜头由 QC/实际视频确认。无需先造缓存系统。
- 初始候选 640x360（16:9 时；其他画幅按拍摄本），保持原定 24fps 或实际有效 fps；12s@24=288帧，30s@24=720帧，2min@24=2880帧。不用将 frame_step=2 仍以24fps编码而使视频变短；若要12fps对照，保留真实秒数和切点误差，快动作/细微节奏仍24fps。优先不降帧率，只降分辨率。静帧只判构图、关系，连续视频判运动和剪辑；Agent 若只能看采样帧需明确，用户可观看MP4，不假装连续视听能力。可用同一 frame metadata 构建少量带镜头ID/秒数的联系表，不在成片遮挡主体。
- 交付最小 .blend + MP4 + 关键帧/顶视图按需 + 简短假设与未模拟内容，记录实际 fps/时长/分辨率/源版本/耗时。窗口实播非视频替代，视频亦不是可编辑工程替代。

## 本地实证重新核对
3d/.production-runs/character-multishot-e2e-20261025：真实 Blender 5.2.3 MCP 两镜连续源帧0–15/16–30，同场景同 Action，VSE [0,16)/[16,31)；timeline-qc passed、无 issues/warnings；mapping 4个直接源与 VSE 样本 decoded RGBA pixel identical（PNG文件哈希不同并不矛盾）。本轮用 Eric 实际 ffprobe 重新读取原 MP4：H264、640x360、24/1、31帧、1.291667秒、无音轨；ffmpeg 完整解码 DECODE_PASS。历史未保存 .blend，非本轮新渲染；仅证明已具备技术能力，不代表24fps白模吞吐或长段叙事质量。
canvas-lab/docs/planning/WAR-184/r5c-3-p3a-vse-minimal-acceptance-20261211.md：历史 Blender5.3 CLI 两真实视频+两音轨，4秒96帧1024x576/24fps H264/AAC，源区间局部前移8帧不改时间线、两版另存重开和解码通过；5.3 content_start/left_handle/right_handle/duration 已验证，旧 frame_* 有6.0废弃提示；GUI接管/Agent连续媒体理解未证。本研究执行遵守3d MCP-only，不迁移旧 CLI 路线。
现有 blender-animatic-qc/shot_package_preflight/render_sequence_audit 支持时间范围、转场、源/编辑映射、视频探测、完整解码和缺帧审计；按需选择，不为短白模强制生产级包。frame-zero 历史5.2问题保留原防护，5.3是否仍发生待实测。Scene Strip 缓存需显式失效（已有历史指南），不能假定 UI 立即更新。Eric ffmpeg/ffprobe 8.0 已在 PATH；不需要安装。现有 capture_review_views 使用 Windows local temp 然后 materialize_capture 校验哈希，避免 UNC 渲染写文件问题。

## 结论与下一步
P1a–d 已足以进入 P2：汇总最小工具组合、可测量的时间/Token/人工轮次预算、P4 对照设计及停止条件；本轮不再横向扩展其他引擎/插件。P2 不把历史GS 74.18s 当白模速度，也不把1.29秒视频长度当生成用时。需验证 MCP live、Scenario 5.3、Workbench 实际成本、Agent视觉返回与修订。当前没有冻结最终方案、没有实际 P4 运行，P3 需用户确认，安装/GPU/正式代码/高成本模型另行确认。

