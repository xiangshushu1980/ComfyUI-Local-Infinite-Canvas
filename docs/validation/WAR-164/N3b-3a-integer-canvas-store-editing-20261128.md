# WAR-164 · N3b-3a — 整数 Canvas Store、可编辑状态与 Story Bootstrap

2026-11-28；N3b-3a scoped PASS / N3b-3 remains In Progress。Eric DCR kshell 在线；隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + 累计未提交补丁。N3b-2 8/8 source hash 和 reverse-check，阶段后 before 副本 8/8。遵循 D2、N3a 与 N3b-2；本轮未部署、未修改生产画布、未调用真实 GPU/H3/Codex。

## 1. 设计边界与实现
N3b-3 实际旧 Web 页面大量同步字符串身份、局部乐观更新、媒体及生成副作用，避免一次性混合身份/编辑/传输/生成迁移。本轮先完成可复用的真实浏览器整数 Store 核心，后续迁移已有 React 页面及 Agent 调用方，不新增第二套大编辑器。**尚未接真实旧页面的 DOM、旧 Agent transport 或旧组件；N3b-3 未完成。**
- Registry schema3→4 fresh-only：显式 bootstrap 操作，Story-origin ready C 复用原 C/ST，不分配第二个C；新浏览器发布CMD独立于Story provisioning CMD。仅 story-origin 允许，partial unique index 保证每C最多一个 published bootstrap，openRegistry检查guard，普通C拒绝bootstrap。批量inventory验证原普通C creation CMD或Story bootstrap CMD来源，历史schema3拒绝。旧N3b-1/2 fixture不迁移，测试新建。后续若还需schema变化按明确版本门。
- Graph format integer-canvas-graph/2、IDB schema2（fresh-only）：immutable creation records及CMD receipts不改写，新增按collection revision排序的稀疏 edit journal，currentRecords投影当前数据，历史creation proof按当时revision重建 records+edits。每revision由创建或编辑产生、不得有空洞/碰撞；编辑只允许类型化既有对象字段（C title/background/showImageInfo、N title/content/x/y/w/h、VW layout、IT content、M title/note、CH title），验证同C/有效尺寸/禁止ID和文件元数据修改。无删除/恢复复用、无链接修改、无普通Agent edit CMD独立幂等协议，编辑CAS以revision为契约。不可变媒体和创建证据保持，未设计大型新同步层。当前journal未做长期压缩和拖动热路径性能证明，N3c-1测量后按需要优化；不能将每帧拖动直接当durable edit。
- editIntegerCanvas 使用严格durability IDB读写事务，完整base equality CAS/epoch/fence，原 records 与receipt/files不动；applyGraphEdit纯共享契约。旧schema1拒绝升级且原字节/内容保护。真实旧库不动。
- CanvasPublicationHost 新增 readConfirmed/create/edit：可信host批量检查已发布inventory，创建走reserve→prepare→实际IDB→confirm；编辑只在已确认graph上进行并实际回读edit event；不提供浏览器裸ack。保留N3b-2实际receipt与媒体校验。N3b-3a test transport仅Playwright exposeBinding到实际host与实际IDB；**不是正式HTTP/MCP/Agent传输**，不信任任意生产页面返回值。已有对象断线编辑仍未接通（D2要求在N3c-1验证），当前通过host才编辑。
- web/src/stores/canvas/use-integer-canvas-store.ts：Zustand vanilla新整数Store factory，显式绑定namespace/port、hydrate/reload，接受已验证持久化graph后才更新本地快照，apply与applyAgent指向同函数；createCanvas/bootstrapStoryCanvas/add_node/connect_nodes/add_objects/edit_objects；调用者给新ID/错误字段/字符串整数拒绝，不分号、不随机fallback。创建结果重算proposal及receipt，immutable内存快照；stale window不自动重试或刷新覆写。通用batch支持F/M/IT/VW/G/CH/MSG，非真实产品上传/生成/插件接线。本轮实际产品 legacy store/CanvasProjectPage/Agent桥保持原样，不宣称已替换。

## 2. 实际验收
独立HOME/XDG/TMP短socket目录（socket-tmp.txt），CUDA_VISIBLE_DEVICES空、PYTHONDONTWRITEBYTECODE=1；Vite loopback动态端口、Chromium headless disable-gpu、Playwright Core 1.61.1已安装路径沿用N3b-2，独立persistent profile、route封禁其他origin。node tests/integer-canvas-store-live.mjs，WAR164_STORE_EVIDENCE=新不存在目录；实际compiled Agent runtime、Zustand Store与IDB，不是mock存储。
- store-first 32/32 PASS 18403ms，实际两tabs：C1、N1/N2、L1，rev4；错误字段/字符串/改ID拒绝；同rev4的UI/Agent action竞争仅一个commit，rev5，creation records不变；旧window拒绝新创建且内存仍rev4；reload后单事务改C1标题和N2内容，rev6；CMD2历史receipt验证；ST1/C2原C2 bootstrap CMD6 rev7，拒重复和普通C bootstrap，C2 N3，普通C3证明未另耗C；跨C edit拒绝。批量CMD9在C1创建N4/F1/IT1/M1/VW1/CH1/MSG1/G1，5字节真实Blob SHA回读；编辑VW布局，文件元数据编辑拒绝，旧/新creation receipt验证。浏览器进程和Runtime关闭重开，graph和projection完全一致；epoch2 fence阻止旧tab编辑；最终rev11，15 immutable creation records、3 edit events、8 published browser CMDs(1,2,3,4,6,7,8,9)，ST1 provisioning CMD5。故意保留fence与旧schema1反例，不能作正式恢复基线。
- N3b-2原41项使用新IDB schema2 fresh fixture 41/41 PASS 13953ms。原实验脚本仅调整raw IDB版本，保留N3b-2原证据。
- Canvas authority专项5/5 PASS 4586.939676ms（包含前4项、真实6 SIGKILL、4并发process）；新测试双bootstrap prepared竞争唯一published、second ack UNIQUE拒绝且仍prepared、exact replay、普通C拒绝、C/ST高水位不变；schema3 version门反例拒绝原文件不变。真实IDB bootstrap另由store实验验证；authority专项ack是受控回执不是浏览器证据。
- Agent npm test 377 tests/375 pass/0 fail/2 gated skip，68283.11608ms；Agent tsc build、专项strict test TS、Web typecheck及隔离Vite build PASS，已有大chunk/动态import warning。Web旧Bun回归仍未运行（前轮确认Eric无Bun，未安装）；N2专业环境gated项未重跑，新schema4专业联动后续需重建。没有真实外部能力证明。
- 首次实现及测试均通过，未发生失败后拼接验收。所有新fixture SQLite quick_check/FK PASS。原I4c source4045/4045，前序稳定保护1860/1860；既有零byte WAL absent不变。生产3000/8190/17373监听，隔离3324/17474未监听；test Vite与Chrome均关闭，无生产重启。

## 3. 冻结
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N3b-3a/。
- N3b-3a-source.patch SHA256 93fdc496fb77a774689af46bb75719daba4e3af765b01c9adb3005dc1e2d35ca，reverse-check PASS。
- source-manifest.json 11路径 SHA256 0dde769ae91d8863a9e4444f6c119dc44d5a4cbbe633774e8308c26e84a32d00。
- evidence-manifest.json 68文件/3133567 bytes SHA256 7587528203f0ea7264c1a7369b13e8fc1b37b4f756e78c25da3e752a563bd5c2（关停后IDB/Local Storage、SQLite、evidence JSON，非完整Chrome缓存）。
- registry-states.json SHA256 a7fb85aba934883a8314741b3a14bef279c5aef80ce22f96e4c3c8fced0f6e2c。
- protection-recheck.json SHA256 c0897e45950ac2dbdd7ac623db3a02eae4281ebb1ee7be2287a1fe57856d3879。
无commit/merge/deploy；累计恢复用N2c完整patch + N3b-1/2/3a逐级delta；N3c-3最终累计冻结。

## 4. 余下N3b-3接续门
- N3b-3b 优先迁移实际已有Canvas产品入口：核查路由/legacy hydration import graph，独立新整数入口只用新store（不启动v1/v2 seed），复用现有项目列表、画布节点/连线呈现、拖动/编辑组件，不建立新的大编辑器；明确数值ID类型到React key/URL短表示的单向边界，无持久映射。普通创建/rename/open/节点菜单/拖动/连线与原Agent操作桥走同一Store action，实际React DOM Chrome操作与reload、同窗口/双窗口CAS验收；仍隔离profile，未接通的旧功能明确禁用而非随机fallback。测试transport仅可信隔离宿主，N4正式协议。不把测试action调用当DOM验收。
- N3b-3c 完成其余真实创建路径与typed关系：组/primary/插件host、批量媒体及F/M/IT/CH/MSG/G、generation side-effect必须durable后才允许，VW目标typed Director ref与布局投影；完整调用点清单逐项分类，原字符串/随机ID业务入口最终退役（N4协议接线）；复制/粘贴/删除/Undo与显式导入可随N3c-1闭环但必须明确无绕过。根据实际复杂度最小拆分，不提前商业级重构。N3b-3真实产品路径验收后才N3c-1，N3c-2维护停写恢复，N3c-3结构回归，N4正式transport，N5新故事，N6独立复核和用户批准切换。WAR-164 In Progress，WAR-159阻塞保留。
