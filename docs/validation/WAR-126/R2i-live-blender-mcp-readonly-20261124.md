# WAR-126 · R2i｜真实 Blender MCP Live 只读联调（2026-11-24）

## 验收结论

**隔离实例中的 Live Blender MCP 只读调用 PASS。** Eric 上真正启动MCP ClientSession→本地 Blender MCP pool_server→Windows Blender5.3.0 addon，使用 get_scene_info 前后读状态、execute_blender_code 真正读取 R2h SceneMap查询结果并以 Blender mathutils 重算距离。返回标记 WAR126_R2I_LIVE_MCP_READONLY_PASS，最近候选 lantern-03 / 0.6432 BU；读前读后3个默认对象Camera/Cube/Light与bpy.data.filepath均一致，未创建对象、未保存.blend、未编辑任何生产场景。

**未证：Canvas Agent/内置Codex到MCP的最终路由、用户当前真实Blender工程内查询、自然语言自动工具选择、可见性、Collider、导航、对象真实身份/几何。** 这一轮由 ChatGPT→DCR→Eric 的临时 MCP client 发起，不冒称从 Canvas Agent UI内发起。

## 连接与隔离

- Eric DCR Hotmail在线，复核最新 linear-task-collab 与 canvas-agent-remote-control；Linear WAR-126为In Progress。
- Canvas Agent /health现场 ok=true，但 hasCanvas=false、clients=0；Blender MCP状态 ready。无可安全修改的目标画布，本轮不向Canvas发布。
- 检查Eric原有 /home/sean/projects/3d/scripts/blender-mcp/pool_server.py 和 lazy_server.py。前者按端口租约为每个连接创建专用Windows Blender GUI，MCP tools/list无需启动Blender；此轮通过专用 9898–9899 候选端口与 WAR126/r2i-isolated-mcp 独立输出根目录启动，避免接管其他任务Blender。
- discovery真实列出 get_scene_info、execute_blender_code 等正式MCP工具，共10个。查询数据来自R2h（R2g真实segment-3gs融合候选）的JSON拷贝，未接触生产资产。
- 真MCP execute code只包含加载固定的私有Temp JSON、检查 status/nav flag、读bpy.data对象/当前文件、mathutils计算三个距离、断言前后一致；不含 bpy.ops、不创建/编辑任何数据块、不保存Blend。
- 调用耗时9.197s（客户端初始化、独立启动Blender、前读、执行、后读及释放）。

## 核验结果

- r2i-live-blender-mcp-result.json：工具调用 isError=false，返回sourceSha256=e53edbd8559d0409b306b14640d914af5b286ad98f96d9513f358d3325d5b24e，匹配输入JSON字节；查询为 TENTATIVE_CENTER_DISTANCE_ONLY、nearest=war126-r2h-lantern-03、distance=0.6432 BU。
- Blender版本5.3.0、场景文件路径前后为空；对象列表为 Camera CAMERA、Cube MESH、Light LIGHT，调用前后完全一致。
- r2i-live-blender-mcp-run.log原始运行记录保留；r2i-mcp-discovery.log记录仅发现工具（不创建Blender）。
- Session退出时pool_server一度报告 cleanup failed / PowerShell查询子进程收到SIGTERM；单凭该日志不能宣称回收正常。本轮随后实际核查租约 owner_pid 不存在、Blender特定PID不存活、9898/9899没有监听、Hive资源空。恢复用隔离.blend快照生成于WAR126本轮目录，该快照为默认空场景而非用户项目。
- 注意 MCP池自动在正常退出时可能写自己的 recovery.blend；因此本轮“没有保存.blend”特指**查询代码没有保存场景**，不代表池生命周期完全无文件输出。

## 可复现材料

- r2i_mcp_discover.py（MCP discover，仅tools/list）。
- r2i_live_mcp_readonly.py（正式MCP session + isolated Windows Blender 5.3 + 只读查询；复运行会改写同名r2i衍生JSON/log，建议新实验使用新的文件名）。
- r2i-mcp-discovery.log、r2i-live-blender-mcp-run.log、r2i-live-blender-mcp-result.json。
- 此报告：R2i-live-blender-mcp-readonly-20261124.md。

## 后续安排 / 需要 Astra 的审阅点

下一步不必继续扩展“能够找到石桥附近灯笼”的演示，而应在正式产品整合前请Eric Astra审阅以下接口与安全边界：候选身份稳定性、SceneMap evidence/confidence契约、自然语言查询中的多目标歧义、任意Python执行工具的只读限制、Blender MCP池实例生命周期/关闭警告，以及Canvas Agent端明确的目标Project/Client绑定。经过审阅后再考虑正式Controller接入，而非直接授权自动移动摄影机。

仍需R2后续独立研究真实完整像素GT、增加有效视差、遮挡重新出现、结构patch几何连通和Collider验收。共享仓库有其他任务工作树修改，未Git commit、未改生产代码或服务，未使用GPU。
