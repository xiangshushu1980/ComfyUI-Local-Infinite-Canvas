# WAR-105 | S6-C3 Head + Facing 极简代理 H3 验证

执行机器 Eric，2026-11-21。C3 独立资料和 I 盘工程不覆盖 S5、S6、C2 冻结资产。C3 有效决策源于 C2 文档「下一阶段 C3」及用户直接授权。

## 执行边界

保持 P0→P5 原有路线、B 中速 0.20 BU/s、36mm 后方 Camera 的全部动作关键帧，保留三张 H3 Ref（女主绿开衫、男主蓝外套、原庭院无人场景），seed 34001、8 steps、INT8 Ref2VA、Qwen3-VL、Turbo 8-step、res_multistep/simple、1024×576、24fps、141f，无 Guide 与首末帧条件。H3 Video 1 唯一替换为 C3 极简代理，Prompt 改为强调轨迹尽量一致与自然连续真人步态、后半段不停顿。不额外抽卡。

## Blender 真正执行

由冻结 S6 正式工程 `I:\BlenderAssets\Incoming\WAR105-s6-formal-h3-handoff-20261121\WAR105_S6_dual_walk_B_6s_FORMAL.blend` 独立创建 C3。
- 脚本 `c3_proxy_blender.py` 在 Eric docs 当前目录，使用 Blender 5.3.0 Windows 原生高斯渲染，预检帧 1/72/141 PASS。
- 每人删除原 6 个灰色人形网格，改用头部位置球 + 面向三角楔形各 1 件，同一中性灰材质，无躯干/手脚/肢体动作。
- 女主 1.62m 视觉全身高度锚点 0.729 BU，头部球中心 0.68526 BU；男主 1.76m 锚点 0.792 BU，头部中心 0.74448 BU。球体直径仅是视觉符号，不代表真实头身比例或人的实体尺寸。
- 0.45 BU/m 为既有视觉估计，不是测量米制（NOT METRIC_CONFIRMED）。
- 相机、女主 Root、男主 Root 在帧 1/72/141/144 共 12 处世界坐标与冻结 S6 逐点对比，均小于 0.00015 BU，PASS；原有路线和动画未修复。
- 正式渲染 144/144 PNG，960×540、24fps，耗时约 37.6s（含 Blender 进程和场景加载）。
- I 盘工程 `I:\BlenderAssets\Incoming\WAR105-s6-c3-head-facing-20261121\WAR105_S6_C3_head_facing_1p62_1p76_6s.blend`，相同目录 frames/ 共 144 PNG；独立新进程重开审计 1 个高斯 PointCloud，两个 Actor Root 各 2 个 Mesh，144f PASS。
- 完整 144 帧视频同 I 盘；141 帧裁切 Video 1 在 `/home/sean/projects/ComfyUI/input/WAR105_S6_C3_video1_head_facing_141f_24fps.mp4`。
- 完整预演 SHA256 `5f028c8da6745eaf087f0168915a0567c5d3877e8768cc63dda0e668694d8ace`，H3 参考视频 SHA256 `87e9316c8cd81ee179fdeb39f36f7bffc2b575d5ed004fbf14d0340cb4a5f1ae`。

## H3 输入冻结与实际提交

- `h3_run_C3/preflight.json` 保存三张原始 Ref SHA、Video 1 SHA、模型与所有参数；`input_manifest.json` 保存 Blender 完整与 141f 视频核对。C2→C3 workflow diff 仅三个字段：节点 5 prompt，节点 19 LoadVideo file，节点 15 SaveVideo filename_prefix。
- Prompt SHA256 `8c9a48d4bcb29da05b375b6adb67f5461935bb86b78d0d0ce94f60ef7b769bcd`；Workflow SHA256 `781796ac4b5897a55b245a6be873dc01d1eb9c4cd391e0ba695b2c09e04666b4`。
- Hive check eligible、ComfyUI queue 0/0 后取得 gpu:0 真实租约，lease ID `42361cb1-84b2-43d3-ba3f-412c19988caa`；只提交一次 H3，prompt ID `920704d6-7749-499e-9fe5-5a9e15ac0c3c`。
- runner 为 `run_h3_once.py`；以 ComfyUI /history 和 SaveVideo 节点 15 为真实输出判据，90 秒左右心跳；任务与资源释放的终态以 `h3_run_C3/outcome.json`、`history.json`、`lease_C3_once/` 及 runner.log 为准。

## C2 / C3 视觉验收

执行机器输出/编码成功，不等于视觉或导演验收通过。优先以各自完整 H3 视频与 Blender 原路线对比，并辅以 12 时点抽帧，重点看 0–2s / 2–4s / 4–5.875s 双人前后、路线相对偏差、运动连续性、松弛自然步态、脚底接触、后半段冻结和穿帮、场景/摄像机一致性。C3 改代理几何及 Prompt 两项，**不是单变量严格消融**；弱视频参考可能无法约束路径。本章结果在 H3 完成及用户审片后续补录。


## C3 真实 H3 与资源/画布结果（已完成）

- ComfyUI prompt ID: `920704d6-7749-499e-9fe5-5a9e15ac0c3c`；/history status=success/completed=true；严格只选 SaveVideo 节点 **15**。节点 19 是输入代理，不是生成视频。
- 真实 H3 文件 `/home/sean/projects/ComfyUI/output/WAR-105/S6-C3/C3_head_facing_1p62_1p76_seed34001_00001_.mp4`，源 SHA256 `daace7756f2d80a922b9c0c3414327b72ec4799a2159eef1d5ac3247d09b32f4`。
- ffprobe 核实 1024×576，H264，24fps，141 帧，5.875s，实际单次 H3 执行 269.3 秒；I 盘归档 `H3_results/C3/` 真实 MP4 的 SHA 一致。
- Hive 真租约 `lease_C3_once/hive-dcr-lease.json` 已在队列空闲后释放；没有重试和多次抽卡。原 ComfyUI 服务没有重启。
- 原 Canvas project `coD6mFizSohl4Bl0sx_mm`（无限画布 3）发布新 8 节点：C2 H3 对照、C3 Blender、C3 H3、各自图、实验说明、审阅清单；正式 API 回读 **98→106 节点 PASS**，历史视频节点保留。权威回执 `canvas_receipt.json`、`canvas_intent.json`、`finalize.log`。
- 真实 SaveVideo 12 时点（0.12、0.56、1.04、1.52、2.00、2.48、2.96、3.44、3.92、4.40、4.88、5.50 秒）抽帧 `C2_12frame_temporal.jpg` 和 `C3_12frame_temporal.jpg`，与原始 SHA 的对应记录 `temporal_qc_receipt.json`，仅作视觉辅助，不是逐帧运动追踪测量。

## 初步 C2 → C3 观察（助手审阅 12 帧，不代替完整审片）

| 验收项 | C2 | C3 | C3 初判 |
| --- | --- | --- | --- |
| 移动持续性 | 中后段两人接近/重叠且持续移动不明确 | 后段至 5.50s 两人图像位置与姿态仍变化，男主末段明显向画面右侧转向 | 有改善迹象；仅靠稀疏帧不能证明每帧持续走或脚底接触 |
| 女前男后 | 前段有女前男后，约 2.5s 后男主遮挡/重叠 | 从首段起两人几乎并排，男主在画面左、女主在右，末段转向分离 | **未通过**，无法证实原先的前后距离 |
| 路线严格遵循 | 用户确认与 Blender 路线差得很大 | C3 轨迹表现与 Blender 仍不一致，方向和站位显著不同 | **未通过**，未做数值轨迹误差指标 |
| 动作自然 | 旧 C2 的动作/重叠仍有风险 | C3 站位较开放，末段出现腿部步姿变化，显著减少 C2 后段重叠遮挡 | 有改善迹象，仍需完整连续视频判断 |
| 身份 Ref | C2 绿色卷发女性、蓝外套男性整体较接近 | C3 女子头部出现白色帽状结构及三角形标记，疑似参考标记泄漏/错误生成 | **退步，未通过** |
| 场景 Ref | C2 庭院基本保持，无额外明显门框 | C3 首段出现突出黑色门框/入口构图，白色三角形也出现在头部旁 | **退步，未通过** |
| 后段穿帮 | C2 两人靠拢/遮挡，后段不稳定 | C3 无 C2 同样严重的身体重叠，但头部异常标记、末段路径偏离仍在 | 部分改善但未通过 |

**解释边界**：白帽/白三角是否由 Blender 的简化方向标记直接诱发，凭单条 C3 只能提出假设，不能判因果；A/C2/C3 亦非单因素消融。C3 的动静态差异很大，H3 弱 Video 1 并没有自动强制执行 P0→P5 路径。不能因为模型任务 success、后段有移动就宣称 Blocking、自然步态、身份或场景已通过。

## 阶段判断与建议

**技术执行已完成，导演验收未通过**：C3 在“后段仍在移动”的观察上有进步，但出现明显新门框、白色帽/三角标记和不正确前后走位。建议用户在原 Canvas 观看 C2/C3 完整视频后决定是否进一步实验。后续候选是：A）保持弱路径路线，移除方向三角和头部标记的视频视觉干扰，改用不易被解释成人脸/头饰的纯轨迹图；B）转而采用更可靠的几何/姿态/首末帧或分段驱动，不把 Ref2VA 视频弱条件当成强约束。此轮**不自动追加 H3**，不修 P0→P5、也不扩大研究任务范围。
