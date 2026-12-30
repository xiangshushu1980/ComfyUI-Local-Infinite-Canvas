# WAR-170 E0b · 现有开发入口恢复与登录停靠（2026-12-04）
状态：开发入口恢复 PASS，真实浏览器 Skill/list 工具 PASS，E0b 未通过：用户正常授权待完成，真实模型与产品后台接线未证。前置 E0 检查点 e0-native-agent-checkpoint-20261204.md 保留；当前以本报告继续。

## 现场恢复
- Eric 在线，DCR kshell@live.cn；Linear WAR-170 In Progress；开发主线 war-159-i4e-v1-20261204 HEAD ab86b26435339eff3711449f1d61cf301cae3315，干净，无新增产品代码或提交。
- 既有 canvas-lab-web.service 原 auto-restart，MainPID=0；没有旧 native director.mts/host.mts/launch.sh 执行进程，旧 Story DB 只读查询 tasks=0、attempts=0，既有 workspace private/task 无 JSON 任务记录。旧 lock 为空文件、无 PID。停止故障 Web unit 后再次检查进程和 SQLite，确认无任务，将原空 lock 移入证据目录 recovered-empty-director-loop.lock（不直接销毁）。现有 director/host 启动脚本及 Web unit WorkingDirectory 从 war-169-v1-integration-20261202 改指既有新版导演开发线，UI 改用该线已构建 apps/cli/dist/ui。保留同一 workspace、Story DB、端口、SIWC 和 local workflow 配置，不另建服务或数据库，不改变自启。daemon-reload 后仅启动 Web unit。
- 实际 Web service active/running，3000 /health 和 canvas.localhost /health HTTP200、protocolVersion=12；Director 17380 已监听且 DIRECTOR_READY，read server 无 /health 路由（404），由实际 list 验证。SIWC 17390/17392 仍为原服务。Gateway/17373 旧独立服务未启；新版原生宿主提供 Canvas Agent。LOCAL_EXECUTION_READY false，未执行 GPU 或媒体任务。服务已恢复，但不宣称完成正式发布/整合。
- 原开发 workspace 已安装旧 Director bundle；用原生 /api/plugins/package/inspect 和 /package 安装先前实际浏览器验证的 0.1.0 包，SHA256 c58a0857ff5f56b5d3a4022767d2f58a8772442701ef111bff2bb024bec993be。回读 enabled=true，installed client.js 与新版开发线 dist SHA256 3470115af1378c93cf26d62d22a06951bf3c0e146c13de54954d9d1cd91244e7 一致。未修改其他插件或业务对象。

## 浏览器实证与未证
- 在 canvas.localhost 打开既有开发测试画布 c6hGX_2qeNf2YRsKGjoPG（非《最后一封信》新作品），7 节点，重开仍 7 节点。首次 Playwright APIRequestContext 经 canvas.localhost socket ECONNRESET；改用真实页面同源 fetch 后通过。r2/r3 原日志保留，r3 发现五个只读插件工具 skill/list/resolve/inspect/context，实际 skill SKILL.md 内容 SHA 校验 2eefb078fa6d12b15f9283032b8009869f362ce0ff1948793949e1cc6f771977，list ok=true total=6。
- context resume 返回 CANVAS_TOOL_FAILED；现有 17380 read server composition 没有 contextReader，源码明确 CONTEXT_NOT_CONFIGURED。不是模型或 SDK Skill 失败，不把旧 SC-RIVER 测试作品伪装成拥有历史 Resume manifest。角色 Skill、产品级 Resume、后台执行与持久化仍待接线。
- 真实登录页面 http://127.0.0.1:17392/ 200，实际浏览器显示“尚未登录”。原渠道配置中 Luna/Terra 和 hasApiKey=true 只是持久记录，上轮 Luna 401 已证真实授权失效。此次未重复无授权请求，未绕过登录或读出凭据；必须由用户在登录页完成官方授权。配置目标 3000 已恢复，无需重新建登录服务。
- 原始证据目录 docs/validation/WAR-170-E0b-20261204-yrDzCK/，恢复状态、插件 inspect/install 回执、browser-smoke-r1/r2/r3（首轮文件名 browser-smoke.log）、脚本与截图保留。浏览器测试关闭后无测试客户端。

## 下一步
用户在 http://127.0.0.1:17392/ 点击“使用 ChatGPT 登录”，完成正常授权。然后先确认渠道状态并复用 ab86b26 已保存 Luna/Terra probe 实际调用和工具回执，按 P5 继续最小后台接线、角色/项目绑定、会话分叉、Coordinator、关页恢复；重要缺口才 Astra 审阅。不扩大修复范围，不新建环境，不运行 GPU。E0 未通过，E1 尚未开始。
