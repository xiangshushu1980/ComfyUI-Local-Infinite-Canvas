# WAR-170 · 持续知识迭代与 Node Talk（用户确认及实施检查点）
2026-12-06。用户确认：Side/Node Talk 创建时继承当前专业主会话激活分支，随后独立；显示 Edit/保持/新进度的简洁图标。Node Talk 原位多轮、关闭保留、提供清理，清理后从最新主路径创建。绑定稳定业务对象而非画布实例或版本；可创建共享 WK/CP，暂沿用 Side Talk 权威只读权限。不迁移旧实验版本，可用新作品重新生成。不得由此授权删除现有作品。
## 现行设计修订
- 对话历史、业务知识版本、基础配置版本独立。主 Edit/switch/追加不重写已有分支；新分支继承此时激活的完整模型归档。继承前缀一致且长度相同=保持；严格前缀扩展=新进度；截短或前缀内容不一致=Edit；缺少可靠记录=未知。旧分支仍可按需查最新作品知识，不自动 rebase。
- 稳定业务身份持续迭代。整体 N 快照/提交序号只用于内部原子提交、CAS、追溯，不是用户日常换版单位。每对象独立 revision；未改变不升版，移动保留身份，新增分配，删除保留历史/不再有效；拆分合并需明确来源关系，不自动迁移聊天。Skill 改变仅更新方法，不自动重做整个分析。Process 主要用于首次初始化；后续局部更新/结构性增删改、原文影响检查。原文修订与对应依据需要后续实际接线，不允许直接覆盖 S@1。
- 用户/模型引用只用一次 @ 触发：@SC3.v2、@CH1.v1、@N.v1（总览）；最终统一 @S.v1、@WK-1.v2、@CP-1.v1、@MD-1.v1，标题自然语言，独立显示 SC3 / V2。工具直接收 SC3.v2，不带开头 @；普通短号表示对象身份，引用发送锁定实际版本。内部历史 N@ 以及原文/文档内部键可保留，但不应与对象版本混淆。对象历史查看不切换整个画布或回退其他对象。候选来源、采用、创作决定及工具写入必须同一精确解析契约，不能静默用最新版本替换历史。
- 中键单击节点加入当前激活对话引用，中键拖动仍平移；Agent 按钮改 Node Talk 原位展开。Node Talk 不额外出现在普通 Side Talk 列表；深度不限制，锚定节点、按需查其他对象；无需独立运行框架。
## 实施进度（非完整交付）
主线 war-159-i4e-v1-20261204，起始 8e0b2e6，检查点 5a19b89，保留并行 WAR-173 9f29d5d。a0e3f1a 已移除手工转交主会话入口。
- 4624f5c：持久记录主对话两个模型历史边界与摘要，listAgents 比较当前父历史，Side Talk NPC 图标（保持/新进度/Edit/未知）。现有分支无可信记录不迁移；未来 Node Talk 复用。定向15/15 PASS。
- d5c782b：SQLite V18 script_object_revisions，以既有原子 N snapshot 为正文来源，无重复存储；Coordinator 成功提交内按对象内容摘要记录新 revision，删除写 tombstone，原版本可查，禁止复用已删除身份。N/CH/SC/EV/RV/GP/AN 独立递增；只增量建索引，未重建旧项目历史。/script/objects 与 /script/object 读取，既有内部 CAS 和归档不变。领域127/127 PASS；后补实际受控 Process/修订验证2/2 PASS。
- 5a19b89：按指定内部快照读取独立版本目录，画布投影附 scriptObjectVersion、自然标题、短号/Vn；已索引剧本节点 @SC3.v2 等精确引用、选中引用、NPC 未呈现对象目录、发送前校验、knowledge_read 直接读对象历史，引用不存在拒绝。旧快照无索引时仍有旧视图；不做旧数据迁移。实际受控原生 ToolLoop/HTTP/Coordinator + 分叉定向17/17 PASS，投影10/10 PASS，两插件 typecheck PASS。两次初始测试断言错误（重复断言在重建会话后执行、done vs completed）已修正并重跑通过，不是正式模型失败。
- 暂未部署、未推送，未重启正式宿主、未运行真实模型/GPU、未改正式作品。V18 尚未应用正式库；新旧前端/宿主/插件需一起发布，不能仅替换静态资源。其他并行工作未纳入本次提交。
## 下一步（同一专项，不提前实体/导演）
1. 补齐原文/MD/WK/CP 的单 @ 统一表达和读写、来源及采用校验；对象历史 UI 逐对象只读预览/恢复语义，取消用户整体 N 历史换版入口。处理源版本及新数据重生、局部结构增删/移动/拆分合并的工具与验证，保留稳定身份、未变化对象版本与布局；不把内部 N 序号暴露为用户版本。当前整体历史 UI、内部 N CAS、部分工具源键仍旧，不能声称版本改革完成。保留展开范围和用户布局，不自动全量展开。
2. 中键点击快捷引用（现有中键拖动平移保留），Node Talk 基于已有分叉实现稳定对象绑定、原位展开/关闭继续/清理，继承图标及版本变化提示，已存在分支不随主 Edit 改写。普通 Side Talk 列表不混入 Node Talk；用户仍可创建共享工作成果。
3. 使用新测试作品做 Process 初始→对象局部修订→结构变更→历史引用→Node Talk→主 Edit/切回→清理重开，核查真实模型与浏览器。正式部署前核对并行最新状态、服务与新旧资源，保留旧实验数据；用户已允许新生成，不必迁移旧版本。完成后继续剧本 Agent 人工体验，不重复缓存研究。

## D5 第二轮实施检查点（2026-12-06）
用户追加确认统一编号：类型前缀+整数，无连字符，公开精确版本 `@CH1.v1`、`@SC1.v2`、`@WK1.v1`、`@CP1.v1`、`@MD1.v1`、`@S.v1`、`@N.v1`，创作决定 `@CD1`（不可变记录）。此前本文带连字符的公开示例由此替代。底层既有 MD-/WK-/CP-/CD- 及 N@ 事务键保留，由程序转换，不要求迁移旧实验数据。
- `096c96a`：统一公开引用，用户消息校验、knowledge_read、文档/WK/CP 保存、精确对象来源解析、采用校验、决定读取与标题。精确对象来源在宿主转换为相应内部快照+对象，绝不自动改用最新。新编号受控 ToolLoop+Coordinator 端到端 PASS；初次测试因候选目标与来源不匹配被正确拒绝，统一测试目标后重跑通过。
- `8257f99`：原子结构 Patch，add/remove、章场移动及排序、关系完整性校验、New 别名分配、派生来源 derivedFrom（同类型父对象且不可改变已有派生）。对象版本由原有 V18 事务索引生成。领域定向11/11 PASS；结构复杂组合的真实模型待验。
- `eb64a11`：对象历史 API、原位只读预览而非整体 N 切换，维护自动投影展开范围，首次 Process 语义。旧未索引 N 作品后续在 667230d 中允许重新生成并建立当前对象索引，不迁移旧快照、不删除旧作品。
- `0237623`：Node Talk 持久业务身份绑定，复用原生分叉/归档/缓存；原位 UI 展示本分支新增历史、状态、停止、关闭保留、清理、当前节点版本变化；普通 Side Talk 列表排除 Node Talk，未呈现对象独立入口。中键静止点击引用当前激活专业对话，拖动仍平移。E1c 受控集成增加同身份复用、主线追加/历史 Edit、分支保持、清理后新建及权威知识不变，PASS。Workbench 243/243 PASS。
- `667230d`：Script Skill/AGENTS 更新公共短号、独立知识迭代与 Node Talk 语义；S.v1 原文读取别名兼容原精确缓存结果，CD 短号校验，旧无索引作品重新初始化入口。Server 最终定向17/17 PASS；两插件 typecheck/build PASS。全 Workbench tsc 存在已有的其他模块错误（canvas-session/config/H3 audio 等），未将其改入本专项；本次 Node Talk/中键相关文件无 tsc 错误。此前 V18 全 domain127/127，投影10/10；最终全面回归、实际 Chromium/真实 Luna 仍未执行。
- 最终本专项代码 HEAD 667230d；同一主线检测到 WAR-171 视频交付/工作流并行未提交修改（tela-catalog/protocol/tasks、video-delivery、shared local-workflow、workflow-settings），全部保留；因此未统一 CLI build（会直接替换正在服务的 dist）、未安装正式插件、未重启服务、未推送。两个插件独立构建已通过。原正式作品及数据库未变更。此前 D5 已提交的 V18 尚未部署。
- 残余边界：原文仍为冻结 S@1，S.v1 是公开引用别名；同作品修改小说后保留历史原文及重新锚定证据的 source revision 流程尚未实现，不应声称支持。当前对象级迭代/Node Talk 实现面向同一原文。节点历史 UI 为只读预览，需回到 Agent 明确修订才能生成新当前版本；不复活已退休身份。内部 N@ CAS 尚存在于工具提交契约，不是用户对象编号。新测试作品/正式浏览器验收后继续修复，勿误报 D5 正式验收完成。
- 接续：以本检查点及最新主线为准，等待并行修改收口后统一构建、检查活动任务、部署 V18 服务+两插件+前端、必要浏览器及真实模型测试。先生成新独立对象索引（旧实验作品可明确重新 Process，或者新绑定测试作品），实际验证对象修订、派生、精确来源、中键引用、Node Talk 多轮/关闭/清理与 Edit 继承状态。评估独立原文版本演进，不覆盖旧原文。仍然仅推进剧本 Agent，保留 WAR-171/172/173。

## D5 正式部署（2026-12-06 16:53 CST）
用户明确授权部署。正式服务已完成固定发布版本 `667230dd63389b12c024f3ce927bdf85f1a1949b` 切换。由于同一开发主线仍有 WAR-171/173 的 13 个未提交文件，使用 `git archive 667230d` 生成仅用于发布的快照 `/home/sean/.local/share/canvas-lab/releases/d5-667230d`，复制本地依赖目录及原有 H3 示例媒体，重新构建两专业插件和 CLI/前端。非新开发分支、非第二套服务，保留原工作树及全部并行未提交修改；未推送代码。Vite build PASS（常规大 chunk 警告）；真实 host/runtime 导入 PASS。
- 切换前核对两正式作品 Agent 无活动执行、SQLite 无 waiting/active task、模型任务均 completed、GPU 0 MiB/0%；两数据库 quick_check ok，已为 V18，备份原库及旧插件。未运行 GPU/真实模型。
- 仅重启原 canvas-lab-web.service（未重启 SIWC），端口、作品数据目录及注册绑定不变；正式 PID 98416，健康 protocolVersion12/ok，NRestarts=0。正式服务临时 drop-in `~/.config/systemd/user/canvas-lab-web.service.d/90-d5-release.conf` 明确 WorkingDirectory/ExecStart 指向上述发布快照；原主线 launch.sh/host.mts/director.mts 均未修改。已通知 WAR-171 并行发布协调。下一次干净主线统一发布必须移除该临时 drop-in，daemon-reload 后用原 mainline launch 配置启动，避免误重启旧快照；不覆盖并行改动。若仍需固定发布则明确更新 release 指向，不产生多套正式服务。
- 正式两插件 dist 与发布产物逐文件一致，正式 served index 与发布 index 字节一致；两库 schema18/quick_check ok；《最后一封信》部署前后完整知识目录完全一致，script/objects 和 script/object-history API 正常返回（旧实验作品尚无独立对象版本索引，空数组符合预期）。Chromium 实际打开正式页面 7 节点、0 pageErrors、0 HTTP errors；默认 Playwright 浏览器版本缺失，改用已装 Chromium-1234 通过。未自动重新 Process、未更改作品知识。刷新后由用户明确重新 Process 旧未索引作品，或绑定新作品进行 D5 新分析。尚未进行真实 Luna/新对象 Node Talk 完整人工验收；仍冻结同一原文 S.v1。
- 本地证据/备份：`/home/sean/projects/canvas-lab/evidence/d5-deploy-667230d-20261206/`（build log `/tmp/war170-d5-667230d-release-build.log`，before/after catalog，schema/旧库备份，plugin dist before/old，served index，health，object APIs，browser-smoke.json，deployed-smoke.png）。备份不纳入 Git。WAR-170 保持 In Progress，进入剧本 Agent 新数据人工验收。

## D5 快捷引用交互（2026-12-06）
用户确认：主 Agent NPC + 为唯一 Side Talk 新建入口；中键切换快捷引用集合而不修改正文，R 批量添加选中节点（幂等去重），中键拖动仍平移，引用芯片可移除，正文手动 @ 可重复。普通节点以 @node:URI编码的ID 表示，专业对象以精确业务版本表示；不同版本可共存。统一专业主会话、Side Talk、Node Talk 与普通 Agent 草稿，按作品/会话分离并本地保存，确认发送后清除未变更的提交引用，失败保留，独立 Node Talk 原锚点自动加入且不重复。仅操作草稿，不自动发送，不改变当前知识。普通 Agent 的 canvas_get_state/get_nodes 公开精确 businessRef 用于查找当前视图；不具备权威历史读取，旧版本未呈现需说明。专业 Agent 使用 knowledge_read 或 canvas_get_nodes，不承诺自动直接获取全部媒体内容。
- 6db93be 移除聊天内部重复 Side Talk 入口，Workbench248/248 PASS。
- 2964b16 引用芯片、独立草稿集合、中键 Toggle、R 批量添加、选中引用按钮去重、普通节点/手动 @、Node Talk 接线与精确投影引用。按文件/同文件 hunks 提交，保留 ElevenLabs 并行对 shared canvas tools 的 audioDialogueSpeakers 修改。
- 当前工作树全量测试中 250/253 PASS，三项失败属于并行 ElevenLabs dialogue 请求变更；从纯 2964b16 Git archive 构建快照 `/home/sean/.local/share/canvas-lab/releases/chat-refs-2964b16`，全 Workbench251/251 PASS、CLI build PASS（普通大 chunk 警告）；新增引用纯测试3/3，专业宿主定向17/17 PASS。全 Workbench tsc 仍有其他模块错误，初轮检查未见本次直接文件错误，不宣称全量类型检查通过。
- Chromium 临时静态资源预览通过加载新构建与现有作品 7 节点/新输入框，无 pageerror/HTTP 错误，但路由覆写触发本地 WebSocket access checks，主 Agent 点击闭环未完成，不宣称中键/R 浏览器验收通过。证据 `/home/sean/projects/canvas-lab/evidence/chat-refs-2964b16-20261206/`，构建日志 /tmp/war170-2964b16-clean-build.log。未重启正式服务、未自动发模型请求、未主动改专业知识；原服务最近运行 0871885 发布快照，后续以最新干净主线为准统一部署，别覆盖并行 Tela/ElevenLabs 修改。

### 快捷引用正式统一发布
核对并行 a57b496 名称的发布快照实际不含 2964b16，不能以提交祖先关系代替资源验收。使用干净完整 a57b496 Git archive 统一构建（Workbench 256/256、专业宿主与 Tela 定向25/25、CLI build PASS），保留 ElevenLabs 与 WAR-171 最新已提交功能。正式浏览器初次脚本将收起但仍挂载的面板误当可操作，fill 未保留正文；增加 eb3c1fd 普通对话正文持久草稿及避免重复打开面板，256/256、CLI build PASS。最终完整发布快照 /home/sean/.local/share/canvas-lab/releases/unified-eb3c1fd-reference，原服务及数据不变，健康 ok protocol12。正式 Chromium 改用中键先打开面板，再实际键盘输入，验证中键添加/移除、正文保持、R 单选添加/重复去重、芯片删除，0 pageError，PASS。多选批量由纯测试覆盖，尚未额外完成正式浏览器多选及主/Side/Node 各分支实测；当时原主会话已不在活动列表，未重新创建。未发送模型请求。部署前后知识目录比较一致；最终正文修复仅前端。证据 chat-refs-2964b16-20261206/production-reference-smoke.json、production-reference-chips.png、body-fix-health.json。后续统一发布仍核对 90-d5-release.conf，避免运行过期快照。

### D5 任意画布首次剧本初始化
用户确认：不引入项目概念、跨作品共享或管理界面；一张画布的专业知识独立维护，首次 Process 后局部互动。acaeb9a 将固定两画布运行时替换为 version-controlled personal-local.mts + PersonalCanvasPool，沿用内部注册表和独立 SQLite，首次显式 script/prepare 才初始化；普通状态查询不创建业务库。原有两画布及新已注册画布重启恢复。空白画布右键「创建剧本」生成 Markdown 编辑态原文节点，普通文本右键「设为剧本（Markdown）」保留；存在原文时不重复创建，删除原文视图后从已冻结原文恢复。首次 Process 前需填写原文，导入冻结后结束编辑，完成显示「已分析」而不再整体重做；原文 S.v1 仍冻结，修改原文版本演进待未来设计。内部 projectId 为自动派生标识，不作为产品概念。未实现实体/导演业务共享。
测试：新画布 A/B 独立原文、重复初始化、读取不创建、重启恢复、错误作用域拒绝，operator/pool 3/3；Director 全量131/131、Workbench256/256、两插件 typecheck/build 与 CLI build PASS。正式已切换 unified-acaeb9a-canvas-init，health ok、NRestarts=0，前端和两插件产物匹配，部署前后两画布知识目录与注册表逐字节相同。正式浏览器创建菜单出现、旧原文「已分析」状态显示、0 pageErrors。未新建正式作品或调用真实 LLM/GPU；完整新作品首次分析人工验收仍待进行。证据 /home/sean/projects/canvas-lab/evidence/war170-canvas-init-acaeb9a-20261206/。正式服务继续使用 90-d5-release.conf 固定完整发布版本；后续发布更新该定向。
