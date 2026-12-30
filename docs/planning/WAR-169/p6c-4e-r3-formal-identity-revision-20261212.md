# WAR-169 · P6c-C4e-R3 · 正式任务身份及界面兼容整改（2026-12-12）
状态：R3定向验收PASS；10/10缺陷均完成限定整改，R4累计验收及独立复审未完成，不可合main。

固定输入 d1eefdd5ffc090748ef77c1d7fd2130bf7ab8070；候选及tree：

fce0e36b2ff8463a31c8cac5d6ce1d84280c3a26
faf08c312bc5e83fb679c403f9e058c50078f7f7

用户请求进入R4，现场Linear及候选确认R3尚未实施，因此先完成其必要整改。主线d721385不变，不修改实际模型配置/生产服务，不真GPU。
- P1-5：正式候选含64hex executionIdentity，客户端按完整身份选项、既有主会话绑定比较，Process/D7首次选择与服务端preflight置于prepare/import之前，导入/目录前再次验证；无模型调用的append维持原路径。开发operator提交完整身份，script入口禁止非script候选。Native host新只读formal-selection端点解析当前remote-only route并检查主绑定；真实personal-local owner任务入口在创建Coordinator task前调用该端点，缺身份或漂移拒绝。使用现有frozenTextParameters的可选字段传递新任务期望身份，未改变D7 stage plan/schema/hash及专业业务；旧任务没有字段仍可解码、仍检查主绑定。Host start检查实际选择，独立D7 task session亦检查主绑定；formal SDK发送前复查route/main/key。adapter明确409身份/渠道拒绝归为已知失败不重发，核查新receipt身份。原无模型修订不变。跨服务preflight非分布式事务：其后若配置再次变化，已完成的单独原文导入/冻结目录不回滚，host拒绝错误模型发送。旧域测试/可信直接调用可不注入guard，实际personal-local入口显式注入。
- P2-1：共享professionalEndpoint校验registry/health/provider，已知127.0.0.1:17390只允许/、/v1、/v1/，空query/hash同样拒绝；保留合法其他loopback prefix，canonical /v1无末尾斜杠；此前使用/v1/生成的旧identity如不匹配须显式核对/重绑，不静默改历史。Strata profile/角色边界不变。
- P2-3：初读/空闲/disabled后状态查询错误显示未知、禁release，合法idle/disabled隐藏；异常200 DTO拒绝。原lease fencing不变。
首轮Server102/102、正式stage4/4、Director17/17、plugin13/13；扩展原四个真实native stage host测试：owner三类任务提交错误身份零task/process/Run/model，stage adapter错hash及main drift零模型/新归档，恢复正确identity后原阶段全通过。地址7/7（新增1）；plugin15/15（新增2）；routing7/7（新增1）。隔离Chromium21/21（原18+3：初503、idle后503、错误200）；无外部origin/pageerror。Server原3/Workbench原22条tsc诊断逐字节不变、插件tsc0。R3未单独重复全部累计回归，R4立即以本固定提交为输入。未实测真实生产画布、模型、GPU、分布式物理竞争；R4必须复审新增持久化/资源/正式链路与10项原缺陷，不以定向PASS替代最终审核。
证据 evidence/p6c-4e-r3-20261212-dqIhCQ/SHA256SUMS。
