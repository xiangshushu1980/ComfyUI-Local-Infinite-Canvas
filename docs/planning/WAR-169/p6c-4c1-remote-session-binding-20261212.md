# WAR-169 · P6c-C4c-1 · 现行远程会话绑定（2026-12-12）
状态：C4c-1 PASS。C4c拆分会话身份与本地执行资源结算两个小检查点；下一 C4c-2 本地可信执行门接线和诊断。C4c整体未完成。

## 固定输入/实施
输入cffca16edf83931e606a6d58baee1a9b69df4a26，候选e0027af1db81bd1304171a5602f6973c1dc8e87d，tree ada5ae48bcaf9a947706326e71aad3f6690f7cee；main d7213856e2c629769d042c7d01cc6cd39e2137f4不变，两树clean。三文件178新增29删除，C4b 26/26证据复核。没有移植旧专业业务/正式绑定、没有变更资源门/host配置/UI/模型参数。
- DirectorTextRuns使用C4b确定性registry/provider替代重复硬编码远程选择/直建SDK；读取private channels唯一合法route，要求真实key；Run保存providerId/profileId/executionIdentity（不含key/URL），明确拒绝漂移。旧记录无binding仅在下一显式有效执行绑定，不能追溯证明历史配置。已存在主会话无显式选择可查看，显式错误不静默fallback、不复用另一模型。此次schemas与resolveRoute仍仅现行Luna/Terra，Strata未开放。
- 显式main replace(selection)允许新模型/新配置，复用原archive/CAS/送达保护；新主会话初始化作品知识，归档旧主会话及相关分支，跨模型时额外归档当前角色active Node Talk；busy或Coordinator未能确认idle拒绝。沿用现有跨记录归档写入流程，不引入新原子协议；待C4e独审检查组合故障。
- Side/Node继承相同route identity，不允许子会话指定不同选择；原Node同模型独立/重置行为保留。首次/替换会话随机sessionGeneration分离transport；续聊保留generation，老记录不变更旧transport键；affinity-v2仍共享相同base profile。归档/分叉/edit/stop/恢复及正式D7原业务约束不改。Subscription recovery使用唯一匹配route/原binding、精确SIWC状态地址。
- 正式任务仍远程，现行SDK模型/effort不变；仅通用host metadata，不修改stage plan/业务契约。真实provider网络、GPU未调用。

## 实际验证
原选择缺陷1项复现（无效显式选择原来回退）。修后首轮38 pass+4 fail，4项仅因从仓库根目录执行script-stage-host导致相对Skill路径错误；正确packages/server cwd专项4/4通过（22.60s）。扩展3/3（显式切换/漂移/继承/归档/重启，SIWC旧键及affinity/generation，旧record实际SDK mock续聊）。最终17文件201/201（13.06s，0fail/skip/cancel），逐名C4b179全部保留，额外22项含3新，另正式4/4。增加既有Node Talk完整测试的binding及generation断言；原D7/删除/待送达保护、资源mock、SDK测试均保留。tsc exit2与C4b三历史诊断逐字节一致。无新依赖。五服务及外部PI指纹前后核对见证据；无GPU/Hive写入/实际模型/服务操作/部署/push/合main。

## 下一检查点
C4c-2：在现有host引入仅可信进程注入已激活C2/C3 gate，不自动创建旧gate或签发activation；Strata仅Script/Entity交互文本，正式Process保持远程。校验入门与实际副作用前的模型/profile/运行契约和配置身份；本地gate失败、取消、资源收尾、SSE不完整/失败与无重复归档的因果关系，保持C2/C3安全；对接status给C4d，shutdown正确归还仅自有资源。提取一次11ac830 bounded safeValidationDiagnostic，单独验证脱敏。C4d需更新旧UI通用model selector（子会话继承不提交全局默认模型），状态/显式release；C4e累计510/17及新增用例回归、Workbench/插件、Astra Medium独审和审批。未完成本地执行、UI、完整累计回归/独审，不能宣称C4完成。证据 evidence/p6c-4c1-20261212-3k7RBM/SHA256SUMS。
