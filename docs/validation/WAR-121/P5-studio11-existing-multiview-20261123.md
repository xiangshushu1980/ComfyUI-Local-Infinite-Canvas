# WAR-121 · P5｜Studio11 已有镜头补采与家具可见性审核（2026-11-23）

## 本轮结论

**P5 低成本多视角验证已执行并保存，未增加第二把椅子/沙发的物理 Collider。** 用户目前不能查看远程桌面，因此全部采用 Eric DCR + 后台命令，通过本对话汇报；未要求用户打开 Blender。来自同一 Studio11 3DGS 的三个真实、已渲染摄影机路径：

- P2 45° Orbit：原 P4 使用的 7 帧；
- WAR-116 75° Orbit：复用原 141 帧 960×540 视频，本轮抽取 13 帧进行 YOLO11m-seg CPU 分割（模型加载和 13 帧分析约 **7.301s**），没有 GPU 渲染；
- WAR-105 StrongTruckDolly：复用已有 141 帧 PNG，CPU 在 Blender 5.3 从 `WAR105_Studio11_StrongTruckDolly_6s.blend` 回放正式摄影机并导出 141 帧世界位姿/视角，再对 13 帧进行同一 YOLO11m-seg CPU 检测（约 **8.443s**），无新渲染。

**核心判断**：餐椅 A 的 P4 位置和 75° Orbit 匹配仅差 **0.004m**；餐椅 B 的 P4/75° Orbit 地面接触点中心相差 **0.105m**，但在75° Orbit **10/13 帧被底部裁切**，跨相邻采样帧出现约 **0.541m** 接触点跳变，可能把两把相邻椅子合并；StrongTruckDolly 里最近一簇与 P4 B 相差 **0.327m**，9/13 帧裁切、相邻跳变约0.679m。不能将中心稳定性当作对象身份/真实尺寸准确。沙发在 75° 的4个候选帧全部边缘截断，在近推镜头的9个候选帧也全部截断，而且两组地面接触点附近没有可信500k Gaussian地面支持。**不应硬造第二把椅子和沙发的 Collider。**

## 研究方法、输入与限制

全程复用已存在 YOLO11m-seg 本地权重，原模型 SHA256 `cae284928de8047016bb8aa2b37197a1125e1a5eff05cc5b6af78f55e70aa179`。原 75° 视频和 StrongTruckDolly 全程 Blender 原路径已渲染，**本轮不申请 GPU，不调用 ComfyUI推理/生成，不安装模型**。统一 960×540、`imgsz=960`、CPU，按mask内 98 百分位靠下像素的中位 x 做 z≈0.012m 地面接触射线，沿同类点在世界平面距离<0.40m进行多视角候选聚类，再与 500k Gaussian z≈0m 地面点支持及分割掩膜回投投票校验。

重点限制：共享同一套3DGS、不是独立三维真值；YOLO底部掩膜可能被椅子遮挡/裁切、不是椅脚接触点；基于点距的传递聚类可**链式合并不同座椅**；对于所有目标必须核查裁切、相邻帧跳变、地面支持及同一对象的相机重投影，不得仅看帧数或置信度。

P5验收加严：除 >=4 帧、地面支持≥18、高斯回投点≥100、接触点 P90 波动≤0.30m外，要求裁切率≤1/3、相邻采样的地面接触点跳变<0.45m。由此75° Orbit中**餐椅 A 通过**，B虽然原P4式脚本标记了候选通过，但**加严后失败**；StrongTruckDolly的候选没有通过该完整准则。

## 三套视频交叉检查

| 类别 | P4 45° 地面 XY m | P5 75° 对应 XY m | 75° 差异 | P5 StrongDolly 对应差异 | 主要限制 |
|---|---:|---:|---:|---:|---|
| 餐椅 A | (1.435,-1.975) | (1.435,-1.979) | 0.004m | 0.223m | 75° 7/7无遮挡，严格检查通过；Strong视角多次裁切/接触漂移 |
| 餐椅 B | (1.221,-1.142) | (1.325,-1.157) | 0.105m | 0.327m | 75° 裁切10/13，最大相邻接触跳变0.541m，可能串线关联 |
| 沙发 | 约(2.944,-3.015) | 约(2.996,-3.012) | 0.052m | 0.287m | 75° 4/4、Strong 9/9 全被裁切，地面支持0 |
| 远处椅 | 约(-0.076,-3.138) | 约(-0.101,-3.088) | 0.056m | 0.075m | 位置相近，但地面支持0，无法恢复可信体积 |

这些数值是同类候选聚类的**近邻后验配对**，不代表已经证明同一对象身份；全量像素掩膜和世界坐标位于 P5 实验目录。检测类别原始文件还可包含 dining table，但正式 P5 75° 家具文件 `p5_orbit75_furniture_candidates.json` 已明确仅纳入 chair/couch；早期 `*_secondary.json` 保留实验快照，不用作正式家具统计。

## Blender 证据工程与回读

最终独立工程：

`I:/BlenderAssets/Incoming/WAR121-P5-20261123/WAR121_P5_Studio11_FurnitureVisibilityEvidence_NoNewColliders.blend`

SHA256 **2b37eae2b34c1f6fd86e16b2e0837826bb140e7eb08b0d146b7a46cc6bb6c75e**。原 P4 冻结工程 SHA256 **d68844ff2ebcd7e3c34e675871521fa2a46af1c647f8a5bafb032bf005af23a4**，回查未变。

在派生 P5 .blend 中增加 `WAR121_P5_VisibilityEvidence` Collection 与8个 **无Collider** 的额外视角对象证据 Empty（4组P4基准×两套P5视角），每个保存源ID、近邻位移、裁切比例、是否满足严格筛选、语义来源和未证状态；同时在P4三个不可信家具原根对象上添加P5评审元数据。对象隐藏供今后用户或 Agent 按需查看，不在无显示能力时打开桌面窗口。**没有激活第二把椅子/沙发Collider**。Blender 5.3重开独立断言通过：原5,000,000 Gaussian仍在、9个有效RigidBody完全保持、169帧及 `P3_Studio11_AutoCam_Baked` 保持。输出: `p5_evidence_blender_receipt.json`、`p5-blender-evidence.log`、`p5-blender-reopen.log`。

## 证据索引 / 复现

本地权威：`docs/validation/WAR-121/P5-studio11-existing-multiview-20261123.md`；代码在该目录 `p5_reuse_orbit75_cpu.py`、`p5_orbit75_contact_clean.py`、`p5_export_105_camera.py`、`p5_reuse_strong105_cpu.py`、`p5_strong105_contact_cluster.py`、`p5_crossview_evidence.py`、`p5_make_evidence_blender.py`。P5原始输出在 `I:/BlenderAssets/Incoming/WAR121-P5-20261123/`，要点文件：
- `p5_orbit75_yolo_instances.json`、`p5_orbit75_furniture_candidates.json`；
- `p5_strong_truckdolly_141_camera.json`、`p5_strong105_yolo_instances.json`、`p5_strong105_furniture_candidates.json`；
- `p5_three_view_evidence_decision.json`：候选跨视角对应、加严阈值、未通过原因；
- `p5_existing_studio11_video_contact_sheet.jpg`：已有3种视频路线的实际镜头覆盖；
- `p5_evidence_blender_receipt.json`：派生工程 Collider 数量和证据标记。

冻结输入不覆盖，早期失败/试验脚本和 secondary 输出作为原始证据保留。

## 结论与下一阶段

P5验证：**已有两种补充摄影机的现成视频仍不能让餐椅B和沙发达到完整3D Collider的证据门槛**。更多来自同一遮挡方位的高置信识别不会解决遮挡。下一阶段应该指定“对准对象、观察椅脚与沙发边缘的有效摄影机姿态”，先做目标可见性及 3DGS 覆盖预检查；在资源审批后如确有必要，再极少量新视角渲染（如1~3张而非重渲视频），然后进行真正按遮挡模型加权的跨视角实例关联和 Collider 评估。由于用户目前只有 Chat 可用，所有审核结果应直接以 Chat 数值与原始路径说明，不依赖用户在 Blender GUI 查看。

**WAR-121 仍 In Progress**。P5“已有视角是否能补足其余家具”已得到有依据的负结果，不把不完整识别报告成成功。
