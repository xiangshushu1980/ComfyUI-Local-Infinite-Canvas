# WAR-169 · P6b-1 · WAR-159 分支价值核查（2026-12-12）
状态：只读价值分类限定 PASS，下一 P6b-2 WAR-172 待用户确认。无合并、源代码/模型/服务修改、真实模型/GPU或重启。
## 输入与事实
P6a 报告和保护点继续有效。Eric 新版仓库 `war-169-v1-integration-20261202`。正式0d7064ab85b449fd67469b034720afe71e950379，旧开发17871cf5b6fe30509eafb42277cef044d53970fe，共同祖先90ae2b8fad36e7e7937e957c0cf2e340c85b31d4（WAR-174 I7e-R1 实际部署）。旧开发 tracked clean，正式维护 clean；Web19456/SIWC427，无重启。Linear WAR-159 Canceled，WAR-174 历史研发仍保留；不恢复已取消的旧创作主线。
## 全量分类
56独有提交：3 Tela（等价patch），31纯 docs/evidence，22 WAR-174 实验源码/测试/Skill（含诊断候选所在混合提交）。正式侧9独有提交。共同基线至旧开发193文件（137 docs、24 ai-director、12 server、20 director plugin），至正式47文件，重叠8，其中5 Tela、3 professional host/test；旧独有185，正式独有39，重叠中5 Tela字节一致，故正式至旧最终差异227文件（双向 diff）。没有旧增量修改 SIWC、Strata/local-workflows、共享包或 workbench；反向覆盖旧开发会丢失 WAR-187 删除、归档、生命周期、MCP、专业标签、CLI修复等维护成果。
- 已吸收：a625718→70ee56f（Tela异步API）、5ae3565→b836a4f（H3帧对齐）、17871cf→2286707（回环密钥认证）；stable patch-id 全匹配，五文件 blob 逐个相同。
- SIWC：两个 HEAD 的 scripts/canvas-siwc tree SHA d7ec631dec86056304c27f74ab872bd7f6d1777f 完全一致；P6c仍需处理实际运行路径、未跟踪配置及依赖，不能据 Git tree 一致直接移动服务。
- 保留研究，不合并：I8 finite task plan、task pack、typed proposal、adjudication、impact/review、Split；Simple v1/v2/v3、T1 pending refs/引用消歧、semantic compiler、T2/T4、专业 Skill、实际失败记录及测试。I7e之前已在共同祖先，不回退现有功能。I9首轮、R2、R3c真实验证未通过，R4仅候选，受控测试通过不能替代专业验收。已冻结研究不删除；WAR-184 Baseline 及WAR-186仍独立。
## 唯一建议单独复核的代码候选
11ac830 中 packages/server/src/models/director-text.ts 的 safeValidationDiagnostic/phase/step。正式 terminalError 仅 category/status；旧候选增加受限字段路径、Zod issue code、已知工具名、执行阶段和step，并有真实SDK TypeValidationError 单元断言及伪secret排除断言。此处不需要新的业务stage schema，适合单独移植到现行宿主作为诊断改进，但现有测试仅历史证据，没有本轮 fatal SSE 全链路验证。保留为 P6c 可选小补丁，不直接 cherry-pick 11ac830（其余内容属于实验 T1 pending 及 quote scope），不扩大诊断数据访问或持久化范围。P6b-3需与WAR-179路由/日志保护对照；采用时独立验证安全字段、异常输入、实际SDK错误、生命周期/回执不变。若与现行主力创作方式无关可延期；不作为统一主线阻塞。
## 证据与下一步
evidence/p6b-1-20261212/：完整56提交 SHA、文件清单、分类、等价 patch-id 与 blob/siwc tree 核查；227双向文件差异，候选 patch 及历史测试片段，SHA256SUMS。当前未运行回归、不声称实际功能复测。以0d7064a继续 P6b-2，对照WAR-172 detached 4179264及命名分支9076cfe，核查历史消息编辑/分叉、Side Talk、身份、缓存和实际正式版覆盖。P6b-4统一审阅吸收/退役决策；无需为已明确的Git等价事实单独调用Astra。
