# WAR-189 Previs · P6-0 工具与执行原语审计
2026-12-13。用户批准最后效率优化阶段。回读确认上一P5e-3 Linear写入实际存在，权威报告及最终优化候选SHA一致。P5c/d全片制作对照仍延期，P5e保留五项共享审阅知识候选，不修改正式Skill。
## 现有能力（只读源码/文档/既有E01/E02实证）
- Scenario pinned vendor bx_blockout.py SHA fd5011762c6c58b51495a21522be6d572d47dd574510eedba47c0e1742a3e95a，bx_kits.py SHA 17cc4ea523106604c07327a291a921cdff2c20636896d2d8b84724fff7c9a992。B.box/make_scene/collection/rail_camera/key_rail/bind_cuts、K.figure/pose/walk_path已用于实际灰模。walk_path自动朝向、根高度、步态及手臂摆动，可能与手部既有动画冲突，不当作通用无副作用动作。
- 当前 .agents/skills/blender-prop-motion/scripts/author_transform_motion.py 与 compose_nla_transform_layers.py 支持显式刚体局部变换和NLA层；前者拒绝既有动画数据，后者不支持活动Action，不可盲覆盖历史动作。blender-pose-blocking 只支持已有同rig完整Pose Asset，不生成姿态、IK或接触；E02 jointed不是同rig Pose Asset流程。
- camera-prompting及camera_cut_qc、camera_framing_qc 负责显式相机和投影包围盒，不评估实际像素遮挡。Scenario audit_occlusion是头部单点射线，audit_intersections是采样世界AABB粗查，非完整网格碰撞；audit_distance/ground用于明确假设下机械证据。
- animation_qc面向已有Armature及指定骨骼端点/地面，不能直接替代jointed对象接触审计。scene-review capture_review_views支持命名相机/临时俯视、固定帧、对象变换记录和渲染；reference_compare为配准与对照，不是语义合理性判断。
- animatic_compile/animatic_qc支持同FPS帧映射、VSE相邻Cross及时间线QC；当前简单固定镜头仍用原生timeline markers，VSE按需。production.layout有受限布局/关系合同，不为已有灰模强制换格式；完整场景、动画创作与成片编排不在生产CLI已实现范围内。所有实际Blender操作遵守现行AGENTS，只走已授权MCP；不采用历史文档中的直接启动Blender路径。
- E02 v1/build.py中的arm/local/interp/等为试验私有方法，后段沿用双关节求解；伸手/拿取/交接/坐下/功能门窗组合动作没有已验收通用原语。不要将接触零误差作为默认目标，不现在建设通用动作库。现有项目git工作树有大量其他在途修改，不清理、不提交、不覆盖；审计为本次快照，不是正式工具发布。
## P6-0 实际机械检查
实验目录 /home/sean/projects/3d/.production-runs/war189-previs-optimization-p6-20261213/ 。从原E02全片Windows临时渲染目录（实际1248帧仍在）复制720–731十二帧，逐文件比对原SHA一致。调用现有render_sequence_audit.py，12/12解码、640x360 PNG、无漏帧/重复/异常，status pass_with_limits，CPU wall .14s，无模型调用。sequence.json SHA b0a9363a2aee7c27a87daf105d7a9ef2ff2971bf4dfb884e1ff96dd33571f9ef；sequence-audit.json c5b1371da53eb07c6c5072f581ba570ffa0b02d995c262eb49f2f629b69d6696。首次命令使用python发现未安装该别名，改用python3成功；未修改环境。只证文件完整性。当前正式Blender inspect仍blocked，GPU正由WAR-180-R5-comfy共享租约占用，不干涉WAR-180验证、不启动Blender或H3。
## P6-1 最小协作实验候选（下一检查点）
选择E02 SH06窗户功能修正这一局部任务，而非完整拍摄本重做。用原窗洞2.2m/已审阅场景及剧本约束，做独立局部资产验证工程；保留 E02-review.blend SHA 28e7f989a5de3de3aeb5f85a3b3b036c7b5ad70a714ba5b3b8c7ee78ba7e0b77 不动，不回写全片。只验证全开→停住留可递巾开口→理论全闭的三状态、合理滑轨/墙体避让与运动路径；最终全闭只是功能测试，不是新增导演动作；不重建人物、不精修接触、不输出完整视频。
主Agent（Astra Medium）根据冻结局部输入提供简洁明确的几何/状态/活动范围/验收交接（不规定唯一方案，不提供完整实现代码）；执行Agent先选择Sol Medium作为较低成本执行候选，在独立会话按交接复用B.box与刚体变换工具实现；若有必要再评价Luna/Qwen4，Qwen4需另行核实与GPU互斥、不可假设并行。程序负责客观核验、文件和路径检查、最少状态采样；主Agent复核客观数据及真实三状态图、分类缺陷/未知，给最多一次必要局部反馈。仅通过已确认的生产/合法资源准入MCP执行；若阻塞则停止Blender，仅保留规划及可验证准备，不绕过。以完整局部交付、可理解交接、证据正确、是否存在明确阻断、实际各段wall/usage/工具/返工和协调开销判断可行性。暂不承诺成本优于单Agent；如需要严格效率对照，后续仅同局部任务等条件单Agent基线，另行判断额度，不使用此前完整E02耗时作同条件基线。正式模型分工/接口/Skill仍待实测决定。
