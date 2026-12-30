# WAR-101｜S7 魔搭 YOLO11 → DA3 UV → Blender 对象级可见 Mesh（2026-11-20）

机器 Eric；任务 [WAR-101](https://linear.app/xiangshushu/issue/WAR-101)，**In Progress**；独立画布 [S7 证据](http://canvas.localhost/canvas/coD6mFizSohl4Bl0sx_mm)，本轮从 **15 节点/11 连线 → 20 节点/16 连线**（正式 Canvas Agent API 回读 PASS）。

**判定：自动实例 Mask → DA3 原位 Mesh 分离 → 独立简化 → Blender 重开 = PASS。完整白模 / 隐藏面补全 / Game-ready = UNKNOWN/NOT DONE。** 这次比 S6 的人工局部 ROI 更强，但仍不是完整场景重建。

## 授权和执行边界

用户授权下载并试用社区 DA3 插件推荐的 YOLO 分割模型，优先小实验、通过中国魔搭 ModelScope 获取权重。本次使用 **CPU 单独执行 Ultralytics 预测**，复用 Eric 已装 ComfyUI venv，运行完成后两个权重均已注册到 ComfyUI 的 AILab_YoloV8Adv 节点模型选项。**没有提交 ComfyUI 队列工作流、没有申请 GPU 资源、没有重新运行 DA3、没有云推理、没有修改 Canvas Lab 生产代码或 WAR-96/016**。依赖说明：Ultralytics 第一次载入模型时自动在 ComfyUI venv 安装了普通 Python 包 `dill==0.4.1`；这是环境唯一额外安装，不是新模型推理。

## 冻结输入和下载

- 原图：WAR-96 012 `qwen_source.png`，1024×576，SHA256 `88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28`。
- DA3：同目录 `da3_run_01/surface.glb`，132,307 顶点 / 257,148 三角面，原有 UV，SHA256 `950970dc5e27f797bc253af55aff35be4140602fb1751a2e6eb98831eed280b0`。
- ModelScope 仓库：[AI-ModelScope/YOLO11](https://modelscope.cn/models/AI-ModelScope/YOLO11)；通过该仓库 direct resolve 下载，SHA 与其 API 返回一致：
  - `ComfyUI/models/ultralytics/segm/yolo11n-seg.pt`：6,186,864 bytes，SHA256 `c310d250b403bb8aa36e0c06819e8bdc8fcb32d5114c238ca1c166d35a547ec5`。
  - `ComfyUI/models/ultralytics/segm/yolo11m-seg.pt`：45,404,380 bytes，SHA256 `cae284928de8047016bb8aa2b37197a1125e1a5eff05cc5b6af78f55e70aa179`。
- ComfyUI 服务 `/object_info/AILab_YoloV8Adv` 已列出两份新权重；**真正完成的推理通过直接 CPU Python，不声称已执行同等 ComfyUI workflow**。

## YOLO 两组最小实测

共同参数：Ultralytics 8.4.120，COCO segmentation，CPU，`imgsz=1024`，`conf=0.12`，`iou=0.5`，`retina_masks=True`，原始 RGB 图，未改输入。

| 模型 | 单次推理耗时（脚本计时） | 模型原始 chair 候选 | dining table 候选 | 判断 |
| --- | ---: | ---: | ---: | --- |
| YOLO11n-seg | 2.71 秒 | 6 | 1 | 候选明显重复/低置信，非真实六椅 |
| YOLO11m-seg | 2.57 秒 | 4 | 1 | 按置信度 ≥0.60 留 3 椅 +1 桌；0.3719 椅子候选排除 |

所保留椅子置信度分别 0.9667、0.9583、0.8922；桌子 0.9492。阈值是 **工程候选过滤规则，不是 GT 准确率**，不能从此断言原图某个被遮挡目标不存在。

## DA3 UV → Blender 独立分件

复用 GLB 顶点的 UV 三角面中心，将其落入高置信度 YOLO11m Mask 的三角面原位归组，冲突时优先更高置信度。统一轴基：**Blender XYZ=(DA3.x,-DA3.z,DA3.y)**，不施加任何物体额外位置/旋转/缩放。

| 实例 | 原位可见三角面 | 简化后 | 置信度 |
| --- | ---: | ---: | ---: |
| 前右椅 | 25,358 | 6,338 | 0.9667 |
| 前左椅 | 18,596 | 4,649 | 0.9583 |
| 餐桌 | 49,453 | 12,363 | 0.9492 |
| 左后椅 | 3,455 | 863 | 0.8922 |
| **总计** | **96,862** | **24,213** | |

其他 **160,286** 三角面保留为未归属；当前四组相互冲突的三角面数为 **0**。各对象 EXACT 与 DECIMATED 副本分别保存，原始 DA3 全 Mesh 未改；降面约 **75%**，不代表模型自动补全。Blender 5.2.3 实际渲染了 **原 DA3 相机视角** 和 **侧斜视角**（不是 Python 点云散点图）。侧斜视角暴露可见面浮薄、遮挡处缺面、深度拉伸等问题。

**重开审计 PASS**：独立 Blender 5.2.3 进程重新加载 `WAR101_YOLO11m_DA3_instances_visible_only.blend`，源顶点/三角面、三椅一桌原网格与减面网格、相机、坐标基和 SHA 全部通过。主 .blend SHA256 `0f5975b2aa15864981a306d6651f2358722baaef2efd8c7fb51a9b2e3c00cc24`。

## 可回读的证据

- 运行脚本：`yolo_cpu.py`、`map_mask_to_da3.py`、`build_blender.py`、`audit_reopen.py`、`publish_canvas.py`。
- YOLO 输出：`yolo11n-seg/result.json`、`yolo11m-seg/result.json` 与 `source-mask-overlay.png`。分别记录模型 SHA、检测结果、置信度、Mask、耗时。
- 几何与 Blender：`yolo11m-seg/da3-mapping/result.json`、`uv-labeled-mesh.npz`、`WAR101_YOLO11m_DA3_instances_visible_only.blend`、`blender-build-result.json`、`reopen-audit.json`。
- 图片：同目录 `3chairs-1table-mask-overlay.png`、`blender-original-view-exact.png`、`blender-oblique-decimated.png`。
- 发布：`canvas-publish-intent.json`、`canvas-publish-receipt.json`，目标原 WAR-101 独立画布（非 WAR-96 画布）。

## 对最终问题的意义

**新确认：** 比 S6 用人工多边形选择局部椅子更进一步，现有 YOLO 已可在 **无需再跑 DA3** 的条件下，从餐厅源图独立分出桌椅可见 Mask，把 **原位** 三角面转换成 Blender 独立 Mesh 并减面/保存/重开。这意味着 Agent 不必再从零猜可见点的三维位置。

**仍未知：** Mask 的真正实例 IoU / 严重遮挡物体召回、DA3 薄片的三维保真性、与 WAR-96 014 原 Agent 房间的同相机投影/物体尺度对齐、背面/椅腿几何完整性、碰撞/游戏资产质量。

**下一步建议：** 不继续换同类 YOLO 模型盲测；优先对高置信椅子尝试以 DA3 可见几何为锚点生成规则化座面/靠背/椅腿简模，原相机和斜向 A/B，同时保留未见部位的不确定性。是否引入更强 SAM/形态先验或 GPU，依据本证据再决定。保持 WAR-101 In Progress。
