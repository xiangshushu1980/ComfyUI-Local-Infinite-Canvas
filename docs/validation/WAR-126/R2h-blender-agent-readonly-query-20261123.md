# WAR-126 · R2h｜Blender Agent 只读 SceneMap 查询 Demo（2026-11-23）

## 1. 阶段验收及边界

**PASS：Eric 本地只读候选查询Contract、9组正负例回归，以及真正 Blender 5.3.0 Windows 独立后台进程调用查询结果并通过 mathutils 距离复核。**
**NOT READY：Canvas Agent→Blender MCP live联调、真实Blender生产场景中对象注册/查询、AutoCam导航、真实可见性/避障、3D物理几何、物体身份及像素完整GT。**

Canvas基础服务现场检查均active，Canvas Agent /health返回ok=true但 hasCanvas=false、clients=0，Blender MCP status=ready不等于执行过Blender live tool。这轮不触碰画布、服务、生产 Blender 工程，也没有ComfyUI/GPU任务。

## 2. 已验证数据来源

输入使用R2g冻结的 r2g-baseline-and-filter-qa.json 的0.40 BU candidateClustersAfter及 r2g-unverified-structural-hierarchy.json，均来自Florence-2 + SAM2.1 Tiny→segment-3gs真实高斯回投及保守类别过滤，不用WAR-105 S3旧人工锚点冒充自动模型结果。

输出共 **15个未证候选区域**：石桥1组（6视角），石灯笼3组（6/5/1视角），竹篱笆8组，屋檐3组。所有 candidate 有源 observation IDs、estimatedCenterXYZ_BU、观测数、不同相机位置数、最大候选射线夹角、证据等级；三维估计位置不代表物理中心、BU未校准为米。正式 objects/rooms/floors/portals/colliders 均为空。

## 3. 实际查询输出

脚本：r2h_blender_agent_readonly_query.py。提供 find、nearest、camera-target、structures、navigation、collider、room、floor、portal 只读动作，中文 aliases；来源SHA与物理/置信/未证风险随查询传出。

样例 “石桥附近的石灯笼”：锚点bridge-01 ([-1.917696,-0.254563,-0.581277] BU)，按预测中心三维距离返回：
- lantern-03 0.6432 BU，5视角，multi_view_tentative；
- lantern-01 1.1670 BU，6视角，multi_view_tentative；
- lantern-02 2.3739 BU，1视角，single_view_insufficient。
**不是语义上的可行走附近、无可见性、没有真实物理边界；排序只是候选中心欧氏距离。**

camera-target “石桥”返回候选aim点([-1.917696,-0.254563,-0.581277] BU)，明确 validatedCameraPath=false；多座石灯笼作为目标时拒绝自动选择，返回 AMBIGUOUS_OR_MISSING_TARGET；nearest 指定多石灯笼作为 anchor 时返回 AMBIGUOUS_OR_MISSING_ANCHOR。未识别 door 返回空集；navigation/collider 均明确 NOT_VERIFIED。0正式object/0Collider始终保持。

9个查询回归均PASS，证据：r2h-agent-query-regression.json、r2h-agent-query-nearest.json、r2h-agent-query-camera-target.json、r2h-agent-query-navigation.json。

## 4. 真正 Blender 5.3.0 后台执行

通过Eric现有Windows Blender 5.3.0官方可执行文件，在独立 factory-startup、后台、CPU模式执行 r2h_blender_background_readonly_smoke.py（在Windows用户临时目录复制与载入JSON）。使用真正 Blender bpy + mathutils.Vector 对3个石灯笼中心距离复核误差小于0.001 BU，输出：

WAR126_BLENDER_READ_ONLY_PASS：Blender 5.3.0、3个默认出厂Startup对象(Camera/Cube/Light)、nearest lantern-03/0.6432BU、createdObjects=0、savedBlend=false。

第1次冒烟脚本误以为factory-startup没有默认Mesh，触发断言；Blender进程退出码仍为0（重要：**Blender退出0不能单独当成功证据**），失败日志保留 r2h-blender-background-smoke.log。修订为检查默认Cube/Camera/Light与数量3后重跑成功，保留 r2h-blender-background-smoke-pass.log。脚本本体位于本目录；Windows专用Temp路径需要按本机环境复现，不能假装跨平台可直接使用。

此项是**真实Blender进程中的只读查询验证，但不是live Blender MCP调用，也未连接正在使用的用户Blender工程**。不制造任何Scene对象，也没有保存 blend。

## 5. 代码/证据及最小复现

本目录新增：
- r2h_blender_agent_readonly_query.py —— 只读 SceneMap查询API与CLI
- r2h_blender_background_readonly_smoke.py —— Blender 5.3 mathutils独立进程验算脚本
- r2h-agent-query-regression.json、r2h-agent-query-nearest.json、r2h-agent-query-camera-target.json、r2h-agent-query-navigation.json
- r2h-blender-background-smoke.log（首次断言失败保留）、r2h-blender-background-smoke-pass.log（成功）
- 本报告 R2h-blender-agent-readonly-query-20261123.md

在Eric项目根目录运行：
python3 docs/validation/WAR-126/r2h_blender_agent_readonly_query.py --action nearest --target 石灯笼 --relative-to 石桥

可直接从Python import同模块调用 load_map() / query()，供后续Blender MCP/Agent包装使用。不需启动另一个模型、网络API服务或Agent常驻进程，且默认不写任何文件。Blender后台冒烟要先按用户本地Windows Temp目录准备query.json，并使用已存在的Blender 5.3可执行文件配合 --background --factory-startup --python 调用上面的bpy脚本。

## 6. 交接与下一步

建议下一轮明确区分两个目标：
1. **R2i Blender MCP live只读**：在连接到正确Blender实例、确认MCP端点和用户目标工程之后，直接通过MCP传入SceneMap JSON / Query，仅返回数据；不创建Empty、不移动Camera、不触碰已有场景及共享配置。成功后才算Blender Agent live联调。
2. **R2后续几何与遮挡研究**：补完整像素标注与更大视线角验证，确定对象真实身份和结构patch是否同一实体，随后才允许正式SceneMap和AutoCam使用。

工作树有其他Issue正在修改，此轮仅写 docs/validation/WAR-126/ 新文件；未Git commit、未备份异机。原场景数据、Blender资产、服务均不修改。
