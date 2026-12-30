# WAR-169 · P5b-3b1 Hive 共享执行门与假租约回归（2026-12-02）

**限定 PASS：共享门与协议适配、模拟执行及原浏览器专项；P5b-3b 尚未完整收口。** 用户明确采用 A：人工画布发起的真实生成由 Gateway 作为实际执行方，经现有 Hive 按 run 持有租约，Director Native H3 继续原会话路径，不虚构 Agent 身份、不新建仲裁。用户授权连续自动测试，真实资源、正式切换、重要技术决定另停靠。

## 版本与实施
- v1 独立仓库 commit 305a633de880cb76efd3c4bf098257aad79c19ed，父 5f4b307ba5737f5582d790efe26dcb58ef903a24。13 文件 596+/25-；原未跟踪 plugin/node_modules 保留。新增 hive-execution-gate.js、hive-service-provider.js。Gateway 实际 createGatewayApp 默认无 provider，GPU 失败关闭；注入 fake provider 仅限测试代码，不存在 HTTP/env 许可旁路。真实 provider 代码已实现，尚未装配到 standalone CLI，不能声称真实 Hive 运行可用。
- run 以服务生成的唯一身份 canvas-lab-gateway-UUID 调现有 Hive，业务按 run 管控允许的 prompt 次数（图片 batch fallback、明确插帧二阶段），实际提交固定 backend、核对 owner/资源/TTL/instance，空队列双检查；禁自动端口发现及 redirect。Hive API 仍负责唯一仲裁。SDK/原插件未改。
- 独立本地意图日志写临时文件+fsync+rename+目录 fsync；未知 acquire/submit/free 或未确认 terminal 保留，重启新 gate 同目录阻断。最终源码意图含实际唯一 clientId、requestId（仅关联）、时间和 graph SHA，回执 promptId、terminal/history SHA、读取输出 SHA；client ID 不当作租约身份。真实运行期对账恢复/获取 lost prompt ID 尚待完成，禁止人为删除未决记录放行。
- runner/optimizer/interpolator/视频任务/HTTP free/cancel 经同一门；禁止自动 OOM free+重试、优化后的自动 free；独立显式 free 意图才允许。取消必须已知所属 prompt、provider scoped capability、确切目标、history 终态；仅 ACK/TTL 不能释放。缺 scoped 能力默认拒绝，不发全局 interrupt。防止原始 POST 绕过。PoseAtlas depth 与 GPU bake 直接路径暂禁，未迁移真实执行；非 GPU 上传仍是现有路径，provider 缺失时拒绝；资源安装、restart 等完整运维边界需继续核实，不签生产可用。
- provider 薄适配原 Hive Go daemon /api/leases, occupancy, heartbeat, release 及原 CLI inspect；配置绑定固定 local endpoint、Hive0 runtime、systemd InvocationID、实际 listener PID/cgroup；模拟 CLI/HTTP 验证，未对真实端口、实际进程能力做运行验收。默认不声称真实 scoped cancel，须以当前实际运行实例能力和授权验证。Native H3 未修改。

## 测试及限制
- 最终 gate-final.log 35/35：16 gate 行为/入口 + 3 Hive adapter + 14 HTTP + 2 维护门。包含 missing provider/scope、expired、wrong owner/instance、预算、unknown response 持久锁、foreign/empty prompt、取消无终态不释放、heartbeat 失败、并行隔离、free 单独授权、busy、OOM 不重试、优化、插帧。
- 扩展前一轮 66/67（gate-http-r4.log），仅原有本地 Qwen PE loader alias 断言失败；原冻结副本 optimizer-original.log 13/14，同一断言。首轮新增 null comfy 的9项云端回归已修复、保留失败日志。P5b-3a 已有资源目录两项历史失败仍未处理；不删除/放宽历史断言。
- 最终 mapping-final 12 正例/11拒绝、13 mock prompt/13 uploads，12 lease acquire+release、12 journal released/0 unresolved。输入/图谱/输出原冻结断言保留。首次映射测试 tag 复用导致 EEXIST，修正新 tag 通过；未覆盖旧证据。
- 浏览器实际 CLI 五专项通过：lifecycle 5 prompt/5 released（刷新接续、定向取消、失败显式 retry、browser HTTP 回执丢失不补发）；ownership 2 prompt/2 released（3 video 请求，排队取消不影响他任务、预览归属）；execution 2 prompt/2 released；free 3 prompt/3 released；special 九模式 9 prompt/9 released。共21 prompt/21 lease released，无 unresolved。浏览器在最终新增 clientId/history/output 审计字段前完成，最终版本复跑35专项/HTTP和12组映射，未再跑五浏览器专项。真实模型/GPU 均无；browser fixture 新增实际队列与取消 terminal 模拟，保留原 UI 断言。free 首次缺冻结 h3-both-graph.json，复制原 SHA 匹配文件后通过。ffprobe缺失等原模拟局限仍在。未知提交单测刻意保留模拟未决记录，不是生产租约。
- 原 Gateway 与 P5b-0 冻结副本各1655 SHA 一致；正式 root HEAD d6b6731e44b21260885160bd9e6825a7ed274143、I4e HEAD 0d05520c44bd6c2547fa4a77cf081cce8c1f2b37，三服务 PID 432/430/431 与 P5b-3a 一致。无隔离宿主监听残留、真实 Hive lease、GPU/模型、推送、正式切换。
- 证据 /home/sean/projects/canvas-lab-worktrees/war-169-gateway-maintenance-20261202/evidence/P5b-3b1/，manifest SHA 3357e661782eedf246192ee11944e596632ea5410b5bb4219f3895411752b278；harnesses/、journals/、journal-summary.json 保留独立副本。

## 接续 P5b-3b2
本轮因核心执行边界已经变化且上下文较长，建议新对话接续（用户 A 决策已确定，不再次请求选择）。先核对共享门的实际调用/故障边界并做独立代码审阅，完善可信 standalone provider 装配、最小未知提交对账路径（精确 clientId+graph SHA、匹配 instance、终态双空队列；lease 过期或未知不当成计算终止）、取消真实能力验证策略及资源/运维副作用防漏；继续 fake/loopback 自动化，最终版本五浏览器专项及必要综合回归。真实 Hive/模型/GPU 不授权，若确需实际资源能力验证或正式启用时停靠。资源清单/许可、旧 Qwen PE 3项基线缺口另保留在 P5b-3/P5e 前核实；不以模拟签生产。P5b-3b 全门通过才进入 P5c；正式主线原样保护。
