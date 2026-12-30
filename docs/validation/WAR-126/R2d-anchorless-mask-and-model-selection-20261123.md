# WAR-126 · R2d 无人工锚点文本驱动候选分割与第二场景实例融合（2026-11-23）

## 1. 结论与严格边界

**R2d 已完成“不给旧人工锚点”的真实小样本 2D Mask + 3D Gaussian 回投实验，并给出了分割模型的下一步选型；SAM2 / YOLOE 本轮未部署、未运行。**

从 WAR-126 R2c 已保存的 **Florence-2-base-ft GPU** 输出（8个不同 S4 相机帧、4个类别词语）直接读取2D Bounding Box；以**框本身中心生成确定性前景种子**并用 OpenCV GrabCut 执行6轮，得到 44张候选中 **43个非空且通过面积启发式的二值Mask**，另1个拒绝；完全不读取 WAR-105 S3 旧手工锚点。全部43个候选 Mask 均通过原始 segment-3gs `SplatGrid/liftMask` 模块回投到旧庭院抽样高斯点（每10点取1，共180,185/1,801,850）。

在四个 BU 深度带上作不依赖历史对象分组的同类约束、同相机互斥和Gaussian交集完全链分组：
- 深度 **0.40 BU** → 43 Mask → **12个未证候选组**（**9组具多视角**、3组单帧）；`small stone bridge` **8个相机帧全部进入一组**。
- 深度 0.20/0.80/1.60 BU → 14/11/10组，说明 **其他类别关联数仍对深度带敏感**，不能把某个阈值当成通用设置。
- **石灯笼身份仍碎片化**：4个未证组，其中旧S3曾辅助选择的同一目标在新的完整无锚点分组结果里 **被拆成6视角+2视角两个组**，并非8帧成功合一。因此真正的缺口已从“文字找不到物体”推进为“非专用分割无法稳定保留轮廓，从而导致同一物体跨帧不一致”。

**不得宣称**这12组是12个真实物体，也不得用它们创建 Collider/Portal/Room/Floor 或安全通行关系。实验SceneMap保持 `verifiedObjects=[]`、`unverified3dInstances`按原数据保存、`colliders=[]`、`rooms=[]`、`floors=[]`、`portals=[]`。

## 2. 输入及数据防泄漏

- 机器 Eric，权威代码 `/home/sean/projects/canvas-lab`，本轮写入范围仅 `docs/validation/WAR-126/` 和临时 `/tmp/war126-r2d-anchorless-lifts/`。
- 原旧庭院PLY `/mnt/c/Users/xiang/Pictures/360/scene.ply`、1,801,850 Gaussian，SHA-256 **`58a7d31de8557dbea2c38f43da9a14ce4359425712bc0c815b1c048d3a86ee58`**；Studio11 500k PLY不动，SHA-256 **`397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba`**。
- 8张已经存在的 WAR-105 S4 图像与相机：A_push、D_truck 各 frame 1/48/96/144，分辨率960×540，内参28mm镜头/36mm感光器；相机来源与输入图像 SHA 随每条 Florence2 json 原样引用。**无新渲染。**
- 输入文字 `stone lantern`、`small stone bridge`、`bamboo fence`、`traditional tiled roof`，现成 GPU Florence2 的模型权重 SHA **`58757d657ff44051314c8030b68e04cb1bb618ca9a4885418f111f6fb708185a`**。本轮 **没有再次运行 Florence/GPU**，只读取 R2c 已有40条GPU定位中的32条（4类×8帧）与其所有返回BBox。
- `r2d_anchorless_roi_masks.py` **完全不加载/查询** `WAR105 S3 anchor_measurements.json`、R2c seeded Mask、旧候选地标或手工ID；唯一种子是每个 Florence box 几何中心椭圆。**注意这仅是图像分割启发式，并非SAM2模型或真正训练过的文字Mask模型。**
- 只有 **`r2d_posthoc_anchor_reference_qa.py`** 独立评分器在所有分组产出后才读取 WAR-105 S3 人工锚点和 R2c seeded mask 进行对照，绝不将此评分结果反向用于本次算法选框/阈值/分组。

## 3. 2D 分割实测

`r2d_anchorless_roi_masks.py` 依次处理 44 个Florence文本候选框，对中心椭圆标记“确定前景”、bbox内部标记可能前景、外侧padding标记可能背景；6次 GrabCut；每张输出 PNG + uint8 Binary Mask，保留原bbox、frame和SHA、面积比及状态。

| 指标 | 结果 |
| --- | --- |
| 输入候选BBox | 44 |
| 非空、面积检查通过的候选Mask | **43** |
| 拒绝 | **1张**（`A_push_f0144_traditional-tiled-roof_b00`，超过启发式条件） |
| 按词条保留数 | bamboo fence **10**；stone bridge **8**；stone lantern **17**；tiled roof **8** |
| CPU GrabCut 总脚本耗时 | **84.941 秒**（含所有Mask文件、输出和JPEG叠图） |
| 原始视觉审查 | `r2d-anchorless-stone-bridge-overlay-8views.jpg`（8视角，石灯笼/小桥候选Mask叠图） |

叠图说明：
- 小石桥8张的掩码大体沿可见桥身生成，但可能填入桥洞或桥下前景、遮挡背景，不能当真实桥 Mesh/Collider；
- 石灯笼候选经常是多个实例框，mask也会出现少量背景污染；一帧存在3个框，不应以label自动融合；
- 篱笆、屋檐是大型、易跨物体/画面边界的区域，bbox中心种子可能落在非本体部分；没有逐像素真值，不可称精准分割；
- 43个有效mask只说明 **像素非空** 和面积规则，**不是 43个正确mask 的精度测量**。

## 4. 3D 回投与实例实验

`r2d_anchorless_multiview_lift.ts` 保留真实 segment-3gs `SplatGrid.fromSplatEntity` / `liftMask` 及 WAR-105 S4 camera quaternion/FOV转换，旧庭院每10点取1的180,185 Gaussian点和0.22 BU网格，4深度带 `0.20/0.40/0.80/1.60 BU`。源原始3DGS没有换坐标尺度，单位**BU，不是米**。实际网格构建约 **18.737ms**，43 mask×4 band处理约 **1164.566ms CPU**（不含先前2D分割/文件构建）。输入 Mask 的 `score=1.0` 只为兼容上游 `liftMask` 接口，源码和证据标出 **synthetic placeholder**，不能写为Florence真实置信度。

`r2d_anchorless_instance_qa.py` 在四深度带对每个 Mask 的可见Gaussian索引集合做 **类别硬隔离/同 `shot:frame` 不重复/跨视角XY中心≤0.45 BU/交集较小集合覆盖率≥0.55/完全链** 分组。上述阈值来自 Studio11 的旧实验，**当前不做新场景调参**，只是探索迁移后的行为。

| 深度带（BU） | 候选组数 | 多视角组数 | 单视角组数 |
| ---: | ---: | ---: | ---: |
| 0.20 | 14 | 8 | 6 |
| **0.40** | **12** | **9** | **3** |
| 0.80 | 11 | 8 | 3 |
| 1.60 | 10 | 7 | 3 |

跨类误并与同一camera两个候选合并在规则上均为0，这来自算法硬限制，**不代表对象身份真值正确**。分组的CPU计算约 **0.279秒**。

关键对象：
- `small stone bridge`：每档都**恰好1组/8条观察**。0.40BU时高斯可见候选中心约 **(-1.88384,-0.29253,-0.60939) BU**，8视角单帧中心与该中位中心最大偏离约 **0.0966 BU**；它是有跨帧空间支持的 **bridge region**，不是验证过的完整桥体物理模型。
- `stone lantern`：0.40BU时17条观测形成**4组**，分别是6帧、8帧、2帧、1帧；6+2组中心分别约 `(-2.2612,0.8362,-0.4076)`、`(-2.3304,0.8505,-0.3051) BU`，相互较近却未通过完整链阈值。该目标的历史人工版本4视角一组合并成功，**本轮无人工锚点版本反而裂成2组**，证实分割候选和实例跟踪仍有改进空间。
- `bamboo fence`：0.40BU 4组（多视角3组）；同一条长围栏可能被切成多区块，需要拓扑/表面解释，不能逐组当独立真实篱笆对象。
- `traditional tiled roof`：0.40BU 3组（多视角1组），很大程度受遮挡/Mask裁切和源高斯可见点影响。

## 5. 仅事后验证：历史石灯笼锚点和旧候选Mask

在**所有本轮自动分组已经冻结输出后**，`r2d_posthoc_anchor_reference_qa.py` 加载 WAR-105 S3 旧人工顶/底锚点，选每帧最接近该旧锚点投影中心的 R2d bbox，**只用来对照不影响预测**。以旧R2c“人工锚点前景种子”的GrabCut结果作为**启发式参照而非人工GT**：

| S4视角 | 新无锚点Mask vs 旧锚点辅助Mask IoU | 新自动3D组 |
| --- | ---: | --- |
| A_push frame1 | 0.6985 | candidate-03 |
| A_push frame144 | 0.8237 | candidate-03 |
| D_truck frame1 | **0.1387** | **candidate-11** |
| D_truck frame144 | 0.6973 | candidate-03 |

中位 IoU约 **0.6979**。可见 D_truck frame1 的轮廓与旧锚点辅助Mask差别极大，且被分到另一组；但因旧Mask本身没有独立像素真值，所以不能简单说旧Mask一定准确/新Mask一定错。4视角旧目标对应的组数由1变2。旧人工锚点中心和现有组位置相差约0.266/0.283 BU，位置真值仍未证。

## 6. 现成 YOLOE vs SAM2.1 研究决策

本轮通过官方资料并核查 Eric 现场：
- **YOLOE**：Ultralytics `YOLOE` 支持对指定文字类别直接输出检测框+实例Mask（官方 https://docs.ultralytics.com/models/yoloe ）；但是初次 `set_classes()` 需要下载MobileCLIP文本编码器并可能通过pip从 GitHub 安装 `ultralytics/CLIP`，不能仅凭已安装 YOLO11m-seg 运行。Ultralytics 仓库与分发一般涉及 AGPL-3.0/Enterprise，产品化需专门审查自身分发模式与许可边界。
- **SAM2.1 Tiny**：Meta官方 `sam2.1_hiera_tiny.pt` 支持针对外部bbox/点的像素分割，最小改造路线 **`Florence-2 GPU bbox → SAM2.1 bbox-to-mask → 原版 segment-3gs lift → 无锚点实例关联`**，官方checkpoint/代码主要Apache 2.0（https://github.com/facebookresearch/sam2 及 https://huggingface.co/facebook/sam2.1-hiera-tiny ）；该模型是 **分割器**，不独立理解“石灯笼”文字，不自动解决同类实例身份/遮挡。
- **Eric 实际依赖现场**：本轮搜索 `/home/sean/projects/models`、`ComfyUI/models`、`/mnt/i`、HF/ModelScope常见缓存（模型文件深度7层扫描），无可用YOLOE/SAM2 checkpoint，ComfyUI `venv` 中 `sam2=False/segment_anything=False`，`ultralytics=True/transformers=True/cv2=True/torch=True`，也无本机可用MobileCLIP；**不能说SAM2已运行或YOLOE可直接推理。**
- **推荐后续模型：SAM2.1 Tiny 作为首个专用可提示精细分割对照**，保持现有Florence-2 GPU文字BBox；下一轮导入SAM2.1小模型并固定SHA、软件版本、许可，沿上述8帧/多实例场景重测轮廓和相同实例4/8帧的关联，再考虑YOLOE文字一体化速度与准确率。
- 该推荐基于源码/生态/许可/改造成本，并**非模型A/B精度比对**。本轮没有下载、安装或运行新SAM2/YOLOE权重；需要在下一轮经用户同意后才进入额外模型下载/安装和GPU实际推理。用户之前授权GPU**加速计算**，不应解读为修改共享ComfyUI环境或自动下载任意大模型。
- 真实人工逐像素 mask GT、跨大视差运动遮挡、实例数量真值、房间门洞/可通行拓扑、可靠 Mesh Collider仍要独立验收。不要把本轮开放词汇文字提示标签误写成独立推理得到的类别真值。

## 7. 复现及原始证据

Eric `docs/validation/WAR-126/`（本次独立研究材料）：
- `R2d-anchorless-mask-and-model-selection-20261123.md`：本报告；
- `r2d_anchorless_roi_masks.py` → `r2d-anchorless-mask-input.json`、`r2d-anchorless-2d-mask-qa.json`、`r2d-anchorless-grabcut-masks/`、`r2d-anchorless-stone-bridge-overlay-8views.jpg`、`r2d-anchorless-2d-mask.log`；
- `r2d_anchorless_multiview_lift.ts` → `r2d-anchorless-lift-results.json`、`r2d-anchorless-lift-build.log`、`r2d-anchorless-lift.log`、`/tmp/war126-r2d-anchorless-lifts/`（临时索引可重生）；
- `r2d_anchorless_instance_qa.py` → `r2d-anchorless-instance-qa.json`、`r2d-anchorless-unverified-scenemap.json`、`r2d-anchorless-instance-qa.log`；
- `r2d_posthoc_anchor_reference_qa.py` → `r2d-anchorless-posthoc-vs-s3.json`、`r2d-anchorless-posthoc.log`；
- 已冻结原输入R2c `r2c-florence-multiview-gpu-grounding.json`、`r2c-florence-middle-frames-gpu-grounding.json`，不覆盖。

实际复现命令：

```bash
R=/home/sean/projects/canvas-lab/docs/validation/WAR-126
PY=/home/sean/projects/ComfyUI/venv/bin/python
$PY "$R/r2d_anchorless_roi_masks.py"
cd /tmp/war126-segment-3gs
./node_modules/.bin/esbuild "$R/r2d_anchorless_multiview_lift.ts" --bundle --platform=node --format=esm --outfile=/tmp/war126-r2d-anchorless-lift.mjs
node /tmp/war126-r2d-anchorless-lift.mjs
python3 "$R/r2d_anchorless_instance_qa.py"
# 仅事后，不输入自动推理
$PY "$R/r2d_posthoc_anchor_reference_qa.py"
```

## 8. 任务边界和建议下一步

**R2d 阶段收口结论：无S3人工锚点的图片处理及GS融合流程PASS；实际语义Mask质量、稳定对象身份、物理几何认证NOT READY；SAM2/YOLOE产品级方案仍为未部署的候选。**

建议下一阶段 **R2e SAM2.1 Tiny 对照**：只在用户同意必要的额外模型下载/隔离安装后执行，复用本轮所有图片/BBox/源码。关键指标是 4视角与8视角的同一石灯笼是否不再裂为6+2，石桥能否保持8/8实例，篱笆/屋檐是否仍污染后景，输出独立Mask的可审计视觉复核和最好的人为最小标注子集。新模型权重SHA、软件版本、运行时间/显存和原图SHA必须落盘；GPU作业依Hive Resource lease，资源释放回读确认。**不改生产ComfyUI env，不重启活跃服务，不覆盖原始GS或Blend。**

仓库仍共享其它任务WAR-35分支且有其它未提交修改；本轮仅写 `docs/validation/WAR-126/`，尚未Git commit、不宣称外部备份。
