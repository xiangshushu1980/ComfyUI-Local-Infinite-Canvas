# M3 · Agent 会话生命周期与异常恢复
日期 2026-12-12；WAR-187。用户批准 M3；不扩大到 M4–M6、不授权正式部署或重启。
## 结果
候选实现及限定回归 PASS。独立维护树 /home/sean/projects/canvas-lab-worktrees/war-187-maintenance-20261212；04acbeb → 74b89811b56ca0939552f5d0d3ac51ec555017b9；8 文件，本地提交，未推送，工作树 clean。提交前 diff --cached --check 通过；本地提交禁用 hooks，未宣称 hooks 验收。
## 四项复现与修复
1. 普通专业交互在宿主崩溃后 HOST_RESTARTED，即使最后完整归档存在，也被 STALE_OR_INCOMPATIBLE_THREAD 阻止续聊。关闭宿主 HOST_STOPPED 亦有同类缺口。仅允许用户显式发起新一轮普通交互，从已保存的完整上下文续聊；保留旧尝试诊断，不自动重放/调用模型，不放宽独立正式阶段的 retryOrigin/attempt/版本约束。重启恢复 activity 不再显示旧执行状态。
2. 普通 chat 及直接 interactive submit 可以在旧主槽正式交付未消费时覆盖运行记录。将原有 assertManageDelivery 放在共用队列准入，拒绝未终结/不可确认的交付；原管理/分支校验继续保留。实际本地 Coordinator E1c 回归证明已结算后的正常续聊不受影响。
3. 迟到 stop 请求在异步读取旧运行后，可能取得新轮次 worker 并误取消。worker 绑定实际 runId，停止时二次校验；给定 expectedRunId 的普通 chat 同样校验。独立 task executionSession 的交互 stop API 与既有 canStop=false 保持一致，不绕过 Coordinator 所有权；旧主槽正式分析的现有停止行为保留。
4. M2b 全画布删除把 director-text-history-<runId> 私有历史诊断当作活跃托管会话，复现 409 CHAT_CHANGED。预检和最终空会话检查排除该独立命名空间；真正托管会话仍按原管理接口删除，历史尝试诊断按既有策略保留，不扩展到诊断/业务数据物理清理。
## 验收
- evidence/m3-20261212/defect-reproduction.log：3 项复现失败；defect-fix.log 30/30；stop-race-before.log 复现旧 stop 错误接受，stop-race-after.log 13/13。无真实模型，使用 loopback provider fixture。
- server-final-regression.log：在 packages/server 运行 10 个测试文件（archive-maintenance, project-deletion, director-text, director-e1c, professional-activity, professional-chat-fork, professional-usage, professional-work-context, script-stage-host, http-local-origin），48/48 PASS，22.44s。覆盖主/Side/Node Talk、历史分叉/旧 ID、显式恢复、角色上下文、401 与恢复通知去重、真实本地 SQLite Coordinator + mock provider、stage 4 种丢回执/原子发布/源与父版本冲突、stage 停止保护、M2 回归。订阅 status 使用 mock fetch，不读取真实凭据。
- director-regression.log：在 packages/ai-director 正确 cwd 运行 director-loop-lock/business-recovery/task-store/revision-store/operator-http/professional-text/personal-canvas-pool/runtime 8 个测试文件，52/52 PASS，14.94s。真实临时目录/子进程测试 flock 永久 inode、竞争、SIGKILL 后释放、恢复不重复外发、精确任务回执、未知执行保护。M3 未改 Director 域代码，不重复构建或重写锁。
- 初始根目录混跑 66/69，3 项相对 fixture 路径错误；改为包规定 cwd 通过。首次新增 stage-stop 测试在后续 T0 重置计数时误取旧任务（47/48），修正探针只核验首个真实 T0 后全过。保留原始失败日志，不当产品回归。
- server tsc 仍有此前 professional-usage.ts 和 server/models.ts 两个诊断，未新增；完整前端/CLI 类型及发行构建不在此次回归范围，不能称全量检查通过。
- 证据 SHA256SUMS c7f4c88f4e8eb23395b511a9d7402e3cbe874c8079d87faf9580ecc134b65a32；server-final-regression.log 749516c8180cfc10f1d97e2ad55728fc88dc965ac0b1c644721cc3addb454c45；director-regression.log d8ba1c4dbf2d52db5a76a80efe63313b4ed2aaccdaf0342ea3fd981b83952ca7。
## 边界
正式 Web/SIWC PID73366/418 active、NRestarts0、health HTTP200 protocol12（当时无连接客户端）；原开发树 HEAD17871cf 不变；无正式数据写入、真实订阅调用、GPU、服务重启或部署。真实浏览器会话跨窗口/重连、真实订阅过期与恢复、正式宿主崩溃及全量构建/独审仍属 M6 部署门；不声称已验证实际生产模型或端到端体验。下一 M4 工具、Skill、CLI/MCP 与文档一致性待用户批准。保留已引用 Gateway runtime，不删除历史目录或修改正式服务。
