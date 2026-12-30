# WAR-121 R3e · P3 Fill / Carve / Clearance 审查中断记录

> **状态：未完成的工作记录，不是 Astra 的正式 P3 审查报告或结论。**  
> 由协调器在 Codex usage limit 中断后，根据已完成的只读命令输出与保留日志提取，供恢复时继续。

## 1. 执行信息

- 主审模型：`gpt-6.2-astra` / High
- Codex session：`01a2307b-e20b-7672-930b-61c11dc01f92`
- P3 turn：`01a2308f-781e-7180-94fd-a3e740f3de29`
- 完整事件日志：`logs/phase3.jsonl`
- 中断：Codex 返回 `You've hit your usage limit ... try again at 6:30 PM`。没有写出正式 `03-fill-carve-clearance.md`，没有 P3 verdict。

## 2. 已完成的只读检查

### 2.1 原始报告中的阶段结果

R3e 报告第 132–172 行记录：
- External-fill 半径 0.15 / 0.30 / 0.45 / 0.60 / 1.60m：每个候选在 fill 后均为路径 169/169 free、门洞 90/110 free；carve 后路径均 0/169 reachable，门洞 4/110 free。
- Clearance 拆分：无 clearance 169/169 路径 free；仅水平 box (X/Z radius2) 为 156/169；仅垂直 box (Y halfExtent6) 已为 0/169；完整 box、horizontal disk + vertical box6、true capsule 均为 0/169。
- 地面附近 PC-Y layers 7/8/9 occupied 数为 4,421 / 4,641 / 3,359，层中心约 -0.075 / 0.075 / 0.225 BU；人物中心路径约 PC-Y 0.85 BU。
- 临时将人物中心提高至 1.10 BU 后为 156/169，但脚底约离地 0.25 BU。
- 全局删除地面附近三层后，诊断性 true capsule 测试可使路线 169/169 reachable、门洞 30/110 reachable；此方法会误删桌腿、椅腿等低矮障碍，不能作为修复。

### 2.2 CPU 模拟与上游 carve 结构

已读取 `analyze_3d_cpu_reference.py:166–238`：
- fill：`half=ceil(radius/RES)`，对 filtered occupancy 执行 box dilation，再执行 boundary flood、interior seed fill 和 crop。
- carve：`rx=ceil(0.28/RES)=2`，`ry=ceil(1.70/(2*RES))=6`，`rz=2`；对 filled occupancy 执行 box dilation，若 seed 被阻塞则按 expanding cube shells snap，随后 6-neighbor flood，再对 visited 做第二次 box dilation。
- 上游 `carve.ts:38–80` 使用相同形式的 `kernelR=ceil(capsuleRadius/voxelResolution)`、`yHalfExtent=ceil(capsuleHeight/(2*voxelResolution))`、`gpuDilate3`、nearest-free seed、two-level BFS 和 visited dilation。这个生产 kernel 是轴对齐 box dilation，不是真正 capsule；true capsule 是 R3e 另做的诊断对照。

### 2.3 路径与门洞采样

只读脚本检查输出：
- P3 route 有 169 个动画帧样本，但投影到 3D voxel 后只有 24 个不同路线 voxel（PC-Y index 13），相邻帧 145 次留在同一 voxel、23 次发生 voxel 转换。因此 169/169 是帧样本通过率，不是 169 个独立空间位置。
- Door cross-section 为 110 个采样点；采样 source-Z 约 0.075–1.575，source-Y 约 -1.65 至 -0.30。
- 当前 CPU route center 高度通过 `actorPath_z_plus_0.85m_capsule_center` 规则得到；原始 Blender actor path 的 Z 约为地面基准 0，因此 +0.85 对应半身高 1.70 的 capsule center，但仍须明确这是 proxy path 约定。

### 2.4 地面层与路线交叠的只读 witness

已执行的小型数组检查输出：
- PC-Y layer 7：169 个 route 帧、24 个唯一路线 voxel 被占用；
- layer 8：同样 169 帧、24 个唯一路线 voxel 被占用；
- layer 9 单独：0；
- layers 7/8/9 合并：169 帧、24 个唯一路线 voxel 被占用。
- 仅 layers 10–19：0。
- box 路径 169/169 被阻塞；true capsule 路径 169/169 被阻塞。诊断输出还显示 box 有 13 个 outside-band witnesses，capsule 为 0，提示 true capsule 路线阻塞全部落在 floor-band 证据范围内；门洞仍有其它 outside-band witnesses。
- Seed indices 两组分别为 `(52,13,32) → (20,9,16)` 与 `(51,13,24) → (19,9,8)`，日志尚未完整说明其实际/校正 seed 对应顺序。

以上是现有数组与脚本的观察，不等同于证明这些 occupied voxels 都是真实地面。

## 3. 必须保留的适用范围限制

P3 原始输入资料显示：
- PLY header：500,000 Gaussian，注释为 Blender 5.3 PointCloud 的每第 10 个 source splat，即从 5,000,000 Gaussian 中抽取的 10% 样本。
- 坐标 schema 为 Blender world、Z-up、BU；`studio11_r3e_cpu.meta.txt` 明确标注 BU，未独立校准为米。
- `p3_cpu_routes_v2.json` 状态为 `PROXY_PATHS_PASS_NOT_PHYSICAL_NAVIGATION`；floor support 来自 500K splat 的 2D 推断，没有 physics-confirmed floor mesh；并将 table top 当作 full-height occupancy。
- `p3_blender_report_follow.json` 使用 `P3_Floor_LocalSupport_Inferred`，且明确说明 floor 仅局部采样，完整真实墙体、桌腿、椅子、沙发未重建；kinematic rigid body animation 不是 Bullet response simulation；粗 BVH proximity 不能证明完整物理导航。

因此 floor-support 是有较强数据支持的首要机制假设，但尚不能称为经真实地面网格或完整场景碰撞验证的物理根因。

## 4. 恢复后 P3 必须完成的审查问题

1. 核对 Python `box_dilate`、boundary flood、6-neighbor BFS 与 pinned TS/GPU 的精确语义；确认 `gpuDilate3` 分块 halo 没有改变 box 结果。
2. 核对 true capsule kernel 的数学定义：height 是总高度 1.70 BU，centerline half-height 应为 height/2-radius；检查是否与实际 capsule 轴向、体素采样点一致。
3. 验证 layer 7/8 是否确属地面 support，而非家具或其它低障碍；利用原始 500K splat 属性/法线/位置证据，避免只凭高度带推断。
4. 评估 route 169 帧 / 24 unique voxels 的覆盖度，R3f 应使用独立空间采样点和明确的门洞/障碍几何。
5. 设计最小 CPU-only R3f 对照：保留原 occupancy；单独标记 floor-support；仅从 obstacle set 排除经局部平面/连续支撑判定的 floor voxels；对同一 1.70 BU × 0.28 BU capsule 进行碰撞；显式加入/保留桌腿等细长低障碍的测试夹具；比较无 mask、全局删层、局部 floor mask 三组。
6. 不得将全局删除 layers 7/8/9 作为生产方案；不执行 GPU、Blender、H3 或生产修改。

## 5. 当前状态

P3 只读资料、源代码和小型数组 witness 检查已完成一部分。未形成正式发现分级、未完成 floor-support 根因裁决、未形成 R3f 放行建议。恢复时继续同一 Astra session，先读本文件和 `STATUS.md`，再补齐正式报告。
