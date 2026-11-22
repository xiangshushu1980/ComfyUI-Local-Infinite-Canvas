# WAR-118 独立审阅与真实网页验证

**裁定：accept**。一次主审阅、一次独立 Reviewer，均为本轮真实的 Codex 子会话（继承模型；运行环境未给出独立 effort 字段）。主审执行双项目真实网页测试并核对源文件。Reviewer 只读核对并发路由、持久化与前端异步执行。冻结候选文件校验值见 `e2e-candidate.sha256`，生产文件的提交 SHA 见本目录总报告及 Linear。

## 审阅记录

| 原始问题或意见 | 主审裁定及验证 |
| --- | --- |
| 旧 Agent 会把 A 的请求写入当前活动 B | 必须修。浏览器红灯 `e2e-red.json` 实测回执项目 B。 |
| 独立 Reviewer 指出图片/附件在 await 后沿用旧 context，确认操作也可能晚于请求超时 | 必须修。核对网页在队列等待和 CAS 预检查之后、apply 前调用目标检查，核对连接代次、浏览器路径/项目和过期时间。实际媒体处理与人工延迟确认以源码审阅为证。 |
| 服务端 debounce 快照可落后于页面；应核实快照自己的 projectId 并附 clientId | 已采用。显式读访问浏览器，服务端验证返回项目并注入实际路由 clientId。真实 HTTP 回读两者。 |
| 导航及站点级副作用有先执行后报告失败的可能 | 已采用。在派发前拒绝固定项目上的导航及三类站点级修改。真实导航请求返回 400 并保留 A 路径。 |
| 将临时 context cleanup 算作项目切换，造成正常双写被拒 | 真实网页中间候选红灯 `e2e-intermediate-epoch-red.json`。修复 bridge 清理时机，重建后通过。 |
| WAR-98 对整项目集合做 CAS | 已确认。同一存储的两个不同项目也会竞争同一 revision；同一项目两标签也拒绝旧写入。真实回执、拒绝与恢复后的 IndexedDB ID 见 JSON。 |

## 取证方式

实验只使用随机空闲本机端口的单个 Agent、临时主目录和空白 Chromium context。浏览器仅可访问隔离 Agent 和拦截提供的本地 Web 构建。两个外部调用方通过并发 HTTP 请求模拟，建立两张具备真实 SSE、React 状态和 IndexedDB 的浏览器画布。每个空白 context 均预置 A/B 两个空项目并在写入前快照核对。可从脚本内 fixture 重建初始数据。

`e2e.cjs` 由 Eric 的 Node 运行。以本项目 Vite 的 `--outDir` 指定临时输出目录，然后设置 `WEB_DIST`、`PLAYWRIGHT_CORE` 和 `CHROMIUM` 分别指向该目录、Eric 安装的 playwright-core 及 Chromium 可执行文件。脚本在退出时关闭浏览器、测试 Agent 进程组并清理临时主目录。首轮验收 `e2e-final.json` 的构建基于共享工作树（其中存在其他任务 WIP）。

范围包括目标发现鉴权、精确项目和客户端读写、变换焦点、歧义、断连、重新开页、导航拒绝及集合级 CAS。浏览器使用无头 Chromium。正式 ChatGPT/Codex 平台、常驻服务发布升级、GPU 和图片工作流未实跑。连接在提交之后而在回执之前丢失时，调用方应先核对目标项目上的实际结果，避免盲目重复同一写入。
