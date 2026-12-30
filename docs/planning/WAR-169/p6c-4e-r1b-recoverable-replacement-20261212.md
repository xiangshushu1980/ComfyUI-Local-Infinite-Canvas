# WAR-169 · P6c-C4e-R1b · 专业会话替换持久化一致性（2026-12-12）
状态：R1b限定开发及故障验收 PASS，R1整改完成（P1-1/2/6及P2-2，待R4复审）。用户已批准R1b专用提交记录方案。C4仍不可合main。下一R2（资源执行及协议）。

## 1 固定输入、边界及实现
输入 c47df8321c129dccfbd53182d22cb69eeb1b978b，候选 5cf5d1f11865db454d86a163baa55b587bae478a，tree 797fbbdb23a4d06a2edce71789cb77d9afb81d6a；main d7213856e2c629769d042c7d01cc6cd39e2137f4不变；两树clean，7文件523新增29删除。R1a 28/28证据复核。没有增加依赖、迁移数据库、修改已有聊天/Run持久化格式或构建通用事务框架。
- 仅主replace与Node reset调用FsStorage.replaceProfessionalConversation；复用已有workspace独占锁及commit写队列。在队列同一提交边界检查project存在、真实解析route对应的私有channels记录摘要（仅内存比较，journal不存渠道或其密钥/摘要）、当前角色active Run范围摘要、各Run原记录摘要、既有chat CAS与Node父归档摘要。任一不匹配返回CHAT_CHANGED/MODEL_CONFIG_CHANGED，零历史或部分归档写入。原Director队列、busy、delivery、Coordinator保护不撤销。无主Node延续独立绑定；存在主时沿用R1a继承行为。
- 新私有单一文件 .professional-replacement-v1.json，仅专业替换用途，version/project/role/thread及限定chats、privateConfig director-text-UUID记录的before摘要/after记录，严格解析唯一键、同project/role、active/历史Run与chat配对、状态；无外部路径、channel配置或额外敏感配置。现有原记录中的对话文本仍是持久化数据，权限0600。准备固定ID及记录后持久化redo提交点，逐项使用file fsync/atomic rename/directory fsync；恢复前先全量核验所有目标记录处于before或after，异常外部变化不覆盖；幂等补齐，所有目标目录与父目录同步后清除journal，最后通知。正常成功不留journal；不改变通用writeDiskJson原行为。
- FsStorage.open持有原工作区锁时先恢复。journal写入尝试后任一IO不确定，包括clear后ACK丢失，返回PROFESSIONAL_REPLACEMENT_UNCONFIRMED；当前工作区read/list与后续commit fail-closed，UI提示恢复服务、重新读取，不重复提交。记录不存在则重开旧状态或已全量落盘状态；有合法记录则恢复固定ID。异常/不可读/未知第三态记录原样保留，开库拒绝，避免覆盖。提交期间所有read/list短暂等屏障，跨epoch的单次读取重取；只承诺单次read/list不见半应用状态，不承诺跨多个HTTP查询的全局快照、外部绕过workspace锁直接读文件一致性或未经验证的物理掉电恢复。持久化异常可能需要用户恢复工作区服务；不自动重启。旧分支切换、初次spawn、删除及其他普通/正式路径不纳入此专用事务范围；后续审阅不得误认全局存储事务已实现。

## 2 实际验证
首轮原会话/资源门/删除87/87，Server tsc exit2原3诊断逐字节一致；新增故障专项20/20，实际DirectorTextRuns＋FsStorage独立fixture，三种precommit主archive/config/scope冲突零journal/history；before/after journal、六个实际记录写点、after clear ACK丢失共9故障，内存fail closed、无通知，重开恢复一致且重复重开/重发原请求不重复归档；journal不含fixture channel secret；中间读/list/写阻塞及跨epoch读重取；真实子进程SIGKILL在durable点0/2/4/6恢复全部固定ID；第五个子进程用于未知外部状态拒绝，异常record保留；malformed/null/version异常拒绝。原E1c完整业务测试增加Node父归档在准备后变化拒绝、实际两chat记录写完而Run未写故障，重开四条完整记录，唯一active、旧身份/父前缀/作品知识不变；联合22/22（20新+2 E1c）。
最终定向Server248/248（20.22s），R1a 228逐名保留+20新增；Workbench261/261（2.80s），正式宿主4/4（24.16s），相邻archive-maintenance/plugin manager/MCP 10/10（2.37s），0fail/skip/cancel。Server原3/Workbench原22诊断逐字节相同。本轮未重跑R1a浏览器18、插件12、Web构建及原843pass+17skip联合全量；R4固定候选重新验收，须显式加入professional-replacement.test.ts。故障均模拟隔离工作区/真实fixture子进程退出，不涉及运行中的服务、真实用户数据或实际机器掉电。
 
## 3 剩余任务及现场
R1四项整改完成限定验收（P1-1、P1-6、P2-2、P1-2；10项中4项，均待R4独立复审）；P1-6最终渠道读/提交间窗口由同一队列的channels摘要CAS覆盖。R2=P1-3/4及P2-4最终loaded状态与明确未送达/未知归属、成功SSE MIME/一致终态语义、只读探测有界预算，复用原C2/C3 gate、不真GPU；R3=P1-5+P2-1/3，R4全量逐名（原843pass17skip、新R1a2+R1b20及R2/R3新增）/构建/浏览器/Astra Medium复审，ACCEPT后用户合并批准。C5/C6/真实生产activation/PI迁移及实际推理未证。
无真实推理/GPU/Hive写入/服务启停/生产数据写入/PI迁移/部署/push/合main。五服务及PI指纹见before/after/delta。证据 evidence/p6c-4e-r1b-20261212-noViWV/SHA256SUMS。

现场差异：2026-12-12 22:34:50→22:42:44（北京时间），strata-caller inactive/PID0→active/PID290552，ComfyUI active/PID275880→inactive/PID0；两者NRestarts仍0，其他三服务及外部PI文件指纹一致。变化触发者未核实，本轮未执行服务启停、推理或实际资源写入，不归因、不介入。
