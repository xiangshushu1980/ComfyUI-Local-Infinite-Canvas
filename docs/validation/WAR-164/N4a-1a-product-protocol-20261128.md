# WAR-164 · N4a-1a — 正式 CLI 组合、整数协议与连接登记

2026-11-28；N4a-1a scoped PASS，Ready for N4a-1b。Eric/DCR kshell，ChatGPT直接实施，隔离树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + 累计补丁。N3c-3冻结4139/4139及reverse-check通过。依据N4a-0方案、实际Runtime和服务契约。未修改生产、提交、合并、部署或调用真实模型/GPU。

## 实施

- 正式包dist/index.js新增显式 integer init|serve|mcp /absolute/config.json 分支；旧HTTP/MCP分支保留，按模式动态import，不在整数模式启动旧session/旧writer、版本探测或Codex线程预热。产品配置integer-product-service/1，复用已有N2私有文件、规范路径、空根初始化与Runtime装配，不重建权威。单Runtime及独占runtime lock，先listen后reconcile，ready前不开放业务，SIGTERM/SIGINT drain。旧隔离服务format独立，既有端口门不改变。新模式仅独立loopback origin/port/profile；配置profile不能与workspace/backend重叠。MCP仅加载owner凭据，不打开第二Runtime或SQLite写者。新浏览器凭据与owner/operator分离；reviewer in-process cap保留、没有对外reviewer接口。实际profile由受信本机操作者登记，路径自报及Origin/凭据只作绑定检查，不是物理profile或恶意本机代码的证明。
- 共享server/integer-product-protocol.ts中Zod strict schemas与统一工具registry，数值1..2147483647，explicit namespace/ST/C，连接clientId/connectionId/navigationEpoch严格，禁止旧string projectId、未知字段、隐式active fallback。当前四个真实工具integer_workspace、integer_list_connections、integer_check_target、director_story_snapshot，HTTP /api/tools与实际stdio MCP用同一registry与handler；snapshot从真实Runtime查询。连接发现/target为路由观察，confirmedGraph:false，不把registry ready或browser self-report当durable graph。没有普通写工具、raw ack/claim、维护解封、外部执行入口，不以stub返回成功。
- SSE /integer/events 使用Authorization header（fetch streaming，非URL token）；要求登记browser token、匹配Origin/profile，服务生成connectionId。POST /integer/browser/state校验现存连接、namespace、Registry/Story scope及navigationEpoch；同一代次不可换scope，重连取消旧连接及旧观察，断开移除，restart清空路由。保留clientId/connectionId非业务随机相关标识。当前尚无storage RPC、pending tool request/deadline或browser graph epoch/revision接线；后续必须做真实可信IDB绑定、actual readback、全量published/receipt双向核对、重连/未知提交阻断及重入防护，不能把此路由状态当写授权。
- 初版build因MCP callback类型推断TS7006失败；补显式input/extra类型后通过。最终测试新增凭据相异、profile重叠、未知format/查询、未登记状态、旧MCP catalog反例。未改Web源码，不重复Web build/typecheck或Chrome回归，Docker依赖闭包仍N4a-1b。

## 实际验收

新隔离HOME/TMP/端口及fresh Registry5 workspace/backend，直接Runtime预置两ready Story及一pending Story后关闭，正式CLI启动同根。真实Node HTTP/SSE客户端2路（不是Chrome），实际stdio MCP SDK Client连接编译CLI，4工具清单、HTTP/MCP scope结果一致；数值/string/未知字段/错scope、旧writer/维护raw接口、不同凭据、错误profile、旧连接及navigation代次、断开、同client重连均按预期拒绝；duplicate port/同根第二Runtime拒绝，实际SIGTERM/SIGINT与重开namespace一致、旧路由清空。旧stdio CLI在独立测试HOME实际listTools仍37个，不开启旧HTTP或执行模型。无GPU/外部dispatch。首轮72/72、最终78/78（4.948s），两轮保存实际检查清单。实际SQLite检查4/4（registry/sequences/ST1/ST2），fixture测试结束清理临时数据库，保留检查结果而非数据库副本。Agent全套375 PASS/2 gated SKIP/0 fail（70.958s）；原N2 compiled isolated HTTP fresh test 1 PASS/1 gated SKIP。未重跑历史专业fixture。无新的Web源修改，N3c-3全量Chrome历史证据保留，不冒充本轮复测。

## 冻结

证据 ~/.local/share/canvas-lab-validation/WAR-164/N4a-1a/
- 7路径patch N4a-1a-source.patch SHA256 b1b7e8885883001f5428cf4277a2ed71d1f6c12b3fd0a794e9a70eca830c0ba9，reverse-check及scratch实际重建7/7。
- source-manifest.json SHA256 4cc5e1683be945d0ac07ec6c130d9d6f3cf743c78bfffa7b4eaed08250fdbfe8。
- product-final.json SHA256 79e424d42f09f6794ff01ebfbfd83c5e5bc44f742c471442a0e7de30aabaed3f。
- evidence-manifest.json 22文件 SHA256 73617c8445e57953865b7ce025bc2a294955b0e99819eda00578be01783c01df，逐项回读一致，含初版build失败及最终专项/回归、源码补丁。原I4c源码4045/4045、前序稳定证据4007/4007（既有零字节WAL缺失口径），N4a-0三个证据SHA另核验一致，N3累计未触碰路径4136/4136不变。生产3000/8190/17373仍监听，固定候选3324/17474未监听。

## 下一步

N4a-1b：实际Chrome与真实HTTP/SSE browser storage adapter，优先细化高层intent/内部storage RPC，可信launch、同profile绑定、pending/connection/navigation/graph epoch/revision、actual IDB read/commit/edit/readFile及confirmed inventory、断线/丢响应/旧窗口/CAS/迟到回执/未确认publication反例；不公开raw reserve/prepare/ack/claim或维护release，不做自动重发，不依赖fixture port。可按最小可验单元拆分，先只读可信连接及storage read，再创建/编辑闭环。Docker共享浏览器契约依赖闭包检查，保留无正式生产切换、无真实模型/GPU约束。WAR-164 In Progress，WAR-159仍阻塞。N4a尚未收口。
