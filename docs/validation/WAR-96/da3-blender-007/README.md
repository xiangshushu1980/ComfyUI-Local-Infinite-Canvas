# WAR-96 · 007｜方案 X：X2 → DA3 Base → Blender 共享审阅场景

日期：2026-11-19。机器：Eric，项目：`/home/sean/projects/canvas-lab`。状态：**DA3 单视真实执行 PASS；真实 GLB 导入 Blender PASS；可见大平面关系有限 PASS；单图完整共享米制布局/反打可靠性 NOT PASS；Canvas 媒体已发表，Markdown 主节点兼容阻塞；WAR-96 保持 In Progress**。

本轮不重做 001–006 / A1 / B0/B1 / X1，不修改生产代码/现有 Skill，不运行 H3，不产生新 Qwen 图，不修改其他画布节点。真实图片由 006/X2 沿用；冻结结构化布局由 X1 融合版提供独立**脚本假设**，而非把该布局冒充 DA3 预测结果。

## 1. 冻结输入、模型与运行条件

- 原始 X2 图：`../controlled-x2/native_run_01/output-00.png`，1024×576，SHA-256 `f1d7904f099b0d711d27d8c8566f04a61841a8e3bec07921c37e29087267e5f5`。
- 对照布局：`../consistency-x1/run3_cpu_fused_r2/reference-layout.json`，X 东、Y 北、Z 上；房间/家具米数来自 Agent 剧本融合假设。其 JSON 的原图 SHA 是 X1/A1，不是本轮 X2；只用于独立对照白模，不是从 X2 或 DA3 实测恢复的比例。
- 现成权重：`/home/sean/projects/models/comfy/geometry_estimation/depth_anything_3_base.safetensors`，541,524,124 bytes，SHA-256 `418c0d2ea857e2d1215fa51baa46833f499a62eb2400ec63d337aa20d326414f`。
- ComfyUI 0.44、DA3 Base fp16，单图 mono、504px upper-bound resize。模型节点：LoadDA3Model→DA3Inference→DA3Render(depth v2_style / confidence)→DA3GeometryToMesh(decimation 2、discontinuity 0.04、confidence 0.1、texture true)→SaveGLB。此模式**不输出已校准相机或真实米制**。
- 预检 `hive-resource inspect --for comfyui --json` 返回 eligible，ComfyUI 队列空、Hive occupancy 空，4090 使用显存约 446MiB。旧 X1 的 15GiB 主动门槛不是 DA3 实测硬需求。
- 真租约 `gpu:0`，owner `canvas-lab-chatgpt-dcr-WAR96-007`；执行前获得真实 lease、期间 heartbeat，结束后确认 ComfyUI history success 且队列空，release 回查 `leaseAbsentAfterRelease=true`。不伪造 Codex/Pi 会话 ID。

## 2. DA3 真实单次执行

- 独立实验脚本：`scripts/run_da3_x2_once.py`。源自既有 X1 单次执行脚本，复用原生 ComfyUI API 与真实 Hive DCR 租约，保存 `native_run_01/{preflight,upload,workflow,submission_intent,submission,history,result}.json` 及证据。只提交 **一次** `POST /prompt`。
- Prompt ID：`cbf4161f-b2d1-4c7e-a31b-f28b70786422`；history `completed=true,status_str=success`。DA3 推理加导出实际任务约 22s（客户端过程值，不是跨系统基准）。
- 深度：`native_run_01/depth.png`，67,314 bytes，SHA `b91758eb26df1ac766fd92c38684f4eac4c2f40b691adc9e36dea1d556469851`；这是**归一化显示灰度**，不代表米制 Z。
- 置信：`native_run_01/confidence.png`，175,238 bytes，SHA `f510dc7195b85d4d53c1181d1c48fe957b582c49a9eaf80f5f10fdfce50d4a92`；相对诊断值，不是校准成功概率。
- 纹理可见面：`native_run_01/surface.glb`，6,912,200 bytes，SHA `455eb9d5dda43a1940791f42c0dfacf89da1f8942c3b56477cea9b7838ec272e`。GLB JSON 有一个 mesh、一份可见表面、无 camera manifest。直接解包得到 142,802 顶点、281,980 三角形；Blender 导入后计数可能因 glTF 边界/重复顶点处理略有变化。

## 3. 可见几何核查（非完整房间真值）

由 `scripts/analyze_da3_uv.py` 在 X2 原图上标定手工矩形 ROI，按 GLB `TEXCOORD_0` 对应源图像素，从三维顶点稳健拟合可见局部平面。证据：`roi-glb-analysis.json`，SHA `75983dffafa0c20dd12384dfdf6f1d3031105bbad00a5d01899094143012249b`。

| 结构平面 | GLB 无符号法线夹角 | 本案判断 |
| --- | ---: | --- |
| 地面／北墙 | 86.64° | 近垂直，有限 PASS |
| 地面／东墙 | 89.74° | 近垂直，有限 PASS |
| 北墙／东墙 | 88.42° | 近垂直，有限 PASS |
| 桌面／地面 | 4.17° | 近平行，有限 PASS |
| 两块地面 ROI | 0.12° | 同平面方向一致，有限 PASS |

ROI 像素的混合材质、深度边缘和单图尺度没有独立认证；以上数值仅支持**可见大平面方向的近正交关系**。桌上纸叠、蓝夹、钥匙 K 的 ROI 各有 GLB 顶点，但 `key_K` 不是独立语义 mesh、钥匙实体数和桌面隐藏面没有由 DA3 证明；东墙门板 ROI 可见不能证明真实门洞拓扑与背面。模型表面随视角变化会显露拉伸、裂纹、缺面。

`scripts/compare_anchor_geometry.py` 对三件桌面道具拟合了 *X1 假设尺规* 下的示意尺度与平移，生成 `provisional-anchor-comparison.json`（SHA `d64c30a5e8b0abde050013a50a929588df73fe27096c61db3515c5765e2ec5b6`）：道具拟合残差较小，但东门在 Y 上和 X1 假设差约 0.91 **假设米**，并不是真实世界或模型定量误差。缺真实相机标定、尺度锚与可见门洞几何，故**不通过**可用于精确场景摆位的空间一致性验收。

## 4. Blender MCP 接收、隔离参考与多视角

沿用现有 Blender MCP 隔离池、Blender 5.2.3，使用一次性 `scripts/build_blender_via_mcp*.py` 和 `scripts/mcp_run_007*.py`，CPU Workbench 渲染；**没有修改用户前台 .blend 或 Blender/MCP 源码**。同一研究 `.blend` 包含两个显式分离的集合：

1. `007_DA3_X2_visible_surface_reference`：直接导入原始 GLB，按可见地面和东墙法线作**仅供观察**的坐标规范化及绘制缩放；米制比例、相机投影、与白模配准都未认证。该集合非完整生产资产。
2. `007_X1_frozen_heuristic_graybox`：将已冻结 X1 JSON 编为 **19 个可编辑程序化对象**，北桌/东门/纸叠/蓝夹/唯一钥匙 K。其北/东方向和书桌道具是**脚本规则赋予**，不是从 DA3 预测。AABB 道具与桌面支撑差均 0、唯一 K 计数 1，但没有完整碰撞、门洞 true mesh、地面路径检查。

保存失败/修订而不覆盖：
- `blender_run_01`：导入/保存成功，GLB 反打/正面预览近空白；原因是把 glTF/Blender 轴变换叠加错了。
- `blender_run_02`：第一次独立 MCP 会话初始化 180s 超时；重试成功，但 GLB 相机仍见空白，保留两轮 .blend、截图、日志。
- `blender_run_03`：修正导入后的本地顶点坐标轴后，Blender MCP 导入、保存及 6 视输出**实际成功**；`blender_scene_007.blend` SHA `c4e0ce3c03d8bc3b58d2f31a43e9103df974f2fa6f2ce4b2eb932ce388fa3ae6`；`comparison-contact-sheet.png` SHA `4012a181d301fd5c93bb7a3e6d6c594eb1cfb31d5b0926fcaccaa86fd4b5c85b`。主视、反打、俯视均来自各自**固定数据集**的同一 `.blend`；但不能互相冒充同一物理空间的图像重投影。

第三版结果目视：GLB 正面能分辨北墙桌、椅子、柜和东墙区域；GLB 反面/顶面出现折面、锯齿与可见片单侧外壳的局限；X1 白模同场景三视显示北桌、东门、纸/蓝夹/K，但就是编译器假设的结果。没有开展精确源图重投影误差、Blender 原生 Z/整数 Object ID、DA3/Blender 自动身份匹配与任意隐藏视角真值检查。Blender MCP 会话清理曾出现 PowerShell SIGTERM warning，不能称生命周期全绿。

## 5. Canvas 007 发表及编号连续性

真实画布 Project `BjDW-xgNb_3E5WpH1QZj3`（原 WAR-37/42/96 共用）；已按正式 Canvas Agent 工具**只追加 6 张有证据链的图片**：真实 DA3 depth/confidence，Blender 灰盒主视/俯视、六图拼图、DA3 GLB 俯视。发表前 47、发表后 53 节点，全部原节点和连接逐一校验不变；元数据含 `experimentSequenceNo=7`、`experimentKey=WAR-96-X3-DA3-BLENDER`、`formalApproval=false` 和源媒体 SHA。发表凭据 `canvas-007-before-submit.json`、`canvas-publication-007.json`，后者 SHA `5c44a14e857a95ead6aa4f0aa73ae5d9376b39d72024793ea36e9ebed3a63896`。浏览器独立像素重读**未做**。

**Markdown 主节点明确阻塞**：目前正式 Canvas Agent `nodeTypeSchema` 不允许 `markdown:doc`；仅用户浏览器能手动创建。依用户约束**不额外创建标题或编号 TXT**，007 的固定 ID 先保留在图片标题、metadata 和本报告，未虚报 Markdown 主节点已创建。本轮为满足实验连续编号，把 007 在 `../canvas-index/experiment-number-registry-v2.json` 注册后下一个号应为 **008**。后续需要在浏览器手动创建主 Markdown，或另行授权正式插件节点兼容能力；该阻塞不影响 DA3/Blender 结果。

## 6. 最终评估与下一步

| 子目标 | 结果 |
| --- | --- |
| 4090 可运行 DA3 Base 单图 | **PASS**，单次推理，Hive 租约终态释放 |
| X2 真正深度/置信/2.5D GLB | **PASS**，全链 SHA、history 保存 |
| 北墙/东墙/地板/桌面的**可见**法线关系 | **有限 PASS**，近正交与平行 |
| Blender MCP 导入 GLB 并保存独立场景、双数据集合六视预览 | **PASS**（run3），失败版本保留 |
| 灰盒北墙桌／东门／纸／蓝夹／唯一 K | **脚本约束的有限 PASS**，不是 DA3 自主恢复 |
| DA3 自动恢复可信比例、唯一 K 身份、东门实际洞、隐藏面及真反打 | **FAIL / UNKNOWN**，不满足完整一致性标准 |
| 同一物理米制场景的 DA3↔白模精确配准、真实 Blender Z/ID | **未验证** |
| 画布 007 媒体发表、保留老节点 | **PASS** |
| 007 自动创建主 Markdown 节点 | **BLOCKED**（正式 Agent API 缺类型） |

建议**不将单图 DA3 的 GLB 直接用作 Blender 房间几何真值**。保留方案 X 的正向部分：用 DA3 真实深度/平面法线与 ROI 作为可见空间建议和错误报警，把房间拓扑、东门与 K 的身份、尺度/支撑关系继续交给已有 Scene Proposal / Blender compiler，人工审阅差异。若下一轮继续自动配准，应先定义至少一个真实长度锚与相机匹配的可见点，并在第二视角独立确认；否则不要以单图再生反打声称一致性通过。该研究不涉及角色、动作或 H3。

**证据和备份范围**：Eric 本地研究 Markdown、JSON、工作流脚本及媒体原文件为权威；大型 PNG/GLB/.blend 与日志保留本机并预期排除 Git。Git commit / remote push /异机备份按最终核验记录，不能把本机保存当成异机容灾。