# WAR-164 · N3c-3 — N3 完整回归、结构审计及累计冻结

2026-11-28；N3c-3 scoped PASS，N3 核心隔离整数 Canvas 限定验收收口，Ready for N4a。并非产品正式切换或全量外部执行/灾备验收。Eric / DCR kshell / 当前 ChatGPT 直接执行；隔离树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067。N3c-2b2 前序冻结5路径初始校验通过。本轮不修改业务源码、不提交、不合并、不部署、不调用真实GPU/H3/Codex推理；读取现行任务入口及相关设计/Skill。

## 1. 实际回归

- 全部14个整数Canvas浏览器脚本，其中恢复release脚本五种独立模式，18个实际独立Chrome实验，553/553，0失败；真实IDB/SQLite、受控loopback、外部调用0、GPU0。每个实验独立HOME/TMP/profile，分批并发。
- 各专项：idb41、store32、page24、media31、director-views32、generation47、copy30、zip42、delete47、project-delete36、offline35、recovery-inspection38、recovery-admission27、release-success42、interrupt20、claimed9、unconfirmed9、preserve-failure11。全部exit0；68个浏览器SQLite integrity_check及FK检查通过。详细原始记录及browser-final-verification.json。
- 当前累计源码 Agent npm test 377 tests /375 PASS/2 gated SKIP/0 FAIL，76.536s；扩展N2 10个文件14 tests/4 PASS/10 gated SKIP/0 FAIL，含compiled fresh isolated HTTP、ordered pair、evidence snapshot、blob reuse。旧Director Activity node:test 4/4。Agent build、Web typecheck、隔离Web build PASS。
- 实际新Registry5 CPU摄影机专项（明确绝对只读原资产路径、独立HOME/TMP、CUDA_VISIBLE_DEVICES为空）3/3，160.294s：S5/S9 Blocking shared reopen、BL INSERT fault后实际原子恢复、BL2、保留S5/V2/A1及S9/A3 44mm Local Lens实际apply/reopen；sidecar反例拒绝；另一独立ST1 PAN_TILT 97帧、BL0、recover duplicate。两副本8个SQLite integrity/FK通过。首轮路径因隔离HOME错误失败1/3，未进入真实相机步骤；保留日志，绝对路径复验通过。未重复真实GPU渲染。实际CPU证据为camera-tmp-r2下两个war164根。
- 尝试旧N2联合复验：原N2c-2d2 99文件核验后使用既有clone脚本创建新隔离副本，保留原输入；旧Registry2，当前要求Registry5，实际在打开registry时拒绝（unsupported registry schema，0/1，未到任何外部执行）。只读核查旧副本SQLite integrity=ok与schema差异。不能把此项算为PASS，也不为复跑而迁移/放宽schema；其历史N2c-3c联合、N2c-3b实际crash等权威证据仍保留。当前schema的完整专业联合及新故事真实闭环需N5验收；其余需要旧专业fixture的门控项本轮没有复跑，不计PASS。Bun不在PATH及已查安装路径，旧6个bun:test文件未执行；不擅自安装。旧生产Web/Agent路径并未正式接线。旧Web其他专用live脚本非当前整数核心回归，不声称已复跑。

## 2. 结构审计

按TS AST本地静态import/export与字面动态import递归扫描web/src/integer-main.tsx、编译dist/index.js、dist/director-service/integer-runtime.js、dist/director-service/integer-service-cli.js，分别44/21/51/53模块。旧use-canvas-store/use-asset-store/canvas-persistence/app-sync-legacy/business-resolver/story-registry等指定旧存储/解析模块依赖0；非字面动态import0、未解析本地import0。此为指定入口和指定模块的结构检查，不代表所有旧产品源码、外部依赖或旧UUID清理完成。
- 新整数核心业务ID由shared allocator/registry及严格Graph4/IDB4/Registry5，未见新整数核心随机ID分配；配置模块use-config-store仍有PromptCloud API及Model Channel的nanoid，N4按其持久业务类别清理。普通Agent dist/index.js仍有旧canvas/operations/session的UUID，正式接口清理待N4；传输correlation/外部原生ID/namespace/临时文件例外逐项分类，不一律改整数。
- 整数UI通过旧组件的纯显示投影复用，不使用旧持久化store；隔离入口必须有可信host binding，旧数据拒绝回退。专业视图、媒体、生命周期、恢复与旧WebDAV阻断经本轮全量真实专项验收。实际产品统一transport、权限和MCP/Agent接线待N4，不能把fixture桥接当正式产品功能。

## 3. 累计冻结

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N3c-3/。独立GIT_INDEX_FILE read-tree HEAD+add -A，binary full-index patch；reverse-check PASS，另一独立index实际cached apply，stage entries逐字节一致，未改真实暂存区。累计继承I4/short ID及WAR-164实施，164变更路径；4139 tracked/nonignored路径（包括3个历史相对symlink，按原link文本核验），181108863 bytes；末次回读4139/4139未变化。首次manifest生成发现原有symlink，按N2c-3c清单格式记录，未解引用或更改。
- N3c-cumulative.patch SHA256 f9d0c4f6af9003e91da7d0c264442e04e1d83dee6b2e512c41f081fdbc9a89bb。
- cumulative-source-manifest.json SHA256 bb1eeaccf65cbccf787044f6cc496fdf0d4f1c68447201ec81d870e67ac4d1b8。
- freeze-tree-entries.nul 与 reconstruct-tree-entries.nul SHA256 均为4c4611ba066810cf2adba32f328b950bad19138becd0ea2dc4c5c5c85fa452f7。
- evidence-manifest.json 472文件，SHA256 0df412056bcee75b516c9e86b91b4e5c962b036a0a4019d87081bbfecb720af9；冻结逐文件回读通过，选定浏览器IDB/实际数据库/原始测试证据和新CPU实验、旧schema拒绝记录、源码清单，不含全部浏览器缓存或运行环境；非异机备份。
- browser-final-verification.json SHA256 8f0959716f85d8315db0613f0bfcfd1feb6aa2d7995bffff4064b6872b246681；camera-final-verification.json SHA256 9261e4b1cab8e594e43afb0a20987c85075f789318200cfd5ba09ff0c636f979；structure-audit.json SHA256 d8f3cace36ab4616235b13f292857aefc94758d3f7e8ee1447aed811cd4ff40a。
- 原I4c源码4045/4045、前序稳定证据3535/3535，既有零字节WAL缺失口径保持，未发现新增差异；生产3000/8190/17373原监听，候选3324/17474未监听。

## 4. 结论与 N4 接续

N3限定收口：同一累计源码下整数Canvas核心全部553/553通过，受控恢复限定范围不扩大。遗留物理旧备份替换、跨设备全部writer停写、掉电恢复、外部真实GPU/H3/Codex、完整新schema专业联合、旧Bun和正式产品transport均未冒充通过。不得放宽缺独立floor、无法证明旧writer隔离、未确认publication/claim等恢复门，保持旧生产环境/证据。

下一步N4a：先做正式产品入口/统一整数HTTP、stdio MCP、Agent与Web transport的现场接线核查及最小实施计划；复用既有single Runtime/coordinator与受信browser storage port，不并行建立永久第二权威或ID映射；明确客户端身份、workspace/C/ST scope、request correlation、重连/断线、生命周期和维护内部adapter的权限边界；保留外部opaque ID、sha256与现有专业Gate。旧字符串普通Canvas入口与旧Writer退役方案需逐项证明，正式产品transport与实际新schema闭环在隔离环境验收，不切换生产。N4b创作投影/任务prompt/技术细节，N4c短引用展示及旧映射清理，N5真实新故事重建与实测上下文/DOM前后对照（补当前schema专业联合），N6独立复核及用户批准正式切换。WAR-164 In Progress，WAR-159阻塞不变。
