# M2b · 画布删除正确性
日期 2026-12-12；WAR-187；用户确认的完整 M2 范围。
## 结果
候选代码与隔离服务端回归限定 PASS；未部署、未执行真实浏览器端到端验收，不宣称正式使用通过。
独立维护工作树 /home/sean/projects/canvas-lab-worktrees/war-187-maintenance-20261212，基线 22867070bb1977a294d153186615048474f77e39，提交 9138603f6c9d83bff8c30dd6a011ab1ee8aa188a，17 文件，工作树干净，本地提交未推送。使用独立复制依赖目录，解析入口指向候选树，不修改正式依赖。
## 实施
- 本地服务统一整画布删除入口 POST /api/storage/projects/:key/delete-with-chats，先检查画布版本、所有普通及专业会话归属、运行中 worker、任务与交付状态，再进入删除；专业会话复用已有管理能力，按子会话优先删除，普通会话 CAS 删除；最终检查无残余会话与项目 CAS 后写删除记录。
- 保护不绕过：活跃/等待任务、未结算交付、争议或未终结 attempt、Coordinator 不可用、task executionSession 历史均拒绝。受保护的独立执行历史不强制清除。该类型画布仍可能无法删除，明确提示原因；生命周期政策另行讨论。
- 前端保留原删除入口，不自动停止正在运行的普通聊天；本地服务管理删除，明确区分预检阻塞、冲突、部分成功、未知回执；部分成功后读取实际会话状态、可重试。多画布选择按画布独立预检，可能部分成功，不承诺跨画布或跨服务事务。
- 延迟保存普通画布/会话不能复活已删除画布；显式同步恢复仅接受 updatedAt 严格晚于删除时间的版本，保留现有同步合并语义。浏览器本地存储仍走原回退路径。
## 证据
evidence/m2b-20261212/final-regression.log：node --import tsx --test packages/server/src/models/project-deletion.test.ts packages/server/src/models/director-text.test.ts packages/server/src/models/director-e1c.test.ts packages/server/src/server/http-local-origin.test.ts；29/29 PASS，5.18s。新增专项14：普通、混合/专业子会话、运行阻塞、交付阻塞、task 历史保护、Coordinator 状态、陈旧画布版本、host 缺失、错误归属、部分写失败重试、聊天并发修改、新会话、画布并发修改、延迟保存与显式同步恢复。隔离临时数据、loopback fake Coordinator，无真实模型/GPU。既有15项通过。git diff --cached --check PASS，提交时禁用 git hooks（未宣称 hooks 通过）。
初版类型检查 server 2 个既有问题，workbench 22 个诊断均位于未改动文件，未作全量基线对照；最终增量尚未重新跑类型检查，不宣称全量 tsc 通过。日志及 SHA256SUMS 保留。Modern Web Guidance CLI 离线缓存不可用，已读取本地安装指南，复用既有 UI；未完成实际浏览器体验检查。
## 边界与后续
- M2c 可在本候选树继续创建、复制、导入/导出及归档 CLI；M2b 浏览器、纯 Web 回退、跨真实窗口及实际 Coordinator 端到端验证纳入部署前 M6 门。独立 Coordinator 可在检查之间改变状态，非跨服务事务；他窗内存中的普通聊天执行尚不能由服务端完全观察，迟到的写入有保护。
- 无正式用户数据操作；正式 Web PID73366 / SIWC PID418 active，NRestarts0；canvas.localhost/health HTTP200 protocol12，clients0/hasCanvas=false（当时无连接客户端）；原开发 HEAD 17871cf 不变。不重启、不部署、不启动 GPU，不影响 WAR-184/186。
