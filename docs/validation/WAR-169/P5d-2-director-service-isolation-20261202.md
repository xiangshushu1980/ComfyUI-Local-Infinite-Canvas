# WAR-169 · P5d-2 Director Service 独立化及 H3 契约验证（2026-12-02）

限定 PASS，服务领域及离线 H3 核心独立；尚未挂载正式服务、SDK 插件或专业视图。候选 b1dfcda20ac825e5dba62afe36eb8cb0ebf743d8，父 54f7eda8c224c59932db732110cb74e315923d93；来源 I4e 0d05520c44bd6c2547fa4a77cf081cce8c1f2b37。

## 实际实施
- pnpm 12.6.0 冻结 lockfile-only 验证：offline 首轮缺 metadata-full registry 记录失败；隔离 HOME/cache 中仅联机补 registry 元数据后 1149 entries 供应链校验 PASS，6.5s。lock SHA 不变；未安装/升级包，未绕过校验。此证据不是全新依赖安装/构建验证。
- 提取 Director Service 的 runtime、专业 H3、blocking 契约及查询 schema 等独有模块；不提取旧 HTTP host、Agent、聊天 UI/transport/auth。新增 turn-runner.ts 独立注入接口，移除对旧 agent/codex.js 和 agent/types.js 的引用；配置专业文本 runner 时必须显式注入，否则存储初始化前拒绝。保留 durable send intent、线程/turn ID、receipt、回收和旧领域执行器标识，不改变已有业务模型。测试 runner 为 fake，不决定正式专业 Agent 使用何种模型/宿主。
- H3 compiler 提取到 packages/ai-director/compiler，原 compiler 逻辑不改，仅定位本包 schema/原版 raw I-JSON parser 和当前自主 Gateway 的 binding 模块；原 compiler parser 与 Gate parser SHA 不同，保留各自版本而不合并。Native H3 worker 原样提取，外部既有 workflow.py 只作为显式锁定 runner；无正式 Hive API 调用。
- 原测试按独立边界选择 6 个 runtime 直接测试、2 个 blocking test 文件；新增 runner 缺失、camera 未接入 fail-closed、真实离线 compiler 测试；旧 Agent HTTP/transport 相关用例不移植，原始源码保存在 evidence。Native H3 Python 9 项与 TS controlled integration 原断言保留，仅测试 fixture/runner 路径改为显式环境变量。历史 handoff/参考图/MP4 仅在隔离 evidence/fixtures，未进入候选 Git 或正式数据。测试使用 bwrap 独立 network namespace、/dev、只读宿主、隔离 HOME 和 /tmp。
- 最终 TS 114/114（领域 99、Service/Blocking 13、offline compiler 1、Native integration 1），0 fail/skip，31.25s；Python Native 9/9，5.02s；严格 TS 5.9.3 noEmit 类型检查 exit 0。真实离线编译 1024x576/24fps/192 frames/audio；模拟丢失 ACK 后一次 loopback POST 恢复，回执 tamper 拒绝，历史 MP4 SHA 验证、临时 DB Take 发布/审阅/选择，非新生成。无真实模型、GPU、Hive 租约或生产写入。
- P5d-1 原 43 文件 SHA 仍一致；Gateway 源码相对 10fc57c 无变；正式根/I4e HEAD/status/差异哈希和正式三服务 PID/启动时间/ActiveState 前后相同（本报告保存前）；候选仅本包 21 文件差异，既有 Gateway node_modules 未跟踪状态不变。

## 有意保留的限制与下一门
旧相机 worker 与 SceneMap 存在实际强绑定：director-camera/plan.py、scenemap/registry.py、local_motion.py 依赖 WAR-126 历史场景与证据；blocking-review.ts 限定 old-courtyard 及 I: 盘旧源，依赖旧 blocking.py。不能将历史 registry 当新版产品通用数据。保留相机 TS 专业契约和原 I4e 完整成果，未提取相机 Python worker/旧 registry/场景数据；候选明确拒绝 cameraCPU 配置，避免缺失依赖时启动任务。原 Native runtime 正式 frame-bound dispatch 仍需相机适配，测试只证离线编译/Native 独立契约，不证新宿主真实派发。旧 Canvas Agent 认证/HTTP 不复刻。

建议 P5d-3 先用新版官方 SDK 接入独立 Director Service 的最小只读 Story/Scene/Shot/Take 工具，再接导演专属视图和审批/任务命令；通用画布、聊天、3D 操作使用官方原生。相机专业执行的通用化方案单独决策：保留自主领域证据约束，按需要接新版 3D Desk/Blender 适配器；历史实验作为参考/测试，不默认移植旧场景绑定。正式模型 runner、Native H3 真实资源授权和切换仍后置。本次未触及上游运行时代码。

证据：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5d-2/；SHA256SUMS SHA 7d33824243dbae5ba7ebfadfe4aa8f93a60e8df210a3c90a6933fd70d4dcf8c2。含 lock-r1/r2、service/compiler/native/final-regression、原源码/fixture 清单、类型检查和保护指纹。
