# WAR-169 · P5d-3 官方 SDK Director 只读接入（2026-12-02）

限定 PASS。候选 36572f27af07abf61df0e8783c79f894eff17aa3，父 b1dfcda20ac825e5dba62afe36eb8cb0ebf743d8。未部署、未打开浏览器验收，未注册正式运行时。

- 新增自主 packages/ai-director/src/director-service/read-http.ts：只提供 list/resolve/inspect，服务端从已明确绑定的 runtime 取得 Story/Scene 身份。请求只能提供 canvasId 和查询参数，不接受外部 projectId/sceneId、文件路径或任意命令。仅 loopback 客户端，明确本地 Canvas origin、独立只读 token、CORS、严格输入和固定错误；不迁移旧 Agent auth/HTTP，不对外暴露写入、审批、派发或创建 Story。
- 新增 plugins/canvas-lab-director，官方 buildPlugin、commands、agentTools、settings、canvasSideTabs。三个 project scope 工具均 readOnly；当前官方 projectId 对应 Director canvasId，域内 projectId 由服务端绑定。连接由插件私有 storage 保存，令牌不进入模型参数。Story 初始侧栏显示短引用、当前/历史版本、镜头摘要、审阅选择及可复制短 SHA；没有旧编辑器或旧聊天。侧栏只显示首100对象并注明数量，完整分页/专业视图仍待验收；UI 构建/类型通过，不宣称视觉验收。
- 实际构建 dist/client.js 由官方插件运行时加载，原生 createCanvasTools 调用真实 loopback HTTP -> DirectorRuntime/SQLite。验证 ST01、SC01、S01/S02、S02.V1、真实域内 Take 及两项审阅/当前选择。Take 由原有受控 Native H3 流程在临时数据库以历史 MP4/模拟租约构造，未生成视频或调用实际 Hive。初轮空 Take 查询通过；增加历史 Take 测试时缺 writeFileSync 导入，修正后通过。额外校验外部工具发现/直接调用入口（不是实际外部 MCP 传输）、分页、未绑定画布、伪造 ID、非法 origin/token/路由、调用前取消、在途真实 HTTP 响应被项目切换失效；SQLite 文件字节和业务对象/Attempt/发布状态均未改变。最终集成+P5c 回归 9/9，0 skip/fail，8.22s。测试移出通用 unit wildcard，使用明确的历史 fixture/runner 路径。
- 插件构建、插件和 Director Service 严格类型检查通过；冻结 pnpm 12.6.0 依赖锁 1149 entries 校验通过，离线缺 registry metadata 后仅联网补充元数据；锁只新增 importer，无包升级或新安装。正式根/I4e HEAD/status/diff 及正式服务 PID/状态/启动时间前后相同（本报告前），Gateway 源码不变；上游运行时代码零修改。
- 仍然无真实模型/GPU/Hive/生产切换；历史场景适配限制同 P5d-2。当前只读 adapter 是可组合服务工厂，未配置正式 launcher/服务生命周期。独立只读 token 是隔离接入选择，不代表重建旧 Agent 认证，正式连接体验后续结合部署验收。

下一步 P5d-4：在隔离环境接入 Director 独有专业视图及显式业务命令。保留原 Gate/审批/修订/任务权限，不将审批或派发作为普通 Agent 自动授权；先完成可操作的 Story/Shot/Take 专属界面及 owner/reviewer 交互契约，自动化测试后进入人工界面验收；正式服务生命周期、真实模型 runner、相机通用化及正式切换仍后置。若需调整重要审批策略，先用户决策。

证据：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5d-3/；SHA256SUMS SHA f19000ce8a14cdc9fc99fa8b91d73d4ff0c8f6e77835a63a55405ce0cccd9f27。
