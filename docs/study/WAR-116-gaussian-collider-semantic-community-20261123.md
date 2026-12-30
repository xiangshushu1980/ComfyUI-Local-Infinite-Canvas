# WAR-116 · 3DGS 碰撞与语义识别社区研究（2026-11-23）

## 已核实事实
- Blender 5.3 原生支持 3DGS 导入、PointCloud、Geometry Nodes及渲染；不自动提供Game-ready碰撞网格和有名字的房间/物体语义。来源 https://developer.blender.org/docs/release_notes/5.3/rendering/
- Eric Studio11源blend实测仅 Studio11_Gaussian_5M 500万点PointCloud与DirectorCamera，没有墙、门、桌子作为独立碰撞Mesh；不能假定AutoCam可以据此寻路。
- Eric本机 Blender5.3 addons目录只有blender_mcp.py；未安装KIRI Gaussian Collision，WSL无splat-transform，全局npm列表无@playcanvas/splat-transform；在已查WAR105/116源目录及BlenderAssets范围未找到 Studio11 PLY。本轮未安装、未GPU生成。

## 社区可直接利用的技术
1. PlayCanvas 官方 splat-transform：从Gaussians PLY经filter-cluster/voxelize/indoor-fill/seed capsule carve，输出体素.voxel.json/.bin及三角碰撞网格.collision.glb。可将GLB导入Blender作为隐藏导航代理；体素生成需要GPU环境验证，实际室内门洞可能被错误封闭。https://developer.playcanvas.com/user-manual/splat-transform/collision/
2. Blender免费KIRI Gaussian Collision / Walk Mode插件（针对5.3 Alpha）：https://kiriinnov.gumroad.com/l/gaussian-collision ，作者声明为快速实验项目并不保证持续修复，正式5.3兼容、生成Mesh能否API控制尚未验证。https://www.reddit.com/r/blender/comments/1wl586n/free_gaussian_splat_collision_and_walk_mode_addon/
3. UNIGINE引擎GaussianCollisionGenerator：体素化高斯、清理后polygonize生成collision代理Mesh，不是Blender插件。https://developer.unigine.com/en/docs/latest/code/plugins/gaussian/
4. KIRI 3DGS Render中的 GS to Mesh Shadows 是阴影代理，不应直接视为有碰撞的导航Mesh。

## 语义识别是单独的能力
- 当前整个Studio11 3DGS对Blender而言是一个PointCloud对象，没有直接的Room/Table/Door对象树；碰撞Mesh即使生成也不会天然知道哪些网格属于桌子、门或客厅。
- Muse Harness Blender插件实现高斯+SAM 3.1：指定如 table、chair、door 等名词→16视角分割、多视图投票→拆分命名的3DGS对象。使用外部Meta Model API，不是纯本地且未测试。https://github.com/biomathcode/meta_blender_ai_plugin
- auto-splat-seg社区研究：Qwen视觉推理房间类别/物体清单 + SAM3 → 多视图3D对象实例；运行环境和4090适配未验证。https://github.com/alexmoed/auto-splat-seg
- OpenSplat3D及ObjectGS提供语义高斯研究基础，但不等于成熟的Blender一键插件。
- gaussian-splat-to-blender-nodes 是 Agent引导的对象级重建Skill，而非无人工、无模型的一键转换。https://github.com/gokayfem/gaussian-splat-to-blender-nodes

## 下一步建议
- 优先碰撞候选: splat-transform CLI与KIRI 5.3实验插件小规模对照；不急于全Mesh/Game-ready重建。
- 优先语义候选: 用真实Studio11测试厨房、客厅、门、桌子、沙发5类多视图标签，记录置信度和Blender Empty/Collection位置；绝不把置信度不足的语义当作已识别。
- Studio11当前缺可复用原始PLY，需要先核实数据来源或研究从5.3 PointCloud安全导出兼容PLY，检查高斯属性和尺度。没有原始文件时，不要假称 CLI 可直接输入该blend。
- 成功必须独立验证：A→B通过门洞且不穿墙，以及Agent可用物体和房间名称稳定定位，不靠每次写死坐标。
