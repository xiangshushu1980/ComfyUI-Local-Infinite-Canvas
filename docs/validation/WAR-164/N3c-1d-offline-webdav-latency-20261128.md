# WAR-164 · N3c-1d — 断线、WebDAV 与真实创建延迟

2026-11-28；N3c-1d scoped PASS，N3c-1限定收口，Ready for N3c-2。Eric/DCR kshell，ChatGPT直接实施；隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128。N3c-1c2冻结源码5/5、初始reverse-check PASS。Graph/IDB4、Registry5不变；无Agent源码修改、无提交/合并/部署、无真实GPU/H3/Codex。

## 断线实施与边界

D2/N3a要求：已加载并验证namespace的已有普通对象可按原CAS本地编辑，新持久身份须连接权威，不能预分配或随机回退。新增Store显式enterOffline、状态与UI按钮；入场要求已经由可信Host加载且当前实际IDB图与Store基线精确一致，不能用任意离线DB加载、不能在丢响应后以不一致图入场。离线仅本地已有普通字段编辑（C/N/IT/CH/M/普通VW），复用editIntegerCanvas严格CAS、有效对象/namespace/revision/epoch/fence；不接受关系变更、删除/Undo、专业VW字段、Agent写、任何新对象/文件/复制/导入、导出可信校验、Director读取/Generation等需要连接的行为。用户主动选择模式，不将任意网络错误自动fallback为写入；失败保留错误和当前模式；重新读取必须通过可信Host才能退出离线。无需新增身份、数据库或缓存同步。冷启动未验证、未绑定宿主不允许离线编辑；未实现自动探测、跨设备离线同步或维护恢复。UI显示模式和明确拒绝，不逐个禁用所有子组件的创建按钮。这是最小实施决策；N4实际transport仍待接线。

真实Chromium通过Playwright网络offline控制，隔离端口在fixture端口每次read/create/edit前发真实loopback HTTP连接探针，成功才进入可信Host与实际SQLite/IDB；offline时探针确实失败，host call数及graph不变。此为真实浏览器网络断开+隔离宿主adapter，非正式生产transport或实际远端DCR故障。已验收：
- 连通模式断线创建拒绝；离线模式既有C标题及实际DOM拖动一次CAS保存，原整数身份与创建记录不变。
- 两个已验证离线窗口同revision，后写拒绝；Agent、复制、删除拒绝。
- 重新读取在断线时失败仍保持离线，恢复网络后可信读取确认并回到在线状态。
- 受控Host在实际确认发布后丢响应，仅一个新N持久化；本地图与UI不一致时拒绝离线入场，重新读取恢复，不自动重发。
- 无可信绑定整数入口拒绝且不建整数DB；真实维护fence epoch1→2后旧离线窗口编辑与重连拒绝。仅验证现有围栏阻断，未解除围栏或证明完整停写/恢复。

## WebDAV 旧写拒绝

原app-sync拆为不加载旧stores的轻量入口和lazy app-sync-legacy；在加载旧模块前及实际旧同步入口检查模式。webdav-sync所有实际网络请求前检查integer launch、整数入口URL或本origin/profile整数DB存在；未知DB inventory拒绝。不启用新格式WebDAV写入、远端merge或自动迁移，不改变旧同步业务逻辑。实际整数页面调用旧app-sync、直接PUT、连接检查/MKCOL均拒绝，0 DAV请求、0 legacy canvas DB、0 graph变化；同origin普通空白路由删除launch仍由DB识别拒绝。独立无整数DB/launch的旧profile通过loopback stub完成原MKCOL/PUT，未接触用户WebDAV或生产数据。旧格式整应用远端合并未全量复测；保护限于实际浏览器入口及origin/profile，不是跨设备远端WebDAV权限控制。

## 实测延迟

两个独立真实Chrome profile/Workspace实验，每轮1、10、50节点各3次（每轮9批、183节点），递增实际graph；使用真实Agent bridge/Runtime/SQLite/IDB，不使用模拟浏览器。reserve含可信图读取/校验/实际预约事务，不等于纯SQL分配器计时；prepare含实际读校验及prepare；commit为真实storage.commit浏览器调用（含IDB预检/digest/CAS及strict事务，不等于纯磁盘耗时）；publish+confirm包含commit及可信回读确认；端到端从测试端调用实际浏览器Agent bridge至返回，UI-ready另测到revision/就绪DOM。包含fixture/CDP及loopback探针开销；并行其他回归期间第二轮存在资源竞争，不固定性能门槛、不假称生产延迟。

第一轮中位数ms：

| 批次 | reserve | prepare | commit | publish+confirm | readback | E2E | UI-ready |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 318.46 | 408.62 | 10.11 | 426.29 | 108.95 | 1540.16 | 1556.52 |
| 10 | 304.98 | 410.90 | 12.94 | 411.69 | 116.39 | 1453.78 | 1465.56 |
| 50 | 309.85 | 398.17 | 25.91 | 452.22 | 112.46 | 1503.82 | 1529.17 |

第二轮中位数ms：

| 批次 | reserve | prepare | commit | publish+confirm | readback | E2E | UI-ready |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 323.73 | 416.07 | 10.63 | 431.11 | 112.41 | 1477.76 | 1486.91 |
| 10 | 321.37 | 413.11 | 14.40 | 451.87 | 117.34 | 1534.11 | 1548.38 |
| 50 | 320.91 | 428.33 | 32.76 | 482.14 | 132.12 | 1634.52 | 1663.18 |

两轮双窗口同revision实际竞争均一成功一拒绝，分别2431.04/2489.43ms；最终图所有身份均正整数且类型内无重复。结论：当前批量机制对于1–50个普通文本节点没有观察到线性端到端成本；预约和发布确认中的重复读校验比IDB提交阶段大，纯allocator耗时未单独剖分，不据此承诺正式transport性能，不提前引入号段。超大图、媒体大文件及长期生命周期日志的性能未覆盖，后续按实际使用数据测量。原始全部样本和min/max见live-first/live-final/evidence.json及final-verification.json。

## 验收与冻结

| 测试 | 结果 |
| --- | --- |
| 首轮专项 | 32/32，37.665s |
| 最终专项 | 35/35，40.427s |
| 普通页面 | 24/24 |
| Store | 32/32 |
| ZIP | 42/42 |
| 合计（不重复首轮） | 133/133 |

Web typecheck/隔离Web build PASS，最终SQLite integrity_check 3/3 ok。Agent源码未改，本轮未重跑Agent完整测试、其余Chrome全套及旧Web Bun suite；N3c-1c2冻结全套362/362及Agent375 PASS/2 gated skip仍是前序证据。未运行真实模型/GPU，所有fixture外部网络请求被拦截。旧生产监听3000/8190/17373；固定隔离候选3324/17474未监听。

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N3c-1d/。
- N3c-1d-source.patch SHA256 62403ef8ad84714b2729ed97022ac3f7541ed799503cc92b7c5c828530634ecf；7路径reverse-check及scratch重建7/7。
- source-manifest.json SHA256 8b544ad991764bd8fca632ceafaf1c675ff6c4e30ba69ebf04174b2b3c11dab0。
- evidence-manifest.json 94文件 SHA256 22f6601c69f22b8f8f4be73e054dad9be711bc5d37431fc35e891b6e56755222，冻结回读一致；含两轮专项、测试源码、实际SQLite/IDB、样本与回归日志，不含全部浏览器缓存或构建目录。
- live-final/evidence.json SHA256 e8b9e5027ee0de41a1c767cee17e226f8af459db2d3a401e9060c48154c22435。
- 原I4c源码4045/4045、前序稳定证据3080/3080，既有零字节WAL缺失口径不变，无新增差异；N3c-1c2源码5/5。

## 收口与下一步

N3c-1a复制、1b ZIP、1c1对象删除Undo、1c2普通C删除Undo、1d断线/WebDAV拒绝/实际延迟均限定通过；同对象多专业视图已由N3b-3c3验证。N3c-1限定收口，仍非全产品切换。
下一步N3c-2：完整维护停写、恢复准入/拒绝与可信floor。先只读核查现有N2恢复契约、browser writer和可信Host实际入口、epoch/fence、registry/IDB/receipt/media inventory及旧窗口止写证据，制定最小可恢复计划；任何未证明writer停写、可信floor或同namespace时拒绝恢复；旧生产数据和服务保持不变。随后N3c-3完整回归冻结；N4正式产品transport/API/MCP/Agent/Web、N5真实新故事、N6独立复核和切换仍待。WAR-164 In Progress、WAR-159阻塞不变。
