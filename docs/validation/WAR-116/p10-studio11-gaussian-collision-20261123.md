# WAR-116 / P10 · Studio11 3DGS → PlayCanvas碰撞体最小实测（2026-11-23）

## 边界
- 用户授权尝试社区现成方案解决高斯场景摄影机/人物导航，优先PlayCanvas SplatTransform与KIRI Blender Gaussian Collision。不渲染视频、不修改Studio11源工程、不做语义识别模型付费API。
- Eric Blender5.3真实现场 Studio11：5,000,000 个PointCloud splats，position、radiance:base(float4含opacity)、scale(float3)、rotation(quat)；源数据世界矩阵绕X旋转，需转坐标。官方Blender5.3暂不支持直接Gaussian PLY导出。https://projects.blender.org/blender/blender-developer-docs/commit/68fbd9c84a57d623c4e81de7c791545287c3c51d

## 真实执行
1. 编写 bpy+numpy 独立导出脚本 `docs/validation/WAR-116/p9-portal-route-20261123/export_studio11_gaussian_sample.py`，每10个抽1个共500,000 splats，保留位置、scale、rotation、radiance、opacity，世界矩阵应用于位置与四元数旋转；scale编码为log、opacity编码为logit，形成标准Gaussian二进制PLY（约34 MB）。导出4.581秒；PLY SHA256 `397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba`。
2. 在 `/home/sean/.cache/war116-splat-transform/`隔离安装官方`@playcanvas/splat-transform@3.12.0`，未全局安装；`--info json`返回`gaussian:true`、`numGaussians:500000`、SH bands0。
3. Hive资源确认eligible/ComfyUI无排队，取得临时GPU租约 `9391bd7f-497e-460b-9b11-4799a9720ce5`。在90秒超时保护下执行：`splat-transform Studio11_500k_sample_world_gaussian.ply Studio11_500k_raw.voxel.json --voxel-size 0.15 --voxel-opacity 0.1 --collision-mesh`。日志`docs/validation/WAR-116/p9-portal-route-20261123/splat-transform-collision.log`。结果**EXIT0、51.040秒**、gpu42.6MB工具报告；输出.voxel.json(649B)、.voxel.bin(10.7KB)、.collision.glb(224.2KB)。租约已释放，occupancy={}。
4. 用Blender原生GLB import导入Studio11副本，发现PlayCanvas engine voxel/glTF与Blender的坐标系不同，未校正bbox发生X翻转和YZ错位。按PlayCanvas体素坐标文档用逆变换T:(x,y,z)→(-x,-z,-y)把Collision GLB对齐Blender世界，保存独立Blend。依据：https://developer.playcanvas.com/user-manual/splat-transform/voxel-format/ ；校正前后和camera距离数据分别保存为mesh_import_inspection.json、aligned_collision_check.json。
5. 修正后代理bounds x[-4.425,6.825],y[-3.075,3.375],z[-0.375,2.925]；Studio11原5M对象world bounds x[-4.448,6.729],y[-3.511,3.703],z[-1.226,3.176]。网格为6320顶点、12760三角面、19140边、boundary edges0、non-manifold0（闭合流形），GLB SHA256 `2823114a1a7c0f068a35457c280323644281f3e2047f9a096fd7f1496fa244a7`。
6. Studio11原有141帧摄影机路径到生成网格最近表面最小距离0.62213m、均值0.779m，7采样帧跨度0.62～0.91m。该数值只代表最近表面距离，**不等于**路径内外、无遮挡、门洞/墙体精确、导航通行成功。500k是稀疏抽样且体素15cm，目前只能标记粗代理、不可拿来正式自动避障验收。
7. 为用户打开独立Windows Blender 5.3 GUI工程 `I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/WAR116_P10_Studio11_GaussianPlusAlignedCollision.blend` (GUI PID5956；标题已核实)。可在Outliner选择 `WAR116_P10_Studio11_GS_Collision_500k_Aligned`，对象为Viewport Wire，hide_render=True；原有Studio11源未修改。此工程SHA256 `9e4cbfff4351abe1c15376a580c144d1e4dce79324bb9bfdb4c7bd6722c74112`。
8. 检查KIRI独立`Gaussian Collision + Walk Mode`产品页 https://kiriinnov.gumroad.com/l/gaussian-collision 返回HTTP200，说明产品存在；文件需经Gumroad分发，尚未取得可独立安装的ZIP，因此**未安装，未与SplatTransform形成效果A/B**。其独立Gaussian Collision插件不应误当开源KIRI 3DGS Render插件。

## 输入输出与复制
- PLY/GLB/二进制Voxel/原始实验回执/独立Blender副本：`I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/`。
- Python脚本与原始logs：`docs/validation/WAR-116/p9-portal-route-20261123/`；本报告作为总结，不覆盖原始证据。GUI接入现有 Blender而非渲染。
- 语义理解（`客厅/门/桌子/沙发`）仍**未验证**；目前GLB一个匿名Mesh对象不含对象实例标签，不得把碰撞成功认作语义识别成功。

## 下一轮必要验证
- 在用户可见Blender对照中确认碰撞面准确吻合Studio11地面、墙、门洞和大型家具；接着提高至全量5M/更细voxel并对比质量、耗时和误判，尤其检查封堵门和薄墙的问题。室内fill/carve先确定真实seed点，不凭空执行。
- 在几何验证前后分别跑路径内/外、碰撞或胶囊clearance，并从具体场景标注门、厨房/客厅、桌、沙发。语义可用多视角视觉方法但不要把高斯原始数据当已提供实例标签。