# WAR-105 S6｜高斯庭院 + 双人 Blender 预演 → H3 Ref2VA A/B/C

日期：2026-11-21。工作机器 Eric。**本目录是本轮权威实验记录与复现实验入口；以本地实际 receipt/history/outcome 为准，不把已提交推理等同成功。**

## 当前确认与来源

- 用户通过 Canvas 审阅确认：石板路 P0→P5、人物 B 中速 `0.20 BU/s`。按旧 S5 方案：两人前后相距 0.45 BU，后方侧偏约 0.19 BU；镜头 36mm 缓慢推进。**场景真实米制从未确认**；0.45 BU/m 仅为视觉候选，不准标 METRIC_CONFIRMED。
- 原生 Blender 5.3 以 S5 normal 冻结 .blend 为输入，重新输出 **144/144 帧 960×540 PNG、24fps、6s**，保存可编辑新工程到 `I:\BlenderAssets\Incoming\WAR105-s6-formal-h3-handoff-20261121\WAR105_S6_dual_walk_B_6s_FORMAL.blend`。独立的无人物同机位参考图（帧 1、72、144）、逐帧 Camera / 女主 / 男主位姿分别见 `cleanplate_frame_*.png`、`evaluated_trajectories_144.json`。运行证据 `formal_render.log`、`render_report.json`（PASS，Blender 37.766s 渲染，39.248s 总工作时间）。
- 原始 144 帧完整预演 MP4 存 I 盘；输入 H3 的视频另裁到 **141 帧/24fps/5.875 秒、960×540**（H3 的 17n+5 网格），**只是删去最后 3 帧以对齐，不改变前面 141 帧的动作**。输入放于 `/home/sean/projects/ComfyUI/input/WAR105_S6_20261121_video1_B_141f_24fps_h264.mp4`。详细 SHA、ffprobe 和原始文件定位见 `input_manifest.json`、`prepare_inputs.py`。
- 人物 Ref 复用 XIA-56 的两个已存在真实输入：`XIA56_ref1_woman.png`（卷发女性、绿针织开衫）与 `XIA56_ref2_man.png`（短发男性、深蓝外套），为去除原图咖啡杯/桌面姿态干扰仅**裁切取上半身与外貌**，未生成/修脸。新输入 `WAR105_S6_20261121_picture1_woman_lead.png`、`WAR105_S6_20261121_picture2_man_follow.png`。女主 A 在前，男主 B 在后；与灰模代理颜色不同，属于本次需要验证的跨 Ref 视觉干扰。
- 环境 Ref `WAR105_S6_20261121_picture3_courtyard_cleanplate.png` 是 S6 同机位第 1 帧的无人物 render；源和 SHA 见 manifest。高斯部分的白色缺失/遮挡/人物光照不因预演自动改善。
- 重要策略记录：`docs/study/scene-asset-first-director-strategy-20261121.md`。本轮先跑完高斯 H3，再选择一个许可清楚、完整材质/灯光的 Blender Mesh 场景，以相同导演方法对照；**暂不搜索或下载新的 Mesh / 3ds Max 大场景**。

## H3 三组隔离对照（用户确认 2026-11-21）

| 分支 | 输入参考 | 单变量意义 |
| --- | --- | --- |
| **A** | 女主图、男主图、庭院图、文字动作 | 无视频基线 |
| **B** | A + Blender 双人视频 + 弱运动提示 | 主实验：观察视频参考对相对位置/路线/跟拍的帮助 |
| **C** | B 完全相同参考 + 更明确的 role separation 文本 | 观察强提示词分工对身份串扰、灰模/白色高斯瑕疵迁移的影响 |

三组锁定：1024×576、141 帧、24fps、seed 34001、8-step v1.1 Ref2VA INT8、相同人物图与环境图；B/C 相同视频；无 First/Last Frame/Guide/Dialogue。提示词均保存在 `h3_run_A|B|C/prompt.txt`，单次真实 ComfyUI API workflow 在 `h3_run_A|B|C/workflow.json`；参考 SHA、工作流 SHA、职责与风险门禁在各 `preflight.json`。以 `docs/validation/XIA-56-pure-beat-p0/run-chase/workflow.json` 历史已成功工作流为基础，**仅建立实验副本**，增加 Scene Image 节点、B/C 视频 LoadVideo→GetVideoComponents→`ref_videos.ref_video_0`，不修改生产 Gateway/ComfyUI 代码。

## Ref 使用边界与风险

- Picture 1 = 女主（领先），Picture 2 = 男主（跟随），Picture 3 = 庭院真实场景外观；B/C 的 Video 1 仅供估计演员空间排序、路线上前进、时间、近似尺寸和相机跟随趋势。**弱参考不是精确 Camera/Bone 控制**。
- 原人物图是咖啡馆坐姿及环境。即使裁掉咖啡杯，仍可能继承部分坐姿或室内气氛；提示词明确不要杯子和坐姿。白色 Gaussian 噪点/未完成高斯边界、灰模颜色/形状可能被视频 Ref 泄漏。试验就是测这种干扰是否可被 Ref 职责分工抑制，不将提示词说明等同真正硬隔离。
- 按当前 Entity Reference 预检规范先核对具体路径、像素、SHA、主体冲突、动作文字、Model/LoRA、seed/steps，并记录研究性 Conditional 风险。用户已在当轮明确同意 A/B/C 三组实验，且知晓代理与白洞风险。

## GPU 资源和结果核验

- 2026-11-21 H3 初次资源检测：Hive `comfyui` 从 stopped/block → 复用**既有** `comfyui.service` 启动后变为 running/eligible，API 8188 queue idle，不启动第二实例，不改 systemd 自启动设置。
- **B 第一个执行**：Hive GPU `gpu:0` 真租约经 `hive_comfyui_dcr.py acquire` 获取，记录于 `lease_B_once/hive-dcr-lease.json`；API 唯一提交记录 `h3_run_B/before_submit.json`、`submit_receipt.json`，prompt ID **e694c9ea-858a-4688-be54-dbccaf5c0025**。该 ID 是确实存在的 ComfyUI 队列条目，**不能据此宣称 history 成功**。进度 `h3_run_B/runner.log`；成功后应有 `h3_run_B/history.json`、`outcome.json`、租约释放 receipt；失败/不确定状态保留异常记录且不得盲目重复提交。
- A/C 按可用资源**串行**执行，绝不与 B 同时抢 GPU。每次单独的 Hive lease、新 before-submit receipt、完整 history 和结果文件。长作业需要 heartbeat，确认队列空闲且 history 终态后才能 release。
- H3 输出检查：ffprobe 视频长度/帧数、首中尾评审图、人物身份/服装、双人前后/行走朝向、镜头跟随、庭院结构、白洞是否迁移，分别标注模型/提示词/参考职责/输入场景/未知原因；仅有自动生成成功不代表导演效果通过。可播放 A/B/C 发布 Canvas Lab「无限画布 3」，验收以后由用户观看确定。

## 实际结果更新：B 视频参考主实验（2026-11-21）

- **确实生成成功**：ComfyUI `/history/e694c9ea-858a-4688-be54-dbccaf5c0025` 成功且 `completed=true`；`SaveVideo` 为**节点 15**，源文件 `ComfyUI/output/WAR-105/S6/B_20261121_seed34001_00001_.mp4`，原始 SHA256 `f7697498275fceef6a1d55da55de378f8982d68c7c9856e806f68900c26190e9`。ffprobe 检测 1024×576 / H.264 / 141 帧 / 24 fps / 5.875s。租约 `lease_B_once` 已确认成功释放；真实历史及引用 sha 见 `h3_run_B/history.json`、`outcome.json`、`postprocess_receipt.json`。
- **首中尾初审（非用户验收）**：真实 H3 照片式两个人物、庭院竹篱/桥/石板路/粉色花木保留；有向前步行及轻跟拍趋势，低模外观没有直接复制。然而**两人身份前后顺序反转**：预设女主绿衣领先、男主蓝衣跟随；真实 H3 结果蓝衣男在前、绿衣女在后。不能给 Blocking/身份绑定 PASS。场景边缘仍见白色高斯缺失/天空区域，程度须用户审片判断。证据：`S6_H3_B_SaveVideo_filmstrip.jpg`、对应真实 MP4 及输入。
- **错误修正证据（不能隐瞒）**：首次 `postprocess_h3.py` 根据 `history.outputs` 的列表第一项提取视频，误选了来自节点 19 `LoadVideo` 的 **Blender 输入 MP4**，而不是 H3 节点 15 `SaveVideo` 输出。错误旧产物及回执未删除，备份 `h3_run_B/postprocess_receipt_pre_fix_INVALID.json`，不可用于 H3 评审；脚本修正为只接受节点 15，重新抽帧，正式真实 H3 媒体使用 `*_SaveVideo_output.mp4`、`*_SaveVideo_canvas.mp4`、`*_SaveVideo_filmstrip.jpg`，并在新 receipt 回读核验输出来源。之后 A/C 必须沿用修订脚本，避免把参考视频误当结果。
- **三组实际 GPU 生成已完成**，各自 `history` success、SaveVideo 节点 15 输出经 ffprobe、SHA 核验，租约均已释放；A/B/C 比较现仅有首中尾机器/助手初审，**仍待用户播放审阅**，不以单 seed 推断普遍规律。

## A 无视频基线实测更新（2026-11-21）

- ComfyUI 单次 `/history` success，输出来自 **SaveVideo 节点 15**、不是输入视频节点，真实文件和 SHA 见 `h3_run_A/outcome.json`、`postprocess_receipt.json`。141 帧/5.875s/1024×576；Hive 租约 `lease_A_once` 已释放，B/ A 没有 GPU 并发。
- 首中尾初步视觉对照（尚未用户验收）：A 的画面**男主在后（靠近摄像机）、绿衣女主在前（沿路更远）**，此处遵循了角色先后要求；但 H3 自行加入了传统木制门口/庭院入口，整体院子方向与原始清洁参考图不同，镜头对原机位的保持比 B 弱。B 则更贴合高斯参考里的石板路、花木、竹篱机位，同时产生人物先后角色反转。**C 已经生成并完成，强职责描述仍未纠正男前女后的交换**。单 seed、每组 1 次，不能归纳普遍因果。

## S6 A/B/C 阶段结果（2026-11-21：全部生成完成，待用户审片）

**机器侧验收：3/3 ComfyUI history success；3/3 SaveVideo 输出为 1024×576、24fps、141 帧、5.875 秒；3/3 独立 Hive gpu:0 租约已释放。** 执行顺序 B→A→C；B 运行约 265.2s，A 88.0s，C 253.5s。三套独立 Prompt、workflow、preflight、input SHA、history、outcome、postprocess_receipt 和 Hive receipt 均保存在本目录，原始 H3 MP4 保留在 I 盘。

| 分支 | H3 SaveVideo 原始 SHA256 | 首中尾初审（仍待用户实际观看） |
| --- | --- | --- |
| A 无视频 | 102e001184cc4e1fa1b003d527c51605b0d5503b790217e2ceb098dfa768cb5c | 女主在前、男主在后基本成立，但画面自行加入木门/入口，景别与场景漂移较大 |
| B 弱视频 | f7697498275fceef6a1d55da55de378f8982d68c7c9856e806f68900c26190e9 | 石板路/竹篱/桥/花木场景更接近 Blender，双人运动与跟拍趋势可见；男主在前、女主在后，身份绑定反转 |
| C 强职责 | f5166d63148e368baf1c76e8fedd4d9ff044c99eccb74a15a388f1961200b251 | 庭院空间仍较忠实，人物在画面中更小、摄像机更远；男前女后的绑定反转仍发生 |

**初步解释，不是因果定论**：B/C 可能更依赖 Blender 代理的视觉属性和空间排序，强化文本角色职责并未消除人物先后身份交换。A 在本样本中正确保持先后但更自由地改造庭院结构。三个版本只在一个场景、同一个 seed 各生成一次，不能宣称 H3 具有稳定硬镜头/骨骼控制能力，也不能断言代理颜色就是交换的原因；白色高斯边缘仍需用户全片审阅。

**Canvas 发布通过正式 API 并回读**：项目“无限画布 3”（coD6mFizSohl4Bl0sx_mm）新增 12 节点：3 张真实输入 Ref（两人+庭院）、Blender 正式 6s 预演、A/B/C 三条真实 H3 MP4、各自首中尾及说明，节点总数 **78→90**，没有覆盖 S4/S5；完整回执 publish_intent.json 和 publish_receipt.json。原始 H3 SaveVideo 文件保存 I 盘 WAR105-s6-h3-comparison-20261121/A、B、C 目录，官方原始 SHA 在各自 postprocess_receipt.json。

**后处理纠错保留**：首次提取 B 结果时误选了 ComfyUI history 的 LoadVideo（节点 19，原始 Blender 输入），而不是 SaveVideo（节点 15，真正 H3 输出）；旧错误回执保留为 h3_run_B/postprocess_receipt_pre_fix_INVALID.json。修正后的 A/B/C 资产严格检查 SaveVideo 节点 15 和输出路径；只有带 SaveVideo 名称的 MP4/filmstrip 才用于上述结论与画布发布。

**待用户审阅后的候选下一步**：可只补一条人物代理视觉身份消融（领先代理配女主绿色服装、跟随代理配男主蓝色服装，其他参数/seed/提示词冻结），观察角色先后是否恢复。此为待讨论方案，不直接修改 S5/S6 既有工程或生成新 H3。后续再挑一个许可明确的完整 Blender Mesh 场景，用相同流程对照 GS 与 Mesh。实验文档已保存 Eric，**没有核实异机备份，也没有擅自在当前 WAR-35 工作分支 Git commit**。

## 没有 Hindsight 时的续接方式

本地 `README.md` 是具体实验唯一权威正文，`docs/study/scene-asset-first-director-strategy-20261121.md` 是跨技术路线的设计决策；运行 JSON、原始视频、Blend、日志在 Eric/I 盘，Linear WAR-105 作为状态/路径索引；未来新对话读取 Issue、选需读取对应 Markdown 和 JSON 不依赖长聊天。所有生成产物及 SHA 以实际 history/文件为准。
