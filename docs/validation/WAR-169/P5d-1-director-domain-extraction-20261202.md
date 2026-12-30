# WAR-169 · P5d-1 自主 Director 领域提取（2026-12-02）

状态：领域提取与原有回归限定 PASS；标准依赖安装验证、服务/插件接入尚未完成。候选 54f7eda8c224c59932db732110cb74e315923d93，父 d0fbf1b619c9a58abffdbe9539c59a76ff1c9461。来源 I4e 0d05520c44bd6c2547fa4a77cf081cce8c1f2b37。

## 实施与证据
- 从冻结 Git 树提取 35 个 director-domain TS 文件、gate_adapter.py 和 7 个冻结 WAR-35 契约文件，共 43 个，SHA 全部一致。保留领域 SQLite/Story registry/短引用/版本/任务/Attempt/Gate/授权/恢复/Take 逻辑及原测试，未复制旧 Agent、UI、transport、通用编辑器或历史数据。
- 先在独立 evidence/extract 中验证，bwrap 只读宿主文件系统、独立网络 namespace、独立 HOME 及可写临时目录、无 GPU device 映射。r1 90/99：9 个多进程测试因长 TMPDIR 的 tsx Unix socket EINVAL 失败；r2 只改隔离 /tmp 挂载，99/99，0 skip，30.86s。
- 实际提取进 v1 候选 packages/ai-director（独立 Node-only workspace package，现有 zod 3.25.76 与 tsx 4.23.15）。源 43/43 SHA 匹配，包内同样隔离回归 r3 99/99，0 skip，30.99s。7 个源文件已有 EOF 空行，保留原字节，非代码变更。
- pnpm 12.6.0 offline lock-only 因隔离 cache 缺少 registry 元数据未通过；未绕过供应链检查。手工添加唯一 importer 引用已锁定版本；YAML 解析核对其余全部 importers/packages/snapshots 及首文档完全不变。r3 使用现有候选依赖的本地链接；不能宣称 fresh frozen install 已通过，后续需要正常锁验证（不下载新依赖版本）。
- I4e HEAD/status/tracked/staged diff、正式三服务 PID/ActiveState/启动时间前后不变；正式根除本轮 P5c/P5d 报告新增外无改变；Gateway 代码未改。无模型/GPU/租约/正式切换。

## 下一门
P5d-2：提取 director-service 与必要 camera/compiler/Native H3 契约；源码 runtime.ts:15 直接导入旧 agent/codex.js 的 runDirectorTurn，:54/891 已存在可注入 runTurn。不得将旧通用 Agent 搬入。建议将导演专业执行依赖明确为独立 runner 接口，隔离测试仅注入 fake/禁用真实调用；正式模型执行宿主策略及实际认证授权另议。官方 SDK agentTools/commands 负责原生聊天接入，不替代领域持久化、审批或任务契约。先完成标准依赖锁验证及最小 service 边界再验收真实隔离 Story 的只读工具/专业视图；不动上游框架。未开始服务适配、前端插件或历史数据迁移。

证据：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5d-1-domain/；SHA256SUMS SHA 320a59afd6bd662a8120cea4cf1bf57c9e2a9a5076a8a99cb945260ed77dbdbd。r1/r2/r3、依赖锁错误、解析检查、源码清单、候选及保护指纹均保留。
