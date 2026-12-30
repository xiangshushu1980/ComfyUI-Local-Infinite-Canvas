# WAR-118 · 真实 Chat B 验收（2026-11-23）

> 目标仅限 `WAR-118-Test-B`；不对 A 发出写入操作。原始请求/响应记录见同目录 JSON。

## 实验配置

- Eric DCR：Hotmail 账号，设备在线；Web/Agent/Gateway 分别 HTTP 200。
- 发现：`GET /api/canvases` 返回两个连接；以定向只读 `canvas_get_state` 确认 A/B 名称。
- B projectId：`j-bEPllNPHeXtVQ3afqKk`；B clientId：`fmJQdj6aEyTrHDG4WdP5b`。
- 唯一实验 marker：`WAR118-ChatB-20261123-004922`；节点 id：`text-1795366162537-0`。
- 每个 `/api/tools` 调用都完整携带 `target: { projectId, clientId }`；未使用无 target 的活动画布回退。

## 原始请求与验收结果

| 操作 | HTTP | 结果 / 数据持久化 |
|---|---:|---|
| B 定向预读取 | 200 | 目标名称匹配，初始 0 节点 |
| B 创建文本节点 | 200 | nodeId `text-1795366162537-0`，`persistedRevision=789` |
| B 定向回读 | 200 | 唯一 marker 匹配 1 节点 |
| B 修改原节点内容 | 200 | `persistedRevision=790` |
| B 定向回读 | 200 | 同一 nodeId 内容逐字匹配修改值 |
| B projectId + 无效 clientId 写入 | 409 | 目标未连接或项目不匹配；拒绝写入 |
| B 最终回读 | 200 | 仍只有 1 节点，不存在负例测试节点 |

- JSON SHA-256：`389f346adc5b0b404dafec477518864015a0b670e25a833f3690adab9722ba2d`。
- 原始证据文件：`docs/validation/WAR-118/live-chat-b-20261123.json`。

## 结论与边界

- **本 Chat B 通过**：固定显式选择器创建、修改、读取，结果与持久化 revision 回执一致；错误客户端拒绝且未污染 B。
- 同时有两个页面连接至同一个 Canvas Agent；A 的初始状态通过只读查询确认，未向 A 写入。
- **尚未单独证实**：另一个真实 Chat A 的写入时间与本 B 写入请求重叠、A 的最终节点回读与独立 IndexedDB 重载确认。不得将 B 单侧证据称为完整双 Chat 并发验收。需对照 Chat A 独立记录与时间戳。
- 没有改动项目源代码、系统服务或 GPU/ComfyUI。
