# WAR-172 正式部署与 WAR-170 D4 人工体验入口
日期：2026-12-06；本次接续以 professional-agent-mainline-checkpoint-20261206.md 及 D4 冻结/真实验收为基线。此记录更新其中 WAR-172 待部署状态，不替代原设计或验收范围。

## 1. 正式部署
- 源码工作树 `/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204`，部署 HEAD `a43d483a3052089318fd57434f596f0287a3b6ce`，tracked clean；包含 WAR-172 `4179264`、WAR-173 `5884fb2` 和后续 `a43d483`，保留 WAR-171。未改业务源码、未新增框架、未推送。
- 核查正式 Web 旧 PID 69041（14:22），新前端已部署且分支后端路由不一致。部署前无运行中专业任务、Hive 无租约、ComfyUI/Tela 停止。仅重启 canvas-lab-web，15:25:57 新 PID 77606；SIWC PID 64103 不变。现有前端 index SHA256 前后均为 da1e0852140c5b25c6451273a0560b77da9ac287171fcfa946c2b4d32499a323，未覆盖 WAR-173 静态成果。新分支路由空参数返回预期 HTTP 400 INVALID_BRANCH_REQUEST；health ok protocolVersion 12，随后客户端连接恢复。
- 部署前后 28 个专业配置/任务文件 SHA256 完全相同；SQLite quick_check ok，业务表计数及选定业务表哈希相同。正式作品 1 份剧本源、6 个剧本分析版本、0 WK/CP/CD、4 回收记录；不导入隔离测试对象。没有执行新模型轮次或 GPU。

## 2. 正式浏览器验收（限定 smoke）
访问 http://canvas.localhost/canvas/war170-e1-last-letter，真实 Chromium：8 个专业节点标题可见；主会话两条历史用户消息均可打开编辑器、显示原分支及业务成果不回滚提示、取消；刷新后两条编辑入口仍可见；无 pageerror；现存节点内容及 Agent run/status 不变。首次脚本因较早编辑控件不在滚动可点击区域而超时，改为 scrollIntoView/hover 后真实点击通过；不因此变更产品代码。
未在正式作品提交编辑重生成、切换实际新增分支或继续模型轮次；隔离 7/7 真实 Luna 和浏览器已通过的证据继续以原记录为准。正式作品真实采用、纠错写入后的分叉、旧归档边界仍随人工体验核验。WAR-172 正式部署完成、限定 smoke PASS，完整人工使用未收口。

## 3. 人工体验接续
WAR-170 保持 In Progress。用户在真实画布优先体验「站台读信」节点问答，关注原文事实/推断/未知及证据、自然专业协作和 NPC；随后讨论结尾与候选、比较/组合/细化，明确偏好不等于采用；仅用户明确授权才采用。主会话证据支持的知识纠错按 D4 自主提交，Side Talk 只读权威知识并可共享工作成果；用实际反馈检查节点问答、引用、版本、回收、刷新、Side Talk 和 Edit Message，不另做公共基础设施专项。禁止替用户作创作决定。用户明确确认剧本可用后才进入实体 Agent，再导演 Agent。不调用 GPU。

证据目录 `evidence/war-172-formal-deploy-20261206/`（前后快照、服务、静态哈希、路由、浏览器脚本及截图、结果和本地日志）。
