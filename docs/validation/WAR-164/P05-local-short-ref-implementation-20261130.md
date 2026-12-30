# WAR-164 · P05 本地短 ID 与 Agent 上下文最小接入

日期：2026-11-30  
状态：**P05 最小实现、隔离验收及 I4d 工作树接入完成；正式服务部署未执行。**

## 范围与基线

- 依据：docs/planning/WAR-164/P05-local-id-scope-reset-20261130.md
- 原编辑器代码基线：/home/sean/projects/canvas-lab-worktrees/war-159-i4b1b-20261127，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067。
- 本轮隔离实施工作树：/home/sean/projects/canvas-lab-worktrees/war-164-p05-local-short-ids-20261130，同一 HEAD；未提交。
- 只实现普通 Canvas 的 IndexedDB 本地编号及 Canvas Agent 短引用；Director SQLite 身份分配不重写，沿用 WAR-162 已验收成果。
- 不创建新编辑器，不改正式服务，不改正式画布，不调用 GPU/H3。

## 实现

### 1. 普通 Canvas 本地编号

复用现有 IndexedDB app_state object store，增加项目作用域内的计数器、正向映射和反向唯一映射：

- 节点独立递增：N1、N2……
- 连线独立递增：L1、L2……
- 作用域为 projectId + object kind；不同项目可以有相同的 N1，节点与连线也各自独立编号。
- 计数器、正向映射、反向映射在同一 IndexedDB readwrite transaction 中写入；依靠事务串行化及 key 唯一性处理跨页面并发。
- 只允许正整数，最大 2,147,483,647；损坏、重复或溢出时拒绝分配。
- 删除对象不删除映射；相同内部对象 ID 撤销恢复时保留原短 ID，新对象不复用旧号。
- 不替换原始内部 ID；连接关系、画布数据和历史记录仍使用原始内部 ID。短 ID 是稳定业务引用层。
- 旧画布首次打开时增量注册映射；新建节点/连线在保存流程中分配短 ID。项目更新串行化，Agent 提交在持久化前等待编号归一化。

### 2. Canvas Agent 短引用

- 默认 canvas_get_state、canvas_get_selection、canvas_export_snapshot 返回 N# / L#，节点连接端点和选区同步映射。
- 显式 detail=technical 才返回 technicalId、原始端点 ID 和完整技术元数据。
- 只把指向 Canvas 节点的 metadata.groupId 映射为节点短引用；保留其他媒体子对象 ID、哈希、references 和内容，不为缩短上下文破坏原有功能数据。
- 节点/连线操作、批量 ops、生成参考节点、@[node:N1] 提示词标记及组引用在 Agent 边界解析回内部 ID；未知 N# / L# 拒绝猜测。
- 附件节点和 PoseAtlas 插入回执返回短引用。
- 画布素材 @ 引用提示上下文使用 nodeRef，不把内部 nodeId 写入模型提示正文。

## 验收证据

### 自动测试与构建

| 项目 | 结果 |
|---|---:|
| Canvas Agent 全量测试 | **248/248 PASS** |
| Canvas Agent TypeScript build | PASS |
| Web TypeScript typecheck | PASS |
| Web Vite production build | PASS |
| git diff --check | PASS |

Vite build 有非阻断性 bundle size 与 ineffective dynamic import 警告；本轮未扩展处理。

### 浏览器与 IndexedDB

使用 Eric 上隔离的临时 Chrome profile、临时 Vite 端口 3101，测试数据未进入正式 Canvas origin：

- 首批节点得到 N1/N2，连线得到 L1；删除后新对象得到 N3，恢复原内部 ID 后仍得到 N1；恢复原连线仍为 L1，新连线为 L2。
- 同一原始内部 ID 在另一个项目作用域内独立从 N1 开始。
- 两个独立页面并发各分配 100 个节点短 ID：200/200 唯一；后续编号递增至 N204。
- 关闭浏览器进程后用同一临时 profile 重开：既有映射保持，下一新节点得到 N205。
- 非 headless Chrome 独立临时 profile 打开原编辑器路由，初始画布加载正常；通过原编辑器“文本”按钮创建节点，保存为 N205；刷新后节点和编号仍存在，控制台无 JS error。
- 同一两节点、一连线确定性 Agent snapshot fixture：序列化 JSON 从 1056 bytes 降至 679 bytes，减少 377 bytes（35.7%）。这是固定测试 fixture 的字节对照，不声称等于模型 token 降幅。
- 在 Chrome 页面调用实际 promptWithCanvasReferences：正文使用 nodeRef="N205"，不含该节点原始 ID。

### 实际 Canvas Agent MCP 与 @ picker

- 在隔离 HOME 下启动本轮 Canvas Agent HTTP 服务（17374），由非 headless Chrome 临时 profile 连接一次性测试画布；正式 17373 服务未接入本轮测试。
- 通过本轮 Canvas Agent 的真实 stdio MCP Server / Client 协议完成调用，工具清单 40 项。
- MCP canvas_get_state 默认返回节点 N1/N2、连线 L1、端点 N1→N2；序列化结果不包含测试节点的原始内部 ID。
- MCP canvas_select_nodes 使用 N1 成功，随后 canvas_get_selection 返回 N1；detail=technical 能显式返回原始 technicalId。未触发生成。
- 在真实 AgentChatPromptInput 中输入 @P05 并选择 P05 Reference；候选由实际 Canvas 上下文生成，AgentCanvasReference 保留原始 nodeId 供程序定位，同时携带 shortRef=N1。生成给模型的提示正文使用 nodeRef="N1"，不含原始 nodeId。
- 没有提交用户消息、没有执行 Codex turn 或模型推理；Agent health 的 codexBusy=false。连接握手期间 Canvas Agent 自动尝试初始化 Codex app-server，但上游 Responses WebSocket 连接失败；没有模型请求。清理后只剩此前已存在的两个 Codex app-server 进程，没有保留本轮测试进程。

### Agent 行为测试

- 定向测试覆盖默认快照、选区、技术详情、短引用反解、生成 prompt token、附件回执、PoseAtlas 回执和未知短引用 fail-closed。
- 全量 248 项回归包含 Director domain/service 测试；本轮未修改 Director SQLite 分配器。
- 实际 MCP 与 Agent @ picker 已在隔离环境完成；本轮没有生成、GPU 或 H3 调用。

## 限制与剩余工作

1. 用户已确认在日常 Chrome Default profile 看到了隔离预览首页，并要求结束 P05、返回 I4d；未要求继续手工测试 ID 算法。该确认只记录页面可打开，不夸大为所有 UI 细节的逐项视觉验收。
2. P05 的 19 个文件变更（18 个既有源码/测试文件加 1 个新增测试文件）已精确接入 WAR-159 I4d 原工作树；原 P05 隔离工作树保留，未删除、未提交。
3. 正式 Canvas 服务仍从 /home/sean/projects/canvas-lab 运行，未部署本轮代码；正式服务与正式画布切换不属于本次收口。临时 Vite 3101 已停止。
4. Director 既有整数身份成果沿用 WAR-162/R5c-Fresh 证据，本轮未重新创建 Director Story 或真实生成任务。

## 清理与安全边界

- 已关闭隔离 Chrome、隔离 Canvas Agent（17374）及临时 Vite 预览（3101），并移除临时测试 HTML、worker、临时 Chrome profile、隔离 Agent HOME 和 Web build 输出。
- P05 隔离工作树的正式 infinite-canvas/web/dist 为基线跟踪文件，构建后已从 HEAD 恢复；I4d 工作树的既有 dist 产物按其原有脏状态保留，本轮未清理或覆盖其他工作。
- 正式 Canvas Web、Canvas Agent、Gateway（3000/17373/8190）未重启或修改；核验时三个正式端口仍由原进程监听。默认 Chrome 只打开临时 dev origin 首页，没有创建测试项目；无正式画布写入。无 GPU/H3 调用。
- Codex app-server 初始化尝试未形成模型 turn；清理后只观察到此前已有的 root 与 R4b-original 两个 app-server 进程，没有留下本轮新增进程。
- 工作树保留原有累计补丁及本轮未提交变更，没有批量重置或覆盖其他工作。

## 收口与 I4d 交接

- 用户已确认结束 P05 并返回 WAR-159 I4d。
- I4d 工作树：/home/sean/projects/canvas-lab-worktrees/war-159-i4b1b-20261127，基线 HEAD 1af62f7281e4db99d7d4e225de80d911a5289067；已接入上述 19 个 P05 文件，I4d 的既有 I4c/P02 累计补丁保留。
- 原 P05 隔离工作树：/home/sean/projects/canvas-lab-worktrees/war-164-p05-local-short-ids-20261130，保留作为独立实施来源及审计依据。
- I4d 下一步：在保护原 I4c R2 Story 的前提下建立独立实验副本，核对原始 Plan/Shot/Segment/Take、媒体 SHA 与 Gate/授权状态，再开展 S02 相机/构图修订。真实 H3/GPU 生成仍需另行授权。
- 正式服务部署不是 P05 收口条件；若以后要将 I4d 工作树发布到正式服务，按当轮明确授权执行。

