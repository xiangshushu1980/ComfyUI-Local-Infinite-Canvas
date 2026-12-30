# WAR-169 · P6c-C4e-R1a · 会话及模型身份整改（2026-12-12）
状态：R1a限定整改PASS；P1-1、P1-6入口身份及P2-2功能修复；P1-2持久化边界未修，R1整体未完成。下一R1b存储方案批准后实施。C4不可合main。
 
## 固定输入与实现
输入727b0a2c31f06108bc066165bbbe5602d400670b，候选c47df8321c129dccfbd53182d22cb69eeb1b978b，tree b36d8b70b43e3e1dea497e92f90b30d96cfd07d3；main d7213856e2c629769d042c7d01cc6cd39e2137f4不变，两树clean，9文件104新增23删除；C4e证据131/131复核。仅修改会话/模型选择路径及测试，未修改FsStorage、资源gate、正式业务、PI或生产配置。
- P1-1：HTTP /director-agents/chat强制expectedRunId，普通及编辑发送均由实际渲染会话捕获runId，真实Workbench Store在flush前验证其仍匹配，传输始终使用捕获值而非重新读取。Node发送同样。服务端复用原chat及队列start CAS；旧页面或缺字段请求拒绝，不推理。此前已打开旧版页面需刷新到新前端；旧存量Run无需迁移。保留可信进程内部直接chat()的旧可选参数兼容（现源码仅测试等可信直接调用，不是HTTP绕行）；原director-text提交需通过已有runId CAS。
- P1-6：HTTP显式replace(selection)必须携带所选候选64位hex expectedExecutionIdentity，旧无selection的同模型新建/删除不变，可信进程内原选择兼容。按真实registry重解目标，比较hash，在准备作品上下文后及第一归档写入前再次验证；漂移拒绝，保留原主/Side/history。没有声称解决跨文件提交及最终读写之间的并发窗口，R1b应把目标配置检查放进同一存储提交边界（不将secret写入journal）。
- P2-2：独立Node后建其他模型主会话，reset以当前main route重建，原历史Node完整绑定和文本不变；没有主会话才延续独立旧绑定。保留精确引用、单一active身份、原work context。现行reset多文件写入顺序仍有P1-2风险，R1b一并修复。

## 定向验收
首轮70/70，实际HTTP+可信注入原gate mock：缺expectedRunId/目标identity→400，旧run/目标漂移→409；无模型请求/租约/加载，主及Side未归档；正确切换后仅有效消息真实SDK模拟一次并完整归档。真实私有channels从port1→port2后旧候选拒绝，chats/privateConfig逐记录不变。扩展原E1c端到端模拟，独立Luna Node重置继承Terra、旧历史绑定Luna、旧消息/工作上下文正确。首轮测试/tsc均按预期完成，外层shell仅最后diff因root未设置退出1；随后独立cmp确认Server原3/Workbench原22诊断逐字节一致。
最终Server228/228（原226逐名保留+2新增，16.88s），Workbench261/261（1.68s），正式宿主4/4（22.93s），0fail/skip/cancel。隔离Chromium原16+2=18/18，无pageerror/外部origin；实际Picker确认携目标identity，真实Store模拟flush期间替换仍传旧runId；flush前已过时直接拒绝，编辑CAS及manage payload保留。真实HTTP+gate mock与实际组件/Store+mock HTTP分层验收，非生产画布。原全量843/17和独审未重跑，R4统一验收。无真实推理/GPU/Hive写入/服务启停/PI迁移/部署/push/合main。

## R1b · 存储机制核查与建议（待批准，不实施）
FsStorage为多JSON文件，workspace独占锁、commit串行队列、writeDiskJson临时文件+rename仅单文件替换原子；read/list直接读文件；writeManagedChat CAS各自排队，save(privateConfig)独立；installArchive只有新文件异常补偿，不支持进程中断恢复、多记录原子性。无可复用的跨collection事务/批写，不能只调整写入顺序或try/catch承诺重启一致性。原P1-2两反例仍成立。禁止为了局部问题将存储全迁SQLite或引入通用事务系统。
建议最小新增**仅专业会话替换的持久化提交记录**，复用现FsStorage工作区锁、写队列、单文件原子替换、现有chat CAS和序列化。范围主replace和Node reset（不改通用save、正式工作流、普通聊天存储schema，不扩大到全局CRUD）。一次准备全部固定id、旧Run与chats CAS/关联身份/项目存在/目标配置hash；在同一个storage commit内复核，失败不落任何历史或归档。确认后持久化单个明确作用域、版本和完整变更的redo记录，原子标记提交点；在该点后幂等roll-forward历史、关联、主归档和新Run，成功全部落盘才通知读者并清除记录；不伪装成可直接重试的未提交错误。崩溃/IO失败后open在现有独占锁内先核验并恢复，服务对不确定状态fail closed，不以同一请求重建历史ID、不覆盖意外变化；durable写入/rename的fsync边界需设计验证。对正在提交及恢复中的相关chats/privateConfig读取进行必要读屏障，避免混合代次可见；确保不在commit内等待自身队列，避免死锁。正常无需额外常驻进程/数据库。不做通用事务产品。该方案会新增持久化恢复记录与读边界，按前序约定需用户批准；本轮仅形成建议，尚未冻结实现细节。
验收要求：主CAS/目标身份拒绝零变更；每个写点抛错、主归档后Run失败、关联中途故障、进程强制退出后重开、恢复重复运行与异常记录、读取/通知不会暴露混合代次、保留旧格式/删除保护/正式路径。单独模拟数据，无真实生产写入。R1b通过后进入R2、R3、R4。

证据 evidence/p6c-4e-r1a-20261212-SLoT2X/SHA256SUMS；FsStorage与records固定源码摘取包含于证据。
