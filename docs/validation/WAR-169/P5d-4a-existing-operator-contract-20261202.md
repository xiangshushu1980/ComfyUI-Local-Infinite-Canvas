# WAR-169 · P5d-4a 既有业务接口兼容（2026-12-02）

限定 PASS。范围以 P5d-4-scope-compatibility-only-20261202.md 为准；候选 a199d1836fa42baf29493e41c431928b4d020d8b，父 36572f27af07abf61df0e8783c79f894eff17aa3。

- 在自主服务的本地 HTTP adapter 增加可选 operator routes，沿用原 I4e schema 和现有 DirectorRuntime 方法：冻结 Plan 读取/提交、修订策略、Gate 读取/审阅/决定、Take 媒体/技术审阅/导演审阅/选择、任务暂停/未发送取消、最小状态读取。未修改领域、任务状态机、上游运行时、插件 UI 或依赖锁；不引入旧 Agent HTTP/认证或整体 DirectorLayer。
- 沿用既有 read、owner、reviewer 分离权限；operator 配置缺失时保持原只读入口。显式本地 origin/loopback、严格 scope/参数；拒绝普通只读授权写入、角色混用、过期版本/CAS、错误 Take SHA、未绑定画布；没有资源派发 API。真实执行宿主仍未接入。
- 专业模式临时 SQLite + inert runner：真实 Plan 修改、CAS 拒绝、hold/queue、Gate A/B 独立审阅与决定通过；零 Attempt。任务操作验证不存在目标拒绝，未在此步验证有效任务暂停/取消。原生 Agent/插件集成测试再次执行，使用既有历史 MP4、模拟租约在隔离 DB 中验证原 Take 双重审阅幂等、媒体 SHA、旧选择拒绝及重新选择。最终 1 项 operator 测试 + 9 项原生/插件回归全部通过；严格 TypeScript 类型检查 PASS。没有真实推理、GPU、Hive 租约、正式切换。
- I4e、正式三服务和 Gateway 源码前后一致；正式根除本轮文档无变化。
- 本步只证明已有服务调用适配，不表示所有旧 UI 或创作闭环已恢复；operator 尚无新版界面调用入口/实际部署。下一步 P5d-4b：采用现有官方插件提供必要操作入口及隔离启动，自动化后停靠浏览器人工验收；不新增体验设计。既有相机历史绑定、专业执行 runner、真实资源验证按已记录限制处理，不在整合专项内重做业务功能。最终明确回 WAR-159 的未完事项。

证据：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5d-4a/；SHA256SUMS SHA 6d788e8a277caf343252e05fe785942b7005a362bdc284e0ff2dda62d50efa25。
