# WAR-189 Previs · P1c · 摄影机与运镜
日期：2026-12-13。P1c 静态源码及历史实测复用审计完成；本轮未启动 Blender、GPU、其他模型、安装或修改生产代码。用户确认 Blender only、最低必要表现精度与最高拍摄意图忠实度；当前 Chat 驱动基础，后续 Astra M/Qwen4 足额尝试；不提前使用 B00。

## 外部工具实际接口（公共 main，实施前固定提交）
- https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-previs-storyboard/scripts/bx_previs.py ，place_camera/build_shots：主体 root 位置/height/eye_z，按画幅、size、lens、azimuth、height 求初始相机；也接受明确 loc/aim。水平36mm sensor，估算距离=可见高度*lens/sensor_height；主体水平散布扩大覆盖范围，但未求解不同深度的实际轮廓、障碍/墙体、前后遮挡、越轴或叙事构图；fit=all 仅采样同名机位对应镜头起点，而非逐帧。build_shots 根据 shot id 删除同名 marker，复用全局同名 Camera，重复使用同一机位可能联动修改；只需要局部改镜时不全量重建。依赖 Previs mannequin 自定义 height/eye 等属性，不能假设 Blockout jointed 直接兼容。
- https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-blockout/scripts/bx_blockout.py ：lens_for_coverage 按固定距离/覆盖高度求焦距，默认14–85mm clamp；已指定焦距不可静默替换。rail_camera(shot,points,target,follow,target_offset,lens,cyclic...) 生成 Bezier curve→Follow Path dolly→Track To aim→Camera，目标可 parent 到人物，位置与朝向分离；key_rail(dolly,keys) 替换 offset_factor 曲线并 auto-clamped Bezier，适合单镜局部调整。注意不是保证等物理速度，曲线路径可穿墙，默认 easing 可能不忠实恒速或急停，follow target 不自动实现相机相对移动；重新建 rail 时既有目标 parent、集合重复链接、同名对象风险需验证。作者建议越过末帧继续运动，不是本研究默认规则。近垂直目标可能出现 Track To roll 不稳。
- bind_cuts(cuts,scene) 清除 CUT_ 前缀 marker 并创建新 marker，不校验所有输入再删除；只能在隔离场景、先检查镜头存在/时间范围/同帧冲突后使用。cut_list 读取实际时间和首末焦距。audit_cuts 逐帧检查位移/焦距跳变、切换前后帧；默认 lens step/median jump 阈值属于启发式，可能误判计划内变焦/快动/极短镜头/同机位连续切；未绑定普通叙事 marker 不必报失败。audit_frames 默认1起始整数fps及分辨率严格检查，不把工具默认强加拍摄本。
- Blender 5.3 官方 marker https://docs.blender.org/manual/en/5.3/animation/markers.html ，Follow Path https://docs.blender.org/manual/zh-hans/5.3/animation/constraints/relationship/follow_path.html 支持路径与追踪约束组合。无需专用新引擎。未独立运行 Scenario；兼容、幂等及耗时待 P4。

## Eric 既有证据（本轮只读）
canvas-lab/docs/validation/WAR-116/p0-free-camera-20261122/README.md 与 p2-camera-motion-20261122/README.md、p8-viewport-motion-20261122/README.md。
- AutoCam 2.1.1：历史真实 camera_to_curve→build_camera_rig→bake_autocam，141帧75°弧，逐帧保存重开无插件一致；合成90°测试 Blender内部0.21s、真实5M GS副本构建1.88s，均不含进程/Agent/MCP/审阅；74.18s是960x540 EEVEE 141帧GS渲染，非白模速度。Bake会排除原 Rig collection，重编前重新启用，保留可编辑 rig 和原生相机。
- Add Camera Rigs 1.9.2 已实测 DOLLY/CRANE；Crane_Height.scale.y 和 Crane_Arm.scale.y 驱动，非 location.z。优先只在有实际 Rig 价值时用，不默认所有镜头套 rig。
- WAR-116 P4 已真实构建 Dolly、Crane、Truck、Pull、Pan/Tilt、Follow 六种，141帧重开无插件通过；P6 CHILD_OF+TRACK_TO 真跟拍逐帧 bake，位置误差0。故不需重复从零开发运动基础。MCP live operator 尚未验证；3d AGENTS MCP-only，不绕开。
- 既有 P2/P3 缩环绕75→45°、移动Aim仍有后段墙遮挡；P5 25°有所改善。此为历史5M GS真实媒体，非此次白模；说明轨迹合法不等于构图可用。P8 用户反馈水平推进太弱，实际0.6882m/5.833s、22mm、距离变化26.04%；技术参数通过但视觉不达意。35%/0.2m/s只是该历史测试启发式，不能作导演通用阈值；本次严禁自动增强刻意含蓄的推进。
- 3d/production/blender/scene.py 现有 camera location,target,lens,poses 直接关键帧机制；不直接启动其 CLI。
- 3d/.agents/skills/blender-camera-framing-qc/scripts/camera_framing_qc.py：实查 v0.3，逐帧投影 evaluated bbox corners，记录 lens, matrix_world, shift, bbox/margins/occupancy；没有遮挡、深度可见性判定，Empty只测一个点、不能直接测整代理；特写裁切是意图，按镜头选择 targets/阈值，不强制整人入画。camera_motion_summary.py 离线读矩阵，给路径长度、角/线速度和焦距变化；不设美学阈值。camera_cut_qc.py 每帧查相机分配、同帧marker冲突；只读且恢复 frame/subframe。WAR-96/015 已有历史 BVH/raycast，作为必要遮挡与路径检查参考，不重建通用物理系统。

## 候选最短执行路线（待 P3 用户确认）
C0 固定：明确 loc/target/lens 直接 native camera；仅景别/方位不明确时 Scenario place_camera 或简单投影辅助，记录执行假设。C1 简单运镜：原生 location/rotation/lens key 或 target constraint；推拉不等于zoom、pan不等于truck，忠实插值、时长与停顿。C2 曲线/环绕/跟拍：优先对照 Scenario rail 与已装 AutoCam；Add Camera Rigs 是可选补充，不叠加不必要 rig。用一个稳定 shot id/相机名，连续同机位按需共享，明确局部变更影响范围；默认不修改人物、道具和其他镜头。统一场景时间轴 native camera markers；跨场/变换剪辑映射使用已有 VSE，P1d 深查。无需新 schema/复杂抽象。
验收：逐镜起/中/末帧及切换前后；构图/视线/轴线/遮挡根据原拍摄本视觉判断；只在需要时做逐帧轨迹、bbox、碰撞 raycast。相机局部变化前后比较非目标镜头的 evaluated world matrix/lens、人物/道具状态及切点；如共享相机必须显式声明影响或复制独立相机。保留假设及版本文件，不擅自修正导演意图。
P4 候选独立小场景：固定双人镜、短推、曲线或跟拍任选实际需求；局部调整单镜焦距/路径或目标，再对比其他镜头不变。记录首次建镜、修改耗时、工具调用、可得 token、预览成本、画面忠实度；不提前承诺秒数。P1d 下一步：实际可用 Workbench/视口/低分辨率预览、marker vs VSE、剪辑点/局部重渲及预览视频证据；仍 Blender-only，不安装/GPU/其他模型。

