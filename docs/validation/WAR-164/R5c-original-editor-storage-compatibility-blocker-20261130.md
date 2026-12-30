# WAR-164 · R5c 真实《等一下》Story 整数身份与原编辑器 Agent 验收

日期：2026-11-30
结论：**BLOCKED；未执行真实 Agent turn，不得记为 PASS。**

## 1. 本轮授权与执行范围

用户授权：从 N5a frozen-authority 建立 disposable workspace，使用原编辑器 Web 与既有 Canvas Agent 内置聊天通路，隔离 HOME 完成 Codex device-auth，开展只读验收。不得修改原 I4c、TAKE01、N5a 冻结基线、正式服务或 UI。

本轮已创建隔离副本并启动过一次性预览服务；因原编辑器存储契约不兼容，未提交 Agent turn。未调用 Director MCP 工具、未执行模型推理、未触发 GPU/H3、修订、审批、派发、租约或 Take 选择。

## 2. Disposable 副本完整性

- Disposable 根：/home/sean/.local/share/canvas-lab-validation/WAR-164/R5c-disposable-20261130
- 从 N5a frozen-authority/workspace-r2 复制 ws/backend；从 N5a frozen-idb 复制浏览器 IndexedDB；复用 R4b 原编辑器 web-build。
- N5a evidence-manifest：39/39 文件 SHA256 验证通过；manifest SHA256：934964fd776b4851a6d90752f7d26ed537a40a9781505e3942f1e96c73a3e475。
- N5a 冻结 domain.sqlite SHA256 保持 bcded296d3d83fc2214c74da2460a19e52e87f148cc0dc701d152c41d84005f3。
- Disposable 复制 46 个文件；SQLite quick_check=ok；对象/版本/Attempt/Task/Process/Take Choice 数量为 7/6/0/0/0/0；handoffRoot 为空。
- 为适配复制后的绝对路径绑定，仅在 disposable 的 registry、allocator、domain、backend 四个 SQLite 文件中重写 workspace/backend/story root。所有 115 个 trigger 定义重建后逐项完全一致；foreign_key_check 无结果；原 N5a 39 文件 manifest 再次验证通过。
- Disposable relocation 后 domain.sqlite SHA256：df7c42b7e9a2f679a7d5201c772c95e654ebc809dd7de820dd3d5c1851390d8b。该哈希变化仅属于 disposable 路径绑定重写，不是原始 N5a 文件变化。
- 证据：copy-report.json；relocation-report.json。SHA256 分别为 5d48e9837bf53332a00da7c1e8ffaa233a419172701599b2f7b8c043482ed77b、7fbcafb36d09c2cf9c156e6447ac0a4a921dab752b48c10c758090a3749e10bb。

## 3. 原 I4c 与真实 TAKE01 保护核验

- 原 I4c Story：/home/sean/.local/share/canvas-lab-validation/WAR-159/I4c/story。
- 原 I4c domain.sqlite SHA256：4922d6deed0636a13381ebcebc110bc2ccfc4d8d9a8d2f0425c2cecd0e33917d。
- TAKE01 原始媒体 SHA256：36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb；本轮复核仍匹配。
- 原 TAKE01 业务记录仍在 I4c 历史中；N5a frozen 整数 Story 本身没有 Attempt/Take Choice。F6 的历史视频引用与 TAKE01 媒体字节相同，不等于 TAKE01 业务记录已迁入整数 Story。
- 未使用含 N5b2 rejected test Take 的 N5a live workspace。

## 4. 阻塞：N5a frozen IDB 不是原编辑器的 IndexedDB 契约

R5c 使用原编辑器 Web（不是 integer-project 替代编辑器），端口 44484；隔离 Canvas Agent 端口 17476；隔离 Chrome profile。隔离 HOME 的 Codex device-auth 成功。

实际浏览器检查结果：

- N5a frozen-idb 中的数据库是 canvas-lab-integer，包含 graph、receipts、files stores；graph namespace=ws-4252a25c-f1ca-4b9e-a86d-45d4356a72de，revision=10，33 条 GraphRecord（canvas 1、node 7、mediaFile 6、asset 6、contentItem 6、view 7），9 条有 proof 的 receipts，另有 revision 9 的 graph edit。
- 原编辑器读取的是 infinite-canvas 数据库 app_state 中的 integer Canvas v2 OriginalCreationEnvelope，键应为 infinite-canvas:canvas_store_v2:integer:<namespace>。N5a frozen-idb 没有该原编辑器数据库/键。
- 本轮 disposable Chrome profile 中，原编辑器只建立了默认 asset_store 与 plugin_store；没有对应 namespace 的 canvas_store_v2:integer envelope。
- 页面实际显示“Canvas 持久化已暂停，禁止继续写入 / original creation inventory incomplete; recover before writing”，并停留在 /canvas，没有加载 C1。
- Agent health：clients=1、hasCanvas=false、codexBusy=false、conversation status=ready。没有向 Agent 提交 turn，没有 MCP tool call。

这不是通过简单复制 IndexedDB 文件或改 key 名称就能解决的问题。原编辑器 OriginalCanvasCreationHost.#read 会验证 OriginalCreationEnvelope，并要求每条 reservation 与 proof 在 commandId、canvasId、operation、publicationSha、intentSha、expectedRevision、allocations 上精确匹配。N5a frozen IDB 保存的是替代编辑器的 canvas-lab-integer graph/receipt 结构；其 CreateGraphIntent/GraphProposal 记录不能直接冒充原编辑器 OriginalCreateIntent/OriginalGraphIntent 收据。未经设计的转换会破坏身份发布证明，不能为测试而合成或伪造。

因此，R5c 尚未验证原编辑器能否读取 N5a 整数 Story。R5b 的狐狸 C1/ST1 样例也不能代替本次真实《等一下》Story。

## 5. 运行收尾与保护状态

- 隔离 Codex HOME 已完成 device-auth；没有执行模型 turn。
- 隔离 Agent、Web preview、两个临时 Chrome profile 均已关闭；17476、44484、9226、9227 无监听进程。
- 正式 Web 3000、Agent 17373、Gateway 8190 未重启或修改。
- 原 I4c Story、TAKE01、N5a frozen-authority 与 frozen-idb 未修改；N5a manifest 再次 39/39 通过。
- 未修改 UI、未开发替代编辑器、未调用 GPU/H3。
- R4b 实施工作树当前存在大量 modified/untracked 文件。本轮未对源码执行编辑、patch 或 build；只读检查并从现有 TSX 入口启动过隔离 Agent。因本轮开始前没有保存完整 git status 基线，不能把工作树现有 dirty 状态归因于本轮，也不得 reset/clean。

## 6. 下一步决策

R5c 需要先解决“整数 Director Story 与原编辑器 Canvas 身份存储”的数据契约桥接问题。建议另做一个限定设计阶段：只读研究如何从 N5a frozen 图/媒体/receipt 数据，生成或重新建立符合原编辑器 OriginalCreationEnvelope 与原始发布证明的 disposable 数据；必须证明能保留 SC1/V4、S1/V5、S2/V6、媒体 SHA 与来源关系。若现有 reservation 的 intentSha 无法兼容，必须明确提出新的隔离 namespace/受控重建方案，不得修改原 I4c/N5a 或伪造历史收据。

在用户另行授权该桥接设计/迁移前，不继续写入 disposable Canvas storage，不重开 Agent turn，不标记 R5c PASS。WAR-164 保持 In Progress；R5c 完成后再讨论 I4d 前原编辑器最小功能范围，最终回到 WAR-159 主线。