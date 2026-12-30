# WAR-164 · N3b-3b — 整数 Canvas 实际页面与 Agent 操作桥专项验收

2026-11-28；N3b-3b scoped PASS / N3b-3 remains In Progress。Eric DCR kshell 在线；隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + 累计未提交补丁。N3b-3a source 11/11、reverse-check。遵循 D2、N3a、N3b-3a。本轮仅Web源码12路径；无Agent源码/schema变化，无生产部署、画布数据修改、真实GPU/H3/Codex推理。

## 1. 接线与边界
- 独立可构建入口 web/integer-canvas.html、src/integer-main.tsx，不导入原main/router/旧Canvas hydration；需要显式可信宿主绑定 namespace/IntegerCanvasPort/bindAgent，缺失即fail closed，不自动初始化、不使用旧格式/随机ID fallback。Vite两entry build，原index仍保留至N4/N6。新入口非默认生产路由，也不是第二个完整编辑器；薄层页面 src/pages/canvas/integer-project.tsx 复用实际InfiniteCanvas、CanvasNode、NodeCreateMenu、ConnectionPath/ActiveConnectionPath、项目卡片外壳。沿用整数Zustand Store与真实IDB/CAS/host。业务ID始终数字，URL/React渲染props以typed C/N/L短引用表示，无映射表、无字符串业务持久化。
- 为避免旧存储副作用，抽取现有image-storage的内存preview cache，原服务re-export保持原API，CanvasNode直接依赖纯内存cache；progress ring动态载入，只有存在stepProgress时才挂载，当前整数节点投影不提供该状态。项目卡片共用CanvasProjectCardSurface，旧列表行为保持；创建菜单新增可选allowedTypes，旧调用不限制。旧CanvasNode标题编辑加同步guard避免blur/Enter重复提交，可选开始编辑callback固定revision；新增handle DOM标记。原共享组件的完整旧产品回归未独立执行（Bun仍不可用）。
- 页面C创建、rename、open，现有菜单创建Text/Image/Video/Audio占位N，鼠标拖动/四角resize临时preview，mouseup只提交一次edit CAS；节点标题沿用已有编辑器，正文双击打开小型编辑侧栏、保存一次edit，不每键写库；连接手柄与动态曲线路径复用既有组件，落点创建L；平移/缩放为临时视图，尚未实现持久viewport/Director VW；旧窗口需显式reload，错误显示不自动覆盖；题名/手势开始revision固定，连接目标变动拒绝。无自动重试。现有完整媒体展示、生成、配置、FreeCard、Group/primary、插件、导入/导出、复制粘贴、删除、Undo等尚未接线，页面只提供已支持动作并注明限制，非功能全量替换。
- integer-canvas-agent-bridge.ts 绑定当前页面scope/namespace/revision，实际applyAgent与UI共用整数Store；返回已提交revision；拒错误scope/revision，不暴露裸operator ack。真实页面挂载/卸载绑定。**本轮Agent请求来自隔离Playwright binding，经实际可信host/runtime/IDB，而非正式Agent HTTP/MCP/SSE/Codex调用**。N4正式transport和产品集成，旧Agent桥未被替换；N3b-3c剩余操作需迁移。新入口不加载原业务配置store；theme/i18n非业务持久偏好仍复用。

## 2. 真实浏览器实验
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N3b-3b/。node tests/integer-canvas-page-live.mjs，WAR164_PAGE_EVIDENCE=新不存在目录；先已有compiled Agent build；Vite loopback动态端口、Chromium真实headless disable-gpu、独立persistent profile、1440x960、Playwright Core1.61.1既有依赖；独立HOME/XDG/TMP短socket，CUDA_VISIBLE_DEVICES空、PYTHONDONTWRITEBYTECODE=1，路由阻止其他origin。显式fixture初始化IDB后访问实际integer-canvas.html，真实DOM点击/输入/鼠标移动，不以直接Store动作替代UI验收；仅Agent测试通过受控绑定发实际请求。无模型推理。
- page-first 22/22 PASS 25528ms，保存first-source关键3文件与原证据；最终补复用ActiveConnectionPath、现有节点标题编辑与revision guard，fresh page-final 24/24 PASS 20978ms（不同检查数，不做性能对比）。
- 最终 C1 CMD1 rev1，页面rename rev2；菜单N1 CMD2 rev3；鼠标拖动8步仅一次commit rev4，x40→180/y40→110；正文DOM编辑rev5；Agent N2 CMD3 rev6，返回C1/rev6/N2；错误C与过期revision拒绝；实际连接handle drag中预览可见，L1 CMD4 rev7，端点数字1/2；实际四角resize7步一次commit rev8，340x240→395x285；节点标题双击编辑rev9，title Renamed N1；两真实tabs先后以同rev9保存，A提交Winner rev10、B stale拒绝，B reload恢复Winner；返回项目列表再open C1、page reload及关闭浏览器进程+runtime重开 exact graph，文本/连线恢复。
- 最终rev10，4 immutable creation records(C1,N1,N2,L1)，6 edits，4 published CMD1..4，无重复ID；截图 page-final/canvas.png SHA256 6240d746efc616b48020aba7ffc0414e08784bf61346e9bf11c4ee3c951c0cf1。独立unbound profile访问实际entry拒绝，数据库数0；实际bound profile只有canvas-lab-integer，无canvas/asset/config store localStorage业务key；61实际请求路径未包含旧Canvas writer、media writer、asset store、旧Agent bridge；无unexpected pageerror。
- 新fresh回归 N3b-3a Store 32/32 PASS 14430ms；N3b-2 IDB 41/41 PASS14762ms。Web npm run typecheck、Vite双入口build及独立generateBundle静态模块审计PASS；static closure 3 chunks /444 modules/0 forbidden旧main/router/Canvas/asset/image/file/config/Agent store。动态progress ring在当前fixture未加载，不将静态审计宣称为未来所有动态路径退役；现有large chunk及dynamic import警告保留。实际DOM在Vite开发入口运行，构建产物静态闭包独立核查，未宣称正式部署后完整端到端。Agent源码未变，复用N3b-3a 375 pass/2 gated skip证据而非本轮重跑。旧Web Bun suite未运行（前轮已核查无Bun）；未安装新依赖。
- 新四组fixture所有SQLite quick_check/FK PASS。原I4c source4045/4045，前序稳定保护1928/1928（含N3b-3a 68），既有零byte WAL absent不变。正式3000/17373/8190保持监听，3324/17474未监听，environment 0文件，隔离测试Vite/Chrome关闭。无commit/merge/deploy。

## 3. 冻结
- N3b-3b-source.patch SHA256 25f70f19c4575358d7221ac6b87e15f2223a7fc842beb420668c1109dbb3537d，reverse-check PASS。
- source-manifest.json 12路径 SHA256 c09765b9f162f13911f89570aa3f8f085b92336aa77bcd7bbbc0efc39a210892。
- evidence-manifest.json 88文件/1513859 bytes SHA256 1c973b6d09234975247f4564ac54a0a0f2dd9b513ce55f8a76b2ca32b7bd2f4b（关停后实际IDB/Local Storage、SQLite、evidence JSON、截图、构建模块审计，非整个Chrome缓存及全部构建输出）。
- registry-states.json SHA256 acf69a59cf590879660f3427e59b6ad1443bebf91e2f05fe7ad9a2c37eda3f13。
- protection-recheck.json SHA256 21e8b57c0a53f13133a2c155024938a09b5d4a98539dccfa4a1e4b3e16f73fbd。
- build-static-closure.json SHA256 32695e2efe8ac171bbe1decffcb85d2590d2fb57ec88eb11e11208e87fb68a8f。
N2c累计patch+N3b-1/2/3a/3b逐级delta，N3c-3完整冻结；原fixture保持不可复用为新验收基线。

## 4. 下一步
N3b-3c 先将group/primary等typed关系修改及真实上传媒体/asset/IT接通实际已有UI操作，覆盖CH/MSG/G及生成计划提交后才允许外部副作用（仅受控stub，不真实推理）；复用已有专业视图组件，VW与Director对象身份/引用明确分离；按N3a随机创建点清单分类，未接通不允许旧路径fallback；复杂时按最小可验收切片推进，不额外造完整编辑器。N3c-1复制/导入/删除/Undo/断线/延迟，N3c-2完整维护恢复停写，N3c-3结构回归，N4正式API/MCP/Agent/Web及旧业务入口退役，N5新故事真实闭环，N6独立复核与用户批准切换。WAR-164 In Progress，WAR-159阻塞保留。
