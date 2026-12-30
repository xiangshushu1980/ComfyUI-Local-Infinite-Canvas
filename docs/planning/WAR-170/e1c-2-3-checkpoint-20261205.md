# WAR-170 · E1c-2/3 实施检查点
2026-12-05；E1c-2、E1c-3 自动化限定通过，E1c-4 人工验收停靠，E2 未启动。
## 实施边界
依据 E1c frozen、E1c-1 checkpoint、execution priority、direct-chat handoff。ChatGPT 经 DCR 直接编辑、测试、整改；未启动 Eric Codex，未重复 Astra 审核，未引入 Gateway、作品级 Hindsight 或复杂恢复机制。未调用真实专业模型或 GPU。
- 工作树 war-159-i4e-v1-20261204；基线 a1c71326a367d52080b6948cc8939875115a22fb；提交 4319e0a1035a7c9609d4d367dd62f9864a416da2（20 文件；498 insertions、109 deletions）。工作树干净。
- 正式剧本工具暂存完整结构化候选；Coordinator 按 source/parent/run/task/attempt/request SHA、角色和来源验证，回执及 N 保存同一事务；不解析聊天正文 JSON。
- 主会话可查目录、精确读取、显式保存 Markdown 和修订 N；真实任务回执确认落库。交互修订使用本地 Coordinator 任务，不派发第二模型。Side Talk 不具备主责提交权。
- 原生画布：实际 project scope 校验，已保存 N 精确引用/SHA 呈现；自动呈现独立于 Process 弹窗，未连接时待呈现，成功后记一次性标记；用户删除后不自动补回，显式呈现恢复。普通草稿与布局使用受限原生操作，取消旧授权勾选；保持既有布局与用户分组。
## 证据
目录 evidence/e1c-2-3-direct-20261205/（SHA256SUMS）。
- Director 122 PASS / 0 FAIL；Server 27 PASS / 19 SKIP / 0 FAIL；补充 operator HTTP 2 PASS；原生投影 2 PASS。
- 真实 ToolLoopAgent + 本地确定性 SSE 模拟模型 + 实际 HTTP adapter + 临时 SQLite Coordinator：重复暂存仅一 N，正文自然语言，缺正式交付拒绝，交互修订 N@2 无第二模型；补充目录、精确读取、Markdown 重复保存一次，MD-note@1 正文正确，Side Talk 权限隔离。markdown-tool-loop.log 1 PASS（其中预期失败路径有 DIRECTOR_TEXT_FAILURE）。
- 浏览器真实构建、原生 host/websocket/plugin + 模拟知识读取：7 卡、2 组、关闭 Process 后呈现、离线待呈现、删除不自动恢复、重开后显式恢复、重复 0 ops、跨项目拒绝；0 模型请求、3 知识读取、0 pageErrors。browser-projection-result.json。
- CLI/插件构建、插件 typecheck 通过；全量 Server typecheck 存在未改动 models.ts:153:65 基线问题，Workbench 23 个基线诊断（与之前数量相同、修改文件无诊断）。未声称全量类型检查通过；19 条 Server 上游 skip 未执行。
- 未穷举暂存后传输失败、丢回执异常的全部组合；真实专业模型遵循工具及自然语言行为、人工体验仍待用户验收。
## 部署
两现存画布任务/文本运行均无 active；旧插件 dist 备份至证据目录。部署同一分支构建，仅重启 canvas-lab-web.service（该单元管理 Web 3000 和 Director 17380）；SIWC 保持 active。HTTP health ok=true protocolVersion=12；当前没有浏览器 client，等待用户连接。8190/17373 未启动。两画布文件 SHA 与原 N@2 前后完全一致；旧服务知识目录 route 404（未部署 E1c-1），新目录正常返回 S@1/N@1/N@2。现有作品未修改。
## E1c-4 人工验收
http://canvas.localhost/canvas/war170-e1-last-letter
刷新画布；对原文执行 Process（由用户手动触发），观察主 Agent 自然语言、实际回执与保存后自动呈现。主会话查询当前 N 引用与 SHA、明确要求修订保存，验证新 N 版本和回执；按需保存一份 Markdown，查目录及正文。选择删除投影卡片，要求按已保存 N 重新呈现，核对不重新分析、无重复卡片；Side Talk 可读/呈现，不能正式提交。人工验收通过才回 E2。
