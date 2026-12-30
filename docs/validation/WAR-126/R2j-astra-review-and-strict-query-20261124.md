# WAR-126 · R2j｜Astra审阅与严格只读SceneMap契约（2026-11-24）

## 结论

**Astra产品安全审阅：NOT READY。R2j独立纯查询 v0.2：39/39反例与正例回归PASS，普通Python和-O各跑一次。** R2g/R2h/R2i真实实验结论保留，仍不代表生产Canvas Agent或自动摄影机可用。本阶段仅在Eric的WAR-126研究目录新增资料和脚本，没有生产服务、代码、Canvas画布、Blender工程或GPU操作。

Astra原始完整审阅：R2j-astra-architecture-security-review-20261124.md，SHA256 974b781502306e5e58b3af641d68267f79306d2e19a0a2cc176194521d176bfe。Astra gpt-6.2-astra high以只读模式检查R2g/R2h/R2i证据、Canvas Agent路由源码和Blender MCP池，未运行新的Blender/GPU测试。

## Astra七项关键发现

1. **P0阻断**：MCP execute_blender_code可任意执行Python，文字“只读”及writesIssued=false不能成为强制访问权限；产品必须使用只接受固定类型参数的纯SceneMap查询，在代码/路径字段派发前拒绝，Blender调用次数应为0。
2. **P1池归属与回收**：默认池端口9879–9899，R2i的9898–9899实际与默认范围重合；旧owner消失时端口归属未充分证明即可能向新监听者发出关闭/保存。查询成功、事后清场和异常回收可靠性是不同概念。R2j绕开实例池。
3. **P1输入/判定**：R2i固定Windows Temp路径可在并发下串读，PASS标记及isError缺少完整结构化回执的强制核对。R2j无需跨进程传文件。
4. **P1候选ID与证据**：R2h按组顺序编号，增量重排可漂移；六视角不等于六个独立平移位置，内部留一稳定≠独立真实身份GT。
5. **P1查询契约**：find空值/歧义、nearest多锚点与自行匹配、XY/XYZ语义、camera-target候选误用、structures父子关系混同都不适宜直接供Agent执行。
6. **P1画布绑定**：WAR-118虽实现显式projectId/clientId防串画布，但尚无WAR-126 SceneMap版本与画布、Blender工程之间的服务端绑定；Canvas通用MCP转发目前没有完成本工具端到端映射。
7. **P2来源证据**：R2h load_map有来源摘要，单条query回执却漏源SHA和坐标系/版本头；跨场景接入不安全。

完整行号、各项反例和Astra建议在原始报告保留；此文件只记执行决策及新增实验。

## R2j新增只读 v0.2

核心脚本 r2j_strict_readonly_scenemap.py，SHA256 **2b7079e2742a0ae6f99e31398b7ca02e826a6e0f1994cdcb388d7524d401248a**。

冻结源只有：r2g-baseline-and-filter-qa.json（SHA256 39eb96fa96bf52d16f89513b8006f97b21ba68277b81c7b26d1ddd3fa94de54e）、r2g-unverified-structural-hierarchy.json（SHA256 06a483c665f79da3a335c2f8f0cf1e51494442d683255dd9c00535555606e960）。摘要校验失败、源出现正式collider等结构漂移、重复/跨组复用观察、非法坐标和patch错配时均拒绝加载；显式检查不用assert，因此Python优化模式亦生效。

取0.40 BU冻结组：桥1、灯笼3、篱笆8、屋檐3，合计15个未认证候选；正式Object/Room/Floor/Portal/Collider为0且状态为NOT_EVALUATED_NOT_EMPTY_SPACE，不等于空旷或无障碍。当前sceneRevision=cfb0e747005bd3567b1ee02486db6680c4ec82a0b66dc8daadc317c06625ea72；候选ID基于版本前缀、类别和排序后的来源观察ID哈希；成员变化生成新ID，旧revision拒绝。**这是单次快照稳定引用，不是跨版本已验证的真实物体ID。**

只接受四种动作：find / nearest / camera-target / structures。每个动作有严格字段；必须明确sceneId/revision，未知操作、code、path、outputPath、不合规参数一律拒绝。nearest必须给精确anchorCandidateId与XYZ/XY度量，排除自身、计算未舍入浮点距离；无目标报告NO_MATCH。camera-target必须选择精确candidateId，只返回供人审核的估计aim坐标，cameraCommand=null、mayExecute=false。structures用单独structuralHypotheses，父子patch引用有版本的候选ID，连通/同体/几何均未证。结果逐条附schema、sceneRevision、来源SHA、Blender源坐标、BU非米、尺度与目标Blend转换未校准、可见性/净空/身份/导航未证。

代码是纯Python查询模块，不接MCP任意代码执行，也不开放用户传入文件路径。但**尚未验证独立进程OS沙箱、产品级鉴权与场景授权**，因此只供研究与人工审阅。

## 实测与复现

r2j_strict_query_regression.py，SHA256 **29d1a09927fbe95ec3cf607c4d653d7e5c647b91506bb3f0c33e48beda2a7a8b**；r2j-strict-query-regression.json SHA256 **8d738b82478411c04b992cd3aa5c9d8a6da3c87edaa0938f3b6d0652079a727b**；原始控制台输出 r2j-strict-query-validation.log。

**39/39 PASS × 2种Python模式**：包括组顺序反转ID保持、成员变化生成新ID、patch错配拒绝、重复观察/跨组复用、非预期正式Collider拒绝、NaN坐标、相机计数不合法、来源与版本回执、跨场景/过期ID、非法代码和输出路径、无目标、缺参、多目标精确选择、自身排除、XY与XYZ不同排名、未舍入距离、源数据纯读不变、无法自动执行等。仅在当前冻结样本和人工构造反例上通过，并非真实身份准确率与运行期Canvas端到端安全验收。

Eric项目根目录复现：
python3 docs/validation/WAR-126/r2j_strict_readonly_scenemap.py --self-test
python3 docs/validation/WAR-126/r2j_strict_query_regression.py
python3 -O docs/validation/WAR-126/r2j_strict_query_regression.py

上述回归会刷新本阶段派生QA JSON（绝不改R2g/R2i冻结证据）；下轮参数试验应另存新输出文件。

## 下一步 R2k 的放行门槛

- 服务端严格绑定已发现的显式Canvas projectId、clientId与源sceneId、sceneRevision、sourceSHA，不准焦点回退；A/B不同项目及同项目双客户端、断线重连、切页、过期回执和旧版本必须均有反例通过。
- 只将四个固定参数的R2j业务查询接成只读工具，默认不启动Blender/MCP池；不把execute_blender_code暴露为生产只读接口。若再走live Blender路径，必须先解决实例归属、端口复用、回收故障及私有输入路径的强制核验。
- R2k只读通过也不代表自动瞄准和运镜可用：完整像素GT、跨更大平移视差的身份/遮挡真值、真实目标Blend与PLY坐标尺度映射、可见性/碰撞净空仍NOT READY。

本轮未Git commit、未异机备份，WAR-126保持In Progress。
