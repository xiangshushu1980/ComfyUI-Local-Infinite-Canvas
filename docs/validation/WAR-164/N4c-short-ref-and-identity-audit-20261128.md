# WAR-164 · N4c — 短引用 UI 与身份调用点复核

2026-11-28 · scoped PASS / N4 scoped closure / Ready for N5a。Eric DCR kshell、隔离工作树 war-164-p05-20261128，当前ChatGPT直接实施。未提交、合并、部署、改生产，不调用真实GPU/H3/Codex推理。先补齐N4b2权威报告及75文件冻结（N4b2-agent-task-context-20261128.md SHA256 864c9af3881d5712b5debe8c86fc114350d45f8dfcf022247939ef4fb7dee109；evidence manifest a219ff6cd3d0a064a457d1200aee90c5270d93525f8a5082279092cec66f4d89），再进入N4c。

## 实现及边界
- ShortRef直接formatRef(kind,idOf(kind,id))，无持久映射；实际Clipboard API，仅成功后反馈，失败提示手工选择。C/ST、N卡片标题区、选中节点相关L、M/F/IT、CH/MSG/G、VW/专业业务对象/版本均采用同一展示组件。复制不触发业务writer，不更改revision。原复制视图/复制节点语义仍分开；旧CanvasNode调用者不传identityLabel不变。
- 正式专业对象预览在完整原始版本上先做既有creativeContent投影、再有界截取，Entity自由文本保持原样。避免在截断JSON上盲替换摘要。技术原文显式点击后读取相同typed object/version的原始UTF-8文本；browser enrolled/confirmed scope及实际权威检查，错误对象或版本拒绝；关闭/版本变化隐藏原文。Take/Keyframe不假装存在文本技术版或真实媒体；沿用原限定。新增只读任务摘要按真实Story查询P/T/A及状态，不显示request/receipt或SHA；仅按需展开，不新增任务管理器或业务writer。
- 原105点及4组间接消费者逐条复核。原105行的源文本仍存在（第97行53→52，首次机械行号匹配失败后改按原文定位）；24核心正常路径已有整数等价替代（15+3+6），64旧专用工具/生成结果/配置等外围调用点按N4a限定范围暂缓，不声称已经迁移；16运行/外部/临时例外，1通用helper已复核。N4c、N4b1、N4b2会话及媒体4份真实Dev Chrome请求轨迹未观察到原20个文件加载；不是所有动态分支或生产bundle静态闭包的完整证明。正式整数Web入口所列源文件的随机创建点2（clientId连接、messageId turn correlation），均非业务ID。保留旧独立入口以便当前生产及回滚，未修改其业务身份。审计结果 random-creation-final-audit.json（SHA256 293bb130fd65806036555b3b61c58868139add43240ae899e07cbd67b8fa9a65）。

## 真实验收
从冻结66文件compiler-copy复制，同前序Registry5测试专用结构重建，保留身份/原专业证据；不重跑专业执行。r1 10项已执行通过后M1定位超时，原因asset关联位于node而非contentItem，最小修正从真实node链接读取。r2 32/32（13663ms）真实Chrome/HTTP/SQLite/IDB，15个实际剪贴板短引用C1/ST1/N1/IT1/M1/F1/CH1/MSG1/G1/VW1/SC1/V4/P1/T5/A7匹配，复制不写图；实际上传PNG、聊天、受控G计划、VW1，Rev0→6。原Plan V4预览无完整SHA、显式展开原文逐字匹配、错版本拒绝、原Task状态和A7真实摘要、默认渲染文本无完整SHA/Workspace长ID、重启图及版本一致、无page error。未逐一测试所有前缀按钮或全部专业数据样本，也不对用户文本中的SHA做全局替换。正式协议78/78、Agent build/Web typecheck/build PASS（既有chunk/dynamic import警告保留）；SQLite8/8。无真实生成、生产切换。

4167前序累计源路径中4158未改、9修改前版匹配、2新增，11路径补丁独立重建/反向检查；原I4c4045/4045、4761前序稳定证据匹配，历史空WAL缺失例外不变。45文件证据冻结、测试token清理。

## 冻结入口
证据 ~/.local/share/canvas-lab-validation/WAR-164/N4c/
- patch 19e351c0192e1e9cef4a5798ed324421d8d3017215bdc2eb4bd6e097e1ba5d1d
- source manifest 43b7adb2b95850e3cbc78b9af451a9ef8cf350342a974d274b96dda42420d34a
- evidence manifest 9f67fb55b325e39c74d2b940de065d07c1bfc115f62696994a1b2b8ba48f887d
- live-r2/evidence.json、editor.png、random-creation-final-audit.json、protocol.json、sqlite-check.json、protection-recheck.json；保留r1失败证据。

## 接续
N4正常路径限定收口，下一步N5a真实新数据闭环：按D2规划重建《等一下》于全新隔离Workspace/profile，复用真实可溯源素材而不复制旧授权、回执、在途或Take选择；优先验证真实创作和短引用、端到端业务信息，非核心旧功能不扩展，仅实际阻塞最小补齐。N5b离线编译与受控执行/实际UI、MCP、HTTP验收，N5c同范围量化及用户验收；真实推理需另批，N6独立复核和用户批准后才可正式切换。WAR-164 In Progress，WAR-159保持暂停。
