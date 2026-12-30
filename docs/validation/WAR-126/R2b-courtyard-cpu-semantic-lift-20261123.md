# WAR-126 · R2b 第二场景：旧庭院 CPU 多视角语义 Mask / 3D Gaussian 回投 / 类别迁移评估（2026-11-23）

## 一、阶段验收

**本轮 R2b 真实推理与回投链路完成，但第二场景自动语义空间地图不可验收。** 旧庭院与 Studio11 为独立的 3DGS，使用旧庭院原始 1,801,850 点 PLY、WAR-105 S4 已有的两组摄影机轨迹和8张已渲染 PNG，没有新渲染也没有改动原场景。本轮实际调用现有 YOLO11m-seg **CPU 推理**，得到34个Mask；原版 segment-3gs 的 `SplatGrid.fromSplatEntity` 和 `liftMask` 已真正执行并从既有场景产生 Gaussian 子集；基于三维重叠的谨慎多视角关联获得若干区域。

**必须区分**：三维回投技术可运行，不等于语义实体/遮挡/尺寸已准确。通用 COCO YOLO 检测在此中式庭院明显域外：**32/34 Mask 归为 `potted plant`，2/34 归为 `umbrella`，其中后者在视觉叠图中覆盖屋檐；大量修剪灌木和植物被叫做盆栽**。这一分类结果不能直接供导演 Agent 使用“哪个盆栽、哪里有雨伞”的语义问答。

因此输出的 `r2-courtyard-unverified-region-scenemap.json` 中 **`objects=[]` / `unverifiedRegions=7` / `colliders=[]` / `rooms=[]` / `floors=[]` / `portals=[]`**，而不是将错类提升为七个已命名的可碰撞物体。

## 二、实际原始输入、版本和资源约束

- **机器**：Eric，DCR Hotmail 已确认在线；目录 `/home/sean/projects/canvas-lab/docs/validation/WAR-126/`。
- **原始旧庭院**：`/mnt/c/Users/xiang/Pictures/360/scene.ply`，约1.8M splats，历史/本轮校验 SHA-256 `58a7d31de8557dbea2c38f43da9a14ce4359425712bc0c815b1c048d3a86ee58`，原 BU 单位**未标定为米**。
- **画面/相机**：既有 `/mnt/i/BlenderAssets/Incoming/WAR105-s4-camera-basics-20261121/` 的 `A_push` 和 `D_truck` 各自 frame **1、48、96、144**（合计8张960×540），相机来自同一 WAR-105 S4 研究目录 `A_push_trajectory.json` 和 `D_truck_trajectory.json`，每帧 `xyz / quatWXYZ / aimXYZ`；28mm焦距、36mm感光元件宽度，按 Blender Z-up→PlayCanvas Y-up 进行 pose 投影。两条镜头位置/角度相近，**不能视作互补的大角度环绕扫描**。
- **分割工具**：既有 `/home/sean/projects/models/comfy/ultralytics/segm/yolo11m-seg.pt`，固定 SHA-256 `cae284928de8047016bb8aa2b37197a1125e1a5eff05cc5b6af78f55e70aa179`，Ultralytics **8.4.120**（ComfyUI已有 `venv`），CPU模式，imgsz=960, conf=0.12, iou=0.55, retina masks。没有下载/更新模型。
- **资源**：通过 `CUDA_VISIBLE_DEVICES=""` 和 `device="cpu"` 明确只在 CPU 上运行；未使用GPU、ComfyUI GPU任务、H3/Qwen/SAM；无新 Blender 渲染、无生产 Agent 服务或活跃画布更改。2026-11-23 原 WAR-105 / WAR-121 的冻结证据全部保留。

## 三、YOLO 检测：真实输出与视觉 QA

8张PNG的 CPU 预测总运行耗时 **5.181 秒**（包含模型首轮热身），得到 **34个实例 mask**：

| 2D 模型置信度阈值 | 保留Mask数 | 类别 |
| ---: | ---: | --- |
| ≥0.12 | 34 | 32个 `potted plant`、2个 `umbrella` |
| ≥0.20 | 23 | 22个 `potted plant`、1个 `umbrella` |
| **≥0.25** | **16** | **全是 `potted plant`** |
| ≥0.30 | 9 | 全是 `potted plant` |
| ≥0.40 | 6 | 全是 `potted plant` |
| ≥0.50 | 3 | 全是 `potted plant` |

人工审阅了原相机 PNG `A_push_preflight_0001.png`，以及本轮以原8帧Mask制作的**四视角检测叠图** `r2-courtyard-yolo-overlay-4views.jpg`（A_push与D_truck各frame1及144），确认画面是竹篱笆、造型植物、树丛、石灯笼、屋瓦及小桥，而不是密集摆放的盆栽。叠图中的 `umbrella` 框覆盖画面左侧瓦片屋檐，属明显错类；`potted plant` 的若干框覆盖庭院灌木、造型植物和花坛，作为粗略**植被视觉区块**可以参考，但无证确认每个是盆栽，也不代表多个检测就对应同样数目的独立 3D 物体。

本轮没有经过独立人工逐像素标注，**不计算或宣称语义 IoU/mAP 或真实实例识别准确率**。尤其 fence、lantern、roof、bridge、wall、walkway、room/portal 等不是普通 COCO 类别，继续微调简单 `potted plant` 阈值无法实现完整 SceneMap。

## 四、上游 segment-3gs 的真实 2D Mask → 3DGS 回投及跨镜头关联

- 以旧庭院源 PLY 每10点采样1点、约 **180,185 Gaussian**，直接调用 segment-3gs 上游 `SplatGrid.fromSplatEntity`（cell=0.22 **BU**；不是 Studio11 的0.25m参数），以及上游 `liftMask`，按 **0.20、0.40、0.80、1.60 BU** 深度带进行对照。结果 `r2-courtyard-lift-results.json` 同时保留每个 Mask 的输入图像来源、相机、类别、score、selected splat count、空间中心、索引二进制位置与运行时间。
- 使用 `r1d_scenemap_store.partition` 中同类别/3D Gaussian索引交集/完全链约束，并将唯一观察帧定义为 `shot:frame`，防止A和D相同frame数字被错误当作同一相机；类别交叉合并禁止、同一相机双实例合并禁止。
- 此处的关联 XY 距离门限=0.45 **BU**，splat交集最小覆盖率≥0.55，来源于 Studio11 实验的同数值暂用，**不等于旧庭院已完成尺度校准/最佳超参**。

**在置信度≥0.25、深度带0.40BU的研究性对照**：

| 指标 | 实测 |
| --- | ---: |
| 高分Mask观测数 | 16 |
| 自动候选视觉区块 | 7 |
| 有≥2相机观察的区块 | 2 |
| 关联进多视角区块的观测 | 11 |
| 单次观察区块 | 5 |
| 跨类别错误合并 | 0（类别硬限制） |
| 同相机不同实例并入同一对象 | 0（硬限制） |

所选的4档depthBand `0.2/0.4/0.8/1.6 BU` 在同 score≥0.25下分组数量都为7、其中多视角支持均为2。这只说明**当前规则下分组计数稳定**，不构成跨场景语义正确或真实三维物体尺寸正确的证明。原生 Gaussian 可见点中心仍可能受到前景遮挡、空洞、重叠、源采样偏差影响。

**重要的“同源”局限**：这8张图片均出自同一高斯场景，A/D两组镜头可能有相似可见区域和位置，少量帧之间小视差下能追踪某块灌木，不代表可以从任意遮挡/后视角关联同一实体。不使用“2个多视角区块”冒充“2个已验证的语义对象”。没有独立地面/碰撞真值，不能创建可用于导航的树木Collider。

## 五、安全 SceneMap / Agent 使用边界

本轮导出 `r2-courtyard-unverified-region-scenemap.json`：

- 顶层明确 `automatic3DRegionFusion=true`，`automaticReliableSemanticObjectRecognition=false`。
- 7条 `unverifiedRegions` 保留原 YOLO 标签 `potted plant` 作为 **rawModelLabel**（不替换成“确认的植被类”），其位置单位为 BU、置信度标注为未证，按2视角或1视角记录索引证据；
- `objects=[]`、`colliders=[]`、`rooms=[]`、`floors=[]`、`portals=[]`，并禁止任何候选参与导航；
- 对于屋檐错类 `umbrella` 不生成实际对象。既有 WAR-105 S3 围墙/石灯笼人工锚点（见前轮 R2）仍只作为 **人工测量 provenance**，不可并入自动类计分。
- 有效使用方式是**诊断区域候选**，提供后续 VLM/Open Vocabulary 分割的提示 ROI，而非正式 Director/AutoCam 的 `ObjectId`。

## 六、软件现状和下一步研究选择

现场核对，Eric **已经安装 ComfyUI-Florence2 两个命名插件目录**，但在本轮检查的 `/home/sean/projects/models/comfy`、`/home/sean/projects/ComfyUI/models`、本机 HuggingFace/ModelScope 的常见缓存根目录**没有发现名字含 Florence、SAM2、SAM3、GroundingDINO、YOLOE 的权重/仓库**。**插件文件夹存在 ≠ 推理权重已可用**；本轮不下载大权重，也不擅自调用GPU。

建议不再沿 YOLO COCO 类别调阈值，进入 **R2c 多语义类型开放词汇分割研究/小样本验证**：
1. 对 **stone lantern / stone bridge / bamboo fence / pine or trimmed shrub / roof / path** 采用能够指定文本或 ROI 的开放词汇检测/分割（优先核实本地可复用能力及权重许可、占用、CPU/4090成本；有可用 CPU 模型时可先最小帧实验）；记录每类的“检测是否触发、Mask是否真正命中对象”；
2. 以 WAR-105 历史人工石灯笼、围墙锚点做**独立位置/区域对照**（这些锚点不是完整3D分割GT），并补采与当前小视差轨迹区别明显的视角，验证背后遮挡和实体ID；
3. Room/Floor/Portal 应结合空间占据、粗Mesh/障碍与相机采样，而不能仅从模型类别推出来；3DGS渲染光斑不应被当作语义实体；
4. 只有开放词汇真实 Mask + 独立对象评估通过，才把 `UnverifiedRegion` 升级为 SceneMap Object；Collider/导航再另行几何验收，最后接正式 Blender Agent/AutoCam API。

注意：如后续开放词汇模型需要新增权重/ComfyUI推理/GPU，本轮未自动授权，必须先核对 Hive Resource 资源占用与新的明确授权。

## 七、证据、复现与状态

新增材料仅在 Eric 仓库 `docs/validation/WAR-126/`：

- 本文 `R2b-courtyard-cpu-semantic-lift-20261123.md`，压缩说明与失败边界。
- `r2_courtyard_cpu_yolo.py` → `r2-courtyard-yolo-cpu.json`、`r2-courtyard-yolo-cpu.log`；原始新生成Mask保存在本任务子目录 `r2-courtyard-yolo-masks/`（绝不覆盖WAR-105源图片）；叠图 `r2-courtyard-yolo-overlay-4views.jpg`。
- `r2_prepare_courtyard_masks.py` → `r2-courtyard-mask-input.json`；临时 uint8 Mask 位于 `/tmp/war126-r2-courtyard-masks/`（丢失可重建）。
- `r2_courtyard_multiview_lift.ts` → `r2-courtyard-lift-results.json`、`r2-courtyard-lift.log` 与 bundle-build-log；临时索引位于 `/tmp/war126-r2-courtyard-lifts/`（丢失可重建）。
- `r2_courtyard_cluster_qa.py` → `r2-courtyard-semantic-association-qa.json`、`r2-courtyard-cluster-qa.log`。
- `r2_export_unverified_regions.py` → `r2-courtyard-unverified-region-scenemap.json`、`r2-export-unverified-region.log`。

重现命令：

```bash
R=/home/sean/projects/canvas-lab/docs/validation/WAR-126
/home/sean/projects/ComfyUI/venv/bin/python "$R/r2_courtyard_cpu_yolo.py"
python3 "$R/r2_prepare_courtyard_masks.py"
cd /tmp/war126-segment-3gs
./node_modules/.bin/esbuild "$R/r2_courtyard_multiview_lift.ts" --bundle --platform=node --format=esm --outfile=/tmp/war126-r2-courtyard-lift.mjs
node /tmp/war126-r2-courtyard-lift.mjs
python3 "$R/r2_courtyard_cluster_qa.py"
python3 "$R/r2_export_unverified_regions.py"
```

**判定：R2b CPU 模型真实分割 + 高斯多视角回投链路 PASS；跨场景语义分类准确性 FAIL / 无真值不验收；SceneMap 正式 Object / Room / Portal / Collider / Blender Agent API NOT READY。** 当前项目工作树仍为共享 WAR-35 分支且有其他任务修改，本轮只写 WAR-126 研究材料，未提交 Git，不宣称外部备份。
