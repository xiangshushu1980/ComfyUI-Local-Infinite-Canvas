# WAR-96｜015 人物网格与摄影机通路验证（离线 Blender）

**状态**：首轮执行成功，研究级有限结论；阳性对照 / 人物真实 Rig / 导演批准分别跟踪，不等价于端到端完成。

## 目标和边界

- 复用 **014 餐厅冻结 Blender 初始版**，不运行新 Qwen、DA3、H3，也不修改生产 Canvas/Blender MCP 配置。
- 正式 canvas.localhost 因 **WAR-98 旧页面覆盖风险**暂不写入或发布 015；已有 014 的 178 节点证据保持原样。
- 使用隔离 Blender MCP / Blender 5.2.3 LTS；所有室内绝对米数均来自 014 的 A（Agent）假设，GLB 仍是不配准的原始 DA3 参考。
- 不借此次实验覆盖 012/014 原图的「第四把椅子仅 C+A」冲突。

## 冻结输入

- source-manifest.json：014 初版/移动版 .blend、scene proposal 与旧观察的真实 SHA、来源关系。
- blocking-camera-plan.json：人物动作路线、人物代理形状、摄像机轨迹与五个候选机位；新模型是程序生成的多椭球**人形网格代理**，并非真实角色、骨骼或动画。
- mesh_camera_validate.py 和 run_mcp.py：可复现的隔离 Blender MCP 执行脚本；mcp-session.json 为真实工具回执。

## 第一轮实测（2026-11-20）

| 检验 | 实际结果 | 评价 |
| --- | --- | --- |
| 读取源 .blend | SHA 校验、014 场景号守卫通过；新建 015 证据，原版未覆盖 | PASS |
| Blender 障碍物 | 从可编辑白模读取 **38 件实际 Mesh**，建立世界空间 BVH 三角网格 | PASS |
| 人形网格：东门→餐桌 | 路线每 ≤0.05m 一次，共 **75 采样，0 次相交** | MESH_SAMPLE_LIMITED_PASS |
| 摄影机碰撞球：东门→桌侧 | 每 ≤0.05m 一次，共 **68 采样，0 次相交** | MESH_SAMPLE_LIMITED_PASS |
| 5 个 35mm 候选机位 | 每机位对餐巾顶部 3×3 个目标点做实际 Mesh raycast；**5×9/9** 可见，机位碰撞球无交集 | LIMITED_PASS；不是构图专业批准 |
| Blender 可编辑成果 | blender_run/15_blocking_camera.blend；2 张实际 Workbench 机位 PNG；mesh-camera-audit.json | PASS |
| 运行时间 | mesh-camera-audit.json 实测 Blender 内执行 wallDurationMs **1361ms**；不包括 MCP 初始化或 ChatGPT/DCR 调度 | 已测 |
| 故意撞障碍/遮挡的阳性对照 | 4/4 碰撞/避让用例符合预期；北墙遮挡餐巾的射线用例符合预期 | **POSITIVE_CONTROLS_PASS**（第二次 MCP 会话） |

### 范围内可以宣称什么

已证实：**实际 Blender 网格与程序人形网格/摄影机球的离散姿态相交检测、单帧射线遮挡检查**可在复用场景中自动执行，并留下可复查、可编辑的 Blender 工程。

仍未证实：人物真实骨骼蒙皮、走路摆腿/挥臂动态碰撞、连续时间路径求解、真实摄影机体积/轨道器械、真实门洞开闭动作、原图绝对米制配准、多机位叙事审美和用户 DIRECTOR_APPROVED。BVH 三角表面重叠检查还不覆盖完全包容、运动速度或物理支撑，且研究白模南侧保留拍摄开放空间。

### 失败/回归的处理规则

- 检测到真实 mesh 相交必须记录首轮失败的对象、位置和采样，不许抹掉；按 015 单独追加有界修订及修订后结果。
- 已单独执行阳性对照：把人物网格故意放入桌/椅/东墙分别检测相交；东门安全点检测无相交；从北墙外对餐巾射线检测北墙遮挡，5 类检查全部符合预期。首轮 MCP initialize 超时（run_positive_mcp.py，mcp-positive-session.json），没有执行碰撞代码；保留失败后由 run_positive_mcp_retry1.py 成功（mcp-positive-session-retry1.json），原 015 网格路径首轮结果未覆盖。
- 正式 Canvas 发布等 WAR-98 最小持久化版本保护通过后再做，先读取真实版本和客户端绑定；不利用 015 恢复历史画布或清理旧窗口。

## WAR-98 后正式 Canvas 补发（2026-11-20）

- 015 已通过正式 Canvas Agent API 补发到规范项目 `BjDW-xgNb_3E5WpH1QZj3`，不是仅在内存中展示。原画布 178 节点/83 连线，发布后 **184 节点/90 连线**；新增 015 专属 6 节点及 7 条连接，旧节点/连接全量比对不变，主卡已转成 `markdown:doc`。
- 主节点 `war96-015-main-markdown`；同组还包含 014 冻结 Blender 初版输入预览、冻结 Blocking 计划、015 两张真实 Workbench 机位图、网格/视线/阳性对照报告。将 014 初版机位连接至 015，**不把复用 014/012 的 Qwen/DA3 宣称为 015 新生图**。
- 权威发布证据 `canvas-publish-intent.json`、`canvas-publish-receipt.json`、`canvas-main-source-v1.md`、`publish_015.py`，发布回读状态 `PASS_OFFICIAL_API_READBACK`；实验序号总账已更新至 015，下一个 016。正式浏览器逐像素视觉审阅**尚未完成**。
- 015 本身只完成程序人形离散网格和摄影机采样，以及阳性自检；没有完成真实 Rig、绝对米制重建或导演批准。原文上方“暂不写入 Canvas”为本轮补发前的历史状态，不再是当前阻塞。

## 文件入口

- 冻结请求：blocking-camera-plan.json、source-manifest.json
- 执行与失败审计：mcp-session.json、stage-events.jsonl、blender_run/mesh-camera-audit.json
- Blender 真实工程：blender_run/15_blocking_camera.blend，源 014 原版仍位于 ../experiment-014-dining-props/blender_run/14_initial.blend
- 独立渲染：blender_run/15_camera_01.png、15_camera_05.png
- 阳性对照：positive_control_test.py、run_positive_mcp.py、run_positive_mcp_retry1.py、mcp-positive-session.json（首次超时）、mcp-positive-session-retry1.json（成功）和 blender_run/positive-control-audit.json（通过）
