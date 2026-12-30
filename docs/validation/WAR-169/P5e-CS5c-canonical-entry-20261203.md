# WAR-169 P5e-CS5c · Canonical 访问入口提前切换
用户明确同意现在直接指向新版。候选 commit 6c0596c84e6ebc819173fcbd75be42717af64dd2。在已确认 queue/leases/unresolved 全空后退出原预览、旧Web/Agent，旧Gateway保持停止。新宿主接管3000，Caddy原路由不变。新增精确 canvas.localhost hostname 支持 HTTP/WS，保留原 same-origin 检查，隔离测试 PASS。原验收工作区/project c6hGX_2qeNf2YRsKGjoPG 保留；不导入或覆盖旧项目。旧预览退出遇90s超时，systemd结束原进程后新宿主正常打开原工作区。原用户 unit 备份 previous-units，~/.config/canvas-lab/native 保存启动器、显式工作流配置及原验收 Director canonical origin；canvas-lab.target enabled，Wants仅新版canvas-lab-web及canvas-lab-siwc，旧独立Agent/Gateway不再随target启动。未重启机器验证；新host在重启后可启动UI，但当前实例回执若变化本地生成仍需要重新核验，不能保证GPU自动恢复。Hive start-helper 旧健康检查仍引用8190/17373，后续需最小更新，当前未改其他项目。
实际Chromium从 http://canvas.localhost/canvas/c6hGX_2qeNf2YRsKGjoPG 打开7节点、两同源WebSocket连接、health正常、executionAvailable true、Qwen四变体与h3-fast-v1 ready。正式Web+登录服务active，旧Agent无进程（failed），旧Gateway inactive。无新增GPU/模型调用。保留旧历史数据、旧服务定义与旧根；当前canonical指向原验收工作区，不等同Director正式历史数据迁移完成。
登录：现场旧登录页已是 same-origin 修正版且日志无用户失败请求，不能确认用户报错根因；新增 login-canonical.mjs（保留原证据），内部渠道同步目标3000、页面返回canonical地址、R3版本标识、允许查询参数刷新、失败提示不被状态轮询覆盖。真实Chromium截获同源POST及本地请求token，不打印token；第一次测试错误要求Playwright拦截必有sec-fetch-site，复验按当前服务校验条件通过，并验证模拟错误持续显示。没有发起真实OAuth或冒充已授权，用户需重新登录 http://127.0.0.1:17392/?v=R3，若失败提供实际错误/截图，结合日志核查。会话仍临时，重启后重新授权。新版人工体验及正式Director迁移/启动健康检查收口仍待完成。

- host-origin-test.log SHA256 86572b60f781f9342b577dab3057e8adc0036af01b4feae5f9e87658d82608e7
- browser.log SHA256 9ac8ac5fd30e1a0f164fa6bb77e3909f7eb6b06df9320cb190e7f668e94777ae
- browser-r2.log SHA256 b16014d6a4b5ff67c7f131936a494bbcc4c60e071c130a996d4560a70352255e
- canonical-canvas-r2.png SHA256 876bba79c8ca7ab9585d1425d1e8e2c18d53e877369a774fc9dc93d8e4222eb4
- commit.txt SHA256 85fdaa5f5881e77dd6f5323c897d784ded9fb17587e251fb522e6b334c304bec
- health.json SHA256 e18a50fda8bad3cec8442ef3ad07102629f312f9fbf0ac1e53f04b83ef229500
