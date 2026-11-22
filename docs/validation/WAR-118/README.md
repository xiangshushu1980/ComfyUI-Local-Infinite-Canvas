# WAR-118 · 单 Agent 的请求级画布路由

Eric，2026-11-22。实现提交 `b15d2f06553a1b45f5b7fe5e10a2dc23d8b39288`，基线 `87953035c3f024fccaf7c734e5a45dabc2f152b7`。

## 外部 Chat 调用约定

1. 使用已有 Agent 凭据请求 `GET /api/canvases`。预期 HTTP 200、`ok: true`、`canvases` 数组。只有支持定向校验并已上报项目的网页会列出。旧服务可能忽略未知的 target 字段，发现接口不可用时停止写入。
2. 从发现结果选择项目。每个 Chat 保存自己的 projectId/clientId，每次请求都带上。同一项目有多个网页时必须提供 clientId。只按项目指定意味着接受该项目当前唯一连接。
3. 例如向 `POST /api/tools` 发送以下 JSON，写完再用相同 target 调用 `canvas_get_state` 核对项目和节点。操作无需先切换标签页或调用 activate。

```json
{
  "name": "canvas_create_text_node",
  "input": {"text": "分镜草稿"},
  "target": {"projectId": "project-A", "clientId": "client-A"}
}
```

无 target 的旧调用继续使用内部 turn 绑定或活动网页。定向请求遇到无效选择器返回 400，缺少匹配、目标歧义或连接失效返回冲突错误。页面身份也会在执行端复核。站点跳转、工作台生成和站点资产写入不能作为固定项目调用。超时为 30 秒；超时或断线时写入可能已经落盘，应重新发现并读取节点，再决定是否重试。

## 实现

HTTP 解析一次选择器并将同一目标传给工具构造、附件、SSE 派发和回执处理。显式读请求向目标网页取实时快照，服务端核验项目后按旧接口格式压缩返回。客户端重连使旧等待请求失效，新的连接必须重新上报项目。显式请求的回执按 requestId、clientId 和 projectId 匹配。

浏览器在提交队列的异步 CAS 检查结束后、应用操作前，再检查 URL、画布上下文、客户端、连接代次和截止时间。节点内容沿用 WAR-98 的 IndexedDB 原子比较与写入，成功回执携带持久化修订号。项目集合共享修订号，两个项目在同一存储中也可能竞争。内置 Codex 的站点级对话与 turn 调度保留原行为。

## 验收证据

| 检查 | 观察与文件 |
|---|---|
| 修改前 | 两个单元用例失败；真实 Chromium 中 A 请求收到 B 项目结果。见 `red.txt`、`e2e-red.json`。 |
| 单元与类型 | Canvas Agent `npm test` 136/136。Agent 的 `tsc --noEmit -p tsconfig.json` 和 Web 的 `tsc --noEmit --incremental false -p tsconfig.json` 均退出 0。定向绑定、拒绝与重连用例见 `unit-results.txt`。 |
| 真实双项目 | `e2e-final.json` 记录临时单 Agent、两个 Chromium 存储上下文、并发 HTTP 写、交错激活、实时读回和 IndexedDB 核验。A/B 各新增自己的节点，回执 revision 与实际落盘一致。 |
| 同源共享存储 | 同项目双标签竞争只有一个成功；同 profile 不同项目并发也只有一个成功。失败方新开标签页回读后重试，两项目各保留一个节点。拒绝、重开与真实节点 ID 均在同一 JSON。 |
| 中间回归 | `e2e-intermediate-epoch-red.json` 记录正常重渲染造成误拒。将 canvas context 清理移至离开项目时执行，最终复测通过。 |
| 复现 | `e2e.cjs` 使用独立临时 Agent 配置、随机端口、测试项目和 headless Chromium。提供 WEB_DIST（临时 Vite build）、PLAYWRIGHT_CORE、CHROMIUM 后执行 `node e2e.cjs`。 |

验收驱动是两个独立 HTTP 调用方，覆盖 Chat 经 DCR 调用的 Agent HTTP 边界。未操作真实用户画布、在线 ChatGPT 窗口或 GPU 工作流。浏览器掉线和存储提交之间无法提供恰好一次的保证。若需回退，可单独 revert 上述实现提交并同步使用对应 Web 与 Agent 版本；持久化格式沿用 WAR-98。

## 实现提交复验（2026-11-23）

从 Git 提交 b15d2f0 导出完整 Web 与 Agent 目录，复用 Eric 的 node_modules，重新构建到临时目录并运行同一浏览器脚本。整套检查通过，用时 13.510 秒，逐项映射与落盘结果见 `e2e-commit-verified.json`。先前的精简导出遗漏 Agent 启动时读取的 agent-instructions.md，测试在健康检查阶段终止，记录为 `e2e-commit.json`；该次未执行路由断言。独立审阅裁定与各轮证据见 `e2e-review.md`。
