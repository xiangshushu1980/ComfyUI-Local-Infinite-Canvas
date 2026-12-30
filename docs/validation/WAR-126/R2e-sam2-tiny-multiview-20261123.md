# WAR-126 · R2e｜SAM2.1 Tiny 无人工锚点多视角分割与 3DGS 关联（2026-11-23）

## 1. 阶段验收结论

**R2e 的隔离部署、GPU 真实 SAM2.1 Mask 生成、原版 segment-3gs 回投、相同输入的 GrabCut A/B 对照均已实际完成。** 本轮在原有 Florence-2 GPU文字定位框后，只替换前端精细分割为官方 SAM2.1 Tiny，不使用 WAR-105 S3 旧人工锚点、前景点、旧种子或对象 ID。8 帧、44 个 bbox 全部由 SAM2 正式生成二值 Mask；模型不保证像素真值，44/44 非空不等于44/44真实正确。

关键进展：R2d GrabCut将其中一个石灯笼拆为6+2视角两组，R2e SAM2在0.20/0.40/0.80/1.60 BU四档关联中都将其恢复为**8/8 一组**；另一座石灯笼也是8/8，石桥维持8/8。第三个单帧石灯笼候选仍未证实。模型Mask对可见物体的边缘通常更贴合，但长篱笆的3D分组反而更多、多个大屋檐框出现高模型分数但选错后方篱笆的失败案例。因此仅为候选对象研究，正式 objects/rooms/floors/portals/colliders 仍空，不允许导航、不能宣称完整语义地图已完成。

## 2. 部署版本与资源边界

- Eric 专用隔离目录：/home/sean/.cache/war126-sam2/ 。官方源码 https://github.com/facebookresearch/sam2 ，Git SHA 2b90b9f5ceec907a1c18123530e92e794ad901a4 ，官方 LICENSE Apache-2.0。
- 官方 SAM2.1 Tiny 权重： https://dl.fbaipublicfiles.com/segment_anything_2/092824/sam2.1_hiera_tiny.pt ，大小156008466 bytes，文件位置 .../weights/sam2.1_hiera_tiny.pt，SHA256 7402e0d864fa82708a20fbd15bc84245c2f26dff0eb43a4b5b93452deb34be69。
- 运行使用现有 ComfyUI venv Python3.13、Torch 2.13.0+cu130、torchvision 0.28.0+cu130；新增依赖只用 pip --target 安装到隔离目录 deps：hydra-core 1.3.2、iopath 0.1.10、portalocker 3.2.0，通过 PYTHONPATH 引用源码/依赖，不修改共享 ComfyUI venv、不启动SAM2服务、不修改源文件。
- GPU 仍通过 hive-resource 正式领取 gpu:0 租约、检测 ComfyUI 队列为空、再启动独立进程，Shell trap 自动释放；首次构建因隔离缺 iopath 失败，租约正常释放；安装隔离依赖后冒烟和正式运行通过，最终再次检查 Hive occupancy = empty。
- 模型测试开始前原 ComfyUI 常驻占用约3GB显存；没有清理/重启/干预ComfyUI。GPU新增PyTorch Tensor allocated峰值 596.84 MiB，reserved 836MiB，这不是总进程显存。原庭院/Studio11 PLY、WAR-105图片/相机、Canvas Lab服务和活跃画布未修改。

## 3. 真实 SAM2 2D 分割与 GrabCut 的同BBox比较

8帧来自既有 WAR-105 S4 A_push/D_truck 的 frame 1/48/96/144，960×540；提示类别 stone lantern、small stone bridge、bamboo fence、traditional tiled roof，共44个 Florence 旧框。SAM2ImagePredictor 每帧 set_image 一次、每BBox以 multimask_output=False 调用 predict；未输入人工锚点。

正式运行：44/44真实模型Mask非空且通过仅供实验的面积/模型自评分初筛，模型加载+全部推理+输出整个脚本3.283秒，加载约1.113秒；单帧3框冒烟2.279秒。SAM2自估 predictedIoU 仅是模型内部质量提示，不是人工真值像素IoU。

R2d GrabCut在44同一BBox里只有43个通过面积初筛，因此另外单独使用这43个完全一致的 observation ID 比较，避免44/43不公平。

| 类别 | BBox数 | SAM2相对GrabCut前景像素中位差异 | 两自动Mask的中位像素IoU |
| --- | ---: | --- | ---: |
| bamboo fence | 10 | SAM2 41467；GrabCut 73519 | 0.4827 |
| small stone bridge | 8 | SAM2 9043；GrabCut 13425 | 0.6402 |
| stone lantern | 17 | SAM2 1317；GrabCut 637 | 0.5242 |
| traditional tiled roof | 9 | SAM2 16564；GrabCut 20456 | 0.7890 |

这些IoU只是两种自动掩码的一致程度，**不是真实像素分割准确率**。8帧彩色叠图已经视觉审核：石灯笼和小桥主体边缘更清晰，桥洞部分更干净；篱笆更贴可见面但长结构易碎片化；A_push frame144的屋顶巨框使SAM2高分误选后方整片篱笆，证明SAM2模型自评分不能代替“语义正确”检查。对应图像：r2e-sam2-bridge-lantern-overlay-8views.jpg 和 r2e-sam2-fence-roof-overlay-8views.jpg。

## 4. 真实高斯回投与分组

原版 segment-3gs 的 SplatGrid.fromSplatEntity 和 liftMask 均真正执行。源旧庭院PLY含1801850 Gaussian，每10点采样1点为180185；沿用冻结相机内外参及各Mask，四个depthBand为0.20/0.40/0.80/1.60 **BU（未校准为米）**。SAM2全部44 Mask×4band CPU回投约1092.466ms，Grid创建18.385ms；无需为该小步骤使用GPU。Mask在lift API的score=1.0是兼容占位，真实模型estimated-IoU另存，不能假装是1.0置信度。

复用R1d旧分组算法，XY距离上限0.45BU、交集较小集合覆盖率至少0.55、完全链、类硬隔离、同shot:frame互斥。**所有超参保持未调优**，不同场景/米制不能直接套用。

| Band（BU） | SAM2 44 Mask：候选组 / 多视角组 | SAM2共同43 Mask组 | GrabCut共同43 Mask组 | SAM2石灯笼各组视角数 |
| ---: | --- | ---: | ---: | --- |
| 0.20 | 15 / 7 | 14 | 14 | 8，8，1 |
| 0.40 | 15 / 5 | 14 | 12 | 8，8，1 |
| 0.80 | 14 / 6 | 13 | 11 | 8，8，1 |
| 1.60 | 12 / 6 | 11 | 10 | 8，8，1 |

石桥四档均是8帧单组。SAM2的两个中心石灯笼各自8帧稳定；旧GrabCut在0.40BU下是8/6/2/1。第三个1帧石灯笼候选未证。篱笆在0.40BU达8个片段组，不能推断有八条独立围栏。共同43个观察按成对组关系的SAM2-vs-GrabCut F1=0.8529，仅表示两个聚类方案的重合程度，**绝不是身份准确率**。

## 5. 预测后才读取 WAR-105 人工参考

r2e_sam2_posthoc_vs_s3.py 独立于模型推理和3D分组运行；只有预测完成后才加载S3人工顶部/底部石灯笼位置、R2c历史前景种子GrabCut参考。人工参考用于从各帧多个BBox中选同一参考对象作为“事后评分对象”，**没有回灌给SAM2分割或3D关联**。

旧R2c人工辅助Mask vs 新SAM2 Mask的四帧IoU（非独立人工真值）：
- A_push f1：0.7394 → candidate-03
- A_push f144：0.5583 → candidate-03
- D_truck f1：0.7710 → candidate-03
- D_truck f144：0.7269 → candidate-03

四帧属于一个相同预测组（R2d旧GrabCut的D_truck f1被拆入另一组）。新启发式参照IoU中位0.7331，旧R2d约0.6979；SAM2候选质心距离旧S3人工锚点中心约0.2492BU，这不是独立真实物体中心误差。

## 6. 关键原始证据与复现

本轮全部增量研究代码、可审阅输出保存在 Eric 项目 docs/validation/WAR-126/：

- 本报告 R2e-sam2-tiny-multiview-20261123.md。
- r2e_sam2_bbox_masks.py、r2e_hive_sam2_runner.sh、r2e-sam2-masks.json、r2e-sam2-masks/、r2e-sam2-probe.json、r2e-sam2-probe.log、r2e-sam2-full.log。
- r2e_sam2_prepare_and_compare.py、r2e-sam2-vs-grabcut-2d-qa.json、r2e-sam2-vs-grabcut-2d.log、两张8视角 SAM2 overlay。
- r2e_sam2_multiview_lift.ts、r2e-sam2-lift-input.json、r2e-sam2-lift-results.json、r2e-sam2-lift.log、r2e_sam2_multiview_qa.py、r2e-sam2-multiview-ab-qa.json、r2e-sam2-unverified-scenemap.json。
- r2e_sam2_posthoc_vs_s3.py、r2e-sam2-posthoc-vs-s3.json、r2e-sam2-posthoc-vs-s3.log。
- 初次缺iopath时失败原始细节保留在本轮远程工具输出，但最终的 r2e-sam2-probe.log 已由成功测试覆盖，**不能称初次失败日志已单独保存在文件**；首次2D QA因原始BBox超过图像边界被剪裁导致相等断言失败，旧日志另保留 r2e-sam2-vs-grabcut-first-error.log；后验脚本字段映射首次失败，已保留 r2e-sam2-posthoc-first-error.log，均修复重跑PASS。

复现顺序：
1. bash docs/validation/WAR-126/r2e_hive_sam2_runner.sh full（需要GPU租约，重跑真正SAM2）。
2. 用现有ComfyUI Python执行 r2e_sam2_prepare_and_compare.py。
3. 在 /tmp/war126-segment-3gs 运行 esbuild，编译 r2e_sam2_multiview_lift.ts 为 Node ESM 并运行得到lift。
4. python3 r2e_sam2_multiview_qa.py；事后用现有ComfyUI Python运行 r2e_sam2_posthoc_vs_s3.py。

## 7. 下一阶段 R2f

先对2–3张代表帧中石灯笼/桥/篱笆/屋檐做**真正独立可审核的少量人工像素真值**，再计算IoU/Precision/Recall；并使用已存在 B_pull / C_pan 或更大视差的相机帧测试遮挡和同类实例身份，不把小视差8/8当普适能力。补面向大型结构的可见片段归并与语义自检，尤其屋檐框错选篱笆、篱笆被错误拆成多条。确定来源和置信分层后，再推进 Blender Agent / WAR-116 AutoCam 的只读候选定位，Collider/Room/Floor/Portal仍不允许未经几何验证即生成。

所有原始Studio11及庭院PLY SHA回读未变。当前仓库共享WAR-35分支有其它未提交任务；本轮只写本Issue资料和隔离缓存，**未Git commit、未宣称异机备份**。

**本轮正式判定：R2e GPU真SAM2分割 PASS，石灯笼实例碎片化个案8/8修复 PASS；全场景语义分割准确率、复杂遮挡/大型结构、可信Collider/导航 NOT READY。**
