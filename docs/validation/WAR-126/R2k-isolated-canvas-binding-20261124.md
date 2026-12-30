# WAR-126 · R2k｜SceneMap 与 Canvas 目标绑定隔离测试（2026-11-24）

## 阶段结论

**隔离 HTTP + 模拟 A/B 客户端验证 PASS；正式 Canvas Agent/真实浏览器端到端 NOT READY。** Eric 上真正运行独立 localhost HTTP 服务（测试期间临时监听、测试后关闭），43 项检查通过（普通 Python 和 -O 各一轮），成功分发 22 次 HTTP 业务查询。现有 Canvas Agent 的原生 session.test.ts 另有 **35/35** 测试通过。注意：两条链并未集成，这些数据不能算成生产端到端验收。

现场 Canvas Agent /health 为 ok=true、hasCanvas=false、clients=0；没有真实连接的目标画布。未改生产 Canvas Agent 代码、服务配置、当前画布、Blender 工程、GPU 服务。所有新增程序仅在 docs/validation/WAR-126 研究目录。

## 已实现的隔离桥接能力

r2k_isolated_bound_query_bridge.py 是基于 Python 标准库 ThreadingHTTPServer 的只读 HTTP 桥接原型，监听仅限 localhost 随机临时端口，测试关闭后无常驻进程。服务端测试协调器（不是用户请求）在内存建立 projectId → sceneId/sceneRevision/source SHA/快照绑定，以及 clientId + connectionEpoch + 随机短期 capability；这两个可信注册入口不向 HTTP 开放。正式产品需要由 Canvas Agent 已认证会话发放这些身份，不能由客户端自行注册。

每次查询必须显式提供完整 target（projectId、clientId、connectionEpoch）、requestId、sceneId、sceneRevision和符合 R2j v0.2 严格 schema 的业务 query；四种受限业务动作 find/nearest/camera-target/structures 只调用冻结 SceneMap 纯函数，不启动 Blender，也不暴露任意 Python/路径/媒体生成。请求中携带未知字段、错误授权、重复 requestId、旧 epoch、过期 capability、跨项目/客户端/版本均被拒绝；断线、project 解绑或换版本时撤销旧 capability。响应回显绑定的 target/requestId/source SHA 以便下游核对。

这是研究原型，并非 OS 安全沙箱、正式认证或可公开部署的 HTTP 服务。

## 实测证据

隔离HTTP：43 项检查全部通过，包含 16 次 A/B 交错并发 localhost HTTP、同项目两客户端、跨项目冒用、令牌交换、无显式 target、旧场景版本、换项目版本后撤销旧客户端、断线重连、TTL 过期、requestId 重放、非法 code/path、重复JSON字段、NaN JSON、拒绝擅自执行 Blender。总共 22 次成功 HTTP 查询分发；43 包含重复使用同一 HTTP 回执进行断言的检查条目，非43次成功HTTP请求。

**A/B 均为模拟客户端，不是两个真实 Canvas 画布。** A使用WAR-126真实冻结SceneMap（15个未证候选），B使用明确标注的合成空场景作负控。模拟浏览器标签页切换并不等于真实 UI/SSE 焦点切换。

原生 Canvas Agent 路由回归：Eric在既有仓库以 tsx --test src/canvas/session.test.ts 执行，35/35通过，包括原生显式路由、焦点变化、断线不回退及迟到流等；此测试**没有注册 WAR-126 查询工具**。不能将原生路由测试与隔离HTTP测试拼成已完成正式集成。

本轮迭代中有失败证据：先把重复核验同一HTTP结果也计为一次成功分发，调整统计后确认22实际成功分发；另外解除project绑定同时注销了旧capability，测试预期也随安全收紧而调整。只将最终重跑的完整测试标记PASS，过程中的失败不当作成功。

SHA256:
- r2k_isolated_bound_query_bridge.py = 5a371b0289c8bc8a78506d729c41bf65c7556dd0f1dd79f3f49146adaaaabf18
- r2k_isolated_http_regression.py = c9fd953494f1002945ec09d2e783cfb4650ac6f8a2a2b3168ea78188fbd04c5d
- r2k-isolated-http-route-qa.json = 1bf08de153b19f28ebe6cacbdb6e64cc6ff161880dd4d30987b6e28fb634b122
- r2k-existing-canvas-session-tests.log = 8ad6d1039c53d36259c534991867230369a36d77c464335e75db7e8d69659cbb

完整案例见 r2k-isolated-http-route-qa.json，控制台见 r2k-isolated-http-route-run.log 和 r2k-isolated-http-route-optimized.log。R2j/R2i原始证据未覆盖。

## Astra独立审阅状态

已在Eric上实际发起 Codex gpt-6.2-astra High、read-only，准备对R2k HTTP原型和源Canvas路由做安全审阅，**实际返回使用额度已耗尽**，没有产出有效的新审阅报告。原始额度错误日志保存在 /tmp/war126-r2k-astra-run-20261124.log。不可写为Astra通过或已经完成安全审阅。上一轮R2j Astra原始审阅有效，仍适用其P0/P1接入阻断要求。

尚待审阅/验证的风险：可信项目-场景绑定从真实Canvas已认证连接获取、capability发放和失效、内存重放缓存的大小/过期清理、线程/资源耗尽、异步真实SSE超时/迟到回执、同项目双标签、跨进程重启恢复、实际代码及服务部署、服务端请求与结果绑定。未测试生产浏览器，也未做渗透测试。

## 下一阶段

- 待Astra额度恢复，先审阅本轮桥接实现及正式集成的最小安全方案。
- 在**隔离worktree/测试服务**中接入 Canvas Agent，只暴露四种类型化业务只读查询，强制使用真实已发现的 projectId/clientId 与对应 source SHA、sceneRevision；绝不按活动画布焦点回退，不把 execute_blender_code 注册成只读接口。
- 真实Canvas测试A/B客户端连接后，在 API 发现项目，验证跨项目并发、同项目双标签、切页、掉线重连、迟到/旧回执、非法参数及网络超时，形成可重复验收证据。只有经过Astra关键审阅及真实端到端验收才可标生产只读READY。
- 自动摄影机和导航另受物体真值、有效大视差、工程坐标尺度、可见性与Collider路径净空门槛约束；本轮没有放行。

共享工作树已有其他任务改动；R2k未Git commit、未更改生产服务、未执行GPU。Linear WAR-126保持In Progress。
