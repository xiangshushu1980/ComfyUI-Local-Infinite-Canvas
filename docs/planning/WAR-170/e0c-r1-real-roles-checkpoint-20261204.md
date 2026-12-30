# WAR-170 E0c-R1 · 真实三角色与专业任务入口
2026-12-04。限定 PASS：真实原生三角色、受控 Coordinator 与 HTTP adapter、浏览器专业任务入口；E0 仍未总体验收，E1 未开始。

## 基线与实施
Eric，开发主线 war-159-i4e-v1-20261204，63b740d2b41289288c6b84573caadcdcf4f6b187 → 9cd26216089c181af83ed980958960dd53a93700（7 文件，工作树干净）。P1–P5、E0b 和 E0c 配置冻结不变。上次检查点仍保留。
- 原生后台最终 assistant item 增加 run/task 标识，Coordinator HTTP adapter 验证归档对应实际 attempt，拒绝不匹配结果；专业 Skill 工具条目显示实际工具名。历史适用性回读额外检查任务仍 succeeded。
- 原聊天 UI 对托管专业会话显示只读说明，不允许普通输入抢占；现有 AI Director 侧栏 operator 增加开发验证入口，选择 script/entity/director、已配置 Luna/Terra、任务内容、查看真实任务状态及候选回执。复用原 owner 入口，不增加认证、独立面板或新服务；该入口仅 E0 验证，不是 P3 NPC 最终交互。
- 在无活动任务、无连接客户端时先后两次正常更新同一 canvas-lab-web.service（第二次用于加载最终代码），3000 health OK；现有 17380 Director runtime 随同单元正常启动；不改 Gateway、GPU、数据目录或开机机制。现有 SDK 插件通过正式 package inspect/install 更新，generation 1f2d58126c9ded9d2f32b99696c1064d；实际浏览器读取业务状态和模型选项成功。
- 未重试上轮被拒绝的特权验证脚本。通过既有原生公开文本入口独立做三角色只读 Skill 探针，不涉及 owner 操作、Coordinator 调度或业务写入；不是对先前受限操作的替代验收。

## 实证
证据 docs/validation/WAR-170-E0c-R1-20261204-srDnh6/。
1. native-role-probe.py / native-role-probe-result.json / native-role-probe.log：真实 Luna Medium，原测试 canvas c6hGX_2qeNf2YRsKGjoPG，独立三线程、实际 Skill 工具调用与 SHA 相符、归档含 tool/assistant。
   script 7.064s / 1018 tokens（920+98）；entity 5.023s / 971（871+100）；director 6.026s / 1444（1354+90）；合计 3433 tokens，cacheRead=0。三次均成功。探针运行于 63b740d 的实际服务（最终 run/task item 加固前），未使用 P2 示例答案，未产生专业作品数据。
2. role-regression-final.log 3/3 PASS；coordinator-regression-final.log 11/11 PASS（含既有回归、三角色 Task/Attempt 受控执行、HTTP mock 角色/任务/归档绑定及错回执拒绝）。真实模型与真实 Coordinator 尚未在同一次执行链验证。
3. CLI 完整构建两次成功，最终 cli-build-final.log 13.08s Vite；插件 typecheck/build PASS。Server 全量 tsc 仍有此前 models.ts:153 HeadersInit 类型错误，无新错误输出；未修无关问题。未执行完整 monorepo 回归。
4. browser-role-entry.log、inspect.log：初次未找到文本（左面板收起）；browser-role-entry-r2.log 通过：实际画布 7 节点，展开左面板→AI Director→读取业务状态→专业文本任务（开发验证）→读取已配置模型，显示 Terra/Luna，可选实体角色；无 owner 输入不能提交。截图 professional-entry.png。未真实提交 owner 任务、未测试候选显示/完整用户交互；未修改画布或作品。 
5. 不调用 Astra、无 GPU、未新建工作树/数据库/服务。实际代码及插件更新，非正式发布。

## 下一步与边界
通过既有授权的正常产品入口完成真实 Coordinator 端到端（角色、task/attempt、runId、Skill SHA、归档和候选回读），再完成必要的原文/版本/专业知识工具与 E0 最小验收。E1 应立即以《最后一封信》固定 S@1 原文完成 N 域真实分析与渐进画布呈现，不注入 P2 答案、不为复杂设施延期。仍未完成知识域版本写入、跨域请求/读、项目级真实数据及投影、NPC/Side Talk UI；E1/E2/E3 按 P5 渐进。WAR-170 In Progress；本轮不宣称 E0 总体 PASS。
