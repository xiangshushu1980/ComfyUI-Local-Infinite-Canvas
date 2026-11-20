# WAR-98 · 阶段 A：多窗口持久化安全与刷新恢复证据（2026-11-20）

> 状态：阶段 A 的**隔离验证已完成**；正式旧浏览器窗口未刷新、未覆盖。本文是本任务的研究与实验权威正文。所有实验都不运行 GPU、Qwen、DA3、H3。

## 1. 范围与安全边界

- 工作机 Eric；项目 `/home/sean/projects/canvas-lab`；Linear：WAR-98；工作方向 Canvas Lab Rebuild。
- 只验证单用户多窗口的数据完整性，不要求实时同步、不做多人协作、抢占锁。
- 规范 Origin `http://canvas.localhost`；项目 `BjDW-xgNb_3E5WpH1QZj3`。不同 Origin `localhost:3000` 与 `127.0.0.1:3000` 的数据库未参与。
- Eric Git HEAD：`9576e80f01b7`；审计开始前有大量未提交文件，特别是 `web/src/pages/canvas/project.tsx`。本阶段未改动生产源码、未重置仓库、未动 WAR-96 数据。
- 源码审计为**当前工作树版本**；隔离 UI 验证使用 Eric 当时的 `infinite-canvas/web/dist` 构建，不推断为所有已运行客户端采用同一个 JS 版本。

## 2. 正式浏览器已知状态与当前限制

此前 WAR-96 014 只读证据（2026-11-19 UTC 16:30）：

| 浏览器客户端 | projectId | nodes | edges | 014 节点 |
| --- | --- | ---: | ---: | ---: |
| `LR9iWAmiQv8IhGfz8xCIg` | `BjDW-xgNb_3E5WpH1QZj3` | 178 | 83 | 16 |
| `unlc96P9Bl5tkQdsTaJ_2` | 同上 | 162 | 75 | 0 |

来源：`docs/validation/WAR-96/experiment-014-dining-props/canvas-multiclient-divergence.json` 和 `browser-observation-014.json`，以及其 `browser-014/` 截图。

2026-11-20 12:27–12:40（Eric 本地时区）实际检查：Windows Chrome 进程存在（正式 Default profile）；WSL 中 `canvas-lab-web.service`、`canvas-lab-agent.service`、`canvas-lab-gateway.service` 均为 inactive，3000/17373/8190 无可用 API。因此**无法再次通过 Agent 实时回读两个旧窗口各自的内存节点**。不得把上表当作今天窗口仍在线的实时状态。为避免停机期间重启服务导致旧客户端恢复写入，本轮没有启动这些服务，也没有刷新正式窗口。

## 3. 已核验的持久化与可读取备份

正式 Windows Chrome Default profile 的 `IndexedDB/http_canvas.localhost_0.indexeddb.leveldb`、对应 `.blob` 及 `Local Storage/leveldb` 被**复制**到独立 Eric 备份目录：

`/home/sean/.local/share/canvas-lab-backups/WAR-98/raw-chrome-origin-20261120T043107Z/`

- 442 个文件，共 52,155,821 字节；`backup-manifest.json` 为逐文件 SHA-256 清单。
- 原 Chrome 正在运行，故物理复制不是原子快照；复制 `Local Storage/leveldb/LOCK` 时出现一次 I/O 错误（Chrome 锁文件，不是项目内容）。**不可将原始物理副本本身当作一致性证明**。
- 已将该副本装入隔离 Chromium 用户目录，成功打开 Origin `http://canvas.localhost` 对应 IndexedDB `infinite-canvas`（version 8）的 `app_state`，读取真实键 `infinite-canvas:canvas_store`，解析 JSON 并重新读取导出文件。
- `projects` 中目标项目确认为 **178 nodes / 83 connections**；另一项目 **5 nodes / 0 connections**；节点 ID 不重复，`deletedProjects=0`。
- 目标项目内 130 图片、35 文本、7 Markdown 与其他导演节点。118 个不同 `metadata.storageKey` 均在该副本 `image_files` 中找到 Blob，且在 `image_previews` 中均有对应键；`image_files` 总键数 208。**这是引用可读取核验，不是所有图片逐像素解码与外部依赖完全恢复验收。**
- 成功导出 `canvas-store-logical-export.json`（676,225 bytes），重新 JSON 解析结果一致。

关键 SHA-256：

| 证据 | SHA-256 |
| --- | --- |
| `backup-manifest.json` | `0af03f58a3f06656f593c564d4a683147e64d03636370f833dc12285111e1c44` |
| `canvas-store-logical-export.json` | `123420e1293d144685adc95b5dff7f1e8689055509f89205761e914b5bd49eeb` |
| `media-reference-audit.json` | `5ea692bd755a0b6c2462a74f611a6f4562a97631cbedcb9a13fb3975c7d15752` |

这是**Eric 本机第二份备份**，并非异机容灾；目前已验证隔离恢复/读取，不宣称已验证覆盖正式浏览器 profile 的原位恢复。

## 4. 隔离刷新验证（正式前端构建）

执行脚本：`scripts/test-isolated-refresh.cjs`。从备份克隆 Chrome profile，在隔离环境通过浏览器请求拦截按 `canvas.localhost` Origin 加载正式 `web/dist`，不请求真实 Canvas 服务，不改原窗口。

1. 根据最新 178 节点数据仅在克隆中去掉 `experimentKey = WAR-96-014-DINING-PROPS` 的 16 个节点与相连 8 条边，构造与旧状态计数一致的 162/75 测试输入；**不是从旧窗口抓取的完整旧项目原始快照**。
2. 测试窗口真实加载应用，UI 显示“画布元素 162”；持久化仍为 162/75。
3. 第二个隔离标签页写入保存的 178/83 快照（模拟较新客户端成功保存）。旧页面不刷新并静止 1.2 秒，IndexedDB 仍保持 178/83。
4. 刷新旧测试页，UI 变为“画布元素 178”，重新出现 014 节点；IndexedDB 仍保持 178/83，证明在本模拟条件下刷新能恢复最新落盘快照。

输出：`isolated-refresh-results.json`；截图 `screenshots/isolated-162-before-refresh.png`、`screenshots/isolated-178-after-refresh.png`。部分 Markdown 动态模块 `https://esm.sh/marked@14` 因实验隔离而被阻断；不影响节点计数和 Zustand 持久化验证，但不能将截图当作全部插件/媒体的视觉验收。

## 5. 隔离旧快照覆盖验证（已复现）

执行脚本：`scripts/test-stale-viewport.cjs`。同样只操作独立 profile，运行正式前端构建。

| 步骤 | 持久化 nodes/edges | viewport |
| --- | --- | --- |
| 旧页加载 | 162 / 75 | 原始保存值 |
| 模拟新版客户端写入 | 178 / 83 | 保持原值 |
| 旧页静止 | 178 / 83 | 保持原值 |
| 仅在旧页鼠标滚轮缩放，等待 1.9 秒 | **162 / 75** | `k: 0.322102...` |

即旧页的 viewport-only 修改，通过现有 Zustand persist 把 162/75 整份旧快照写回 `infinite-canvas:canvas_store`。实验精确复现**存在覆盖路径**；不等于已证明正式 Chrome 项目发生过数据丢失。

证据：`isolated-stale-viewport-results.json`、`screenshots/isolated-stale-viewport.png`。本轮没有在真实 162 窗口执行任何鼠标、键盘或刷新操作。

截图 SHA-256：
- 162 原始 UI：`cb4563f7d99157964994848eeb43b0b9bd3cd737198013082e7156124b38f3aa`
- 刷新后 178 UI：`8b5bb003d5aad2ef1fff7c1e6c60f8c34fc7a74165ddd104c59ee5364430216c`
- 旧页缩放覆盖：`5f0e7b3c5325fda651d25dbffa211eb33393cca31d2d95b17b95c9760eb6a3db`

## 6. 源码只读审计：确定事实

- `infinite-canvas/web/src/stores/canvas/use-canvas-store.ts`：`CanvasProject` 只有 `updatedAt`，没有项目 `revision`；`updateProject` 每次 map 替换项目并更新 `updatedAt`。persist 的 `partialize` 写**整个 projects + deletedProjects**。通过 `queuedPersistState` 的对象身份检查过滤部分重复，但不识别其他窗口的落盘新版本；400ms 防抖后调用 `localForageStorage.setItem(name, JSON.stringify(value))`，无 compare-and-swap。
- `pages/canvas/project.tsx`：nodes/connections 等变化触发 `updateProject`；viewport 变化另有 500ms 定时 `updateProject(projectId,{viewport})`。即 viewport-only 可导致整份旧 projects 持久化；隔离实测确认。
- `lib/localforage-storage.ts`：主路径 localforage IndexedDB `infinite-canvas/app_state`；异常时退化为 `localStorage`。本实现不保证跨标签页事务式版本检查，且降级路径也没有相同原子语义。
- `canvas-agent/src/canvas/session.ts`：Agent `boundClientId || activeClientId` 定向具体 SSE 客户端；`canvasStates` 按 clientId 缓存、客户端响应按 clientId 匹配。已具备**目标客户端路由**，但 Agent 缓存状态不是权威持久化读数。
- `canvas-agent/src/server/http.ts`：`/canvas/state` 接受客户端快照并按 clientId 更新，`/canvas/activate` 切换目标；尚未发现基于 `expectedProjectId` 与持久化 `revision` 的前置条件。
- `web/src/components/agent/local-agent-panel.tsx`：`canvas_apply_ops` 在当前 `canvasContextRef.current` 应用操作后发送状态和工具结果，未等待权威 IndexedDB CAS 落盘完成；需要防止 Agent 操作“表面成功、稍后写入冲突”。
- Agent 的 `conversationState.revision` 是**对话状态代次**，不是项目版本；不可挪用来证明画布数据的并发安全。

以上为可追溯源码观察；对其他模块、运行中旧版本尚未证明有额外保护。

## 7. 阶段 B 最小范围决定建议（本轮不修改生产代码）

**证据已证明需要 revision 与原子写入保护**，但不需要 BroadcastChannel 实时同步或多人协作。

1. **先隔离旧客户端的无保护写入**。因为旧版浏览器脚本可能仍持有直接写 `infinite-canvas:canvas_store` 的能力，仅给同一旧键加 CAS 无法阻止旧代码绕过。推荐新规范存储键 `infinite-canvas:canvas_store_v2`（或等效隔离代次）；从已确认的 178 节点证据进行安全引导迁移，旧版客户端的 v1 写入不能污染 v2。禁止未检查最新内容的盲迁移。
2. **对实际整份 projects 的存储单位增加单调 `storageRevision`**，并为项目保留可见 `project.revision`（若确有工程需要）。由于目前保存整份集合，单独比较某个项目的 `updatedAt` 或 `revision` 不足以保护其他项目。所有写入必须经 **同一 IndexedDB readwrite 事务中 get → compare → put**；拒绝旧 `expectedRevision`。两标签页相近写入以事务串行实测。
3. 同一个标签页的防抖/异步写队列也要串行；冲突后冻结后续旧快照写入，明确要求刷新，不得悄悄清除冲突或把保存成功提前返回。缺乏事务能力时 fail closed，不能回退为无保护 localStorage 覆盖。
4. 避免 viewport-only/失焦/重连造成项目内容整体写回。可将 viewport 独立保存，或至少通过内容 dirty 分类使旧快照不得写入；在阶段 B 比较复杂度后采用较小方案。正常单窗口 viewport 习惯要保留。
5. Agent 工具请求绑定 `clientId + expectedProjectId`，发送前、客户端执行时重新检查；实际提交前再由统一持久化 CAS 校验。操作成功回执必须区分“内存已应用”和“权威存储已提交”；冲突要回显给 Agent，不允许静默落到其他窗口。
6. 回归至少覆盖：现存旧版窗口直写 v1、两个新版窗口顺序/并发写、旧窗口只缩放、刷新/断连重连、Agent 定向操作、关闭重新打开、项目列表整体保存、媒体引用和节点 ID；隔离验证后再考虑触碰正式 Chrome。无实时同步验收。

**尚未实施**：v2 迁移、CAS、生产旧窗口刷新、正式浏览器原位恢复、完整媒体逐像素检查。WAR-98 仍在进行中。

## 8. 恢复与安全操作建议

- 原始备份的物理文件及 JSON 继续保留在上述 **Eric 私有路径**；不要复制覆盖正在运行的 Windows Chrome profile，不要先清理 Origin。
- 已证明从备份克隆的 Chrome profile 能打开项目 JSON 与媒体键，并通过正式前端构建加载 178 节点。出现事故时，**先隔离旧写入者并从备份重建/重新导入**；真实 profile 的原位回滚仍须额外验证，不得把备份当作操作许可。
- 正式窗口维持不刷新、不触碰状态；服务未恢复时不要主动重启以触发旧页自动写入。阶段 B 完成保护并验证后，再实施正式安全刷新检查。
- WAR-96 014 原始 JSON、截图、实验文件未修改。备份目前只有 Eric 本地副本，**未验证异机备份**。
- 此阶段脚本仅供**复制到隔离 profile**执行，包含写入隔离 IndexedDB 的测试步骤，禁止对真实 profile 运行。三份脚本目前保留了 Eric 的绝对安装/备份路径，复现前核对路径和前提。

## 9. 证据索引

- 生产浏览器冻结对比：`docs/validation/WAR-96/experiment-014-dining-props/canvas-multiclient-divergence.json`
- 生产浏览器截图来源：`docs/validation/WAR-96/experiment-014-dining-props/browser-observation-014.json`
- 本轮 raw backup：`/home/sean/.local/share/canvas-lab-backups/WAR-98/raw-chrome-origin-20261120T043107Z/`
- 本轮项目 JSON：该 backup 下 `canvas-store-logical-export.json`
- 本轮媒体检查：该 backup 下 `media-reference-audit.json`
- 隔离刷新与覆盖结果：`isolated-refresh-results.json`、`isolated-stale-viewport-results.json`
- 图片：`screenshots/` 三张 PNG
- 可复现脚本：`scripts/verify-backup-and-media.cjs`、`scripts/test-isolated-refresh.cjs`、`scripts/test-stale-viewport.cjs`

**结论分类：** 已观察事实：178/83 已持久化、118/118 关键图片键可读、隔离前端刷新加载新版、仅缩放可把新版覆盖为旧版；推断：当前架构对多窗口旧快照缺少可靠保护；尚未知：正式旧窗口此刻实际内存状态、具体原窗口在未保护时是否已覆盖过、完整媒体在所有实际运行环境是否可解码。