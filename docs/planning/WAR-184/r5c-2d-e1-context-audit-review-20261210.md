# WAR-184 · R5c-2d-E1 · Chat 独立审核及部署定点纠偏
2026-12-10。首轮Worker Reject（核查目标错误）；Chat定点纠偏 Conditional Pass（源码/接口及当前服务部署，未做交互/专业质量实测）。待用户共同讨论，不自动进入E2。
## 1 原始运行与偏差
Codex Luna Medium，read-only/ephemeral/ignore-user-config；15:50:02–15:52:31 +08:00，149s exit=0。CLI usage input 589877 cached 452992 output 6052 reasoning 1077；累计输入含多轮，缓存76.8%，未读取订阅实际扣减。输出8393字节，SHA256 7b96c55c9119146e053e33c8da2a0fb66cca8d7c3018b553a1d46b6a6e55bce0；原报告/日志保留 evidence/r5c-2d-engineering-20261210/。Worker遵循错误的研究目录checkout 7f949537（旧Codex app-server），因此PI/Skill/Node Talk未找到不构成当前缺口。Chat委派前未绑定运行入口，负责纠偏。输出过量（事件日志1.5MB）；下一专题先由Chat定位部署、精确文件和问题，限制检索输出及任务范围，避免重复注入/遍历；不再为同一问题调用Worker。
## 2 当前部署证据
systemctl --user show canvas-lab-web.service：active，MainPID440，ExecStart native/launch.sh，WorkingDirectory /home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1（下称R）。PID456 director.mts与915 host.mts的/proc/cwd均为R；http://canvas.localhost:3000/ HTTP200。R/native/host.mts:5–15绑定独立数据workspace、professionalSkillFiles、directorEndpoint；native/director.mts:1载入personal-local.mts。发布目录名含90ae2b8但旧研究仓库无法解析该commit，未核发布源码Git provenance；直接以实际执行文件为当前部署证据。旧checkout只作历史/研究文档入口。
## 3 E1 能力对照（文件均相对R）
- Skill：native/host.mts:13–15、packages/server/src/index.ts:56–58实接加载器；packages/server/src/models/professional-skill-files.ts:6–47按role加载AGENTS/正文、Director skills.json、Script阶段T0/T1/T2/T4契约及选定方法；无阶段Script默认d6-legacy（缺失才SKILL.md），Entity SKILL.md。director-text.ts:205–208校验正文SHA，:561、:673加载，:965直接拼入instructions，:1038–1052构建Vercel AI SDK ToolLoopAgent并stream。源码/接口/当前部署有证；实际各角色新turn成功及新专业方法质量未实测。新方法可复用宿主预加载及hash，需解耦旧role/stage/契约，不能直接把旧Skill当R5c M4。
- 全文：director-text.ts:835–854 knowledge_read支持精确源/文档/独立对象版本；原文>12000字符默认首段，可range逐段读取；:972–977 script_source仅script角色，交互长源提示range，非强制全篇预加载。短篇原文可直接取，其他角色可通过knowledge_read；作品源读取与画布快照是不同路径。A+可复用此能力，是否可靠完成全局理解、是否需预载源文及新方法选择仍待对照，不将可调用当实际消费。
- 作品上下文：professional-work-context.ts:36–75基于源及N的版本/hash缓存有限摘要；无N时not_analyzed；有N时依赖scriptCandidateSchema、对象版本索引，截取总体/章/场/缺口摘要，提醒不是原文事实。director-text.ts:1017–1025注入作品摘要/首次初始化/节点上下文，:1038–1052实际Agent调用。可复用版本感知/上下文边界；A+应能以源/采用决定/必要依据直接创作，不强制N；B可借共享入口但不默认N Schema。当前缓存键偏源/N，不能据此认为覆盖跨产物决定/未决项/媒体观察，后续E2核对。
- 主/Side/Node：director-text.ts:588–625建立独立会话、继承已归档主会话前缀、节点精确版本上下文、历史归档及冲突保护，:965规定Side/Node不能应用权威决定；:1017–1025重新加载作品上下文。可复用聊天、分叉与恢复，不要求职责对应实例。未真实操作UI或发送模型消息。
- 作品依据/局部提交：director-text.ts:827–854知识目录/版本读取，:867–887 WK及MD提交（来源resolveSource、expectedParent及受控角色写入），:897–939候选采用和剧本修订有N相关耦合；:965明确规则。真实数据写入/恢复及依赖范围转E2，不能把已有工具等同通用F/I/D/E。
- 原生Agent：当前不是旧Codex app-server；director-text.ts:1040创建ToolLoopAgent，模型通过OpenAI Responses，:588–590可见交互模型名过滤luna/terra，不能由此断言Strata/其他路由已部署；不对WAR-179未部署成果下结论。
## 4 最小设计方向（候选，非冻结）
复用当前原生Agent运行器、Skill加载/hash、知识目录/精确版本读取、会话分叉/恢复和受控提交。将专业方法从旧固定角色/阶段契约拆开；A+首轮以全文+专业方法、可定位采用决定和依据创作，非强制N；B同专业方法/模型/素材下增加独立共享理解，C按实证痛点。优先调整加载与上下文组织而非重建Agent/知识中心。旧N工作流、历史角色和数据暂保留，是否简化或退役E5判断。待E2检查真实数据/资产结构，不能在E1冻结Schema。
## 5 状态及限制
只读systemctl/ps/源码及一次HTTP GET首页；未发模型请求（除首轮Codex Worker）、未操作UI、未测试/生成媒体、不改业务/Skill/部署、未调用Astra/Strata。源码+当前服务证据充分纠正首轮关键错误；真实turn、A+/B创作质量、具体部署Git来源尚未验证。E1定点核查Conditional Pass，待用户讨论；E2未启动。
