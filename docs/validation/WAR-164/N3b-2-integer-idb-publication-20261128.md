# WAR-164 · N3b-2 — 整数 IndexedDB 图与可信发布专项验收

2026-11-28；N3b-2 scoped PASS / Ready for N3b-3（追加式创建存储底座，不是完整产品 UI 或恢复验收）。Eric DCR kshell 在线；隔离树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128；HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + 累计补丁。N3b-1 source 5/5 hash 与 reverse-check，阶段后以before副本核对5/5。8路径本轮变更，无生产代码部署、数据写入、真实GPU/H3/Codex。

## 1. 实现
- canvas-identity-contract.ts 拆出浏览器安全类型（无SQLite运行时）；canvas-graph-contract.ts pure shared normalized graph / typed draft links / canonical JSON SHA256。明确 namespace/epoch/revision/C/CMD/createdRevision，C/N/L/M/F/IT/VW/G/CH/MSG，连接端点、group cycle、primary归属、重复/悬空、跨C非共享引用校验；共享 M/F 同workspace、已发布来源，不复制文件；两个独立VW可引用同N。临时index只用于一次draft解析，不持久映射；完整语义intent digest、分配集合、base/post graph digest与新records绑定。数据内容与身份链接分离，当前append-only核心；正式产品metadata/插件/Director投影适配、编辑/删除/undo尚未实现，不将normalized fixture宣称为完整Web schema。
- web/src/lib/canvas-persistence-integer.ts：新IDB canvas-lab-integer schema1，graph/receipts/files三store，显式初始化，普通open不得创建，namespace严格绑定；旧 infinite-canvas DB及已知legacy localStorage keys拒绝，不自动迁移/清除或写fallback。strict durability实际事务检查，graph+CMD receipt+新不可变Blob同一readwrite事务；事务内比对完整已读base/CAS，重复CMD exact replay，无新版本；文件预计算实际bytes SHA，add禁止覆盖，回读再次hash。持久epoch+fenced门禁止旧prepared写；无自动unseal。现恢复只是IDB端停写门，不是跨origin/profile完整停写证明、跨库恢复或物理断电试验。
- canvas-publication-host.ts：可信进程安装 storage port（测试为真实Playwright页面 evaluate 实际读IDB），owner预约与prepare，operator capability只留host；confirm不接受任意调用者receipt JSON，而从已绑定profile read实际graph/receipt并重算exact proposal、历史append base、同revision records、media bytes，才ack；commit返回成功不是充分条件。pending/unpublished provenance阻止继续预约；batch inventory在同一Registry检查所有C/typed object/CMD归属；未暴露新HTTP端点或operator token。可信本机浏览器代码/宿主为信任边界，不声称抵御恶意修改整个浏览器存储或伪造可信adapter；生产实际浏览器路由/可信回读适配N4、恢复N3c。N3b-3需接现有普通Canvas真实store和创建路径，明确story-origin C graph bootstrap（当前仅普通C）, 真实产品编辑/副作用/媒体和调用方转换，保持CAS与receipt契约，不能用旧随机ID fallback。append-only历史重建方法须随真实可编辑数据扩展，不能直接假设编辑后历史records不变。
- 不新增服务，未改旧IndexedDB/store正式入口；本轮独立测试 fixture通过Vite loopback动态端口直接运行新模块，非真实完整产品页面。所有IDB实验使用新profile，无外部网络（route阻断其他origin）、headless Chromium disable-gpu，媒体是11字节合成二进制测试数据，不是新生成视频。新registry schema3无迁移。

## 2. 真实实验及整改过程
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N3b-2/。Playwright Core 1.61.1 已有路径 /home/sean/projects/entity-canvas-studio/node_modules/.pnpm/playwright-core@1.61.1/node_modules/playwright-core；Chromium /home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome。独立HOME/XDG/TMP，CUDA_VISIBLE_DEVICES空、PYTHONDONTWRITEBYTECODE=1。命令在web：WAR164_IDB_EVIDENCE=新的绝对不存在目录 node tests/integer-canvas-idb-live.mjs；先agent npm run build；新短socket TMPDIR由mktemp -d /tmp/w164-idb.XXXXXX（记录path文件）。禁止复用原fixture。
- 初次 web typecheck 失败：type-only依赖间接引入node:sqlite，拆出pure contract后通过；Chrome首次启动SIGABRT，长TMPDIR SingletonSocket超长，未开始浏览器验收，保留live-first/log，不调整生产环境。
- r2新profile完整38/38 PASS，83598ms。逐记录重复获取Registry/allocator锁，12对象后reserve+prepare 5.9-15.3秒；为减少重复检查，新增单次batch inventory，未降低权限；r2源码快照保留。最终strict IDB durability、旧localStorage拒绝及伪造receipt反例，fresh live-final完整41/41 PASS 15174ms。两次全实验耗时不同检查数（不能当单节点延迟或精确5.51倍基准），最终样本reserve+prepare 498..1410ms（含测试宿主/浏览器往返/不同规模和并发；N3c-1正式测量）。
- actual Chromium同一profile两tabs，第一批 C1+12对象：3N、1L、1IT、1F、1M、2VW、1CH、1MSG、1G（13 records）；两VW同N，F真实Blob SHA回读；CMD1 replay不增rev。C2+N共享已发布M/F，CMD2 rev2；拒跨C L、错误primary owner、悬空F、字符串伪整数。CMD3..5 rejected draft reserved保留。
- 两tabs同expectedRev2分别prepared CMD6/7；真实IDB只有CMD6成功rev3，CMD7仍prepared无receipt；不重复申请、不自动重试。CMD8实际图+F commit rev4、受控丢host ack，registry仍prepared；未确认图阻断新预约。关闭整个persistent browser context/进程、关闭Runtime后同profile/origin重开，exact graph+receipt，原CMD8确认published，重放不增rev；更老CMD1历史receipt仍通过。
- CMD9实际IDB ConstraintError（仅fixture预插入孤立第二F key）导致两个媒体插入/graph/receipt事务全部回滚，第一F不存在，rev4、无receipt，registry prepared。CMD10故意raw插入单独receipt而无graph commit，host验证拒绝，仍prepared；保留反例，不作为clean restore基线。CMD11已prepare后由另tab设置epoch2/fenced，旧window不能写入；最终graph rev4 18records，4 published CMD(1,2,6,8)，3 reserved(3..5)，4 prepared(7,9..11)，无unexpected pageerror。单独legacy profile实测localStorage拒绝（测试随后主动去除该marker以继续独立负例）、旧IDB seed KEEP_LEGACY保留且新DB不存在；无生产数据操作。
- 全量Agent npm test 376/374 pass/0 fail/2 gated skip 72377.795269ms；Agent tsc build、Web npm run typecheck、Vite build隔离outDir PASS（已有大chunk与动态导入警告）。Web旧bun test未运行：Eric PATH及已知安装位置无Bun，未擅自安装；真实Chrome专项独立运行不依赖Bun。N2专业gated旧schema2不重跑，本轮无真实外部能力证明。
- 原I4c源码4045/4045，前序稳定保护1806/1806（N3b-1加30），已知零byte WAL absent保持；新3轮fixture SQLite quick_check/FK PASS。正式3000/17373/8190监听，3324/17474无监听；测试Vite/Chrome已关闭。未提交/merge/deploy。

## 3. 冻结
- N3b-2-source.patch SHA256 922df31392ee0239e55b0d83819d63e2e5cf6a71cdd1a6537899bfb3bd2f8203，reverse-check PASS。
- source-manifest.json 8路径 SHA256 d4c424fbb9fd901c7e02e2105b97d70ae4f3bdf8a92ca4ea6c6cdb4743d9f4b6。
- idb-evidence-manifest.json 54文件/640640 bytes SHA256 05707d9675e1f3846e47a30798099d66fe8f400be64e54430cc4f8aace8e4c27（实际关停后的IDB LevelDB/Local Storage、SQLite、evidence JSON；非整个Chrome cache/profile manifest）。
- registry-states.json SHA256 95cd8c07f6282df2827a2a0791adb3db6f34cb8ab50a7ba4bf52733f68c6af9c。
- protection-recheck.json SHA256 ef61c0d1f0c47979c003d93dcd498f1ff01990a92b909f70e7e3d3d11ba0dd73。
原失败与反例DB保持，不用作后续clean workspace。新stage patch以N3b-1累计树为基线；N2c累计patch + N3b-1 delta + N3b-2 delta可复建源码，最终N3c-3再完整冻结。

## 4. 接续
N3b-3先建立真实普通Canvas store的整数类型和创建/编辑桥接契约，尤其story-origin C图初始化、可编辑状态与append receipt的不可变证据分离、真实UI与Agent操作必须经trusted host/同一CAS、身份/媒体/资产/子项/视图及旧入口退役；按必要最小切片实施，不直接暴露裸ack，真实生成延后。N3c-1复制/断线/延迟，N3c-2完整停写与恢复，N3c-3结构/回归/冻结；N4正式产品协议，N5新故事，N6独立复核和用户切换批准。WAR-164 In Progress，WAR-159阻塞保留。
