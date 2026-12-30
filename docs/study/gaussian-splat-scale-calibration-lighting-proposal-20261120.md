# WAR-105｜现成高斯场景的尺度标定与轻量光照匹配（方案讨论稿）

日期：2026-11-20；工作机 Eric；**本稿是原方案，2026-11-20 S3 已执行不含 GPU 推理的尺度候选实测；详情见 docs/validation/WAR-105/s3-scale-calibration-20261120/README.md。绝对真实米制仍未测定，生产代码/原 S0/S2 场景未变更。**关联 WAR-105 S0 人物/GS 混合及 S2 7 秒镜头。与 WAR-96 图像重建、WAR-101 CAST 保持独立。

## 1. 当前明确观察与误差原因

- 本庭院原始输入 `C:\Users\xiang\Pictures\360\scene.ply` 有 1,801,850 Gaussian，其 XYZ 全量包围盒分别跨度 **16.503457、10.108158、7.398208 场景单位**。包含树、飘点、庭院整体，**不等于真实米数，也不等于可行走空间尺寸**。
- 当前原始输入目录实际只有 `scene.ply` 和两张 PNG，**未发现尺度元数据、摄影机外参文件或 `mesh.ply`**。旧 KIRI 手册曾记录 `mesh.ply` 的历史存在，但不在当前目录；不能依赖它。
- S0 给测试人物赋值大约 1.73 个场景单位的身高，等同未经证实的“1 BU ≈ 1 m”；这是角色巨大/接触错位的可能主因之一。**还需排除近大远小的透视影响**：站在前景的人物不能仅按屏幕像素高度与远处围墙对比。
- S0 用二维落脚点附近 GS 前层点回投估算坐标 `(-1.03,0.65,-0.71)` 与 `(-0.54,0.80,-0.68)`，只能改进视觉站位，不是米制标定或可信碰撞网格。两项应分开。
- S2 相机动画已有真实 7 秒 / 168 帧的高斯场景路径，摄影机坐标沿原 GS 世界；**不要重缩放源 3DGS 并破坏历史已冻结机位**。

## 2. 首先避免误诊光照

S0 测试人物使用的 `create_material` 是 **Emission 发光材质**，故完全不受 Blender Light/HDRI 物理着色影响；人物高饱和青/黄/洋红也是专为遮挡测试。原始 3DGS 本身包含上游场景拍摄/生成烘焙的光照，当前跨系统颜色/光影不一致不意味着 Blender 5.3 无法混合渲染。

**短期建议（只讨论，未实现）**：
1. 人物换正常 Principled BSDF / 合理中性材质，保持同一 Blender View Transform、曝光与白平衡；以 GS 帧的局部明暗与色温为参照调 1 个软主光 + 环境补光，比较同机位 A/B 图；
2. 落脚代理足够可靠后再引入 Shadow Catcher/接触阴影；GS 原始静态光影与角色新光影不完全一致可接受，后续由视频模型补足一定视觉和谐度，但不能默认模型遵循精确阴影；
3. 不部署大规模 Gaussian 重光照。现成参考：Blender 5.3 原生 EEVEE/Cycles；PlayCanvas `GsplatRelighting`（几何代理 Screen-space 光照转移）；`Splat-Relight` 社区 Blender 5.3 插件（原 splat 色彩和法线需额外估计，未实测）。

来源：
- https://developer.playcanvas.com/user-manual/gaussian-splatting/building/relighting/
- https://developer.playcanvas.com/user-manual/gaussian-splatting/building/shadows/
- https://developer.playcanvas.com/user-manual/gaussian-splatting/building/tonemapping/
- https://github.com/krullmensch/Splat-Relight
- https://code.blender.org/2026/10/splatting-the-gaussians-into-blender/

## 3. 推荐的可移植场景尺度校准 v0（核心）

### 3.1 优先级与证据等级

- **A1 / 真实米制**：源采集提供摄影机标定高度、测量杆、深度标定、CAD 尺寸、可确认真实高度的演员/物体。可赋高置信度。
- **A2 / 用户量测或确认的目标物**：在 Blender/图片中框选一扇已知 2.05 m 的门、已知 1.70 m 身高的人、已知规格建筑构件；同时获取对应 3DGS 3D 端点。较高置信度。
- **B / 多对象常识先验**：门、栏杆、竹篱、台阶、桌椅，按合理物理区间估计。现实构件设计差异很大，**只能给出带区间的候选尺度**；不能因为 Agent 推断就称“真实米制”。
- **C / 屏幕观感**：用灰色标准人物多尺寸试放同一空间，同一视角与其他角度人工视觉审阅；仅提供视觉修正，不足以精确验证物理尺寸。

当前混元庭院只有 B/C 级可用。庭院竹篱可能是尺度锚点，但现实竹篱高度变动较大；石桥栏杆与石板台阶可作第二、第三个交叉参考。树木、云白空洞、整体包围盒不适合作为尺度锚点。

### 3.2 尺度估计步骤

1. 识别 2–3 个**有上下端、在同一空间物体表面**的候选构件；人机互动确认“这是竹篱，不是前景树”。
2. 在冻结摄影机的原生 GS 渲染图像中取图像 ROI，按相同相机内参/外参查询 3DGS 前层可见点；先滤掉低透明度/飘点、前景叶子、误归类背景。多视角配对/局部平面聚类确定构件顶部和底部的 **3D 世界点**。
3. 计算锚点的 **BU 高度** `h_scene`，为对应真实高度 `h_meter` 提供已知值或区间；单锚候选比例 `s_i = h_scene / h_meter`（BU/m）。例子：竹篱为 0.90 BU，确知真实高度 1.80 m → `s = 0.5 BU/m`，**1.70m 人物 = 0.85BU**。此例是公式演示，不是对庭院的真实测值。
4. 多锚以可信度加权的中位数/稳健估计合成 `s`，带上下界。若 B 级先验相互冲突超过约 20%（仅建议审阅阈值），标记 `NEEDS_REVIEW`，不得自动冻结为真实米制。
5. 将 `s` 写进 Scene Asset 清单，同时保留原始 GS 点云坐标和相机轨迹不变。只在**创建新人物、道具、镜头路径、动作速度**时统一换算。
6. 人物站点另用已验证的局部地面代理或 collision mesh 决定 Z 和法线；**尺度因子不负责解决悬空和碰撞**。无可信地面时预警，手动选择可走区域。

### 3.3 推荐最小记录结构（概念草案，非生产 Schema）

```json
{
  "sceneAssetId": "GS-HUNYUAN-YARD-CANDIDATE-001",
  "sourceCoordinateSystem": "original_PLY",
  "scaleCalibration": {
    "unitsPerMeter": null,
    "estimatedInterval": null,
    "confidence": "UNKNOWN",
    "status": "UNMEASURED",
    "method": null,
    "anchors": [
      {
        "semanticType": "fence",
        "heightSceneUnits": null,
        "assumedHeightMeters": null,
        "meterRange": null,
        "sourceType": "visual_prior",
        "roiAndCameraEvidence": null,
        "confidence": "LOW"
      }
    ],
    "reviewedByHuman": false
  },
  "groundSupport": {
    "status": "UNVALIDATED",
    "collisionMesh": null
  }
}
```

**规则：** `scaleUnitsPerMeter = s`，演员 `actorHeightBU = desiredHeightMeters * s`，演员平移速度 `speedBU/s = speedMetersPerSecond * s`。在 Blender 保留原生 3DGS 与已批准旧镜头的 Transform；不同 Scene 的 Agent 各自读取同一 `scaleCalibration`。

### 3.4 S2 相机动画的影响

- S2 已完成 7s、24fps、168 帧，镜头坐标与 GS 保持一致。确认比例之后可回填 **等效公尺摄影机移动速度和机位高度**，不用重新渲染已完成的 clean plate。
- 后续若 Director 规划“从角色后方 2m 推进”，再把指令中的米数乘以 `unitsPerMeter` 得到 BU。
- 现有绝对真实场景尺寸与起点相机真实高度仍是 UNKNOWN；在比例未经确认时不要汇报“相机每秒推进多少米”。

## 4. 建议最小验证与验收（待用户确认后执行）

第一阶段只在 Eric 原庭院做不改源文件的测量与可视化：
- 根据 A 机位像素 + PLY 选出 **竹篱两端高度**（滤前景）和 **石桥栏杆** 两处候选，另加石板台阶第三参照；记录投影误差/3D 点云证据与锚点稳定性。
- 用 3 个尺度候选（基于多锚合理区间，而不是固定值）建立同一人物灰色 Principled BSDF 模型，分别在两套已验证走道候选位置、A/B 两个机位真实渲染 **尺度对照板**；不预先采信某个为真实米制。
- 记录物理尺寸假设、人工认可的视觉比例和不确定性，冻结 `unitsPerMeter` 为 `ESTIMATED`，除非有确定真实尺寸。无可靠锚点则用视觉比例暂行，并在下一步引入碰撞/实际标定。
- 光照只在选定尺度候选上做普通 PBR+少量环境光/柔和接触影对比，不测复杂重新打光。
- 保持所有原有 S0/S2 .blend、PNG、7s MP4 不变；所有新候选输出新目录，发布正式 Canvas Agent API 前先确认当前连接画布 ID。

## 5. 当前状态与约束

**阶段更新：** 用户授权并完成 S3，采用竹篱三点 + 石灯一点、排除错误桥栏杆锚点。单纯高斯与 PNG 不含绝对米制；基于建筑尺寸先验得到 0.345–0.483 BU/m 的候选范围，首选人工评审起点 0.45 BU/m。已实际完成 16 张 Blender 5.3 PBR 人物比例对照、可编辑候选 .blend 新进程重开，已发布 Canvas。当前仍需用户视觉 Review，状态 ESTIMATED_VISUAL_PRIOR_UNAPPROVED；不能称真实米制验证。权威数据与完整证据见 Eric docs/validation/WAR-105/s3-scale-calibration-20261120/README.md。

## 2026-11-20 用户决策：收窄尺度路线为人工视觉确认

用户确认：现有竹篱、石灯多锚推断是基于常识先验和画面比较，**不能得到可信的真实米制**；该方向当前不再深入研究智能自动识别场景尺寸。

后续默认操作流程（拟复用，不代表已做软件实现）：

1. 现成 GS 导入 Blender 后，Agent 在可见且合理的地面候选位置添加**标准尺寸参考人形**（如高 1.73 米）。若绝对尺度未知，先使用暂定 BU/m，只标视觉参考。
2. 画布/Blender 提供人物可视化缩放操作，**用户手动调整或选择比例**，并以至少一个合理机位确认；不要求 Agent 自动推断真实米制。
3. 保存用户确认的每场景 `visualUnitsPerMeter`、参考演员高度、来源与 `USER_VISUAL_APPROVED` 状态，给之后新加入的人物、道具和基于米数的镜头参数共享使用。此字段是视觉比例，不得冒充 `METRIC_CONFIRMED`。
4. 保留原始高斯和已经验证的摄影机轨迹，**不改写原始 GS 坐标、不重缩放历史相机动画**；人物足底/碰撞另行处理。
5. 当前的 `0.45 BU/m` 继续标记 `UNAPPROVED`；用户没有选定最终比例。未来按需实现对应快捷操作和场景设置记录；本轮不开发 UI，也不增加新的渲染/模型下载。

以上决定取代本文原先建议的多锚自动测量常态流程；已完成 S3 测量和失败证据保留作对照，但不需要为每个场景重复运行。
