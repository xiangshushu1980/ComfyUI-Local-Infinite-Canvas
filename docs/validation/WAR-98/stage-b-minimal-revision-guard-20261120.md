# WAR-98 · 阶段 B：单用户画布 v2 持久化保护与回归（2026-11-20）

> 状态：**阶段 B 已完成：正式 Windows Chrome v2 迁移、真实 Canvas Agent 读写联调、旧版本拒绝保护均验证通过（2026-11-20）**。隔离/模拟与正式测试的证据分别标识，不将其混为一谈。

## 1. 目标与范围

只解决同一用户不同页面的旧快照覆盖风险，不做实时多窗口同步、自动合并、协作锁或多人协作。主要工作是：新旧客户端存储隔离、原子版本控制、viewport 与内容隔离、Agent 定向和写入成功回执。

实施前依据：阶段 A 报告 `docs/validation/WAR-98/stage-a-persistence-safety-20261120.md`，冻结 178 节点/83 连线、118 图片 storageKey、v1 JSON SHA-256 `123420e1293d144685adc95b5dff7f1e8689055509f89205761e914b5bd49eeb`；阶段 A Git `c827733288d09ab188365f969640101cd3c42459`。

用户确认测试数据可重建，仍未修改 WAR-96 原始数据、正式 Chrome profile 或旧窗口，不运行 GPU/Qwen/DA3/H3。

## 2. 实现与安全边界

| 修改点 | 行为 |
| --- | --- |
| `web/src/lib/canvas-persistence-v2.ts` | 新键 `infinite-canvas:canvas_store_v2`，共享 `infinite-canvas/app_state`；原键 v1 保留 |
| 首次读取 | v2 缺失时，在同一 IndexedDB readwrite 事务中读取 v1、检查项目集合格式、原子复制为 v2，初始 `storageRevision=1`；之后只读写 v2 |
| 保存 | 对**整个 projects+deletedProjects 集合**使用存储层 `storageRevision`，单个 IndexedDB readwrite 事务 `get → compare → put`；过期时拒绝提交 |
| `use-canvas-store.ts` | 400ms 防抖、串行队列、显式 flush；写入失败设置错误状态，停止后续旧快照提交；不允许无保护 localStorage 降级 |
| `project.tsx` | viewport 独立保存为浏览器 localStorage 中的 `infinite-canvas:viewport_v2:<projectId>`；仅平移/缩放不写回整个项目 |
| Canvas Agent | 会话 SSE 请求附带由服务端目标快照确认的 `targetClientId + expectedProjectId`；页面执行前再次核验；操作前 flush+确认最新版本；内容操作显式 commit 并等待 IndexedDB 成功后才回执 `persistedRevision` |

这里的 `storageRevision` 是存储集合修订号，**不是**已有 Agent 对话 `conversationState.revision`。不同项目的同时写入也会冲突，这是刻意接受的单用户最小设计。

### 自动迁移的边界

一次性迁移从**当时该 Origin 的 v1 存储**读取，不会独立证明 v1 一定是曾经的 178 节点版本。阶段 A 的 178 快照备份仍在 Eric，可用于必要时恢复；正式上线前应再只读检查当前 v1，不能将隔离测试等同于正式迁移。新 v2 生成后旧版 JS 对 v1 的写入不再影响 v2，但旧版客户端新操作不会自动合入 v2。

### 失败时行为

版本不一致时不合并、不写库，页面显示明确错误提示；Agent 返回工具错误，不返回虚假的保存成功。当前版本**没有跨刷新保存冲突草稿**：未保存的内存更改不应直接刷新丢弃；需要人工处理冲突后再刷新。此限制符合本轮最小保护而非多版本编辑系统。

## 3. 隔离浏览器回归

运行输入：阶段 A 冻结 Chrome profile 的私有副本，Vite 从当前工作树输出至 `/tmp/war98-stageb-web-dist`，利用 Playwright 网络拦截按 `http://canvas.localhost` Origin 呈现；不访问正式 Canvas Web 服务。

脚本：`docs/validation/WAR-98/scripts/test-stage-b-isolated.cjs`。机器可读证据：`stage-b-isolated-results.json`。

| 测试 | 实测 | 结果 |
| --- | --- | --- |
| 一次性迁移 | v1 178/83 → v2 178/83, revision 1；原 v1 字节不变 | PASS |
| 旧 JS 仍写 v1 | 将 v1 改为 162/75，v2 仍为 178/83 | PASS |
| 两窗口相近并发 CAS | A revision 1 → 2 成功；B expected=1 返回 `CanvasRevisionConflict` | PASS |
| 旧窗口仅滚轮缩放 | v2 仍 179/83, revision 2 | PASS |
| 刷新旧窗口 | UI 由旧 178 加载到 179，v2 revision 2 不变 | PASS |
| 关闭后重开 | v2 保持 179/83, revision 2 | PASS |
| 图片引用 | 118/118 storageKey 的 image_files + image_previews 键仍可读取 | PASS |

浏览器截图：`screenshots/stage-b-seeded-178.png`、`screenshots/stage-b-refresh-179.png`。

测试中的页面曾因完全网络隔离无法下载 `https://esm.sh/marked@14`，不影响上述存储断言；不据此声称 Markdown 插件完整视觉回归。

## 4. Agent 验证

- Canvas Agent 项目测试：`npm test` **133/133 PASS**。补充测试证明写入 SSE 带目标 `clientId + expectedProjectId`，未上报目标项目时拒绝下发。
- 浏览器模拟 SSE 测试：`scripts/test-stage-b-agent-sse.cjs`；`stage-b-agent-results.json`。采用隔离 Playwright 对 SSE/HTTP 消息做响应模拟，由真实构建中的 Agent 处理逻辑执行。
- 正确目标：Agent 添加节点成功，回执 `persistedRevision=3`，回执发出前 v2 已为 179 节点、revision 3。
- 错误 `expectedProjectId`：返回拒绝错误；错误 `targetClientId`：返回拒绝错误；均未写入。
- 模拟外部写入 revision 4 后，向旧页面发起写入：返回 `CanvasRevisionConflict(3,4)`；v2 保持 180 节点、revision 4，未加入拒绝的节点。
- 证据：`screenshots/stage-b-agent-conflict.png`。

本轮**未启动真实 Agent 服务或调用真实 Canvas Agent API**，真实部署后的联调仍为待验事项。此模拟包含短连接重连，不能据其临时连接提示推断正式服务连接稳定性。

## 5. 类型检查、构建与并行工作树

- Web `npx tsc --noEmit`：PASS。
- Agent `npx tsc --noEmit`：PASS。
- Web `npx vite build --outDir /tmp/war98-stageb-web-dist --emptyOutDir`：PASS（只写 /tmp；生产 dist 未重新部署）。现有非致命 bundle size/dynamic import 警告不是本阶段失败。
- `git diff --check`：PASS。
- Eric 事先存在大量未提交变更，特别是 `web/src/pages/canvas/project.tsx` 的 V 快捷键等并行修改。须**选择性提交 WAR-98 增量**，不可将先前无关修改卷入提交。
- 本阶段早期测试时三个服务均 inactive；收尾时已启动 canvas-lab-web.service 与 canvas-lab-agent.service（均 active），Gateway 按执行约束保持 inactive。通过 Caddy 的 canvas.localhost 返回 HTTP 200；原始旧窗口未强制刷新。

## 6. 结论与剩余事项

**已验证：** v2 不受旧 v1 覆盖、存储 CAS 在并发条件下拒绝过期、viewport 不写整个集合、刷新能加载已提交的最新版、Agent 页面处理链路仅在数据库提交成功后回执。

**正式验收已补齐：** Windows Chrome Default profile 成功在原 Origin 自动迁移 v1 → v2（178/83，revision 1）；实际 Canvas Agent 写入、提交与回执，并删除临时节点恢复 178/83（revision 4）；正式 Chrome 数据只读克隆复核 v2 保存成功。未验证且不属于本轮范围：不同 Origin 跨库迁移、全部媒体逐像素解码、冲突草稿跨刷新保留，以及多窗口实时同步。

**收口：** 生产代码已通过选择性 Git commit 8471e992f7d2ea7eee721174ba7c9115f2ab3176 冻结（project.tsx 的并行 V 快捷键修改未混入提交）。正式部署/读写验收见下文第 8 节，符合单用户最小数据安全范围。

## 7. 阶段 B 收尾补充核查（同日）

- 修复 viewport 存储键误写为固定 ID 的问题，改为随 projectId 变化；避免不同项目共享缩放状态。
- use-agent-bridge.ts 加入同一页面 Agent 提交队列，串行化多个 Agent 对共享画布的写入；保留 IndexedDB CAS 冲突拒绝。
- 修复后 Web TypeScript 检查、独立 Vite 构建、Agent npm test、隔离双窗口及模拟 SSE 均 PASS。
- 真实 Canvas Agent（Eric 本机 127.0.0.1:17373）端到端联调在独立 Chromium profile PASS。脚本 scripts/test-stage-b-real-agent-isolated.cjs；证据 stage-b-real-agent-results.json。测试从 178/83 开始，Agent 写入后 v2 为 179 节点/revision 3；模拟其他写入者提交 revision 4 后，过期 Agent 操作被拒绝，v2 保持 180 节点/revision 4。此为隔离 profile，非 Windows 正式画布写入。
- 测试 Chromium 默认设置下，canvas.localhost 到 127.0.0.1 的 SSE 受到本地网络访问权限限制；真实 Agent 联调使用仅对临时 Chromium profile 启用的网络权限测试例外。正式 Windows Chrome 对该连接的兼容性仍需单独验证。
- Windows Chrome Default profile 当前 IndexedDB 独立只读副本核验：v1 178 节点/83 连线，另一项目 5/0；v1 JSON SHA-256 123420e1293d144685adc95b5dff7f1e8689055509f89205761e914b5bd49eeb，与阶段 A 完全一致，尚无 v2。脚本 scripts/read-live-v1-clone.cjs；证据 stage-b-live-v1-preflight-20261120.json。在线复制不是严格原子，但对读取的完整项目记录进行了校验。
- 仍未刷新或覆盖正式 Chrome 旧窗口，未修改 WAR-96 原始数据，未运行 GPU/Qwen/DA3/H3。

## 8. 正式 Windows Chrome + Agent 验收与部署（最终）

- Eric 启动 canvas-lab-web.service、canvas-lab-agent.service，均 active；Caddy 对 http://canvas.localhost/canvas 返回 HTTP 200。canvas-lab-gateway.service 按本轮不运行 GPU 的边界仍 inactive。
- 通过 Windows PowerShell 在**现有 Chrome Default profile 新开独立标签页**访问 http://canvas.localhost/canvas/BjDW-xgNb_3E5WpH1QZj3，并以临时 URL fragment 注入 Agent 连接凭据。脚本未打印 token，原旧窗口未强制刷新。
- 实际 Chrome IndexedDB（复制副本只读核验）原 v1 SHA-256 保持 123420e1293d144685adc95b5dff7f1e8689055509f89205761e914b5bd49eeb；新建 v2 初始 revision 1，项目 178 节点/83 连线，另一个项目 5/0。应用前端及 Agent 已实际连接：/health 有 1 个 Canvas 客户端，真实 canvas_get_state 回读 178/83。
- **正式 Agent 写入测试**：实际 canvas_create_text_node 成功，将画布增至 179 节点，回执 persistedRevision 3；随即 canvas_delete_nodes 删除唯一新增节点，回执 persistedRevision 4，恢复原来的 178 节点/83 连线、全部原始节点 ID。命令直接调用本机真实 Agent，操作的是正式 Chrome profile；原始 WAR-96 证据文件没有修改。
- 再次只读复制正式 Chrome IndexedDB 并读取 v2：revision 4、目标项目 178/83、原 v1 未变化，确认**正式写入确实持久化**，不是只相信 Agent 内存回执。
- 正式操作原始记录：docs/validation/WAR-98/stage-b-production-agent-smoke-20261120.json；最后读库校验：stage-b-live-v1-preflight-20261120.json（已更新为最新只读副本结果），可重复只读核验脚本 scripts/read-live-v1-clone.cjs。
- 跨窗口的旧版 v1 JS 仍可以继续写 v1 键，但是 v2 使用独立键和原子版本 CAS，不受旧版 v1 写入影响。正式两个历史旧窗口尚未强制刷新；旧客户端新修改不自动合入 v2，这是已接受的单用户简化方案。
- **验收结论：PASS。** 未启用实时同步、多人协作锁或数据自动合并；冲突时阻止写入，用户需刷新，Agent 接收工具错误。
