# WAR-126 · R1a Studio11 输入兼容与最小 CPU 验证（2026-11-23）

## 结论

**R1a CPU 输入兼容/单视角调用通过；浏览器原生视觉加载与多视角融合尚未验收。** 在 Eric 上以现有 WAR-121 冻结 Studio11 500k Gaussian PLY 与一张已生成的餐桌二值 Mask，真实调用 PlayCanvas PLY Parser，以及 segment-3gs 上游未经修改的 `SplatGrid.fromSplatEntity`、`capture.projectWorldPoint` 和 `liftMask`。没有执行 YOLO/SAM 推理，没有 GPU 使用，没有新视频/图片生成，未修改原始 Studio11/Blend/PLY、Canvas 服务或其它 Issue 目录。

**最重要的 R1b 问题**：单视角 mask lift 选中了 **6194** 个 Gaussian，但其三维中心与 WAR-121 R2 的桌面代理基线距离 **0.624m**。这不是实际 GT 几何误差，因为 R2 也是估计值；可以确定单视角结果**不能直接作为可信对象空间中心或 Collider**。需进一步对深度筛选、多视角实例对应和投票做对照。

## 环境和冻结输入

- Eric（DCR Hotmail）；Canvas Lab Git 分支当时为 `war-35-schema-freeze-review-20261114`，现有工作树大量其他任务修改，此轮不整理或提交这些修改。
- 上游主线：`https://github.com/risenW/segment-3gs.git`，**Git HEAD `d5b6e67d7610473d532f4a866fe4009806732e43`**；临时 checkout `/tmp/war126-segment-3gs`。MIT 仓库本身，不覆盖可选模型权重许可证。
- Node.js **24.18.0**、npm **11.16.0**、Python **3.12.3**、PlayCanvas **2.19.0**，Blender 工程来源 **5.3**。
- PLY（只读）：`/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply`；34,000,527 bytes；SHA-256 **397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba**，与 WAR-121 冻结记录一致。
- 相机：`/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json`，使用 **frame 1**、`loc/quat/fov_x_rad`。
- 已有 Mask：`/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123/yolo_table_0001_inst03.png`，**960×540**，14,031 前景像素；此 Mask 是此前 WAR-121 YOLO 结果，**本轮没有模型推理**。

## 执行记录

| 检查项 | 实测结果 | 验收含义 |
| --- | --- | --- |
| `npm ci` | 成功，81 packages，约12s | /tmp 隔离依赖安装；未下载 SAM3 等模型 |
| `npm run build` | `tsc --noEmit && vite build` 成功，约4.86s | 该固定上游快照可构建，不代表浏览器加载 |
| 真实 PlayCanvas `PlyParser.load` | 500,000 splats，14 个必要属性各 500,000，中心非有限数=0；约 **69.4ms** | **PLY 解析兼容**；在 `load:data` 截获前不初始化 GPU `GSplatResource` |
| PlayCanvas 库的 `Entity` 空间映射 | `Euler X=-90°`，世界转 `(x,y,z) -> (x,z,-y)`；SplatGrid 500,000，19,872 cells；构建 **39.90ms** | 修正 Blender Z-up → PlayCanvas Y-up，仅在测试 Harness 内应用 |
| Blender→PlayCanvas Camera 重投影 | frame1 画面内 1,471 Gaussian 验算；最大残差 **0.000233px**，平均 **0.000167px** | Camera 的位置、旋转和水平→垂直 FOV 适配在当前视角数学上一致 |
| 上游原版 `liftMask` | 输入 WAR-121 桌子 Mask；默认 `depthBand=2.5` 世界单位；选 **6,194 splats**，执行 **16.49ms** | **单视角 2D→3D lift CPU 路径确实可运行**，不代表正确实例、深度或尺度 |
| 三维中心对照 | `(0.6422,-1.9080,0.6108)m` (Blender 世界) vs WAR-121 R2 `(1.1239,-1.5750,0.8250)m`；相距 **0.624m** | R2 亦非真实尺寸真值，单视角选区不能被视作可直接用于 Collider 的对象真值 |

## 坐标适配风险（不能忽略）

segment-3gs 上游 `src/main.ts` 的 `loadSplat` 默认 `setLocalEulerAngles(0,0,180)`，且其可选 `loadMeshPositions` 明确将 xyz 翻转为 `(-x,-y,z)`；这是适配其示例 Y-up 场景的假设，**不适用于直接解释 Studio11 Blender Z-up**。本轮不改其源码，而是在 R1a Harness 实际将 Gaussian 实体旋转为 **X=-90°**，使 `(x,y,z)_Blender→(x,z,-y)_PlayCanvas`，并同步变换 Camera 外参，验证现有 WAR-121 相机投影准确。

浏览器 viewer 的原生 Camera rig、可选 Mesh floor、初始 pivot、实例存储与导出 SceneMap 均尚需针对真实 Studio11 适配。单帧 mask 默认 `depthBand=2.5` 对室内桌椅可能偏宽；当前没有做多视角消歧和深度敏感性优化，不把0.624m差直接归因为单一 bug。

初轮开发时曾将大量**画面外**近相机点计入像素重投影最大残差，使极端投影最大偏差约0.350px；最终验收明确限定**画面内投影点**后最大残差为0.000233px，符合目标使用域。此差异是数值域选择，不是隐藏实际失败；上游 mask lift 单视角中心偏差仍保留。

## 可复现入口与证据

工作目录 `docs/validation/WAR-126/`：

- `R0-open-source-selection-20261123.md`：本地 R0 决策与开源风险接续版；原 Linear Document 未成功完整导出，仍保留。
- `r1a_playcanvas_ply_parse.mjs` / `r1a-playcanvas-ply-parse.json` / `r1a-playcanvas-ply-parse.log`：真正 PlayCanvas PLY Parser 解析和结果。
- `r1a_prepare_mask.py`：从已有 PNG 生成临时二值 Mask，不执行检测模型。
- `r1a_single_view_lift.ts` / `r1a-single-view-lift.json` / `r1a-single-view-lift.log`：原版 SplatGrid/liftMask + Studio11 Camera 单视角测试。
- `r1a-npm-ci.log` / `r1a-npm-build.log` / `r1a-lift-build.log`：环境安装、构建与独立 Bundle 的原始输出。

复现步骤（仅修改 /tmp 与本任务派生日志；再次运行时注意覆盖 **本任务输出**、不覆盖 WAR-121 原始文件）：

```bash
git clone --depth 1 https://github.com/risenW/segment-3gs.git /tmp/war126-segment-3gs
cd /tmp/war126-segment-3gs
git checkout d5b6e67d7610473d532f4a866fe4009806732e43
npm ci
npm run build
node /home/sean/projects/canvas-lab/docs/validation/WAR-126/r1a_playcanvas_ply_parse.mjs
python3 /home/sean/projects/canvas-lab/docs/validation/WAR-126/r1a_prepare_mask.py
./node_modules/.bin/esbuild /home/sean/projects/canvas-lab/docs/validation/WAR-126/r1a_single_view_lift.ts --bundle --platform=node --format=esm --outfile=/tmp/war126-r1a-single-view-lift.mjs
node /tmp/war126-r1a-single-view-lift.mjs
```

## R1a 验收与下一步

**通过**：给定已知 Studio11 采样 PLY 与相机、Mask，能用固定开源项目的真实解析与 lift 逻辑在 CPU 上获得 3D Gaussian 子集，坐标和投影误差通过明确数值检查。

**尚未验证**：真实 WebGL viewer 场景显示、Gaussian 椭球方向与颜色的视觉正确性、完整5M加载性能、真实推理/类别语义、跨视角对象身份、房间/门洞地图、尺寸/遮挡鲁棒性、Collider/Agent API。

**下一阶段建议**：R1b 应先基于 WAR-121 已有七帧和 mask 运行多视角投票及深度约束敏感性对照，目标优先桌子、椅子 A/B，衡量稳定性/误并/漏检/空间中心；独立小规模浏览器视觉 smoke 可用于验证坐标/外观，但要明确资源边界和不更改现有 Canvas 服务。SceneMap 的 room/portal 仍需要粗几何/空间拓扑补充。

本轮未做 Git commit（当前仓库分支服务 WAR-35 且存在大量其他任务工作树改动）；成果现在保存于 Eric 本地，不能宣称已异机备份。
