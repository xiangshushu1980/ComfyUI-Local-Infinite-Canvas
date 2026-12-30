# WAR-164 · N3b-3c1 — 分组、主内容、真实媒体上传与资产共享

2026-11-28；N3b-3c1 scoped PASS / N3b-3c remains In Progress。Eric DCR kshell 在线；隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + 累计未提交补丁。N3b-3b source 12/12 hash 与 reverse-check；本轮修改后使用before副本验证12/12。先最小切片完成group/primary/M/F/IT，后续N3b-3c2处理CH/MSG/G及生成副作用、再专业VW与调用路径收口；不改生产、不执行真实GPU/H3/Codex。

## 1. 实现
- canvas-graph-contract.ts Graph format3、浏览器IDB schema3 fresh-only，Registry schema4不变；显式NodeRelations group/primary（整数或null），与原布局编辑共用严格CAS，历史creation records/receipt/files不变。每次关系事件校验当时已存在对象的有效图，不允许指向未来创建对象、非group、自引用、循环、跨C、错primary owner/type、字符串ID或改写file/其他关系。原immutable creation graph独立验证，当前投影重放edit journal，历史proposal/receipt按当时revision重建。关系编辑不分配ID；现仅支持group membership/primary，不是全量group auto-wrap、多选分组或组拖动子节点/布局几何行为。
- web integer-media.ts：通过真实File读取字节、SHA256、MIME和大小；新媒体一CMD创建N/IT/M/F并原子发布；追加到现有N仅创建IT/M/F，保留旧主内容直到明确选择；共享M/F在同workspace跨C引用，只创建N/IT；使用当前已确认graph、明确目标与revision，异步读取文件后核对active canvas及epoch/revision，禁止随机ID、旧媒体服务或回退。新入口复用已有CanvasNode、创建菜单，增加小型整数媒体/分组控制条，未把旧上传/资产管理/批量选择组件全量迁移。真实媒体显示通过已校验Blob及临时object URL，非持久化storageKey，切换/离开时回收URL；主文本编辑有IT时修改IT content而非N影子内容。媒体格式白名单含常见图/音/视频，隔离上传临时32MiB上限（测试传输未生产化）；仅真实PNG解码已验证，未声称音视频播放、大文件、媒体格式嗅探或导入导出验证；大小限制待正式transport评估。
- 旧schema2拒绝自动升级/清除（实际Chrome负例），无自动迁移。页面仍是隔离整数入口及受控可信host/Agent桥，未部署/启用生产路由；CH/MSG/G、专业VW、插件、生成及完整删除/Undo/复制等尚未接通，不能宣称N3b-3c整体完成。

## 2. 真实实验
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N3b-3c1/。命令 web: WAR164_MEDIA_EVIDENCE=新的绝对不存在目录 node tests/integer-canvas-media-live.mjs；先Agent npm run build，短独立TMPDIR（记录文件）、HOME/XDG隔离、CUDA_VISIBLE_DEVICES空、PYTHONDONTWRITEBYTECODE=1，已有Playwright Core1.61.1/Chromium headless disable-gpu，Vite loopback动态端口、独立persistent profile、外origin route阻断。
- media-first 10项通过后失败：测试selector误用“分组”，实际既有菜单“组”；media-r2 11/12后失败：self group合法拒绝为group cycle，测试只匹配invalid group；修正selector与断言并记录实际异常；两轮失败日志、测试脚本和独立profile保留，未拼接计数。media-r3全新profile最终31/31 PASS 26024ms。
- 真实2x2红/蓝PNG上传，C1 CMD1 rev1；CMD2 rev2 N1/M1/F1/IT1同事务，实际blob渲染naturalWidth=2及SHA回读；CMD3 rev3追加M2/F2/IT2无新N；rev4主IT1→IT2，浏览器canvas像素读回蓝色，旧immutable N1创建链接仍IT1，原CMD2 receipt重新验证；rev5菜单创建group N2/CMD4，rev6 N1加入N2；self、wrong owner、dangling、string拒绝且rev不增；rev7解除关系；rev8创建N3/CMD5，rev9 N2加入N3，N3→N2循环拒绝；C2 CMD6 rev10，跨C共享M2/F2插入N4/IT3 CMD7 rev11，F仍2个、实际C2 PNG渲染；跨C group/primary拒绝。两个实际页面以rev11竞争：A选择IT1 rev12，B旧group提交CAS拒绝，reload恢复；关闭浏览器和Runtime重开精确graph、原CMD2再次确认、实际像素恢复红色。独立旧schema2 marker拒绝升级且原值保留，无unexpected pageerror。最终rev12、13 immutable records、5 edit events、7 published CMD、2C/4N/2M/2F/3IT。63实际请求路径中无旧Canvas/媒体/asset/config store。
- 独立纯契约反例在冻结graph内存副本上运行：rev4指向之后才创建的N3拒绝、IT2改audio后原历史primary切换拒绝、试图改file关系拒绝、原graph不变，4/4。extra-contract-probes.log。
- 新鲜实际浏览器回归：page24/24 22501ms、Store32/32 14262ms、IDB41/41 14515ms。Agent全量377 tests/375 pass/0 fail/2 gated skip，73681.734524ms；Agent build、Web tsc、Vite双入口build PASS（已有chunk/dynamic import warning）。旧Web Bun suite未执行（前阶段核查无Bun，未安装）。N2真实外部专业gated不重跑。
- 全6组fixture SQLite quick_check/FK PASS。原I4c source4045/4045，前序稳定保护2016/2016（含N3b-3b 88）；已知零byte WAL absent保持。正式3000/8190/17373监听，3324/17474未监听；测试Vite/Chrome结束，无生产重启/改写。

## 3. 冻结
- N3b-3c1-source.patch SHA256 bdd1cf02a7b38571988cd66b9edf4296f19b0b3c5f499a66235086932d5b814c，reverse-check PASS。
- source-manifest.json 7路径 SHA256 6c4633aa25267ee2d84bbea904889bbd996fbea71e4a48da0fe06f2cc93feeff。
- evidence-manifest.json 130文件/2054350 bytes SHA256 8841a6b74408efb976b78f70bdbc1fd7614575dffbc9d30eed6ee246dd0b2563（含失败profile、成功profile、各回归、关停SQLite/IDB/Local Storage、evidence JSON、截图、失败脚本/日志，非全部Chrome缓存）。
- registry-states.json SHA256 cba692a5e076ca88f15e00e848c7066612df040ce43e86174ca1045ac968a614。
- protection-recheck.json SHA256 1c143151fde41114756e63a98131959dd1d25ff4b4b33344237161878bac9297。
- media-r3/canvas.png SHA256 c0fa4e2999003511f000a43af97ffbabbaf8af4575146a318a52c14c043fd11d。
无commit/merge/deploy。N2c累计patch+N3b-1/2/3a/3b/3c1逐级delta，最终N3c-3累计冻结。旧/失败/fenced fixture不得作为新验收基线。

## 4. 下一步
N3b-3c2：CH/MSG及G实际创建入口、受控生成执行门，要求持久化计划与可信回读之后才能触发外部操作，重复/失回执/未确认/过期revision不重复dispatch，真实推理0；依实际现状处理专业VW单独切片并完成N3a调用点分类，原产品全量迁移留N4。组几何/批量、媒体播放与大型文件、插件及专业视图未验，明确后续边界。N3c-1复制/导入/删除/Undo/断线/延迟，N3c-2完整停写恢复，N3c-3结构回归冻结，N4正式协议，N5真实新故事，N6独立复核/用户批准切换。WAR-164 In Progress，WAR-159阻塞保持。
