# WAR-126 · R2c｜旧庭院开放词汇文字定位 + 手工锚点辅助轮廓 + 高斯三维关联（2026-11-23）

## 0. 阶段结论：突破在语义定位，未通过全自动语义分割

**已实际运行成功**：Eric 本地**已有**的 Florence-2-base-ft 可通过 ComfyUI Florence2 **原生Python模块直接 CPU 离线加载**，用文字 prompt 定位旧庭院中的石灯笼、竹篱笆、传统瓦屋檐和小石桥；无需模型下载/GPU/ComfyUI Server。四个原有相机帧中石灯笼定位，与 WAR-105 S3 **既有人工空间锚点**重投影距离一致到约4–11 px。随后以该锚点从模型候选框中选择目标并对 GrabCut 施加前景种子，取得4张非空可见轮廓，原版 segment-3gs 的 `SplatGrid/liftMask` 将4张轮廓回投到旧庭院真实 Gaussian 空间，按 Gaussian 交集归为同一候选区域。

**仍未通过**：Florence-2 `<REFERRING_EXPRESSION_SEGMENTATION>` 本轮直接输出几乎跨满全图的异常三角形；仅用候选框初始化 GrabCut 四次均返回空Mask。使用旧人工锚点的 seeded GrabCut **不是全自动开放词汇图像分割**，也没有独立人工逐像素真值、物理尺寸、强遮挡/大视差测试和真实 Agent API 连接。它证明的是一条 *有来源证据的、手工锚点辅助的局部候选*，不能将任何分割 / 场景理解结果升格为可信 Collider、Room/Floor/Portal 或可导航 Object。

## 1. 现场发现：曾漏检的本地 Florence 权重

之前 R2b 扫描了常用 `ComfyUI/models`、`models/comfy` 和 HuggingFace/ModelScope缓存，未找到 Florence 权重。R2c 扩大核查到 Eric `/home/sean/projects/models/llm/comfyui/Florence-2-base-ft/`，**确有完整的本地权重**：

- `model.safetensors` 463,221,266 字节，另有原始 `pytorch_model.bin`、`config.json`、`tokenizer.json`、`modeling_florence2.py` 等，随包 `LICENSE` 为 MIT。未下载新模型。
- 模型为 `Florence-2-base-ft`。复用 `/home/sean/projects/ComfyUI/custom_nodes/ComfyUI-Florence2/model/` 的 `Florence2Config / Florence2 / Processor`，以 `--cpu` 配置的独立 Python 进程加载 `safetensors`。现有 ComfyUI `venv`：Torch 2.13.0+cu130（当轮**CUDA不可见且CPU device**）、Transformers 5.14.1、Ultralytics 8.4.120。
- 首次尝试从本地 `AutoProcessor`/HF legacy remote code 运行时遇到旧 `Florence2LanguageConfig.forced_bos_token_id` 与 Transformers 5.14 的兼容异常，日志 `r2c-florence-cpu.log`（失败证据保留）；直接改用本机已安装 Florence2 ComfyUI **原生实现**，而非修改源权重或卸装全局依赖。
- 原生加载首次未正确启用 ComfyUI CLI `--cpu`，遭遇 `No CUDA GPUs are available`，失败留存 `r2c-florence-native-first-cpu-error.log`。补上 `comfy.options.enable_args_parsing()` 后，在完全 CPU 模式运行成功。模型加载审计 `r2c-model-load-audit.json`：初始缺3项都是共享/绑权重 `encoder.embed_tokens`、`decoder.embed_tokens`、`lm_head`，后续原生实现按设计 `tie_weights()`；无意外额外权重键。
- 该发现**纠正 R2b 的“本地未发现权重”表述，原因是搜索范围漏掉 `models/llm/comfyui`**，不是本轮新增下载。

## 2. 文字定位实验：1帧5请求，随后4帧16请求

源图片均为 WAR-105 S4 的原960×540旧庭院已有PNG，无任何新 Blender 渲染。相机路径 `A_push` 和 `D_truck`，各 frame 1、144；四视角来自同一个高斯场景且运动幅度相对有限。

第一帧 `A_push/frame_0001.png`（原生 Florence 5任务，CPU **10.604s** 含模型/插件加载）：

| Florence prompt | 实际返回 |
| --- | --- |
| `stone lantern` | 两个2D候选框；其中一个落在既有人工石灯笼锚点附近 |
| `bamboo fence` | 两个框；其中一个过大，包含其他植被/地面，不能直接作 Mask |
| `traditional tiled roof` | 一个屋檐框，对应左侧屋瓦 |
| `small stone bridge` | 一个桥体框，对应画面下方小桥 |
| `<REFERRING_EXPRESSION_SEGMENTATION> stone lantern` | **错误输出**，三角形顶点覆盖几乎整张画面；判为 FAIL，不把它投入Gaussian回投 |

然后只跑 `<CAPTION_TO_PHRASE_GROUNDING>`，在4帧 ×4个词=**16次 prompt**（见 `r2c-florence-multiview-grounding.json`），总进程约**30.616s CPU** 含单次加载，模型每次定位多在约1.7–2.0s。Stone lantern、roof、bridge在不同帧有位置合理的框，但**未做全场景人工GT评估/检测召回验证**；竹篱笆框存在过度覆盖，需局部检查。不要把所有 bbox 当细分割结果。

## 3. 石灯笼：已有空间锚点对文字定位的几何对照

从 WAR-105 S3 `anchor_measurements.json` 取先前人为选取的石灯笼顶/底可见点：

- 顶部世界 Blender XYZ 约 `(-2.10171, 0.63782, 0.00042)`、底部约 `(-2.13706, 0.69896, -0.51704)`，**原场景BU不是米**；其平均位置参考 `(-2.119385, 0.668390, -0.258310)`，只是先前空间量测代理，**不是独立3D物理真值**。
- 通过 WAR-105 S4 已冻结 `quatWXYZ/xyz` 和28mm/36mm相机参数将这两点投影回4张原PNG；在 Florence 返回的全部石灯笼框中，按框中心与旧锚点投影中心**最短距离选择目标框**。这种选择用了先验，不是模型自行完成的跨镜头对象ID关联。

| Camera | 2D候选框中心 vs 历史锚点投影中心 |
| --- | ---: |
| A_push frame1 | 9.932px |
| A_push frame144 | 10.554px |
| D_truck frame1 | 4.252px |
| D_truck frame144 | 10.955px |

这是**与旧量测的重投影一致性**，并非新独立Ground Truth精度。较大的BBox或多候选可能覆盖其他石灯笼；只选已有人类锚点的这个实例。

## 4. 文本框 → 轮廓：保留失败、明确辅助限制

原始 `r2c_text_grounded_roi_grabcut.py`：只有 Florence bbox 矩形初始化 OpenCV GrabCut，四帧全部输出 `0` 前景像素，保留失败 `r2c-stone-lantern-2d-mask-qa.json`、`r2c-grabcut-roi.log`、原0前景Mask。

之后用 **单独V2脚本** `r2c_text_grounded_mask_seeded.py`，保留原失败脚本及证据，明确用 WAR-105 S3 石灯笼顶部/底部人工点的投影线作为**几粒确定前景种子**，Florence框内部设为 probable FG，框外附带少量 probable BG，进行 GrabCut 6迭代。

| Camera | 提取Mask前景像素 | 选框扩大区前景占比 |
| --- | ---: | ---: |
| A_push frame1 | 1275 | 24.58% |
| A_push frame144 | 1352 | 18.76% |
| D_truck frame1 | 1276 | 32.82% |
| D_truck frame144 | 1316 | 26.78% |

在 `r2c-stone-lantern-seeded-overlay.jpg` 四视角视觉 QA 中，绿色候选mask大体跟随石灯笼可见形体；未经过人工逐像素量化评分，局部误分割/遗漏风险继续保留。导出 `r2c-stone-lantern-seeded-masks/*.png/*.bin`、逐帧路径、校验和、mask像素等位于 `r2c-stone-lantern-seeded-qa.json`。**输入语义来自文字，实例选择与分割种子来自人工旧锚点，不能宣传为零标注自动分割。**

## 5. 原版 segment-3gs 真实三维回投与多视角一致性

使用原版 `SplatGrid.fromSplatEntity` + `liftMask`（上游SHA `d5b6e67d7610473d532f4a866fe4009806732e43`），旧庭院源约1.8M高斯每10点采样1点为180,185点，4张本轮实产候选Mask按4档深度带进行CPU回投。模拟 `mask.score=1.0` **只是API数据权重占位，绝非 Florence 置信度**；相关证据明确 `maskScoreNotCalibrated`。实际原始选区与耗时在 `r2c-stone-lantern-lift-results.json`、`r2c-stone-lift.log`。

深度带0.40 **BU**（绝不能写成0.40米）：
- 各视角选取高斯点数 A1=**400**、A144=**282**、D1=**394**、D144=**407**；该轮索引初始化约18.64ms，4 Mask ×4 depthBand 统计计算约110.76ms，不包括模型和GrabCut。
- 四视角候选质心中位 `(-2.279548, 0.838043, -0.357899)` **BU**，最大单视角质心与该中位距离约 **0.0437 BU**；任意两视角 Gaussian 索引交集 / 较小集合覆盖率最低约 **0.8875**，最大质心XY差约 **0.0275 BU**。
- 与旧人工顶/底平均锚点相比的中心距离约 **0.2537 BU**：**空间中心存在明显偏差，不能用“跨视角稳定”替代“与物理物体真实中心一致”**。
- `depthBand=0.20/0.40/0.80/1.60 BU` 下，严格同类、同frame不重复、Gaussian相交/XY完全链关联全为 **1组、4条观察**；其中4张来自同场景两条相近轨迹，非大的全角度独立扫描，也无法验证重遮挡/背面完整性。
- 每条三维观测自带来源 PNG/Mask、原 Camera、旧锚点选择依据，避免把这次成功视为纯文本驱动的实体自动扫描。

这是从 **文字定位到4视角带3D证据候选区域** 的实质链路突破，但几何是真实可见高斯证据、类别来自Florence Prompt+旧人工种子，仍不具备自动物理Collider能力。

## 6. SceneMap 与安全等级

保存 `r2c-anchored-landmark-scenemap.json`：唯一 `semanticLandmarkCandidates[0]` 为 `courtyard-semantic-landmark-stone-lantern-01`，记录：该名称来自人给定文本提示，位置来自4个 seeded mask 的Gaussian投票；独立GT验证缺失、4视角来源、mask来源、投票一致性、是否可作为**仅供人工审阅的候选 LookAt**。所有空间值以 BU 声明。

**保持** `objects=[]`、`rooms=[]`、`floors=[]`、`portals=[]`、`colliders=[]`、`mayUseForNavigation=false`。旧 R2b 七个错误COCO类别候选保留原历史证据，不被本次石灯笼结果覆盖。

## 7. 正式技术决策与下一阶段

- **当前可直接复用、已实测**：已有 `Florence-2-base-ft` 做文本→BBox CPU 约1.7–2s/词/帧；下游已有 `segment-3gs` 真实Gaussian Mask回投/多视角投票。对已知人工位置锚点，可以用 V2 seeded-GrabCut 补出诊断Mask，但这条路径不符合“任意3DGS场景零人工预置对象”的终局目标。
- **当前不能正式上线**：Florence 的原生 Referring Expression Segmentation 在本轮直接输出异常三角形；直接 GrabCut 无锚点为空；没有像素GT、全物体遮挡/多类别、多物体 ID真值。此阶段不能给摄影机导演/Blender Agent“已精准认出所有房间物体”的错误承诺。
- **下一轮优先模型选型**：先研究 **YOLOE** 单检查点开放词汇检测+Mask（官方 `https://docs.ultralytics.com/models/yoloe`）作为少依赖的 text-to-mask 对照；第二候选 Grounded SAM2（`https://github.com/IDEA-Research/Grounded-SAM-2`）以 GroundingDINO/Florence-box+SAM2细分割。检查许可、现有模型权重与CPU/显存开销，进行**没有人工锚点的4帧对象分割及同实例关联**。目前并未下载/部署YOLOE/SAM2，相关大权重或GPU必须按独立资源授权。
- 通过自动Mask后，建议让 **石灯笼、石桥、围栏/屋檐**分别有不少于2条视角，明确分辨“人类给文本类别”“模型框的置信度”“Mask独立准确度”“3D对象身份稳定度”“未知/已知遮挡”“Collider”。建议新增至少一个不同方位镜头作为反例，优先复用已渲染的WAR-105其他路径而非直接占GPU。
- 真正 SceneMap Room/Floor/Portal / 可通行性及 WAR-116 AutoCam Agent API仍是以后独立验收；本轮不动生产服务、Canvas/Blender项目。

## 8. 原始证据和可复现

统一 Eric `/home/sean/projects/canvas-lab/docs/validation/WAR-126/`，资料由本报告 `R2c-florence-open-vocab-20261123.md` 索引：

- `r2c_florence_cpu_probe.py` + `r2c-florence-cpu.log`：原始HF Transformers5配置兼容失败，保留；
- `r2c_florence_native_cpu.py` + `r2c-florence-native-first-cpu-error.log`、`r2c-florence-native-cpu.log`、`r2c-florence-native-cpu.json`：本地原生CPU首帧5项；模型审计 `r2c_florence_load_audit.py`、`r2c-model-load-audit.json`、`r2c-model-load-audit.log`；
- `r2c_florence_multiview_cpu.py`、`r2c-florence-multiview-grounding.json`、`r2c-florence-multiview-cpu.log`：4帧×4词实际输出原文+BBox；
- `r2c_text_grounded_roi_grabcut.py`、`r2c-stone-lantern-2d-mask-qa.json`、`r2c-grabcut-roi.log`：单BBox的四次失败；
- `r2c_text_grounded_mask_seeded.py`、`r2c-stone-lantern-seeded-qa.json`、`r2c-stone-lantern-seeded-overlay.jpg`、`r2c-stone-lantern-seeded-masks/`、`r2c-grabcut-seeded.log`：四帧受种子约束的候选轮廓和视觉QC；
- `r2c_stone_lantern_lift.ts`、`r2c-stone-lantern-lift-results.json`、`r2c-stone-lift.log`、`r2c-stone-lantern-lift-input.json`、`r2c_stone_lantern_3d_qa.py`、`r2c-stone-lantern-3d-consistency-qa.json`、`r2c-stone-lantern-3d-qa.log`：上游真实GPU-free回投和4深度/四视角一致性；
- `r2c_export_anchored_landmark.py`、`r2c-anchored-landmark-scenemap.json`：仅诊断性候选地标，不是正式生产Map。

执行方式：

```bash
R=/home/sean/projects/canvas-lab/docs/validation/WAR-126
PY=/home/sean/projects/ComfyUI/venv/bin/python
$PY "$R/r2c_florence_native_cpu.py"
$PY "$R/r2c_florence_multiview_cpu.py"
$PY "$R/r2c_text_grounded_mask_seeded.py"
cd /tmp/war126-segment-3gs
./node_modules/.bin/esbuild "$R/r2c_stone_lantern_lift.ts" --bundle --platform=node --format=esm --outfile=/tmp/war126-r2c-stone-lift.mjs
node /tmp/war126-r2c-stone-lift.mjs
python3 "$R/r2c_stone_lantern_3d_qa.py"
python3 "$R/r2c_export_anchored_landmark.py"
```

**执行边界与存储（R2c CPU 基准阶段）**：Studio11旧PLY、庭院旧PLY、WAR-105预渲染视频/PNG、WAR-121历史证据都只读；这一原始阶段无 GPU、下载、服务启停、活跃Canvas修改。**用户随后明确授权了GPU加速**；独立GPU A/B 和新增24次推理已完成，原始时间、数值一致性、显存、租约申请/释放与新增8视角语义弱项详见 **`R2c-gpu-ab-20261123.md`**。新增 GPU 计算未修改生产服务或源资产；仓库目前仍处在其他任务共享的WAR-35工作树，新增WAR-126证据尚未Git commit，不能冒称已有外部备份。
