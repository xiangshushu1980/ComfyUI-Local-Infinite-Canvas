# WAR-174 I5/I6 · D7 首次真实发布与人工体验检查点（2026-12-07）

## 结论
I5 首次真实闭环成功，I6 正式部署并呈现，进入人工体验。不是最终专业质量验收。D6 对照、两次增量追加、十章压力及进一步专业深化按用户决定延后；未开展实体或导演 Agent。

- 开发主线：war-159-i4e-v1-20261204；起点 b87705a；部署源码 a8e80cf。真实 R6 启动代码 2d6302b，后续 a8e80cf 仅补阶段工具选择错误分类，真实成功路径未触发该错误。
- 真实模型：gpt-6-luna / medium；R6 四阶段 T0、T1、T2、T4 均第一次 Attempt succeeded；170.2s；无人工替写输出。
- 原文 S@1，245 UTF-16 字符；SHA c32b5731253a1575bf366fc14e49a634e1e1440d37b9689c8e076cc011b2f8cf。
- 正式 N@1 SHA 668fd74b0d0ac3f6ce99da1c22ab112cf687e0798ec72e9e299134715e3280df。CH1 / SC1–3 / EV1–5 / RV1 / GP1 / MD-1@1–MD-4@1。八类查询在同一 N 上成功返回，事实准入、证据校验和原子发布未放松。
- 正式画布： http://canvas.localhost/canvas/war174-i5-d7 （玻璃房 · D7 真实分析）；Story war174-i5-d7-story。
- 正式服务 canvas-lab-web.service active，release unified-a8e80cf-d7。迁移使用真实 N 的数据库及 blob、会话归档，按正式 Registry 绑定新画布；先离线演练再正式导入，核对 SHA 完全一致。非重跑、非模拟。原有作品未替换。旧服务停止后的四个遗留锁在核查进程、SQLite quick_check 和活动任务后清理，旧配置与数据备份见证据目录 deploy-backup。
- 浏览器真实展示原文、总览、1章3场及 Markdown 引用；实际存储 10 个有正文的节点（含四份独立 MD），刷新后引用仍在，Agent 显示已保存 N@1 · 已呈现。Playwright 对画布节点逐个点击受视口定位影响未通过，需人工体验验证；不将展开交互计为通过。

## 实施修订
de6ba96：省略 finalize 默认暂存，简化 T2 五字段；1f0bda5：T1 章内引用校验前置；35337aa：未显式完成阶段前要求工具，完成后停止工具；9538a33：T4 专业功能文档按唯一章场范围绑定，不重写叙事对象，修复失败状态竞争；2d6302b：契约空白整理；a8e80cf：工具选择错误分类接入既有有界重试。此前 R2–R5 的失败与证据保留，R6 第一次 Attempt 内纠正错误提交后成功。未降低事实准入要求，未增加重试预算。
回归：正式 domain 140/140；最新宿主 18/18（含故障注入及 CAS 原子发布）；CLI build exit 0；插件 build/typecheck 已通过，插件代码无新增修改。

## 首版质量
SC1 怀表交付与来历转述、SC2 江澄的旧站记忆、SC3 末班车取消与陌生来电警告，章场切分和四份功能文档有可读价值。五个 occurred 事件均来自 SC3；前两场结构化事件/转述/回忆遗漏，虽覆盖声明完整，不能视为语义完备。总览的“江澄在玻璃房交付与转述一则带条件的警告”人物及地点错误（江宁交付，地点未明）；需后续实际交互修订。怀表同一性未确定，条件警告未发生触发，正文有明确保留。独立 L2 深化尚不充分。八类查询接口可用不等于结果完备。人工体验阶段保留真实首版，下一步优先观察、修订专业内容；不得人为补造本次发布。
 
## 证据
evidence/i5-d7-r6-20261207/ 下 d7-1-terminal.json、d7-1-queries.json、d7-1-documents.json、summary.json、run.log、host-regression-r2.log、cli-build.exit、promote-dry.json、promote-production.json、production-canvas-proof.json、browser-initial.png、browser-check.log、browser-md.png、browser-md.log、director.log、preview.log、verified-stale-locks.json。domain 全量回归见 evidence/i5-d7-r5-20261207/domain-full.log。
