# WAR-126 · R2f｜人工稀疏像素验证 + B_pull/C_pan + 结构冲突（2026-11-23）

## 阶段结论 / 范围

**R2f 限定 PASS（B/C新增2D推理、人工稀疏区真值、CPU结构冲突、原版segment-3gs多视角回投）；完整像素级精度、真实3D身份和更大平移视差仍未验收。** 绝不将高分SAM2当语义证书；正式 SceneMap objects/rooms/floors/portals/colliders 仍然不得生成。未修改生产环境。

## 1. 冻结材料、模型与运行

- 接续 R2e 的 Meta SAM2.1 Tiny 固定权重 SHA 7402e0d864fa82708a20fbd15bc84245c2f26dff0eb43a4b5b93452deb34be69 与现有 Florence-2 base-ft；本轮无额外下载或改 ComfyUI 正式venv。
- 输入仅 WAR-105 S4 已有 B_pull、C_pan preflight frame 1/72/144，各960x540，合计6帧。对四词 stone lantern/bamboo fence/traditional tiled roof/small stone bridge 做24次Florence文本定位，接官方SAM2.1 Tiny。共35个框→35个真实模型Mask，B_pull三帧18、C_pan三帧17；分类石灯笼12、篱笆9、屋檐8、石桥6。所有原始PNG与相机轨迹保留不动。
- B/C Florence GPU 24组生成约6.244秒（模型加载等进程时间口径不同），全流程Hive GPU wrapper约14.49秒；原有ComfyUI队列空，租约实际领取，结束 rc0、租约释放；事后 occupancy 空。原始输出 r2f-bc-gpu-full.log 与 r2f-bc-florence-grounding.json / r2f-bc-sam2-masks.json；脚本 r2f_bc_florence_sam2_gpu.py、r2f_hive_bc_runner.sh，避免覆盖R2e记录。

## 2. 真正由人眼查看原图选择、未查看模型结果来画的稀疏像素标签

- 人工在原始 RGB 可见画面上，为 B_pull f1 / C_pan f144 两帧×4类各手画正例/负例的高把握多边形区域，共8个类别-帧样本。各 polygon 按原960×540像素坐标 rasterize，区域之外全部标 UNKNOWN，不以模型Mask描边或作伪GT。原手选坐标与源图SHA见 r2f-sparse-manual-pixel-gt.json；自动复核脚本 r2f_sparse_manual_gt.py 及每候选诊断 r2f-sparse-pixel-region-qa.json。
- **此为有限人工审阅的“稀疏确定像素GT”，不是完整逐像素实例Mask GT。** Precision/Recall/IoU的分母仅为有人工正/负标签像素；不能外推到全部图像、边缘像素、总体mIoU，也不能用来认证3D投影。
- B_pull f1 的篱笆 b00 区域IoU 0.982；中心石灯笼 b00 0.970；石桥 b00 0.274（人工标示桥面正区与水面负区，桥身/水区有误覆盖）；屋檐 b00 0.001、b01 0.006（**高分错误语义**，负区落在篱笆区域）。其他石灯笼 b01/b02 对中心人工正区为0：属于不同实例候选，不能把0解读为其各自假Mask。
- C_pan f144 的篱笆 b00 0.972、中心石灯笼 b00 0.989、石桥 b00 1.0、屋檐 b00/b01 都是1.0 **仅针对极有限高置信内外采样区**；重叠预测在这些采样区相同不能证明两个屋檐框都是正确实例。
- 这些人工区域由ChatGPT对原图目视后手动给定；没有第二名标注者复核，也没有对多边形描绘误差量化。**不足以宣称全分割精度验证完成**，下一轮应做逐像素完整轮廓双人交叉审阅、边缘/遮挡困难区分层评价。

## 3. 篱笆大型结构碎片与错类过滤

- 纯CPU结构诊断 r2f_structure_semantic_qa.py / r2f-structure-semantic-qa.json；35张Mask连通区域（只统计≥25或≥100像素），这不是3D独立物体数。
- B_pull f144 篱笆 b00 有≥100像素连通片8个，最大片仅占该Mask 45.67%；C_pan f72 篱笆 b01有7片，最大片47.55%；这反映遮挡/断裂候选，**不得转换成8条、7条独立篱笆**。
- 同一帧 roof-vs-fence 11对Mask做重合诊断，2对高度类别冲突，均发生 B_pull f1：屋檐 b01 和篱笆 b00 的较小Mask覆盖比例0.9918，屋檐自评 0.848；屋檐 b00 与篱笆 b00 覆盖0.9391，自评0.617。与人工稀疏GT一致指向 roof 错选 fence。其他帧没超阈不代表无误语义。
- **建议的非破坏性策略（未实现合并）**：语义候选先做 (i) 每帧互斥类别mask重叠冲突、(ii) 自检原图像局部类别证据、(iii) 根据相机与可见高斯的3D连通/共面拓扑、(iv) 多视角可解释遮挡验证；对疑似长篱笆允许保留多可见片段挂同一结构父候选但不强制融合、无可靠跨度则 abstain。屋檐若与篱笆显著重叠，标冲突/拒绝认证而不是优先按SAM自评分。
- 大型结构不能简单使用小物体的XY≤0.45 BU全链阈值，应该建立父结构/局部可见patch二层契约，且任何真实几何/方位/通道仍未证。

## 4. B/C 原版 segment-3gs 真实回投与镜头基线审查

- B_pull/C_pan 6帧35个真SAM2 Mask已完成上游PlayCanvas SplatGrid.fromSplatEntity 与 liftMask CPU回投：旧庭院180185抽样高斯，四档0.20/0.40/0.80/1.60 BU；固定R1d类隔离、同帧互斥与全链关联阈值，无调参。证据见 r2f-bc-lift-input.json、r2f_bc_multiview_lift.ts、r2f-bc-lift-results.json、r2f-bc-lift.log、r2f_bc_3d_identity_qa.py、r2f-bc-3d-identity-qa.json 及 log。原始indices在 /tmp/war126-r2f-bc-lifts，属可重算临时产物。
- 四档候选组数17/16/13/12，跨镜头B/C组5/6/7/7；小桥每档6/6一组；石灯笼每档6/5/1（第三个单帧候选未证身份）；篱笆0.40BU碎成8个候选组。聚类一致不等于独立3D身份准确率。
- **实查相机轨迹：A_push/B_pull从1至144帧位置位移均0.8674 BU（方向相反），D_truck 0.7440 BU，C_pan位置全程恒定（纯旋转）。** 因此B_pull并非已证比A_push更大平移基线，C_pan不提供新平移视差；可检视反向镜头/视野及遮挡候选，但“更大视差+遮挡后重现”的严格验收仍未完成。
- 屋檐/篱笆高像素重合应拒绝认证；篱笆大结构不允许仅调大深度带强并；所有对象中心/尺度/Collider/Room/Portal仍未经真实几何验证。
- 下一轮先算跨路径特定对象有效视线夹角、遮挡消失/重现与跨路径3D身份盲评；必要时利用现有素材寻找确实增加平移基线的轨迹，而不根据镜头名称假定视差。

## 5. 复现与边界

1. 有合法Hive租约时运行 bash docs/validation/WAR-126/r2f_hive_bc_runner.sh full（再次执行会覆盖R2f本轮同名结果；原R2e绝不覆盖）。
2. python3 docs/validation/WAR-126/r2f_sparse_manual_gt.py
3. /home/sean/projects/ComfyUI/venv/bin/python docs/validation/WAR-126/r2f_structure_semantic_qa.py
4. 在 /tmp/war126-segment-3gs 下通过 esbuild 编译 r2f_bc_multiview_lift.ts 为 ESM、node执行；再用现有ComfyUI Python运行 r2f_bc_3d_identity_qa.py。
5. 原始r2f-bc-gpu-full.log、r2f-sparse-manual-qa.log、r2f-structure-qa.log；原始GT JSON、多候选评分JSON和结构冲突JSON均为本轮证据，改进实验另用新文件名，不覆盖。
6. 无重新推理、无重渲染、不修改源ScenePLY/Blend/生产服务，不认定任何 Room/Floor/Portal/Collider/导航通过。当前工作树存在其它未提交工作，本轮不提交Git，不宣称异机备份。

**R2f当前状态：稀疏人工区域真值、B/C新2D Mask与B/C真实3DGS回投 PASS；完整Mask GT、独立3D身份真值、真正更大平移视差/遮挡再出现、结构层级SceneMap仍 NOT READY。**
