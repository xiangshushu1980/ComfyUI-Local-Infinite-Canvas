# WAR-189 Previs · P1b · Blender 极简代理与快速建场
2026-12-13；P1b 静态研究检查点，未运行或冻结方案。
用户已确认最低必要表现精度、最高拍摄意图忠实度；Blender only；当前对话 Sol M 研究，后续 Astra M/Qwen4 足额对照。B00 文字冻结后才共同核验。主线不阻塞，安装、Blender/GPU、高成本模型及生产变更仍另行确认。

## 新候选 Scenario Blender Blockout
源码与文档（public main，实施前锁 commit/许可证并做安全审阅；Skill 标 MIT）：
- https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-blockout/SKILL.md
- https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-blockout/scripts/bx_blockout.py (758 lines)
- https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-blockout/scripts/bx_kits.py
- https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-blockout/scripts/examples/ex1_watchmaker.py
- https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-blockout/references/cast.md
此 Skill 的原目标是 render-to-real 引导视频，非导演审阅；只借用本地建场/人物/检查，不能将其默认密度、镜头统一焦距或视频优先于文本规则移植，也不调用 Scenario 云端插件/付费生成，不假设 H3 会忠实跟随引导视频。
- B.guard(expected_file,scene) 检查当前文件/场景；B.make_scene(name) 对有 ownership tag 的场景 get/create 并改变所有窗口 active scene，须隔离 MCP；B._own 拒绝未拥有同名 datablock。B.park 隐藏默认对象，B.stage_backup copy=True；固定路径可能覆盖，不视为版本管理。名称全局，重复调用仍可能有 link/已存在对象问题（box 无条件 link），不把作者 get/create 声明当幂等已验。
- B.box(name,size,location,rgb,coll,parent) bmesh 原尺寸、中心原点，父对象下 local 坐标；P.prop 为底中心，两套不混用隐式坐标。K.Parts.add/to_object 组合简单几何，K.building 有 rough/shaped/detailed，rough 一盒，详细外立面不等于室内门洞。室内仍以地面、分段墙、门洞、桌椅等少量几何为主。
- K.figure(name,height,location,facing_deg,rgb,style,features) 根在脚、local -Y 朝前；0度朝-Y、90度朝+X。capsule 一体；featured 增身份/道具；jointed 13刚性部件；mannequin 灰色 armature。jointed/mannequin 共关节命名；K.pose(fig,frame,**joints_deg) 可用少量角度直接关键帧。不默认全部用65骨或动作库。已有 figure 通常拒绝换 style（capsule/featured 例外），故对照新名/独立副本，不能宣传随时无成本切换。
- K.walk_path(fig,[(frame,(x,y)),...],stride,step,bob,scene) 自动朝向路径，胶囊可关闭 bob；关节/rig 每帧脚步解算，默认 stride 0.42*height；长步仍滑、地面默认水平。自动朝向可能与回头/倒退/侧移的导演要求冲突，需保留独立 yaw/头向控制；首帧取后帧朝向。path 线性插值，同点停留。仅为程序运动示意，不是演技，也非自动复杂避障。
- Watchmaker 示例实际源码有坐姿（root z=seat-0.47*H，腿角度）、头躯干手关键姿态、表/放大镜 parent 到前臂、推镜；作者示例，不是本机验证。可说明少量关键姿态能表达手持/坐/看，不必精准抓握。
- B audit_frames/cuts/intersections/ground/state_audit 等已公开接口，P1c/d 再读相机与渲染实现。raw URL 获取失败，GitHub blob/Skill及关键函数可读；未独立复核测试运行、成本或5.3兼容性。

## 本地复用
3d/.agents/skills/blender-prop-motion/scripts/{author_transform_motion.py,compose_nla_transform_layers.py} 已有 object-local transform key、NLA ADD/REPLACE，拒绝 active Action 等，历史5.2.3 probe；可用于人物 root/刚性道具，但首次建场首选直接工具，不额外封装。
3d/.agents/skills/blender-pose-blocking/scripts/author_pose_blocking.py：需要同rig完整 base pose 与每骨 loc/rot/scale，拒绝已有 Action/NLA/driver，不解 IK、不自动生成 pose。较重，只有确有特定表演要求才启用；本地 .production-runs/pose-blocking-skill-r001-20261025 存在，未重验。
canvas-lab/docs/validation/WAR-96/experiment-014-dining-props/build_014_initial.py 真实历史脚本已有 block、make_chair、camera，手工构造分段墙/门洞/桌腿、椅子 root；但 run 强依赖 Qwen/DA3/冻结 JSON，不能整脚本直接复用，也不需要重跑图像重建。仅参考几何函数与历史坐标。WAR-72/war72-blender-round3.py 与 WAR-96/015 有代理/路径/碰撞代码，非通用现成接口。所有 Blender 操作遵守 3d AGENTS MCP-only，不绕开。

## P1b 候选路线
最低足够抽象，不只最低面数。默认优先带头/胸/朝向的 jointed（近中景、坐站、转头），胶囊适用于远景/单纯空间轨迹，featured 用于身份/关键道具；mannequin、UAL 按需升级。不要求画面拟真。站、坐、走、转向、停留准确到时机与关键姿态即可，H3 细节不视作已经验证。前后场景使用同一坐标、尺寸、道具状态；假设尺寸明示，不能当真实生成场景约束。墙有真门洞、桌有腿/下方可见空间，不用整盒遮掉关键空间；不随镜头删除墙或移物。若导演本未规定空间尺寸，记录为可替换假设。
最小路径：读取拍摄本→列相关空间、人物和关键道具→调用 B/K 或 P 的少量 helpers→顶视与关键帧核查→复用同一场景所有镜头。使用普通 bpy/短脚本批量操作，非每物体独立 MCP 往返；对同一对象增量 key/transform，检查未请求对象不变。不预建新 schema、通用资产系统或 Canvas 集成。
P4 比较候选（待 P3 确认）：同一独立小段，最简原生 bpy/既有 helper 对比 B/K；胶囊和 jointed 仅在有审阅价值时对照，保持相同机位/时间/空间；记录首次布置、局部修改、调用数量、可得 token、遮挡/空间错误、误判、未模拟内容。不虚构性能指标。
下一 P1c 摄影机：已有 AutoCam/Add Camera Rigs、native key/markers、Scenario build_shots 与 blockout camera/rail/track API；比较高层操作、空间忠实、局部修改及 camera audit，官方 MCP 按实际差异核查。P1d 动态预览和剪辑。当前无运行、安装、GPU、业务修改；未冻结最终代理类型或实现。

